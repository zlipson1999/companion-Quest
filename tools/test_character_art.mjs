// The rendered frame must belong to the selected creature, outfit and gait.
// Validate the V14 pose registry, player wardrobe and stationary opponents.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCharacterArt } from './read-character-art.mjs';

await import('./register-esm.mjs');
const { CREATURES, OBSTACLE_IDS } = await import('../src/data/creatures.js');
const { WARDROBE_GARMENTS, TRAINING_OUTFIT_IDS, basePlayerOutfit } = await import('../src/data/wardrobe.js');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const compact = JSON.parse(readFileSync(resolve(root, 'assets/illustrated/characters/compact-manifest.json'), 'utf8'));
const { ILLUSTRATED_COMPANIONS: stills, ILLUSTRATED_PEOPLE: people, fieldRegistry,
  illustratedArtFor, silhouetteColorFor, HUMAN_WORLD_ASPECT } = readCharacterArt(basePlayerOutfit);
const roster = Object.values(CREATURES).map(c => c.sprite).sort();
const obstacles = OBSTACLE_IDS.map(id => CREATURES[id].sprite);
const playable = roster.filter(key => !obstacles.includes(key));
assert.equal(roster.length, 190);
assert.equal(playable.length, 174);
assert.deepEqual(Object.keys(stills).sort(), roster);
assert.deepEqual(Object.keys(fieldRegistry).sort(), playable);
const kits = ['hero_man', 'hero_woman', 'hero_nonbinary'].flatMap((who) => ['pace', 'grove', 'spark'].map((kit) => `${who}:${kit}`));
kits.push('coach_maple:default', 'hero_rowan:default');
assert.deepEqual(Object.keys(people).sort(), kits.sort(), 'Every player outfit and both named NPCs need directional frames');

const imageCache = new Map();
function pngDimensions(path) {
  if (!imageCache.has(path)) {
    const data = readFileSync(path);
    assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${path} is a PNG`);
    assert.equal(data[25], 6, `${path} keeps its alpha channel`);
    imageCache.set(path, [data.readUInt32BE(16), data.readUInt32BE(20)]);
  }
  return imageCache.get(path);
}
function validate(key, art, count) {
  const [width, height] = pngDimensions(art.source);
  assert.deepEqual(Array.from(art.sheet), [width, height], `${key}: source dimensions`);
  const frames = art.frames || [art.frame];
  assert.equal(frames.length, count, `${key}: complete animation`);
  assert.equal(new Set(frames.map((frame) => frame.join(','))).size, count, `${key}: each pose has its own authored cell`);
  for (const [x, y, w, h] of frames) {
    assert.ok([x, y, w, h].every(Number.isInteger), `${key}: integer crop bounds`);
    assert.ok(w > 8 && h > 8 && x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${key}: no empty or out-of-bounds crop`);
    if (art.extent) assert.ok(art.extent[0] >= w && art.extent[1] >= h, `${key}: one scale contains every gait pose`);
  }
}
for (const [key, art] of Object.entries(stills)) validate(key, art, 1);
for (const [key, art] of Object.entries(people)) validate(key, art, 12);

