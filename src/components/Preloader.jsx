import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from '../hooks/useAnimations';
import { useReducedMotion } from '../hooks/useMedia';
import { useLang } from '../context/LanguageContext';

/**
 * Preloader — el logo se arma desde un punto, sobre negro y en silencio:
 *
 *   punto blanco -> cae y da dos rebotes, en el segundo para -> sale CONTR ->
 *   pausa -> el punto se estira en el slash -> destello -> la rayita de la A ->
 *   LUZ.
 *
 * Las piezas son recortes del logo original, asi el ultimo cuadro es el logo
 * exacto. Al terminar, la portada lo toma desde ahi (`contraluz:intro-salida`).
 *
 * El punto no aparece hasta que el mapa esta armado (`contraluz:mapa-listo`, con
 * un tope de ESPERA_MS): su trabajo pesado no debe trabar los rebotes.
 */

const ESPERA_MS = 1600;

// Medidas de cada PNG, en pixeles: `corte` y `alto` encierran CONTR, `palo` son las
// esquinas del slash (arriba izq, arriba der, abajo der, abajo izq), `barra` la
// rayita de la A, `luz` donde empieza LUZ, `piso` la base de las letras.
const LOGOS = {
  original: {
    src: '/logo/contraluz.png',
    w: 1659,
    h: 478,
    corte: 960,
    alto: 340,
    palo: [[1108.5, 0], [1143, 0], [939, 478], [905.5, 478]],
    barra: [[1081, 150], [1170, 150], [1170, 336], [1002, 336]],
    luz: 1175,
    piso: 332,
  },
  compacto: {
    src: '/logo/contraluz-compacto.png',
    w: 1664,
    h: 488,
    corte: 958,
    alto: 339,
    palo: [[1111, 0], [1145, 0], [938, 488], [903, 488]],
    barra: [[1083, 150], [1170, 150], [1170, 345], [999, 345]],
    luz: 1172,
    piso: 338,
  },
};

