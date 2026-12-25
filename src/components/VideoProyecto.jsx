import { useRef, useState } from 'react';

/**
 * Video de un proyecto. Antes de empezar muestra la foto con un boton grande en
 * el centro (con `preload="none"` el navegador solo atiende su boton pequeno);
 * al reproducir quedan los controles normales del navegador.
 */
export default function VideoProyecto({ src, poster, etiqueta }) {
  const video = useRef(null);
  const [iniciado, setIniciado] = useState(false);

  const empezar = () => {
    setIniciado(true);
    video.current.focus({ preventScroll: true });
    video.current.play().catch(() => {}); // si el navegador lo frena, quedan los controles
  };

  return (
    <div className="relative isolate overflow-hidden rounded-2xl">
      <video
        ref={video}
        src={src}
        poster={poster}
        controls={iniciado}
        playsInline
        preload="none"
        tabIndex={iniciado ? 0 : -1}
        className="aspect-video w-full bg-black object-cover"
      />
      {!iniciado && (
        <button
          type="button"
          onClick={empezar}
          aria-label={etiqueta}
          data-cursor="hover"
          className="group absolute inset-0 grid place-items-center bg-void/25 transition-colors duration-500 hover:bg-void/10"
        >
          <span className="grid h-20 w-20 place-items-center rounded-full border-2 border-ember bg-void/70 shadow-[0_0_36px_rgba(255,255,255,0.35)] transition-transform duration-500 ease-cine group-hover:scale-110 md:h-28 md:w-28">
            <svg viewBox="0 0 16 20" className="ml-1.5 h-6 w-auto fill-ember md:h-8" aria-hidden="true">
              <path d="M0 0l16 10L0 20z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
