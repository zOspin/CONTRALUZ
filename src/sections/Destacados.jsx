import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import TituloEclipse from '../components/TituloEclipse';
import SmartImage from '../components/SmartImage';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { getProject, localizeProject } from '../data/projects';

// Los proyectos del carrusel, en orden. Minimo cinco, para que al dar la vuelta
// el que salta de un lado al otro este oculto.
const DESTACADOS = ['macarena', 'casa-l', 'azahar', 'casa-martinez', 'liuto'].map(getProject).filter(Boolean);
const N = DESTACADOS.length;

// Lugar de cada tarjeta segun su distancia al centro: la del medio de frente y
// las de los lados mas chicas y giradas hacia ella, siempre nitidas.
const lugar = (d) => {
  const lado = Math.sign(d);
  const lejos = Math.abs(d);
  if (lejos === 0) return { transform: 'translateX(0) scale(1)', opacity: 1, zIndex: 3 };
  return {
    transform: `translateX(${lado * (lejos === 1 ? 88 : 140)}%) rotateY(${lado * -20}deg) scale(${lejos === 1 ? 0.68 : 0.5})`,
    opacity: lejos === 1 ? 0.6 : 0,
    zIndex: 3 - lejos,
    visibility: lejos === 1 ? 'visible' : 'hidden',
  };
};

function Flecha({ hacia, etiqueta, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      data-cursor="hover"
      className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border border-white/50 bg-void/85 text-bone transition-colors duration-300 hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-ember ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d={hacia === 'izquierda' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );
}

/**
 * Destacados: el eclipse baja de la portada derecho al centro y encierra el
 * titulo; debajo, un carrusel que se pasa con las flechas, tocando la tarjeta
 * de un lado o deslizando el dedo. La del centro abre el proyecto.
 */
export default function Destacados() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];
  const [activo, setActivo] = useState(0);
  const mover = (pasos) => setActivo((a) => (a + pasos + N) % N);

  // Deslizar con el dedo: el gesto horizontal pasa la tarjeta, el vertical baja la pagina.
  const inicio = useRef(null);
  const deslizo = useRef(false);
  const alTocar = (e) => {
    deslizo.current = false;
    inicio.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const alSoltar = (e) => {
    if (!inicio.current) return;
    const dx = e.changedTouches[0].clientX - inicio.current.x;
    const dy = e.changedTouches[0].clientY - inicio.current.y;
    inicio.current = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    deslizo.current = true;
    mover(dx < 0 ? 1 : -1);
  };

  useEffect(() => {
    if (!root.current || reduced) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-carrusel]', {
        y: coarse ? 40 : 80,
        opacity: 0,
        duration: coarse ? 1.2 : 2,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-carrusel]', start: 'top 88%', once: true },
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, coarse]);

  const actual = localizeProject(DESTACADOS[activo], lang);

  // Llena la pantalla justa: el disco y las tarjetas se reparten `--libre`, el alto
  // que queda sin los margenes ni los controles. El minimo es para celulares acostados.
  return (
    <section
      ref={root}
      id="destacados"
      className="vista relative overflow-x-clip pb-8 pt-[5.5rem] [--libre:calc(100svh-15rem)]"
    >
      <div className="shell relative z-10 flex flex-1 flex-col">
        <TituloEclipse title={t.featuredTitle} lado="centro" diametro="max(7rem,min(19rem,52vw,var(--libre)*0.38))" />

        <div data-carrusel className="relative my-auto pt-8" role="group" aria-roledescription="carousel" aria-label={t.featuredTitle}>
          <ul
            className="relative mx-auto aspect-[4/3] w-[max(13rem,min(44rem,68vw,var(--libre)*0.8))] lg:w-[max(13rem,min(44rem,38vw,var(--libre)*0.8))] [perspective:1400px]"
            onTouchStart={alTocar}
            onTouchEnd={alSoltar}
          >
            {DESTACADOS.map((proyecto, i) => {
              const p = localizeProject(proyecto, lang);
              const vuelta = (i - activo + N) % N;
              const d = vuelta > N / 2 ? vuelta - N : vuelta;
              return (
                <li
                  key={proyecto.id}
                  aria-hidden={d !== 0}
                  style={lugar(d)}
                  className={`absolute inset-0 ${reduced ? '' : 'transition-[transform,opacity,visibility] duration-700 ease-cine'}`}
                >
                  <Link
                    to={`/proyecto/${proyecto.id}`}
                    tabIndex={d === 0 ? undefined : -1}
                    draggable="false"
                    data-cursor="hover"
                    onClick={(e) => {
                      if (d === 0 && !deslizo.current) return;
                      e.preventDefault();
                      if (!deslizo.current) mover(d);
                      deslizo.current = false;
                    }}
                    className="group relative block h-full overflow-hidden rounded-2xl bg-coal focus-visible:outline-ember"
                  >
                    <SmartImage
                      base={p.cover}
                      alt={p.alt}
                      sizes="(min-width: 1024px) 38vw, 68vw"
                      draggable="false"
                      className="img-bw-viva h-full w-full object-cover transition-[filter] duration-1000 ease-cine group-hover:grayscale-0"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-void/90 via-void/40 to-transparent"
                    />
                    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 md:p-6">
                      <span className="min-w-0">
                        <span className="display block text-2xl leading-tight text-bone md:text-4xl">{p.name}</span>
                        <span className="mt-1 block text-sm text-bone/80">
                          {p.category} · <span className="tabular-nums">{p.year}</span>
                        </span>
                      </span>
                      <span className={`hidden shrink-0 text-sm text-ember transition-opacity duration-500 sm:block ${d === 0 ? '' : 'opacity-0'}`}>
                        {t.viewProject} <span aria-hidden="true">↗</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* En celular van debajo, al alcance del pulgar; desde md, a los lados. */}
          <div className="relative z-10 mt-6 flex items-center justify-center gap-6 md:static md:mt-5">
            <Flecha
              hacia="izquierda"
              etiqueta={t.featuredPrev}
              onClick={() => mover(-1)}
              className="md:absolute md:left-0 md:top-1/2 md:z-10 md:-translate-y-1/2"
            />
            <p className="label tabular-nums" aria-hidden="true">
              {activo + 1} / {N}
            </p>
            <Flecha
              hacia="derecha"
              etiqueta={t.featuredNext}
              onClick={() => mover(1)}
              className="md:absolute md:right-0 md:top-1/2 md:z-10 md:-translate-y-1/2"
            />
          </div>
          <p className="sr-only" aria-live="polite">
            {actual.name}, {activo + 1} / {N}
          </p>
        </div>
      </div>
    </section>
  );
}
