/** Para los paneles `panel-luz`: el borde se enciende cerca del cursor. */
export const luzCursor = {
  onPointerMove: (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const c = el.getBoundingClientRect();
    el.style.setProperty('--luz-x', `${Math.round(e.clientX - c.left)}px`);
    el.style.setProperty('--luz-y', `${Math.round(e.clientY - c.top)}px`);
  },
  onPointerLeave: (e) => {
    e.currentTarget.style.removeProperty('--luz-x');
    e.currentTarget.style.removeProperty('--luz-y');
  },
};
