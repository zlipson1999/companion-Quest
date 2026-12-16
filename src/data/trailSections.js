// Longer walks contain more native-size terrain, rather than compressing more
// accepted miles into the same small painting. The original destination stays
// at its authored coordinates so the approach and final battle share a place.
import { TRAIL_SECTION_GEOMETRY } from './trailSectionGeometry.js';
import { landmarks, waysideRow, waysideRows } from './waysides.js';
import { roundedTrailPath } from './trailPath.js';
import { landscapeChapter } from './trailItineraries.js';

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

// The wayside bend contains the entire camp, dock, cart and log. Its
// southern bank is slightly lower than the original forest road.
const bank = {640:6,680:12,720:20,760:23,800:24,840:24,880:21,920:16,960:10,1000:5};
const bend = roundedTrailPath(TRAIL_SECTION_GEOMETRY.forest.points.map(([x,y]) =>
  ({ x, y: y + (bank[y] || 0) }))).points.map(({x,y}) => [x,y]);

// Measure down from the centre of the 64 px overlap, stopping at the
// camp contact on the painted bank, then allow 0.05 mi for the walk in.
function approachLength() {
  const campY = 847;
  const road = bend.filter(([, y]) => y < campY).reverse();
  road.push([centerAt(bend, campY), campY]);
  let length = landmarks.tent.miles * TRAIL_WORLD_PIXELS_PER_MILE - TRAIL_SECTION_OVERLAP / 2;
  for (let i = 1; i < road.length; i++) {
    length += Math.hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]);
  }
  return length;
}
const BEND_APPROACH = approachLength();

// The last straight 32 px at each end join under the overlap. Reserve the
// first regional plane next to the clearing, then fit whole bends between
// that plane and the trailhead. Zoom evenly in both axes around the road.
// Distance is still measured along the actual curve, including the joins.
function fitBends(remaining, routeId, group) {
  const arc = remaining - BEND_APPROACH;
  let count=0, length=0;
  const chapters=[];
  while(true){
    const chapter=landscapeChapter(routeId,count,group);
    const geometry=TRAIL_SECTION_GEOMETRY[chapter.group];
    const curve=roundedTrailPath(geometry.points.map(([x,y])=>({x,y})));
    const next=length+curve.length;
    if(next-(count+1)*TRAIL_SECTION_OVERLAP>arc+1e-9)break;
    chapters.push({...chapter,geometry,curve});
    length=next;count++;
  }
  if (count < 1) return null;
  const scale = (arc + count*TRAIL_SECTION_OVERLAP) / length;
  return scale > 1.25 ? null : { count, scale,chapters };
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
  const curve = roundedTrailPath(native.points.map(([x, y]) => ({ x, y })));
  const source = curve.points.map(({ x, y }) => [x, y]);
  const row = waysideRows[waysideRow(original.group)];
  let fit;
  // Build outward from the fixed clearing. Keep a short real road behind the
  // playable start so the follower can enter in line even on a broad bend.
  const terrainLength = desiredLength + ENTRANCE_TAIL;
  const northToSouth = original.points.slice().reverse();
  let walked = original.length;
  let complete = false;
  for (let index = 0; !complete; index += 1) {
    // Preserve the original short Maple walk and its northern sun gate.
    if (index === 1 && trailMiles >= 2 && routeId !== 'maple') {
      fit = fitBends(desiredLength - walked,routeId,original.group);
    }
    const entry = !!fit && index === fit.count + 1;
    const maple = routeId === 'maple' && original.group === 'forest' && index === 2;
    const chapter=fit&&!entry?fit.chapters[index-1]:null;
    const terrain=chapter?.geometry||native;
    const sourceScale = fit && !entry ? fit.scale : 1;
    const width = terrain.width * sourceScale, height = terrain.height * sourceScale;
    const previousPlane = sections[sections.length - 1];
    const top = previousPlane.top + previousPlane.height - TRAIL_SECTION_OVERLAP;
    const mirror = entry ? original.mirror : original.mirror !== (index % 2 === 1);
    const plane = { id: entry ? 'entry-' + row : 'middle-' + index,
      kind: 'middle', group: chapter?.group||original.group, chapter:chapter?.label,
      top, width, height, mirror, blendSouth: 0 };
    previousPlane.blendSouth = TRAIL_SECTION_OVERLAP;
    sections.push(plane);
    const northY = northToSouth[northToSouth.length - 1].y;
    const southY = top + height - TRAIL_SECTION_OVERLAP / 2;
    const pointAt = ([x, y]) => ({
      x: original.width / 2 + (mirror ? terrain.width / 2 - x : x - terrain.width / 2) * sourceScale,
      y: top + y * sourceScale,
    });
    const trace = entry || maple ? bend : chapter ? chapter.curve.points.map(({x,y})=>[x,y]) : source;
    const candidates = trace.slice().reverse().map(pointAt)
      .filter(({ y }) => y > northY && y < southY);
    candidates.push(pointAt([centerAt(trace, (southY - top) / sourceScale), (southY - top) / sourceScale]));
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
  return { ...original, points, distances, sections, entrancePoints, wayside: !!fit, start: points[0],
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
