import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceDock, enterDock } from '../src/docking.js';
import { makeFlipper, resolveFlipper, advanceFlipper } from '../src/flippers.js';
import { resolveBumper, stepBall } from '../src/physics.js';
import { orbitalLaunch, pads, planets } from '../src/orbital-table.js';

const dt = 1 / 120;
const entryY = pads[0].entryY;
const crossing = (x, values = {}) => ({ x, y: entryY - 2, radius: orbitalLaunch.radius, vx: 0, vy: -200, ...values });

test('each slot captures an upward crossing and has its own value', () => {
  assert.deepEqual(pads.map(pad => pad.points), [250, 750, 500]);
  assert.equal(planets.length, 3);
  const ringed = planets.find(planet => planet.ring);
  assert(ringed);
  assert(planets.every(planet => planet.radius <= 13));
  assert(planets.every(planet => planet === ringed || ringed.y < planet.y));
  for (const pad of pads) {
    const ball = crossing(pad.x);
    const dock = enterDock(ball, { x: pad.x, y: entryY + 1 }, pads);
    assert.equal(dock.pad, pad);
    assert.equal(ball.vx, 0);
    assert.equal(ball.vy, 0);
  }
});

test('docking uses the crossing point and rejects clipping or downward travel', () => {
  const pad = pads[0];
  const edge = pad.x + pad.width / 2 - orbitalLaunch.radius;
  assert.equal(enterDock(crossing(edge + 1), { x: edge + 1, y: entryY + 2 }, pads), null);
  assert.equal(enterDock(crossing(pad.x, { vy: 50 }), { x: pad.x, y: entryY + 2 }, pads), null);
  assert.equal(enterDock(crossing(pad.x), { x: pad.x, y: entryY - 1 }, pads), null);
  assert.equal(enterDock(crossing(edge + 2), { x: edge - 2, y: entryY + 1 }, pads).pad, pad);
});

test('a dock glides to its center and releases the ball downward', () => {
  const pad = pads[1];
  const ball = crossing(pad.x - 10);
  const dock = enterDock(ball, { x: ball.x, y: entryY + 1 }, pads);
  assert.equal(advanceDock(ball, dock, 0.18), false);
  assert(ball.x > dock.fromX && ball.x < pad.x);
  assert(ball.y < dock.fromY && ball.y > pad.y);
  assert.equal(advanceDock(ball, dock, 0.18), true);
  assert.equal(ball.x, pad.x);
  assert.equal(ball.y, pad.y);
  assert(ball.vy > 0);
  assert.equal(enterDock(ball, { x: pad.x, y: pad.entryY + 1 }, pads), null);
});

test('each of the three docks is reachable from the live launch with a timed flipper press', () => {
  const settings = {
    bounds: { left: 14, right: 286, top: 14, bottom: 486 },
    drain: { left: 102, right: 198 },
    gravity: 560,
    restitution: 0.78,
  };
  const shots = [
    { pressAt: 122, side: 1, target: 'Luna' },
    { pressAt: 111, side: 1, target: 'Deep Space' },
    { pressAt: 113, side: 1, target: 'Titan' },
  ];
  for (const { pressAt, side, target } of shots) {
    const ball = { ...orbitalLaunch };
    const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
    const contacts = planets.map(() => ({ active: false }));
    let dock = null;
    for (let tick = 0; tick < 600 && !dock; tick++) {
      for (const [i, flipper] of flippers.entries()) {
        advanceFlipper(flipper, i === side && tick >= pressAt && tick < pressAt + 10, dt);
      }
      const previous = { x: ball.x, y: ball.y };
      stepBall(ball, dt, settings);
      planets.forEach((planet, i) => resolveBumper(ball, planet, contacts[i]));
      flippers.forEach(flipper => resolveFlipper(ball, flipper));
      dock = enterDock(ball, previous, pads);
    }
    assert.equal(dock?.pad.name, target);
  }
});

test('the launch drops straight to the right flipper without hitting a planet', () => {
  const [, center, right] = pads;
  assert(orbitalLaunch.x > center.x + center.width / 2);
  assert(orbitalLaunch.x < right.x - right.width / 2);
  assert(orbitalLaunch.y > right.entryY);
  const ball = { ...orbitalLaunch };
  const settings = { bounds: { left: 14, right: 286, top: 14, bottom: 486 }, gravity: 560, restitution: 0.78 };
  const rightFlipper = makeFlipper(232, -1);
  const contacts = planets.map(() => ({ active: false }));
  let reachedFlipper = false;
  for (let tick = 0; tick < 180; tick++) {
    stepBall(ball, dt, settings);
    assert.equal(ball.x, orbitalLaunch.x);
    assert.equal(ball.vx, 0);
    assert(ball.y > orbitalLaunch.y && ball.vy > 0);
    planets.forEach((planet, i) => {
      assert.equal(resolveBumper(ball, planet, contacts[i]), null);
    });
    if (resolveFlipper(ball, rightFlipper)) {
      reachedFlipper = true;
      assert(ball.y > 400);
      break;
    }
  }
  assert.equal(reachedFlipper, true);
});
