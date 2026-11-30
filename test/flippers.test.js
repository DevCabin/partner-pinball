import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceFlipper, flipperTip, makeFlipper, resolveFlipper } from '../src/flippers.js';
import { resolveBumper, stepBall } from '../src/physics.js';

const dt = 1 / 120;

test('the two independent flippers are mirrored and return when released', () => {
  const left = makeFlipper(80, 1);
  const right = makeFlipper(220, -1);
  assert.equal(flipperTip(left).x + flipperTip(right).x, 300);
  for (let i = 0; i < 12; i++) advanceFlipper(left, true, dt);
  assert.equal(left.travel, 1);
  assert.equal(right.travel, 0);
  assert(flipperTip(left).y < flipperTip(right).y);
  for (let i = 0; i < 16; i++) advanceFlipper(left, false, dt);
  assert.equal(left.travel, 0);
});

test('a ball beyond a rounded tip is not struck by the imaginary extension', () => {
  const flipper = makeFlipper(80, 1);
  const tip = flipperTip(flipper);
  const ball = { x: tip.x + 30, y: tip.y + 12, vx: 0, vy: 100, radius: 12 };
  const before = { ...ball };
  assert.equal(resolveFlipper(ball, flipper), false);
  assert.deepEqual(ball, before);
});

test('a timed stroke sends the demo ball upward faster than a resting flipper', () => {
  function rebound(pressAt) {
    const settings = { bounds: { left: 14, right: 286, top: 14, bottom: 486 }, gravity: 560, restitution: 0.78 };
    const flipper = makeFlipper(80, 1);
    const ball = { x: 150, y: 130, vx: 145, vy: 0, radius: 12 };
    const bumper = { x: 220, y: 235, radius: 22, restitution: 0.95 };
    const contact = { active: false };
    for (let i = 0; i < 300; i++) {
      advanceFlipper(flipper, i >= pressAt, dt);
      stepBall(ball, dt, settings);
      resolveBumper(ball, bumper, contact);
      if (resolveFlipper(ball, flipper)) return ball;
    }
    assert.fail('The demo path should reach the left flipper.');
  }

  const resting = rebound(Infinity);
  const swinging = rebound(217);
  assert(swinging.vy < resting.vy - 300);
  assert(swinging.vy < 0);
  assert(Math.hypot(swinging.vx, swinging.vy) <= 900 + 1e-9);
});
