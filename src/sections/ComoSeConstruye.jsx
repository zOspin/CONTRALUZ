import { useCallback, useEffect, useRef, useState } from 'react';
import Obra from '../components/obra/Obra';
import { poseObra } from '../components/obra/casaL';
import { useReducedMotion } from '../hooks/useMedia';
import { useLang, UI } from '../context/LanguageContext';

// Avance de la obra (0..1, ver los tiempos en obra/casaL.js) al terminar cada fase:
// suelo, estructura, espacios, fachada y luz.
const FASES = [0.31, 0.62, 0.79, 1];
// Parte de la fase en que se construye; el resto es una pausa para mirarla.
const CONSTRUYE = 0.78;
const tope = (x) => Math.max(0, Math.min(1, x));

function estadoEn(f) {
  const u = tope(f) * FASES.length;
  const fase = Math.min(FASES.length - 1, Math.floor(u));
  const desde = fase ? FASES[fase - 1] : 0;
  const fin = FASES[fase];
  return { fase, fin, q: desde + (fin - desde) * tope((u - fase) / CONSTRUYE) };
}

/**
 * Como se construye Casa L: despues de los proyectos. La pantalla queda fija
 * tres pantallas de scroll y la casa (components/obra) se levanta en
 * cuatro fases, sobre su ladera. Los nombres de las fases son botones que llevan a cada una.
 *
 * El eclipse enmarca toda la obra: el circulo vacio `data-eclipse-destino`
 * marca su lugar, y `data-eclipse-fijo` le dice que lo acompane mientras la
 * pantalla este quieta (ver Eclipse.jsx).
 */
export default function ComoSeConstruye() {
  const root = useRef(null);
  const disco = useRef(null);
  const reduced = useReducedMotion();
  const { lang } = useLang();
  const t = UI[lang];
  const [fase, setFase] = useState(0);
  const [girado, setGirado] = useState(false); // ya sabe que se puede girar

  const recorrido = useCallback(() => {
    const el = root.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return tope(-r.top / Math.max(1, r.height - window.innerHeight));
  }, []);
  const avance = useCallback(() => {
    // Mientras la seccion llega se dibuja el lote (avance negativo).
    const falta = (root.current?.getBoundingClientRect().top ?? 0) / window.innerHeight;
    if (falta > 0 && !reduced) return -0.1 * tope(falta);
    const { q, fin } = estadoEn(recorrido());
    // Movimiento reducido: cada fase aparece ya terminada.
    return reduced ? fin : q;
  }, [recorrido, reduced]);

  useEffect(() => {
    const pasos = root.current.querySelectorAll('[data-paso]');
    const alBajar = () => {
      const f = recorrido();
      setFase(estadoEn(f).fase);
      pasos.forEach((el, i) => {
        el.style.transform = `scaleX(${tope((f * FASES.length - i) / CONSTRUYE).toFixed(3)})`;
      });
    };
    alBajar();
    window.addEventListener('scroll', alBajar, { passive: true });
    window.addEventListener('resize', alBajar);
    return () => {
      window.removeEventListener('scroll', alBajar);
      window.removeEventListener('resize', alBajar);
    };
  }, [recorrido]);

  // El disco va donde lo pone la escena.
  useEffect(() => {
    const el = disco.current;
    const caja = el.parentElement;
    const medir = () => {
      const { disco: { x, y, r } } = poseObra(caja.clientWidth, caja.clientHeight);
      Object.assign(el.style, { left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(caja);
    return () => ro.disconnect();
  }, []);

  const irA = (i) => {
    const el = root.current;
    const r = el.getBoundingClientRect();
    // Al final de la fase, con el tramo ya construido.
    const y = window.scrollY + r.top + ((i + 0.9) / FASES.length) * (r.height - window.innerHeight);
    if (window.__lenis && !reduced) window.__lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo(0, y);
  };

  return (
    <section ref={root} id="obra" aria-labelledby="obra-titulo" className="relative h-[400svh]">
      <div data-eclipse-fijo className="sticky top-0 h-[100svh] touch-pan-y overflow-hidden">
        <div ref={disco} data-eclipse-destino aria-hidden="true" className="absolute rounded-full" />
        <Obra avance={avance} quieto={reduced} alGirar={() => setGirado(true)} className="pointer-events-none absolute inset-0" />

        {!reduced && (
          <p
            aria-hidden="true"
            className={`shell label pointer-events-none absolute inset-x-0 bottom-7 hidden items-center gap-2.5 transition-opacity duration-700 [@media(hover:none)_and_(max-width:1023px)_and_(min-height:740px)]:flex ${
              girado ? 'opacity-0' : ''
            }`}
          >
            <svg viewBox="0 0 24 10" className="h-2.5 w-6 fill-none stroke-current" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 1 1 5l4 4M19 1l4 4-4 4M1 5h22" />
            </svg>
            {t.obraGira}
          </p>
        )}

        {/* En celular el texto va debajo del edificio; desde lg, a la izquierda. */}
        <div className="shell pointer-events-none absolute inset-x-0 bottom-0 top-[58%] lg:top-[4.5rem] lg:flex lg:flex-col lg:justify-center">
          <div className="lg:max-w-[25rem]">
            <h2
              id="obra-titulo"
              className="display text-balance text-[2.15rem] leading-[1.02] !tracking-[-0.03em] text-ember max-lg:[@media(max-height:700px)]:text-[1.35rem] md:text-5xl lg:w-[30rem] lg:text-[3.3rem]"
            >
              {t.obraTitle}
            </h2>

            <ol className="mt-4 flex gap-x-4 gap-y-1 max-sm:justify-between lg:mt-10 lg:flex-col lg:gap-0">
              {t.obraFases.map((f, i) => {
                const activa = i === fase;
                return (
                  <li key={i} className="relative lg:border-t lg:border-white/10 lg:last:border-b">
                    <button
                      type="button"
                      onClick={() => irA(i)}
                      aria-current={activa ? 'step' : undefined}
                      data-cursor="hover"
                      className={`pointer-events-auto flex min-h-[44px] items-center gap-3 text-left transition-colors duration-500 lg:w-full lg:py-2 ${
                        activa ? 'text-bone' : 'text-smoke hover:text-bone'
                      }`}
                    >
                      <span className="label tabular-nums !text-inherit">{i + 1}</span>
                      <span className="max-lg:sr-only lg:text-xl">{f.title}</span>
                      {/* La linea del paso se llena mientras se construye. */}
                      <span aria-hidden="true" className="relative h-px w-8 bg-white/20 lg:absolute lg:inset-x-0 lg:-bottom-px lg:w-auto lg:bg-transparent">
                        <span data-paso className="absolute inset-0 origin-left scale-x-0 bg-ember" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Todas las fases ocupan el mismo lugar: el alto no cambia. */}
            <div className="mt-2 grid lg:mt-7">
              {t.obraFases.map((f, i) => (
                <div
                  key={i}
                  aria-hidden={i !== fase}
                  className={`col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-cine ${
                    i === fase ? 'opacity-100' : `opacity-0 ${i < fase ? '-translate-y-3' : 'translate-y-3'}`
                  }`}
                >
                  <h3 className="display text-xl text-bone lg:sr-only">{f.title}</h3>
                  <p className="mt-1.5 max-w-[36ch] text-[0.95rem] leading-relaxed text-bone/85 lg:mt-0 lg:text-base">{f.text}</p>
                  <p className="mt-2 text-sm leading-relaxed text-smoke max-lg:pr-16 lg:mt-4">
                    <span className="sr-only">{t.obraNecesita}: </span>
                    {f.pide.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
