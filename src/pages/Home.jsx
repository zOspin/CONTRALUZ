import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Portada from '../sections/Portada';
import Projects from '../sections/Projects';
import Services from '../sections/Services';
import Studio from '../sections/Studio';
import Contact from '../sections/Contact';

/**
 * Home: portada (mapa del mundo + logo) + proyectos (galeria) + servicios
 * + nosotros + contacto.
 * El scroll a hashes usa Lenis cuando esta disponible.
 */
export default function Home({ lenisRef, scrollTo }) {
  const location = useLocation();

  useEffect(() => {
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    } else {
      ScrollTrigger.refresh();
    }
  }, []);

  // Sin #seccion, la portada arranca arriba y ahi la deja la intro: el mapa
  // del mundo con el logo abajo a la izquierda.
  useEffect(() => {
    if (location.hash) return;
    const arriba = () => {
      const lenis = lenisRef?.current ?? window.__lenis;
      if (lenis) lenis.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
    };
    arriba();
    if (window.__introFin) return;
    window.addEventListener('contraluz:intro-fin', arriba, { once: true });
    return () => window.removeEventListener('contraluz:intro-fin', arriba);
    // Solo al entrar a la pagina, no en cada cambio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const ir = () => {
      const target = document.getElementById(id);
      if (!target) return;
      if (scrollTo) scrollTo(target, { offset: -10 });
      else {
        const lenis = lenisRef?.current ?? window.__lenis;
        if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: -10 });
        else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    // Segundo intento: al llegar desde otra pagina el layout sigue creciendo
    // (pines de ScrollTrigger, imagenes) y la seccion queda mas abajo.
    const t = setTimeout(ir, 150);
    const t2 = setTimeout(ir, 1000);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, [location.hash, lenisRef, scrollTo]);

  return (
    <>
      {/* Titulo de la pagina para lectores de pantalla y buscadores: la
          portada visual es el recorrido, que no tiene un h1 propio. */}
      <h1 className="sr-only">CONTRA/LUZ — Arquitectura al descubierto</h1>
      <Portada />
      <Projects />
      <Services />
      <Studio />
      <Contact />
    </>
  );
}
