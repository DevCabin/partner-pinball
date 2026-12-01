import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceFlipper, makeFlipper } from '../src/flippers.js';
import { createOrbitalTurn, stepOrbitalTurn, wallBumpers } from '../src/orbital-turn.js';
import { resolveWallBumper } from '../src/wall-bumpers.js';

const dt = 1 / 120;
const flippersForTable = () => [makeFlipper(68, 1), makeFlipper(232, -1)];

test('a wall-hugging drop flashes the correct bumper and kicks inward without scoring', () => {
  for (const [index, x] of [[0, 28], [1, 272]]) {
    const turn = createOrbitalTurn();
    const { ball } = turn.balls[0];
    Object.assign(ball, { x, y: 341, vx: 0, vy: 190 });
    const events = [];
    for (let i = 0; i < 24 && !turn.wallFlashes[index]; i++) {
      events.push(...stepOrbitalTurn(turn, [], dt));
    }
    assert(turn.wallFlashes[index] > 0);
    assert.equal(turn.wallFlashes[1 - index], 0);
    assert(ball.vx * (index === 0 ? 1 : -1) > 150);
    assert(ball.vy < 0);
    assert(!events.some(event => event.points));
  }
});

test('a timely flipper press can turn a wall kick into a save', () => {
  const turn = createOrbitalTurn();
  const flippers = flippersForTable();
  const { ball } = turn.balls[0];
  Object.assign(ball, { x: 28, y: 341, vx: 0, vy: 190 });
  for (let tick = 0; tick < 200; tick++) {
    advanceFlipper(flippers[0], tick >= 51 && tick < 59, dt);
    stepOrbitalTurn(turn, flippers, dt);
  }
  assert.equal(turn.balls.length, 1);
  assert(ball.y < 310, 'the ball should be sent back up the table');
});

test('both side lanes still let a ball miss the triangle and then drain', () => {
  for (const x of [47, 253]) {
    const turn = createOrbitalTurn();
    Object.assign(turn.balls[0].ball, { x, y: 341, vx: 0, vy: 190 });
    const flippers = flippersForTable();
    for (let i = 0; i < 180 && turn.balls.length; i++) {
      stepOrbitalTurn(turn, flippers, dt);
      assert.deepEqual(turn.wallFlashes, [0, 0]);
    }
    assert.equal(turn.balls.length, 0);
  }
});

test('a separating ball near the tip does not receive another kick', () => {
  const bumper = wallBumpers[0];
  const ball = { x: bumper.tip.x + 8, y: bumper.tip.y, vx: 160, vy: 0, radius: 9 };
  assert.equal(resolveWallBumper(ball, bumper), false);
  assert.equal(ball.x, bumper.tip.x + ball.radius);
  assert.equal(ball.vx, 160);
});
