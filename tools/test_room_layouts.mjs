// Test playable spaces rather than just well-formed rows: all open ground and
// usable furniture must connect to the entrance, including the upstairs study.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import {
  BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, GYM, HUB, furnishingAt, interactionAt,
  isWalkable, mapWithout, tileAt, triggerForCode,
} from '../src/data/maps.js';
import { pathToTile } from '../src/state/worldNavigation.js';
import { worldObjectRect } from '../src/data/worldFrame.js';
import { forgetAll, recallSpot, rememberSpot } from '../src/screens/placeMemory.js';

const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const key = (x, y) => `${x},${y}`;
function flood(map, start) {
  assert.ok(isWalkable(map, start.x, start.y), map.visualId + ': entrance must be open floor');
  const reached = new Set([key(start.x, start.y)]);
  const queue = [start];
  for (let i = 0; i < queue.length; i += 1) {
    const at = queue[i];
    for (const [dx, dy] of steps) {
      const x = at.x + dx;
      const y = at.y + dy;
      if (!isWalkable(map, x, y) || reached.has(key(x, y))) continue;
      reached.add(key(x, y));
      queue.push({ x, y });
    }
  }
  return reached;
}

let openCells = 0;
let furnishings = 0;
let interactions = 0;
for (const map of [HUB, DOWNSTAIRS, BEDROOM, GYM, GARDEN_COTTAGE]) {
  const reached = flood(map, map.spawn);
  for (let y = 0; y < map.rows; y += 1) for (let x = 0; x < map.cols; x += 1) {
    if (isWalkable(map, x, y)) {
      assert.ok(reached.has(key(x, y)), `${map.visualId}: isolated open floor at ${x},${y}`);
      openCells += 1;
    }
  }
  const occupied = new Set();
  for (const item of map.furnishings || []) {
    assert.ok(Number.isInteger(item.x) && Number.isInteger(item.y) && item.width > 0 && item.height > 0);
    const compatible = new Set(item.code === 'e' ? ['e', 'E'] : item.code === 'J' ? ['J', 'I'] : [item.code]);
    const approaches = new Set();
    for (let y = item.y; y < item.y + item.height; y += 1) for (let x = item.x; x < item.x + item.width; x += 1) {
      assert.ok(!occupied.has(key(x, y)), `${map.visualId}: two furniture pieces occupy ${x},${y}`);
      occupied.add(key(x, y));
      assert.ok(compatible.has(tileAt(map, x, y)), `${map.visualId}: art footprint disagrees with the collision grid for ${item.name}`);
      assert.equal(furnishingAt(map, x, y), item);
      for (const [dx, dy] of steps) {
        if (reached.has(key(x + dx, y + dy))) approaches.add(key(x + dx, y + dy));
      }
    }
    assert.ok(approaches.size > 0, `${map.visualId}: ${item.name} has no reachable approach`);
    const rect = worldObjectRect(item, map);
    assert.ok(rect && Math.abs(rect.x - item.x) < 1e-8 && Math.abs(rect.width - item.width) < 1e-8,
      `${map.visualId}: ${item.name} visually widens into a clear walking aisle`);
    assert.equal(rect.y + rect.height, item.y + item.height, `${item.name}: visible base agrees with occupied floor`);
    furnishings += 1;
  }
  // A counter may contain inaccessible middle cells, but every station TYPE
  // must be reachable from its boundary by the same path used for real input.
  const stations = new Map();
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    if (!interactionAt(map, x, y) && !triggerForCode(code)) return;
    const points = stations.get(code) || [];
    points.push({ x, y });
    stations.set(code, points);
  }));
  for (const [code, points] of stations) {
    assert.ok(points.some((point) => pathToTile(map, map.spawn, point).length > 0),
      `${map.visualId}: interaction ${code} is unreachable from the entrance`);
    interactions += 1;
  }
}

const studyApproaches = BEDROOM.anchors.deskApproaches;
assert.ok(studyApproaches.length >= 8, 'The desk retains a broad front and side approach');
for (let i = 0; i < studyApproaches.length; i += 1) {
  const point = studyApproaches[i];
  assert.ok(isWalkable(BEDROOM, point.x, point.y), 'Furniture must not obstruct the upstairs study approach');
  assert.ok(pathToTile(BEDROOM, BEDROOM.spawn, point).length > 0, 'Every study approach connects to the stair landing');
  if (i) assert.equal(Math.abs(point.x - studyApproaches[i - 1].x) + Math.abs(point.y - studyApproaches[i - 1].y), 1,
    'The study approach must be traversable with real one-cell movement');
}
const interiorRows = BEDROOM.grid.slice(1, -1).map((row) => row.slice(1, -1));
assert.ok(interiorRows.every((row) => !row.includes('W')), 'Upstairs stays open between furniture zones');
assert.ok(!BEDROOM.partitions?.length && !BEDROOM.doorways?.length, 'No divider or threshold remains upstairs');
const desk = BEDROOM.furnishings.find((item) => item.code === 'k');
const studyChair = BEDROOM.furnishings.find((item) => item.name === 'chairBack');
assert.equal(tileAt(BEDROOM, desk.x + desk.width, desk.y), 'W', 'The study desk ends at the east wall');
assert.equal(studyChair.x, desk.x + Math.floor(desk.width / 2), 'The chair is centered at the desk');
assert.equal(studyChair.y, desk.y + 1, 'The chair faces the desk from its front');

