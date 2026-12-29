/**
 * El celular en lugar del mouse: lo que en PC sigue al cursor, aqui sigue al
 * dedo o a la inclinacion del telefono.
 */

/**
 * Llama `fn(punto, fase)` con el dedo sobre la pantalla. Usa eventos `touch` y no
 * `pointer`: estos se cancelan en cuanto empieza el scroll y la luz se perderia.
 */
export function seguirDedo(fn) {
  const punto = (fase) => (e) => {
    const d = e.touches[0] || e.changedTouches[0];
    if (d) fn({ x: d.clientX, y: d.clientY }, fase);
  };
  const eventos = [
    ['touchstart', punto('toca')],
    ['touchmove', punto('mueve')],
    ['touchend', punto('suelta')],
    ['touchcancel', punto('suelta')],
  ];
  eventos.forEach(([n, f]) => window.addEventListener(n, f, { passive: true }));
  return () => eventos.forEach(([n, f]) => window.removeEventListener(n, f));
}

const lim = (v) => Math.max(-1, Math.min(1, v));

/**
 * Llama `fn({ x, y })` (-1..1) segun cuanto se inclina el telefono respecto a como
 * lo tiene la persona. En iPhone Apple exige un permiso con aviso: ahi no se pide
 * y queda solo el dedo.
 */
export function seguirInclinacion(fn) {
  const D = window.DeviceOrientationEvent;
  if (!D || typeof D.requestPermission === 'function' || !window.matchMedia('(hover: none)').matches) return () => {};
  let base = null;
  const alGirar = (e) => {
    if (e.gamma == null || e.beta == null || Math.abs(e.beta) > 80) return;
    base ??= { x: e.gamma, y: e.beta };
    // El reposo se corrige despacio: sirve sentado, de pie o acostado.
    base.x += (e.gamma - base.x) * 0.008;
    base.y += (e.beta - base.y) * 0.008;
    fn({ x: lim((e.gamma - base.x) / 16), y: lim((e.beta - base.y) / 16) });
  };
  window.addEventListener('deviceorientation', alGirar, { passive: true });
  return () => window.removeEventListener('deviceorientation', alGirar);
}
