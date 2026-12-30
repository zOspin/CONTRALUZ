import { useId } from 'react';

/**
 * Bandera redonda de cada idioma. Va en SVG porque Windows no dibuja los emoji
 * de banderas. El espanol lleva la de Colombia, que es la casa del estudio.
 */
const estrella = (cx, cy, r, giro = 0) =>
  Array.from({ length: 10 }, (_, k) => {
    const a = ((k * 36 - 90 + giro) * Math.PI) / 180;
    const q = k % 2 ? r * 0.382 : r;
    return `${(cx + q * Math.cos(a)).toFixed(2)},${(cy + q * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

const Franjas = ({ colores, vertical = false }) =>
  colores.map((c, i) => {
    const paso = 24 / colores.length;
    return vertical ? (
      <rect key={i} x={i * paso} width={paso + 0.1} height="24" fill={c} />
    ) : (
      <rect key={i} y={i * paso} width="24" height={paso + 0.1} fill={c} />
    );
  });

const BANDERAS = {
  es: (
    <>
      <rect width="24" height="12" fill="#fcd116" />
      <rect y="12" width="24" height="6" fill="#003893" />
      <rect y="18" width="24" height="6" fill="#ce1126" />
    </>
  ),
  en: (
    <>
      <Franjas colores={['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234']} />
      <rect width="12.5" height="13.7" fill="#3c3b6e" />
      {[
        [5, 5],
        [9.6, 4],
        [3, 10],
        [7, 9.6],
        [10.8, 9],
      ].map(([x, y]) => (
        <polygon key={x} points={estrella(x, y, 1.7)} fill="#fff" />
      ))}
    </>
  ),
  fr: <Franjas vertical colores={['#0055a4', '#fff', '#ef4135']} />,
  de: <Franjas colores={['#000', '#dd0000', '#ffce00']} />,
  pt: (
    <>
      <rect width="24" height="24" fill="#009b3a" />
      <path d="M12 4 22 12 12 20 2 12Z" fill="#fedf00" />
      <circle cx="12" cy="12" r="4.4" fill="#002776" />
      <path d="M7.8 11.2a9 9 0 0 1 8.3 2.6" fill="none" stroke="#fff" strokeWidth="0.9" />
    </>
  ),
  it: <Franjas vertical colores={['#009246', '#fff', '#ce2b37']} />,
  zh: (
    <>
      <rect width="24" height="24" fill="#de2910" />
      <polygon points={estrella(8.5, 10, 4.6)} fill="#ffde00" />
      {[
        [15, 5, 20],
        [17.8, 8.2, 45],
        [17.8, 12.4, 0],
        [15, 15.6, 20],
      ].map(([x, y, g]) => (
        <polygon key={y} points={estrella(x, y, 1.6, g)} fill="#ffde00" />
      ))}
    </>
  ),
  ja: (
    <>
      <rect width="24" height="24" fill="#fff" />
      <circle cx="12" cy="12" r="6" fill="#bc002d" />
    </>
  ),
};

export default function Bandera({ codigo, className = 'h-5 w-5' }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-bandera={codigo}
      className={`shrink-0 ${className}`}
    >
      <clipPath id={id}>
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath={`url(#${id})`}>{BANDERAS[codigo]}</g>
      {/* Filo tenue: el negro de Alemania no se pierde contra el fondo. */}
      <circle cx="12" cy="12" r="11.5" fill="none" stroke="#fff" strokeOpacity="0.35" />
    </svg>
  );
}
