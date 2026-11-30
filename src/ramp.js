import { makeTrack, pointAtDistance } from './track.js';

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

const path = makeTrack(knots, samplesPerCurve);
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
  const point = pointAtDistance(path, ride.distance);
  ball.x = point.x;
  ball.y = point.y;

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
