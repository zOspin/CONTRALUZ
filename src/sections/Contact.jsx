import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import FotoEsfera from '../components/FotoEsfera';
import TituloEclipse from '../components/TituloEclipse';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { EMAIL, FORMULARIO, chatWhatsApp } from '../data/contacto';
import { COTIZAR, mensajeWhatsApp } from '../data/cotizar';
import { VIGENCIA } from '../data/legal';
import InstagramLink from '../components/InstagramLink';
import WhatsAppLink, { WhatsAppMarca } from '../components/WhatsAppLink';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL_RE = /^\+?[\d\s().-]{7,20}$/;

const CAMPO =
  'mt-2 block w-full border-b border-white/15 bg-transparent pb-3 pt-1 text-lg text-bone placeholder:text-smoke/80 focus:outline-none';

const FICHA =
  'inline-flex min-h-[44px] items-center rounded-full border border-bone/20 px-4 text-sm text-bone/75 transition-colors duration-300 hover:border-bone/60 hover:text-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember lg:min-h-[40px] lg:px-3';

const AREAS = ['1–10 m²', '11–20 m²', '21–60 m²', '61–100 m²', '101–250 m²', '250+ m²'];

// Para Lux: el rango de unos metros, y el servicio y el tipo por nombre.
const TOPES = [10, 20, 60, 100, 250, Infinity];
const SERVICIO_LUX = { diseno: 0, render: 1, supervision: 2, social: 3 };
const TIPOS_LUX = [
  ['interior', 'residencial', 'comercial'],
  ['interior', 'residencial', 'comercial', 'exterior'],
];

// Lo que se puede cotizar: los de la seccion Servicios y, al final, el aporte social.
const cotizables = (t) => [...t.servicios.map((s) => s.title), t.aporteSocial];

// Lo que la persona va llenando. `tipos`: por cada servicio, los marcados.
const VACIO = {
  servicios: [],
  tipos: {},
  area: null,
  ciudad: '',
  plazo: null,
  detalle: '',
  nombre: '',
  contacto: '',
  autoriza: false,
};

const alternar = (lista, x) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x].sort());

/** Los datos ya con nombre, en el idioma pedido (el correo va en espanol). */
const enTexto = (d, lang) => {
  const t = UI[lang];
  return {
    nombre: d.nombre.trim(),
    servicios: d.servicios.map((i) => ({
      nombre: cotizables(t)[i],
      tipos: (d.tipos[i] ?? []).map((k) => t.subServices[i][k]),
    })),
    area: AREAS[d.area],
    ciudad: d.ciudad.trim(),
    plazo: COTIZAR[lang].plazos[d.plazo],
    detalle: d.detalle.trim(),
  };
};

