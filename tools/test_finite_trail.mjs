// Accepted fitness progress chooses a point on the actual painted road. These
// checks cover the finite geometry, shared projection and persistent habitats.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import {
  FINITE_TRAIL, finiteTrailCenterAt, finiteTrailEncounter, finiteTrailFrame,
  finiteTrailLayout, finiteTrailPosition, finiteTrailProject, finiteTrailRoad,
  finiteTrailRoadPoints, finiteTrailTangentAt, finiteTrailWindow,
} from '../src/data/finiteTrail.js';
import { TRAIL_MAP_GEOMETRY, TRAIL_MAP_GROUPS, trailMapGeometryFor } from '../src/data/trailMapGeometry.js';
import { TRAIL_SECTION_GEOMETRY } from '../src/data/trailSectionGeometry.js';
import { TRAIL_SECTION_OVERLAP, TRAIL_WORLD_PIXELS_PER_MILE, visibleTrailSections } from '../src/data/trailSections.js';
import { roundedTrailPath, TRAIL_CORNER_CLEARANCE } from '../src/data/trailPath.js';

const close = (actual, expected, label, tolerance = 1e-7) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} vs ${expected}`);
const viewports = [[360, 320], [390, 600], [768, 640], [1365, 720], [844, 273], [320, 195]];
const groups = Object.keys(TRAIL_MAP_GEOMETRY);
assert.equal(groups.length, 16, 'All sixteen regional identities have complete environments');
const registry = runInNewContext(readFileSync(new URL('../src/data/sceneArt.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\nTRAIL_SCENE_GROUPS;', { require: (path) => path });
for (const [route, group] of Object.entries(registry)) {
  if (group !== 'gym') assert.equal(TRAIL_MAP_GROUPS[route], group, `${route}: geometry and artwork resolve to the same region`);
}
const provenance = JSON.parse(readFileSync(new URL('../assets/handheld-world/trails-v2/provenance.json', import.meta.url), 'utf8'));
assert.equal(provenance.originalPixelsUnchanged, true);
assert.deepEqual(provenance.assets.map(({ key }) => key).sort(), groups.slice().sort());
for (const asset of provenance.assets) {
  const bytes = readFileSync(new URL('../' + asset.destination, import.meta.url));
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(bytes.readUInt32BE(16), 1024);
  assert.equal(bytes.readUInt32BE(20), 1536);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, `${asset.key}: original pixels are preserved`);
}

assert.deepEqual(Object.keys(TRAIL_SECTION_GEOMETRY).sort(), groups.slice().sort(), 'Every destination has matching middle terrain');
for (const group of groups) {
  const entry = JSON.parse(readFileSync(new URL(`../assets/handheld-world/trail-sections-v3/${group}.provenance.json`, import.meta.url)));
  const bytes = readFileSync(new URL('../' + entry.asset, import.meta.url));
  const geometry = TRAIL_SECTION_GEOMETRY[group];
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(bytes.readUInt32BE(16), geometry.width);
  assert.equal(bytes.readUInt32BE(20), geometry.height);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, `${group}: middle terrain retains original generated pixels`);
  assert.deepEqual(geometry.points, entry.pathPoints, `${group}: movement uses the reviewed artwork trace`);
  assert.deepEqual(geometry.points[0], [geometry.width / 2, geometry.height]);
  assert.deepEqual(geometry.points[geometry.points.length - 1], [geometry.width / 2, 0]);
  for (let i = 0; i < geometry.points.length; i += 1) {
    const [x, y] = geometry.points[i];
    assert.ok(x >= 0 && x <= geometry.width && y >= 0 && y <= geometry.height);
    if (i) assert.ok(y < geometry.points[i - 1][1], `${group}: the road never doubles back over itself`);
    if (y <= TRAIL_SECTION_OVERLAP || y >= geometry.height - TRAIL_SECTION_OVERLAP) close(x, geometry.width / 2, `${group}: joins retain one centered road`);
  }
}

let layouts = 0, frames = 0;
for (const group of groups) {
  const routeId = Object.keys(TRAIL_MAP_GROUPS).find((key) => TRAIL_MAP_GROUPS[key] === group);
  const map = trailMapGeometryFor(routeId, group);
  assert.ok(map.points.length >= 32, `${group}: bends and bridge decks have a detailed traced centerline`);
  assert.ok(map.length > map.start.y - map.end.y, `${group}: route distance includes the horizontal bends`);
  for (let i = 1; i < map.points.length; i += 1) {
    assert.ok(map.points[i].y < map.points[i - 1].y, `${group}: path waypoints advance toward the finite destination`);
    assert.ok(map.distances[i] > map.distances[i - 1], `${group}: every segment has nonzero walking length`);
  }
  if (map.bridge) assert.ok(map.points.some(({ x, y }) => x === map.bridge.x && y === map.bridge.y), `${group}: the crossing lies on the traced road`);
  for (const [width, height] of viewports) {
    const trailMiles = group === 'forest' ? 1.5 : 12;
    const layout = finiteTrailLayout({ width, height, routeId, trailMiles, group });
    const original = map;
    const roadMap = layout.map;
    const roundedOriginal = roundedTrailPath(original.points);
    assert.deepEqual(roadMap.points.slice(-roundedOriginal.points.length), roundedOriginal.points, 'Every route retains the same bounded terminal-road curve and exact clearing');
    assert.ok(roadMap.height > original.height && roadMap.sections.length > 1, 'Longer trails contain additional native-size terrain');
    close(layout.scaleX, layout.scaleY, 'The entire landscape preserves its authored proportions');
    assert.ok(layout.worldWidth * layout.scaleX >= width - 1e-7 && layout.worldHeight * layout.scaleY >= height - 1e-7,
      'One continuous landscape covers the whole viewport');
    assert.equal(layout.horizonY, 0, 'There is no separately reserved scenery strip');
    close(layout.groundHeight, height, 'The playable world fills the viewport');
    assert.ok(layout.cameraMinY <= layout.cameraMaxY && layout.cameraMinX <= layout.cameraMaxX);
    close(layout.pixelsPerMile, TRAIL_WORLD_PIXELS_PER_MILE, 'Every route travels the same terrain distance per accepted mile');
    close(layout.pixelsPerMile * trailMiles, roadMap.length, 'Distance normalizes to the full traced road length');
    const start = finiteTrailFrame(layout, 0), finish = finiteTrailFrame(layout, trailMiles);
    close(start.y, roadMap.start.y, 'Start is the real painted trailhead');
    close(start.x, roadMap.start.x, 'Start is centered on the real painted trailhead');
    close(finish.y, roadMap.end.y, 'Finish is the real painted clearing');
    close(finish.x, roadMap.end.x, 'Finish is centered on the real painted clearing');
    assert.equal(start.atStart, true);
    assert.equal(finish.atEnd, true);
    for (let i = 0; i < roadMap.points.length; i += 1) {
      const point = finiteTrailPosition(layout, roadMap.distances[i] / layout.pixelsPerMile);
      close(point.x, roadMap.points[i].x, `${group}: progress reaches traced waypoint X`);
      close(point.y, roadMap.points[i].y, `${group}: progress reaches traced waypoint Y`);
      close(finiteTrailCenterAt(layout, roadMap.points[i].y), roadMap.points[i].x, `${group}: road interpolation preserves the centerline`);
    }
    let previousY = Infinity, previousCamera = Infinity;
    for (let step = 0; step <= 128; step += 1) {
      const miles = trailMiles * step / 128;
      const frame = finiteTrailFrame(layout, miles);
      assert.deepEqual(frame, finiteTrailFrame(layout, miles), 'Re-entry and stopped redraws reproduce the exact place');
      assert.ok(frame.y <= previousY + 1e-8 && frame.cameraY <= previousCamera + 1e-8, 'Accepted progress advances the road and camera toward the destination');
      assert.ok(frame.cameraY >= layout.cameraMinY && frame.cameraY <= layout.cameraMaxY);
      assert.ok(frame.cameraX >= layout.cameraMinX && frame.cameraX <= layout.cameraMaxX);
      assert.ok(frame.y >= roadMap.end.y - 1e-8 && frame.y <= roadMap.start.y + 1e-8, 'The party stays between its physical start and finish');
      assert.ok(frame.screen.x >= 0 && frame.screen.x <= width && frame.screen.y >= 0 && frame.screen.y <= height, 'The party stays in the visible world');
      close(frame.x, finiteTrailCenterAt(layout, frame.y), 'Every interpolated position stays on the actual traced road');
      close(Math.hypot(frame.tangent.x, frame.tangent.y), 1, 'Facing tangent is a unit vector');
      assert.ok(frame.tangent.y < 0, 'Facing follows the northbound road');
      assert.deepEqual(finiteTrailProject(layout, frame, frame.party), frame.screen, 'Party and terrain use one projection');
      close(frame.translateX + frame.x * layout.scaleX, frame.screen.x, 'World horizontal translation matches the projection');
      close(frame.translateY + frame.y * layout.scaleY, frame.screen.y, 'World vertical translation matches the projection');
      assert.ok(frame.translateX <= 1e-7 && frame.translateX + layout.worldWidth * layout.scaleX >= width - 1e-7);
      assert.ok(frame.translateY <= 1e-7 && frame.translateY + layout.worldHeight * layout.scaleY >= height - 1e-7, 'The camera never reveals a blank map edge');
      const window = frame.window;
      assert.ok(window.start <= frame.cameraY && window.end >= frame.cameraY + layout.viewWorldHeight - 1e-7);
      assert.ok(window.start >= 0 && window.end <= layout.worldHeight);
      assert.equal(window.start % FINITE_TRAIL.chunk, 0);
      assert.ok(window.end === layout.worldHeight || window.end % FINITE_TRAIL.chunk === 0, 'Chunk boundaries clamp only at the real southern edge');
      const visible = visibleTrailSections(layout, frame);
      assert.ok(visible.length > 0 && visible.length <= 3, 'Only nearby native-size terrain planes are mounted');
      const ordered = visible.slice().reverse();
      assert.ok(ordered[0].top <= frame.cameraY && ordered[ordered.length - 1].top + ordered[ordered.length - 1].height >= frame.cameraY + layout.viewWorldHeight - 1e-7, 'Visible planes cover the entire camera');
      for (let i = 1; i < ordered.length; i += 1) close(ordered[i - 1].top + ordered[i - 1].height - ordered[i].top, TRAIL_SECTION_OVERLAP, 'Adjacent ground collars overlap without a gap');
      for (const point of finiteTrailRoadPoints(layout, window.start, window.end)) {
        assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
        assert.ok(point.y >= roadMap.end.y && point.y <= roadMap.start.y, 'Diagnostic road never extends past the physical endpoints');
      }
      previousY = frame.y; previousCamera = frame.cameraY; frames += 1;
    }
    assert.deepEqual(finiteTrailFrame(layout, trailMiles + 1e9), finish, 'A large accepted batch stops exactly at the destination');
    assert.deepEqual(finiteTrailFrame(layout, Infinity), finish, 'Positive overflow cannot extend the road');
    assert.deepEqual(finiteTrailFrame(layout, -1e9), start, 'Negative input cannot walk behind the start');
    assert.deepEqual(finiteTrailFrame(layout, 0, 'cleared'), finish, 'Legacy cleared saves reopen at the real endpoint');
    assert.equal(finiteTrailRoad(layout, -1000, roadMap.end.y - 1), '');
    assert.equal(finiteTrailRoad(layout, roadMap.start.y + 1, 3000), '');
    const wholeRoad = finiteTrailRoadPoints(layout, 0, layout.worldHeight);
    close(Math.min(...wholeRoad.map(({ y }) => y)), roadMap.end.y, 'The finite road starts at its true northern cap');
    close(Math.max(...wholeRoad.map(({ y }) => y)), roadMap.start.y, 'The finite road ends at its true southern cap');
    assert.ok(finiteTrailRoad(layout, 0, layout.worldHeight).endsWith(' Z'));
    layouts += 1;
  }
}

const layout = finiteTrailLayout({ width: 390, height: 600, routeId: 'maple', trailMiles: 1.5 });
assert.ok(layout.scaleX <= 1 && layout.viewWorldHeight < layout.worldHeight * 0.6, 'Phone framing reveals successive map sections at original pixel grain');
const start = finiteTrailFrame(layout, 0), finish = finiteTrailFrame(layout, 1.5);
assert.ok(start.cameraY - finish.cameraY > 650, 'The follow camera crosses a substantial connected landscape');
const facings = new Set();
for (let distance = 20; distance < layout.worldLength - 20; distance += 20) {
  const point = finiteTrailPosition(layout, distance / layout.pixelsPerMile);
  const before = finiteTrailPosition(layout, (distance - 0.01) / layout.pixelsPerMile);
  const after = finiteTrailPosition(layout, (distance + 0.01) / layout.pixelsPerMile);
  if (point.facing === 'left') assert.ok(after.x < before.x);
  if (point.facing === 'right') assert.ok(after.x > before.x);
  facings.add(point.facing);
}
assert.deepEqual([...facings].sort(), ['left', 'right', 'up'], 'The actual winding road exercises both side poses and rear pose');

// A bend may change direction, but cannot introduce a spatial jump or a burst
// of speed. Check both sides of every joint and short physical travel steps,
// including the shared camera's edge clamps and the approach to the clearing.
let continuousSteps = 0;
for (const group of groups) {
  const continuous = finiteTrailLayout({ width: 390, height: 600, routeId: group, group, trailMiles: 1.5 });
  for (const distance of continuous.map.distances) {
    const before = finiteTrailPosition(continuous, (distance - 0.000001) / continuous.pixelsPerMile);
    const after = finiteTrailPosition(continuous, (distance + 0.000001) / continuous.pixelsPerMile);
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) <= 0.0000021,
      `${group}: adjacent road segments join without teleporting`);
  }
  let previous = finiteTrailFrame(continuous, 0);
  for (let distance = 1; distance < continuous.worldLength; distance += 1) {
    const frame = finiteTrailFrame(continuous, distance / continuous.pixelsPerMile);
    assert.ok(Math.hypot(frame.x - previous.x, frame.y - previous.y) <= 1.0000001,
      `${group}: a one-pixel arc step cannot accelerate across a bend`);
    assert.ok(Math.hypot(frame.cameraX - previous.cameraX, frame.cameraY - previous.cameraY) <= 1.0000001,
      `${group}: the camera cannot jump when it enters or leaves its tracking region`);
    const before = finiteTrailPosition(continuous, (distance - 0.01) / continuous.pixelsPerMile);
    const after = finiteTrailPosition(continuous, (distance + 0.01) / continuous.pixelsPerMile);
    if (frame.facing === 'left') assert.ok(after.x - before.x <= 0.002, `${group}: left-facing poses never accompany rightward travel`);
    if (frame.facing === 'right') assert.ok(after.x - before.x >= -0.002, `${group}: right-facing poses never accompany leftward travel`);
    previous = frame;
    continuousSteps += 1;
  }
}
const long = finiteTrailLayout({ width: 390, height: 600, routeId: 'maple', trailMiles: 36 });
close(long.worldLength, 36 * TRAIL_WORLD_PIXELS_PER_MILE, 'Long routes contain their full physical distance');
assert.ok(long.worldHeight > layout.worldHeight * 10, 'A longer quota adds real scenery');
assert.ok(long.map.sections.length > layout.map.sections.length * 10, 'Long walks traverse more native-size middle sections');
close(long.scaleX, layout.scaleX, 'More terrain never changes its pixel grain or sprite scale');
for (const remaining of [0, 0.1, 0.25, 0.4]) {
  const normalPoint = finiteTrailPosition(layout, layout.trailMiles - remaining);
  const longPoint = finiteTrailPosition(long, long.trailMiles - remaining);
  close(normalPoint.x, longPoint.x, 'Remaining accepted distance reaches the same authored approach');
  close(normalPoint.y, longPoint.y, 'Long routes preserve their original destination and landmarks');
}
for (const quota of [1.5, 3, 8, 15, 36]) {
  const route = finiteTrailLayout({ width: 390, height: 600, routeId: 'maple', trailMiles: quota });
  const before = finiteTrailFrame(route, quota / 2);
  const after = finiteTrailFrame(route, quota / 2 + 1 / 2000);
  close(after.distance - before.distance, 3, 'One accepted step travels three world pixels at every route length');
  assert.ok(visibleTrailSections(route, before).length <= 2, 'Long routes retain a bounded terrain render set');
}
// Rill mirrors the original forest, while Maple has a separately traced bank.
const originalForest = finiteTrailLayout({width:390,height:600,routeId:'forest',trailMiles:1.5});
for (const [miles,x,y] of [[.05,369,847],[.1,656,761],[.2,495,449]]) {
  const feet = finiteTrailPosition(layout,miles);
  assert.ok(Math.hypot(feet.x-x,feet.y-4416-y)<3, 'Feet must follow the new bank');
}
const mirror = finiteTrailLayout({ width: 390, height: 600, routeId: 'rill', trailMiles: 1.5 });
assert.equal(mirror.map.mirror, true);
for (const miles of [0, 0.2, 0.6, 1, 1.5]) {
  close(finiteTrailPosition(mirror, miles).x + finiteTrailPosition(originalForest, miles).x, layout.worldWidth, 'Mirrored terrain and road are exactly registered');
  close(finiteTrailPosition(mirror, miles).y, finiteTrailPosition(originalForest, miles).y, 'Mirroring never changes accepted distance');
}

const encounter = finiteTrailEncounter(layout, 0.35);
assert.ok(encounter && encounter.width > layout.roadWidth);
assert.deepEqual(encounter, finiteTrailEncounter(layout, 0.35), 'The habitat keeps one persistent world identity');
const atEncounter = finiteTrailFrame(layout, 0.35);
assert.deepEqual(finiteTrailProject(layout, atEncounter, encounter), atEncounter.screen, 'The party enters habitat at the actual accepted threshold');
for (const [width, height] of viewports) {
  const responsive = finiteTrailLayout({ width, height, routeId: 'maple', trailMiles: 1.5 });
  assert.deepEqual(finiteTrailEncounter(responsive, 0.35), encounter, 'Viewport changes never move or respawn the real habitat');
  const arrival = finiteTrailFrame(responsive, 1.5);
  const bed = finiteTrailEncounter(responsive, 1.5);
  assert.ok(bed.endpoint && bed.width < encounter.width);
  assert.ok(bed.x + bed.width / 2 < arrival.x - 60, 'The final side bed leaves the party standing area clear');
  for (const point of responsive.map.points.filter(({ y }) => y <= responsive.map.end.y + 80)) {
    const index = responsive.map.points.indexOf(point);
    const nearEnd = finiteTrailEncounter(responsive, responsive.map.distances[index] / responsive.pixelsPerMile);
    close(nearEnd.x, bed.x, 'Near-end habitats use the same fixed safe side bed');
    close(nearEnd.y, bed.y, 'Arrival does not move the near-end habitat');
  }
}
for (const invalid of [null, undefined, NaN, Infinity, -0.1, 1.51]) {
  assert.equal(finiteTrailEncounter(layout, invalid), null, 'No unreachable habitat is invented');
}
for (const input of [{ width: 0, height: 0, trailMiles: 0 }, { width: NaN, height: Infinity, trailMiles: -5 }, { width: 360, height: 320, trailMiles: 0.001 }]) {
  const tiny = finiteTrailLayout(input), frame = finiteTrailFrame(tiny, NaN);
  for (const value of [tiny.scaleX, tiny.scaleY, frame.x, frame.y, frame.cameraY, frame.screen.x, frame.screen.y, frame.window.height]) {
    assert.ok(Number.isFinite(value), 'Degenerate inputs cannot create invalid geometry');
  }
  assert.ok(finiteTrailWindow(tiny, 0).height > 0);
  close(Math.hypot(...Object.values(finiteTrailTangentAt(tiny, 0))), 1, 'Empty and tiny routes retain a defined facing');
}
console.log(`ok   ${layouts} finite landscape layouts / ${frames} accepted-progress samples: traced roads, camera bounds and real endpoints`);
console.log('ok   sixteen unchanged original maps preserve regional identity, pixel proportions, crossings and authored waypoints');
// Rounding must stay inside the reviewed road corridor. Check original native
// traces, not a second version of the rounded implementation's own geometry.
const segmentDistance = (point, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
};
let roundedSamples = 0;
for (const [name, region] of Object.entries(TRAIL_MAP_GEOMETRY).concat(Object.entries(TRAIL_SECTION_GEOMETRY))) {
  const trace = region.points.map(([x, y]) => ({ x, y }));
  const rounded = roundedTrailPath(trace);
  assert.deepEqual(rounded.points[0], trace[0], `${name}: rounding keeps the entrance`);
  assert.deepEqual(rounded.points.at(-1), trace.at(-1), `${name}: rounding keeps the destination`);
  for (let i = 0; i < rounded.points.length; i += 1) {
    const point = rounded.points[i];
    const clearance = Math.min(...trace.slice(1).map((next, index) => segmentDistance(point, trace[index], next)));
    assert.ok(clearance <= TRAIL_CORNER_CLEARANCE + 1e-7, `${name}: a rounded turn cannot cut across the road bank (${clearance})`);
    if (i) assert.ok(point.y < rounded.points[i - 1].y, `${name}: smooth turns keep advancing north`);
    if (i > 1) {
      const previous = rounded.points[i - 1], before = rounded.points[i - 2];
      const first = { x: previous.x - before.x, y: previous.y - before.y };
      const second = { x: point.x - previous.x, y: point.y - previous.y };
      const cosine = (first.x * second.x + first.y * second.y) / (Math.hypot(first.x, first.y) * Math.hypot(second.x, second.y));
      assert.ok(Math.acos(Math.max(-1, Math.min(1, cosine))) < Math.PI / 12, `${name}: the road tangent cannot snap more than fifteen degrees at a rendered join`);
    }
    roundedSamples += 1;
  }
}
console.log(`ok   ${roundedSamples} native-path samples stay within four pixels of the painted trace with bounded turning angles`);
console.log('ok   6000 world pixels per mile, native-size terrain sections, bounded rendering, continuous joins and unchanged final clearings');
console.log('ok   re-entry, legacy cleared saves, large batches and invalid inputs retain bounded real positions');
console.log('ok   encounter habitats stay at accepted thresholds; near-end beds preserve a clear arrival lane');
console.log(`ok   ${continuousSteps} one-pixel travel intervals and every bend preserve continuous position, bounded camera speed and correct facing`);
