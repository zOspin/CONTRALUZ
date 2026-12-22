import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { projects, localizeProject } from '../data/projects';
import { TABLERO, TANDA } from '../data/tablero';
import ProjectCard from '../components/ProjectCard';
import TituloEclipse from '../components/TituloEclipse';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

/**
 * Seccion de proyectos: tablero estilo Pinterest.
 * Las portadas (con nombre) se mezclan con interiores y detalles de los mismos
 * proyectos; el orden y la forma de cada foto estan en data/tablero.js. Cada
 * una cae en la columna mas corta. Al bajar, las columnas se deslizan a
 * velocidades un poco distintas. Al tocar una foto se abre el proyecto.
 */
// Arranque de las columnas pares (en anchos de columna; ver el pt-[18%]).
const ESCALON = 0.18;

/** Reparte las fotos: cada una va a la columna mas corta. */
function repartir(lista, n) {
  const cols = Array.from({ length: n }, (_, i) => ({ alto: i % 2 ? ESCALON : 0, items: [] }));
  lista.forEach((p) => {
    const corta = cols.reduce((a, b) => (b.alto < a.alto - 0.001 ? b : a));
    corta.items.push(p);
    corta.alto += p.alto + 0.06;
  });
  return cols.map((c) => c.items);
}

const columnasPara = () => {
  if (typeof window === 'undefined') return 5;
  if (window.innerWidth >= 1280) return 5;
  if (window.innerWidth >= 1024) return 4;
  return window.innerWidth >= 768 ? 3 : 2;
};

export default function Projects() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];

  const withIndex = projects.map((p, i) => ({ ...localizeProject(p, lang), index: i + 1, id: p.id, span: p.span }));

  // Filtro por la categoria en espanol (estable entre idiomas); la etiqueta
  // visible sale del proyecto ya localizado.
  const [filtro, setFiltro] = useState(null);
  const categorias = [...new Map(projects.map((p, i) => [p.category, withIndex[i].category]))];
  const visibles = filtro ? withIndex.filter((p, i) => projects[i].category === filtro) : withIndex;
  // "Todos" muestra una primera tanda; un filtro muestra todas sus fotos.
  const [todas, setTodas] = useState(false);
  const pines = TABLERO.slice(0, filtro || todas ? undefined : TANDA)
    .map((pin) => ({ ...pin, project: visibles.find((p) => p.id === pin.id) }))
    .filter((pin) => pin.project);
  const primerRender = useRef(true);

  const [anchoCols, setAnchoCols] = useState(columnasPara);
  useEffect(() => {
    const medir = () => setAnchoCols(columnasPara());
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, []);
  // Con pocas fotos (un filtro), 3 columnas: no quedan perdidas.
  const nCols = pines.length < 8 ? Math.min(anchoCols, 3) : anchoCols;
  const columnas = repartir(pines, nCols);

  // Al cambiar el filtro: la grilla cambia de alto (recalcular los triggers
  // de abajo) y las tarjetas entran con un fundido corto.
  useEffect(() => {
    if (primerRender.current) {
      primerRender.current = false;
      return;
    }
    ScrollTrigger.refresh();
    if (reduced || !root.current) return;
    const cards = root.current.querySelectorAll('[data-card]');
    gsap.fromTo(
      cards,
      { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'expo.out', overwrite: true }
    );
  }, [filtro, reduced]);

  // "Ver mas": las que ya estaban no se mueven; las nuevas entran y el foco
  // pasa a la primera (el boton desaparece).
  useEffect(() => {
    if (!todas || !root.current) return;
    ScrollTrigger.refresh();
    const nuevas = TABLERO.slice(TANDA)
      .map((pin) => root.current.querySelector(`[data-card="${pin.clave}"]`))
      .filter(Boolean);
    nuevas[0]?.querySelector('a')?.focus({ preventScroll: true });
    if (reduced) return;
    gsap.fromTo(nuevas, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1, stagger: 0.05, ease: 'expo.out' });
  }, [todas, reduced]);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('[data-card]', {
        y: coarse ? 40 : 90,
        opacity: 0,
        duration: coarse ? 1.2 : 2.2,
        stagger: 0.06,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-galeria]', start: 'top 90%', once: true },
      });
    }, root);

    return () => ctx.revert();
  }, [reduced, coarse]);

  // Cada columna sube a su propio ritmo: el mosaico se siente vivo sin que
  // nada se mueva solo. Solo con mouse; en celular el scroll va limpio.
  useEffect(() => {
    if (reduced || coarse || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-columna]').forEach((col, i) => {
        gsap.fromTo(
          col,
          { y: 0 },
          {
            y: [-14, -64, -30, -84, -22][i % 5],
            ease: 'none',
            scrollTrigger: { trigger: '[data-galeria]', start: 'top 70%', end: 'bottom 40%', scrub: 1.2 },
          }
        );
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, coarse, nCols, filtro, todas]);

  return (
    <section ref={root} id="proyectos" className="relative scroll-mt-24 py-24 md:py-36">
      <div className="shell relative z-10">
        <TituloEclipse title={t.projectsTitle}>
          <div
            className="eclipse-filtros mb-12 mt-9 flex flex-wrap items-center gap-x-1 md:mb-16 md:mt-10 md:gap-x-2"
            role="group"
            aria-label={t.filterLabel}
          >
          {[[null, t.filterAll], ...categorias].map(([valor, etiqueta]) => {
            const activo = filtro === valor;
            const n = valor ? projects.filter((p) => p.category === valor).length : projects.length;
            return (
              <button
                key={valor ?? 'todos'}
                type="button"
                aria-pressed={activo}
                onClick={() => setFiltro(valor)}
                data-cursor="hover"
                className={`label inline-flex min-h-[44px] items-center gap-1.5 px-2 transition-colors md:gap-2 md:px-3 duration-300 first:pl-0 hover:text-bone ${
                  activo ? 'text-bone' : 'text-smoke'
                }`}
              >
                <span
                  className={`h-px w-3 origin-left bg-ember md:w-5 transition-transform duration-500 ease-cine ${
                    activo ? 'scale-x-100' : 'scale-x-0'
                  }`}
                  aria-hidden="true"
                />
                {etiqueta}
                <sup className="tabular-nums text-[0.6rem] text-smoke">{String(n).padStart(2, '0')}</sup>
              </button>
            );
          })}
            <span className="sr-only" aria-live="polite">{t.filterCount(visibles.length)}</span>
          </div>
        </TituloEclipse>

        <div data-galeria className="flex items-start gap-2.5 md:gap-4">
          {columnas.map((items, i) => (
            <div key={i} data-columna className="min-w-0 flex-1">
              {/* El % de padding mide el ancho de la columna: el escalon escala con ella. */}
              <div className={`flex flex-col gap-2.5 md:gap-4 ${i % 2 ? 'pt-[18%]' : ''}`}>
                {items.map((pin) => (
                  <div key={pin.clave} data-card={pin.clave}>
                    <ProjectCard project={pin.project} foto={pin.foto} aspect={pin.aspect} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {!filtro && !todas && TABLERO.length > TANDA && (
          <div className="mt-14 flex justify-center md:mt-20">
            <button
              type="button"
              onClick={() => setTodas(true)}
              data-cursor="hover"
              className="label min-h-[48px] rounded-full border border-white/25 px-8 text-bone transition-colors duration-500 hover:border-ember hover:bg-ember hover:text-void"
            >
              {t.verMas}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
