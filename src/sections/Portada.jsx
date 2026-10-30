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
 * Entra cuando termina la intro del logo (evento `contraluz:intro-fin`).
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
    const ctx = gsap.context(() => {
      gsap.set('[data-portada]', { opacity: 0, y: 24 });
    }, el);
    const entrar = () =>
      ctx.add(() => {
        gsap.to('[data-portada]', { opacity: 1, y: 0, duration: 1.6, stagger: 0.12, ease: 'expo.out' });
      });
    if (window.__introFin) entrar();
    else window.addEventListener('contraluz:intro-fin', entrar, { once: true });
    return () => {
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
          <div data-portada>
            <Logo adaptativo className="w-full max-w-[30rem]" />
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
