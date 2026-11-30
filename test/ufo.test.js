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
    assert(ufoPath.every(p => Math.hypot(p.x - planet.x, p.y - planet.y) > planet.radius + ufoRules.regular.halfWidth));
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

test('a destroyed regular pays 500 once and starts the wait only after the explosion ends', () => {
  const ufo = createUfo();
  assert.equal(stepUfo(ufo, [], 10.1).type, 'ufo-entered');
  const ball = { x: ufo.x, y: ufo.y, radius: 9 };
  assert.deepEqual(stepUfo(ufo, [ball, { ...ball }], dt), { type: 'ufo-hit', points: 500 });
  assert.equal(ufo.phase, 'exploding');
  assert.equal(stepUfo(ufo, [ball], dt), null);
  assert.equal(ufo.age, 10.1);
  assert.equal(stepUfo(ufo, [ball], 1), null);
  assert.equal(ufo.phase, 'waiting');
  assert.equal(ufo.age, 0);
  assert.equal(stepUfo(ufo, [], 10), null);
  assert.equal(stepUfo(ufo, [], dt).type, 'ufo-entered');
});

test('three cleared regular UFOs advance to the red boss; after it leaves, the wave restarts', () => {
  const ufo = createUfo();
  for (let i = 0; i < 3; i++) {
    assert.equal(stepUfo(ufo, [], 10), null);
    assert.equal(stepUfo(ufo, [], dt).type, 'ufo-entered');
    assert.equal(ufo.kind, 'regular');
    if (i === 1) {
      assert.equal(stepUfo(ufo, [{ x: ufo.x, y: ufo.y, radius: 9 }], dt).points, 500);
      stepUfo(ufo, [], ufoRules.explosionSeconds);
    } else {
      stepUfo(ufo, [], 15);
      assert.equal(ufo.x, 286);
    }
    assert.equal(ufo.phase, 'waiting');
    assert.equal(ufo.age, 0);
    assert.equal(ufo.wave, i + 1);
  }
  assert.equal(stepUfo(ufo, [], 10), null);
  assert.equal(stepUfo(ufo, [], dt).type, 'ufo-boss-entered');
  assert.equal(ufo.hitsLeft, 2);
  assert(ufoRules.boss.halfWidth > ufoRules.regular.halfWidth);
  stepUfo(ufo, [], 15);
  assert.equal(ufo.wave, 0);
  assert.equal(stepUfo(ufo, [], 10.1).type, 'ufo-entered');
  assert.equal(createOrbitalTurn().ufo.wave, 0);
});

test('red UFO needs a second contact, not a second frame, and pays 750 only when destroyed', () => {
  const ufo = createUfo();
  ufo.wave = 3;
  stepUfo(ufo, [], 10.1);
  const ball = { x: ufo.x, y: ufo.y, radius: 9 };
  assert.deepEqual(stepUfo(ufo, [ball], dt), { type: 'ufo-boss-damaged' });
  assert.equal(ufo.hitsLeft, 1);
  for (let i = 0; i < 15; i++) {
    Object.assign(ball, { x: ufo.x, y: ufo.y });
    assert.equal(stepUfo(ufo, [ball], dt), null);
    assert.equal(ufo.hitsLeft, 1);
  }
  stepUfo(ufo, [], dt);
  Object.assign(ball, { x: ufo.x, y: ufo.y });
  assert.deepEqual(stepUfo(ufo, [ball], dt), { type: 'ufo-boss-hit', points: 750 });
  assert.equal(stepUfo(ufo, [ball], dt), null);
  assert.equal(ufo.phase, 'exploding');
  stepUfo(ufo, [], 1);
  assert.equal(ufo.wave, 0);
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
