export function makeDrainGuides(bounds, drain) {
  const rise = 32;
  return [
    { outer: { x: bounds.left, y: bounds.bottom - rise }, inner: { x: drain.left, y: bounds.bottom } },
    { outer: { x: bounds.right, y: bounds.bottom - rise }, inner: { x: drain.right, y: bounds.bottom } },
  ];
}

export function drawDrainGuides(ctx, guides) {
  ctx.save();
  for (const { outer, inner } of guides) {
    ctx.beginPath();
    ctx.moveTo(outer.x, outer.y);
    ctx.lineTo(inner.x, inner.y);
    ctx.lineTo(outer.x, inner.y);
    ctx.closePath();
    ctx.fillStyle = '#264559';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(outer.x, outer.y);
    ctx.lineTo(inner.x, inner.y);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#84c4da';
    ctx.stroke();
  }
  ctx.restore();
}

export const orbitalLaunch = { x: 192.5, y: 114, vx: 0, vy: 0, radius: 9 };

export const planets = [
  { x: 84, y: 215, radius: 12, restitution: 0.95, points: 50, color: '#91b7ff', shade: '#3559a6' },
  { x: 150, y: 172, radius: 11, restitution: 0.95, points: 50, color: '#ba9cff', shade: '#674095', ring: true },
  { x: 220, y: 235, radius: 13, restitution: 0.95, points: 50, color: '#ffc086', shade: '#a64648' },
];

export const pads = [
  { name: 'Luna', x: 65, y: 51, entryY: 71, width: 62, points: 250, releaseVX: 75 },
  { name: 'Deep Space', x: 150, y: 51, entryY: 71, width: 62, points: 750, releaseVX: 75 },
  { name: 'Titan', x: 235, y: 51, entryY: 71, width: 62, points: 500, releaseVX: -75 },
];

const stars = [
  [98,112], [187,103], [258,121], [38,133], [125,169], [199,154],
  [62,177], [269,179], [32,250], [143,238], [265,271], [53,282],
  [91,308], [204,310], [48,345], [260,356], [119,366], [184,387],
  [48,416], [263,432], [119,465], [183,465],
];

export function drawStars(ctx) {
  for (const [i, [x, y]] of stars.entries()) {
    ctx.fillStyle = i % 4 === 0 ? '#6375a8' : '#374676';
    ctx.fillRect(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
  }
}

export function drawPads(ctx, activePads) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.lineWidth = 3;
  for (const pad of pads) {
    const left = pad.x - pad.width / 2;
    const right = pad.x + pad.width / 2;
    const active = activePads.includes(pad);
    ctx.fillStyle = active ? '#345974' : '#182547';
    ctx.fillRect(left, 25, pad.width, pad.entryY - 25);
    ctx.strokeStyle = active ? '#fff0a5' : '#89aecf';
    ctx.beginPath();
    ctx.moveTo(left, pad.entryY);
    ctx.lineTo(left, 25);
    ctx.lineTo(right, 25);
    ctx.lineTo(right, pad.entryY);
    ctx.stroke();
    ctx.fillStyle = '#fff0a5';
    ctx.fillText(String(pad.points), pad.x, 39);
    // A dashed line marks the entry that the physics checks.
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = active ? '#fff0a5' : '#627ca4';
    ctx.beginPath();
    ctx.moveTo(left, pad.entryY);
    ctx.lineTo(right, pad.entryY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawPlanet(ctx, planet, hit, reducedMotion) {
  const { x, y, radius, color, shade, ring } = planet;
  if (ring) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.65, radius * 0.53, -0.32, 0, Math.PI * 2);
    ctx.strokeStyle = '#dfc7ff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(x + radius * 0.35, y + radius * 0.72, radius * 1.23, radius * 0.51, -0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff45';
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.22, y - radius * 0.31, radius * 0.57, radius * 0.22, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (ring) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.65, radius * 0.53, -0.32, 0, Math.PI);
    ctx.strokeStyle = '#dfc7ff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (hit <= 0) return;
  ctx.save();
  ctx.globalAlpha = hit;
  ctx.strokeStyle = '#fff0a5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const spread = reducedMotion ? 0 : (1 - hit) * 12;
  ctx.arc(x, y, radius + 4 + spread, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawBall(ctx, ball) {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f7fbff';
  ctx.fill();
}

export function drawBlackHole(ctx, hole, remaining) {
  const { x, y, radius } = hole;
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ae8cf7';
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.16, radius * 0.65, -0.56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#050714';
  ctx.strokeStyle = remaining > 0 ? '#fff0a5' : '#8067b8';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (remaining > 0) {
    ctx.fillStyle = '#fff0a5';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(remaining)), x, y - radius - 11);
  }
  ctx.restore();
}
