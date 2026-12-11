import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SectionHeading from '../components/SectionHeading';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { EMAIL, FORMULARIO } from '../data/contacto';
import InstagramLink from '../components/InstagramLink';
import Logo from '../components/Logo';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CAMPO =
  'mt-3 w-full border-b border-white/15 bg-transparent pb-4 text-lg text-bone placeholder:text-smoke/80 transition-colors focus:border-ember focus:outline-none';

const FICHA =
  'inline-flex min-h-[40px] items-center border border-bone/20 px-3 text-sm text-bone/75 transition-colors duration-300 hover:border-bone/60 hover:text-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember';

// Rangos de area de cada tipo de diseno (interior, residencial, comercial).
const AREAS = ['1–10 m²', '11–20 m²', '21–60 m²', '61–100 m²', '101–250 m²', '250… m²'];
const AREAS_DISENO = [AREAS, AREAS, AREAS.slice(3)];

// Para Lux: el rango de unos metros (el comercial empieza en 61 m²) y el
// servicio y tipo por nombre.
const TOPES = [10, 20, 60, 100, 250, Infinity];
const rangoDe = (metros, tipo) => {
  const i = TOPES.findIndex((tope) => metros <= tope);
  return tipo === 2 ? Math.max(0, i - 3) : i;
};
const SERVICIO_LUX = { diseno: 0, render: 1, social: 2 };
const TIPOS_LUX = [
  ['interior', 'residencial', 'comercial'],
  ['interior', 'residencial', 'comercial', 'exterior'],
];

/**
 * Opciones que se despliegan hacia el lado, una tras otra, al marcar su
 * casilla, y se recogen al desmarcarla (solo transform y opacity). Al cerrar
 * se desmontan, asi lo marcado adentro se borra solo. `tipo` radio deja una
 * sola opcion; `titulo` va adelante, como parte del despliegue.
 */
