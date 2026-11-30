import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceDock, enterDock } from '../src/docking.js';
import { makeFlipper, resolveFlipper, advanceFlipper } from '../src/flippers.js';
import { resolveBumper, stepBall } from '../src/physics.js';
import { pads, planets } from '../src/orbital-table.js';

const dt = 1 / 120;
const crossing = (x, values = {}) => ({ x, y: 83, radius: 12, vx: 0, vy: -200, ...values });

test('each slot captures an upward crossing and has its own value', () => {
  assert.deepEqual(pads.map(pad => pad.points), [250, 750, 500]);
  assert.equal(planets.length, 3);
  const ringed = planets.find(planet => planet.ring);
  assert(ringed);
  assert(planets.every(planet => planet.radius <= 17));
  assert(planets.every(planet => planet === ringed || ringed.y < planet.y));
  for (const pad of pads) {
    const ball = crossing(pad.x);
    const dock = enterDock(ball, { x: pad.x, y: 86 }, pads);
    assert.equal(dock.pad, pad);
    assert.equal(ball.vx, 0);
    assert.equal(ball.vy, 0);
  }
});

test('docking uses the crossing point and rejects clipping or downward travel', () => {
  const pad = pads[0];
  const edge = pad.x + pad.width / 2 - 12;
  assert.equal(enterDock(crossing(edge + 1), { x: edge + 1, y: 87 }, pads), null);
  assert.equal(enterDock(crossing(pad.x, { vy: 50 }), { x: pad.x, y: 87 }, pads), null);
  assert.equal(enterDock(crossing(pad.x), { x: pad.x, y: 84 }, pads), null);
  assert.equal(enterDock(crossing(edge + 2), { x: edge - 2, y: 86 }, pads).pad, pad);
});

test('a dock glides to its center and releases the ball downward', () => {
  const pad = pads[1];
  const ball = crossing(pad.x - 10);
  const dock = enterDock(ball, { x: ball.x, y: 86 }, pads);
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
    { pressAt: 261, duration: 8, both: true, target: 'Luna' },
    { pressAt: 276, duration: 8, both: false, target: 'Deep Space' },
    { pressAt: 260, duration: 8, both: true, target: 'Titan' },
  ];
  for (const { pressAt, duration, both, target } of shots) {
    const ball = { x: 150, y: 130, vx: 155, vy: 0, radius: 12 };
    const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
    const contacts = planets.map(() => ({ active: false }));
    let dock = null;
    for (let tick = 0; tick < 600 && !dock; tick++) {
      for (const [i, flipper] of flippers.entries()) {
        advanceFlipper(flipper, (both || i === 1) && tick >= pressAt && tick < pressAt + duration, dt);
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
