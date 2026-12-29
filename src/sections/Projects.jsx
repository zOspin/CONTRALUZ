import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { projects, localizeProject } from '../data/projects';
import { TABLERO } from '../data/tablero';
import { FILTROS, grupoDe } from '../data/filtros';
import ProjectCard from '../components/ProjectCard';
import TituloEclipse from '../components/TituloEclipse';
import { anotarPaso, leerPaso, pasoActual, viaje } from '../utils/regreso';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

/**
 * Seccion de proyectos: tablero estilo Pinterest.
 * Una sola foto por proyecto, su portada; las demas estan en la pagina de cada
 * uno. El orden y la forma estan en data/tablero.js. Cada una cae en la columna
 * mas corta. Al bajar, las columnas se deslizan a velocidades un poco
 * distintas. Al tocar una foto se abre el proyecto.
 */
// Arranque de las columnas pares (en anchos de columna; ver el pt-[18%]).
const ESCALON = 0.18;

/** Reparte las fotos: cada una va a la columna mas corta. */
function repartir(lista, n) {
  const cols = Array.from({ length: n }, (_, i) => ({ alto: i % 2 ? ESCALON : 0, items: [] }));
  lista.forEach((p, i) => {
    // La primera fila va en orden: con pocas fotos no queda un hueco en medio.
    const corta = i < n ? cols[i] : cols.reduce((a, b) => (b.alto < a.alto - 0.001 ? b : a));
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

  // `filtro` es el id de un grupo de data/filtros.js; null muestra todos.
  const [filtro, setFiltro] = useState(() => (viaje.primera ? null : leerPaso()?.filtro ?? null));
  const enGrupo = (id) => withIndex.filter((p, i) => grupoDe(projects[i]) === id);
  const visibles = filtro ? enGrupo(filtro) : withIndex;
  const pines = TABLERO.map((pin) => ({ ...pin, project: visibles.find((p) => p.id === pin.id) })).filter(
    (pin) => pin.project
  );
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

  // Al volver de un proyecto, la galeria sigue con el mismo filtro.
  useEffect(() => anotarPaso(pasoActual(), { filtro }), [filtro]);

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
  // nada se mueva solo. En celular, con menos recorrido.
  useEffect(() => {
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-columna]').forEach((col, i) => {
        gsap.fromTo(
          col,
          { y: 0 },
          {
            y: coarse ? [0, -56, -20][i % 3] : [-14, -64, -30, -84, -22][i % 5],
            ease: 'none',
            scrollTrigger: { trigger: '[data-galeria]', start: 'top 70%', end: 'bottom 40%', scrub: coarse ? 0.6 : 1.2 },
          }
        );
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, coarse, nCols, filtro]);

  // Sin mouse, la foto que cruza el centro de la pantalla se enciende sola.
  useEffect(() => {
    if (!coarse || !root.current) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.toggleAttribute('data-luz', e.isIntersecting)),
      { rootMargin: '-46% 0px -46% 0px' }
    );
    root.current.querySelectorAll('[data-card]').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [coarse, nCols, filtro]);

  return (
    <section ref={root} id="proyectos" className="vista relative pb-24 pt-[var(--aire)] md:pb-36">
      <div className="shell relative z-10">
        <TituloEclipse title={t.projectsTitle}>
          <div
            className="eclipse-filtros fila-desliza mb-12 mt-9 flex flex-wrap items-center gap-x-1 md:mb-16 md:mt-10 md:gap-x-2"
            role="group"
            aria-label={t.filterLabel}
          >
          {[[null, t.filterAll], ...FILTROS.map((f) => [f.id, f.nombre[lang]])].map(([valor, etiqueta]) => {
            const activo = filtro === valor;
            const n = valor ? enGrupo(valor).length : projects.length;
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
                  <div key={pin.id} data-card={pin.id}>
                    <ProjectCard project={pin.project} aspect={pin.aspect} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
