import { useEffect, useRef, useState } from 'react';
import { IDIOMAS, useLang, UI } from '../context/LanguageContext';
import Bandera from './Bandera';

/**
 * Selector de idioma: muestra la bandera del idioma actual y despliega la lista.
 *
 * - Con mouse se abre al pasar por encima y se cierra al salir.
 * - Con clic, toque o teclado (Enter / espacio / flecha abajo) tambien abre;
 *   las flechas recorren la lista, Escape cierra y vuelve al boton.
 * - `vertical`: para la barra lateral del movil; la lista sale hacia la
 *   izquierda en vez de hacia abajo.
 *
 * Cada idioma va escrito en su propio idioma. Solo opacity y transform.
 */
export default function SelectorIdioma({ vertical = false, className = '' }) {
  const { lang, setLang } = useLang();
  const t = UI[lang];
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef(null);
  const boton = useRef(null);
  const opciones = useRef([]);
  const cierre = useRef(null);

  // Al salir con el mouse se cierra con un respiro, para poder cruzar el hueco.
  const abrir = () => {
    clearTimeout(cierre.current);
    setAbierto(true);
  };
  const cerrarLuego = () => {
    clearTimeout(cierre.current);
    cierre.current = setTimeout(() => setAbierto(false), 180);
  };
  useEffect(() => () => clearTimeout(cierre.current), []);

  // Clic o toque fuera: cierra.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => {
      if (!raiz.current?.contains(e.target)) setAbierto(false);
    };
    document.addEventListener('pointerdown', fuera);
    return () => document.removeEventListener('pointerdown', fuera);
  }, [abierto]);

  const enfocar = (i) => opciones.current[(i + IDIOMAS.length) % IDIOMAS.length]?.focus();
  const actual = IDIOMAS.findIndex((o) => o.code === lang);

  // Con flechas desde el boton: abre y pasa el foco al idioma actual cuando la
  // lista ya es visible.
  const enfocarAlAbrir = useRef(false);
  useEffect(() => {
    if (abierto && enfocarAlAbrir.current) {
      enfocarAlAbrir.current = false;
      enfocar(actual);
    }
  });
  const teclaBoton = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      enfocarAlAbrir.current = true;
      if (abierto) enfocar(actual);
      else setAbierto(true);
    } else if (e.key === 'Escape') {
      setAbierto(false);
    }
  };
  const teclaLista = (e, i) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      enfocar(i + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      enfocar(i - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      enfocar(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      enfocar(IDIOMAS.length - 1);
    } else if (e.key === 'Escape') {
      setAbierto(false);
      boton.current?.focus();
    } else if (e.key === 'Tab') {
      setAbierto(false);
    }
  };
  const elegir = (code) => {
    setLang(code);
    setAbierto(false);
    boton.current?.focus();
  };

  // Solo el mouse abre al pasar; en tactil el "hover" llega con el toque.
  const conMouse = (fn) => (e) => {
    if (e.pointerType === 'mouse') fn();
  };

  return (
    <div
      ref={raiz}
      className={`relative ${className}`}
      onPointerEnter={conMouse(abrir)}
      onPointerLeave={conMouse(cerrarLuego)}
    >
      <button
        ref={boton}
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={`${t.language}: ${IDIOMAS[actual]?.label}`}
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={teclaBoton}
        data-cursor="hover"
        className={`inline-flex items-center transition-colors duration-400 ${
          vertical
            ? 'h-11 w-11 flex-col justify-center gap-1.5 text-ember'
            : 'min-h-[2.75rem] min-w-[2.75rem] justify-center gap-1.5 text-bone'
        }`}
      >
        <Bandera codigo={lang} className={vertical ? 'h-6 w-6' : 'h-[1.375rem] w-[1.375rem]'} />
        <svg
          aria-hidden="true"
          viewBox="0 0 10 6"
          className={`h-[0.3125rem] w-2 transition-transform duration-300 ${
            vertical ? (abierto ? 'rotate-90' : '-rotate-90') : abierto ? 'rotate-180' : ''
          }`}
        >
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      {/* La lista: debajo en el navbar; a la izquierda, hacia arriba, en el movil. */}
      <div
        className={`absolute z-[80] ${
          vertical ? 'bottom-0 right-full mr-2' : 'right-0 top-full pt-3'
        } transition-[opacity,transform] duration-300 ease-cine ${
          abierto
            ? 'translate-x-0 translate-y-0 opacity-100'
            : `pointer-events-none opacity-0 ${vertical ? 'translate-x-2' : '-translate-y-1'}`
        }`}
        // Cerrada no se ve, no se toca ni recibe foco (sin esperar a ningun estilo).
        inert={abierto ? undefined : ''}
      >
        <ul
          role="menu"
          aria-label={t.language}
          className="min-w-[10.5rem] overflow-hidden rounded-2xl border border-white/10 bg-void/95 py-1.5 backdrop-blur-md"
        >
          {IDIOMAS.map((o, i) => {
            const activo = o.code === lang;
            return (
              <li key={o.code} role="none">
                <button
                  ref={(n) => (opciones.current[i] = n)}
                  type="button"
                  role="menuitemradio"
                  aria-checked={activo}
                  lang={o.code}
                  tabIndex={abierto ? 0 : -1}
                  onClick={() => elegir(o.code)}
                  onKeyDown={(e) => teclaLista(e, i)}
                  data-cursor="hover"
                  className={`flex min-h-[2.5rem] w-full items-center justify-between gap-6 px-4 text-left text-[0.8125rem] transition-colors duration-300 focus-visible:bg-white/5 focus-visible:outline-none ${
                    activo ? 'text-bone' : 'text-smoke hover:text-bone'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Bandera codigo={o.code} />
                    {o.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[0.625rem] uppercase tracking-wide text-smoke"
                  >
                    {o.code}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
