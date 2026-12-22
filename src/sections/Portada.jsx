import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion } from '../hooks/useMedia';

const tope = (x) => Math.max(0, Math.min(1, x));

/**
 * Portada: el logo en el centro de la pantalla, adentro del eclipse. El
 * eclipse (Eclipse.jsx) lo pone Home detras de esta seccion, porque al bajar
 * viaja hasta Destacados; el logo se queda en su sitio y se apaga.
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * eclipse se enciende cuando la intro termina (`contraluz:intro-fin`).
 */
export default function Portada() {
  const root = useRef(null);
  const reduced = useReducedMotion();

  // Al bajar, el logo acompana al disco un momento y se apaga.
  useEffect(() => {
    const el = root.current;
    const logo = el.querySelector('[data-logo-capa]');
    const alBajar = () => {
      const s = Math.max(0, -el.getBoundingClientRect().top);
      const fuera = tope(s / (window.innerHeight * 0.3));
      logo.style.opacity = 1 - fuera;
      logo.style.transform = reduced || fuera === 1 ? '' : `translate3d(0, ${(s * 0.8).toFixed(1)}px, 0)`;
    };
    alBajar();
    window.addEventListener('scroll', alBajar, { passive: true });
    window.addEventListener('resize', alBajar);
    return () => {
      window.removeEventListener('scroll', alBajar);
      window.removeEventListener('resize', alBajar);
    };
  }, [reduced]);

  // El logo no se sale del menu: mide lo mismo que de "Servicios" a "Cotizar",
  // que cambia con el idioma. En movil el menu esta oculto y no lo limita.
  useLayoutEffect(() => {
    const menu = document.querySelector('[data-menu]');
    const el = root.current;
    if (!menu || !el) return;
    const medir = () => {
      const ancho = menu.offsetWidth;
      if (ancho) el.style.setProperty('--ancho-menu', `${ancho}px`);
      else el.style.removeProperty('--ancho-menu');
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(menu);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    const logo = el.querySelector('[data-portada-logo]');
    let logoListo = false;
    const ctx = gsap.context(() => {
      gsap.set(logo, { opacity: 0, y: 24 });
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
        if (!logoListo) gsap.to(logo, { opacity: 1, y: 0, duration: 1.6, ease: 'expo.out' });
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
    <section ref={root} id="inicio" aria-label="CONTRA/LUZ" className="relative h-[100svh]">
      {/* Como mucho 1.5 radios del disco (36% del alto o 42% del ancho) y nunca
          mas ancho que el menu. */}
      <div data-logo-capa className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
        <div data-portada-logo className="w-[min(54svh,63%,var(--ancho-menu,100%))] origin-center will-change-transform">
          <Logo adaptativo className="w-full" />
        </div>
      </div>
    </section>
  );
}
