import { useEffect, useRef } from 'react';
import { seguirDedo } from '../utils/dedo';
import { useReducedMotion } from '../hooks/useMedia';

/**
 * Particulas de luz, en canvas.
 *
 *   forma="anillo"  Un eclipse: un aro fino que se deshace en polvo de luz y
 *                   vuelve a cerrarse, con un halo que se escapa hacia afuera.
 *
 *   forma="esfera"  Una esfera de puntos que gira sobre su eje, mas densa en
 *                   los polos. El centro queda casi limpio (ahi va la foto,
 *                   FotoEsfera.jsx) y se enciende del lado del cursor.
 *
 * Color bone sobre el negro de la web. Solo se anima mientras esta en
 * pantalla; con prefers-reduced-motion queda un cuadro quieto (el aro cerrado
 * con su halo). Ocupa todo su contenedor.
 */

const COLOR = '236, 236, 236'; // bone
const TAU = Math.PI * 2;

// Ruido determinista por particula (para que el cuadro quieto sea estable).
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r) => {
  const u = Math.max(r(), 1e-6);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r());
};
const suave = (x) => x * x * (3 - 2 * x);

function crearAnillo(n) {
  const r = azar(7);
  return Array.from({ length: n }, () => ({
    a: r() * TAU,
    banda: gauss(r) * 0.11, // ancho del polvo cuando se abre
    halo: r() < 0.22 ? Math.abs(gauss(r)) * 0.2 : 0, // los que escapan hacia afuera
    fase: r(),
    giro: (r() - 0.5) * 0.35,
    brillo: 0.35 + r() * 0.65,
  }));
}

// Lazo de 9 s: cerrado → se abre en polvo → vuelve a cerrarse.
function apertura(t) {
  const c = (t / 9) % 1;
  if (c < 0.18) return 0;
  if (c < 0.5) return suave((c - 0.18) / 0.32);
  if (c < 0.62) return 1;
  if (c < 0.92) return 1 - suave((c - 0.62) / 0.3);
  return 0;
}

function pintarAnillo(ctx, w, h, ps, t) {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.34;
  const s = apertura(t);
  const punto = Math.max(1, Math.min(w, h) / 520);

  // El disco negro del eclipse: tapa lo que queda detras.
  ctx.fillStyle = 'rgb(10, 10, 10)';
  ctx.beginPath();
  ctx.arc(cx, cy, R * (1 - 0.02 * s), 0, TAU);
  ctx.fill();

  // Aro fino: se apaga mientras el polvo se abre.
  if (s < 0.98) {
    ctx.strokeStyle = `rgba(${COLOR}, ${0.9 * (1 - s)})`;
    ctx.lineWidth = Math.max(1, punto * 1.1);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
  }

  for (const p of ps) {
    const a = p.a + t * 0.05 + p.giro * s;
    // Cerrado: casi sobre el aro, con el halo suelto afuera. Abierto: banda ancha.
    const latido = Math.sin(t * 1.3 + p.fase * TAU) * 0.004;
    const off = p.banda * s + p.halo * (0.35 + 0.65 * (1 - s)) + latido;
    const rr = R * (1 + off);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    const alfa = p.brillo * (p.halo ? 0.55 : 0.35 + 0.6 * s);
    ctx.fillStyle = `rgba(${COLOR}, ${alfa.toFixed(2)})`;
    ctx.fillRect(x, y, punto, punto);
  }
}

function crearEsfera(n) {
  const r = azar(11);
  return Array.from({ length: n }, () => {
    const y = (r() < 0.5 ? -1 : 1) * (1 - r() ** 1.35);
    return {
      y,
      a: r() * TAU,
      ancho: Math.sqrt(1 - y * y),
      radio: 1 + gauss(r) * 0.012 + (r() < 0.1 ? Math.abs(gauss(r)) * 0.075 : 0), // unos pocos se escapan
      fase: r() * TAU,
      brillo: 0.3 + r() * 0.7,
      tam: r() < 0.08 ? 1.7 : 1,
    };
  });
}

// El centro de la esfera, casi vacio; de ahi al borde aparecen los puntos.
const LIMPIO = 0.6;

