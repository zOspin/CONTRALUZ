import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion } from '../hooks/useMedia';

// Three.js va en su propio paquete: la portada no espera por el.
const MapaRelieve = lazy(() => import('../components/MapaRelieve'));

/**
 * Portada: el mapa del mundo con los proyectos (MapaRelieve, cargado aparte)
 * y el logo abajo a la izquierda, sobre el Pacifico (en PC no pisa Suramerica). Los pines responden tambien por
 * debajo del logo.
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * mapa entra cuando la intro termina (`contraluz:intro-fin`).
 */
export default function Portada() {
  const root = useRef(null);
  const reduced = useReducedMotion();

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
    <section ref={root} id="inicio" aria-label="CONTRA/LUZ" className="relative">
      {/* Destino del menu "Proyectos": el mapa es la portada. */}
      <div id="proyectos" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" />
      <div className="relative flex h-[100svh] flex-col overflow-hidden pt-[var(--nav-h)]">
        <div data-portada className="absolute inset-0">
          <Suspense fallback={null}>
            <MapaRelieve vista="mundo" principal />
          </Suspense>
        </div>

        {/* El logo no bloquea el mapa: los puntos responden tambien por debajo. */}
        <div className="shell pointer-events-none relative z-10 grid flex-1 grid-cols-1 content-start pt-8 lg:grid-cols-12 lg:content-end lg:pb-[13vh] lg:pt-0">
          <div className="lg:col-span-5 lg:col-start-1">
            <div
              data-portada-logo
              className="w-full max-w-[26rem] origin-center will-change-transform lg:max-w-[min(20rem,20vw)]"
            >
              <Logo adaptativo className="w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
