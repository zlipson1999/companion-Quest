// Round a traced road's corners without inventing a shortcut across its bank.
// Each quadratic replaces at most sixteen pixels on either side of a waypoint;
// its centre stays within four pixels of the original painted-road trace.
export const TRAIL_CORNER_TRIM = 16;
export const TRAIL_CORNER_CLEARANCE = 4;
const length = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export function roundedTrailPath(trace) {
  const points = [];
  const append = (point) => {
    if (!points.length || length(points[points.length - 1], point) > 1e-8) points.push(point);
  };
  append(trace[0]);
  for (let i = 1; i < trace.length - 1; i += 1) {
    const previous = trace[i - 1], corner = trace[i], next = trace[i + 1];
    const before = length(previous, corner), after = length(corner, next);
    const trim = Math.min(TRAIL_CORNER_TRIM, before * 0.24, after * 0.24);
    if (trim < 0.01) { append(corner); continue; }
    const entry = { x: corner.x + (previous.x - corner.x) * trim / before,
      y: corner.y + (previous.y - corner.y) * trim / before };
    const exit = { x: corner.x + (next.x - corner.x) * trim / after,
      y: corner.y + (next.y - corner.y) * trim / after };
    append(entry);
    const samples = Math.max(2, Math.ceil(trim * 2));
    for (let step = 1; step <= samples; step += 1) {
      const t = step / samples, rest = 1 - t;
      append({ x: rest * rest * entry.x + 2 * rest * t * corner.x + t * t * exit.x,
        y: rest * rest * entry.y + 2 * rest * t * corner.y + t * t * exit.y });
    }
  }
  append(trace[trace.length - 1]);
  const distances = [0];
  for (let i = 1; i < points.length; i += 1) distances.push(distances[i - 1] + length(points[i - 1], points[i]));
  return { points, distances, length: distances[distances.length - 1] };
}
