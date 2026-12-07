import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, FIELD, BALL_R, PADDLE, COLS, ROWS, BRICK, FRONT, BACK, switchLayer } from '../src/breakout.js';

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
  assert.equal(g.state, 'play');
  const target = g.bricks.find((b) => b.layer === FRONT && b.row === ROWS - 1);
  g.ball = { x: target.x, y: target.y - 0.05, vx: 0, vy: 0.45 };
  step(g, 0.09, 0, false);
  assert.equal(target.alive, false);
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

test('each side starts with 20 bricks and switching preserves the rally', () => {
  const g = createGame();
  assert.deepEqual(g.remaining, [20, 20]);
  step(g, 1 / 60, 0, true);
  const rally = { ...g.ball };
  assert.equal(switchLayer(g), true);
  assert.equal(g.layer, BACK);
  assert.equal(g.state, 'play');
  assert.deepEqual(g.ball, rally);
  assert.equal(g.lives, 3);
  assert.equal(switchLayer(g), true);
  assert.equal(g.layer, FRONT);
});

test('the ball passes through inactive bricks, and cannot switch inside one', () => {
  const g = createGame();
  const brick = g.bricks.find((k) => k.layer === BACK && k.row === ROWS - 1);
  g.state = 'play';
  // Isolate the brick to test the inactive layer independently.
  for (const k of g.bricks) k.alive = k === brick;
  g.ball = { x: brick.x, y: brick.y - 0.04, vx: 0, vy: 0.45 };
  step(g, 0.09, 0, false);
  assert.equal(brick.hp, 1);
  assert.equal(g.score, 0);
  assert.equal(switchLayer(g), false);
  assert.equal(g.layer, FRONT);
  step(g, 0.09, 0, false);
  assert.equal(switchLayer(g), true);
  assert.equal(g.layer, BACK);
  g.ball.vy = -0.45;
  step(g, 0.09, 0, false);
  assert.equal(brick.alive, false);
  assert.equal(g.state, 'won');
  assert.equal(switchLayer(g), false);
});

test('a corner bounce does not damage a two-hit brick twice', () => {
  const g = createGame();
  const brick = g.bricks[0];
  for (const k of g.bricks) k.alive = k === brick;
  g.state = 'play';
  g.ball = {
    x: brick.x - (BRICK.w / 2 + BALL_R) + 0.0003,
    y: brick.y - (BRICK.h / 2 + BALL_R) - 0.0001,
    vx: -0.02, vy: 0.45,
  };
  step(g, 1 / 60, 0, false);
  assert.equal(brick.hp, 1);
  assert.equal(g.events.filter((e) => e.type === 'brick').length, 1);
});

test('clearing the front does not win while the back has bricks', () => {
  const g = createGame();
  const lastFront = g.bricks.find((k) => k.layer === FRONT && k.row === ROWS - 1);
  for (const k of g.bricks) if (k.layer === FRONT) k.alive = k === lastFront;
  g.remaining[FRONT] = 1;
  g.state = 'play';
  g.ball = { x: lastFront.x, y: lastFront.y - 0.04, vx: 0, vy: 0.45 };
  step(g, 0.09, 0, false);
  assert.deepEqual(g.remaining, [0, 20]);
  assert.equal(g.state, 'play');
});
