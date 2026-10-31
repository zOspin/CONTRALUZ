import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion } from '../hooks/useMedia';

// Three.js va en su propio paquete: la portada no espera por el.
const MapaRelieve = lazy(() => import('../components/MapaRelieve'));

/**
 * Portada: el logo, fijo a la izquierda del centro, sobre el mapa de relieve
 * 3D que llena toda la pantalla (MapaRelieve, cargado aparte).
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * mapa entra cuando la intro termina (`contraluz:intro-fin`).
 *
 * El mapa se queda fijo mientras la seccion pasa: al bajar, el logo se va y el
 * mapa se centra completo (`#proyectos`, la segunda pantalla).
 */
export default function Portada() {
  const root = useRef(null);
  const capaLogo = useRef(null);
  const reduced = useReducedMotion();

  // El logo se va con el scroll.
  useEffect(() => {
    const el = root.current;
    const capa = capaLogo.current;
    if (!el || !capa) return;
    const alScroll = () => {
      const k = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (window.innerHeight * 0.6)));
      capa.style.opacity = String(1 - k);
      capa.style.transform = `translateY(${-40 * k}px)`;
    };
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
    return () => window.removeEventListener('scroll', alScroll);
  }, []);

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
      data-recorrido
      className="relative h-[250svh]"
    >
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-[var(--nav-h)]">
        <div data-portada className="absolute inset-0">
          <Suspense fallback={null}>
            <MapaRelieve />
          </Suspense>
        </div>

        {/* El logo no bloquea el mapa: los puntos responden tambien por debajo. */}
        <div
          ref={capaLogo}
          className="shell pointer-events-none relative z-10 grid flex-1 grid-cols-1 content-start pt-8 lg:grid-cols-12 lg:content-center lg:pt-0"
        >
          <div className="lg:col-span-5 lg:col-start-2">
            <div data-portada-logo className="w-full max-w-[26rem] origin-center will-change-transform lg:max-w-[min(26rem,30vw)]">
              <Logo adaptativo className="w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Destino del menu: donde el mapa ya quedo centrado (el scroll resta 10px). */}
      <div
        id="proyectos"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: 'calc(100svh + 10px)', height: '100svh' }}
      />
    </section>
  );
}
