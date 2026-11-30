import assert from 'node:assert/strict';
import test from 'node:test';
import { stepBall } from '../src/physics.js';

const dt = 1 / 120;
const settings = {
  bounds: { left: 14, right: 286, top: 14, bottom: 486 },
  gravity: 560,
  restitution: 0.78,
};
const ballAt = (values = {}) => ({
  x: 150, y: 130, vx: 0, vy: 0, radius: 12, ...values,
});

test('gravity adds to vertical velocity before position changes', () => {
  const ball = ballAt({ vx: 120 });
  stepBall(ball, dt, settings);
  assert.equal(ball.x, 151);
  assert.equal(ball.vy, 560 / 120);
  assert.equal(ball.y, 130 + ball.vy * dt);
});

test('right impact corrects overlap and only reflects the inward component', () => {
  const ball = ballAt({ x: 273, vx: 240, vy: 36 });
  stepBall(ball, dt, settings);
  assert.equal(ball.x, 274);
  assert.equal(ball.vx, -240 * 0.78);
  assert.equal(ball.vy, 36 + 560 * dt);
});

test('an overlapping ball already moving away is corrected but not reflected', () => {
  const ball = ballAt({ x: 276, vx: -120 });
  stepBall(ball, dt, settings);
  assert.equal(ball.x, 274);
  assert.equal(ball.vx, -120);
});

test('a corner impact reflects both inward components', () => {
  const ball = ballAt({ x: 27, y: 27, vx: -240, vy: -240 });
  stepBall(ball, dt, settings);
  assert.deepEqual([ball.x, ball.y], [26, 26]);
  assert.equal(ball.vx, 240 * 0.78);
  assert.equal(ball.vy, (240 - 560 * dt) * 0.78);
});

test('floor rebound shrinks vertical speed without changing horizontal speed', () => {
  const ball = ballAt({ y: 472, vx: 50, vy: 400 });
  stepBall(ball, dt, settings);
  assert.equal(ball.y, 474);
  assert.equal(ball.vx, 50);
  assert.equal(ball.vy, -(400 + 560 * dt) * 0.78);
});

test('the closed table contains the demo ball and it eventually settles vertically', () => {
  const ball = ballAt({ vx: 145 });
  for (let i = 0; i < 1200; i++) {
    stepBall(ball, dt, settings);
    assert(ball.x >= 26 && ball.x <= 274);
    assert(ball.y >= 26 && ball.y <= 474);
  }
  assert.equal(ball.y, 474);
  assert.equal(ball.vy, 0);
});
