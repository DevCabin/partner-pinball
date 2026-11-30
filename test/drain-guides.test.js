import assert from 'node:assert/strict';
import test from 'node:test';
import { stepBall } from '../src/physics.js';
import { makeDrainGuides } from '../src/orbital-table.js';

const bounds = { left: 14, right: 286, top: 14, bottom: 486 };
const drain = { left: 102, right: 198 };
const guides = makeDrainGuides(bounds, drain);
const settings = { bounds, drain, guides, gravity: 560, restitution: 0.78 };

test('both wedges roll the ball away from the corner and into the opening', () => {
  for (const [x, direction] of [[25, 1], [65, 1], [96, 1], [204, -1], [235, -1], [275, -1]]) {
    const ball = { x, y: 438, vx: 0, vy: 0, radius: 9 };
    let entered = false;
    for (let tick = 0; tick < 240; tick++) {
      const previousY = ball.y;
      stepBall(ball, 1 / 120, settings);
      if (!entered && previousY < bounds.bottom && ball.y >= bounds.bottom) {
        assert(ball.x >= drain.left + ball.radius && ball.x <= drain.right - ball.radius);
        assert((ball.x - x) * direction > 0);
        assert(ball.vx * direction > 0);
        entered = true;
      }
      if (ball.y - ball.radius >= 500) break;
    }
    assert(entered && ball.y - ball.radius >= 500, JSON.stringify(ball));
  }
});

test('a clean center drop does not touch either guide', () => {
  const ball = { x: 150, y: 463, vx: 0, vy: 250, radius: 9 };
  for (let tick = 0; tick < 30; tick++) stepBall(ball, 1 / 120, settings);
  assert.equal(ball.x, 150);
  assert.equal(ball.vx, 0);
  assert(ball.y - ball.radius > 500);
});
