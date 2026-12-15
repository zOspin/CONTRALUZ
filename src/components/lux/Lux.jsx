import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang, UI } from '../../context/LanguageContext';
import { useReducedMotion } from '../../hooks/useMedia';
import { crearHerramientas } from './herramientas';
import { cerebroLocal } from './cerebroLocal';
import { LUX_AGENT_ID } from '../../data/lux';

/**
 * LUX — el asistente de la web.
 * =============================
 * Una cabeza de bloques en la esquina (burbuja) que se abre en un panel con
 * chat. Lux entiende lo que la persona quiere y mueve la pagina: lleva a una
 * seccion, abre un proyecto o abre Cotizar con el servicio ya elegido.
 *
 * Voz: solo el saludo de entrada, grabado (public/lux/saludo-*.mp3), asi no
 * gasta creditos de ElevenLabs. Lo demas es por escrito.
 *
 * Cerebro: el agente de ElevenLabs en una sesion de solo texto
 * (scripts/lux/agente.py lo describe). Las herramientas de la pagina las
 * ejecuta el navegador (herramientas.js). Si el agente no responde, contesta
 * `cerebroLocal` (palabras clave) para que Lux nunca se quede callado.
 *
 * La cabeza (three.js) y el cliente de ElevenLabs se cargan aparte, solo
 * cuando hacen falta.
 */

const cargarCabeza = () => import('./cabeza');
const cargarCliente = () => import('@elevenlabs/client');
const ESPERA_MAX = 15000; // sin respuesta del agente en este tiempo, contesta el cerebro local

// Volumen simulado mientras "habla" sin audio: silabas de ~8 por segundo.
const silabas = (s) => Math.max(0, Math.sin(s * 13) * 0.5 + Math.sin(s * 7.3) * 0.35 + Math.sin(s * 21) * 0.2);

function Cabeza({ voz, cara, escala, className }) {
  const caja = useRef(null);
  const reducido = useReducedMotion();
  useEffect(() => {
    let destruir;
    let vivo = true;
    cargarCabeza().then(({ crearCabeza }) => {
      if (vivo && caja.current) destruir = crearCabeza(caja.current, { voz, estado: cara, reducido, escala });
    });
    return () => {
      vivo = false;
      destruir?.();
    };
  }, [voz, cara, reducido, escala]);
  return <div ref={caja} aria-hidden="true" className={className} />;
}

