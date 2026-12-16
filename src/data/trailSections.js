// Longer walks contain more native-size terrain, rather than compressing more
// accepted miles into the same small painting. The original destination stays
// at its authored coordinates so the approach and final battle share a place.
import { TRAIL_SECTION_GEOMETRY } from './trailSectionGeometry.js';
import { roundedTrailPath } from './trailPath.js';

export const TRAIL_WORLD_PIXELS_PER_MILE = 6000;
export const TRAIL_SECTION_OVERLAP = 64;
const START_MARGIN = 84;
const ENTRANCE_TAIL = 80;

const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

function centerAt(points, y) {
  for (let i = 1; i < points.length; i += 1) {
    const south = points[i - 1], north = points[i];
    if (y >= north[1]) {
      const amount = (south[1] - y) / (south[1] - north[1]);
      return south[0] + (north[0] - south[0]) * amount;
    }
  }
  return points[points.length - 1][0];
}

export function extendTrailMap(original, trailMiles, routeId) {
  original = { ...original, ...roundedTrailPath(original.points) };
  const desiredLength = Math.max(original.length, trailMiles * TRAIL_WORLD_PIXELS_PER_MILE);
  const terminal = { id: 'destination', kind: 'terminal', group: original.group,
    top: 0, width: original.width, height: original.height,
    mirror: original.mirror, blendSouth: 0 };
  const sections = [terminal];
  if (desiredLength <= original.length) return { ...original, sections,
    entrancePoints: [original.start, { x: original.start.x, y: Math.min(original.height - 4, original.start.y + ENTRANCE_TAIL) }],
  };

  const native = TRAIL_SECTION_GEOMETRY[original.group] || TRAIL_SECTION_GEOMETRY.forest;
  const source = { ...native, points: roundedTrailPath(native.points.map(([x, y]) => ({ x, y }))).points.map(({ x, y }) => [x, y]) };
  const sourceScale = original.width / source.width;
  const height = source.height * sourceScale;
  const stride = height - TRAIL_SECTION_OVERLAP;
  // Build outward from the fixed clearing. Keep a short real road behind the
  // playable start so the follower can enter in line even on a broad bend.
  const terrainLength = desiredLength + ENTRANCE_TAIL;
  const northToSouth = original.points.slice().reverse();
  let walked = original.length;
  let complete = false;
  for (let index = 0; !complete; index += 1) {
    const top = original.height - TRAIL_SECTION_OVERLAP + index * stride;
    const mirror = original.mirror !== (index % 2 === 1);
    const plane = { id: 'middle-' + index, kind: 'middle', group: original.group,
      top, width: original.width, height, mirror, blendSouth: 0 };
    sections[sections.length - 1].blendSouth = TRAIL_SECTION_OVERLAP;
    sections.push(plane);
    const northY = northToSouth[northToSouth.length - 1].y;
    const southY = top + height - TRAIL_SECTION_OVERLAP / 2;
    const pointAt = ([x, y]) => ({
      x: mirror ? original.width - x * sourceScale : x * sourceScale,
      y: top + y * sourceScale,
    });
    // The new bank bends south below the tent. Retrace the actual path under
    // the party before measuring its arc, including the follower's approach.
    const trace = routeId === 'maple' && original.group === 'forest' && index === 2
      ? roundedTrailPath(native.points.map(([x,y]) => ({
          x, y: y + ({640:6,680:12,720:20,760:23,800:24,840:24,880:21,920:16,960:10,1000:5}[y] || 0)
        }))).points.map(({x,y})=>[x,y]) : source.points;
    const candidates = trace.slice().reverse().map(pointAt)
      .filter(({ y }) => y > northY && y < southY);
    candidates.push(pointAt([centerAt(source.points, (southY - top) / sourceScale), (southY - top) / sourceScale]));
    for (const point of candidates) {
      const previous = northToSouth[northToSouth.length - 1];
      const length = distance(previous, point);
      if (walked + length >= terrainLength) {
        const amount = (terrainLength - walked) / length;
        if (amount > 1e-10) northToSouth.push({
          x: previous.x + (point.x - previous.x) * amount,
          y: previous.y + (point.y - previous.y) * amount,
        });
        complete = true;
        break;
      }
      northToSouth.push(point);
      walked += length;
    }
  }
  let split = 1, fromClearing = 0;
  while (split < northToSouth.length - 1 && fromClearing + distance(northToSouth[split - 1], northToSouth[split]) < desiredLength) {
    fromClearing += distance(northToSouth[split - 1], northToSouth[split]);
    split += 1;
  }
  const before = northToSouth[split - 1], after = northToSouth[split];
  const amount = (desiredLength - fromClearing) / distance(before, after);
  const start = { x: before.x + (after.x - before.x) * amount,
    y: before.y + (after.y - before.y) * amount };
  const points = [...northToSouth.slice(0, split), start].reverse();
  const entrancePoints = [start, ...northToSouth.slice(split).filter((point) => distance(point, start) > 1e-7)];
  const distances = [0];
  for (let i = 1; i < points.length; i += 1) distances.push(distances[i - 1] + distance(points[i - 1], points[i]));
  const last = sections[sections.length - 1];
  return { ...original, points, distances, sections, entrancePoints, start: points[0],
    length: distances[distances.length - 1],
    height: Math.min(last.top + last.height, Math.max(original.height, points[0].y + START_MARGIN)),
  };
}

// Draw only the nearby native-size planes. A 36-mile route does not create a
// giant raster or dozens of offscreen image views. South is drawn first so the
// north plane can blend its ground-only collar into the next section.
export function visibleTrailSections(layout, frame, overscan = 96) {
  const north = frame.cameraY - Math.max(0, overscan);
  const south = frame.cameraY + layout.viewWorldHeight + Math.max(0, overscan);
  return layout.map.sections.filter(({ top, height }) => top < south && top + height > north).slice().reverse();
}
