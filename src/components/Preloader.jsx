import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../hooks/useAnimations";
import { useReducedMotion } from "../hooks/useMedia";
import { useLang } from "../context/LanguageContext";

/**
 * Preloader — "Desde un punto": el nombre nace de un solo punto de luz, sobre
 * negro y en silencio. Es la misma pieza que video/src/intros/IntroPunto.tsx.
 *
 *   0.2-1.6s  un punto de luz cae y rebota tres veces (se aplasta al tocar)
 *             hasta quedar donde el slash cruza la mitad del logo
 *   1.6-2.2s  el punto se estira en el slash, con un destello horizontal fino
 *   2.1-3.8s  desde el slash sale un frente de luz hacia los dos lados; cada
 *             letra se condensa a su paso (de luz difusa a nitida) y sueltan
 *             un polvo de luz
 *   3.8-4.6s  la luz se asienta y queda el logo limpio
 *
 * Todo se pinta desde una sola funcion `pintar(t)` que mueve un tween de GSAP;
 * asi "Saltar" es ir al final. Las piezas son recortes del logo original y el
 * ultimo cuadro es el logo exacto: la portada lo toma desde ahi
 * (`contraluz:intro-salida`).
 *
 * El punto no aparece hasta que el mapa esta armado (`contraluz:mapa-listo`, con
 * un tope de ESPERA_MS): su trabajo pesado no debe trabar los rebotes.
 */

const ESPERA_MS = 1600;
const DURACION = 4.9; // segundos
const MOTAS = 40;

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

// Curvas: cubic-bezier como en CSS (para que coincidan con el video).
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
const estiraCurva = bezier(0.7, 0, 0.2, 1);
const frenteCurva = bezier(0.45, 0, 0.2, 1);
const lineal = (x) => x;

// Interpola `t` por los tramos de `xs` -> `ys` (con tope a los lados).
const tramo = (t, xs, ys, curva = lineal) => {
  if (t <= xs[0]) return ys[0];
  if (t >= xs[xs.length - 1]) return ys[ys.length - 1];
  let i = 0;
  while (t > xs[i + 1]) i++;
  const u = curva((t - xs[i]) / (xs[i + 1] - xs[i]));
  return ys[i] + (ys[i + 1] - ys[i]) * u;
};

