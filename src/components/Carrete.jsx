import { Children, useEffect, useRef, useState } from 'react';

/**
 * Lista que en celular se desliza con el dedo, una tarjeta a la vez: la del centro
 * se enciende y las lineas de abajo dicen cual es. Desde md es la grilla que
 * traiga `className`. El estilo esta en index.css (.carrete).
 */
export default function Carrete({ className = '', children, ...resto }) {
  const lista = useRef(null);
  const [activa, setActiva] = useState(0);
  const n = Children.count(children);

  useEffect(() => {
    const ul = lista.current;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const c = ul.getBoundingClientRect();
      const fin = ul.scrollWidth - ul.clientWidth;
      let mejor = [0, -1];
      [...ul.children].forEach((li, i) => {
        const r = li.getBoundingClientRect();
        // Al llegar al final manda la ultima, aunque no quede contra el borde.
        const lejos = fin > 0 && ul.scrollLeft > fin - 2 ? ul.children.length - 1 - i : Math.abs(r.left - c.left - 24) / r.width;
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

  return (
    <>
      <ul ref={lista} className={`carrete ${className}`} {...resto}>
        {children}
      </ul>
      <div aria-hidden="true" className="mt-6 flex gap-2 md:hidden">
        {Array.from({ length: n }, (_, i) => (
          <span
            key={i}
            className={`h-px w-8 origin-left bg-bone transition-[transform,opacity] duration-500 ease-cine ${
              i === activa ? '' : 'scale-x-50 opacity-35'
            }`}
          />
        ))}
      </div>
    </>
  );
}
