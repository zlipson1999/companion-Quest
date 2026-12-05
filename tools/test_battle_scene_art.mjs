// Real PNGs, all route mappings, atlas isolation and grounded actors across the
// compact/enlarged-status battle layouts. No renderer snapshots or mock art.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { ROUTES } from '../src/data/routes.js';
import { SCENE_TONES } from '../src/data/sceneSky.js';
import { battleLayout } from '../src/data/battleLayout.js';
import { battleSceneCrop } from '../src/data/battleSceneFrame.js';
import { sceneCoverFrame } from '../src/data/sceneFrame.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function registry(file, names) {
  const path = resolve(root, file);
  return runInNewContext(readFileSync(path, 'utf8').replaceAll('export ', '')
    + '\n({' + names.join(',') + '});', { require: (source) => resolve(dirname(path), source) });
}
const { BATTLE_SCENE_ART, BATTLE_SCENE_GROUPS, battleSceneArtFor } = registry('src/data/battleSceneArt.js',
  ['BATTLE_SCENE_ART', 'BATTLE_SCENE_GROUPS', 'battleSceneArtFor']);
const { TRAIL_SCENE_GROUPS } = registry('src/data/sceneArt.js', ['TRAIL_SCENE_GROUPS']);
const directory = resolve(root, 'assets/handheld-world/battle-v3');
const provenance = JSON.parse(readFileSync(resolve(directory, 'provenance.json'), 'utf8'));
const generated = new Map(provenance.assets.map((asset) => [resolve(directory, asset.file), asset]));
const groups = ['forest', 'meadow', 'coast', 'arid', 'volcanic', 'snow', 'wetland', 'deep-forest',
  'rocky', 'ice-cavern', 'geothermal', 'orchard', 'alpine', 'mangrove', 'petrified', 'moonstone', 'gym'];
assert.deepEqual(Object.keys(BATTLE_SCENE_ART).sort(), groups.sort(), 'All sixteen outdoor biomes and the gym have authored scenes');
assert.deepEqual(JSON.parse(JSON.stringify(BATTLE_SCENE_GROUPS)), JSON.parse(JSON.stringify(TRAIL_SCENE_GROUPS)),
  'Battle art preserves every existing route-to-biome decision');
for (const tone of Object.keys(SCENE_TONES)) {
  assert.ok(BATTLE_SCENE_GROUPS[tone], `${tone}: no existing tone silently falls back`);
}
for (const route of ROUTES) {
  assert.ok(BATTLE_SCENE_GROUPS[route.stageTone], `${route.id}: stage tone is explicit`);
  assert.equal(battleSceneArtFor(route.stageTone), BATTLE_SCENE_ART[BATTLE_SCENE_GROUPS[route.stageTone]]);
}
assert.equal(battleSceneArtFor('hall'), BATTLE_SCENE_ART.gym);
assert.equal(battleSceneArtFor('gym'), BATTLE_SCENE_ART.gym);
assert.equal(battleSceneArtFor('unknown'), BATTLE_SCENE_ART.forest);
assert.equal(battleSceneArtFor('mangrove'), BATTLE_SCENE_ART['deep-forest'], 'The existing Mangrove Maze tone keeps deep forest');
assert.equal(battleSceneArtFor('rootwater'), BATTLE_SCENE_ART.mangrove, 'Rootwater owns the tidal riverbank scene');

