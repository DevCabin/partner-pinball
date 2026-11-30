// Advance one fixed step. Mutates the ball's position and velocity.
export function stepBall(ball, dt, { bounds, drain, gravity, restitution }) {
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
    if (drain) {
      const fits = ball.x - ball.radius >= drain.left && ball.x + ball.radius <= drain.right;
      // Once the center clears the floor, don't pull the ball back up onto it.
      if (fits || ball.y >= bounds.bottom) return;
    }
    ball.y = bottom;
    if (ball.vy > 0) {
      const bounce = -ball.vy * restitution;
      // A tiny bounce would otherwise jitter against gravity at the floor.
      ball.vy = bounce < -20 ? bounce : 0;
    }
  }
}

// Resolve one circular bumper contact. A hit is an event, not an overlap.
export function resolveBumper(ball, bumper, contact) {
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const distance = Math.hypot(dx, dy);
  const reach = ball.radius + bumper.radius;

  if (distance > reach) {
    // Require a small separation gap before counting a new hit.
    if (distance > reach + 0.5) contact.active = false;
    return null;
  }

  const isNewContact = !contact.active;
  contact.active = true;

  // At coincident centers there is no radial direction. Choose one that
  // opposes the motion, or up if the ball has no velocity.
  const speed = Math.hypot(ball.vx, ball.vy);
  const nx = distance ? dx / distance : speed ? -ball.vx / speed : 0;
  const ny = distance ? dy / distance : speed ? -ball.vy / speed : -1;

  ball.x = bumper.x + nx * reach;
  ball.y = bumper.y + ny * reach;

  const normalSpeed = ball.vx * nx + ball.vy * ny;
  if (normalSpeed >= 0) return null;

  const change = (1 + bumper.restitution) * normalSpeed;
  ball.vx -= change * nx;
  ball.vy -= change * ny;
  return isNewContact ? 'bumper-hit' : null;
}
