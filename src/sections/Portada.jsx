import { lazy, Suspense, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import { useReducedMotion } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

// Three.js va en su propio paquete: la portada no espera por el.
const MapaRelieve = lazy(() => import('../components/MapaRelieve'));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
// Cuanto se encoge Medellin y cuanto se agranda el mundo en el paso de uno a otro.
const ESCALA_VALLE = 0.12;
const ESCALA_MUNDO = 4;

/**
 * Portada: el logo, a la derecha del centro, y a su izquierda el relieve del Valle
 * de Aburra (MapaRelieve, cargado aparte), que se apaga antes de llegar al logo.
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * mapa entra cuando la intro termina (`contraluz:intro-fin`).
 *
 * La seccion es mas alta que la pantalla y los mapas se quedan fijos. Al bajar,
 * el logo se va y la camara parece alejarse: el valle se encoge hacia donde esta
 * Medellin en el mapa del mundo, que aparece centrado y completo (`#proyectos`,
 * la segunda pantalla). Todo con `transform` y `opacity`.
 */
export default function Portada() {
  const root = useRef(null);
  const capaLogo = useRef(null);
  const capaValle = useRef(null);
  const capaMundo = useRef(null);
  // Donde queda la sede en pantalla en cada mapa; la avisa cada MapaRelieve.
  const sede = useRef({ valle: null, mundo: null });
  const pintar = useRef(() => {});
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const t = UI[lang];

  // El logo se va y los mapas se cambian con el scroll.
  useEffect(() => {
    const el = root.current;
    const capa = capaLogo.current;
    const valle = capaValle.current;
    const mundo = capaMundo.current;
    if (!el || !capa || !valle || !mundo) return;
    const alScroll = () => {
      const p = Math.max(0, -el.getBoundingClientRect().top / window.innerHeight);
      const k = Math.min(1, p / 0.6);
      capa.style.opacity = String(1 - k);
      capa.style.transform = `translateY(${-40 * k}px)`;

      const e = smooth(0.1, 0.85, p);
      const a = sede.current.valle;
      const b = sede.current.mundo || a;
      if (a && !reduced) {
        // Las dos capas comparten un punto, la sede, que va de su lugar en el
        // valle a su lugar en el mundo.
        const ir = smooth(0, 1, e);
        const x = a[0] + (b[0] - a[0]) * ir;
        const y = a[1] + (b[1] - a[1]) * ir;
        const sv = Math.pow(ESCALA_VALLE, e);
        const sm = Math.pow(ESCALA_MUNDO, 1 - e);
        valle.style.transform = `translate(${x - a[0] * sv}px, ${y - a[1] * sv}px) scale(${sv})`;
        mundo.style.transform = `translate(${x - b[0] * sm}px, ${y - b[1] * sm}px) scale(${sm})`;
      } else {
        valle.style.transform = '';
        mundo.style.transform = '';
      }
      valle.style.opacity = String(1 - smooth(0.3, 0.8, e));
      mundo.style.opacity = String(smooth(0.15, 0.6, e));
      // Los puntos responden solo en el mapa que se ve.
      valle.style.pointerEvents = e < 0.5 ? '' : 'none';
      mundo.style.pointerEvents = e < 0.5 ? 'none' : '';
    };
    pintar.current = alScroll;
    alScroll();
    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alScroll);
    return () => {
      window.removeEventListener('scroll', alScroll);
      window.removeEventListener('resize', alScroll);
    };
  }, [reduced]);

  const alSedeValle = (x, y) => {
    sede.current.valle = [x, y];
    pintar.current();
  };
  const alSedeMundo = (x, y) => {
    sede.current.mundo = [x, y];
    pintar.current();
  };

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
    <section ref={root} id="inicio" aria-label="CONTRA/LUZ" className="relative h-[250svh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-[var(--nav-h)]">
        <div data-portada className="absolute inset-0">
          <div ref={capaMundo} className="absolute inset-0 origin-top-left opacity-0 will-change-transform">
            <Suspense fallback={null}>
              <MapaRelieve vista="mundo" alSede={alSedeMundo} />
            </Suspense>
          </div>
          <div ref={capaValle} className="absolute inset-0 origin-top-left will-change-transform">
            <div className="mascara-valle absolute inset-0">
              <Suspense fallback={null}>
                <MapaRelieve vista="medellin" principal alSede={alSedeValle} />
              </Suspense>
            </div>
            {/* Nombre del lugar y credito del rio (OpenStreetMap, ODbL). */}
            <p className="label pointer-events-none absolute bottom-6 right-6 z-[2] text-right leading-relaxed text-bone/60 md:bottom-8 md:right-10 lg:left-10 lg:right-auto lg:text-left">
              <span className="block text-bone/80">{t.mapaValle}</span>
              <span className="block">6.24° N · 75.58° W</span>
              <span className="block normal-case tracking-normal text-bone/40">
                {t.mapaRio} © OpenStreetMap
              </span>
            </p>
          </div>
        </div>

        {/* El logo no bloquea el mapa: los puntos responden tambien por debajo. */}
        <div
          ref={capaLogo}
          className="shell pointer-events-none relative z-10 grid flex-1 grid-cols-1 content-start pt-8 lg:grid-cols-12 lg:content-center lg:pt-0"
        >
          <div className="lg:col-span-5 lg:col-start-7">
            <div data-portada-logo className="w-full max-w-[26rem] origin-center will-change-transform lg:max-w-[min(26rem,30vw)]">
              <Logo adaptativo className="w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Destino del menu: donde el mapa del mundo ya quedo centrado (el scroll resta 10px). */}
      <div
        id="proyectos"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: 'calc(100svh + 10px)', height: '100svh' }}
      />
    </section>
  );
}
