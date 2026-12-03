import { FIELD } from './breakout.js';

// Drag anywhere on the pad to slide the paddle; a touch also serves the ball.
// Drag is relative (not "paddle under the finger") because in AR the screen and the wall don't line up.
const SENS = 1.1;        // metres of paddle travel per screen width dragged
const KEY_SPEED = 0.7;   // m/s with arrow keys

export function createControls(pad) {
  let target = 0;
  let launch = false;
  let lastX = null;
  const keys = new Set();

  pad.addEventListener('pointerdown', (e) => {
    pad.setPointerCapture(e.pointerId);
    lastX = e.clientX;
    launch = true;
  });
  pad.addEventListener('pointermove', (e) => {
    if (lastX === null) return;
    target += ((e.clientX - lastX) / innerWidth) * SENS;
    lastX = e.clientX;
  });
  const end = () => (lastX = null);
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('beforexrselect', (e) => e.preventDefault());

  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) launch = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));

  return {
    read(dt) {
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      target += (k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA')) * KEY_SPEED * dt;
      target = Math.min(Math.max(target, -FIELD.halfW), FIELD.halfW);
      const out = { target, launch };
      launch = false;
      return out;
    },
    reset() { target = 0; },
  };
}
