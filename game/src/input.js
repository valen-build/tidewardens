// Browser input: mouse and keyboard events turned into the app's logical 1280x800 coordinates.

export function attachInput(canvas, app) {
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * app.view.width, y: ((e.clientY - r.top) / r.height) * app.view.height };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    app.onMouseMove(p.x, p.y);
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e);
    app.onClick(p.x, p.y, e.button);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key.startsWith('Arrow') || e.key === 'Tab') e.preventDefault();
    app.onKey(e.key);
  });
}
