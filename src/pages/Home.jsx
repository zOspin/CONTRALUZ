import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import usePageMeta from '../hooks/usePageMeta';
import { viaje } from '../utils/regreso';
import { useLang, UI } from '../context/LanguageContext';
import Eclipse from '../components/Eclipse';
import Portada from '../sections/Portada';
import Projects from '../sections/Projects';
import ComoSeConstruye from '../sections/ComoSeConstruye';
import Services from '../sections/Services';
import Studio from '../sections/Studio';
import Contact from '../sections/Contact';

/**
 * Home: portada (eclipse + logo) + proyectos (galeria) + como se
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

  // Al abrir la web sin #seccion, la intro deja la portada arriba: el eclipse con
  // el logo adentro. (Al volver de otra pagina manda useRegreso.)
  useEffect(() => {
    if (!viaje.primera || location.hash) return;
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

  // Ir a una seccion: por #seccion en la direccion o desde el menu (state.a).
  // Dentro del inicio se desliza; llegando de otra pagina aparece ya en ella.
  useEffect(() => {
    const id = location.hash.slice(1) || (!viaje.primera && location.state?.a);
    if (!id || viaje.vuelve) return;
    const llega = viaje.primera || viaje.cambia;
    const ir = () => {
      const target = document.getElementById(id);
      if (target) scrollTo(target, llega ? { immediate: true, force: true } : {});
    };
    if (!llega) {
      ir();
      return;
    }
    // Se repite: el layout sigue creciendo un momento (fuentes, imagenes).
    const relojes = [0, 150, 500].map((ms) => setTimeout(ir, ms));
    return () => relojes.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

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
        <Projects />
        <ComoSeConstruye />
        <Services />
        <Studio />
        <Contact />
      </div>
    </>
  );
}
