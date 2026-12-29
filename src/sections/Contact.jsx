import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import FotoEsfera from '../components/FotoEsfera';
import TituloEclipse from '../components/TituloEclipse';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { EMAIL, chatWhatsApp } from '../data/contacto';
import { COTIZAR, mensajeWhatsApp } from '../data/cotizar';
import { luzCursor } from '../components/luzCursor';
import Versiculo from '../components/Versiculo';
import InstagramLink from '../components/InstagramLink';
import WhatsAppLink, { WhatsAppMarca } from '../components/WhatsAppLink';

const CAMPO =
  'mt-2 block w-full border-b border-white/15 bg-transparent pb-3 pt-1 text-lg text-bone placeholder:text-smoke/80 focus:outline-none';

const FICHA =
  'inline-flex min-h-[2.75rem] items-center rounded-full border border-bone/20 px-4 text-sm text-bone/75 transition-colors duration-300 hover:border-bone/60 hover:text-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember lg:min-h-[2.5rem] lg:px-3';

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
  autoriza: false,
};

const alternar = (lista, x) => (lista.includes(x) ? lista.filter((y) => y !== x) : [...lista, x].sort());

/** Los datos ya con nombre, en el idioma pedido. */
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
    autoriza: d.autoriza,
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

/** El mensaje como se vera en el chat: *negrita* y _cursiva_ de WhatsApp. */
const conFormato = (texto) =>
  texto.split(/(\*[^*\n]+\*|_[^_\n]+_)/).map((x, i) => {
    if (i % 2 === 0) return x;
    return x[0] === '*' ? (
      <strong key={i} className="font-semibold text-bone">
        {x.slice(1, -1)}
      </strong>
    ) : (
      <span key={i} className="text-bone/60">
        {x.slice(1, -1)}
      </span>
    );
  });

/**
 * Seccion Cotizar, en tres pasos cortos: que necesita, un poco del proyecto
 * (opcional) y revisar. Al final abre el WhatsApp del estudio con el resumen ya
 * escrito: la persona solo presiona enviar. Debajo, los datos de contacto directo.
 */
export default function Contact() {
  const root = useRef(null);
  const panel = useRef(null);
  const titulo = useRef(null);
  const [paso, setPaso] = useState(0);
  const [d, setD] = useState(VACIO);
  const [sent, setSent] = useState(false);
  // { campo, texto }: el aviso y el campo que hay que corregir.
  const [error, setError] = useState(null);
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

  const avisar = (campo, texto) => {
    setError({ campo, texto });
    panel.current.querySelector(`[name=${campo}]`)?.focus();
  };
  const ir = (n) => {
    setError(null);
    setPaso(n);
  };

  const mensaje = mensajeWhatsApp(c, enTexto(d, lang));
  const enChat = (texto) => ({ href: chatWhatsApp(texto), target: '_blank', rel: 'noopener noreferrer', 'data-cursor': 'hover' });

  // En los dos primeros pasos avanza; en el ultimo, abre el chat con el mensaje.
  const onSubmit = (e) => {
    e.preventDefault();
    if (paso === 0 && !d.servicios.length) return avisar('servicio', c.errServicio);
    if (paso < 2) return ir(paso + 1);
    if (!d.nombre.trim()) return avisar('name', c.errNombre);
    if (!d.autoriza) return avisar('consent', t.errConsent);
    setError(null);
    window.open(chatWhatsApp(mensaje), '_blank', 'noopener,noreferrer');
    setSent(true);
  };
  const otra = () => {
    setD(VACIO);
    setPaso(0);
    setSent(false);
  };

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
      className="min-h-[2.75rem] px-1 text-sm text-bone/75 underline-offset-4 transition-colors hover:text-ember hover:underline"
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
          <div className="my-auto grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-12">
            <TituloEclipse title={t.contactTitle} lado="derecha" className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-center" />

            <form
              ref={panel}
              data-contact-reveal
              onSubmit={onSubmit}
              {...luzCursor}
              className="panel-luz flex flex-col rounded-3xl px-5 py-7 sm:p-9 lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:min-h-[39rem]"
              noValidate
            >
              {sent ? (
                <div className="paso-entra my-auto py-10">
                  <p ref={titulo} tabIndex={-1} role="status" className="display text-3xl leading-tight text-bone focus:outline-none">
                    {c.listo}
                  </p>
                  <p className="mt-4 text-lg leading-relaxed text-bone/75">{c.listoTexto}</p>
                  <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
                    <a
                      {...enChat(mensaje)}
                      className="boton-luz inline-flex min-h-[3.5rem] items-center gap-2.5 rounded-full bg-bone px-7 text-base font-medium text-void hover:bg-ember"
                    >
                      <WhatsAppMarca className="h-6 w-6 shrink-0" />
                      {c.abrirOtra}
                    </a>
                    <button
                      type="button"
                      onClick={otra}
                      className="min-h-[2.75rem] text-sm text-bone/75 underline-offset-4 transition-colors hover:text-ember hover:underline"
                      data-cursor="hover"
                    >
                      {c.otra}
                    </button>
                  </div>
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
                            className="servicio group flex min-h-[4rem] cursor-pointer items-center gap-4 rounded-2xl border border-white/10 px-5 py-3 text-bone/80 hover:text-bone"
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
                            tabIndex={0}
                            className="mt-3 whitespace-pre-line break-words rounded-2xl rounded-tl-sm bg-white/[0.07] px-4 py-3 lg:max-h-60 lg:overflow-y-auto lg:pb-9 lg:[mask-image:linear-gradient(#000_80%,transparent)] text-sm leading-relaxed text-bone/85"
                          >
                            {conFormato(mensaje)}
                          </p>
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

                      </>
                    )}

                    {aviso}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-2">
                      {paso === 0 ? (
                        <a
                          {...enChat(c.saludo)}
                          className="order-2 inline-flex min-h-[2.75rem] items-center gap-2.5 text-sm text-bone/75 transition-colors hover:text-ember sm:order-none"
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
                          className="boton-luz inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2.5 rounded-full bg-bone px-7 text-base font-medium text-void hover:bg-ember sm:w-auto"
                          data-cursor="hover"
                        >
                          <WhatsAppMarca className="h-6 w-6 shrink-0" />
                          {c.enviar}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>

        {/* Vista 2: los datos directos y la foto del arquitecto. */}
        <div className="vista py-24">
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
        </div>

        {/* Vista 3: el cierre, un versiculo sobre la luz, y el pie. */}
        <div className="vista pt-24">
          <div className="my-auto py-10">
            <Versiculo />
          </div>

          <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-center md:flex-row md:items-center md:justify-between md:text-left">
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
