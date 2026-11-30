import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveBumper, stepBall } from '../src/physics.js';

const bumper = { x: 220, y: 235, radius: 22, restitution: 0.95 };
const state = (x, y, vx, vy) => ({ x, y, vx, vy, radius: 12 });

test('a clear miss changes nothing', () => {
  const ball = state(220, 150, 0, 60);
  const before = { ...ball };
  const contact = { active: false };
  assert.equal(resolveBumper(ball, bumper, contact), null);
  assert.deepEqual(ball, before);
  assert.equal(contact.active, false);
});

test('an incoming hit reverses radial speed and preserves tangential speed', () => {
  const ball = state(253, 235, -100, 30);
  const contact = { active: false };
  assert.equal(resolveBumper(ball, bumper, contact), 'bumper-hit');
  assert.deepEqual([ball.x, ball.y, ball.vx, ball.vy], [254, 235, 95, 30]);
  assert.equal(contact.active, true);
});

test('an overlap that is already separating does not score or reverse', () => {
  const ball = state(253, 235, 100, 30);
  assert.equal(resolveBumper(ball, bumper, { active: false }), null);
  assert.deepEqual([ball.x, ball.vx, ball.vy], [254, 100, 30]);
});

test('a contact cannot score again until there is real separation', () => {
  const contact = { active: false };
  assert.equal(resolveBumper(state(253, 235, -100, 0), bumper, contact), 'bumper-hit');
  assert.equal(resolveBumper(state(254.25, 235, -100, 0), bumper, contact), null);
  assert.equal(resolveBumper(state(253, 235, -100, 0), bumper, contact), null);
  assert.equal(resolveBumper(state(255, 235, -100, 0), bumper, contact), null);
  assert.equal(contact.active, false);
  assert.equal(resolveBumper(state(253, 235, -100, 0), bumper, contact), 'bumper-hit');
});

test('coincident centers still produce a finite correction and rebound', () => {
  const ball = state(220, 235, 0, 100);
  assert.equal(resolveBumper(ball, bumper, { active: false }), 'bumper-hit');
  assert.deepEqual([ball.x, ball.y, ball.vx, ball.vy], [220, 201, 0, -95]);
});

test('the existing launch hits the bumper on the 60th fixed step', () => {
  const ball = state(150, 130, 145, 0);
  const contact = { active: false };
  const settings = {
    bounds: { left: 14, right: 286, top: 14, bottom: 486 },
    gravity: 560,
    restitution: 0.78,
  };
  const hits = [];
  for (let i = 1; i <= 90; i++) {
    stepBall(ball, 1 / 120, settings);
    if (resolveBumper(ball, bumper, contact) === 'bumper-hit') {
      assert(ball.vy < 0);
      hits.push(i);
    }
  }
  assert.deepEqual(hits, [60]);
});
