import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, FIELD, BALL_R, PADDLE, COLS, ROWS } from '../src/breakout.js';

const run = (g, seconds, target = 0) => {
  for (let i = 0; i < seconds * 60; i++) step(g, 1 / 60, target, false);
};

test('ball waits on the paddle until launched, and follows it', () => {
  const g = createGame();
  run(g, 0.5, 0.2);
  assert.equal(g.state, 'serve');
  assert.ok(Math.abs(g.ball.x - g.paddleX) < 1e-9);
  assert.ok(g.paddleX > 0.15);
});

test('launched ball breaks a brick and scores', () => {
  const g = createGame();
  step(g, 1 / 60, 0, true);
  run(g, 2);
  assert.ok(g.bricks.some((b) => !b.alive || b.hp < (b.row === 0 ? 2 : 1)));
  assert.ok(g.score > 0);
  assert.equal(g.bricks.length, COLS * ROWS);
});

test('ball stays inside the side and top walls', () => {
  const g = createGame();
  g.bricks.forEach((b) => (b.alive = false, b.hp = 0));
  g.bricks[0].alive = true; g.bricks[0].hp = 99; // keep the game from ending as won
  g.bricks[0].x = 5;
  g.state = 'play';
  g.ball = { x: 0, y: 0, vx: 0.5, vy: 0.4 };
  for (let i = 0; i < 300; i++) {
    step(g, 1 / 60, g.ball.x, false);
    assert.ok(Math.abs(g.ball.x) <= FIELD.halfW - BALL_R + 1e-6);
    assert.ok(g.ball.y <= FIELD.halfH - BALL_R + 1e-6);
  }
});

test('paddle edge sends the ball sideways', () => {
  const g = createGame();
  g.state = 'play';
  g.ball = { x: PADDLE.w / 2 - 0.005, y: PADDLE.y + 0.03, vx: 0, vy: -0.45 };
  run(g, 0.2);
  assert.ok(g.ball.vx > 0.2 && g.ball.vy > 0);
});

test('missing the ball costs a life, three misses lose', () => {
  const g = createGame();
  for (let life = 3; life > 0; life--) {
    g.state = 'play';
    g.ball = { x: 0.3, y: -0.2, vx: 0, vy: -0.6 };
    run(g, 1, -0.3);
  }
  assert.equal(g.lives, 0);
  assert.equal(g.state, 'lost');
});

test('clearing the last brick wins', () => {
  const g = createGame();
  g.bricks.forEach((b, i) => { if (i) { b.alive = false; b.hp = 0; } });
  const last = g.bricks[0];
  last.hp = 1;
  g.state = 'play';
  g.ball = { x: last.x, y: last.y - 0.05, vx: 0, vy: 0.45 };
  run(g, 0.5, last.x);
  assert.equal(g.state, 'won');
});
