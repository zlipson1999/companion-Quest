// Procedural travel must remain one world when the camera crosses a chunk.
import assert from 'node:assert/strict';
import { pathCenterAt, trailObjects, trailPath, trailSeed, trailTheme, trailWindow } from '../src/data/trailWorld.js';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const groups = JSON.parse(readFileSync(new URL('../assets/handheld-world/scene-layouts.json', import.meta.url))).filter((entry) => entry.routes.length).map((entry) => entry.id);
const art = runInNewContext(readFileSync(new URL('../src/data/illustratedAssets.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\n({ ILLUSTRATED_SPRITES });', { require: (path) => path });
const props = new Set();
const renderedProps = new Set();
let samples = 0;
for (const group of groups) {
  const seed = trailSeed(group);
  assert.equal(seed, trailSeed(group), 'The same route regenerates the same world');
  assert.ok(trailTheme(group).trees.length && trailTheme(group).small.length, `${group}: both tall and low scenery`);
  for (const name of [...trailTheme(group).trees, ...trailTheme(group).small]) {
    assert.ok(art.ILLUSTRATED_SPRITES[name], `${group}: ${name} must have its own authored art, never a generic forest fallback`);
    props.add(name);
  }
  for (const width of [360, 390, 768, 1365]) {
    const worldWidth = width + 620;
    const scale = Math.max(0.7, Math.min(1, width / 900));
    const roadWidth = Math.max(118, Math.min(210, width * 0.3));
    for (const travel of [0, 511.99, 512, 512.01, 1023.99, 1024, 15132.5, 99999, 100001, 1048576]) {
      const window = trailWindow(travel, 720);
      assert.ok(window.start <= travel && window.start + window.height >= travel + 720, 'No exposed edge at a chunk transition');
      const center = pathCenterAt(travel + 450, worldWidth, seed);
      assert.ok(center - roadWidth / 2 > 0 && center + roadWidth / 2 < worldWidth, 'The road stays within the textured world');
      const nearby = pathCenterAt(travel + 451, worldWidth, seed);
      assert.ok(Math.abs(nearby - center) < 0.25, 'The camera follows a smooth curve, without sideways jumps');
      const path = trailPath(window.start, window.height, worldWidth, seed);
      assert.ok(path.startsWith('M ') && path.includes(' C ') && !/NaN|Infinity/.test(path), 'Road is a finite continuous curve');
      const opts = { start: window.start, height: window.height, width: worldWidth, roadWidth, scale, seed, group };
      const objects = trailObjects(opts);
      assert.ok(objects.length > 20, 'The viewport has actual moving scenery');
      for (const object of objects) {
        const sprite = art.ILLUSTRATED_SPRITES[object.name];
        assert.ok(sprite, `${group}: active scenery ${object.name} must resolve to its own registered art`);
        assert.ok(sprite.contentBounds && sprite.contentBounds[2] > 0 && sprite.contentBounds[3] > 0, `${object.name}: natural aspect has measured source bounds`);
        renderedProps.add(object.name);
        assert.ok(Math.abs(object.x - pathCenterAt(object.y, worldWidth, seed)) > roadWidth / 2, 'No tree trunk or rock blocks the walking lane');
        assert.ok(object.size > 0 && Number.isFinite(object.y), 'Every object has valid world coordinates');
      }
      const next = new Map(trailObjects({ ...opts, start: window.start + 512 }).map((object) => [object.id, object]));
      const overlap = objects.filter((object) => next.has(object.id));
      assert.ok(overlap.length > 10, 'Consecutive windows overlap enough to avoid a visible replacement');
      for (const object of overlap) assert.deepEqual(object, next.get(object.id), 'An object keeps its art, size and location across chunk boundaries');
      samples += 1;
    }
  }
}
const biomeProps = [...props].filter((name) => ['trailA', 'trailB'].includes(art.ILLUSTRATED_SPRITES[name].atlas));
assert.equal(biomeProps.length, 32, 'All 32 distinct biome objects participate in the continuous trails');
const natureProps = Object.entries(art.ILLUSTRATED_SPRITES).filter(([, sprite]) => sprite.atlas === 'nature').map(([name]) => name);
assert.equal(natureProps.length, 16, 'The supplemental nature atlas retains all 16 distinct registered objects');
for (const name of natureProps) assert.ok(renderedProps.has(name), `${name}: supplemental art participates in the active landscape`);
assert.notEqual(art.ILLUSTRATED_SPRITES.reeds, art.ILLUSTRATED_SPRITES.reeds_patch, 'Environment reeds and the new nature reed patch retain separate identities');
const maple = trailSeed('forest:maple');
const rill = trailSeed('forest:rill');
assert.notEqual(maple, rill, 'Trails in one biome retain different world identities');
assert.notEqual(pathCenterAt(400, 1100, maple), pathCenterAt(400, 1100, rill), 'Different trail identities produce different paths');
console.log(`ok   ${groups.length} trail environments / ${samples} camera samples: smooth paths and full viewport coverage`);
console.log('ok   scenery identities and positions are stable across continuous scrolling boundaries');
console.log('ok   the travellers’ lane stays free of solid scenery');
console.log(`ok   all ${biomeProps.length} biome-specific props have authored art; same-biome trails keep distinct paths`);
console.log(`ok   all ${renderedProps.size} sampled active props resolve with measured natural bounds, including all ${natureProps.length} supplemental objects`);