const stairOffsets = [];
for (const [map, landing, direction] of [[DOWNSTAIRS, DOWNSTAIRS.anchors.fromStairs, 'up'], [BEDROOM, BEDROOM.spawn, 'down']]) {
  assert.ok(isWalkable(map, landing.x, landing.y));
  assert.notEqual(tileAt(map, landing.x, landing.y), 's', 'A landing cannot immediately trigger the reverse staircase');
  const stair = map.furnishings.find((item) => item.code === 's');
  assert.equal(stair.stairsDirection, direction, 'The upper floor shows an opening; the lower floor shows the rising flight');
  assert.equal(stair.facing, 'right', 'Both floors run left-to-right toward the east-wall landing');
  assert.equal(stair.width, 4, 'The flight spans four floor cells toward the right wall');
  assert.equal(stair.height, 3, 'The horizontal stairwell has a guarded north and south side');
  for (let y = stair.y; y < stair.y + stair.height; y += 1) {
    assert.equal(tileAt(map, stair.x + stair.width, y), 'W', 'The stairwell must meet the structural east wall');
  }
  for (let x = stair.x; x < stair.x + stair.width; x += 1) {
    assert.equal(tileAt(map, x, stair.y - 1), 'W', 'The stairwell must meet the structural back wall');
  }
  assert.equal(landing.x, stair.x - 1, 'The room landing is immediately left of the open stair foot');
  assert.equal(landing.y, stair.y + Math.floor(stair.height / 2), 'The landing lines up with the middle of the flight');
  assert.equal(landing.facing, 'left', 'Arriving on either floor faces into the room');
  assert.equal(map.anchors.stairs.x, stair.x);
  assert.equal(map.anchors.stairs.y, landing.y);
  for (let y = stair.y; y < stair.y + stair.height; y += 1) {
    for (let x = stair.x; x < stair.x + stair.width; x += 1) {
      assert.equal(isWalkable(map, x, y), x === map.anchors.stairs.x && y === map.anchors.stairs.y,
        'Only the open foot admits a manual step; stair cheeks and shaft are solid');
    }
  }
  for (let y = landing.y; y < landing.y + 2; y += 1) {
    for (let x = stair.x - 2; x < stair.x; x += 1) {
      assert.ok(isWalkable(map, x, y), 'The left landing keeps a clear turning pocket into the room');
    }
  }
  stairOffsets.push([map.cols - 1 - (stair.x + stair.width), stair.y - 1]);
  assert.deepEqual(pathToTile(map, landing, { x: stair.x + stair.width - 1, y: stair.y }), ['right'],
    'Clicking the high end against the wall routes through the left foot');
}
assert.deepEqual(stairOffsets[0], stairOffsets[1], 'Both floors share the same structural stairwell position');
for (const [door, landing, destination] of [
  [HUB.anchors.houseDoor, HUB.anchors.fromHouse, 'rest'],
  [HUB.anchors.gymDoor, HUB.anchors.fromGym, 'gym'],
  [HUB.anchors.cottageDoor, HUB.anchors.fromCottage, 'cottage'],
]) {
  assert.equal(triggerForCode(tileAt(HUB, door.x, door.y)), destination);
  assert.ok(isWalkable(HUB, landing.x, landing.y));
  assert.equal(landing.x, door.x);
  assert.equal(landing.y, door.y + 1, 'Building exit must put the player on the visible doorstep');
}
const cottageExit = GARDEN_COTTAGE.anchors.door;
assert.equal(triggerForCode(tileAt(GARDEN_COTTAGE, cottageExit.x, cottageExit.y)), 'hub');
assert.deepEqual(pathToTile(GARDEN_COTTAGE, GARDEN_COTTAGE.spawn, cottageExit), ['down']);
assert.equal(interactionAt(DOWNSTAIRS, 11, 12).label, 'Reading bench — sit and be still');