const cases = [
  { width: 360, height: 256 }, { width: 390, height: 330 },
  { width: 476, height: 292 }, { width: 740, height: 720 },
  { width: 900, height: 800 }, { width: 368, height: 227, ally: 75, enemy: 66 },
  { width: 248, height: 227, ally: 75, enemy: 66 },
  { width: 248, height: 180, ally: 75, enemy: 66 },
  { width: 220, height: 160, ally: 75, enemy: 66 },
  { width: 368, height: 227 }, { width: 248, height: 227 },
  { width: 360, height: 256, ally: 118, enemy: 94 },
  { width: 248, height: 227, ally: 108, enemy: 88 },
  { width: 844, height: 220 },
];
const unique = new Set();
let placements = 0;
for (const [id, art] of Object.entries(BATTLE_SCENE_ART)) {
  assert.ok(generated.has(art.source), `${id}: source is a provenance-tracked battle PNG`);
  const png = readFileSync(art.source);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(art.sheet[0], png.readUInt32BE(16));
  assert.equal(art.sheet[1], png.readUInt32BE(20));
  const [x, y, width, height] = art.frame;
  assert.ok([x, y, width, height].every(Number.isInteger));
  assert.equal(width, art.width);
  assert.equal(height, art.height);
  assert.ok(x >= 0 && y >= 0 && x + width <= art.sheet[0] && y + height <= art.sheet[1]);
  assert.ok(art.solidFrom >= 0.3 && art.solidFrom <= 0.44, `${id}: most of the scene is usable floor`);
  if (id !== 'gym') {
    const column = Math.floor(x / 768), row = Math.floor(y / 512);
    assert.ok(x >= column * 768 + 4 && x + width <= (column + 1) * 768 - 4);
    assert.ok(y >= row * 512 + 4 && y + height <= (row + 1) * 512 - 4);
  }
  unique.add(`${art.source}:${art.frame.join(',')}`);
  assert.equal(battleSceneCrop(art, { width: 0, height: 0 }), art, 'Unmeasured panes leave the original scene intact');
  assert.equal(battleSceneCrop(art, { width: 390, height: 330 }), art, `${id}: a normal portrait battlefield retains the full distant scene`);
  for (const bounds of cases) {
    const layout = battleLayout(bounds.width, bounds.height, {
      allyCardHeight: bounds.ally, enemyCardHeight: bounds.enemy,
    });
    // Exercise both the measured-ground API and the layout-derived fallback.
    for (const measured of [true, false]) {
      const feet = measured ? layout.enemy.feet : battleLayout(bounds.width, bounds.height).enemy.feet;
      const crop = battleSceneCrop(art, bounds, measured ? feet / bounds.height : undefined);
      const [cx, cy, cw, ch] = crop.frame;
      assert.ok(cx >= x && cy >= y && cx + cw <= x + width && cy + ch <= y + height);
      assert.ok(crop.frame.every(Number.isInteger), `${id}: framing keeps whole source pixels`);
      const display = sceneCoverFrame(crop, bounds, 1);
      const scale = display.width / art.sheet[0];
      const left = display.left + cx * scale, top = display.top + cy * scale;
      assert.ok(left <= 0.00001 && top <= 0.00001);
      assert.ok(left + cw * scale >= bounds.width - 0.00001, `${id}: no neighbouring atlas column is visible`);
      assert.ok(top + ch * scale >= bounds.height - 0.00001, `${id}: no neighbouring atlas row is visible`);
      assert.ok(Math.abs(display.height / art.sheet[1] - scale) < 1e-8, `${id}: source pixels scale uniformly`);
      const floor = display.top + (y + height * art.solidFrom) * scale;
      const clearance = Math.max(8, bounds.height * 0.075);
      assert.ok(floor <= Math.max(0, feet - clearance) + 0.00001,
        `${id} ${bounds.width}×${bounds.height}: far companion has continuous foreground beneath its feet`);
      assert.ok(floor < layout.ally.feet, `${id}: near companion also stands on the foreground`);
      placements += 1;
    }
  }
}
assert.equal(unique.size, 17, 'No biome shares a crop with another biome');
assert.equal(generated.size, 5, 'Sixteen outdoor scenes share four atlases, plus the hall');
let bytes = 0;
for (const [path, asset] of generated) {
  const png = readFileSync(path);
  assert.equal(png.length, asset.bytes);
  assert.equal(createHash('sha256').update(png).digest('hex'), asset.sha256, `${asset.id}: original generated PNG bytes are preserved`);
  assert.ok(asset.preservedOriginalBytes);
  bytes += png.length;
}
assert.ok(bytes < 12 * 1024 * 1024, 'The complete scenery set stays within its 12 MiB raster budget');
console.log(`ok   17 distinct original pixel battle scenes, ${ROUTES.length} route mappings, ${generated.size} PNGs / ${(bytes / 1048576).toFixed(2)} MiB`);
console.log(`ok   ${placements} measured/fallback battle placements retain ground clearance, uniform pixels and atlas isolation`);
