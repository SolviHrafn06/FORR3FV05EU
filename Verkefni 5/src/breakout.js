// Breakout rules in the wall's local frame, metres: x = along the wall, y = up.
// The ball moves in a plane a few cm in front of the wall. No three.js here, so it can be tested in Node.

export const FIELD = { halfW: 0.4, halfH: 0.3 };
export const BALL_R = 0.012;
export const PADDLE = { w: 0.14, h: 0.02, y: -0.25 };
export const COLS = 8;
export const ROWS = 5;
export const BRICK = { w: 0.085, h: 0.03, gap: 0.01, top: 0.23 };

const START_SPEED = 0.45; // m/s
const MAX_SPEED = 0.75;
const SPEEDUP = 1.012;    // per brick hit
const MAX_ANGLE = (60 * Math.PI) / 180;
const SUBSTEP = 1 / 240;
const PADDLE_FOLLOW = 25; // how quickly the paddle catches the finger, 1/s

export function createGame() {
  const bricks = [];
  const startX = -((COLS - 1) * (BRICK.w + BRICK.gap)) / 2;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: startX + c * (BRICK.w + BRICK.gap),
        y: BRICK.top - r * (BRICK.h + BRICK.gap),
        row: r,
        hp: r === 0 ? 2 : 1, // top row takes two hits
        alive: true,
      });
    }
  }
  const g = { bricks, paddleX: 0, ball: { x: 0, y: 0, vx: 0, vy: 0 }, speed: START_SPEED, state: 'serve', lives: 3, score: 0, events: [] };
  resetBall(g);
  return g;
}

function resetBall(g) {
  g.state = 'serve';
  g.speed = START_SPEED;
  g.ball = { x: g.paddleX, y: PADDLE.y + PADDLE.h / 2 + BALL_R, vx: 0, vy: 0 };
}

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

// paddleTarget: x the player wants the paddle at; launch: serve the ball
export function step(g, dt, paddleTarget, launch) {
  if (g.state === 'won' || g.state === 'lost') return;
  const limit = FIELD.halfW - PADDLE.w / 2;
  const target = clamp(paddleTarget, -limit, limit);
  g.paddleX += (target - g.paddleX) * Math.min(1, dt * PADDLE_FOLLOW);

  if (g.state === 'serve') {
    g.ball.x = g.paddleX;
    if (!launch) return;
    const a = (Math.random() - 0.5) * 0.6;
    g.ball.vx = g.speed * Math.sin(a);
    g.ball.vy = g.speed * Math.cos(a);
    g.state = 'play';
  }

  for (let t = Math.min(dt, 0.1); t > 1e-6 && g.state === 'play'; t -= SUBSTEP) {
    tick(g, Math.min(t, SUBSTEP));
  }
}

function tick(g, h) {
  const b = g.ball;
  b.x += b.vx * h;
  b.y += b.vy * h;

  if (b.x - BALL_R < -FIELD.halfW && b.vx < 0) { b.x = -FIELD.halfW + BALL_R; b.vx = -b.vx; g.events.push({ type: 'wall' }); }
  if (b.x + BALL_R > FIELD.halfW && b.vx > 0) { b.x = FIELD.halfW - BALL_R; b.vx = -b.vx; g.events.push({ type: 'wall' }); }
  if (b.y + BALL_R > FIELD.halfH && b.vy > 0) { b.y = FIELD.halfH - BALL_R; b.vy = -b.vy; g.events.push({ type: 'wall' }); }

  if (b.y < -FIELD.halfH - 0.05) {
    g.lives--;
    g.events.push({ type: 'lose' });
    if (g.lives > 0) resetBall(g); else g.state = 'lost';
    return;
  }

  // Paddle: where it hits decides the bounce angle, so the player can aim.
  const top = PADDLE.y + PADDLE.h / 2;
  if (b.vy < 0 && b.y - BALL_R < top && b.y > PADDLE.y - PADDLE.h / 2 && Math.abs(b.x - g.paddleX) < PADDLE.w / 2 + BALL_R) {
    const off = clamp((b.x - g.paddleX) / (PADDLE.w / 2), -1, 1);
    b.vx = g.speed * Math.sin(off * MAX_ANGLE);
    b.vy = g.speed * Math.cos(off * MAX_ANGLE);
    b.y = top + BALL_R;
    g.events.push({ type: 'paddle', off });
  }

  for (const k of g.bricks) {
    if (!k.alive) continue;
    const ox = BRICK.w / 2 + BALL_R - Math.abs(b.x - k.x);
    const oy = BRICK.h / 2 + BALL_R - Math.abs(b.y - k.y);
    if (ox <= 0 || oy <= 0) continue;
    // Bounce off the side with the smaller overlap, and only if the ball is moving into it.
    if (ox < oy) { if (Math.sign(b.x - k.x) !== Math.sign(b.vx)) b.vx = -b.vx; }
    else if (Math.sign(b.y - k.y) !== Math.sign(b.vy)) b.vy = -b.vy;
    k.hp--;
    if (k.hp <= 0) { k.alive = false; g.score += 10 * (ROWS - k.row); }
    g.speed = Math.min(g.speed * SPEEDUP, MAX_SPEED);
    const s = g.speed / Math.hypot(b.vx, b.vy);
    b.vx *= s; b.vy *= s;
    g.events.push({ type: 'brick', brick: k });
    if (!g.bricks.some((x) => x.alive)) g.state = 'won';
    break; // one brick per substep
  }
}