export default function Preloader({ onDone }) {
  const root = useRef(null);
  const logo = useRef(null);
  const saliendo = useRef(false);
  const reduced = useReducedMotion();
  const { lang } = useLang();
  // Se decide una vez al abrir: el mismo PNG que usara la portada.
  const [L] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches ? LOGOS.original : LOGOS.compacto
  );
  const [vertical] = useState(() => typeof window !== 'undefined' && window.innerWidth < window.innerHeight);

  // Geometria del punto: tan ancho como el slash y apoyado en la base de las
  // letras, justo sobre el eje del slash (de ahi nace).
  const [[x0, y0], [x1, y1], , [x3, y3]] = L.palo;
  const anchoPalo = x1 - x0;
  const yPunto = L.piso - anchoPalo / 2;
  const xPunto = x0 + ((x3 - x0) * (yPunto - y0)) / (y3 - y0) + anchoPalo / 2;
  const pct = (v, total) => `${(v / total) * 100}%`;
  const poligono = (puntos) => `polygon(${puntos.map(([x, y]) => `${pct(x, L.w)} ${pct(y, L.h)}`).join(', ')})`;
  const piezas = {
    contr: `inset(0 ${pct(L.w - L.corte, L.w)} ${pct(L.h - L.alto, L.h)} 0)`,
    palo: poligono(L.palo),
    barra: poligono(L.barra),
    luz: `inset(0 0 0 ${pct(L.luz, L.w)})`,
  };

  const salir = useCallback(() => {
    if (saliendo.current) return;
    saliendo.current = true;
    const el = root.current;
    // La portada toma el logo con esta posicion y tamano, y lo desliza a su lugar
    // mientras la intro se funde.
    const r = logo.current.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent('contraluz:intro-salida', {
        detail: { cx: r.left + r.width / 2, cy: r.top + r.height / 2, ancho: r.width },
      })
    );
    gsap
      .timeline({
        onComplete: () => {
          window.__lenis?.start();
          onDone?.();
          window.__introEnCurso = false;
          // Aviso para la portada (mapa y textos) y la apertura del recorrido.
          window.__introFin = true;
          window.dispatchEvent(new Event('contraluz:intro-fin'));
        },
      })
      .to(el, { opacity: 0, duration: 0.55, ease: 'power2.inOut' })
      .set(el, { display: 'none' });
  }, [onDone]);

  // Mientras dura la intro la pagina de atras no se mueve.
  useEffect(() => {
    window.__lenis?.stop();
    return () => window.__lenis?.start();
  }, []);

  useEffect(() => {
    let vivo = true;
    let ctx;
    let tope;
    // Fuera del contexto de GSAP: lo que la portada anima al recibir el aviso se
    // desharia con el ctx.revert() de esta intro y el logo desapareceria.
    const fuera = () => setTimeout(salir, 0);

    const animar = () => {
      if (!vivo) return;
      window.__introEnCurso = true;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const punto = q('[data-intro="punto"]');
        gsap.set(logo.current, { autoAlpha: 1 });

        if (reduced) {
          gsap.set(q('[data-intro="entero"]'), { autoAlpha: 1 });
          gsap.delayedCall(0.9, fuera);
          return;
        }

        const altura = Math.min(window.innerHeight * 0.32, 280);
        gsap.set(punto, { y: -altura, autoAlpha: 1, scale: 0, transformOrigin: '50% 100%' });

        const yCentro = pct(yPunto, L.h);
        gsap
          .timeline({ onComplete: fuera })
          // El punto
          .to(punto, { scale: 1, duration: 0.45, ease: 'back.out(2)' })
          // Cae: primer rebote
          .to(punto, { y: 0, duration: 0.5, ease: 'power2.in' }, '+=0.35')
          .to(punto, { scaleX: 1.3, scaleY: 0.7, duration: 0.05, ease: 'none' })
          .to(punto, { scaleX: 1, scaleY: 1, duration: 0.14, ease: 'power1.out' })
          .to(punto, { y: -altura * 0.36, duration: 0.32, ease: 'power2.out' }, '<')
          // Segundo rebote: aqui para
          .to(punto, { y: 0, duration: 0.32, ease: 'power2.in' })
          .to(punto, { scaleX: 1.16, scaleY: 0.84, duration: 0.05, ease: 'none' })
          .to(punto, { scaleX: 1, scaleY: 1, duration: 0.28, ease: 'power2.out' })
          // CONTR nace del punto, hacia la izquierda
          .fromTo(
            q('[data-intro="contr"]'),
            { clipPath: `inset(0% 0% 0% ${pct(L.corte, L.w)})` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power3.inOut' },
            '+=0.2'
          )
          // Pausa, y el punto se estira en el slash
          .addLabel('slash', '+=0.55')
          .fromTo(
            q('[data-intro="palo"]'),
            { clipPath: `inset(${yCentro} 0% ${pct(L.h - yPunto, L.h)} 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power3.out' },
            'slash'
          )
          .set(punto, { autoAlpha: 0 }, 'slash+=0.04')
          // Destello donde nace la rayita de la A
          .addLabel('destello', 'slash+=0.5')
          .fromTo(
            q('[data-intro="destello"]'),
            { opacity: 0, scale: 0.2, rotate: -25 },
            { opacity: 1, scale: 1, rotate: 0, duration: 0.2, ease: 'power2.out' },
            'destello'
          )
          .to(q('[data-intro="destello"]'), { opacity: 0, scale: 0.55, duration: 0.42, ease: 'power2.in' }, 'destello+=0.2')
          // La rayita completa la A
          .fromTo(
            q('[data-intro="barra"]'),
            { clipPath: `inset(${pct(L.barra[0][1], L.h)} 0% ${pct(L.h - L.barra[0][1], L.h)} 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power2.inOut' },
            'destello+=0.12'
          )
          // LUZ, de izquierda a derecha
          .fromTo(
            q('[data-intro="luz"]'),
            { clipPath: `inset(0% ${pct(L.w - L.luz, L.w)} 0% 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.85, ease: 'power2.inOut' },
            '>-0.05'
          )
          // El logo entero, sin las uniones de los recortes
          .set(q('[data-intro="entero"]'), { autoAlpha: 1 })
          .to({}, { duration: 0.7 });
      }, root);
    };

    // Arranca con el logo decodificado y, en la portada, con el mapa armado.
    const img = new Image();
    img.src = L.src;
    const enPortada = window.location.pathname === '/';
    const mapa = new Promise((res) => {
      if (!enPortada || reduced || window.__mapaListo) return res();
      window.addEventListener('contraluz:mapa-listo', res, { once: true });
      tope = setTimeout(res, ESPERA_MS);
    });
    Promise.all([img.decode().catch(() => {}), mapa]).then(animar);

    return () => {
      vivo = false;
      clearTimeout(tope);
      ctx?.revert();
    };
  }, [reduced, salir, L, yPunto]);

  const imagen = (recorte) => (
    <img
      src={L.src}
      alt=""
      draggable="false"
      style={{ clipPath: recorte }}
      className="absolute inset-0 block h-full w-full select-none"
    />
  );

  return (
    <div
      ref={root}
      role="status"
      aria-label={lang === 'en' ? 'Loading portfolio' : 'Cargando portafolio'}
      className="fixed inset-0 z-preloader grid place-items-center overflow-hidden bg-void"
    >
      <div
        ref={logo}
        aria-hidden="true"
        className={`invisible relative ${vertical ? 'w-[86vw]' : 'w-[min(46vw,82vh)]'}`}
        style={{ aspectRatio: `${L.w} / ${L.h}` }}
      >
        <div data-intro="contr" className="absolute inset-0" style={{ clipPath: 'inset(0 100% 0 0)' }}>
          {imagen(piezas.contr)}
        </div>
        <div data-intro="palo" className="absolute inset-0" style={{ clipPath: 'inset(0 100% 0 0)' }}>
          {imagen(piezas.palo)}
        </div>
        <div data-intro="barra" className="absolute inset-0" style={{ clipPath: 'inset(0 100% 0 0)' }}>
          {imagen(piezas.barra)}
        </div>
        <div data-intro="luz" className="absolute inset-0" style={{ clipPath: 'inset(0 100% 0 0)' }}>
          {imagen(piezas.luz)}
        </div>
        <img
          data-intro="entero"
          src={L.src}
          alt=""
          draggable="false"
          className="invisible absolute inset-0 block h-full w-full select-none"
        />

        {/* El destello: un brillo y dos lineas finas en cruz */}
        <div
          data-intro="destello"
          className="pointer-events-none absolute aspect-square w-[34%] -translate-x-1/2 -translate-y-1/2 opacity-0"
          style={{ left: pct(L.barra[0][0] - 4, L.w), top: pct(L.barra[0][1] + 10, L.h) }}
        >
          <span
            className="absolute inset-[22%] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.25) 22%, transparent 68%)' }}
          />
          <span className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
          <span className="absolute inset-y-[14%] left-1/2 w-px bg-gradient-to-b from-transparent via-white to-transparent" />
        </div>

        {/* El punto, apoyado en la base de las letras */}
        <span
          data-intro="punto"
          className="invisible absolute aspect-square rounded-full bg-[#fff] will-change-transform"
          style={{
            width: pct(anchoPalo, L.w),
            left: pct(xPunto - anchoPalo / 2, L.w),
            top: pct(yPunto - anchoPalo / 2, L.h),
          }}
        />
      </div>
    </div>
  );
}
