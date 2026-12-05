// Keep the new inventory atlas on the existing item contract, and detect
// swapped/missing cells, alpha regressions or silent source replacement.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { ITEMS } from '../src/data/items.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const path = resolve(root, 'src/data/pixelItems.js');
const { PIXEL_ITEMS, pixelItemFor } = runInNewContext(
  readFileSync(path, 'utf8').replaceAll('export const ', 'const ').replaceAll('export function ', 'function ')
    + '\n({ PIXEL_ITEMS, pixelItemFor });',
  { require: (source) => resolve(dirname(path), source) },
);
const expected = Object.values(ITEMS).map(({ sprite }) => sprite).sort();
assert.equal(expected.length, 23, 'Art refresh preserves the existing inventory size');
assert.deepEqual(Object.keys(PIXEL_ITEMS).sort(), expected, 'Every inventory/charm object gets exactly its own pixel icon');
assert.equal(pixelItemFor('missing_creature'), null, 'An item icon never stands in for a creature');
assert.equal(pixelItemFor('token_first_steps'), null, 'Interface emblems retain their existing renderer');
const manifest = JSON.parse(readFileSync(resolve(root, 'assets/handheld-world/pixel-items/provenance.json'), 'utf8'));
assert.deepEqual(manifest.assets.map(({ key }) => key).sort(), expected);
assert.ok(manifest.prompt.length > 100 && manifest.cleanup.prompt.length > 100, 'Retain both exact generation prompts');
const hash = (source) => createHash('sha256').update(readFileSync(resolve(root, source))).digest('hex');
assert.equal(hash(manifest.output), manifest.output_sha256, 'Render the exact generated PNG');
assert.equal(hash(manifest.cleanup.source), manifest.cleanup.source_sha256, 'Retain the initial generation used by the alpha edit');
for (const [source, expectedHash] of Object.entries(manifest.source_sha256)) assert.equal(hash(source), expectedHash, source);
for (const asset of manifest.assets) {
  const art = pixelItemFor(asset.key);
  assert.ok(asset.preserved_form, `${asset.key}: retain the original visual identity`);
  if (asset.identity_reference) assert.equal(hash(asset.identity_reference), asset.identity_reference_sha256, `${asset.key}: original form reference`);
  assert.equal(art.source, resolve(root, manifest.output));
  assert.equal(art.aspect, 1, `${asset.key}: preserve square icon layout`);
  assert.equal(art.anchor, 'center', `${asset.key}: center the isolated object in its existing icon surface`);
  const [x, y, width, height] = art.frame;
  assert.ok([x, y, width, height].every(Number.isInteger));
  assert.ok(width > 8 && height > 8 && x >= 0 && y >= 0 && x + width <= art.sheet[0] && y + height <= art.sheet[1]);
}
execFileSync('python3', [resolve(root, 'tools/make_pixel_items.py'), '--check'], { stdio: 'inherit' });
console.log('ok   all 23 existing inventory/charm IDs retain their forms, pixel crops and full generation provenance');
