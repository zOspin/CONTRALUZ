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

/**
 * Seccion Cotizar: formulario corto (nombre, email, servicio y mensaje) que se envia a
 * EMAIL por FormSubmit (FORMULARIO), sin salir de la pagina. A la derecha,
 * los datos de contacto directo. Si el envio falla, ofrece escribir al correo.
 */
export default function Contact() {
  const root = useRef(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [fallo, setFallo] = useState(false);
  const [enviando, setEnviando] = useState(false);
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
    // El correo va siempre en espanol, sin importar el idioma de la pagina.
    const servicios = [...form.querySelectorAll('input[name=servicio]:checked')].map(
      (c) => UI.es.services3[Number(c.value)]
    );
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
          Idioma: lang === 'en' ? 'Inglés' : 'Español',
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
                  <label
                    key={s}
                    className="group flex min-h-[56px] cursor-pointer items-center gap-4 px-5 text-bone/80 transition-colors hover:text-bone"
                    data-cursor="hover"
                  >
                    <input type="checkbox" name="servicio" value={i} className="peer sr-only" />
                    <span
                      aria-hidden="true"
                      className="flex h-5 w-5 shrink-0 items-center justify-center border border-bone/40 text-[13px] leading-none text-transparent transition-colors group-hover:border-bone peer-checked:border-bone peer-checked:bg-bone peer-checked:text-void peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ember"
                    >
                      ✓
                    </span>
                    <span className="text-lg peer-checked:text-bone">{s}</span>
                  </label>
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
