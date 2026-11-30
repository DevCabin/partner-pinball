import assert from 'node:assert/strict';
import test from 'node:test';
import { addPoints, createGame, launchBall, loseBall, pauseGame, resumeGame } from '../src/game.js';
import { stepBall } from '../src/physics.js';

test('three drains end the game; launches and drains cannot be counted twice', () => {
  const game = createGame();
  assert.deepEqual(game, { phase: 'ready', ballsLeft: 3, score: 0 });
  assert.equal(loseBall(game), false);
  for (const remaining of [2, 1, 0]) {
    assert.equal(launchBall(game), true);
    assert.equal(launchBall(game), false);
    assert.equal(game.ballsLeft, remaining + 1);
    assert.equal(loseBall(game), true);
    assert.equal(loseBall(game), false);
    assert.equal(game.ballsLeft, remaining);
    assert.equal(game.phase, remaining ? 'ball-lost' : 'game-over');
  }
  assert.equal(launchBall(game), false);
});

test('score carries across balls and resets only in a new game', () => {
  const game = createGame();
  addPoints(game, 100);
  assert.equal(game.score, 0);
  launchBall(game);
  addPoints(game, 100);
  loseBall(game);
  addPoints(game, 100);
  launchBall(game);
  addPoints(game, 100);
  assert.equal(game.score, 200);
  assert.deepEqual(createGame(), { phase: 'ready', ballsLeft: 3, score: 0 });
});

const settings = {
  bounds: { left: 14, right: 286, top: 14, bottom: 486 },
  drain: { left: 102, right: 198 },
  gravity: 0,
  restitution: 0.78,
};

test('a ball that fits through the drain falls, but a ball overlapping the lip bounces', () => {
  const center = { x: 150, y: 473, vx: 0, vy: 240, radius: 12 };
  stepBall(center, 1 / 120, settings);
  assert.equal(center.y, 475);
  assert.equal(center.vy, 240);

  const lip = { x: 110, y: 473, vx: 0, vy: 240, radius: 12 };
  stepBall(lip, 1 / 120, settings);
  assert.equal(lip.y, 474);
  assert.equal(lip.vy, -240 * 0.78);
});

test('a ball whose center passed through the floor is not pulled back up', () => {
  const ball = { x: 105, y: 488, vx: -120, vy: 240, radius: 12 };
  stepBall(ball, 1 / 120, settings);
  assert.equal(ball.y, 490);
  assert.equal(ball.vy, 240);
});

test('pause and resume preserve score and balls and reject events while paused', () => {
  const game = createGame();
  assert.equal(pauseGame(game), false);
  assert.equal(resumeGame(game), false);
  launchBall(game);
  addPoints(game, 100);
  assert.equal(pauseGame(game), true);
  assert.equal(pauseGame(game), false);
  assert.equal(launchBall(game), false);
  assert.equal(loseBall(game), false);
  addPoints(game, 100);
  assert.deepEqual(game, { phase: 'paused', ballsLeft: 3, score: 100 });
  assert.equal(resumeGame(game), true);
  assert.equal(resumeGame(game), false);
  assert.deepEqual(game, { phase: 'in-play', ballsLeft: 3, score: 100 });
  assert.equal(loseBall(game), true);
  assert.equal(pauseGame(game), false);
});
