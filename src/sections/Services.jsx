import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import TituloEclipse from '../components/TituloEclipse';
import ProjectImage from '../components/ProjectImage';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { getProject, localizeProject } from '../data/projects';

// Obras destacadas en supervision de obra, en orden (maximo tres).
const OBRAS = ['casa-l', 'azahar', 'casa-martinez'].map(getProject).filter(Boolean);
const COLUMNAS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' };

/** Servicios: diseno, visualizacion y supervision de obra (con obras destacadas). */
export default function Services() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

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
    <section ref={root} id="servicios" className="vista relative pb-10 pt-[var(--aire)]">
      <div className="rule-grid eclipse-guias" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ left: `${(i / 3) * 100}%` }} />
        ))}
      </div>

      <div className="shell relative z-10 flex flex-1 flex-col">
        <TituloEclipse title={t.services} lado="derecha" className="mb-10" />

        <ul className="my-auto grid grid-cols-1 gap-x-12 gap-y-14 lg:grid-cols-3">
          {t.servicios.map((s) => (
            <li key={s.title} data-servicio>
              <span aria-hidden="true" className="block h-px w-full bg-white/15" />
              <h3 className="display mt-5 text-[7vw] leading-none text-bone sm:text-[2rem] lg:text-[1.75rem]">
                {s.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-bone/75">{s.text}</p>

              {s.items && (
                <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {s.items.map((item) => (
                    <li key={item} className="text-[0.95rem] leading-snug text-bone">
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {s.obras && OBRAS.length > 0 && (
                <div className="mt-5">
                  <span className="label">{s.obras}</span>
                  <ul className={`mt-3 grid gap-3 ${COLUMNAS[OBRAS.length]}`}>
                    {OBRAS.map((obra) => {
                      const p = localizeProject(obra, lang);
                      return (
                        <li key={p.id}>
                          <Link
                            to={`/proyecto/${p.id}`}
                            className="group block focus-visible:outline-ember"
                            data-cursor="hover"
                          >
                            <ProjectImage
                              src={p.cover}
                              alt={p.alt}
                              aspect={OBRAS.length === 1 ? 'aspect-[21/9]' : 'aspect-[4/3]'}
                              className="rounded-xl"
                              viva
                              sizes="(min-width: 1024px) 30vw, 90vw"
                            />
                            <span className="mt-2 block text-sm text-bone/80 transition-colors duration-500 group-hover:text-ember">
                              {p.name}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
