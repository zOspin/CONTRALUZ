import Particulas from './Particulas';

/**
 * Una foto dentro de una esfera de puntos de luz que gira. El borde de la foto
 * se deshace en negro y los puntos lo rodean; sobre la persona casi no pasan.
 */
export default function FotoEsfera({ src, alt, className = '' }) {
  return (
    <div className={`relative isolate aspect-square ${className}`}>
      <div className="foto-esfera absolute inset-[7%] overflow-hidden rounded-full">
        <img src={src} alt={alt} loading="lazy" decoding="async" className="img-bw h-full w-full object-cover" />
      </div>
      {/* El lienzo es mas grande que la esfera: caben los puntos que se escapan. */}
      <div className="pointer-events-none absolute -inset-[12%]">
        <Particulas forma="esfera" />
      </div>
    </div>
  );
}
