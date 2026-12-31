import { createJoystick } from './joystick.js';

export function createInput(canvas, hud) {
  const keys = new Set(), joy = createJoystick(hud.querySelector('#joy'));
  const s = { yaw: 0, pitch: 0, crouch: false, light: false, run: false, paused: true, onPause() {} };
  const look = (dx, dy, k) => {
    s.yaw -= dx * k;
    s.pitch = Math.max(-1.45, Math.min(1.45, s.pitch - dy * k));
  };
  const toggle = act => {
    if (act === 'hide') hud.classList.toggle('min');
    else if (act === 'pause') s.onPause();
    else if (act !== 'full') hud.querySelector(`[data-act=${act}]`).classList.toggle('on', s[act] = !s[act]);
  };
  s.lock = () => canvas.requestPointerLock()?.catch?.(() => {});
  s.release = () => { keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); };
  s.fullscreen = () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    document.documentElement.requestFullscreen?.()
      .then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  };
  s.move = () => {
    const k = c => keys.has(c) ? 1 : 0;
    let x = joy.x + k('KeyD') - k('KeyA'), y = joy.y + k('KeyS') - k('KeyW');
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, run: s.run || keys.has('ShiftLeft') || keys.has('ShiftRight') };
  };

  addEventListener('keydown', e => {
    if (s.paused) return;
    keys.add(e.code);
    if (e.repeat) return;
    const act = { KeyC: 'crouch', KeyF: 'light', KeyH: 'hide', Escape: 'pause' }[e.code];
    if (act) toggle(act);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  addEventListener('mousemove', e => { if (document.pointerLockElement) look(e.movementX, e.movementY, 0.0022); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) s.onPause(); });

  let swipe = null, px = 0, py = 0;
  addEventListener('pointerdown', e => {
    if (s.paused || e.target.closest('button,input,#joy,#err')) return;
    if (e.pointerType === 'mouse') return s.lock();
    if (swipe === null) { swipe = e.pointerId; px = e.clientX; py = e.clientY; }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== swipe) return;
    look(e.clientX - px, e.clientY - py, 0.005);
    px = e.clientX; py = e.clientY;
  });
  const end = e => { if (e.pointerId === swipe) swipe = null; };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  hud.addEventListener('pointerdown', e => {
    const b = e.target.closest('button');
    if (b) { e.preventDefault(); toggle(b.dataset.act); }
  });
  // полный экран разрешён браузером только по click
  hud.querySelector('[data-act=full]').addEventListener('click', s.fullscreen);
  return s;
}
