import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKPOINT, GOAL, LEDGES, createClimb, stepClimb } from '../src/platformer.js';

const dt = 1 / 120;

test('dino starts grounded and can jump through a ledge to land on top', () => {
  const g = createClimb();
  assert.equal(g.ground, 0);
  const y = g.y;
  stepClimb(g, dt, 1, true);
  assert.ok(g.y > y && g.vy > 0);
  assert.equal(g.ground, null);
  // An extra press in the air cannot reset the jump.
  const vy = g.vy;
  stepClimb(g, dt, 1, true);
  assert.ok(g.vy < vy);
});

test('all seven gaps are reachable with ordinary jumps; landing by the egg wins', () => {
  const g = createClimb();
  for (let i = 1; i <= GOAL; i++) {
    const target = LEDGES[i].x;
    for (let frame = 0; frame < 140; frame++) {
      // Brake before the centre rather than drifting off the other side.
      const projectedStop = g.x + g.vx * Math.abs(g.vx) / 24;
      const delta = target - projectedStop;
      const dir = Math.abs(delta) > 0.012 ? Math.sign(delta) : 0;
      stepClimb(g, dt, dir, frame === 0);
      if (g.ground === i && Math.abs(g.x - target) < 0.063 && Math.abs(g.vx) < 0.16) break;
      if (g.won) break;
    }
    assert.equal(g.ground, i, 'landed on ledge ' + i);
    if (i < GOAL) assert.equal(g.won, false);
  }
  assert.equal(g.won, true);
  assert.equal(g.falls, 0);
  assert.equal(g.checkpoint, CHECKPOINT);
});

test('a missed jump resets to the most recent checkpoint without losing progress', () => {
  const g = createClimb();
  g.checkpoint = CHECKPOINT;
  g.highest = CHECKPOINT + 1;
  g.ground = null;
  g.y = -0.7;
  stepClimb(g, dt, 1, false);
  assert.equal(g.falls, 1);
  assert.equal(g.x, LEDGES[CHECKPOINT].x);
  assert.equal(g.ground, CHECKPOINT);
  assert.equal(g.highest, CHECKPOINT + 1);
  assert.equal(g.vx, 0);
});
