import assert from 'node:assert/strict';
import test from 'node:test';
import { blackHole } from '../src/black-hole.js';
import { advanceFlipper, makeFlipper } from '../src/flippers.js';
import { orbitalLaunch } from '../src/orbital-table.js';
import { createOrbitalTurn, stepOrbitalTurn } from '../src/orbital-turn.js';

const dt = 1 / 120;
const shots = [[143, 10, 0], [681, 6, 1], [1301, 6, 1]];

function reachMultiball() {
  const turn = createOrbitalTurn();
  const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
  const events = [];
  for (let tick = 0; tick < 1668; tick++) {
    flippers.forEach((flipper, i) => {
      const held = shots.some(([at, count, side]) => i === side && tick >= at && tick < at + count);
      advanceFlipper(flipper, held, dt);
    });
    for (const event of stepOrbitalTurn(turn, flippers, dt)) {
      events.push({ ...event, tick: tick + 1, count: turn.balls.length });
    }
  }
  return { turn, flippers, events };
}

test('three real flipper shots arm multiball, then ejection releases exactly one extra ball', () => {
  const { turn, events } = reachMultiball();
  const catches = events.filter(event => ['captured', 'multiball-armed'].includes(event.type));
  assert.deepEqual(catches.map(event => event.tick), [188, 808, 1428]);
  assert.deepEqual(catches.map(event => event.points), [-300, -300, -300]);
  assert(catches.every(event => event.count === 1));
  assert.equal(catches.at(-1).type, 'multiball-armed');
  assert.deepEqual(events.filter(event => event.type === 'multiball-released'), [
    { type: 'multiball-released', tick: 1668, count: 2 },
  ]);
  assert.equal(turn.multiball, 'released');
  assert.deepEqual(turn.balls[1].ball, orbitalLaunch);
  assert.notEqual(turn.balls[0].contacts, turn.balls[1].contacts);
  assert.notEqual(turn.balls[0].hole, turn.balls[1].hole);
});

test('a fourth catch costs points but cannot release a third ball', () => {
  const { turn, flippers } = reachMultiball();
  const actor = turn.balls[0];
  Object.assign(actor.ball, { x: blackHole.x, y: blackHole.y, vx: 0, vy: 0 });
  actor.hole.cooldown = 0;
  assert.deepEqual(stepOrbitalTurn(turn, flippers, dt), [{ type: 'captured', points: -300 }]);
  assert.equal(turn.blackHoleHits, 4);
  const events = stepOrbitalTurn(turn, flippers, 2);
  assert(events.some(event => event.type === 'ejected'));
  assert(!events.some(event => event.type === 'multiball-released'));
  assert(turn.balls.length <= 2);
});

test('drains are independent, and a fresh turn resets the multiball counter', () => {
  const { turn, flippers } = reachMultiball();
  const [, survivor] = turn.balls;
  Object.assign(turn.balls[0].ball, { x: 145, y: 510, vx: 0, vy: 50 });
  stepOrbitalTurn(turn, flippers, dt);
  assert.deepEqual(turn.balls, [survivor]);
  Object.assign(survivor.ball, { x: 145, y: 510, vx: 0, vy: 50 });
  stepOrbitalTurn(turn, flippers, dt);
  assert.equal(turn.balls.length, 0);
  const next = createOrbitalTurn();
  assert.equal(next.blackHoleHits, 0);
  assert.equal(next.multiball, 'locked');
  assert.equal(next.balls.length, 1);
});
