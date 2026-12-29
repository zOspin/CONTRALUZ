import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { gsap, ScrollTrigger } from './useAnimations';
import { anotarPaso, guardarPasos, leerPaso, nuevoPaso, pasoActual, viaje } from '../utils/regreso';

function irA(y, opciones) {
  const lenis = window.__lenis;
  if (!lenis) {
    window.scrollTo(0, y);
    return;
  }
  lenis.resize();
  lenis.scrollTo(y, { immediate: true, force: true, ...opciones });
}

/**
 * Cambio de pagina: un fundido corto y el scroll en su sitio. Una pagina nueva
 * empieza arriba; al volver, se queda donde estaba.
 */
export default function useRegreso(contenido) {
  const location = useLocation();
  const tipo = useNavigationType();
  const paso = useRef(null);
  const ruta = useRef(null);
  const ajustando = useRef(false);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const anotar = () => {
      if (!ajustando.current) anotarPaso(paso.current, { y: window.scrollY });
    };
    window.addEventListener('scroll', anotar, { passive: true });
    window.addEventListener('pagehide', guardarPasos);
    return () => {
      window.removeEventListener('scroll', anotar);
      window.removeEventListener('pagehide', guardarPasos);
    };
  }, []);

  useLayoutEffect(() => {
    const n = pasoActual();
    viaje.primera = paso.current === null;
    viaje.cambia = !viaje.primera && ruta.current !== location.pathname;
    viaje.vuelve = !viaje.primera && tipo === 'POP' && Boolean(leerPaso(n));
    paso.current = n;
    ruta.current = location.pathname;
    if (!viaje.vuelve && (viaje.primera || viaje.cambia || tipo === 'PUSH')) nuevoPaso(n, location.pathname);
    guardarPasos();
    if (!viaje.cambia) return;

    if (!viaje.vuelve) irA(0);
    gsap.fromTo(
      contenido.current,
      { opacity: 0 },
      { opacity: 1, duration: 0.35, ease: 'power1.out', clearProps: 'opacity', overwrite: true }
    );
  }, [location.key]);

  useEffect(() => {
    if (!viaje.vuelve) return;
    const { y = 0 } = leerPaso() ?? {};
    if (!viaje.cambia) {
      irA(y, { immediate: false, duration: 1 });
      return;
    }

    // La pagina se acaba de montar y puede crecer un poco (fuentes, imagenes): se
    // corrige unas veces, salvo que la persona ya este moviendola.
    ajustando.current = true;
    ScrollTrigger.refresh();
    irA(y);
    // Lo que ya se habia visto aparece puesto, sin repetir su entrada.
    ScrollTrigger.getAll().forEach((t) => {
      if (t.animation && !t.vars.scrub && t.start <= y + window.innerHeight * 0.2) t.animation.progress(1);
    });
    const relojes = [60, 200, 450, 800].map((ms) => setTimeout(() => irA(y), ms));
    const soltar = () => {
      relojes.forEach(clearTimeout);
      clearTimeout(fin);
      ajustando.current = false;
      GESTOS.forEach((g) => window.removeEventListener(g, soltar));
    };
    const fin = setTimeout(soltar, 900);
    const GESTOS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    GESTOS.forEach((g) => window.addEventListener(g, soltar, { passive: true }));
    return soltar;
  }, [location.key]);
}
