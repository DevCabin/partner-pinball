const pressSeconds = 0.075;
const releaseSeconds = 0.115;
const restitution = 0.55;
const maxBallSpeed = 900;

export function makeFlipper(x, side) {
  return { x, y: 421, side, length: 64, radius: 8, travel: 0, angularVelocity: 0 };
}

export function advanceFlipper(flipper, held, dt) {
  const next = held
    ? Math.min(1, flipper.travel + dt / pressSeconds)
    : Math.max(0, flipper.travel - dt / releaseSeconds);
  flipper.angularVelocity = flipper.side * (-0.44 - 0.38) * (next - flipper.travel) / dt;
  flipper.travel = next;
}

export function flipperTip(flipper) {
  const angle = 0.38 + (-0.44 - 0.38) * flipper.travel;
  return {
    x: flipper.x + flipper.side * flipper.length * Math.cos(angle),
    y: flipper.y + flipper.length * Math.sin(angle),
  };
}

export function resolveFlipper(ball, flipper) {
  const tip = flipperTip(flipper);
  const segmentX = tip.x - flipper.x;
  const segmentY = tip.y - flipper.y;
  // Project onto the shaft and clamp to its endpoints.
  const along = ((ball.x - flipper.x) * segmentX + (ball.y - flipper.y) * segmentY)
    / (flipper.length * flipper.length);
  const t = Math.max(0, Math.min(1, along));
  const armX = segmentX * t;
  const armY = segmentY * t;
  const pointX = flipper.x + armX;
  const pointY = flipper.y + armY;

  const dx = ball.x - pointX;
  const dy = ball.y - pointY;
  const distance = Math.hypot(dx, dy);
  const reach = flipper.radius + ball.radius;
  if (distance > reach) return false;

  const nx = distance ? dx / distance : 0;
  const ny = distance ? dy / distance : -1;
  ball.x = pointX + nx * reach;
  ball.y = pointY + ny * reach;

  // A rotating shaft moves faster farther from the pivot.
  const surfaceVX = -flipper.angularVelocity * armY;
  const surfaceVY = flipper.angularVelocity * armX;
  const normalSpeed = (ball.vx - surfaceVX) * nx + (ball.vy - surfaceVY) * ny;
  if (normalSpeed >= 0) return false;

  ball.vx -= (1 + restitution) * normalSpeed * nx;
  ball.vy -= (1 + restitution) * normalSpeed * ny;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > maxBallSpeed) {
    ball.vx *= maxBallSpeed / speed;
    ball.vy *= maxBallSpeed / speed;
  }
  return true;
}