// El rebote del punto: cae, tres saltos cada vez mas bajos, y queda quieto.
const REBOTE = 0.8; // todo lo demas va corrido este tiempo
const CAE = [0.2, 0.75];
const SALTOS = [
  [0.75, 1.13, 0.1],
  [1.13, 1.39, 0.035],
  [1.39, 1.55, 0.012],
];
const GOLPES = [
  [0.75, 1],
  [1.13, 0.6],
  [1.39, 0.35],
  [1.55, 0.15],
];
const rebote = (t, alto) => {
  let dy = 0;
  let estirado = 0;
  if (t < CAE[1]) {
    const u = tramo(t, CAE, [0, 1]);
    dy = -alto * 0.32 * (1 - u * u);
    estirado = 0.35 * u;
  } else {
    for (const [a, b, h] of SALTOS) {
      if (t >= a && t < b) {
        const u = (t - a) / (b - a);
        dy = -alto * h * 4 * u * (1 - u);
        estirado = 0.25 * (h / 0.1) * Math.abs(1 - 2 * u);
      }
    }
  }
  const aplasta = GOLPES.reduce(
    (s, [ti, f]) => s + f * Math.exp(-(((t - ti) / 0.035) ** 2)),
    0,
  );
  return {
    dy,
    ancha: 1 + 0.4 * aplasta - 0.12 * estirado,
    alta: 1 - 0.35 * aplasta + 0.3 * estirado,
  };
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
  // Motas de polvo: cada una con su azar fijo.
  const [motas] = useState(() =>
    Array.from({ length: MOTAS }, () => ({
      nace: 1.25 + Math.random() * 0.9,
      vida: 1.1 + Math.random() * 1.2,
      lado: Math.random() > 0.42 ? -1 : 1,
      lejos: 0.15 + Math.random() * 0.6,
      sube: Math.random() - 0.5,
      corre: Math.random() - 0.5,
      tam: 1 + Math.random() * 2,
      brillo: 0.4 + Math.random() * 0.6,
    })),
  );

  // Geometria: el slash y donde cruza la mitad del logo (ahi nace el punto).
  const [[x0], [x1], [x2], [x3]] = L.palo;
  const BX = (x0 + x1 + x2 + x3) / 4;
  const barraX = BX / L.w;
  const pct = (v, total) => `${(v / total) * 100}%`;
  const pc = (v) => `${(v / L.w) * 100}%`;
  const partes = {
    contr: `polygon(0 0, ${pc(x0)} 0, ${pc(x3)} 100%, 0 100%)`,
    palo: `polygon(${pc(x0)} 0, ${pc(x1)} 0, ${pc(x2)} 100%, ${pc(x3)} 100%)`,
    luz: `polygon(${pc(x1)} 0, 100% 0, 100% 100%, ${pc(x2)} 100%)`,
  };
  // Las letras: tramos en x; R y A se separan del slash con su parte.
  const letras = useMemo(() => {
    const izq = [0, ...L.letras, x0 + 2];
    const der = [x3 - 2, ...L.der, L.w];
    return [
      ...izq.slice(1).map((fin, i) => ({ a: izq[i], b: fin, lado: "izq" })),
      ...der.slice(1).map((fin, i) => ({ a: der[i], b: fin, lado: "der" })),
    ].map((l) => {
      const d = (x) =>
        l.lado === "izq"
          ? Math.max(0, (BX - x) / BX)
          : Math.max(0, (x - BX) / (L.w - BX));
      return {
        ...l,
        cerca: Math.min(d(l.a), d(l.b)),
        lejos: Math.max(d(l.a), d(l.b)),
      };
    });
  }, [L, BX, x0, x3]);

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
          // Aviso para la portada (mapa y textos) y la apertura del recorrido.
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
    let tope;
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
        const destello = q('[data-intro="destello"]')[0];
        const capas = q('[data-intro="letra"]');
        const filos = q('[data-intro="filo"]');
        const mascaras = q('[data-intro="filo-mascara"]');
        const polvo = q('[data-intro="mota"]');
        const { width: A, height: B } = caja.getBoundingClientRect();
        const altoPantalla = window.innerHeight;

        // Un cuadro de la intro en el segundo `tReal`.
        const pintar = (tReal) => {
          const t = tReal - REBOTE;
          const punt = tramo(tReal, [0.15, 0.35], [0, 1]);
          const { dy, ancha, alta } = rebote(tReal, altoPantalla);
          const apaga = tramo(t, [1.1, 1.8], [1, 0]);
          const estira = tramo(t, [0.8, 1.4], [0, 1], estiraCurva);
          const dest = tramo(t, [1.05, 1.4, 2.8], [0, 1, 0], sale);
          const frente = tramo(t, [1.3, 3.0], [0, 1], frenteCurva);
          const brillo = tramo(t, [0.8, 1.4, 2.6, 3.8], [0, 1, 0.75, 0]);
          const luzAtras = tramo(t, [1.0, 1.8, 3.0, 4.0], [0, 1, 0.7, 0]);
          const asienta = tramo(t, [3.0, 3.8], [0, 1], cruza);
          const empuje = tramo(tReal, [2.0, DURACION], [1.035, 1], sale);

          caja.style.transform = `scale(${empuje})`;
          punto.style.transform = `translate(-50%, calc(-50% + ${dy}px)) scale(${punt * ancha}, ${punt * alta})`;
          punto.style.opacity = punt * apaga;
          halo.style.opacity = luzAtras * 0.5;
          destello.style.opacity = dest * 0.9;
          destello.style.transform = `translate(-50%, -50%) scaleX(${0.4 + 0.6 * dest})`;

          paloRecorte.style.clipPath = `inset(${(1 - estira) * 50}% 0 ${(1 - estira) * 50}% 0)`;
          palo.style.filter =
            brillo > 0.01
              ? `brightness(${1 + 0.1 * brillo}) drop-shadow(0 0 ${A * 0.01 * brillo}px rgba(255,255,255,${brillo})) drop-shadow(0 0 ${A * 0.035 * brillo}px rgba(255,255,255,${0.55 * brillo}))`
              : "none";

          letras.forEach((l, i) => {
            const p = sale(
              Math.min(
                1,
                Math.max(
                  0,
                  (frente - l.cerca * 0.95) / (l.lejos + 0.22 - l.cerca * 0.95),
                ),
              ),
            );
            const el = capas[i];
            el.style.opacity = Math.min(1, p / 0.35);
            el.style.transform = `translateX(${(l.lado === "izq" ? 1 : -1) * (1 - p) * A * 0.012}px)`;
            const borroso = (1 - p) * A * 0.008;
            const glow = 0.75 * (1 - Math.max(p * 0.5, asienta));
            el.style.filter =
              borroso > 0.05 || glow > 0.01
                ? `blur(${borroso}px) drop-shadow(0 0 ${A * 0.006}px rgba(255,255,255,${glow}))`
                : "none";
          });

          const filo = tramo(frente, [0, 0.05, 0.9, 1], [0, 1, 1, 0]);
          [
            barraX - frente * (barraX + 0.02),
            barraX + frente * (1 - barraX + 0.02),
          ].forEach((f, i) => {
            const g = `linear-gradient(90deg, transparent ${(f - 0.032) * 100}%, #000 ${(f - 0.012) * 100}%, #000 ${(f + 0.012) * 100}%, transparent ${(f + 0.032) * 100}%)`;
            filos[i].style.opacity = filo;
            mascaras[i].style.webkitMaskImage = g;
            mascaras[i].style.maskImage = g;
          });

          motas.forEach((m, i) => {
            const p = Math.min(1, Math.max(0, (t - m.nace) / m.vida));
            const el = polvo[i];
            if (p <= 0 || p >= 1) {
              el.style.opacity = 0;
              return;
            }
            const av = 1 - (1 - p) ** 3;
            const x = m.lado * m.lejos * A * av + m.corre * B * 0.3;
            const y = m.sube * B * 1.1 * av - 12 * p;
            el.style.opacity =
              (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * 0.65 * m.brillo;
            el.style.transform = `translate(${x}px, ${y}px)`;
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

    // Arranca con el logo decodificado y, en la portada, con el mapa armado.
    const img = new Image();
    img.src = L.src;
    const enPortada = window.location.pathname === "/";
    const mapa = new Promise((res) => {
      if (!enPortada || reduced || window.__mapaListo) return res();
      window.addEventListener("contraluz:mapa-listo", res, { once: true });
      tope = setTimeout(res, ESPERA_MS);
    });
    Promise.all([img.decode().catch(() => {}), mapa]).then(animar);

    return () => {
      vivo = false;
      clearTimeout(tope);
      ctx?.revert();
    };
  }, [reduced, salir, L, letras, motas, barraX]);

  const imagen = (recorte, extra = {}) => (
    <img
      src={L.src}
      alt=""
      draggable="false"
      style={{ clipPath: recorte, ...extra }}
      className="absolute inset-0 block h-full w-full select-none"
    />
  );

  return (
    <div
      ref={root}
      role="status"
      aria-label={lang === "en" ? "Loading portfolio" : "Cargando portafolio"}
      className="fixed inset-0 z-preloader grid place-items-center overflow-hidden bg-void"
    >
      <div
        ref={logo}
        aria-hidden="true"
        className={`invisible relative ${vertical ? "w-[86vw]" : "w-[min(46vw,82vh)]"}`}
        style={{
          aspectRatio: `${L.w} / ${L.h}`,
          transformOrigin: `${barraX * 100}% 50%`,
        }}
      >
        {/* Luz de fondo que deja el punto al abrirse */}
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
              "radial-gradient(closest-side, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 45%, transparent 100%)",
          }}
        />

        {/* Destello horizontal fino, como el de un lente anamorfico */}
        <span
          data-intro="destello"
          className="pointer-events-none absolute opacity-0"
          style={{
            left: pct(BX, L.w),
            top: "50%",
            width: "260%",
            height: "6px",
            background:
              "radial-gradient(closest-side, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.25) 50%, transparent 100%)",
            filter: "blur(1px)",
          }}
        />

        {/* Polvo de luz */}
        {motas.map((m, i) => (
          <span
            key={i}
            data-intro="mota"
            className="pointer-events-none absolute rounded-full bg-white opacity-0"
            style={{
              left: pct(BX, L.w),
              top: "50%",
              width: m.tam,
              height: m.tam,
              boxShadow: `0 0 ${m.tam * 3}px rgba(255,255,255,0.8)`,
            }}
          />
        ))}

        <div data-intro="piezas" className="absolute inset-0">
          {/* Las letras: cada una en su tramo, recortada a su lado del slash */}
          {letras.map((l) => (
            <div
              key={`${l.lado}${l.a}`}
              data-intro="letra"
              className="absolute inset-0 opacity-0"
            >
              <div
                className="absolute inset-0"
                style={{
                  clipPath: `inset(-30% ${pct(L.w - l.b, L.w)} -30% ${pct(l.a, L.w)})`,
                }}
              >
                {imagen(l.lado === "izq" ? partes.contr : partes.luz)}
              </div>
            </div>
          ))}

          {/* Los filos del frente de luz, que recorren las letras */}
          {[0, 1].map((i) => (
            <div
              key={i}
              data-intro="filo"
              className="absolute inset-0 opacity-0"
              style={{
                filter:
                  "brightness(1.2) drop-shadow(0 0 6px rgba(255,255,255,0.95)) drop-shadow(0 0 18px rgba(255,255,255,0.5))",
              }}
            >
              <div data-intro="filo-mascara" className="absolute inset-0">
                {imagen("none")}
              </div>
            </div>
          ))}

          {/* El slash: el punto estirado en un rayo, desde el centro */}
          {/* El brillo va por fuera del recorte: si no, el recorte lo corta en
              bordes rectos y se ve un recuadro alrededor de la linea. */}
          <div data-intro="palo" className="absolute inset-0">
            <div
              data-intro="palo-recorte"
              className="absolute inset-0"
              style={{ clipPath: "inset(50% 0 50% 0)" }}
            >
              {imagen(partes.palo)}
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

        {/* El punto de luz */}
        <span
          data-intro="punto"
          className="pointer-events-none absolute aspect-square w-[16%] rounded-full opacity-0 will-change-transform"
          style={{
            left: pct(BX, L.w),
            top: "50%",
            background:
              "radial-gradient(circle, #fff 0%, #fff 3.5%, rgba(255,255,255,0.55) 7%, rgba(255,255,255,0.14) 22%, transparent 60%)",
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
        {lang === "en" ? "Skip" : "Saltar"}
      </button>
    </div>
  );
}
