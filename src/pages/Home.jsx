import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import usePageMeta from '../hooks/usePageMeta';
import { useLang, UI } from '../context/LanguageContext';
import Eclipse from '../components/Eclipse';
import Portada from '../sections/Portada';
import Destacados from '../sections/Destacados';
import Projects from '../sections/Projects';
import ComoSeConstruye from '../sections/ComoSeConstruye';
import Services from '../sections/Services';
import Studio from '../sections/Studio';
import Contact from '../sections/Contact';

/**
 * Home: portada (eclipse + logo) + destacados + proyectos (galeria) + como se
 * construye + servicios + nosotros + contacto.
 * El scroll a hashes usa Lenis cuando esta disponible.
 */
export default function Home({ lenisRef, scrollTo }) {
  const location = useLocation();
  const { lang } = useLang();
  usePageMeta({ title: `CONTRA/LUZ — ${UI[lang].tagline.replace(/[.。]$/, '')}`, path: '/' });

  useEffect(() => {
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    } else {
      ScrollTrigger.refresh();
    }
  }, []);

  // Sin #seccion, la portada arranca arriba y ahi la deja la intro: el
  // eclipse con el logo adentro.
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
      if (scrollTo) scrollTo(target, { offset: 0 });
      else {
        const lenis = lenisRef?.current ?? window.__lenis;
        if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: 0 });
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
      {/* El eclipse va detras de todas: baja con el scroll del logo al titulo de
          cada seccion. */}
      <div className="secciones relative">
        <Eclipse className="pointer-events-none absolute left-0 top-0 h-[100svh] w-full will-change-transform" />
        <Portada />
        <Destacados />
        <Projects />
        <ComoSeConstruye />
        <Services />
        <Studio />
        <Contact />
      </div>
    </>
  );
}
