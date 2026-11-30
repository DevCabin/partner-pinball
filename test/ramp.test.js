import assert from 'node:assert/strict';
import test from 'node:test';
import { blackHole } from '../src/black-hole.js';
import { enterRamp, advanceRamp, ramp } from '../src/ramp.js';
import { orbitalLaunch, planets } from '../src/orbital-table.js';
import { advanceFlipper, makeFlipper, resolveFlipper } from '../src/flippers.js';
import { resolveBumper, stepBall } from '../src/physics.js';

const dt = 1 / 120;
const movingBall = (x, y, vy) => ({ x, y, vx: 15, vy, radius: orbitalLaunch.radius });

test('planet bumpers each pay 50; all five ramp lights are near the back', () => {
  assert.deepEqual(planets.map(planet => planet.points), [50, 50, 50]);
  assert.equal(ramp.lights.length, 5);
  assert.equal(ramp.pointsPerLight, 100);
  assert(ramp.lights.every(light => light.y < 125));
  assert(ramp.exit.y > planets[0].y && ramp.exit.x < 115);
});

test('only a fitting upward shot through the gate joins the ramp', () => {
  const { x, y } = ramp.entry;
  assert.equal(enterRamp(movingBall(x, y - 1, 90), { x, y: y + 1 }), null);
  assert.equal(enterRamp(movingBall(x + 27, y - 1, -90), { x: x + 27, y: y + 1 }), null);
  assert.equal(enterRamp(movingBall(x, y - 1, -90), { x: x - 3, y: y - 1 }), null);
  const ball = movingBall(x - 2, y - 1, -90);
  assert.deepEqual(enterRamp(ball, { x: x - 3, y: y + 1 }), { distance: 0, lit: 0 });
  assert.deepEqual([ball.x, ball.y, ball.vx, ball.vy], [x, y, 0, 0]);
});

test('the five lights pay once each and the ramp releases the ball back into play', () => {
  const { x, y } = ramp.entry;
  const ball = movingBall(x, y - 1, -90);
  const ride = enterRamp(ball, { x, y: y + 1 });
  const awards = [];
  for (let tick = 0; tick < 300; tick++) {
    const { points, done } = advanceRamp(ball, ride, dt);
    if (points) awards.push(points);
    if (done) break;
  }
  assert.deepEqual(awards, [100, 100, 100, 100, 100]);
  assert.deepEqual([ball.x, ball.y], [ramp.exit.x, ramp.exit.y]);
  assert(ball.vx > 0 && ball.vy > 0);
  assert.equal(advanceRamp(ball, ride, dt).points, 0);
});

test('a timed right-flipper stroke reaches the real ramp entrance', () => {
  const ball = { ...orbitalLaunch };
  const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
  const contacts = planets.map(() => ({ active: false }));
  const settings = {
    bounds: { left: 14, right: 286, top: 14, bottom: 486 },
    drain: { left: 102, right: 198 },
    gravity: 560,
    restitution: 0.78,
  };
  let entered = null;
  for (let tick = 0; tick < 500; tick++) {
    flippers.forEach((flipper, i) => advanceFlipper(flipper, i === 1 && tick >= 110 && tick < 120, dt));
    const previous = { x: ball.x, y: ball.y };
    stepBall(ball, dt, settings);
    planets.forEach((planet, i) => resolveBumper(ball, planet, contacts[i]));
    flippers.forEach(flipper => resolveFlipper(ball, flipper));
    if (enterRamp(ball, previous)) { entered = tick + 1; break; }
  }
  assert.equal(entered, 126);
});


test('the drawn chute clears the planets and black hole', () => {
  for (const obstacle of [...planets, blackHole]) {
    const clearance = obstacle.radius + ramp.trackWidth / 2 + 2;
    assert(ramp.path.every(p => Math.hypot(p.x - obstacle.x, p.y - obstacle.y) > clearance));
  }
  assert(ramp.path.some(p => p.x < planets[0].x && Math.abs(p.y - planets[0].y) < 5));
});
