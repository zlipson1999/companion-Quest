// Rasterize the articulated body on the same small grid as the sprite art.
// A path contains only horizontal spans of square pixels on every platform.
export const EXERCISE_PIXELS_PER_TILE = 32;

function insidePolygon(points, x, y) {
  let inside = false;
  for (let i = 0, prev = points.length - 1; i < points.length; prev = i, i += 1) {
    const [ax, ay] = points[prev], [bx, by] = points[i];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

function strokeSegments(points, closed) {
  return (closed ? points : points.slice(1)).map((end, i) => {
    const [x, y] = points[closed ? (i + points.length - 1) % points.length : i];
    const dx = end[0] - x, dy = end[1] - y;
    return { x, y, dx, dy, lengthSquared: dx * dx + dy * dy };
  });
}

function withinStroke(segments, x, y, radiusSquared) {
  return segments.some((segment) => {
    const { x: startX, y: startY, dx, dy, lengthSquared } = segment;
    const along = lengthSquared ? ((x - startX) * dx + (y - startY) * dy) / lengthSquared : 0;
    const t = Math.min(1, Math.max(0, along));
    return (x - startX - t * dx) ** 2 + (y - startY - t * dy) ** 2 <= radiusSquared;
  });
}

export function exercisePixelPath(vertices, { fill = false, strokeWidth = 0, closed = false } = {}) {
  const scale = EXERCISE_PIXELS_PER_TILE;
  const points = vertices.map(([x, y]) => [Math.round(x * scale), Math.round(y * scale)]);
  const radius = strokeWidth * scale / 2;
  const edges = strokeWidth ? strokeSegments(points, closed) : [];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const left = Math.floor(Math.min(...xs) - radius), right = Math.ceil(Math.max(...xs) + radius);
  const top = Math.floor(Math.min(...ys) - radius), bottom = Math.ceil(Math.max(...ys) + radius);
  const spans = [];
  for (let y = top; y < bottom; y += 1) {
    let start = null;
    for (let x = left; x <= right; x += 1) {
      const px = x + 0.5, py = y + 0.5;
      const covered = x < right && ((fill && insidePolygon(points, px, py))
        || withinStroke(edges, px, py, radius * radius));
      if (covered && start === null) start = x;
      if (!covered && start !== null) {
        const width = x - start;
        spans.push(`M${start} ${y}h${width}v1h-${width}z`);
        start = null;
      }
    }
  }
  return spans.join('');
}
