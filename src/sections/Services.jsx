import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import TituloEclipse from '../components/TituloEclipse';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

/** Servicios: las etapas del documento de marca (FEELING), de la idea a la obra. */
export default function Services() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  const SERVICIOS = [1, 2, 3, 4, 5].map((i) => ({
    title: t[`proc${i}t`],
    text: t[`proc${i}x`],
  }));

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-servicio]', {
        y: coarse ? 30 : 60,
        opacity: 0,
        duration: coarse ? 1.1 : 2,
        stagger: 0.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-servicio]', start: 'top 92%', once: true },
      });
    }, root);

    return () => ctx.revert();
  }, [reduced, coarse]);

  return (
    // Sin scroll-mt: al llegar desde el menu, la seccion de arriba ya no asoma.
    <section ref={root} id="servicios" className="relative py-24 md:py-36">
      <div className="rule-grid eclipse-guias" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ left: `${(i / 4) * 100}%` }} />
        ))}
      </div>

      <div className="shell relative z-10">
        <TituloEclipse title={t.services} lado="derecha" className="mb-14 md:mb-16" />

        <ul className="grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-5">
          {SERVICIOS.map((s) => (
            <li key={s.title} data-servicio>
              <span aria-hidden="true" className="block h-px w-full bg-white/15" />
              <h3 className="display mt-5 text-[7vw] leading-none text-bone sm:text-[3.4vw] lg:text-[1.5rem]">
                {s.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-bone/75">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
