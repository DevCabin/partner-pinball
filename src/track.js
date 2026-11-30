function interpolate(a, b, c, d, t) {
  return 0.5 * ((2 * b) + (c - a) * t
    + (2 * a - 5 * b + 4 * c - d) * t * t
    + (3 * b - a - 3 * c + d) * t * t * t);
}

export function makeTrack(knots, samplesPerCurve = 7) {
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

export function pointAtDistance(path, distance) {
  if (distance <= 0) return path[0];
  const after = path.findIndex(point => point.distance >= distance);
  if (after < 0) return path.at(-1);
  const a = path[after - 1], b = path[after];
  const t = (distance - a.distance) / (b.distance - a.distance);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