export default function Lux() {
  const { lang, setLang } = useLang();
  const t = UI[lang];
  const navigate = useNavigate();
  const [listo, setListo] = useState(() => typeof window !== 'undefined' && !!window.__introFin);
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState([]);
  const [estado, setEstado] = useState('listo'); // listo | pensando | hablando
  const [texto, setTexto] = useState('');
  const [globo, setGlobo] = useState(null); // lo que Lux dice junto a la cabeza
  const [mudo, setMudo] = useState(false); // el navegador bloqueo la voz del saludo
  const raiz = useRef(null);
  const saludo = useRef(null); // el audio del saludo de entrada
  const ocultarGlobo = useRef(0);
  const conv = useRef(null); // sesion abierta con el agente
  // Una sola sesion a la vez: cada arranque o cierre sube `gen`, y una sesion
  // que termina de conectar cuando ya no es la ultima se cierra sola.
  const gen = useRef(0);
  const arrancando = useRef(null); // { m, promesa }
  const yaEscribio = useRef(false);
  const espera = useRef(0);
  const ultimo = useRef('');
  const hablaHasta = useRef(0);
  const entrada = useRef(null);
  const burbuja = useRef(null);
  const chat = useRef(null);
  const panel = useRef(null);
  const herramientas = useMemo(() => crearHerramientas({ navigate, setLang }), [navigate, setLang]);

  // Lux aparece cuando termina la intro.
  useEffect(() => {
    if (listo) return;
    const ya = () => setListo(true);
    window.addEventListener('contraluz:intro-fin', ya, { once: true });
    return () => window.removeEventListener('contraluz:intro-fin', ya);
  }, [listo]);

  // La boca: simulada mientras habla (el saludo o una respuesta escrita).
  const voz = useCallback(() => {
    const ahora = performance.now();
    return ahora < hablaHasta.current ? Math.min(1, silabas(ahora / 1000) * 1.3) : 0;
  }, []);

  // Lo que muestra la cara: piensa, habla o reposa.
  const caraRef = useRef('reposo');
  caraRef.current = estado === 'pensando' ? 'pensando' : estado === 'hablando' ? 'hablando' : 'reposo';
  const cara = useCallback(() => caraRef.current, []);

  const decir = useCallback((quien, contenido) => {
    setMensajes((m) => [...m, { quien, texto: contenido, id: `${Date.now()}-${m.length}` }]);
  }, []);

  const hablar = useCallback((contenido) => {
    decir('lux', contenido);
    const dura = Math.min(6000, 900 + contenido.length * 45);
    hablaHasta.current = performance.now() + dura;
    setEstado('hablando');
    setTimeout(() => setEstado((e) => (e === 'hablando' ? 'listo' : e)), dura);
  }, [decir]);

  const tRef = useRef(t);
  tRef.current = t;
  const langRef = useRef(lang);
  langRef.current = lang;

  const responderLocal = useCallback(
    (q) => {
      const r = cerebroLocal(q, tRef.current);
      hablar(r.texto);
      if (r.herramienta) setTimeout(() => herramientas[r.herramienta]?.(r.args), 500);
    },
    [hablar, herramientas],
  );

  const terminar = useCallback(async () => {
    gen.current += 1;
    arrancando.current = null;
    const c = conv.current;
    conv.current = null;
    clearTimeout(espera.current);
    if (c) {
      try {
        await c.endSession();
      } catch {
        /* ya estaba cerrada */
      }
    }
  }, []);

  // Abre la sesion de solo texto con el agente.
  const abrirSesion = useCallback(
    async () => {
      await terminar();
      const mia = ++gen.current;
      const { Conversation } = await cargarCliente();
      // Las herramientas devuelven una frase para el agente.
      const clientTools = Object.fromEntries(
        Object.entries(herramientas).map(([n, fn]) => [n, async (p) => fn(p) || 'Listo.']),
      );
      const c = await Conversation.startSession({
        agentId: LUX_AGENT_ID,
        textOnly: true,
        connectionType: 'websocket',
        // El agente es de solo texto (lo fija ElevenLabs, no la web).
        overrides: { agent: { language: langRef.current, firstMessage: '' } },
        clientTools,
        onMessage: ({ role, message }) => {
          if (!message || role !== 'agent') return;
          // El saludo ya esta en el chat: se ignora el del agente.
          if (!yaEscribio.current || message === ultimo.current) return;
          ultimo.current = message;
          clearTimeout(espera.current);
          hablar(message);
        },
        onDisconnect: () => {
          if (conv.current && conv.current === c) {
            conv.current = null;
            setEstado('listo');
          }
        },
        onError: (err) => console.warn('[Lux]', err),
      });
      // Se cerro o se pidio otra sesion mientras conectaba: esta sobra.
      if (mia !== gen.current) {
        c.endSession().catch(() => {});
        throw new Error('sesion reemplazada');
      }
      arrancando.current = null;
      conv.current = c;
      return c;
    },
    [decir, hablar, herramientas, terminar],
  );

  const iniciar = useCallback(() => {
    if (conv.current) return Promise.resolve(conv.current);
    if (arrancando.current) return arrancando.current.promesa;
    const promesa = abrirSesion();
    arrancando.current = { promesa };
    return promesa;
  }, [abrirSesion]);

  // Cerrar el panel cierra la conversacion.
  useEffect(() => {
    if (!abierto) terminar();
  }, [abierto, terminar]);

  // Saludo al entrar (una vez por visita): globo junto a la cabeza y voz.
  // Ningun navegador deja sonar una pagina antes de la primera interaccion
  // (clic, toque o tecla); hacer scroll no cuenta. Si bloquean la voz, el
  // saludo queda escrito con un boton para escucharlo y suena solo en la
  // primera interaccion de la visita, sin limite de tiempo. En movil el toque
  // habilita el audio al soltar el dedo, por eso se escucha `click`/`touchend`
  // y no `pointerdown`. La visita cuenta como saludada solo cuando la voz sono.
  useEffect(() => {
    if (!listo) return;
    const yaSaludo = () => {
      try {
        return !!sessionStorage.getItem('lux:saludo');
      } catch {
        return false;
      }
    };
    if (yaSaludo()) return;
    const audio = new Audio(`/lux/saludo-${langRef.current}.mp3`);
    audio.preload = 'auto';
    saludo.current = audio;
    const esconder = (ms) => {
      clearTimeout(ocultarGlobo.current);
      ocultarGlobo.current = setTimeout(() => setGlobo((g) => (g === tRef.current.luxSaludo ? null : g)), ms);
    };
    const eventos = ['click', 'touchend', 'keydown'];
    const quitarGesto = () => eventos.forEach((ev) => window.removeEventListener(ev, gesto, true));
    const sonando = () => {
      quitarGesto();
      setMudo(false);
      try {
        sessionStorage.setItem('lux:saludo', '1');
      } catch {
        /* sin sessionStorage: puede volver a saludar en la proxima carga */
      }
      setGlobo(tRef.current.luxSaludo);
      hablaHasta.current = performance.now() + (audio.duration || 5) * 1000;
      clearTimeout(ocultarGlobo.current);
    };
    const gesto = (e) => {
      // El primer toque fue a Lux: abrir el chat o el boton de escuchar del
      // globo, que ya reproduce por su cuenta. No se pisa.
      if (raiz.current?.contains(e.target)) return quitarGesto();
      // Si este gesto todavia no habilita el audio (p. ej. un toque que fue
      // scroll), se sigue esperando el proximo.
      audio.play().catch(() => {});
    };
    audio.addEventListener('playing', sonando);
    audio.addEventListener('ended', () => esconder(1800));
    const mostrar = setTimeout(() => {
      setGlobo(tRef.current.luxSaludo);
      esconder(9000);
      audio.play().catch(() => {
        setMudo(true);
        esconder(20000);
        eventos.forEach((ev) => window.addEventListener(ev, gesto, true));
      });
    }, 700);
    return () => {
      clearTimeout(mostrar);
      quitarGesto();
      audio.removeEventListener('playing', sonando);
      audio.pause();
    };
  }, [listo]);

  // Boton del globo: reproduce el saludo con un clic explicito.
  const escucharSaludo = useCallback(() => {
    const audio = saludo.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }, []);
  useEffect(() => () => void terminar(), [terminar]);

  // Saludo la primera vez que se abre.
  useEffect(() => {
    if (abierto && mensajes.length === 0) hablar(t.luxHola);
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: 'smooth' });
  }, [mensajes]);

  // Abrir: foco al campo. Escape: cerrar y volver a la burbuja.
  useEffect(() => {
    if (!abierto) return;
    const id = requestAnimationFrame(() => entrada.current?.focus());
    const tecla = (e) => {
      // Solo si el foco esta en Lux: el Escape de otro dialogo (Cotizar) es suyo.
      if (e.key === 'Escape' && panel.current?.contains(document.activeElement)) {
        setAbierto(false);
        burbuja.current?.focus();
      }
    };
    window.addEventListener('keydown', tecla);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  const enviar = async (e) => {
    e.preventDefault();
    const q = texto.trim();
    if (!q || estado === 'pensando') return;
    setTexto('');
    decir('yo', q);
    yaEscribio.current = true;
    setEstado('pensando');
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      setEstado((s) => (s === 'pensando' ? 'listo' : s));
      responderLocal(q);
    }, ESPERA_MAX);
    try {
      const c = await iniciar();
      c.sendUserMessage(q);
    } catch (err) {
      console.warn('[Lux] sin agente, responde el cerebro local', err);
      clearTimeout(espera.current);
      setTimeout(() => responderLocal(q), 300);
    }
  };

  // Tocar a Lux: abre el recuadro para escribirle.
  const abrirLux = () => setAbierto(true);

  if (!listo) return null;

  const rotulo = { listo: t.luxEscucho, pensando: t.luxPensando, hablando: t.luxHablando }[estado];

  return (
    <div ref={raiz} className="pointer-events-none fixed bottom-4 right-16 z-[65] md:bottom-6 md:right-6">
      {/* Panel */}
      <section
        ref={panel}
        role="dialog"
        aria-label={`Lux — ${t.luxRol}`}
        aria-hidden={!abierto}
        inert={abierto ? undefined : ''}
        className={`absolute bottom-0 right-0 w-[min(22.5rem,calc(100vw-5rem))] origin-bottom-right border border-white/10 bg-void/90 backdrop-blur-md transition-[opacity,transform] duration-500 ease-cine motion-reduce:transition-none ${
          abierto ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-95 opacity-0'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-3.5">
          <p className="label text-smoke">
            <span className="tracking-[0.22em] text-bone">Lux</span> · {t.luxRol}
          </p>
          <button
            type="button"
            onClick={() => {
              setAbierto(false);
              burbuja.current?.focus();
            }}
            aria-label={t.close}
            data-cursor="hover"
            className="grid h-9 w-9 place-items-center text-smoke transition-colors hover:text-bone"
          >
            <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </div>

        <div className="relative h-[13rem] md:h-[15rem]">
          {abierto && <Cabeza voz={voz} cara={cara} escala={1} className="absolute inset-0" />}
          <p aria-hidden="true" className="label absolute inset-x-0 bottom-1 text-center text-smoke">
            {rotulo}
          </p>
        </div>

        <div
          ref={chat}
          aria-live="polite"
          className="grid max-h-[11rem] gap-2.5 overflow-y-auto overscroll-contain px-4 pb-3 text-[13.5px] leading-relaxed"
          data-lenis-prevent
        >
          {mensajes.map((m) => (
            <p key={m.id} className={m.quien === 'lux' ? 'max-w-[88%] text-bone' : 'max-w-[88%] justify-self-end text-right text-smoke'}>
              <span className="sr-only">{m.quien === 'lux' ? 'Lux: ' : `${t.luxTu}: `}</span>
              {m.texto}
            </p>
          ))}
        </div>

        <form onSubmit={enviar} className="flex gap-2 border-t border-white/10 p-3">
          <label htmlFor="lux-texto" className="sr-only">
            {t.luxPh}
          </label>
          <input
            id="lux-texto"
            ref={entrada}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={t.luxPh}
            autoComplete="off"
            enterKeyHint="send"
            className="min-w-0 flex-1 border border-white/15 bg-transparent px-3 py-2.5 text-[16px] text-bone outline-none transition-colors placeholder:text-smoke/70 focus:border-white/40 md:text-[13px]"
          />
          <button
            type="submit"
            aria-label={t.luxEnviar}
            data-cursor="hover"
            className="grid w-11 place-items-center bg-bone text-void transition-opacity hover:opacity-85"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M2 8h11M9 4l4 4-4 4" />
            </svg>
          </button>
        </form>
      </section>

      {/* Globo: el saludo de entrada. */}
      <div
        data-lux-globo
        aria-live="polite"
        className={`absolute bottom-16 right-full mr-1 w-max max-w-[min(17rem,calc(100vw-9rem))] border border-white/10 bg-void/85 px-3.5 py-2.5 text-[13px] leading-snug text-bone backdrop-blur-md transition-[opacity,transform] duration-500 ease-cine motion-reduce:transition-none md:bottom-20 ${
          globo && !abierto ? 'pointer-events-auto translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0'
        }`}
      >
        {globo && !abierto ? globo : ''}
        {globo && !abierto && mudo && (
          <button
            type="button"
            onClick={escucharSaludo}
            data-cursor="hover"
            className="mt-2 flex min-h-[2.75rem] items-center gap-2 border border-white/15 px-3 text-[12px] text-bone transition-colors hover:border-white/40 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M2 6h2.5L8 3v10L4.5 10H2z" />
              <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.5 3.5a6.5 6.5 0 0 1 0 9" />
            </svg>
            {t.luxEscuchar}
          </button>
        )}
      </div>

      {/* Esquina: solo la cabeza. Al tocarla se abre el recuadro. */}
      <button
        ref={burbuja}
        type="button"
        onClick={abrirLux}
        aria-expanded={abierto}
        aria-label={t.luxAbrir}
        data-cursor="hover"
        className={`pointer-events-auto relative block h-20 w-20 outline-none transition-[opacity,transform] duration-500 ease-cine focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white/60 motion-reduce:transition-none md:h-24 md:w-24 ${
          abierto ? 'pointer-events-none scale-75 opacity-0' : 'scale-100 opacity-100 hover:scale-105'
        }`}
      >
        {!abierto && <Cabeza voz={voz} escala={1} className="absolute inset-0" />}
      </button>
    </div>
  );
}
