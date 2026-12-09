/**
 * Cursor spotlight for buttons. One pointermove listener on the document
 * writes the pointer position inside the hovered `.btn` as --mx / --my,
 * which the button's background spotlight uses (see "Living buttons" in
 * src/styles/ui.css). Covers every button on the site, including ones
 * rendered with plain markup, without wiring each component.
 */
export function initButtonLight(): void {
  if (typeof window === 'undefined' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const onMove = (e: PointerEvent) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest<HTMLElement>('.btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    // The button scales on hover; convert to its own unscaled coordinates.
    const sx = btn.offsetWidth / (r.width || 1);
    const sy = btn.offsetHeight / (r.height || 1);
    btn.style.setProperty('--mx', `${((e.clientX - r.left) * sx).toFixed(1)}px`);
    btn.style.setProperty('--my', `${((e.clientY - r.top) * sy).toFixed(1)}px`);
  };

  document.addEventListener('pointermove', onMove, { passive: true });
}
