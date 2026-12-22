import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../hooks/useAnimations";
import { useReducedMotion } from "../hooks/useMedia";
import { useLang, UI } from "../context/LanguageContext";

/**
 * Preloader — "Del trazo a la luz": la misma apertura del reel del estudio,
 * sobre negro y en silencio.
 *
 *   0.0-0.5s  negro con polvo de luz; aparece un punto donde empieza el slash
 *   0.5-1.0s  el punto baja y dibuja el slash, de arriba a abajo
 *   0.9-2.4s  CONTR sale del slash, de la R a la C: cada letra llega en
 *             contorno, con sus ecos, y despues se rellena
 *   2.3-3.4s  ALUZ aparece de izquierda a derecha, a media luz
 *   3.4-4.0s  ALUZ se enciende y queda el logo limpio
 *
 * Todo se pinta desde una sola funcion `pintar(t)` que mueve un tween de GSAP;
 * asi "Saltar" es ir al final. Las piezas son recortes del logo original y el
 * ultimo cuadro es el logo exacto: la portada lo toma desde ahi
 * (`contraluz:intro-salida`).
 */

const DURACION = 4.3; // segundos
const MOTAS = 48;

// Tiempos de cada tramo, en segundos.
const PUNTO = [0.3, 0.5];
const TRAZO = [0.55, 1.0];
const CONTR = { desde: 0.92, paso: 0.13, dura: 0.95 };
const ALUZ = { desde: 2.3, paso: 0.16, dura: 0.6 };
const ENCIENDE = [3.4, 4.0];
const MEDIA_LUZ = 0.5; // brillo de ALUZ antes de encenderse

// Medidas de cada PNG, en pixeles: `letras` son las divisiones entre las letras
// de CONTR, `der` las de ALUZ (despues de la A), `palo` las esquinas del slash
// (arriba izq, arriba der, abajo der, abajo izq).
const LOGOS = {
  original: {
    src: "/logo/contraluz.png",
    w: 1659,
    h: 478,
    letras: [196, 416, 602, 781],
    der: [1170, 1315, 1493],
    palo: [
      [1108.5, 0],
      [1143, 0],
      [939, 478],
      [905.5, 478],
    ],
  },
  compacto: {
    src: "/logo/contraluz-compacto.png",
    w: 1664,
    h: 488,
    letras: [196, 416, 602, 781],
    der: [1170, 1318, 1493],
    palo: [
      [1111, 0],
      [1145, 0],
      [938, 488],
      [903, 488],
    ],
  },
};

// Curvas: cubic-bezier como en CSS.
const bezier = (x1, y1, x2, y2) => {
  const A = (a, b) => 1 - 3 * b + 3 * a;
  const B = (a, b) => 3 * b - 6 * a;
  const C = (a) => 3 * a;
  const val = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const der = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = der(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      t -= (val(t, x1, x2) - x) / d;
    }
    return val(Math.min(1, Math.max(0, t)), y1, y2);
  };
};
const sale = bezier(0.16, 1, 0.3, 1);
const cruza = bezier(0.65, 0, 0.35, 1);
const trazoCurva = bezier(0.7, 0, 0.2, 1);
const lineal = (x) => x;
const entre = (x) => Math.min(1, Math.max(0, x));

// Interpola `t` por los tramos de `xs` -> `ys` (con tope a los lados).
const tramo = (t, xs, ys, curva = lineal) => {
  if (t <= xs[0]) return ys[0];
  if (t >= xs[xs.length - 1]) return ys[ys.length - 1];
  let i = 0;
  while (t > xs[i + 1]) i++;
  const u = curva((t - xs[i]) / (xs[i + 1] - xs[i]));
  return ys[i] + (ys[i + 1] - ys[i]) * u;
};

