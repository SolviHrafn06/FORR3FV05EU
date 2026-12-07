import { FIELD, PADDLE } from './breakout.js';

// Drag anywhere on the pad to move; a short tap serves the ball.
// Drag is relative (not "paddle under the finger") because in AR the screen and the wall don't line up.
const SENS = 1.1;        // metres of paddle travel per screen width dragged
const KEY_SPEED = 0.7;   // m/s with arrow keys
const TAP_SLOP = 9;      // CSS pixels

export function createControls(pad) {
  let target = 0;
  let launch = false;
  let gesture = null;
  const keys = new Set();

  pad.addEventListener('pointerdown', (e) => {
    if (gesture || e.button !== 0) return;
    pad.setPointerCapture(e.pointerId);
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, drag: false, at: e.timeStamp };
  });
  const move = (e) => {
    if (!gesture || gesture.id !== e.pointerId) return;
    gesture.drag ||= Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > TAP_SLOP;
    if (!gesture.drag) return;
    target += ((e.clientX - gesture.lastX) / innerWidth) * SENS;
    gesture.lastX = e.clientX;
  };
  const end = (e) => { if (gesture?.id === e.pointerId) gesture = null; };
  pad.addEventListener('pointermove', move);
  pad.addEventListener('pointerup', (e) => {
    if (gesture?.id !== e.pointerId) return;
    move(e);
    if (!gesture.drag && e.timeStamp - gesture.at <= 350) launch = true;
    end(e);
  });
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('lostpointercapture', end);
  pad.addEventListener('beforexrselect', (e) => e.preventDefault());

  addEventListener('keydown', (e) => {
    if (e.target?.closest?.('button, a, input')) return;
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) launch = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); gesture = null; launch = false; });

  return {
    read(dt) {
      const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      target += (k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA')) * KEY_SPEED * dt;
      const limit = FIELD.halfW - PADDLE.w / 2;
      target = Math.min(Math.max(target, -limit), limit);
      const out = { target, launch };
      launch = false;
      return out;
    },
    reset() { target = 0; launch = false; gesture = null; keys.clear(); },
  };
}
