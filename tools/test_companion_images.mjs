// Every playable creature must render its own approved original, including
// forms reached only through evolution and obstacles encountered late in play.
// This checks real PNG files and the live roster, not a second list of names.
//
// node --import ./tools/register-esm.mjs tools/test_companion_images.mjs

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { CREATURES } from '../src/data/creatures.js';
import { SPRITES } from '../src/data/sprites.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = resolve(root, 'src/data/companionImages.js');
const manifest = readFileSync(manifestPath, 'utf8');
// Metro supplies require() for raster assets. Here it resolves to a path so
// the test can inspect the same originals without booting React Native.
const source = manifest
  .replace('export const COMPANION_IMAGES', 'const COMPANION_IMAGES')
  .replace('export default COMPANION_IMAGES;', 'COMPANION_IMAGES;');
const images = runInNewContext(source, {
  require: (path) => resolve(dirname(manifestPath), path),
});

const creatures = Object.values(CREATURES);
assert.equal(Object.keys(images).length, creatures.length, 'image registry must exactly cover the roster');
const expectedRoot = resolve(root, 'tools/reference_art') + sep;
const assigned = new Set();
let evolutionCount = 0;
let obstacleCount = 0;
let minLongEdge = Infinity;

for (const creature of creatures) {
  const path = images[creature.sprite];
  assert.ok(path, `${creature.name} has no original image`);
  assert.ok(path.startsWith(expectedRoot), `${creature.name} must use the committed original master`);
  assert.ok(!assigned.has(path), `${creature.name} reuses another creature's design`);
  assigned.add(path);
  const png = readFileSync(path);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${path} is not a PNG`);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  assert.ok(width > 96 && height > 96, `${creature.name} must use original detail, not the grid export`);
  assert.equal(png[25], 6, `${creature.name} needs RGBA art so the scene shows through its background`);
  minLongEdge = Math.min(minLongEdge, Math.max(width, height));
  assert.ok(SPRITES[creature.sprite], `${creature.name} must keep its indexed fallback`);
  if (creature.stage > 1) evolutionCount += 1;
  if (creature.kind === 'obstacle') obstacleCount += 1;
}

for (const key of ['hero_man_down', 'hero_woman_left_a', 'coach_maple_up', 'portrait_maple', 'item_knot']) {
  assert.ok(!(key in images), `${key} must keep its separate aspect/facing/item rendering path`);
}

console.log(`ok   ${creatures.length} creatures use ${assigned.size} distinct original RGBA masters`);
console.log(`ok   ${evolutionCount} evolved forms and ${obstacleCount} obstacles covered`);
console.log(`ok   smallest original long edge is ${minLongEdge}px; all indexed fallbacks remain`);
console.log('ok   character directions, portraits and item rendering remain separate');
