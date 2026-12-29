import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import Carrete from '../components/Carrete';
import TituloEclipse from '../components/TituloEclipse';
import ProjectImage from '../components/ProjectImage';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { getProject } from '../data/projects';
import { FOTOS_SERVICIOS } from '../data/servicios';

/** Servicios: diseno, visualizacion y supervision de obra, cada uno con sus imagenes (data/servicios.js). */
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
    <section ref={root} id="servicios" className="vista relative pb-10 pt-[var(--aire)] lg:pb-4 lg:[--aire:5.5rem]">
      <div className="rule-grid eclipse-guias" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ left: `${(i / 3) * 100}%` }} />
        ))}
      </div>

      <div className="shell relative z-10 flex flex-1 flex-col">
        <TituloEclipse title={t.services} lado="derecha" className="mb-10 lg:mb-0" />

        <Carrete className="my-auto gap-x-12 gap-y-14 md:grid md:grid-cols-1 lg:grid-cols-3">
          {t.servicios.map((s, n) => (
            <li key={s.title} data-servicio className={`flex flex-col ${n < 2 ? 'lg:-mt-32' : ''}`}>
              <span aria-hidden="true" className="hidden h-px w-full bg-white/15 md:block" />
              <h3 className="display text-[1.6rem] leading-none text-bone md:mt-5 md:text-[2rem] lg:text-[1.75rem]">
                {s.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-bone/75">{s.text}</p>

              {s.items && (
                // Cada opcion en una sola linea: dos columnas donde caben, si no una.
                <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-[auto_auto] lg:grid-cols-1 xl:grid-cols-[auto_auto]">
                  {s.items.map((item) => (
                    <li key={item} className="text-[0.95rem] leading-snug text-bone">
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              {FOTOS_SERVICIOS[n]?.length > 0 && (
                <div className="mt-7 flex flex-1 flex-col lg:mt-5">
                  <span className="label">{s.fotos}</span>
                  <ul
                    className={`mt-3 grid flex-1 gap-3 lg:grid-rows-[1fr_auto] ${
                      FOTOS_SERVICIOS[n].length > 3 ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    {FOTOS_SERVICIOS[n].map(([id, foto, pie], i) => {
                      const { name } = getProject(id);
                      const grande = i === 0;
                      const texto = s.pies?.[pie] ?? name;
                      return (
                        <li key={foto} className={grande ? 'col-span-full flex flex-col' : undefined}>
                          <Link
                            to={`/proyecto/${id}`}
                            className={`group focus-visible:outline-ember ${grande ? 'flex flex-1 flex-col' : 'block'}`}
                            data-cursor="hover"
                          >
                            <ProjectImage
                              src={foto}
                              alt={`${s.fotos}: ${name}${texto === name ? '' : `, ${texto}`}`}
                              aspect={`${n === 0 ? 'lg:bg-[#fafafa] lg:transition-colors lg:duration-700 lg:group-hover:bg-[#efefef] lg:[&_img]:!object-contain ' : ''}${
                                grande
                                  ? 'aspect-[21/9] lg:aspect-auto lg:min-h-[7rem] lg:flex-1 lg:[&_img]:absolute lg:[&_img]:inset-0'
                                  : pie === undefined
                                    ? 'aspect-[4/3] lg:aspect-[2/1]'
                                    : 'aspect-[3/4] lg:aspect-[21/9]'
                              }`}
                              viva
                              sizes={grande ? '(min-width: 1024px) 30vw, 92vw' : '(min-width: 1024px) 15vw, 46vw'}
                            />
                            <span className="mt-2 block text-sm text-bone/80 transition-colors duration-500 group-hover:text-ember">
                              {texto}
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
        </Carrete>
      </div>
    </section>
  );
}
