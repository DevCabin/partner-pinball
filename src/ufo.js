import { makeTrack, pointAtDistance } from './track.js';

export const ufoPath = makeTrack([
  [14, 223], [42, 229], [71, 247], [103, 239],
  [124, 210], [151, 202], [177, 215], [199, 206],
  [224, 199], [247, 210], [267, 237], [286, 246],
]);

export const ufoRules = {
  spawnAfter: 10,
  speed: 37,
  points: 500,
  halfWidth: 14,
  halfHeight: 8,
  explosionSeconds: 0.42,
};

const flightLength = ufoPath.at(-1).distance;

export function createUfo() {
  return { age: 0, phase: 'waiting', distance: 0, x: ufoPath[0].x, y: ufoPath[0].y, burst: 0 };
}

function overlaps(ball, ufo) {
  const x = (ball.x - ufo.x) / (ufoRules.halfWidth + ball.radius);
  const y = (ball.y - ufo.y) / (ufoRules.halfHeight + ball.radius);
  return x * x + y * y <= 1;
}

export function stepUfo(ufo, balls, dt) {
  if (ufo.phase === 'spent') return null;
  if (ufo.phase === 'exploding') {
    ufo.burst = Math.max(0, ufo.burst - dt);
    if (ufo.burst === 0) ufo.phase = 'spent';
    return null;
  }

  if (ufo.phase === 'waiting') {
    ufo.age += dt;
    if (ufo.age <= ufoRules.spawnAfter + 1e-9) return null;
    ufo.phase = 'flying';
    return { type: 'ufo-entered' };
  }

  ufo.distance = Math.min(flightLength, ufo.distance + ufoRules.speed * dt);
  const point = pointAtDistance(ufoPath, ufo.distance);
  ufo.x = point.x;
  ufo.y = point.y;

  if (balls.some(ball => overlaps(ball, ufo))) {
    ufo.phase = 'exploding';
    ufo.burst = ufoRules.explosionSeconds;
    return { type: 'ufo-hit', points: ufoRules.points };
  }

  if (ufo.distance >= flightLength) ufo.phase = 'spent';
  return null;
}

export function drawUfoPath(ctx) {
  ctx.save();
  ctx.strokeStyle = '#9fc8ee70';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(ufoPath[0].x, ufoPath[0].y);
  for (let i = 1; i < ufoPath.length; i++) ctx.lineTo(ufoPath[i].x, ufoPath[i].y);
  ctx.stroke();
  ctx.restore();
}

export function drawUfo(ctx, ufo, reducedMotion) {
  if (ufo.phase !== 'flying' && ufo.phase !== 'exploding') return;
  const { x, y } = ufo;
  ctx.save();
  if (ufo.phase === 'exploding') {
    const remaining = ufo.burst / ufoRules.explosionSeconds;
    const radius = reducedMotion ? 12 : 8 + (1 - remaining) * 23;
    ctx.globalAlpha = remaining;
    ctx.strokeStyle = '#fff19d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (!reducedMotion) {
      ctx.fillStyle = '#83f6e9';
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const px = x + Math.cos(angle) * (radius + 4);
        const py = y + Math.sin(angle) * (radius + 4);
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 7, 6, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#a8fbf3';
    ctx.fill();
    ctx.strokeStyle = '#163748';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(x, y + 1, ufoRules.halfWidth, 4.5, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#5479a6';
    ctx.fill();
    ctx.strokeStyle = '#c0efff';
    ctx.stroke();
    ctx.fillStyle = '#ffe88e';
    for (const offset of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(x + offset, y + 1, 1.35, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}
