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
 * Alrededor corre un dibujo de obra: un eje cae con el punto, el suelo se traza
 * con el primer rebote y cada impacto deja una onda. CONTR sube letra por letra
 * desde el suelo, el eje se inclina hasta volverse el slash, y un barrido de luz
 * descubre LUZ. Todo en blanco.
 *
 * Las piezas son recortes del logo original, asi el ultimo cuadro es el logo
 * exacto. Al terminar, la portada lo toma desde ahi (`contraluz:intro-salida`).
 *
 * El punto no aparece hasta que el mapa esta armado (`contraluz:mapa-listo`, con
 * un tope de ESPERA_MS): su trabajo pesado no debe trabar los rebotes.
 */

const ESPERA_MS = 1600;

// Medidas de cada PNG, en pixeles: `corte` y `alto` encierran CONTR, `letras` son
// las divisiones entre sus letras, `palo` son las esquinas del slash (arriba izq,
// arriba der, abajo der, abajo izq), `barra` la rayita de la A, `luz` donde empieza
// LUZ, `piso` la base de las letras.
const LOGOS = {
  original: {
    src: '/logo/contraluz.png',
    w: 1659,
    h: 478,
    corte: 960,
    letras: [196, 416, 602, 781],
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
    letras: [196, 416, 602, 781],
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
  // Cada letra de CONTR va en su ventana, cerrada abajo en el suelo.
  const bordes = [0, ...L.letras, L.corte];
  const ventanas = bordes.slice(1).map(
    (fin, i) => `inset(0 ${pct(L.w - fin, L.w)} ${pct(L.h - L.alto, L.h)} ${pct(bordes[i], L.w)})`
  );
  // Inclinacion del slash: el eje vertical gira hasta este angulo.
  const anguloPalo = (Math.atan2(x0 - x3, y3 - y0) * 180) / Math.PI;
  const piezas = {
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
          gsap.set(q('[data-intro="contr"]'), { autoAlpha: 0 });
          gsap.set(q('[data-intro="entero"]'), { autoAlpha: 1 });
          gsap.delayedCall(0.9, fuera);
          return;
        }

        const altura = Math.min(window.innerHeight * 0.32, 280);
        const estela = q('[data-intro="estela"]');
        const ondas = q('[data-intro="onda"]');
        const guiaEje = q('[data-intro="guia-eje"]');
        const guiaTrazo = q('[data-intro="guia-trazo"]');
        const guiasSuelo = q('[data-intro="guia-suelo"]');
        const suelo = q('[data-intro="suelo"]');
        const rayos = q('[data-intro="rayo"]');
        const barrido = q('[data-intro="barrido"]');
        const onda = (hasta, duracion) => ({ scale: hasta, opacity: 0, duration: duracion, ease: 'power3.out' });

        gsap.set(punto, { y: -altura, autoAlpha: 1, scale: 0, transformOrigin: '50% 100%' });
        gsap.set(estela, { scaleY: 0, transformOrigin: '50% 100%' });
        gsap.set(q('[data-intro="letra"]'), { yPercent: 45 });
        gsap.set(guiaEje, { opacity: 0.22, transformOrigin: '50% 100%' });
        gsap.set(guiaTrazo, { scaleY: 0, transformOrigin: '50% 0%' });
        gsap.set(guiasSuelo, { opacity: 0.22, scaleX: 0 });
        gsap.set(ondas, { scale: 0.02, opacity: 1 });
        gsap.set(rayos, { scaleX: 0, transformOrigin: '0% 50%' });

        const yCentro = pct(yPunto, L.h);
        const tl = gsap
          .timeline({ onComplete: fuera })
          // El eje se dibuja y el punto aparece sobre el
          .to(guiaTrazo, { scaleY: 1, duration: 0.75, ease: 'power3.inOut' }, 0)
          .to(punto, { scale: 1, duration: 0.4, ease: 'back.out(2.5)' }, 0.2)
          // Cae con su estela
          .addLabel('caida', '+=0.15')
          .to(punto, { y: 0, duration: 0.5, ease: 'power2.in' }, 'caida')
          .to(estela, { scaleY: 1, duration: 0.5, ease: 'power2.in' }, 'caida')
          // Primer rebote: onda, y el suelo se traza hacia los dos lados
          .addLabel('rebote1')
          .set(estela, { scaleY: 0 }, 'rebote1')
          .to(ondas[0], onda(0.7, 0.85), 'rebote1')
          .to(guiasSuelo, { scaleX: 1, duration: 1.1, ease: 'expo.out' }, 'rebote1')
          .to(punto, { scaleX: 1.3, scaleY: 0.7, duration: 0.05, ease: 'none' }, 'rebote1')
          .to(punto, { scaleX: 1, scaleY: 1, duration: 0.14, ease: 'power1.out' })
          .to(punto, { y: -altura * 0.36, duration: 0.32, ease: 'power2.out' }, '<')
          // Segundo rebote: aqui para, con doble onda
          .addLabel('caida2')
          .to(punto, { y: 0, duration: 0.32, ease: 'power2.in' }, 'caida2')
          .to(estela, { scaleY: 0.45, duration: 0.32, ease: 'power2.in' }, 'caida2')
          .addLabel('rebote2')
          .set(estela, { scaleY: 0 }, 'rebote2')
          .to(ondas[1], onda(1, 1), 'rebote2')
          .to(ondas[2], onda(0.62, 0.9), 'rebote2+=0.09')
          .to(punto, { scaleX: 1.16, scaleY: 0.84, duration: 0.05, ease: 'none' }, 'rebote2')
          .to(punto, { scaleX: 1, scaleY: 1, duration: 0.28, ease: 'power2.out' })
          // CONTR sube desde el suelo, de la R a la C
          .addLabel('contr', 'rebote2+=0.3')
          .fromTo(suelo, { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'power3.inOut' }, 'contr')
          .to(
            q('[data-intro="letra"]'),
            { yPercent: 0, duration: 0.8, ease: 'expo.out', stagger: { each: 0.09, from: 'end' } },
            'contr+=0.12'
          )
          // Pausa: el trazo vuelve al punto
          .to(suelo, { scaleX: 0, duration: 0.45, ease: 'power3.inOut' }, '>-0.25')
          // El eje se inclina y el punto se estira en el slash, que empuja las letras
          .addLabel('slash', '+=0.1')
          .to(guiaEje, { rotate: anguloPalo, duration: 0.5, ease: 'power3.inOut' }, 'slash-=0.3')
          .fromTo(
            q('[data-intro="palo"]'),
            { clipPath: `inset(${yCentro} 0% ${pct(L.h - yPunto, L.h)} 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power3.out' },
            'slash'
          )
          .set(punto, { autoAlpha: 0 }, 'slash+=0.04')
          .to(guiaEje, { opacity: 0, duration: 0.3, ease: 'power1.out' }, 'slash+=0.1')
          .to(q('[data-intro="contr"]'), { xPercent: -0.9, duration: 0.12, ease: 'power2.out' }, 'slash')
          .to(q('[data-intro="contr"]'), { xPercent: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 'slash+=0.12')
          // Destello donde nace la rayita de la A: brillo, rayos y un anillo
          .addLabel('destello', 'slash+=0.5')
          .fromTo(
            q('[data-intro="destello"]'),
            { opacity: 0, scale: 0.2, rotate: -25 },
            { opacity: 1, scale: 1, rotate: 0, duration: 0.2, ease: 'power2.out' },
            'destello'
          )
          .to(q('[data-intro="destello"]'), { opacity: 0, scale: 0.55, duration: 0.42, ease: 'power2.in' }, 'destello+=0.2')
          .to(rayos, { scaleX: 1, duration: 0.24, ease: 'power3.out' }, 'destello')
          .to(rayos, { xPercent: 100, scaleX: 0, duration: 0.3, ease: 'power2.in' }, 'destello+=0.24')
          .fromTo(
            q('[data-intro="anillo"]'),
            { opacity: 1, scale: 0.2 },
            { opacity: 0, scale: 1, duration: 0.7, ease: 'expo.out' },
            'destello'
          )
          // La rayita completa la A
          .fromTo(
            q('[data-intro="barra"]'),
            { clipPath: `inset(${pct(L.barra[0][1], L.h)} 0% ${pct(L.h - L.barra[0][1], L.h)} 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power2.inOut' },
            'destello+=0.12'
          )
          // LUZ: un barrido de luz la va descubriendo, y el suelo se apaga
          .addLabel('luz', '>-0.05')
          .fromTo(
            q('[data-intro="luz"]'),
            { clipPath: `inset(0% ${pct(L.w - L.luz, L.w)} 0% 0%)` },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'power2.inOut' },
            'luz'
          )
          .fromTo(
            barrido,
            { opacity: 1, xPercent: (L.luz / L.w) * 100 },
            { xPercent: 100, duration: 0.95, ease: 'power2.inOut', immediateRender: false },
            'luz'
          )
          .to(barrido, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 'luz+=0.8')
          .to(guiasSuelo, { opacity: 0, duration: 0.7, ease: 'power1.inOut' }, 'luz+=0.2')
          // El logo entero, sin las uniones de los recortes, con un halo detras
          .set(q('[data-intro="entero"]'), { autoAlpha: 1 })
          .addLabel('halo')
          .to(q('[data-intro="halo"]'), { opacity: 0.08, duration: 0.35, ease: 'power2.out' }, 'halo')
          .to(q('[data-intro="halo"]'), { opacity: 0, duration: 0.6, ease: 'power2.inOut' }, 'halo+=0.35')
          .to({}, { duration: 0.1 });

        // Un acercamiento lento de camara de principio a fin. Termina en escala 1:
        // la portada toma el logo con esa medida.
        tl.fromTo(logo.current, { scale: 1.06 }, { scale: 1, duration: tl.duration(), ease: 'power1.out' }, 0);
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
  }, [reduced, salir, L, yPunto, anguloPalo]);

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
        {/* Halo detras del logo terminado */}
        <span
          data-intro="halo"
          className="pointer-events-none absolute -inset-[35%] opacity-0"
          style={{ background: 'radial-gradient(closest-side, #fff 0%, rgba(255,255,255,0.35) 45%, transparent 100%)' }}
        />

        {/* El dibujo de obra: el eje del punto y el suelo, de borde a borde */}
        <span
          data-intro="guia-eje"
          className="pointer-events-none absolute w-px opacity-0"
          style={{ left: pct(xPunto, L.w), top: `calc(${pct(yPunto, L.h)} - 100vh)`, height: '100vh' }}
        >
          <span data-intro="guia-trazo" className="block h-full w-full bg-white" />
        </span>
        <span
          data-intro="guia-suelo"
          className="pointer-events-none absolute h-px origin-right bg-white opacity-0"
          style={{ left: `calc(${pct(xPunto, L.w)} - 100vw)`, top: pct(L.alto, L.h), width: '100vw' }}
        />
        <span
          data-intro="guia-suelo"
          className="pointer-events-none absolute h-px origin-left bg-white opacity-0"
          style={{ left: pct(xPunto, L.w), top: pct(L.alto, L.h), width: '100vw' }}
        />

        {/* Las ondas de los impactos, aplastadas como si corrieran por el suelo */}
        <div
          className="pointer-events-none absolute aspect-square w-[52%] -translate-x-1/2 -translate-y-1/2 scale-y-[.28]"
          style={{ left: pct(xPunto, L.w), top: pct(L.alto, L.h) }}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} data-intro="onda" className="absolute inset-0 rounded-full border border-white opacity-0" />
          ))}
        </div>

        <div data-intro="contr" className="absolute inset-0">
          {ventanas.map((ventana) => (
            <div key={ventana} className="absolute inset-0" style={{ clipPath: ventana }}>
              <img
                data-intro="letra"
                src={L.src}
                alt=""
                draggable="false"
                className="absolute inset-0 block h-full w-full select-none"
              />
            </div>
          ))}
        </div>
        {/* El trazo que recorre el suelo mientras suben las letras */}
        <span
          data-intro="suelo"
          className="pointer-events-none absolute left-0 h-[2px] origin-right bg-white opacity-0"
          style={{ top: pct(L.alto, L.h), width: pct(xPunto, L.w) }}
        />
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

        {/* El barrido que descubre LUZ */}
        <div data-intro="barrido" className="pointer-events-none absolute inset-0 opacity-0">
          <span
            className="absolute inset-y-[12%] left-0 w-[2px] bg-white"
            style={{ boxShadow: '0 0 28px 7px rgba(255,255,255,0.4)' }}
          />
        </div>

        {/* El destello: un brillo, dos lineas finas en cruz, rayos y un anillo */}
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
          <span data-intro="anillo" className="absolute inset-[14%] rounded-full border border-white opacity-0" />
          {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((grados) => (
            <span
              key={grados}
              className="absolute left-1/2 top-1/2 h-px w-[42%] origin-left"
              style={{ transform: `rotate(${grados}deg) translateX(14%)` }}
            >
              <span data-intro="rayo" className="block h-full w-full bg-white" />
            </span>
          ))}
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
        >
          {/* La estela de la caida, un cometa que nace del centro del punto */}
          <span
            data-intro="estela"
            className="absolute bottom-1/2 left-0 h-[700%] w-full opacity-50"
            style={{
              background: 'linear-gradient(to top, #fff, transparent)',
              clipPath: 'polygon(0 100%, 100% 100%, 50% 0)',
            }}
          />
        </span>
      </div>
    </div>
  );
}
