export const blackHole = { x: 43, y: 151, radius: 18, holdSeconds: 2, penalty: 300 };

export function createBlackHoleState() {
  return { remaining: 0, cooldown: 0 };
}

export function enterBlackHole(ball, state, dt, hole = blackHole) {
  state.cooldown = Math.max(0, state.cooldown - dt);
  if (state.remaining > 0 || state.cooldown > 0) return false;
  // The center must pass over the opening. A graze on the rim isn't a catch.
  if (Math.hypot(ball.x - hole.x, ball.y - hole.y) > hole.radius) return false;

  ball.x = hole.x;
  ball.y = hole.y;
  ball.vx = 0;
  ball.vy = 0;
  state.remaining = hole.holdSeconds;
  return true;
}

export function advanceBlackHole(ball, state, dt, hole = blackHole) {
  if (state.remaining <= 0) return false;
  state.remaining = Math.max(0, state.remaining - dt);
  if (state.remaining > 1e-9) return false;

  state.remaining = 0;
  state.cooldown = 0.45;
  // Start just outside the rim and aim away from the left wall.
  ball.x = hole.x + hole.radius + ball.radius + 1;
  ball.y = hole.y;
  ball.vx = 220;
  ball.vy = -90;
  return true;
}
