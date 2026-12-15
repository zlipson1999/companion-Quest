// Atlas scenes must cover phone and desktop viewports without exposing a
// neighbouring scene, while every existing trail keeps its own backdrop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { ROUTES } from '../src/data/routes.js';
import { sceneCoverFrame } from '../src/data/sceneFrame.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function readRegistry(file, names) {
  const path = resolve(root, file);
  return runInNewContext(readFileSync(path, 'utf8').replaceAll('export ', '') + '\n({' + names.join(',') + '});', {
    require: (source) => resolve(dirname(path), source),
  });
}
const { SCENE_ART, TITLE_SCENE, TRAIL_VISTA, TRAIL_SCENE_GROUPS, sceneArtFor } = readRegistry('src/data/sceneArt.js',
  ['SCENE_ART', 'TITLE_SCENE', 'TRAIL_VISTA', 'TRAIL_SCENE_GROUPS', 'sceneArtFor']);
const { GROUND_MATERIALS } = readRegistry('src/data/illustratedAssets.js', ['GROUND_MATERIALS']);
const sheets = new Set();
let frames = 0;
for (const [name, art] of Object.entries({ ...SCENE_ART, ...GROUND_MATERIALS, trailVista: TRAIL_VISTA })) {
  assert.ok(art.source.includes('/assets/handheld-world/'), name + ': only the current world art may render');
  const png = readFileSync(art.source);
  const sheetWidth = png.readUInt32BE(16);
  const sheetHeight = png.readUInt32BE(20);
  assert.equal(art.sheet[0], sheetWidth);
  assert.equal(art.sheet[1], sheetHeight);
  const [x, y, width, height] = art.frame;
  assert.ok([x, y, width, height].every(Number.isInteger));
  assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= sheetWidth && y + height <= sheetHeight);
  assert.equal(art.width, width);
  assert.equal(art.height, height);
  for (const bounds of [{ width: 360, height: 220 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1365, height: 600 }]) {
    for (const focus of [0, 0.5, 1]) {
      const display = sceneCoverFrame(art, bounds, focus, focus);
      const scale = display.width / sheetWidth;
      const left = display.left + x * scale;
      const top = display.top + y * scale;
      assert.ok(left <= 0.00001 && top <= 0.00001, name + ': the crop covers the viewport origin');
      assert.ok(left + width * scale >= bounds.width - 0.00001, name + ': no neighbouring column can appear');
      assert.ok(top + height * scale >= bounds.height - 0.00001, name + ': no neighbouring row can appear');
      assert.ok(Object.values(display).filter((value) => typeof value === 'number').every(Number.isFinite));
      frames += 1;
    }
  }
  if (SCENE_ART[name]) sheets.add(art.source);
}
assert.equal(Object.keys(SCENE_ART).length, 20);
assert.equal(sheets.size, 5, 'Twenty distinct scenes share five compact source sheets');
assert.equal(TITLE_SCENE, TRAIL_VISTA, 'The selected mountain-hike reference leads the title and forest vista');
assert.equal(sceneArtFor('gym'), SCENE_ART.gym);
assert.equal(sceneArtFor('unknown'), SCENE_ART.forest);
for (const route of ROUTES) {
  assert.ok(TRAIL_SCENE_GROUPS[route.id], route.id + ': route keeps a registered scene');
  assert.equal(sceneArtFor(route.id), SCENE_ART[TRAIL_SCENE_GROUPS[route.id]]);
}
assert.equal(sceneCoverFrame(TITLE_SCENE, { width: 0, height: 0 }), null);
const plain = sceneCoverFrame({ width: 600, height: 400 }, { width: 300, height: 200 });
assert.equal(plain.width, 300);
assert.equal(plain.height, 200);
assert.equal(plain.left, 0);
assert.equal(plain.top, 0);

// The current trail map includes its entire panorama in one image per biome.
const { TRAIL_MAP_ART, trailMapArtFor } = readRegistry('src/data/trailMaps.js', ['TRAIL_MAP_ART', 'trailMapArtFor']);
const groups = [...new Set(Object.values(TRAIL_SCENE_GROUPS))].filter(group => group !== 'gym').sort();
assert.equal(groups.length, 16);
assert.deepEqual(Object.keys(TRAIL_MAP_ART).sort(), groups);
assert.equal(trailMapArtFor('unknown'), TRAIL_MAP_ART.forest);
const maps = new Set();
for (const group of groups) {
  const art = trailMapArtFor(group);
  assert.equal(art, TRAIL_MAP_ART[group]);
  assert.ok(art.source.endsWith('/trails-v2/' + group + '.png'));
  const png = readFileSync(art.source);
  assert.equal(png.readUInt32BE(16), art.width);
  assert.equal(png.readUInt32BE(20), art.height);
  maps.add(art.source);
}
assert.equal(maps.size, groups.length);
console.log('ok   20 scene crops / 5 sheets, the primary hiking vista and 3 materials resolve exclusively to current pixel art');
console.log('ok   ' + ROUTES.length + ' trail scene mappings and title/home/town/gym coverage remain complete');
console.log('ok   ' + frames + ' phone/desktop crop placements expose no atlas neighbours');
console.log('ok   16 distinct trail maps with verified dimensions and biome assignments');
