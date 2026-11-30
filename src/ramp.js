const knots = [
  [242, 350], [259, 311], [270, 254], [271, 185], [263, 143],
  [245, 117], [220, 103], [185, 95], [149, 96], [113, 106],
  [89, 127], [76, 153], [64, 182], [54, 210], [54, 234], [60, 254], [76, 275],
];
const samplesPerCurve = 7;
const pointsPerLight = 100;
const rideSpeed = 330;
const entranceWidth = 58;
const trackWidth = 20;

function interpolate(a, b, c, d, t) {
  return 0.5 * ((2 * b) + (c - a) * t
    + (2 * a - 5 * b + 4 * c - d) * t * t
    + (3 * b - a - 3 * c + d) * t * t * t);
}

function makeTrack() {
  const path = [{ x: knots[0][0], y: knots[0][1], distance: 0 }];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[Math.max(0, i - 1)], b = knots[i];
    const c = knots[i + 1], d = knots[Math.min(knots.length - 1, i + 2)];
    for (let n = 1; n <= samplesPerCurve; n++) {
      const t = n / samplesPerCurve;
      const x = interpolate(a[0], b[0], c[0], d[0], t);
      const y = interpolate(a[1], b[1], c[1], d[1], t);
      const previous = path.at(-1);
      const distance = previous.distance + Math.hypot(x - previous.x, y - previous.y);
      path.push({ x, y, distance });
    }
  }
  return path;
}

const path = makeTrack();
export const ramp = {
  path,
  entry: path[0],
  entranceWidth,
  trackWidth,
  lights: [5, 6, 7, 8, 9].map(i => path[i * samplesPerCurve]),
  exit: path.at(-1),
  pointsPerLight,
};

export function enterRamp(ball, previous) {
  const { entry } = ramp;
  if (ball.vy >= 0 || previous.y <= entry.y || ball.y > entry.y) return null;
  const fraction = (previous.y - entry.y) / (previous.y - ball.y);
  const entryX = previous.x + (ball.x - previous.x) * fraction;
  if (Math.abs(entryX - entry.x) + ball.radius > entranceWidth / 2) return null;

  ball.x = entry.x;
  ball.y = entry.y;
  ball.vx = 0;
  ball.vy = 0;
  return { distance: 0, lit: 0 };
}

export function advanceRamp(ball, ride, dt) {
  ride.distance = Math.min(ramp.exit.distance, ride.distance + rideSpeed * dt);
  const after = path.findIndex(point => point.distance >= ride.distance);
  if (after > 0) {
    const a = path[after - 1], b = path[after];
    const t = (ride.distance - a.distance) / (b.distance - a.distance);
    ball.x = a.x + (b.x - a.x) * t;
    ball.y = a.y + (b.y - a.y) * t;
  }

  // Move the light cursor forward only. Each lamp can pay once per ride.
  const previous = ride.lit;
  while (ride.lit < ramp.lights.length && ride.distance >= ramp.lights[ride.lit].distance) {
    ride.lit++;
  }

  const done = ride.distance >= ramp.exit.distance;
  if (done) {
    ball.vx = 118;
    ball.vy = 190;
  }
  return { done, points: (ride.lit - previous) * pointsPerLight };
}

export function drawRamp(ctx, lit) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ramp.entry.x, ramp.entry.y);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
  ctx.strokeStyle = '#697eac';
  ctx.lineWidth = trackWidth;
  ctx.stroke();
  ctx.strokeStyle = '#223455';
  ctx.lineWidth = 15;
  ctx.stroke();

  // Dashed gate matches the width of the catchable entrance.
  ctx.strokeStyle = '#9ed6ef';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(ramp.entry.x - entranceWidth / 2, ramp.entry.y);
  ctx.lineTo(ramp.entry.x + entranceWidth / 2, ramp.entry.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(235, 367);
  ctx.lineTo(243, 354);
  ctx.lineTo(249, 369);
  ctx.stroke();

  for (const [i, light] of ramp.lights.entries()) {
    const on = i < lit;
    ctx.beginPath();
    ctx.arc(light.x, light.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? '#fff080' : '#455471';
    ctx.fill();
    ctx.strokeStyle = on ? '#fffce0' : '#b8c0d1';
    ctx.lineWidth = on ? 2.5 : 1.7;
    ctx.stroke();
  }
  ctx.restore();
}
