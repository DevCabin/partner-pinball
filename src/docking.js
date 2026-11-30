const dockSeconds = 0.36;

export function enterDock(ball, previous, pads) {
  // Count an upward crossing of a slot's mouth, never a nearby pass.
  if (ball.vy >= 0) return null;
  for (const pad of pads) {
    if (previous.y <= pad.entryY || ball.y > pad.entryY) continue;
    const fraction = (previous.y - pad.entryY) / (previous.y - ball.y);
    const crossingX = previous.x + (ball.x - previous.x) * fraction;
    if (Math.abs(crossingX - pad.x) + ball.radius > pad.width / 2) continue;

    const dock = { pad, fromX: ball.x, fromY: ball.y, elapsed: 0 };
    ball.vx = 0;
    ball.vy = 0;
    return dock;
  }
  return null;
}

export function advanceDock(ball, dock, dt) {
  dock.elapsed += dt;
  const progress = Math.min(1, dock.elapsed / dockSeconds);
  const glide = progress * progress * (3 - 2 * progress);
  ball.x = dock.fromX + (dock.pad.x - dock.fromX) * glide;
  ball.y = dock.fromY + (dock.pad.y - dock.fromY) * glide;

  if (progress < 1) return false;
  // A slight sideways release keeps the ship from bouncing back into the same dock.
  ball.vx = dock.pad.releaseVX;
  ball.vy = 132;
  return true;
}
