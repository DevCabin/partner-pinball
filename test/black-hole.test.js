import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceBlackHole, blackHole, createBlackHoleState, enterBlackHole } from '../src/black-hole.js';
import { addPoints, createGame, launchBall } from '../src/game.js';
import { advanceDock, enterDock } from '../src/docking.js';
import { makeFlipper, resolveFlipper, advanceFlipper } from '../src/flippers.js';
import { resolveBumper, stepBall } from '../src/physics.js';
import { orbitalLaunch, pads, planets } from '../src/orbital-table.js';

const dt = 1 / 120;
const settings = {
  bounds: { left: 14, right: 286, top: 14, bottom: 486 },
  drain: { left: 102, right: 198 },
  gravity: 560,
  restitution: 0.78,
};

test('only the hole opening captures a ball; it ejects after two simulation seconds', () => {
  const state = createBlackHoleState();
  const ball = { x: blackHole.x + blackHole.radius + 1, y: blackHole.y, vx: -80, vy: 0, radius: 12 };
  assert.equal(enterBlackHole(ball, state, dt), false);
  ball.x -= 2;
  assert.equal(enterBlackHole(ball, state, dt), true);
  assert.deepEqual([ball.x, ball.y, ball.vx, ball.vy], [blackHole.x, blackHole.y, 0, 0]);
  assert.equal(enterBlackHole(ball, state, dt), false);
  for (let tick = 0; tick < 239; tick++) assert.equal(advanceBlackHole(ball, state, dt), false);
  assert.equal(advanceBlackHole(ball, state, dt), true);
  assert.equal(state.remaining, 0);
  assert(ball.x - ball.radius > blackHole.x + blackHole.radius);
  assert(ball.vx > 0);
  assert.equal(advanceBlackHole(ball, state, dt), false);
});

test('the short re-entry lock protects the ejection but allows a later catch', () => {
  const state = createBlackHoleState();
  const ball = { x: blackHole.x, y: blackHole.y, vx: 0, vy: 10, radius: 12 };
  assert.equal(enterBlackHole(ball, state, dt), true);
  assert.equal(advanceBlackHole(ball, state, 2), true);
  ball.x = blackHole.x;
  assert.equal(enterBlackHole(ball, state, dt), false);
  assert.equal(enterBlackHole(ball, state, 0.5), true);
});

function playShot(pressAt, side, ticks) {
  const ball = { ...orbitalLaunch };
  const flippers = [makeFlipper(68, 1), makeFlipper(232, -1)];
  const contacts = planets.map(() => ({ active: false }));
  const holeState = createBlackHoleState();
  let docking = null;
  const result = { catches: [], ejections: [], docks: [] };
  for (let tick = 0; tick < ticks; tick++) {
    flippers.forEach((f, i) => advanceFlipper(f, i === side && tick >= pressAt && tick < pressAt + 10, dt));
    if (holeState.remaining > 0) {
      if (advanceBlackHole(ball, holeState, dt)) result.ejections.push(tick + 1);
      continue;
    }
    if (docking) {
      if (advanceDock(ball, docking, dt)) docking = null;
      continue;
    }
    const before = { x: ball.x, y: ball.y };
    stepBall(ball, dt, settings);
    planets.forEach((p, i) => resolveBumper(ball, p, contacts[i]));
    flippers.forEach(f => resolveFlipper(ball, f));
    if (enterBlackHole(ball, holeState, dt)) {
      result.catches.push(tick + 1);
      continue;
    }
    docking = enterDock(ball, before, pads);
    if (docking) result.docks.push(docking.pad.name);
    if (ball.y - ball.radius >= 500) break;
  }
  return result;
}

test('a timed live shot reaches the hole and ejects exactly once', () => {
  assert.deepEqual(playShot(125, 0, 600), { catches: [166], ejections: [406], docks: [] });
});

test('all three live dock shots still work and do not bounce back into the same dock', () => {
  for (const [pressAt, side, pad] of [[284, 1, 'Titan'], [327, 1, 'Luna'], [123, 0, 'Deep Space']]) {
    assert.deepEqual(playShot(pressAt, side, 1000), { catches: [], ejections: [], docks: [pad] });
  }
});

test('the black-hole penalty can bring the score below zero', () => {
  const game = createGame();
  launchBall(game);
  addPoints(game, 100);
  assert.equal(blackHole.penalty, 300);
  addPoints(game, -blackHole.penalty);
  assert.equal(game.score, -200);
  assert.equal(game.ballsLeft, 3);
});
