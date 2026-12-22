import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Logo from '../components/Logo';
import Obra from '../components/obra/Obra';
import { etapaEn } from '../components/obra/escena';
import { useReducedMotion } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

// Parte del recorrido en que se va el logo, y donde termina la obra: lo que
// sigue es una pausa con el edificio encendido.
const SALE_LOGO = 0.045;
const FIN_OBRA = 0.965;
const tope = (x) => Math.max(0, Math.min(1, x));

/**
 * Portada: el logo en el centro de la pantalla, adentro del eclipse. El
 * eclipse (Eclipse.jsx) lo pone Home detras de esta seccion, porque al bajar
 * viaja hasta Destacados.
 *
 * Al bajar, la pantalla queda fija: el logo se va y, delante del eclipse, un
 * edificio se construye por etapas (components/obra) al ritmo del scroll.
 *
 * El logo llega deslizandose desde la intro (`contraluz:intro-salida`); el
 * eclipse se enciende cuando la intro termina (`contraluz:intro-fin`).
 */
export default function Portada() {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const t = UI[lang];
  const [etapa, setEtapa] = useState(-1); // -1: todavia esta el logo

  // Cuanto se ha recorrido (0..1) mientras la pantalla esta fija.
  const recorrido = useCallback(() => {
    const el = root.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return tope(-r.top / Math.max(1, r.height - window.innerHeight));
  }, []);
  const avance = useCallback(() => {
    const { q, fin } = etapaEn((recorrido() - SALE_LOGO) / (FIN_OBRA - SALE_LOGO));
    // Movimiento reducido: cada etapa aparece ya terminada.
    return reduced ? fin : q;
  }, [recorrido, reduced]);

  useEffect(() => {
    const el = root.current;
    const logo = el.querySelector('[data-logo-capa]');
    const alBajar = () => {
      const f = recorrido();
      const fuera = tope(f / SALE_LOGO);
      logo.style.opacity = 1 - fuera;
      logo.style.transform = reduced ? '' : `translate3d(0, ${(-60 * fuera).toFixed(1)}px, 0)`;
      setEtapa(etapaEn((f - SALE_LOGO) / (FIN_OBRA - SALE_LOGO)).etapa);
    };
    alBajar();
    window.addEventListener('scroll', alBajar, { passive: true });
    window.addEventListener('resize', alBajar);
    return () => {
      window.removeEventListener('scroll', alBajar);
      window.removeEventListener('resize', alBajar);
    };
  }, [recorrido, reduced]);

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
    <section ref={root} id="inicio" aria-label="CONTRA/LUZ" className="relative h-[960svh] md:h-[1150svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <Obra avance={avance} quieto={reduced} className="pointer-events-none absolute inset-0 h-full w-full" />
        {/* Como mucho 1.5 radios del disco (36% del alto o 42% del ancho) y nunca
            mas ancho que el menu. */}
        <div data-logo-capa className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
          <div data-portada-logo className="w-[min(54svh,63%,var(--ancho-menu,100%))] origin-center will-change-transform">
            <Logo adaptativo className="w-full" />
          </div>
        </div>

        {/* Las etapas: en celular debajo del edificio, desde lg a la izquierda. */}
        <div className="shell pointer-events-none absolute inset-x-0 bottom-0 top-[60%] lg:top-[4.5rem] lg:flex lg:flex-col lg:justify-center">
          <h2 className="sr-only">{t.obraTitle}</h2>
          <ol className="relative grid lg:max-w-[24rem]">
            {t.obra.map((e, i) => (
              <li
                key={i}
                className={`col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-cine ${
                  i === etapa ? 'opacity-100' : `opacity-0 ${i < etapa ? '-translate-y-4' : 'translate-y-4'}`
                }`}
              >
                <p className="label tabular-nums text-smoke" aria-hidden="true">
                  {i + 1} / {t.obra.length}
                </p>
                <h3 className="display mt-3 text-4xl leading-[1.05] text-bone md:text-5xl lg:mt-4 lg:text-6xl">{e.title}</h3>
                <p className="mt-3 max-w-[30ch] text-base leading-relaxed text-bone/80 lg:mt-5 lg:text-lg">{e.text}</p>
              </li>
            ))}
          </ol>
          {/* El paso a paso completo: rayas en celular, con nombre desde lg. */}
          <div
            aria-hidden="true"
            className={`mt-6 flex gap-1.5 transition-opacity duration-500 lg:mt-10 lg:flex-col lg:gap-2.5 ${etapa < 0 ? 'opacity-0' : ''}`}
          >
            {t.obra.map((e, i) => (
              <span
                key={i}
                className={`flex items-center gap-3 text-sm transition-colors duration-500 ${i === etapa ? 'text-bone' : 'text-smoke'}`}
              >
                <span
                  className={`h-0.5 w-5 origin-left bg-current transition-[transform,opacity] duration-500 lg:w-8 ${
                    i === etapa ? '' : i < etapa ? 'opacity-60 lg:scale-x-50' : 'opacity-25 lg:scale-x-50'
                  }`}
                />
                <span className={`hidden lg:block lg:[@media(max-height:680px)]:hidden ${i > etapa ? 'opacity-60' : ''}`}>{e.title}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
