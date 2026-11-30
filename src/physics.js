// Advance one fixed step. Mutates the ball's position and velocity.
export function stepBall(ball, dt, { bounds, drain, guides, gravity, restitution }) {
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
  } else if (guides?.some(guide => resolveDrainGuide(ball, guide))) {
    return;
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

// The slope redirects gravity toward the drain instead of reflecting straight up.
export function resolveDrainGuide(ball, { outer, inner }) {
  const dx = inner.x - outer.x;
  const dy = inner.y - outer.y;
  const length = Math.hypot(dx, dy);
  const along = ((ball.x - outer.x) * dx + (ball.y - outer.y) * dy) / (length * length);
  if (along < 0 || ball.y > inner.y) return false;

  let nx = Math.sign(dx) * dy / length;
  let ny = -Math.abs(dx) / length;
  let distance = (ball.x - outer.x) * nx + (ball.y - outer.y) * ny;

  if (along > 1) {
    // Round the last contact off the tip so the ball can roll into the gap.
    const tipX = ball.x - inner.x;
    const tipY = ball.y - inner.y;
    if (tipX * dx <= 0) return false;
    distance = Math.hypot(tipX, tipY);
    nx = tipX / distance;
    ny = tipY / distance;
  }
  if (distance >= ball.radius || distance < -ball.radius) return false;

  const overlap = ball.radius - distance;
  ball.x += nx * overlap;
  ball.y += ny * overlap;
  const normalSpeed = ball.vx * nx + ball.vy * ny;
  if (normalSpeed < 0) {
    // Softer than the walls: keep the downhill component, not a tall bounce.
    const bounce = normalSpeed < -70 ? 0.12 : 0;
    ball.vx -= (1 + bounce) * normalSpeed * nx;
    ball.vy -= (1 + bounce) * normalSpeed * ny;
  }
  return true;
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
