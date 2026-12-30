export function createJoystick(el) {
  const knob = el.firstElementChild, value = { x: 0, y: 0 };
  let id = null;
  const move = e => {
    if (e.pointerId !== id) return;
    const r = el.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    value.x = x; value.y = y;
    knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
  };
  const end = e => {
    if (e.pointerId !== id) return;
    id = null; value.x = value.y = 0; knob.style.transform = '';
  };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); move(e); });
  el.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  return value;
}
