const alumbrar = (e) => {
  const el = e.currentTarget;
  const c = el.getBoundingClientRect();
  el.style.setProperty('--luz-x', `${Math.round(e.clientX - c.left)}px`);
  el.style.setProperty('--luz-y', `${Math.round(e.clientY - c.top)}px`);
};

/** Para los paneles `panel-luz`: el borde se enciende cerca del cursor o del dedo. */
export const luzCursor = {
  onPointerMove: alumbrar,
  onPointerDown: alumbrar,
  onPointerLeave: (e) => {
    if (e.pointerType !== 'mouse') return; // con el dedo la luz se queda donde toco
    e.currentTarget.style.removeProperty('--luz-x');
    e.currentTarget.style.removeProperty('--luz-y');
  },
};
