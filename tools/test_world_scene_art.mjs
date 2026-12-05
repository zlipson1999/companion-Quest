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

// Trail horizons are authored as independent panoramic rows. Validate them
// alongside the original scenes, so adding biome art cannot mask a regression
// in title, town, rooms, battle backgrounds, or their existing crop geometry.
const { TRAIL_HORIZONS, trailHorizonFor } = readRegistry('src/data/trailHorizons.js',
  ['TRAIL_HORIZONS', 'trailHorizonFor']);
const biomeGroups = [...new Set(Object.values(TRAIL_SCENE_GROUPS))].filter((group) => group !== 'gym').sort();
assert.equal(biomeGroups.length, 16);
assert.deepEqual(Object.keys(TRAIL_HORIZONS).sort(), biomeGroups, 'Every existing trail biome has its own panoramic horizon');
assert.equal(trailHorizonFor('unknown'), TRAIL_HORIZONS.forest);
const horizonSheets = new Map();
const uniqueHorizonFrames = new Set();
let horizonPlacements = 0;
for (const [group, art] of Object.entries(TRAIL_HORIZONS)) {
  assert.equal(trailHorizonFor(group), art, `${group}: lookup returns its own registered horizon`);
  assert.ok(/\/assets\/handheld-world\/trail-horizons-[a-d]\.png$/.test(art.source),
    `${group}: horizon uses the current authored atlas`);
  const png = readFileSync(art.source);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${group}: source has a PNG signature`);
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  const sheetWidth = png.readUInt32BE(16), sheetHeight = png.readUInt32BE(20);
  assert.equal(sheetWidth, sheetHeight, `${group}: four panoramic rows share a square source atlas`);
  assert.equal(art.sheet[0], sheetWidth);
  assert.equal(art.sheet[1], sheetHeight);
  const [x, y, width, height] = art.frame;
  assert.ok([x, y, width, height].every(Number.isInteger), `${group}: crop coordinates use whole source pixels`);
  assert.ok(x >= 0 && y >= 0 && width > 0 && height > 0
    && x + width <= sheetWidth && y + height <= sheetHeight, `${group}: crop stays inside the actual PNG`);
  assert.equal(art.width, width);
  assert.equal(art.height, height);
  assert.ok(width >= height * 3, `${group}: scene is a wide horizon rather than a full-screen road painting`);
  const row = Math.floor(y / (sheetHeight / 4));
  assert.ok(row >= 0 && row < 4 && y + height <= (row + 1) * sheetHeight / 4,
    `${group}: crop never crosses into a neighbouring panorama row`);
  if (!horizonSheets.has(art.source)) horizonSheets.set(art.source, []);
  horizonSheets.get(art.source).push({ group, row, x, y, width, height });
  uniqueHorizonFrames.add(`${art.source}:${art.frame.join(',')}`);
  for (const bounds of [{ width: 320, height: 64 }, { width: 390, height: 128 },
    { width: 844, height: 48 }, { width: 1365, height: 180 }]) {
    for (const focus of [0, 0.5, 1]) {
      const display = sceneCoverFrame(art, bounds, focus, focus);
      const scale = display.width / sheetWidth;
      const left = display.left + x * scale, top = display.top + y * scale;
      assert.ok(left <= 0.00001 && top <= 0.00001, `${group}: horizon covers the distant viewport origin`);
      assert.ok(left + width * scale >= bounds.width - 0.00001,
        `${group}: the distant viewport exposes no neighbouring column`);
      assert.ok(top + height * scale >= bounds.height - 0.00001,
        `${group}: the distant viewport exposes no neighbouring panorama row`);
      assert.ok(Object.values(display).filter((value) => typeof value === 'number').every(Number.isFinite));
      horizonPlacements += 1;
    }
  }
}
assert.equal(horizonSheets.size, 4, 'Sixteen horizons share four current source atlases');
assert.equal(uniqueHorizonFrames.size, 16, 'Each biome has a distinct panorama frame');
for (const rows of horizonSheets.values()) {
  assert.equal(rows.length, 4);
  assert.equal(new Set(rows.map(({ row }) => row)).size, 4, 'Each atlas registers one independent crop per row');
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const a = rows[i], b = rows[j];
      const overlaps = a.x < b.x + b.width && a.x + a.width > b.x
        && a.y < b.y + b.height && a.y + a.height > b.y;
      assert.ok(!overlaps, `${a.group}/${b.group}: separate biome crops never overlap`);
    }
  }
}
for (const route of ROUTES) {
  const group = TRAIL_SCENE_GROUPS[route.id];
  assert.equal(trailHorizonFor(group), TRAIL_HORIZONS[group], `${route.id}: existing route selects its biome panorama`);
}
console.log('ok   20 scene crops / 5 sheets, the primary hiking vista and 3 materials resolve exclusively to current pixel art');
console.log('ok   ' + ROUTES.length + ' trail scene mappings and title/home/town/gym coverage remain complete');
console.log('ok   ' + frames + ' phone/desktop crop placements expose no atlas neighbours');
console.log('ok   16 dedicated biome horizons / 4 actual PNG atlases pass frame dimensions, unique rows and route lookup checks');
console.log('ok   ' + horizonPlacements + ' narrow/phone/landscape/desktop horizon placements expose no atlas neighbours');
