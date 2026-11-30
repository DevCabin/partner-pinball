import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceFlipper, makeFlipper } from '../src/flippers.js';
import { planets } from '../src/orbital-table.js';
import { createOrbitalTurn, stepOrbitalTurn } from '../src/orbital-turn.js';
import { createUfo, stepUfo, ufoPath, ufoRules } from '../src/ufo.js';

const dt = 1 / 120;

test('the flight route reaches both walls and goes around each planet', () => {
  assert.equal(ufoPath[0].x, 14);
  assert.equal(ufoPath.at(-1).x, 286);
  for (const planet of planets) {
    assert(ufoPath.every(p => Math.hypot(p.x - planet.x, p.y - planet.y) > planet.radius + ufoRules.halfWidth));
  }
});

test('the UFO spawns only after ten active seconds, then moves left to right', () => {
  const ufo = createUfo();
  for (let tick = 0; tick < 1200; tick++) assert.equal(stepUfo(ufo, [], dt), null);
  assert.equal(ufo.phase, 'waiting');
  assert.deepEqual(stepUfo(ufo, [], dt), { type: 'ufo-entered' });
  const initial = ufo.x;
  stepUfo(ufo, [], 1);
  assert(ufo.x > initial);
  assert.equal(ufo.distance, 37);
});

test('an impact pays 500 exactly once, even if both balls hit the same target', () => {
  const ufo = createUfo();
  assert.equal(stepUfo(ufo, [], 10.1).type, 'ufo-entered');
  const ball = { x: ufo.x, y: ufo.y, radius: 9 };
  assert.deepEqual(stepUfo(ufo, [ball, { ...ball }], dt), { type: 'ufo-hit', points: 500 });
  assert.equal(ufo.phase, 'exploding');
  assert.equal(stepUfo(ufo, [ball], dt), null);
  assert.equal(stepUfo(ufo, [ball], 1), null);
  assert.equal(ufo.phase, 'spent');
  assert.equal(stepUfo(ufo, [ball], 20), null);
});

test('a missed UFO exits quietly and never respawns within the turn', () => {
  const ufo = createUfo();
  assert.equal(stepUfo(ufo, [], 10.1).type, 'ufo-entered');
  assert.equal(stepUfo(ufo, [], 15), null);
  assert.equal(ufo.x, 286);
  assert.equal(ufo.phase, 'spent');
  assert.equal(stepUfo(ufo, [], 20), null);
  assert.equal(createOrbitalTurn().ufo.phase, 'waiting');
});

test('a timed flipper shot really can hit the UFO in a long turn', () => {
  const turn = createOrbitalTurn();
  const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
  const shots = [[143, 10, 0], [681, 6, 1], [1314, 8, 1]];
  const ufoEvents = [];
  for (let tick = 0; tick < 1380; tick++) {
    flippers.forEach((flipper, i) => {
      const held = shots.some(([at, count, side]) => i === side && tick >= at && tick < at + count);
      advanceFlipper(flipper, held, dt);
    });
    for (const event of stepOrbitalTurn(turn, flippers, dt)) {
      if (event.type?.startsWith('ufo-')) ufoEvents.push({ ...event, tick: tick + 1 });
    }
  }
  assert.deepEqual(ufoEvents, [
    { type: 'ufo-entered', tick: 1201 },
    { type: 'ufo-hit', points: 500, tick: 1346 },
  ]);
});
