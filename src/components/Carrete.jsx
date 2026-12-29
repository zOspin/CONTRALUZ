import { Children, useEffect, useRef, useState } from 'react';
import { useLang } from '../context/LanguageContext';

const PASAR = {
  es: ['Anterior', 'Siguiente'],
  en: ['Previous', 'Next'],
  fr: ['Précédent', 'Suivant'],
  de: ['Zurück', 'Weiter'],
  pt: ['Anterior', 'Seguinte'],
  it: ['Precedente', 'Successivo'],
  zh: ['上一个', '下一个'],
  ja: ['前へ', '次へ'],
};

/**
 * Lista que en celular se desliza con el dedo, una tarjeta a la vez: la del centro
 * se enciende y las lineas de abajo dicen cual es. Desde md es la grilla que
 * traiga `className`. Con `marco` es un solo recuadro de vidrio, en cualquier
 * pantalla: el marco queda quieto y adentro pasa el texto, con flechas o el dedo.
 * El estilo esta en index.css (.carrete y .marco).
 */
export default function Carrete({ className = '', marco = false, children, ...resto }) {
  const lista = useRef(null);
  const [activa, setActiva] = useState(0);
  const { lang } = useLang();
  const n = Children.count(children);

  useEffect(() => {
    const ul = lista.current;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const c = ul.getBoundingClientRect();
      const margen = parseFloat(getComputedStyle(ul).paddingLeft);
      const fin = ul.scrollWidth - ul.clientWidth;
      let mejor = [0, -1];
      [...ul.children].forEach((li, i) => {
        const r = li.getBoundingClientRect();
        // Al llegar al final manda la ultima, aunque no quede contra el borde.
        const lejos = fin > 0 && ul.scrollLeft > fin - 2 ? ul.children.length - 1 - i : Math.abs(r.left - c.left - margen) / r.width;
        const luz = Math.max(0, 1 - lejos);
        li.style.setProperty('--c', luz.toFixed(3));
        if (luz > mejor[1]) mejor = [i, luz];
      });
      setActiva(mejor[0]);
    };
    const pedir = () => (raf ||= requestAnimationFrame(medir));
    medir();
    ul.addEventListener('scroll', pedir, { passive: true });
    const ro = new ResizeObserver(pedir);
    ro.observe(ul);
    return () => {
      cancelAnimationFrame(raf);
      ul.removeEventListener('scroll', pedir);
      ro.disconnect();
    };
  }, [n]);

  const pasar = (d) => {
    const ul = lista.current;
    const li = ul.children[Math.min(n - 1, Math.max(0, activa + d))];
    ul.scrollBy({ left: li.getBoundingClientRect().left - ul.getBoundingClientRect().left, behavior: 'smooth' });
  };

  return (
    <>
      <ul ref={lista} className={`${marco ? 'marco vidrio' : 'carrete'} ${className}`} {...resto}>
        {children}
      </ul>
      <div className={`flex items-center justify-between ${marco ? 'mt-4' : 'mt-6 md:hidden'}`}>
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: n }, (_, i) => (
            <span
              key={i}
              className={`h-px w-8 origin-left bg-bone transition-[transform,opacity] duration-500 ease-cine ${
                i === activa ? '' : 'scale-x-50 opacity-35'
              }`}
            />
          ))}
        </div>
        {marco && (
          <div className="flex gap-2">
            {[-1, 1].map((d, k) => (
              <button
                key={d}
                type="button"
                onClick={() => pasar(d)}
                disabled={d < 0 ? activa === 0 : activa === n - 1}
                aria-label={(PASAR[lang] ?? PASAR.en)[k]}
                data-cursor="hover"
                className="vidrio grid h-11 w-11 place-items-center rounded-full text-bone transition-opacity duration-300 disabled:opacity-30"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d={d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