/** Una fila de opciones redondeadas. Con `unica`, tocar la elegida la quita. */
function Fichas({ titulo, opciones, name, elegidas, onElegir, unica = false }) {
  return (
    <fieldset>
      <legend className="label">{titulo}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {opciones.map((o, k) => (
          <label key={k} className="cursor-pointer" data-cursor="hover">
            <input
              type={unica ? 'radio' : 'checkbox'}
              name={name}
              checked={elegidas.includes(k)}
              onChange={() => onElegir(k)}
              onClick={unica && elegidas.includes(k) ? () => onElegir(null) : undefined}
              className="peer sr-only"
            />
            <span className={FICHA}>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Seccion Cotizar, en tres pasos cortos: que necesita, un poco del proyecto
 * (opcional) y como seguimos. Al final elige: WhatsApp, con el resumen ya
 * escrito, o el correo del estudio por FormSubmit (FORMULARIO), sin salir de la
 * pagina. Debajo, los datos de contacto directo.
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
  const panel = useRef(null);
  const titulo = useRef(null);
  const [paso, setPaso] = useState(0);
  const [d, setD] = useState(VACIO);
  const [sent, setSent] = useState(false);
  // { campo, texto }: el aviso y el campo que hay que corregir.
  const [error, setError] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];
  const c = COTIZAR[lang];

  const poner = (cambio) => {
    setD((a) => ({ ...a, ...cambio }));
    setError(null);
  };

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
        scrollTrigger: { trigger: '[data-contact-reveal]', start: 'top 92%', once: true },
      });

      gsap.from('[data-directo] > *', {
        y: coarse ? 32 : 60,
        opacity: 0,
        duration: coarse ? 1.2 : 2,
        stagger: 0.16,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-directo]', start: 'top 80%', once: true },
      });
    }, root);

    return () => ctx.revert();
  }, [reduced, coarse]);

  // Al cambiar de paso, el foco va al titulo nuevo (lectores de pantalla) y, si
  // el comienzo del panel quedo arriba, la pagina vuelve a el.
  const vista = sent ? 3 : paso;
  const anterior = useRef(vista);
  useEffect(() => {
    if (anterior.current === vista) return;
    anterior.current = vista;
    titulo.current?.focus({ preventScroll: true });
    const arriba = panel.current.getBoundingClientRect().top;
    if (arriba > 72 && arriba < window.innerHeight * 0.5) return;
    // En pixeles y no por elemento: Lenis mediria desde su propia posicion, que
    // puede ir atrasada si el alto del panel acaba de cambiar.
    const destino = Math.max(0, window.scrollY + arriba - 88);
    if (window.__lenis) window.__lenis.scrollTo(destino, { duration: 0.8 });
    else window.scrollTo(0, destino);
  }, [vista]);

  // Lux abre Cotizar con lo que pidio la persona ya marcado, en el segundo paso.
  useEffect(() => {
    const abrir = (p) => {
      if (!p) return;
      window.__luxCotizar = null;
      const i = SERVICIO_LUX[p.servicio];
      if (i == null) return;
      const k = i < 2 ? TIPOS_LUX[i].indexOf(p.tipo) : -1;
      setD((a) => ({
        ...a,
        servicios: a.servicios.includes(i) ? a.servicios : [...a.servicios, i].sort(),
        tipos: k < 0 ? a.tipos : { ...a.tipos, [i]: [k] },
        area: p.metros ? TOPES.findIndex((tope) => p.metros <= tope) : a.area,
      }));
      setSent(false);
      setPaso(1);
    };
    abrir(window.__luxCotizar);
    const alPedir = (e) => abrir(e.detail);
    window.addEventListener('contraluz:lux-cotizar', alPedir);
    return () => window.removeEventListener('contraluz:lux-cotizar', alPedir);
  }, []);

  // El borde del panel se enciende cerca del cursor; sin el, del lado del eclipse.
  const alumbrar = (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const c = el.getBoundingClientRect();
    el.style.setProperty('--luz-x', `${Math.round(e.clientX - c.left)}px`);
    el.style.setProperty('--luz-y', `${Math.round(e.clientY - c.top)}px`);
  };
  const apagar = (e) => {
    e.currentTarget.style.removeProperty('--luz-x');
    e.currentTarget.style.removeProperty('--luz-y');
  };

  const avisar = (campo, texto) => {
    setError({ campo, texto });
    panel.current.querySelector(`[name=${campo}]`)?.focus();
  };
  const ir = (n) => {
    setError(null);
    setFallo(false);
    setPaso(n);
  };

  // En los dos primeros pasos avanza; en el ultimo, envia al correo.
  const onSubmit = async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (paso === 0 && !d.servicios.length) return avisar('servicio', c.errServicio);
    if (paso < 2) return ir(paso + 1);

    const contacto = d.contacto.trim();
    const esCorreo = contacto.includes('@');
    setFallo(false);
    if (!d.nombre.trim()) return avisar('name', c.errNombre);
    if (!(esCorreo ? EMAIL_RE : TEL_RE).test(contacto)) return avisar('contacto', c.errContacto);
    if (!d.autoriza) return avisar('consent', t.errConsent);
    // Campo trampa: solo un robot lo llena.
    if (e.currentTarget._honey.value) return;

    // El correo va siempre en espanol, sin importar el idioma de la pagina.
    const x = enTexto(d, 'es');
    setError(null);
    setEnviando(true);
    try {
      const res = await fetch(FORMULARIO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          Nombre: x.nombre,
          [esCorreo ? 'Email' : 'WhatsApp']: contacto,
          Servicio: x.servicios.map((s) => (s.tipos.length ? `${s.nombre} (${s.tipos.join(', ')})` : s.nombre)).join(', '),
          Área: x.area || '—',
          Ciudad: x.ciudad || '—',
          'Para cuándo': x.plazo || '—',
          Mensaje: x.detalle || '—',
          Idioma: IDIOMA_CORREO[lang] || lang,
          // Prueba de la autorizacion (Ley 1581): cuando y con que version.
          'Autorización de datos': `Sí, ${new Date().toISOString()} (política ${VIGENCIA})`,
          _subject: `${UI.es.mailSubject} — ${x.nombre}`,
          ...(esCorreo && { _replyto: contacto }),
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
      setSent(true);
      setD(VACIO);
      setPaso(0);
    } catch {
      setFallo(true);
    } finally {
      setEnviando(false);
    }
  };

  const mensaje = mensajeWhatsApp(c, enTexto(d, lang));
  const chat = { href: chatWhatsApp(mensaje), target: '_blank', rel: 'noopener noreferrer', 'data-cursor': 'hover' };
  const invalido = (campo) => (error?.campo === campo ? { 'aria-invalid': true, 'aria-describedby': 'contacto-error' } : {});
  const aviso = error && (
    <p id="contacto-error" role="alert" className="border-l-2 border-ember pl-3 text-sm text-ember">
      {error.texto}
    </p>
  );
  const atras = (
    <button
      type="button"
      onClick={() => ir(paso - 1)}
      className="min-h-[44px] px-1 text-sm text-bone/75 underline-offset-4 transition-colors hover:text-ember hover:underline"
      data-cursor="hover"
    >
      <span aria-hidden="true">← </span>
      {c.atras}
    </button>
  );

  return (
    <section ref={root} id="contacto" className="relative overflow-hidden">
      <div className="shell relative z-10">
        {/* Vista 1: en pantallas grandes el formulario va al lado del eclipse. */}
        <div className="vista pb-10 pt-24 lg:pb-8">
          <div className="my-auto grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-12 lg:grid-rows-[1fr_auto]">
            <TituloEclipse title={t.contactTitle} lado="derecha" className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-center" />

            <form
              ref={panel}
              data-contact-reveal
              onSubmit={onSubmit}
              onPointerMove={alumbrar}
              onPointerLeave={apagar}
              className="panel-luz flex flex-col rounded-3xl px-5 py-7 sm:p-9 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:min-h-[39rem]"
              noValidate
            >
              {sent ? (
                <div className="paso-entra my-auto space-y-8 py-10">
                  <p ref={titulo} tabIndex={-1} role="status" className="display text-3xl leading-tight text-bone focus:outline-none">
                    {t.sentMsg}
                  </p>
                  <a {...chat} className="inline-flex min-h-[44px] items-center gap-3 text-bone/80 transition-colors hover:text-ember">
                    <WhatsAppMarca className="h-5 w-5" />
                    {t.whatsappAria}
                  </a>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline justify-between gap-6 text-sm text-bone/75">
                    <p>{c.intro}</p>
                    <p className="shrink-0">{c.paso(paso + 1)}</p>
                  </div>
                  {/* El avance: la linea de cada paso se enciende al llegar. */}
                  <div aria-hidden="true" className="mt-4 grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((n) => (
                      <span key={n} className="h-px bg-white/15">
                        <span
                          className={`block h-px origin-left bg-ember shadow-[0_0_12px_rgba(255,255,255,0.7)] transition-transform duration-700 ease-cine ${n <= paso ? 'scale-x-100' : 'scale-x-0'}`}
                        />
                      </span>
                    ))}
                  </div>

                  <div key={paso} className="paso-entra mt-7 flex flex-1 flex-col gap-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                      <h3 ref={titulo} tabIndex={-1} className="display text-2xl leading-tight text-bone focus:outline-none sm:text-3xl">
                        {c.titulos[paso]}
                      </h3>
                      {paso < 2 && <p className="text-sm text-bone/60">{paso ? c.opcional : c.varias}</p>}
                    </div>

                    {paso === 0 && (
                      /* Casillas nativas; al marcarla, el circulo se vuelve un
                         eclipse y la fila se ilumina. */
                      <div role="group" aria-label={c.titulos[0]} className="space-y-3">
                        {cotizables(t).map((s, i) => (
                          <label
                            key={i}
                            className="servicio group flex min-h-[64px] cursor-pointer items-center gap-4 rounded-2xl border border-white/10 px-5 py-3 text-bone/80 hover:text-bone"
                            data-cursor="hover"
                          >
                            <input
                              type="checkbox"
                              name="servicio"
                              checked={d.servicios.includes(i)}
                              onChange={() => poner({ servicios: alternar(d.servicios, i) })}
                              {...invalido('servicio')}
                              className="peer sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className="eclipse-casilla h-6 w-6 shrink-0 rounded-full border border-bone/40 group-hover:border-bone peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ember"
                            />
                            <span className="min-w-0 hyphens-auto break-words text-lg leading-snug peer-checked:text-bone">{s}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {paso === 1 && (
                      <>
                        {d.servicios
                          .filter((i) => t.subServices[i])
                          .map((i, _, varios) => (
                            <Fichas
                              key={i}
                              titulo={varios.length > 1 ? cotizables(t)[i] : c.tipo}
                              name={`tipo${i}`}
                              opciones={t.subServices[i]}
                              elegidas={d.tipos[i] ?? []}
                              onElegir={(k) => poner({ tipos: { ...d.tipos, [i]: alternar(d.tipos[i] ?? [], k) } })}
                            />
                          ))}
                        <Fichas titulo={c.area} name="area" opciones={AREAS} unica elegidas={[d.area]} onElegir={(area) => poner({ area })} />
                        <Fichas titulo={c.plazo} name="plazo" opciones={c.plazos} unica elegidas={[d.plazo]} onElegir={(plazo) => poner({ plazo })} />
                        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
                          <div className="campo">
                            <label htmlFor="ciudad" className="label">
                              {c.ciudad}
                            </label>
                            <input
                              id="ciudad"
                              name="ciudad"
                              type="text"
                              maxLength={80}
                              autoComplete="address-level2"
                              placeholder={c.ciudadPh}
                              value={d.ciudad}
                              onChange={(e) => poner({ ciudad: e.target.value })}
                              className={CAMPO}
                            />
                          </div>
                          <div className="campo">
                            <label htmlFor="mensaje" className="label">
                              {c.detalle}
                            </label>
                            <textarea
                              id="mensaje"
                              name="message"
                              rows={1}
                              maxLength={600}
                              placeholder={c.detallePh}
                              value={d.detalle}
                              onChange={(e) => poner({ detalle: e.target.value })}
                              className={`${CAMPO} campo-crece resize-none`}
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {paso === 2 && (
                      <>
                        <div className="campo">
                          <label htmlFor="nombre" className="label">
                            {t.nameLabel}
                          </label>
                          <input
                            id="nombre"
                            name="name"
                            type="text"
                            maxLength={80}
                            autoComplete="name"
                            placeholder={t.namePh}
                            value={d.nombre}
                            onChange={(e) => poner({ nombre: e.target.value })}
                            {...invalido('name')}
                            className={CAMPO}
                          />
                        </div>

                        <div>
                          <p className="label">{c.asi}</p>
                          <p
                            data-mensaje
                            data-lenis-prevent
                            className="mt-3 max-h-36 overflow-y-auto whitespace-pre-line break-words rounded-2xl rounded-tl-sm bg-white/[0.07] px-4 py-3 text-sm leading-relaxed text-bone/85"
                          >
                            {mensaje}
                          </p>
                        </div>

                        <a
                          {...chat}
                          className="boton-luz inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-bone px-3 text-base font-medium text-void hover:bg-ember"
                        >
                          <WhatsAppMarca className="h-6 w-6 shrink-0" />
                          {c.porWhatsApp}
                        </a>

                        <div className="flex items-center gap-4 text-sm text-bone/60">
                          <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
                          {c.oBien}
                          <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
                        </div>

                        <div className="campo">
                          <label htmlFor="contacto-dato" className="label">
                            {c.contacto}
                          </label>
                          <input
                            id="contacto-dato"
                            name="contacto"
                            type="text"
                            inputMode="email"
                            autoCapitalize="none"
                            maxLength={120}
                            autoComplete="email"
                            placeholder={t.emailPh}
                            value={d.contacto}
                            onChange={(e) => poner({ contacto: e.target.value })}
                            {...invalido('contacto')}
                            className={CAMPO}
                          />
                        </div>

                        <label className="flex cursor-pointer items-start gap-4 text-sm leading-relaxed text-bone/80" data-cursor="hover">
                          <input
                            type="checkbox"
                            name="consent"
                            checked={d.autoriza}
                            onChange={(e) => poner({ autoriza: e.target.checked })}
                            {...invalido('consent')}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className="eclipse-casilla h-6 w-6 shrink-0 rounded-full border border-bone/40 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ember"
                          />
                          <span>
                            {t.consent[0]}
                            <Link to="/privacidad" target="_blank" className="text-bone underline underline-offset-4 hover:text-ember">
                              {t.consent[1]}
                            </Link>
                            {t.consent[2]}
                          </span>
                        </label>

                        {/* Trampa para robots: oculta para las personas. */}
                        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

                        {fallo && (
                          <p role="alert" className="text-sm leading-relaxed text-ember">
                            {t.errSend}{' '}
                            <a href={`mailto:${EMAIL}`} className="underline underline-offset-4">
                              {EMAIL}
                            </a>
                          </p>
                        )}
                      </>
                    )}

                    {aviso}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-2">
                      {paso === 0 ? (
                        <a
                          {...chat}
                          className="order-2 inline-flex min-h-[44px] items-center gap-2.5 text-sm text-bone/75 transition-colors hover:text-ember sm:order-none"
                        >
                          <WhatsAppMarca className="h-4 w-4 shrink-0" />
                          {c.directo}
                        </a>
                      ) : (
                        atras
                      )}
                      {paso < 2 ? (
                        <button
                          type="submit"
                          className={`boton-luz group inline-flex items-center justify-between gap-6 rounded-full bg-bone py-1.5 pl-7 pr-1.5 text-base font-medium text-void hover:bg-ember ${paso ? '' : 'w-full sm:w-auto'}`}
                          data-cursor="hover"
                        >
                          {c.seguir}
                          <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-void text-bone">
                            <span className="transition-transform duration-400 ease-cine group-hover:translate-x-1">→</span>
                          </span>
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={enviando}
                          aria-busy={enviando}
                          className="inline-flex min-h-[48px] items-center rounded-full border border-bone/40 px-6 text-sm text-bone transition-colors duration-400 hover:border-ember hover:bg-ember hover:text-void disabled:cursor-wait disabled:opacity-60"
                          data-cursor="hover"
                        >
                          {enviando ? t.sendingBtn : c.porCorreo}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </form>

            <div data-contact-reveal className="lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:justify-self-end">
              <h3 className="label">{c.despues}</h3>
              <ol className="mt-4 space-y-2.5 text-base text-bone/85">
                {c.pasosDespues.map((p, i) => (
                  <li key={i} className="flex gap-4">
                    <span aria-hidden="true" className="w-3 text-bone/50">{i + 1}</span>
                    {p}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Vista 2: los datos directos, la foto del arquitecto y el pie. */}
        <div className="vista pt-24">
          <aside
            data-directo
            className="my-auto grid grid-cols-1 items-center gap-x-16 gap-y-24 lg:grid-cols-12"
          >
            <div className="space-y-12 lg:col-span-6 lg:space-y-10">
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
                <span className="label">WhatsApp</span>
                <div className="mt-3">
                  <WhatsAppLink
                    iconClassName="h-7 w-7"
                    className="text-base text-bone min-[390px]:text-lg sm:text-xl md:text-2xl lg:text-base xl:text-xl 2xl:text-2xl"
                  />
                </div>
              </div>
            </div>

            <FotoEsfera
              src="/estudio/arquitecto-lejos.webp"
              alt={`Santiago Quintero Ospina, ${t.signRole}`}
              className="mx-auto w-[min(27rem,72vw)] lg:col-span-6 lg:mr-6"
            />
          </aside>

          <div className="mt-24 flex flex-col gap-2 border-t border-white/10 py-6 text-center md:flex-row md:items-center md:justify-between md:text-left lg:mt-16">
            <p className="label">© {new Date().getFullYear()} CONTRA/LUZ</p>
            <nav className="flex flex-wrap justify-center gap-x-6">
              <Link to="/terminos" data-cursor="hover" className="label py-1.5 transition-colors hover:text-ember">
                {t.legalTerms}
              </Link>
              <Link to="/privacidad" data-cursor="hover" className="label py-1.5 transition-colors hover:text-ember">
                {t.legalPrivacy}
              </Link>
            </nav>
            <p className="label">{t.rights}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