function pintarEsfera(ctx, w, h, ps, t, luz) {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.403; // el lienzo mide 1.24 veces la esfera
  const punto = Math.max(1, R / 190);
  const inclina = 0.3 + Math.sin(t * 0.23) * 0.08 + luz.y * 0.22 * luz.f;
  const co = Math.cos(inclina);
  const si = Math.sin(inclina);
  const giro = t * 0.16 + luz.x * 0.3 * luz.f;

  ctx.fillStyle = `rgb(${COLOR})`;
  for (const p of ps) {
    const a = p.a + giro;
    const rr = p.radio + Math.sin(t * 0.9 + p.fase) * 0.008;
    const x = Math.cos(a) * p.ancho * rr;
    const z0 = Math.sin(a) * p.ancho * rr;
    const y = p.y * rr * co - z0 * si;
    const z = p.y * rr * si + z0 * co;
    const lejos = Math.hypot(x, y);
    const borde = suave(Math.min(1, Math.max(0, (lejos - LIMPIO) / (0.94 - LIMPIO))));
    // Los de atras, tapados por la foto; los de adelante apenas la rozan.
    const base = z > 0 ? 0.1 + 0.9 * borde : borde * 0.75;
    const lado = 1 + (0.75 * (x * luz.x + y * luz.y) - 0.1) * luz.f;
    const alfa = p.brillo * base * lado;
    if (alfa < 0.03) continue;
    ctx.globalAlpha = Math.min(1, alfa);
    const s = punto * p.tam * (1 + z * 0.18);
    ctx.fillRect(cx + x * R, cy + y * R, s, s);
  }
  ctx.globalAlpha = 1;
}

export default function Particulas({ forma = 'anillo', className = '', cantidad }) {
  const lienzo = useRef(null);
  const reducido = useReducedMotion();

  useEffect(() => {
    const canvas = lienzo.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const movil = window.matchMedia('(max-width: 767px)').matches;
    const n = cantidad ?? (movil ? 2200 : 4200);
    const esfera = forma === 'esfera';
    const ps = esfera ? crearEsfera(cantidad ?? (movil ? 3600 : 6500)) : crearAnillo(n);
    // Direccion del cursor (x, y) y cuanto pesa (f): 0 sin mouse.
    const luz = { x: 0, y: 0, f: 0 };
    let puntero = null;
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    let t0 = performance.now();
    let tPausa = 0;

    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const pintar = (t) => {
      ctx.clearRect(0, 0, w, h);
      if (esfera) pintarEsfera(ctx, w, h, ps, t, luz);
      else pintarAnillo(ctx, w, h, ps, t);
    };

    // La luz persigue al cursor con suavidad.
    const seguir = () => {
      let x = 0;
      let y = 0;
      if (puntero) {
        const c = canvas.getBoundingClientRect();
        x = puntero.x - c.left - c.width / 2;
        y = puntero.y - c.top - c.height / 2;
        const d = Math.max(Math.hypot(x, y), c.width * 0.3);
        x /= d;
        y /= d;
      }
      luz.x += (x - luz.x) * 0.05;
      luz.y += (y - luz.y) * 0.05;
      luz.f += ((puntero ? 1 : 0) - luz.f) * 0.05;
    };
    const mover = (e) => {
      if (e.pointerType === 'mouse') puntero = { x: e.clientX, y: e.clientY };
    };
    const salir = () => (puntero = null);

    const cuadro = (ahora) => {
      if (esfera) seguir();
      pintar((ahora - t0) / 1000);
      raf = visible ? requestAnimationFrame(cuadro) : 0;
    };

    medir();
    // Cuadro quieto: el anillo cerrado con su halo.
    pintar(0.5);
    if (reducido) {
      const ro = new ResizeObserver(() => {
        medir();
        pintar(0.5);
      });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    const ro = new ResizeObserver(medir);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      ([e]) => {
        const antes = visible;
        visible = e.isIntersecting;
        if (visible && !antes) {
          t0 += performance.now() - tPausa; // retoma donde quedo
          raf = requestAnimationFrame(cuadro);
        } else if (!visible && antes) {
          tPausa = performance.now();
          cancelAnimationFrame(raf);
        }
      },
      { rootMargin: '100px' },
    );
    tPausa = performance.now();
    io.observe(canvas);
    let sinDedo;
    let soltar = 0;
    if (esfera) {
      sinDedo = seguirDedo((d, fase) => {
        clearTimeout(soltar);
        puntero = d;
        if (fase === 'suelta') soltar = setTimeout(salir, 1200);
      });
      window.addEventListener('pointermove', mover, { passive: true });
      document.documentElement.addEventListener('mouseleave', salir);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', mover);
      clearTimeout(soltar);
      sinDedo?.();
      document.documentElement.removeEventListener('mouseleave', salir);
    };
  }, [forma, cantidad, reducido]);

  return <canvas ref={lienzo} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
