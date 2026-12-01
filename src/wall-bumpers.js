// Three shared vertices are used for both the drawing and the collision.
export function makeWallBumpers(bounds) {
  const y = 362, width = 18, rise = 14, tail = 11;
  return [bounds.left, bounds.right].map((x, index) => {
    const side = index === 0 ? 1 : -1;
    const top = { x, y };
    const tip = { x: x + side * width, y: y + rise };
    const bottom = { x, y: y + rise + tail };
    const faces = [top, bottom].map(base => {
      const dx = tip.x - base.x, dy = tip.y - base.y;
      const length = Math.hypot(dx, dy);
      return { base, dx, dy, length, nx: side * Math.abs(dy) / length, ny: -Math.abs(dx) * Math.sign(dy) / length };
    });
    return { top, tip, bottom, side, faces };
  });
}

export function resolveWallBumper(ball, { top, tip, bottom, side, faces }) {
  const inward = (ball.x - top.x) * side;
  if (inward < 0 || inward > Math.abs(tip.x - top.x) + ball.radius ||
      ball.y < top.y - ball.radius || ball.y > bottom.y + ball.radius) return false;

  const [upper, lower] = faces;
  const signed = ({ base, nx, ny }) => (ball.x - base.x) * nx + (ball.y - base.y) * ny;
  const above = signed(upper), below = signed(lower);
  let nx, ny, distance;
  if (above <= 0 && below <= 0) {
    // A center just inside the triangle goes out through the nearest exposed face.
    // The attached wall is not a playable third face.
    const face = above >= below ? upper : lower;
    ({ nx, ny } = face);
    distance = Math.max(above, below);
  } else {
    let nearest = Infinity;
    for (const face of faces) {
      const { base, dx, dy, length } = face;
      const t = Math.max(0, Math.min(1, ((ball.x - base.x) * dx + (ball.y - base.y) * dy) / (length * length)));
      const offsetX = ball.x - (base.x + t * dx);
      const offsetY = ball.y - (base.y + t * dy);
      const gap = Math.hypot(offsetX, offsetY);
      if (gap >= nearest) continue;
      nearest = gap;
      nx = gap ? offsetX / gap : face.nx;
      ny = gap ? offsetY / gap : face.ny;
    }
    distance = nearest;
  }
  if (distance >= ball.radius) return false;

  const overlap = ball.radius - distance;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  // Reverse only the speed into the face; keep the motion along the face.
  const normalSpeed = ball.vx * nx + ball.vy * ny;
  if (normalSpeed >= 0) return false;
  const restitution = 0.8;
  ball.vx -= (1 + restitution) * normalSpeed * nx;
  ball.vy -= (1 + restitution) * normalSpeed * ny;
  return true;
}

export function drawWallBumper(ctx, { top, tip, bottom }, hit) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.closePath();
  ctx.fillStyle = hit ? '#63846d' : '#214957';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = hit ? '#fff0a5' : '#92e4da';
  ctx.stroke();
  ctx.restore();
}