const gymSource = readFileSync(new URL('../src/screens/GymScreen.js', import.meta.url), 'utf8');
const tourSource = gymSource.match(/const TOUR_STOPS = \[[\s\S]*?\n\];/)?.[0];
assert.ok(tourSource);
const tour = runInNewContext(tourSource + '\nTOUR_STOPS', { GYM });
const pathSource = gymSource.match(/function pathBetween\(map, from, to\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(pathSource, 'Use the actual guided actor pathfinder');
const pathBetween = runInNewContext(pathSource + '\npathBetween', { isWalkable });
const tourMap = mapWithout(GYM, ['C']);
let from = GYM.anchors.coach;
for (const stop of tour) {
  assert.ok(isWalkable(tourMap, stop.at.x, stop.at.y), 'Coach stop cannot occupy equipment');
  const path = pathBetween(tourMap, from, stop.at);
  assert.ok(path.length > 0 || (from.x === stop.at.x && from.y === stop.at.y),
    'Coach must have a path between every pair of consecutive tour stops');
  for (const point of path) assert.ok(isWalkable(tourMap, point.x, point.y), 'Coach must walk around stationary Rowan and equipment');
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[stop.face];
  assert.ok(stop.covers.includes(tileAt(GYM, stop.at.x + dx, stop.at.y + dy)),
    `Coach stop ${stop.covers.join('/')} must face the actual station it describes`);
  from = stop.at;
}
// Rowan leaves his static tile, but Coach remains in the room. Read the mask
// used by the actual approach rather than assuming it matches the renderer.
const rushMapExpression = gymSource.match(/const route = pathBetween\((mapWithout\(GYM, \[[^\]]*\]\)), from,/)?.[1];
assert.ok(rushMapExpression);
const rushMap = runInNewContext(rushMapExpression, { GYM, mapWithout });
const visibleRushMap = mapWithout(GYM, ['A']);
let approaches = 0;
for (let y = 0; y < GYM.rows; y += 1) for (let x = 0; x < GYM.cols; x += 1) {
  if (!isWalkable(visibleRushMap, x, y)) continue;
  const path = pathBetween(rushMap, GYM.anchors.rowan, { x, y });
  assert.ok(path.length > 0 || (x === GYM.anchors.rowan.x && y === GYM.anchors.rowan.y), 'Rowan can reach every possible player square');
  let previous = GYM.anchors.rowan;
  for (const point of path) {
    assert.ok(isWalkable(visibleRushMap, point.x, point.y), 'Rowan must never walk through the visible Coach or equipment');
    assert.equal(Math.abs(point.x - previous.x) + Math.abs(point.y - previous.y), 1, 'Rowan approach is a continuous walk');
    previous = point;
  }
  approaches += 1;
}
const cardioRow = GYM.furnishings.filter((fixture) => fixture.mount);
assert.equal(cardioRow.length, 5, 'The cardio row retains every machine');
const cardioFront = cardioRow[0].y + cardioRow[0].height;
for (const item of cardioRow) {
  assert.equal(furnishingAt(GYM, item.mount.x, item.mount.y), item, 'Cardio mount must lie on the intended machine');
  assert.ok(interactionAt(GYM, item.x, item.y).cardio, 'Every mount must belong to a cardio interaction');
  assert.equal(item.y + item.height, cardioFront, 'All five cardio machines align along one floor row');
  assert.ok(pathToTile(GYM, GYM.spawn, { x: item.mount.x, y: cardioFront }).length > 0,
    'Each cardio station is reachable from its shared front aisle');
  const rest = item.companionSpot;
  assert.equal(rest.y, cardioFront, 'The companion waits in front of the machine');
  assert.ok(isWalkable(GYM, rest.x, rest.y) && !furnishingAt(GYM, rest.x, rest.y));
  assert.notEqual(rest.x, item.mount.x, 'The companion keeps the player’s approach open');
}
for (let y = cardioFront; y < cardioFront + 2; y += 1) {
  for (let x = 1; x < GYM.cols - 1; x += 1) {
    assert.ok(isWalkable(GYM, x, y), 'The cardio row keeps two continuous clear approach lanes');
  }
}

forgetAll();
const besideDesk = { x: desk.x - 1, y: desk.y, facing: 'right' };
rememberSpot('home:floor', 'upstairs');
rememberSpot('home:upstairs', besideDesk);
assert.equal(recallSpot('home:floor', 'downstairs'), 'upstairs');
assert.deepEqual(recallSpot('home:upstairs', BEDROOM.spawn, (point) => isWalkable(BEDROOM, point.x, point.y)), besideDesk,
  'Returning from a desk interaction preserves the same upstairs position');
rememberSpot('home:upstairs', BEDROOM.anchors.desk);
assert.deepEqual(recallSpot('home:upstairs', BEDROOM.spawn, (point) => isWalkable(BEDROOM, point.x, point.y)), BEDROOM.spawn,
  'A stale spot inside new furniture is rejected');
forgetAll();

console.log(`ok   ${openCells} open floor cells, ${furnishings} furniture footprints and ${interactions} interaction types connect to their entrances`);
console.log(`ok   open upstairs and study approaches, stair landings, town doorsteps, ${tour.length} guided stops, ${approaches} Rowan approaches and five cardio mounts`);
console.log('ok   furniture cannot visually widen across aisles; upstairs interaction return restores its floor and square');
