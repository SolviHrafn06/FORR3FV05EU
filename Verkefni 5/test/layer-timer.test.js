import test from 'node:test';
import assert from 'node:assert/strict';
import { BACK, FRONT, createGame } from '../src/breakout.js';
import { createLayerTimer } from '../src/layer-timer.js';

function rally() {
  const game = createGame();
  game.state = 'play';
  game.ball.vx = 0.14;
  game.ball.vy = 0.39;
  return game;
}

test('the timer warns, automatically flips at a randomized interval, and preserves the rally', () => {
  const game = rally();
  const ball = { ...game.ball };
  const samples = [0, 0.8, 0.5];
  const clock = createLayerTimer(() => samples.shift());
  assert.equal(clock.advance(game, 3), 'running');
  assert.equal(clock.advance(game, 0.6), 'warning');
  assert.equal(game.layer, FRONT);
  assert.equal(clock.advance(game, 0.91), 'running');
  assert.equal(game.layer, BACK);
  assert.deepEqual(game.ball, ball);
  assert.equal(game.lives, 3);
  assert.equal(clock.advance(game, 6), 'running');
  assert.equal(clock.advance(game, 0.3), 'warning');
  assert.equal(clock.advance(game, 1.01), 'running');
  assert.equal(game.layer, FRONT);
});

test('a new serve resets the countdown', () => {
  const game = rally();
  const clock = createLayerTimer(() => 0);
  assert.equal(clock.advance(game, 4.1), 'warning');
  game.state = 'serve';
  assert.equal(clock.advance(game, 60), 'idle');
  assert.equal(game.layer, FRONT);
  game.state = 'play';
  assert.equal(clock.advance(game, 1), 'running');
  assert.equal(game.layer, FRONT);
});

test('a due switch waits while the ball overlaps a destination brick', () => {
  const game = rally();
  const clock = createLayerTimer(() => 0);
  const brick = game.bricks.find((k) => k.layer === BACK);
  Object.assign(game.ball, { x: brick.x, y: brick.y });
  assert.equal(clock.advance(game, 4.5), 'warning');
  assert.equal(game.layer, FRONT);
  game.ball.y = -0.2;
  assert.equal(clock.advance(game, 0.01), 'running');
  assert.equal(game.layer, BACK);
  assert.equal(brick.hp, 2);
});

test('after a side clears, the timer quickly switches and stays with the remaining bricks', () => {
  const game = rally();
  const clock = createLayerTimer(() => 0.99);
  for (const brick of game.bricks) if (brick.layer === FRONT) brick.alive = false;
  game.remaining[FRONT] = 0;
  assert.equal(clock.advance(game, 0.1), 'warning');
  assert.equal(clock.advance(game, 1.1), 'last-side');
  assert.equal(game.layer, BACK);
  assert.equal(clock.advance(game, 60), 'last-side');
  assert.equal(game.layer, BACK);
});
