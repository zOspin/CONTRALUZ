import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import Carrete from '../components/Carrete';
import SimboloValor, { SIMBOLOS } from '../components/SimboloValor';
import TituloEclipse from '../components/TituloEclipse';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { ESENCIA } from '../data/esencia';

/** Mision o vision: el nombre grande a un lado y sus puntos al otro. */
function Proposito({ titulo, puntos, columnas, className = '' }) {
  return (
    <div data-bloque data-filosofia className={`grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-12 ${className}`}>
      <h3 data-principio className="display text-[2.75rem] leading-none text-bone lg:col-span-3 lg:text-[3.5rem]">
        {titulo}
      </h3>
      <div className="min-w-0 lg:col-span-9">
        <Carrete className={`gap-x-12 gap-y-9 md:grid ${columnas}`}>
          {puntos.map(([nombre, resumen, texto]) => (
            <li key={nombre} data-principio className="group md:max-lg:last:odd:col-span-2">
              <div className="mb-5 hidden h-px w-full bg-white/15 transition-colors duration-500 group-hover:bg-ember/60 md:block" />
              <h4 className="font-serif text-xl leading-tight text-bone">{nombre}</h4>
              <p className="mt-2 text-sm font-medium leading-snug text-bone/90">{resumen}</p>
              <p className="mt-3 text-sm leading-relaxed text-bone/65">{texto}</p>
            </li>
          ))}
        </Carrete>
      </div>
    </div>
  );
}

export default function Studio() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  const BIO = [t.bio0, t.bio1, t.bio2];
  const e = ESENCIA[lang];

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-bio]', {
        y: coarse ? 36 : 80,
        opacity: 0,
        filter: 'blur(10px)',
        duration: coarse ? 1.2 : 2.2,
        stagger: 0.16,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-bio]', start: 'top 92%', once: true },
      });

      // Los simbolos se dibujan trazo a trazo, uno detras de otro.
      gsap.utils.toArray('[data-valor]').forEach((valor, i) => {
        const tl = gsap.timeline({
          delay: i * 0.14,
          scrollTrigger: { trigger: '[data-valores]', start: 'top 84%', once: true },
        });
        tl.from(valor, { opacity: 0, duration: 0.5 }).fromTo(
          valor.querySelectorAll('[data-trazo]'),
          { strokeDasharray: 1, strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 1.6,
            stagger: { amount: 0.5 },
            ease: 'power2.inOut',
            clearProps: 'strokeDasharray,strokeDashoffset',
          },
          0
        );
      });

      gsap.utils.toArray('[data-bloque]').forEach((bloque) => {
        gsap.from(bloque.querySelectorAll('[data-principio]'), {
          y: coarse ? 30 : 60,
          opacity: 0,
          duration: coarse ? 1.1 : 2,
          stagger: 0.12,
          ease: 'expo.out',
          scrollTrigger: { trigger: bloque, start: 'top 84%', once: true },
        });
      });

      gsap.from('[data-firma]', {
        x: -30,
        opacity: 0,
        duration: 2.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-firma]', start: 'top 92%', once: true },
      });
    }, root);

    return () => ctx.revert();
  }, [reduced, coarse]);

  return (
    <section ref={root} id="estudio" className="relative">
      <div className="rule-grid eclipse-guias" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ left: `${(i / 4) * 100}%` }} />
        ))}
      </div>

      <div className="shell relative z-10">
        {/* Vista 1: quienes son. */}
        <div className="vista pb-12 pt-[var(--aire)]">
          <div className="grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-12">
            <TituloEclipse title={t.studioTitle} className="lg:col-span-5" />

            <div className="lg:col-span-7">
              <div className="space-y-7 lg:space-y-5">
                {BIO.map((paragraph, i) => (
                  <p
                    key={`${lang}-${i}`}
                    data-bio
                    className={
                      i === 0
                        ? 'font-serif text-xl leading-relaxed text-bone md:text-2xl'
                        : 'max-w-lg text-base leading-relaxed text-bone/70'
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* La cita que guia el nombre de la firma. */}
              <blockquote data-firma className="mt-16 max-w-xl border-l lg:mt-10 border-ember/40 pl-6">
                <p className="font-serif text-2xl leading-snug text-bone/90 md:text-3xl">
                  “{t.citaTexto}”
                </p>
                <footer className="label mt-5 text-ember">— {t.citaAutor}</footer>
              </blockquote>

              <div data-firma className="mt-14 lg:mt-9">
                <span className="label">{t.signLabel}</span>
                <p className="mt-3 font-serif text-2xl text-bone/80">
                  Santiago Quintero Ospina
                  <span className="mt-1 block font-sans text-sm tracking-wide text-ember">{t.signRole}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Vista 2: los valores, con su simbolo, y la mision. */}
        <div className="vista pb-10 pt-16 lg:pt-[6.5rem]">
          <div data-valores>
            <div className="mb-10 flex items-center gap-5 lg:mb-8">
              <h3 className="label text-ember">{e.valoresT}</h3>
              <span className="h-px flex-1 bg-white/10" />
            </div>
            <ul className="flex flex-wrap justify-center gap-y-9">
              {SIMBOLOS.map((nombre, i) => (
                <li
                  key={nombre}
                  data-valor
                  className="group flex w-1/3 flex-col items-center px-1.5 text-center sm:w-1/4 lg:w-[14.28%]"
                >
                  <SimboloValor
                    nombre={nombre}
                    className="h-[4.5rem] w-[4.5rem] text-bone transition-transform duration-700 ease-cine group-hover:-translate-y-1.5 group-hover:scale-110 lg:h-24 lg:w-24"
                  />
                  <span className="mt-3 max-w-[8.5rem] font-serif text-[0.9375rem] leading-snug text-bone/75 transition-colors duration-500 group-hover:text-ember lg:max-w-none lg:text-base">
                    {e.valores[i]}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <Proposito titulo={e.misionT} puntos={e.mision} columnas="md:grid-cols-2" className="my-auto pt-14 lg:pt-[4.5rem]" />
        </div>

        {/* Vista 3: la vision. */}
        <div className="vista pb-14 pt-16 lg:pt-20">
          <Proposito titulo={e.visionT} puntos={e.vision} columnas="md:grid-cols-2 lg:grid-cols-3" className="my-auto" />
        </div>
      </div>
    </section>
  );
}