export default function Preloader({ onDone }) {
  const root = useRef(null);
  const logo = useRef(null);
  const saliendo = useRef(false);
  const saltar = useRef(null);
  const reduced = useReducedMotion();
  const { lang } = useLang();
  // Se decide una vez al abrir: el mismo PNG que usara la portada.
  const [L] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 768px)").matches
      ? LOGOS.original
      : LOGOS.compacto,
  );
  const [vertical] = useState(
    () =>
      typeof window !== "undefined" && window.innerWidth < window.innerHeight,
  );
  // Grosor del contorno de las letras, segun el ancho que tendra el logo.
  const [grosor] = useState(() => {
    if (typeof window === "undefined") return 1.2;
    const ancho = vertical
      ? window.innerWidth * 0.86
      : Math.min(window.innerWidth * 0.46, window.innerHeight * 0.82);
    return Math.min(2.2, Math.max(0.8, ancho * 0.0022));
  });
  // Polvo de luz por toda la pantalla: cada mota con su azar fijo.
  const [motas] = useState(() =>
    Array.from({ length: MOTAS }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      tam: 1 + Math.random() * 1.4,
      brillo: 0.18 + Math.random() * 0.47,
      ritmo: 0.6 + Math.random() * 1.6,
      fase: Math.random() * Math.PI * 2,
      sube: 3 + Math.random() * 9,
    })),
  );

  // Geometria: el slash, de su punta de arriba a la de abajo.
  const [[x0], [x1], [x2], [x3]] = L.palo;
  const BX = (x0 + x1 + x2 + x3) / 4;
  const barraX = BX / L.w;
  const arribaX = (x0 + x1) / 2 / L.w;
  const abajoX = (x2 + x3) / 2 / L.w;
  const pct = (v, total) => `${(v / total) * 100}%`;
  const pc = (v) => `${(v / L.w) * 100}%`;
  const partes = {
    contr: `polygon(0 0, ${pc(x0)} 0, ${pc(x3)} 100%, 0 100%)`,
    palo: `polygon(${pc(x0)} 0, ${pc(x1)} 0, ${pc(x2)} 100%, ${pc(x3)} 100%)`,
    luz: `polygon(${pc(x1)} 0, 100% 0, 100% 100%, ${pc(x2)} 100%)`,
  };
  // Las letras: tramos en x; R y A se separan del slash con su parte. `orden`
  // es el turno de cada una: CONTR sale de la R a la C, ALUZ de la A a la Z.
  const { izq, der } = useMemo(() => {
    const a = [0, ...L.letras, x0 + 2];
    const b = [x3 - 2, ...L.der, L.w];
    return {
      izq: a.slice(1).map((fin, i) => ({ a: a[i], b: fin, orden: a.length - 2 - i })),
      der: b.slice(1).map((fin, i) => ({ a: b[i], b: fin, orden: i })),
    };
  }, [L, x0, x3]);

  const salir = useCallback(() => {
    if (saliendo.current) return;
    saliendo.current = true;
    const el = root.current;
    // La portada toma el logo con esta posicion y tamano, y lo desliza a su lugar
    // mientras la intro se funde.
    const r = logo.current.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("contraluz:intro-salida", {
        detail: {
          cx: r.left + r.width / 2,
          cy: r.top + r.height / 2,
          ancho: r.width,
        },
      }),
    );
    gsap
      .timeline({
        onComplete: () => {
          window.__lenis?.start();
          onDone?.();
          window.__introEnCurso = false;
          // Aviso para la portada y la apertura del recorrido.
          window.__introFin = true;
          window.dispatchEvent(new Event("contraluz:intro-fin"));
        },
      })
      .to(el, { opacity: 0, duration: 0.55, ease: "power2.inOut" })
      .set(el, { display: "none" });
  }, [onDone]);

  // Mientras dura la intro la pagina de atras no se mueve.
  useEffect(() => {
    window.__lenis?.stop();
    return () => window.__lenis?.start();
  }, []);

  useEffect(() => {
    let vivo = true;
    let ctx;
    // Fuera del contexto de GSAP: lo que la portada anima al recibir el aviso se
    // desharia con el ctx.revert() de esta intro y el logo desapareceria.
    const fuera = () => setTimeout(salir, 0);

    const animar = () => {
      if (!vivo) return;
      window.__introEnCurso = true;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const caja = logo.current;
        const piezas = q('[data-intro="piezas"]')[0];
        const entero = q('[data-intro="entero"]')[0];
        gsap.set(caja, { autoAlpha: 1 });

        if (reduced) {
          gsap.set(piezas, { autoAlpha: 0 });
          gsap.set(entero, { autoAlpha: 1 });
          gsap.delayedCall(0.9, fuera);
          return;
        }

        const punto = q('[data-intro="punto"]')[0];
        const palo = q('[data-intro="palo"]')[0];
        const paloRecorte = q('[data-intro="palo-recorte"]')[0];
        const halo = q('[data-intro="halo"]')[0];
        const llenos = q('[data-intro="lleno"]');
        const trazos = q('[data-intro="trazo"]');
        const ecosA = q('[data-intro="eco-a"]');
        const ecosB = q('[data-intro="eco-b"]');
        const finas = q('[data-intro="fina"]');
        const polvo = q('[data-intro="mota"]');
        const { width: A, height: B } = caja.getBoundingClientRect();

        // Un cuadro de la intro en el segundo `t`.
        const pintar = (t) => {
          const nace = tramo(t, PUNTO, [0, 1], sale);
          const baja = tramo(t, TRAZO, [0, 1], trazoCurva);
          const apaga = tramo(t, [TRAZO[1] - 0.05, TRAZO[1] + 0.35], [1, 0]);
          const brillo = tramo(t, [TRAZO[0], TRAZO[1], 2.4, 3.6], [0, 1, 0.7, 0]);
          const luzAtras = tramo(t, [0.5, 1.1, 2.6, 3.8], [0, 1, 0.6, 0]);
          const enciende = tramo(t, ENCIENDE, [0, 1], cruza);
          const destello = tramo(
            t,
            [ENCIENDE[0], ENCIENDE[0] + 0.3, ENCIENDE[1] + 0.2],
            [0, 1, 0],
          );
          const empuje = tramo(t, [0.5, DURACION], [1.04, 1], sale);

          caja.style.transform = `scale(${empuje})`;
          halo.style.opacity = luzAtras * 0.62;

          // El punto es la punta del trazo: baja por el slash mientras lo dibuja.
          const px = (arribaX + (abajoX - arribaX) * baja) * A;
          punto.style.transform = `translate(${px}px, ${baja * B}px) translate(-50%, -50%) scale(${nace * (1 - 0.35 * baja)})`;
          punto.style.opacity = nace * apaga;
          paloRecorte.style.clipPath = `inset(0 0 ${(1 - baja) * 100}% 0)`;
          palo.style.filter =
            brillo > 0.01
              ? `brightness(${1 + 0.12 * brillo}) drop-shadow(0 0 ${A * 0.01 * brillo}px rgba(255,255,255,${brillo})) drop-shadow(0 0 ${A * 0.042 * brillo}px rgba(255,255,255,${0.65 * brillo}))`
              : "none";

          // CONTR: cada letra sale del slash en contorno, con un eco que la
          // sigue y otro que se le adelanta, y despues se rellena.
          izq.forEach((l, i) => {
            const p = entre((t - CONTR.desde - l.orden * CONTR.paso) / CONTR.dura);
            const dx = (1 - sale(p)) * A * 0.06;
            const contorno = tramo(p, [0, 0.12, 0.5, 0.85], [0, 1, 1, 0]);
            const adelanta = tramo(p, [0.15, 0.42, 0.9], [0, 1, 0]);
            trazos[i].style.opacity = contorno;
            trazos[i].style.transform = `translateX(${dx}px)`;
            llenos[i].style.opacity = tramo(p, [0.4, 0.85], [0, 1], cruza);
            llenos[i].style.transform = `translateX(${dx}px)`;
            ecosA[i].style.opacity = 0.6 * tramo(p, [0, 0.1, 0.6], [0, 1, 0]);
            ecosA[i].style.transform = `translateX(${dx * 2.2}px)`;
            ecosB[i].style.opacity = 0.45 * adelanta;
            ecosB[i].style.transform = `translateX(${-A * 0.026 * adelanta}px)`;
          });

          // ALUZ: de izquierda a derecha, a media luz, hasta que se enciende.
          der.forEach((l, i) => {
            const p = entre((t - ALUZ.desde - l.orden * ALUZ.paso) / ALUZ.dura);
            const av = sale(p);
            const el = finas[i];
            const borroso = (1 - av) * A * 0.006;
            el.style.opacity =
              Math.min(1, p / 0.5) * (MEDIA_LUZ + (1 - MEDIA_LUZ) * enciende);
            el.style.transform = `translateX(${-(1 - av) * A * 0.012}px)`;
            el.style.filter =
              borroso > 0.05 || destello > 0.01
                ? `blur(${borroso}px) drop-shadow(0 0 ${A * 0.012}px rgba(255,255,255,${0.9 * destello}))`
                : "none";
          });

          const aire = tramo(t, [0, 0.8], [0, 1]);
          motas.forEach((m, i) => {
            const el = polvo[i];
            el.style.opacity =
              aire * m.brillo * (0.65 + 0.35 * Math.sin(t * m.ritmo + m.fase));
            el.style.transform = `translateY(${-t * m.sube}px)`;
          });
        };

        const reloj = { t: 0 };
        pintar(0);
        const tl = gsap.timeline({ onComplete: fuera }).to(reloj, {
          t: DURACION,
          duration: DURACION,
          ease: "none",
          onUpdate: () => pintar(reloj.t),
        });
        // El ultimo cuadro: el logo entero, sin las uniones de los recortes.
        tl.set(piezas, { autoAlpha: 0 }).set(entero, { autoAlpha: 1 }, "<");

        // Saltar: al ultimo cuadro, el logo entero, y de ahi la salida de siempre.
        saltar.current = () => tl.progress(1);
        gsap.to(q('[data-intro="saltar"]'), {
          autoAlpha: 1,
          duration: 0.5,
          delay: 0.5,
          ease: "power1.out",
        });
      }, root);
    };

    // Arranca con el logo decodificado.
    const img = new Image();
    img.src = L.src;
    img.decode().catch(() => {}).then(animar);

    return () => {
      vivo = false;
      ctx?.revert();
    };
  }, [reduced, salir, L, izq, der, motas, arribaX, abajoX]);

  // Una letra: su tramo del logo, recortado a su lado del slash.
  const letra = (l, parte) => (
    <div
      className="absolute inset-0"
      style={{
        clipPath: `inset(-30% ${pct(L.w - l.b, L.w)} -30% ${pct(l.a, L.w)})`,
      }}
    >
      <img
        src={L.src}
        alt=""
        draggable="false"
        style={{ clipPath: parte }}
        className="absolute inset-0 block h-full w-full select-none"
      />
    </div>
  );
  const capa = "absolute inset-0 opacity-0 will-change-[transform,opacity]";
  const contorno = { filter: "url(#intro-contorno)" };

  return (
    <div
      ref={root}
      role="status"
      aria-label={UI[lang].introCargando}
      className="fixed inset-0 z-preloader grid place-items-center overflow-hidden bg-void"
    >
      {/* Deja solo el borde de cada letra: la letra menos ella misma encogida. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <filter id="intro-contorno" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="erode" radius={grosor} result="adentro" />
          <feComposite in="SourceGraphic" in2="adentro" operator="out" />
        </filter>
      </svg>

      {/* Polvo de luz */}
      {motas.map((m, i) => (
        <span
          key={i}
          data-intro="mota"
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-white opacity-0"
          style={{ left: `${m.x}%`, top: `${m.y}%`, width: m.tam, height: m.tam }}
        />
      ))}

      <div
        ref={logo}
        aria-hidden="true"
        className={`invisible relative ${vertical ? "w-[86vw]" : "w-[min(46vw,82vh)]"}`}
        style={{
          aspectRatio: `${L.w} / ${L.h}`,
          transformOrigin: `${barraX * 100}% 50%`,
        }}
      >
        {/* Luz de fondo que deja el trazo */}
        <span
          data-intro="halo"
          className="pointer-events-none absolute opacity-0"
          style={{
            left: pct(BX, L.w),
            top: "50%",
            width: "150%",
            height: "260%",
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(closest-side, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.05) 45%, transparent 100%)",
          }}
        />

        <div data-intro="piezas" className="absolute inset-0">
          {/* CONTR: dos ecos, el contorno y la letra llena */}
          {izq.map((l) => (
            <div key={l.a} className="absolute inset-0">
              <div data-intro="eco-a" className={capa} style={contorno}>
                {letra(l, partes.contr)}
              </div>
              <div data-intro="eco-b" className={capa} style={contorno}>
                {letra(l, partes.contr)}
              </div>
              <div data-intro="trazo" className={capa} style={contorno}>
                {letra(l, partes.contr)}
              </div>
              <div data-intro="lleno" className={capa}>
                {letra(l, partes.contr)}
              </div>
            </div>
          ))}

          {/* ALUZ */}
          {der.map((l) => (
            <div key={l.a} data-intro="fina" className="absolute inset-0 opacity-0">
              {letra(l, partes.luz)}
            </div>
          ))}

          {/* El slash: se dibuja de arriba a abajo. El brillo va por fuera del
              recorte: si no, el recorte lo corta en bordes rectos y se ve un
              recuadro alrededor de la linea. */}
          <div data-intro="palo" className="absolute inset-0">
            <div
              data-intro="palo-recorte"
              className="absolute inset-0"
              style={{ clipPath: "inset(0 0 100% 0)" }}
            >
              <img
                src={L.src}
                alt=""
                draggable="false"
                style={{ clipPath: partes.palo }}
                className="absolute inset-0 block h-full w-full select-none"
              />
            </div>
          </div>
        </div>

        <img
          data-intro="entero"
          src={L.src}
          alt=""
          draggable="false"
          className="invisible absolute inset-0 block h-full w-full select-none"
        />

        {/* El punto de luz: la punta del trazo */}
        <span
          data-intro="punto"
          className="pointer-events-none absolute left-0 top-0 aspect-square w-[14%] rounded-full opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(circle, #fff 0%, #fff 5%, rgba(255,255,255,0.55) 10%, rgba(255,255,255,0.14) 26%, transparent 62%)",
          }}
        />
      </div>

      <button
        type="button"
        data-intro="saltar"
        onClick={() => saltar.current?.()}
        data-cursor="hover"
        className="label invisible absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 inline-flex min-h-[44px] items-center px-3 text-bone/40 opacity-0 transition-colors duration-300 hover:text-bone focus-visible:text-bone md:right-8"
      >
        {UI[lang].introSaltar}
      </button>
    </div>
  );
}
