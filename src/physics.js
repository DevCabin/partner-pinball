// Advance one fixed step. Mutates the ball's position and velocity.
export function stepBall(ball, dt, { bounds, gravity, restitution }) {
  ball.vy += gravity * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  const left = bounds.left + ball.radius;
  const right = bounds.right - ball.radius;
  const top = bounds.top + ball.radius;
  const bottom = bounds.bottom - ball.radius;

  if (ball.x <= left) {
    ball.x = left;
    if (ball.vx < 0) ball.vx = -ball.vx * restitution;
  } else if (ball.x >= right) {
    ball.x = right;
    if (ball.vx > 0) ball.vx = -ball.vx * restitution;
  }

  if (ball.y <= top) {
    ball.y = top;
    if (ball.vy < 0) ball.vy = -ball.vy * restitution;
  } else if (ball.y >= bottom) {
    ball.y = bottom;
    if (ball.vy > 0) {
      const bounce = -ball.vy * restitution;
      // A tiny bounce would otherwise jitter against gravity at the floor.
      ball.vy = bounce < -20 ? bounce : 0;
    }
  }
}
