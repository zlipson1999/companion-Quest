// Real original art must cover every player portrait, without replacing a
// directional walking frame or leaking an adjacent figure from the lineup.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { CHARACTERS, COACH_PORTRAIT } from '../src/data/characters.js';
import { SPRITES } from '../src/data/sprites.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = resolve(root, 'src/data/portraitImages.js');
const source = readFileSync(path, 'utf8')
  .replace('export const PORTRAIT_IMAGES', 'const PORTRAIT_IMAGES')
  .replace('export default PORTRAIT_IMAGES;', 'PORTRAIT_IMAGES;');
const portraits = runInNewContext(source, { require: (p) => resolve(dirname(path), p) });
const keys = [...CHARACTERS.map((character) => character.portrait), COACH_PORTRAIT];
assert.deepEqual(Object.keys(portraits).sort(), keys.sort());
const sheets = new Map();
for (const key of keys) {
  const portrait = portraits[key];
  const image = readFileSync(portrait.source);
  assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const width = image.readUInt32BE(16);
  const height = image.readUInt32BE(20);
  assert.equal(image[25], 6, `${key} must preserve source alpha`);
  assert.equal(portrait.sheet[0], width, `${key} sheet width`);
  assert.equal(portrait.sheet[1], height, `${key} sheet height`);
  const [x, y, w, h] = portrait.frame;
  assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${key} must stay inside its source`);
  assert.ok(w >= 300 && h >= 900, `${key} must use full-resolution face detail`);
  assert.ok(SPRITES[key], `${key} indexed fallback must remain`);
  const neighbors = sheets.get(portrait.source) || [];
  for (const other of neighbors) {
    assert.ok(x + w <= other.x || other.x + other.w <= x, `${key} must not include an adjacent figure`);
  }
  neighbors.push({ x, w });
  sheets.set(portrait.source, neighbors);
}
for (const key of ['hero_man_down', 'hero_woman_left_a', 'coach_maple', 'coach_maple_up']) {
  assert.ok(SPRITES[key], `${key} authored world frame remains`);
  assert.ok(!portraits[key], `${key} must not be replaced with a portrait`);
}
console.log('ok   all four human portraits use their original transparent high-resolution cards');
console.log('ok   atlas crops are in bounds and do not overlap neighboring characters');
console.log('ok   authored directional walk frames and indexed fallbacks remain intact');
