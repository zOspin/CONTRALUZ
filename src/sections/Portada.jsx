import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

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
      className="relative flex min-h-[100svh] items-center pb-16 pt-[calc(var(--nav-h)+2rem)] lg:pb-0"
    >
      <div className="shell grid grid-cols-1 items-center gap-y-14 lg:grid-cols-12 lg:gap-x-10">
        {/* Logo, eslogan y valores: a la izquierda del centro, no al borde. */}
        <div className="lg:col-span-5 lg:col-start-2">
          <div data-portada-logo className="w-full max-w-[30rem] origin-center will-change-transform">
            <Logo adaptativo className="w-full" />
          </div>
          <div data-portada className="mt-10 h-px w-full max-w-[30rem] bg-white/15" />
          <p data-portada className="mt-6 font-display text-sm font-medium uppercase tracking-wide2 text-bone">
            {t.tagline.replace(/\.$/, '')}
          </p>
          <ul data-portada className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-smoke">
            {VALORES.map((v, i) => (
              <li key={v} className="flex items-center gap-3">
                {i > 0 && <span aria-hidden="true">·</span>}
                {v}
              </li>
            ))}
          </ul>
        </div>

        {/* Mapa de relieve: recuadro acotado, no todo el lado derecho. */}
        <div data-portada className="lg:col-span-6 lg:col-start-7">
          <div data-mapa className="relative aspect-[16/10] w-full lg:max-h-[72svh]">
            <Suspense fallback={null}>
              <MapaRelieve />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
