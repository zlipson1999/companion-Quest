// The graphics layer may regroup a sofa or a desk, but it must not lose a
// station, mislabel a bike as a sink, or mutate the collision grid.
// node --import ./tools/register-esm.mjs tools/test_illustrated_world.mjs

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { HUB, GYM, DOWNSTAIRS, BEDROOM, GARDEN_COTTAGE } from '../src/data/maps.js';
import { ROUTES, trailRow } from '../src/data/routes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modulePath = resolve(root, 'src/data/illustratedAssets.js');
const source = readFileSync(modulePath, 'utf8').replaceAll('export ', '') + '\n({ ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES, illustrationForCode, isIllustratedCode, illustratedObjects });';
const art = runInNewContext(source, { require: (path) => resolve(dirname(modulePath), path) });

for (const [name, atlas] of Object.entries(art.ILLUSTRATED_ATLASES)) {
  const png = readFileSync(atlas.source);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${name} must be a real PNG atlas`);
  assert.ok(png.readUInt32BE(16) / atlas.columns >= 256 && png.readUInt32BE(20) / atlas.rows >= 256, `${name} must retain at least 256px per authored object cell`);
  assert.ok(atlas.columns > 0 && atlas.rows > 0, `${name} has an explicit rectangular grid contract`);
  if (atlas.width) assert.equal(atlas.width, png.readUInt32BE(16), `${name}: explicit crop coordinates use the real sheet width`);
  if (atlas.height) assert.equal(atlas.height, png.readUInt32BE(20), `${name}: explicit crop coordinates use the real sheet height`);
}
for (const [name, sprite] of Object.entries(art.ILLUSTRATED_SPRITES)) {
  if (!sprite.frame) continue;
  const atlas = art.ILLUSTRATED_ATLASES[sprite.atlas];
  const [x, y, width, height] = sprite.frame;
  assert.ok([x, y, width, height].every(Number.isInteger), `${name}: authored crop coordinates are exact pixels`);
  assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= atlas.width && y + height <= atlas.height,
    `${name}: authored crop stays inside its sheet`);
}

const maps = [HUB, GYM, DOWNSTAIRS, BEDROOM, GARDEN_COTTAGE, ...ROUTES.map((route) => ({
  id: route.mapId, cols: 15, rows: 21,
  grid: Array.from({ length: 21 }, (_, row) => trailRow(route.id, row, 15)),
}))];
let checked = 0;
for (const map of maps) {
  const before = JSON.stringify(map);
  let cellsWithProps = 0;
  for (const row of map.grid) for (const code of row) {
    assert.ok(art.isIllustratedCode(map.id, code), `${map.id} has an undrawn map code: ${code}`);
    if (art.illustrationForCode(map.id, code)) cellsWithProps += 1;
    checked += 1;
  }
  const objects = art.illustratedObjects(map);
  for (const object of objects) assert.ok(art.ILLUSTRATED_SPRITES[object.name], `${map.id} references unknown art: ${object.name}`);
  assert.equal(objects.reduce((sum, object) => sum + object.width * object.height, 0), cellsWithProps, `${map.id} loses a prop cell when grouping furniture`);
  assert.equal(JSON.stringify(map), before, `${map.id} render planning must not mutate navigation data`);
}

assert.equal(art.illustrationForCode('gym', 'c'), 'bike');
assert.equal(art.illustrationForCode('home', 'c'), 'sink');
assert.equal(art.illustrationForCode('gym', 'x'), 'stairclimber');
assert.equal(art.illustrationForCode('home', 'x'), 'diningTable');
assert.equal(art.illustrationForCode('gym', 'm'), 'elliptical');
assert.equal(art.illustrationForCode('home', 'm'), 'chair');
assert.equal(art.illustrationForCode('hub', 'G'), 'trailGate');
assert.equal(art.illustrationForCode('gym', 'G'), null);
assert.equal(art.illustratedObjects(BEDROOM).filter((object) => object.name === 'bed').length, 1);
assert.equal(art.illustratedObjects(GYM).find((object) => object.name === 'smoothieBar').width, 3);

console.log(`ok   ${maps.length} maps / ${checked} cells have complete illustration coverage`);
console.log('ok   all authored prop cells survive furniture grouping without changing maps');
console.log('ok   bike/sink, climber/table and elliptical/chair overrides remain distinct');
console.log('ok   two-cell bed and three-cell smoothie counter each draw once');
console.log(`ok   ${Object.keys(art.ILLUSTRATED_ATLASES).length} full-resolution atlases cover ${Object.keys(art.ILLUSTRATED_SPRITES).length} original scene objects with valid crops`);
