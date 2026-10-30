import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion, useCoarse } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';
import { projects } from '../data/projects';

// Three.js va en su propio paquete: la portada no espera por el.
const MapaRelieve = lazy(() => import('../components/MapaRelieve'));

/**
 * Portada: el logo queda fijo a la izquierda del centro, con el eslogan y los
 * valores de la marca debajo. A la derecha, sin ocupar todo ese lado, el mapa
 * de relieve 3D (MapaRelieve, cargado aparte).
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * resto entra cuando la intro termina (`contraluz:intro-fin`).
 */
export default function Portada() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const coarse = useCoarse();
  const { lang } = useLang();
  const t = UI[lang];
  const VALORES = [t.valor1, t.valor2, t.valor3];

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const logo = el.querySelector('[data-portada-logo]');
    let logoListo = false;
    const ctx = gsap.context(() => {
      gsap.set(['[data-portada]', logo], { opacity: 0, y: 24 });
    }, el);

    // El logo de la intro se desliza a su lugar: arranca con la posicion y
    // el tamano que tiene en el ultimo cuadro del video y llega al suyo.
    const recibir = (e) =>
      ctx.add(() => {
        const { cx, cy, ancho } = e.detail;
        gsap.set(logo, { clearProps: 'transform' });
        const r = logo.getBoundingClientRect();
        logoListo = true;
        gsap.fromTo(
          logo,
          {
            x: cx - (r.left + r.width / 2),
            y: cy - (r.top + r.height / 2),
            scale: ancho / r.width,
            opacity: 1,
          },
          { x: 0, y: 0, scale: 1, duration: 1.5, delay: 0.25, ease: 'expo.inOut' }
        );
      });
    const entrar = () =>
      ctx.add(() => {
        const piezas = logoListo ? '[data-portada]' : [logo, ...el.querySelectorAll('[data-portada]')];
        gsap.to(piezas, { opacity: 1, y: 0, duration: 1.6, stagger: 0.12, ease: 'expo.out' });
      });
    if (window.__introFin) entrar();
    else {
      window.addEventListener('contraluz:intro-salida', recibir, { once: true });
      window.addEventListener('contraluz:intro-fin', entrar, { once: true });
    }
    return () => {
      window.removeEventListener('contraluz:intro-salida', recibir);
      window.removeEventListener('contraluz:intro-fin', entrar);
      ctx.revert();
    };
  }, [reduced]);

  return (
    <section
      ref={root}
      id="inicio"
      aria-label="CONTRA/LUZ"
      className="relative flex min-h-[100svh] flex-col pt-[var(--nav-h)]"
    >
      <div className="shell relative grid flex-1 grid-cols-1 content-center gap-y-12 py-10 lg:grid-cols-12 lg:items-center lg:gap-x-10">
        {/* Logo, eslogan y valores: a la izquierda del centro, no al borde. */}
        <div className="lg:col-span-5 lg:col-start-2">
          <div data-portada-logo className="w-full max-w-[26rem] origin-center will-change-transform">
            <Logo adaptativo className="w-full" />
          </div>
          <p data-portada className="mt-14 font-display text-xs font-semibold uppercase tracking-wide3 text-bone">
            {t.tagline.replace(/\.$/, '')}
          </p>
          <ul data-portada className="mt-6 flex flex-wrap items-center gap-x-2 text-xs text-smoke">
            {VALORES.map((v, i) => (
              <li key={v} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                {v}
              </li>
            ))}
          </ul>
          <p data-portada className="mt-1 text-xs text-smoke">
            {t.manifiesto}
          </p>
        </div>

        {/* Mapa de relieve: a la derecha, sin ocupar todo ese lado. */}
        <div data-portada className="relative lg:col-span-6 lg:col-start-7">
          <p className="label mb-4 text-right leading-relaxed lg:absolute lg:-top-16 lg:right-0 lg:mb-0">
            {t.mapaInteractivo}
            <br />
            {coarse ? t.mapaTocar : t.mapaGirar}
          </p>
          <div data-mapa className="relative aspect-[16/10] w-full lg:max-h-[72svh]">
            <Suspense fallback={null}>
              <MapaRelieve />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Franja inferior: lugar, cifras del estudio y aviso de scroll. */}
      <div data-portada className="shell">
        <div className="label grid grid-cols-2 gap-y-2 border-t border-white/10 py-5 md:grid-cols-3">
          <span>{t.portadaLugar}</span>
          <span className="hidden text-center md:block">
            {String(projects.length).padStart(2, '0')} {t.portadaProyectos} · 03 {t.portadaLineas}
          </span>
          <span className="text-right">{t.portadaScroll} ↓</span>
        </div>
      </div>
    </section>
  );
}
