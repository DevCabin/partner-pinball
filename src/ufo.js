import { makeTrack, pointAtDistance } from './track.js';

export const ufoPath = makeTrack([
  [14, 223], [42, 229], [71, 247], [103, 239],
  [124, 210], [151, 202], [177, 215], [199, 206],
  [224, 199], [247, 210], [267, 237], [286, 246],
]);

export const ufoRules = {
  spawnAfter: 10,
  speed: 37,
  regularBeforeBoss: 3,
  explosionSeconds: 0.42,
  regular: { hits: 1, points: 500, halfWidth: 14, halfHeight: 8 },
  boss: { hits: 2, points: 750, halfWidth: 20, halfHeight: 11 },
};

const start = ufoPath[0];
const flightLength = ufoPath.at(-1).distance;

export function createUfo() {
  return {
    phase: 'waiting', age: 0, wave: 0, kind: 'regular', hitsLeft: 1,
    distance: 0, x: start.x, y: start.y, burst: 0, damageTime: 0, contacts: new Set(),
  };
}

function waitForNext(ufo) {
  ufo.phase = 'waiting';
  ufo.age = 0;
  ufo.wave = (ufo.wave + 1) % (ufoRules.regularBeforeBoss + 1);
  ufo.contacts.clear();
}

function overlaps(ball, ufo, profile) {
  const x = (ball.x - ufo.x) / (profile.halfWidth + ball.radius);
  const y = (ball.y - ufo.y) / (profile.halfHeight + ball.radius);
  return x * x + y * y <= 1;
}

export function stepUfo(ufo, balls, dt) {
  if (ufo.phase === 'exploding') {
    ufo.burst = Math.max(0, ufo.burst - dt);
    if (ufo.burst === 0) waitForNext(ufo);
    return null;
  }

  if (ufo.phase === 'waiting') {
    ufo.age += dt;
    if (ufo.age <= ufoRules.spawnAfter + 1e-9) return null;
    ufo.kind = ufo.wave === ufoRules.regularBeforeBoss ? 'boss' : 'regular';
    ufo.hitsLeft = ufoRules[ufo.kind].hits;
    ufo.damageTime = 0;
    ufo.distance = 0;
    ufo.x = start.x;
    ufo.y = start.y;
    ufo.phase = 'flying';
    return { type: ufo.kind === 'boss' ? 'ufo-boss-entered' : 'ufo-entered' };
  }

  const profile = ufoRules[ufo.kind];
  ufo.damageTime = Math.max(0, ufo.damageTime - dt);
  ufo.distance = Math.min(flightLength, ufo.distance + ufoRules.speed * dt);
  const point = pointAtDistance(ufoPath, ufo.distance);
  ufo.x = point.x;
  ufo.y = point.y;

  const contacts = new Set(balls.filter(ball => overlaps(ball, ufo, profile)));
  let newHits = 0;
  for (const ball of contacts) {
    if (!ufo.contacts.has(ball)) newHits++;
  }
  ufo.contacts = contacts;

  if (newHits) {
    ufo.hitsLeft = Math.max(0, ufo.hitsLeft - newHits);
    if (ufo.hitsLeft === 0) {
      ufo.phase = 'exploding';
      ufo.burst = ufoRules.explosionSeconds;
      return { type: ufo.kind === 'boss' ? 'ufo-boss-hit' : 'ufo-hit', points: profile.points };
    }
    ufo.damageTime = 0.16;
    if (ufo.distance < flightLength) return { type: 'ufo-boss-damaged' };
  }

  if (ufo.distance >= flightLength) waitForNext(ufo);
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
  const boss = ufo.kind === 'boss';
  const width = ufoRules[ufo.kind].halfWidth;
  const scale = width / ufoRules.regular.halfWidth;
  ctx.save();
  if (ufo.phase === 'exploding') {
    const remaining = ufo.burst / ufoRules.explosionSeconds;
    const radius = (reducedMotion ? 12 : 8 + (1 - remaining) * 23) * scale;
    ctx.globalAlpha = remaining;
    ctx.strokeStyle = boss ? '#ff9a8c' : '#fff19d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (!reducedMotion) {
      ctx.fillStyle = boss ? '#ff6765' : '#83f6e9';
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const px = x + Math.cos(angle) * (radius + 4);
        const py = y + Math.sin(angle) * (radius + 4);
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(x, y - 3 * scale, 7 * scale, 6 * scale, 0, 0, 2 * Math.PI);
    ctx.fillStyle = boss ? '#ffc2ca' : '#a8fbf3';
    ctx.fill();
    ctx.strokeStyle = boss ? '#692c45' : '#163748';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(x, y + 1, width, 4.5 * scale, 0, 0, 2 * Math.PI);
    ctx.fillStyle = boss ? (ufo.damageTime > 0 ? '#ef6979' : '#bf3049') : '#5479a6';
    ctx.fill();
    ctx.strokeStyle = boss ? '#ffadb9' : '#c0efff';
    ctx.stroke();

    const lamps = boss ? [-6, 6] : [-7, 0, 7];
    for (const [i, offset] of lamps.entries()) {
      ctx.fillStyle = boss && i >= ufo.hitsLeft ? '#713349' : '#ffe88e';
      ctx.beginPath();
      ctx.arc(x + offset, y + 1, boss ? 1.9 : 1.35, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}
