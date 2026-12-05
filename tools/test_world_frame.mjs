// Full-map view includes artwork, not just grid cells. The same geometry must
// also keep zoomed click targets correct and props uniformly scaled.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, GYM, HUB } from '../src/data/maps.js';
import { ROUTES, trailRow } from '../src/data/routes.js';
import { tileForWorldPress } from '../src/state/worldNavigation.js';
import { worldArtBounds, worldBuildingLayouts, worldCameraFor, worldFitLayout, worldObjectRect, worldSpriteFrame, worldWallRuns } from '../src/data/worldFrame.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = resolve(root, 'src/data/illustratedAssets.js');
const art = runInNewContext(readFileSync(path, 'utf8').replaceAll('export ', '') +
  '\n({ ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES, illustratedObjects });',
{ require: (source) => resolve(dirname(path), source) });
const maps = [BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, GYM, HUB, ...ROUTES.map((route) => ({
  id: route.mapId, cols: 15, rows: 21,
  grid: Array.from({ length: 21 }, (_, row) => trailRow(route.id, row, 15)),
}))];
// Conservative available canvases after the header and controls on the three
// requested screen sizes. Real measured viewport dimensions use the same rule.
const screens = [
  { screen: '390x844', viewport: { width: 390, height: 500 } },
  { screen: '320x568', viewport: { width: 320, height: 280 } },
  { screen: '740x320', viewport: { width: 480, height: 240 } },
];
const epsilon = 1e-7;
let fitted = 0;
for (const map of maps) {
  const original = JSON.stringify(map);
  const rects = [
    { x: 0, y: 0, width: map.cols, height: map.rows },
    ...art.illustratedObjects(map).map((object) => worldObjectRect(object, map)),
    ...worldBuildingLayouts(map),
  ];
  for (const { screen, viewport } of screens) {
    const frame = worldFitLayout(map, viewport);
    assert.ok(frame.tile > 0 && Number.isFinite(frame.tile), screen + ': positive measured tile size');
    for (const rect of rects) {
      assert.ok(rect, map.id + ': every drawn prop has shared frame geometry');
      const left = frame.camera.x + rect.x * frame.tile;
      const top = frame.camera.y + rect.y * frame.tile;
      const right = left + rect.width * frame.tile;
      const bottom = top + rect.height * frame.tile;
      assert.ok(left >= 12 - epsilon && top >= 12 - epsilon && right <= viewport.width - 12 + epsilon && bottom <= viewport.height - 12 + epsilon,
        map.id + ' on ' + screen + ': complete walls, furniture, canopies and buildings stay inside the padded viewport');
    }
    const closeTile = Math.max(36, frame.tile * 1.6);
    for (const point of [{ x: -999, y: -999 }, { x: map.cols / 2, y: map.rows / 2 }, { x: 999, y: 999 }]) {
      const camera = worldCameraFor(frame.bounds, viewport, closeTile, point);
      for (const [axis, dimension, low, high] of [
        ['x', 'width', frame.bounds.minX, frame.bounds.maxX],
        ['y', 'height', frame.bounds.minY, frame.bounds.maxY],
      ]) {
        if ((high - low) * closeTile > viewport[dimension] - 24) {
          assert.ok(camera[axis] <= 12 - low * closeTile + epsilon);
          assert.ok(camera[axis] >= viewport[dimension] - 12 - high * closeTile - epsilon);
        }
      }
    }
    const target = { x: Math.floor(map.cols / 2), y: Math.floor(map.rows / 2) };
    assert.deepEqual(tileForWorldPress({
      nativeEvent: { clientX: frame.camera.x + (target.x + 0.5) * frame.tile,
        clientY: frame.camera.y + (target.y + 0.5) * frame.tile },
      currentTarget: { getBoundingClientRect: () => ({ left: frame.camera.x, top: frame.camera.y,
        width: map.cols * frame.tile, height: map.rows * frame.tile }) },
    }, { tileSize: frame.tile, cols: map.cols, rows: map.rows }), target,
    'Fitted camera offsets do not change the selected interaction cell');
    fitted += 1;
  }
  assert.equal(JSON.stringify(map), original, 'Framing must never alter a map or collision cell');
}
const hubBounds = worldArtBounds(HUB);
assert.ok(hubBounds.minX < 0 && hubBounds.minY < 0 && hubBounds.maxX > HUB.cols,
  'Town edge canopies must extend the frame beyond raw grid dimensions');