// Check each current kit against its recorded output hash.
assert.deepEqual(compact.assets.map(({ id }) => id).sort(), kits.map((kit) => kit.replaceAll('_', '-').replace(':', '-')).sort());
for (const asset of compact.assets) {
  assert.ok(asset.prompt.length > 100, `${asset.id}: preserve the complete redraw brief`);
  assert.equal(createHash('sha256').update(readFileSync(resolve(root, asset.output))).digest('hex'), asset.output_sha256, asset.id);
}
assert.equal(HUMAN_WORLD_ASPECT, compact.world_aspect, 'Room/trail footprints agree with the authored atlas contract');
for (const [key, art] of Object.entries(people)) assert.equal(art.aspect, HUMAN_WORLD_ASPECT, `${key}: shared compact body footprint`);
for (const gender of ['man', 'woman', 'nonbinary']) {
  for (const outfit of [...TRAINING_OUTFIT_IDS, ...WARDROBE_GARMENTS.map(({ id }) => id)]) {
    const base = basePlayerOutfit(outfit);
    for (const [column, direction] of ['down', 'left', 'right', 'up'].entries()) {
      for (const [row, suffix] of ['', '_a', '_b'].entries()) {
        const art = illustratedArtFor(`hero_${gender}_${direction}${suffix}`, { outfit });
        assert.equal(art.source, people[`hero_${gender}:${base}`].source, `${gender} keeps ${outfit}`);
        assert.equal(art.frame, people[`hero_${gender}:${base}`].frames[row * 4 + column], `${gender}: ${direction} pose ${row}`);
        assert.equal(art.aspect, HUMAN_WORLD_ASPECT, `${gender}: every direction/stride preserves its footprint`);
        assert.equal(art.direction, direction, 'Wearable orientation follows the actual body frame');
        assert.equal(art.pose, row, 'Wearable anchors receive the actual standing/stride pose');
      }
    }
  }
}
for (const id of obstacles) {
  const art = illustratedArtFor(id);
  assert.ok(art.source.includes('/companions-authored/') && !art.source.includes('/field14/'));
  assert.equal(art.frame, stills[id].frame);
}
for (const id of playable) {
  for (const facing of ['left', 'right', 'down', 'up']) {
    for (let cycle = 0; cycle < 4; cycle++) {
      const opts = { locomotion: true, walking: true, facing, cycle };
      const gait = illustratedArtFor(id, opts);
      validate(id, gait, 1);
      const base = facing === 'up' ? 1 : 0;
      assert.equal(gait.slot, base + (cycle % 2 ? 0 : 2), id);
      assert.equal(illustratedArtFor(id, { ...opts, reduceMotion: true }).slot, base);
      assert.equal(illustratedArtFor(id, { ...opts, walking: false }).slot, base);
    }
  }
}
assert.equal(illustratedArtFor('hero_man_left_b', { outfit: 'grove', reduceMotion: true }).frame, people['hero_man:grove'].frames[1]);
assert.equal(illustratedArtFor('hero_down').source, people['hero_woman:pace'].source, 'Legacy saves still use the illustrated player');
assert.equal(illustratedArtFor('coach_maple').source, people['coach_maple:default'].source, 'Legacy coach keys are illustrated');
assert.equal(illustratedArtFor('portrait_nonbinary').source, people['hero_nonbinary:spark'].source, 'Menus and world share the same character identity');
assert.equal(illustratedArtFor('missing_creature'), null, 'Unknown art uses the neutral placeholder, never a substitute creature');
assert.equal(silhouetteColorFor(['transparent', '#203e52', '#203e52', '#203e52']), '#203e52', 'Unknown Index and World Map forms retain their silhouette');
assert.equal(silhouetteColorFor(['transparent', '#12345a', '#83cfe3']), undefined, 'A normal outfit palette is not a silhouette');
assert.equal(silhouetteColorFor('grove'), undefined, 'Known companions retain their authored colors');
assert.equal(silhouetteColorFor(null, true), '#203e52', 'New callers can request an explicit silhouette');
assert.equal(silhouetteColorFor(null, '#345678'), '#345678', 'An explicit silhouette can match the surrounding UI');
console.log(`ok   ${roster.length} illustrated creatures and ${playable.length} walk cycles`);
console.log(`ok   all ${playable.length} playable companion stages have authored rear idle and opposite-foot poses`);
console.log(`ok   ${kits.length} human kits, nine closet outfits × three genders × four directions × three poses`);
console.log(`ok   ${imageCache.size} transparent atlases: valid crops, shared gait scale and deterministic pose selection`);
console.log('ok   idle, turning, legacy saves, outfit identity and reduced motion');
console.log('ok   11 compact human atlases with durable prompts, output hashes and shared room/trail aspect');
