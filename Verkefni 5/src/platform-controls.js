export function createClimbControls(left, right, jump, enabled) {
  const held = new Map();
  const keys = new Set();
  let leap = false;
  const bind = (button, value) => {
    button.addEventListener('beforexrselect', (e) => e.preventDefault());
    button.addEventListener('pointerdown', (e) => {
      if (!enabled() || e.button !== 0) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      if (value === 0) leap = true;
      else held.set(e.pointerId, value);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(event, (e) => held.delete(e.pointerId));
    }
    // Keyboard and assistive-tech clicks don't have a preceding pointerdown.
    if (value === 0) button.addEventListener('click', (e) => {
      if (enabled() && e.detail === 0) leap = true;
    });
  };
  bind(left, -1);
  bind(right, 1);
  bind(jump, 0);
  const movement = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  const jumps = new Set(['Space', 'ArrowUp', 'KeyW']);
  addEventListener('keydown', (e) => {
    if (!enabled()) return;
    if (e.code === 'Space' && e.target?.closest?.('button')) return;
    if (movement[e.code]) keys.add(e.code);
    else if (jumps.has(e.code) && !e.repeat) leap = true;
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const reset = () => { held.clear(); keys.clear(); leap = false; };
  addEventListener('blur', reset);
  return {
    read() {
      const dirs = [...held.values(), ...Array.from(keys, (k) => movement[k])];
      const out = { dir: Number(dirs.includes(1)) - Number(dirs.includes(-1)), jump: leap };
      leap = false;
      return out;
    },
    reset,
  };
}
