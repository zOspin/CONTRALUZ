import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useMedia';

/**
 * Particulas de luz, en canvas.
 *
 *   forma="anillo"  Un eclipse: un aro fino que se deshace en polvo de luz y
 *                   vuelve a cerrarse, con un halo que se escapa hacia afuera.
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

export default function Particulas({ forma = 'anillo', className = '', cantidad }) {
  const lienzo = useRef(null);
  const reducido = useReducedMotion();

  useEffect(() => {
    const canvas = lienzo.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const movil = window.matchMedia('(max-width: 767px)').matches;
    const n = cantidad ?? (movil ? 2200 : 4200);
    const ps = crearAnillo(n);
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
      pintarAnillo(ctx, w, h, ps, t);
    };

    const cuadro = (ahora) => {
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

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [forma, cantidad, reducido]);

  return <canvas ref={lienzo} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