const townViewport = { width: 390, height: 490 };
assert.deepEqual(worldCameraFor(hubBounds, townViewport, 18, { x: 10, y: 17 }, 12, 0.19),
  worldCameraFor(hubBounds, townViewport, 18, { x: 12, y: 19 }, 12, 0.19),
  'The broad town view holds still as the player walks through central streets');
assert.ok(worldCameraFor(hubBounds, townViewport, 18, { x: 10, y: 0 }, 12, 0.19).y
  > worldCameraFor(hubBounds, townViewport, 18, { x: 10, y: 28 }, 12, 0.19).y,
  'The broad town view follows the player far enough to reveal the north and south ends');
const buildings = worldBuildingLayouts(HUB);
for (const { name, x, y, width, height, door, entryArt } of buildings) {
  const source = art.ILLUSTRATED_SPRITES[name];
  assert.deepEqual(Array.from(source.contentBounds).slice(2), [entryArt.width, entryArt.height],
    `${name} must register the same dimensions as its drawn sprite`);
  assert.ok(Math.abs(x + width * entryArt.footX / entryArt.width - (door.x + 0.5)) < epsilon,
    `${name} steps must meet the center of the playable doorway`);
  assert.ok(Math.abs(y + height - (door.y + 1)) < epsilon, `${name} steps must meet the landing`);
}
const cottage = buildings.find(({ name }) => name === 'gardenCottage');
for (const object of art.illustratedObjects(HUB).filter(({ code }) => ['T', '-', '1', '2', '3', ';'].includes(code))) {
  const rect = worldObjectRect(object, HUB);
  assert.ok(rect.x + rect.width <= cottage.x || rect.x >= cottage.x + cottage.width
    || rect.y + rect.height <= cottage.y || rect.y >= cottage.y + cottage.height,
  `Garden Cottage must leave the ${object.name} at ${object.x},${object.y} in view`);
}
const zero = worldFitLayout(GYM, { width: 0, height: 0 });
assert.equal(zero.tile, 0);
assert.ok(Object.values(zero.camera).every(Number.isFinite));

let wallCells = 0;
let wallSurfaces = 0;
for (const map of [BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, GYM]) {
  const expected = new Set();
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    if (['W', '=', '|', 'M', 'H', 'V', 'O', 'Z', 'r'].includes(code)) expected.add(x + ':' + y);
  }));
  const drawn = new Set();
  const runs = worldWallRuns(map);
  for (const run of runs) for (let y = run.y; y < run.y + run.height; y += 1) for (let x = run.x; x < run.x + run.width; x += 1) {
    const key = x + ':' + y;
    assert.ok(expected.has(key), 'A continuous wall surface cannot close a doorway or cover floor');
    assert.ok(!drawn.has(key), 'Wall cells are drawn once, without doubled grid seams');
    drawn.add(key);
  }
  assert.deepEqual(drawn, expected, 'Every authored wall remains represented in the cutaway');
  assert.ok(runs.length < expected.size / 4, 'Room walls are continuous surfaces, not a tile grid');
  wallCells += expected.size;
  wallSurfaces += runs.length;
}

let props = 0;
for (const [name, sprite] of Object.entries(art.ILLUSTRATED_SPRITES)) {
  const atlas = art.ILLUSTRATED_ATLASES[sprite.atlas];
  for (const [width, height] of [[12, 24], [56, 28], [90, 120]]) {
    const placement = worldSpriteFrame(sprite, atlas, width, height);
    assert.ok(Math.abs(placement.image.width / atlas.width - placement.image.height / atlas.height) < epsilon,
      name + ': source art is never stretched');
    const [x, y, w, h] = sprite.contentBounds;
    const left = placement.cell.left + x * placement.scale;
    const top = placement.cell.top + y * placement.scale;
    assert.ok(left >= -epsilon && top >= -epsilon);
    assert.ok(left + w * placement.scale <= width + epsilon);
    assert.ok(Math.abs(top + h * placement.scale - height) < epsilon, name + ': the object rests on the shared baseline');
    props += 1;
  }
}
console.log('ok   ' + fitted + ' full-map layouts across 390x844, 320x568 and 740x320 preserve every wall/prop/building');
console.log('ok   closer camera bounds and fitted click targets preserve the authored interaction coordinates');
console.log('ok   ' + props + ' prop placements keep natural aspect and grounded bases');
console.log('ok   ' + wallCells + ' authored wall cells become ' + wallSurfaces + ' continuous cutaway surfaces without closing doors');
