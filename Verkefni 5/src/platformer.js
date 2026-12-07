// Positions are in the same wall-local metres as Breakout. Player y is the feet.
export const LEDGES = [
  { x: -0.24, y: -0.39, w: 0.35 },
  { x: 0.04, y: -0.275, w: 0.22 },
  { x: 0.265, y: -0.155, w: 0.22 },
  { x: -0.035, y: -0.04, w: 0.21 },
  { x: -0.26, y: 0.08, w: 0.24 },
  { x: 0.02, y: 0.20, w: 0.22 },
  { x: 0.25, y: 0.32, w: 0.20 },
  { x: -0.04, y: 0.44, w: 0.24 },
];
export const CHECKPOINT = 4;
export const GOAL = LEDGES.length - 1;
export const STEP_DEPTH = 0.15;
export const STEP_HEIGHT = 0.027;
export const PLAYER_HALF = 0.022;
const FALL_MARGIN = 0.24;
const MAX_X = 0.455;
const GRAVITY = 6;
const JUMP = 1.64;
const SPEED = 0.78;
const COYOTE = 0.08;
const BUFFER = 0.11;
const SUBSTEP = 1 / 120;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const overlaps = (x, p) => Math.abs(x - p.x) < p.w / 2 + PLAYER_HALF * 0.8;

function respawn(g) {
  const ledge = LEDGES[g.checkpoint];
  Object.assign(g, { x: ledge.x, y: ledge.y, vx: 0, vy: 0, ground: g.checkpoint, coyote: COYOTE, buffer: 0 });
}

export function createClimb() {
  const g = { checkpoint: 0, highest: 0, falls: 0, facing: 1, won: false };
  respawn(g);
  return g;
}

export function stepClimb(g, dt, direction = 0, jump = false) {
  if (g.won) return;
  if (jump) g.buffer = BUFFER;
  const move = clamp(direction, -1, 1);
  for (let left = Math.min(dt, 0.08); left > 1e-6 && !g.won; left -= SUBSTEP) {
    const h = Math.min(left, SUBSTEP);
    const target = move * SPEED;
    const acceleration = move ? 7.5 : 12;
    g.vx += clamp(target - g.vx, -acceleration * h, acceleration * h);
    if (move) g.facing = Math.sign(move);
    const nextX = g.x + g.vx * h;
    g.x = clamp(nextX, -MAX_X, MAX_X);
    if (g.x !== nextX) g.vx = 0;

    if (g.ground !== null && !overlaps(g.x, LEDGES[g.ground])) g.ground = null;
    g.coyote = g.ground !== null ? COYOTE : Math.max(0, g.coyote - h);
    if (g.buffer > 0 && g.coyote > 0) {
      g.vy = JUMP;
      g.ground = null;
      g.coyote = g.buffer = 0;
    }
    g.buffer = Math.max(0, g.buffer - h);

    if (g.ground === null) {
      const lastY = g.y;
      g.vy -= GRAVITY * h;
      g.y += g.vy * h;
      if (g.vy < 0) {
        // One-way ledges: jump up through them and land from above.
        for (let i = LEDGES.length - 1; i >= 0; i--) {
          const ledge = LEDGES[i];
          if (lastY < ledge.y || g.y > ledge.y || !overlaps(g.x, ledge)) continue;
          g.y = ledge.y;
          g.vy = 0;
          g.ground = i;
          g.highest = Math.max(g.highest, i);
          if (i >= CHECKPOINT) g.checkpoint = CHECKPOINT;
          break;
        }
      }
    }
    if (g.ground === GOAL && Math.abs(g.x - LEDGES[GOAL].x) < 0.07) g.won = true;
    if (g.y < LEDGES[0].y - FALL_MARGIN) {
      g.falls++;
      respawn(g);
      return;
    }
  }
}