function Despliegue({ abierto, opciones, name, etiqueta, reduced, tipo = 'checkbox', titulo, onCambio, className = '' }) {
  const [montado, setMontado] = useState(abierto);
  const [visible, setVisible] = useState(abierto);

  useEffect(() => {
    if (abierto) {
      setMontado(true);
      // Dos cuadros: primero se monta cerrado y luego se abre, para que se vea el paso.
      let id2;
      const id1 = requestAnimationFrame(() => {
        id2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(id1);
        cancelAnimationFrame(id2);
      };
    }
    setVisible(false);
    const t = setTimeout(() => setMontado(false), reduced ? 0 : 320);
    return () => clearTimeout(t);
  }, [abierto, reduced]);

  if (!montado) return null;
  const extra = titulo ? 1 : 0;
  const n = opciones.length + extra;
  const paso = visible ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0';
  const anima = 'transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none';
  // Al abrir salen de izquierda a derecha; al cerrar se recogen al reves.
  const retraso = (k) => ({ transitionDelay: `${visible ? k * 60 : (n - 1 - k) * 35}ms` });

  return (
    <div role="group" aria-label={etiqueta} className={`flex flex-wrap items-center gap-2 ${className}`}>
      {titulo && (
        <span aria-hidden="true" className={`label basis-full ${anima} ${paso}`} style={retraso(0)}>
          {titulo}
        </span>
      )}
      {opciones.map((o, j) => (
        <label key={j} className={`cursor-pointer ${anima} ${paso}`} style={retraso(j + extra)} data-cursor="hover">
          <input
            type={tipo}
            name={name}
            value={j}
            disabled={!visible}
            onChange={(e) => onCambio?.(j, e.target.checked)}
            className="peer sr-only"
          />
          <span className={FICHA}>{o}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * Seccion Cotizar: formulario corto (nombre, email, servicio y mensaje) que se envia a
 * EMAIL por FormSubmit (FORMULARIO), sin salir de la pagina. A la derecha,
 * los datos de contacto directo. Si el envio falla, ofrece escribir al correo.
 */
// En el correo, el idioma en que navegaba el cliente, siempre en espanol.
const IDIOMA_CORREO = {
  es: 'Español',
  en: 'Inglés',
  fr: 'Francés',
  de: 'Alemán',
  pt: 'Portugués',
  it: 'Italiano',
  zh: 'Chino',
  ja: 'Japonés',
};

export default function Contact() {
  const root = useRef(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fallo, setFallo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [abiertos, setAbiertos] = useState([false, false, false]);
  // Tipos de diseno marcados (interior, residencial, comercial): abren su area.
  const [disenos, setDisenos] = useState([false, false, false]);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-contact-reveal]', {
        y: coarse ? 32 : 70,
        opacity: 0,
        duration: coarse ? 1.2 : 2.2,
        stagger: 0.14,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 84%', once: true },
      });

      // Logo de fondo en profundidad: sube mas lento que el scroll y se
      // acerca un poco, como un plano lejano (solo transform y opacity).
      gsap.fromTo(
        '[data-logo-fondo]',
        { yPercent: 35, scale: 0.94, opacity: 0 },
        {
          yPercent: 0,
          scale: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true },
        }
      );
    }, root);

    return () => ctx.revert();
  }, [reduced, coarse]);

  // Lux abre Cotizar con lo que pidio la persona: marca el servicio, despliega
  // sus opciones y deja elegidos el tipo y el area; ella revisa y envia.
  useEffect(() => {
    const timers = [];
    const luego = (ms, fn) => timers.push(setTimeout(fn, ms));
    // Las opciones son casillas sin estado de React: se marcan cuando ya
    // estan desplegadas (y habilitadas).
    const tildar = (selector) => {
      const input = root.current?.querySelector(selector);
      if (input && !input.checked) input.click();
    };
    const abrir = (d) => {
      if (!d) return;
      window.__luxCotizar = null;
      const i = SERVICIO_LUX[d.servicio];
      if (i == null) return;
      setAbiertos((a) => a.map((v, k) => (k === i ? true : v)));
      const k = i < 2 ? TIPOS_LUX[i].indexOf(d.tipo) : -1;
      if (k < 0) return;
      luego(450, () => tildar(`input[name=sub${i}][value="${k}"]`));
      if (i === 0 && d.metros) {
        const a = rangoDe(d.metros, k);
        if (a >= 0) luego(950, () => tildar(`input[name=area${k}][value="${a}"]`));
      }
    };
    abrir(window.__luxCotizar);
    const alPedir = (e) => abrir(e.detail);
    window.addEventListener('contraluz:lux-cotizar', alPedir);
    return () => {
      window.removeEventListener('contraluz:lux-cotizar', alPedir);
      timers.forEach(clearTimeout);
    };
  }, []);

  // Al tocar el formulario se van los avisos viejos (exito o error).
  const limpiarAviso = () => {
    if (sent) setSent(false);
    if (error) setError('');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    const form = e.currentTarget;
    const v = (campo) => (form[campo]?.value ?? '').trim();
    const name = v('name');
    const email = v('email');
    const message = v('message');
    // El correo va siempre en espanol, sin importar el idioma de la pagina.
    // Cada servicio con sus opciones entre parentesis: "Renderizado (Exterior)".
    const servicios = [...form.querySelectorAll('input[name=servicio]:checked')].map((c) => {
      const i = Number(c.value);
      // Los disenos llevan su area si la eligieron: "Diseño interior: 11–20 m²".
      const subs = [...form.querySelectorAll(`input[name=sub${i}]:checked`)].map((s) => {
        const k = Number(s.value);
        const nombre = UI.es.subServices[i][k];
        const area = i === 0 && form.querySelector(`input[name=area${k}]:checked`);
        return area ? `${nombre}: ${AREAS_DISENO[k][Number(area.value)]}` : nombre;
      });
      return subs.length ? `${UI.es.services3[i]} (${subs.join(', ')})` : UI.es.services3[i];
    });
    setFallo(false);

    if (!name || !email || !message) {
      setError(t.errRequired);
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setError(t.errEmail);
      return;
    }
    // Campo trampa: solo un robot lo llena.
    if (form._honey.value) return;

    setError('');
    setEnviando(true);
    try {
      const res = await fetch(FORMULARIO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          Nombre: name,
          Email: email,
          Servicio: servicios.join(', ') || '—',
          Mensaje: message,
          Idioma: IDIOMA_CORREO[lang] || lang,
          _subject: `${t.mailSubject} — ${name}`,
          _replyto: email,
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
      setSent(true);
      form.reset();
      setAbiertos([false, false, false]);
      setDisenos([false, false, false]);
    } catch {
      setFallo(true);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section ref={root} id="contacto" className="relative scroll-mt-24 overflow-hidden pt-24 md:pt-36">
      {/* Logo grande al fondo, detras del contenido (antes en el footer). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-28 z-0 flex justify-center px-6 md:bottom-16 md:px-10 lg:px-16"
      >
        <div data-logo-fondo className="w-full max-w-[1400px]">
          <Logo alt="" className="w-full opacity-[0.07]" />
        </div>
      </div>

      <div className="shell relative z-10">
        <SectionHeading title={t.contactTitle} />

        <div className="grid grid-cols-1 gap-x-16 gap-y-16 lg:grid-cols-12">
          <form
            data-contact-reveal
            onSubmit={onSubmit}
            onChange={limpiarAviso}
            className="space-y-12 lg:col-span-7"
            noValidate
          >
            <div>
              <label htmlFor="nombre" className="label">
                {t.nameLabel}
              </label>
              <input
                id="nombre"
                name="name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                placeholder={t.namePh}
                aria-describedby="contacto-error"
                className={CAMPO}
              />
            </div>

            <div>
              <label htmlFor="email" className="label">
                {t.emailLabel}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                maxLength={120}
                autoComplete="email"
                placeholder={t.emailPh}
                aria-describedby="contacto-error"
                className={CAMPO}
              />
            </div>

            {/* Servicio: casillas nativas (teclado y lectores de pantalla) en un
                recuadro; se pueden marcar varias y es opcional. */}
            <fieldset>
              <legend className="label">{t.serviceLabel}</legend>
              <div className="mt-4 divide-y divide-white/10 border border-bone/20">
                {t.services3.map((s, i) => (
                  <div key={i} className="flex min-h-[56px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-2">
                    <label
                      className="group flex min-h-[40px] shrink-0 cursor-pointer sm:min-w-[14.5rem] items-center gap-4 text-bone/80 transition-colors hover:text-bone"
                      data-cursor="hover"
                    >
                      <input
                        type="checkbox"
                        name="servicio"
                        value={i}
                        // Controlada: form.reset() no avisa a React y la casilla
                        // quedaria desincronizada de su despliegue.
                        checked={abiertos[i]}
                        onChange={(e) => {
                          const marcado = e.target.checked;
                          setAbiertos((a) => a.map((v, k) => (k === i ? marcado : v)));
                          // Al cerrar Diseno se cierran tambien sus areas.
                          if (i === 0 && !marcado) setDisenos([false, false, false]);
                        }}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className="flex h-5 w-5 shrink-0 items-center justify-center border border-bone/40 text-[13px] leading-none text-transparent transition-colors group-hover:border-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember"
                      >
                        ✓
                      </span>
                      <span className="text-lg peer-checked:text-bone">{s}</span>
                    </label>
                    {t.subServices[i] && (
                      <Despliegue
                        abierto={abiertos[i]}
                        opciones={t.subServices[i]}
                        name={`sub${i}`}
                        etiqueta={s}
                        reduced={reduced}
                        onCambio={
                          i === 0
                            ? (k, marcado) => setDisenos((d) => d.map((v, m) => (m === k ? marcado : v)))
                            : undefined
                        }
                      />
                    )}
                    {/* Una linea de area por cada tipo de diseno marcado. */}
                    {i === 0 &&
                      AREAS_DISENO.map((areas, k) => (
                        <Despliegue
                          key={k}
                          abierto={disenos[k]}
                          opciones={areas}
                          tipo="radio"
                          name={`area${k}`}
                          titulo={t.subServices[0][k]}
                          etiqueta={`${t.subServices[0][k]} — ${t.areaLabel}`}
                          reduced={reduced}
                          className="basis-full sm:pl-9"
                        />
                      ))}
                  </div>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="mensaje" className="label">
                {t.msgLabel}
              </label>
              <textarea
                id="mensaje"
                name="message"
                rows={5}
                required
                maxLength={2000}
                placeholder={t.msgPh}
                aria-describedby="contacto-error"
                className={`${CAMPO} resize-none leading-relaxed`}
              />
            </div>

            {/* Trampa para robots: oculta para las personas. */}
            <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            {error && (
              <p id="contacto-error" role="alert" className="font-mono text-xs text-ember">
                {error}
              </p>
            )}

            {fallo && (
              <p role="alert" className="font-mono text-xs leading-relaxed text-ember">
                {t.errSend}{' '}
                <a href={`mailto:${EMAIL}`} className="underline underline-offset-4">
                  {EMAIL}
                </a>
              </p>
            )}

            {sent && (
              <p role="status" className="border-l-2 border-ember bg-coal px-4 py-3 font-mono text-sm text-bone">
                {t.sentMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando}
              aria-busy={enviando}
              className="group disabled:cursor-wait disabled:opacity-60 relative inline-flex items-center gap-4 overflow-hidden border border-bone/25 px-9 py-5 font-mono text-xs uppercase tracking-wide3 text-bone transition-colors duration-400 hover:border-ember hover:text-ember"
              data-cursor="hover"
            >
              {enviando ? t.sendingBtn : t.sendBtn}
              <span className="transition-transform duration-400 ease-cine group-hover:translate-x-1.5">→</span>
            </button>
          </form>

          <aside
            data-contact-reveal
            className="space-y-14 border-t border-white/10 pt-12 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-16 lg:pt-0"
          >
            <div>
              <span className="label">{t.directEmail}</span>
              <a
                href={`mailto:${EMAIL}`}
                className="mt-3 block text-base text-bone transition-colors hover:text-ember min-[390px]:text-lg sm:text-xl md:text-2xl lg:text-base xl:text-xl 2xl:text-2xl"
                data-cursor="hover"
              >
                {/* Tamano que cabe en una linea en cada ancho; si una pantalla
                    muy angosta no alcanza, corta justo antes de la @. */}
                {EMAIL.split('@')[0]}
                <wbr />@{EMAIL.split('@')[1]}
              </a>
            </div>

            <div>
              <span className="label">Instagram</span>
              <div className="mt-3">
                <InstagramLink
                  conTexto
                  iconClassName="h-7 w-7"
                  className="!justify-start text-base text-bone min-[390px]:text-lg sm:text-xl md:text-2xl lg:text-base xl:text-xl 2xl:text-2xl"
                />
              </div>
            </div>

            <div>
              <span className="label">{t.officeLabel}</span>
              <p className="mt-3 font-mono text-xs leading-relaxed text-smoke">
                Urbanización Los Cabos
                <br />
                {t.officeCity}
                <br />
                <span className="text-bone/70">6.2442° N, 75.5812° W</span>
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-48 flex flex-col gap-2 border-t border-white/10 py-6 text-center md:mt-56 md:flex-row md:justify-between md:text-left lg:mt-72">
          <p className="label">© {new Date().getFullYear()} CONTRA/LUZ</p>
          <p className="label">{t.rights}</p>
        </div>
      </div>
    </section>
  );
}
