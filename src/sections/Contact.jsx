import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import SectionHeading from '../components/SectionHeading';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { EMAIL, FORMULARIO, WHATSAPP } from '../data/contacto';
import { TIPOS, ETAPAS, PRESUPUESTOS, buscar } from '../data/cotizar';
import InstagramLink from '../components/InstagramLink';
import Logo from '../components/Logo';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CAMPO =
  'mt-3 w-full border-b border-white/15 bg-transparent pb-3 text-lg text-bone placeholder:text-smoke/80 transition-colors focus:border-ember focus:outline-none disabled:opacity-40';

/** Titulo de un campo, con * si es obligatorio o "(opcional)". */
function Etiqueta({ htmlFor, texto, obligatorio, opcional, as: Tag = 'label' }) {
  return (
    <Tag htmlFor={htmlFor} className="label">
      {texto}
      {obligatorio && <span aria-hidden="true"> *</span>}
      {opcional && <span className="normal-case tracking-normal text-smoke/70"> ({opcional})</span>}
    </Tag>
  );
}

/**
 * Grupo de opciones como botones: radios nativos (teclado y lectores de
 * pantalla funcionan solos) dibujados como fichas. La elegida va en blanco.
 */
function Opciones({ name, legend, opciones, lang, obligatorio, opcional, onChange }) {
  return (
    <fieldset>
      <Etiqueta as="legend" texto={legend} obligatorio={obligatorio} opcional={opcional} />
      <div className="mt-4 flex flex-wrap gap-2">
        {opciones.map((o) => (
          <label key={o.id} className="cursor-pointer" data-cursor="hover">
            <input type="radio" name={name} value={o.id} onChange={onChange} className="peer sr-only" />
            <span className="inline-flex min-h-[44px] items-center border border-bone/20 px-4 text-sm text-bone/75 transition-colors duration-300 hover:border-bone/60 hover:text-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember">
              {o[lang]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Seccion Cotizar: un formulario de cotizacion (tipo de proyecto, etapa,
 * ubicacion, area, presupuesto, telefono y mensaje) que se envia a EMAIL por
 * FormSubmit (FORMULARIO), sin salir de la pagina. El correo llega en espanol,
 * ordenado en una tabla y con un asunto que ya dice de que se trata. Si el envio
 * falla, ofrece escribir directo al correo.
 */
export default function Contact() {
  const root = useRef(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fallo, setFallo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [areaNoSe, setAreaNoSe] = useState(false);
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
    const tipo = buscar(TIPOS, v('tipo'));
    const etapa = buscar(ETAPAS, v('etapa'));
    const presupuesto = buscar(PRESUPUESTOS, v('presupuesto'));
    const lugar = v('lugar');
    const area = areaNoSe ? 'No sabe' : v('area') && `${v('area').replace(/\s*m(²|2)\s*$/i, '')} m²`;
    setFallo(false);

    if (!name || !email || !tipo || !message) {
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
    const asunto = [t.mailSubject, lugar ? `${tipo.es} en ${lugar}` : tipo.es, name].join(' — ');
    const NA = '—';
    try {
      const res = await fetch(FORMULARIO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          Nombre: name,
          Email: email,
          Teléfono: v('telefono') || NA,
          'Tipo de proyecto': tipo.es,
          Etapa: etapa?.es || NA,
          Ubicación: lugar || NA,
          Área: area || NA,
          Presupuesto: presupuesto?.es || NA,
          Mensaje: message,
          Idioma: lang === 'en' ? 'Inglés' : 'Español',
          _subject: asunto,
          _replyto: email,
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
      setSent(true);
      form.reset();
      setAreaNoSe(false);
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
        <SectionHeading title={t.contactTitle} subtitle={t.contactSubtitle} />

        <div className="grid grid-cols-1 gap-x-16 gap-y-16 lg:grid-cols-12">
          <div data-contact-reveal className="lg:col-span-7">
            <p className="max-w-xl text-base leading-relaxed text-bone/70">{t.quoteIntro}</p>

            <form onSubmit={onSubmit} onChange={limpiarAviso} className="mt-12 space-y-10" noValidate>
              <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
                <div>
                  <Etiqueta htmlFor="nombre" texto={t.nameLabel} obligatorio />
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
                  <Etiqueta htmlFor="email" texto={t.emailLabel} obligatorio />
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
                <div className="md:col-span-2">
                  <Etiqueta htmlFor="telefono" texto={t.phoneLabel} opcional={t.optional} />
                  <input
                    id="telefono"
                    name="telefono"
                    type="tel"
                    maxLength={30}
                    autoComplete="tel"
                    placeholder={t.phonePh}
                    className={CAMPO}
                  />
                </div>
              </div>

              <Opciones name="tipo" legend={t.typeLabel} opciones={TIPOS} lang={lang} obligatorio />
              <Opciones name="etapa" legend={t.stageLabel} opciones={ETAPAS} lang={lang} opcional={t.optional} />

              <div className="grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
                <div>
                  <Etiqueta htmlFor="lugar" texto={t.placeLabel} opcional={t.optional} />
                  <input
                    id="lugar"
                    name="lugar"
                    type="text"
                    maxLength={80}
                    autoComplete="address-level2"
                    placeholder={t.placePh}
                    className={CAMPO}
                  />
                </div>
                <div>
                  <Etiqueta htmlFor="area" texto={t.areaLabel} opcional={t.optional} />
                  <div className="flex items-end gap-4">
                    <input
                      id="area"
                      name="area"
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder={t.areaPh}
                      disabled={areaNoSe}
                      className={CAMPO}
                    />
                    <label className="mb-2 shrink-0 cursor-pointer" data-cursor="hover">
                      <input
                        type="checkbox"
                        checked={areaNoSe}
                        onChange={(e) => setAreaNoSe(e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="inline-flex min-h-[44px] items-center border border-bone/20 px-4 text-sm text-bone/75 transition-colors duration-300 hover:border-bone/60 hover:text-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember">
                        {t.areaUnknown}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <Opciones
                name="presupuesto"
                legend={t.budgetLabel}
                opciones={PRESUPUESTOS}
                lang={lang}
                opcional={t.optional}
              />

              <div>
                <Etiqueta htmlFor="mensaje" texto={t.msgLabel} obligatorio />
                <textarea
                  id="mensaje"
                  name="message"
                  rows={4}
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
                className="group disabled:cursor-wait disabled:opacity-60 relative inline-flex items-center gap-4 overflow-hidden border border-bone/25 px-8 py-4 font-mono text-xs uppercase tracking-wide3 text-bone transition-colors duration-400 hover:border-ember hover:text-ember"
                data-cursor="hover"
              >
                {enviando ? t.sendingBtn : t.sendBtn}
                <span className="transition-transform duration-400 ease-cine group-hover:translate-x-1.5">→</span>
              </button>
            </form>
          </div>

          <aside
            data-contact-reveal
            className="space-y-12 border-t border-white/10 pt-12 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-16 lg:pt-0"
          >
            <div>
              <span className="label">{t.nextLabel}</span>
              <ol className="mt-6 space-y-6">
                {t.nextSteps.map(([titulo, texto], i) => (
                  <li key={titulo} className="grid grid-cols-[2.25rem_1fr] gap-x-2">
                    <span className="font-mono text-xs leading-7 text-smoke">0{i + 1}</span>
                    <div>
                      <p className="text-lg text-bone">{titulo}</p>
                      <p className="mt-1 text-sm leading-relaxed text-bone/60">{texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-white/10 pt-12">
              <span className="label">{t.directEmail}</span>
              <a
                href={`mailto:${EMAIL}`}
                className="mt-3 block break-all font-serif text-xl text-bone transition-colors hover:text-ember md:text-2xl"
                data-cursor="hover"
              >
                {EMAIL}
              </a>
            </div>

            {WHATSAPP && (
              <div>
                <span className="label">WhatsApp</span>
                <a
                  href={`https://wa.me/${WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block font-serif text-xl text-bone transition-colors hover:text-ember md:text-2xl"
                  data-cursor="hover"
                >
                  +{WHATSAPP}
                </a>
              </div>
            )}

            <div>
              <span className="label">Instagram</span>
              <div className="mt-2">
                <InstagramLink
                  conTexto
                  iconClassName="h-7 w-7"
                  className="!justify-start font-serif text-xl text-bone md:text-2xl"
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
                <span className="text-ember/70">6.2442° N, 75.5812° W</span>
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
