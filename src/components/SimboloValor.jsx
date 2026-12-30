import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

/**
 * Los siete simbolos de los valores, esculpidos en Blender (scripts/valores).
 * Cada uno es una tira con 25 cuadros del objeto girando de lado a lado: aqui se
 * mece despacio y, con raton, voltea a mirar el puntero.
 */
export const SIMBOLOS = ['corazon', 'ojo', 'estrella', 'bombillo', 'hoja', 'manos', 'huella'];

const CUADROS = 25;
const LADO = 256;
const MITAD = (CUADROS - 1) / 2;

export default function SimboloValor({ nombre, orden = 0, quieto = false, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const lienzo = ref.current;
    const ctx = lienzo.getContext('2d');
    const tira = new Image();
    let lista = false;
    let visible = false;
    let puntero = null;
    let giro = quieto ? 0 : -1;
    let previo = null;

    const pintar = () => {
      const c = Math.min(CUADROS - 1, Math.max(0, MITAD + giro * MITAD));
      if (previo !== null && Math.abs(c - previo) < 0.01) return;
      previo = c;
      const a = Math.floor(c);
      const mezcla = c - a;
      ctx.clearRect(0, 0, LADO, LADO);
      ctx.globalAlpha = 1;
      ctx.drawImage(tira, a * LADO, 0, LADO, LADO, 0, 0, LADO, LADO);
      // Entre dos cuadros se funden: el giro se ve continuo.
      if (mezcla > 0.02) {
        ctx.globalAlpha = mezcla;
        ctx.drawImage(tira, (a + 1) * LADO, 0, LADO, LADO, 0, 0, LADO, LADO);
      }
    };

    const paso = (t, dt) => {
      if (!lista || !visible) return;
      let meta = 0.7 * Math.sin(t * 0.9 - orden * 0.55);
      if (puntero !== null) {
        const r = lienzo.getBoundingClientRect();
        meta = Math.max(-1, Math.min(1, (puntero - r.left - r.width / 2) / (innerWidth * 0.3)));
      }
      giro += (meta - giro) * (1 - Math.exp(-dt / 260));
      pintar();
    };

    tira.onload = () => {
      lista = true;
      pintar();
    };

    // La tira se pide poco antes de llegar; el giro solo corre a la vista.
    const cerca = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        tira.src = `/valores/${nombre}.webp`;
        cerca.disconnect();
      },
      { rootMargin: '900px 0px' }
    );
    const vista = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    cerca.observe(lienzo);
    vista.observe(lienzo);

    const zona = lienzo.closest('[data-valores]');
    const mover = (e) => {
      if (e.pointerType === 'mouse') puntero = e.clientX;
    };
    const salir = () => {
      puntero = null;
    };
    if (!quieto) {
      gsap.ticker.add(paso);
      zona?.addEventListener('pointermove', mover);
      zona?.addEventListener('pointerleave', salir);
    }
    return () => {
      gsap.ticker.remove(paso);
      zona?.removeEventListener('pointermove', mover);
      zona?.removeEventListener('pointerleave', salir);
      cerca.disconnect();
      vista.disconnect();
      tira.onload = null;
    };
  }, [nombre, orden, quieto]);

  return <canvas ref={ref} width={LADO} height={LADO} aria-hidden="true" className={className} />;
}
