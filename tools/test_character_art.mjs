// The rendered frame must belong to the selected creature, outfit and gait.
// Real alpha bounds come from make_illustrated_characters.py; this verifies
// complete roster coverage, valid crops, consistent scale and pose selection.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { execFileSync } from 'node:child_process';

await import('./register-esm.mjs');
const { CREATURES, familyChain, OBSTACLE_IDS } = await import('../src/data/creatures.js');
const { WARDROBE_GARMENTS, TRAINING_OUTFIT_IDS, basePlayerOutfit } = await import('../src/data/wardrobe.js');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const compact = JSON.parse(readFileSync(resolve(root, 'assets/illustrated/characters/compact-manifest.json'), 'utf8'));
const registryPath = resolve(root, 'src/data/illustratedCharacters.js');
const registry = runInNewContext(
  readFileSync(registryPath, 'utf8').replaceAll('export const ', 'const ')
    + '\n({ ILLUSTRATED_COMPANIONS, ILLUSTRATED_PEOPLE, COMPANION_WALKS });',
  { require: (path) => resolve(dirname(registryPath), path) },
);
const { ILLUSTRATED_COMPANIONS: stills, ILLUSTRATED_PEOPLE: people, COMPANION_WALKS: walks } = registry;
const rearPath = resolve(root, 'src/data/companionRear.js');
const { COMPANION_REAR_WALKS: rear } = runInNewContext(
  readFileSync(rearPath, 'utf8').replaceAll('export const ', 'const ') + '\n({ COMPANION_REAR_WALKS });',
  { require: (path) => resolve(dirname(rearPath), path) },
);
registry.COMPANION_REAR_WALKS = rear;
registry.basePlayerOutfit = basePlayerOutfit;
const playable = new Set();
for (const first of Object.values(CREATURES).filter((creature) => creature.catchable)) {
  for (let creature = first; creature && !playable.has(creature.sprite); creature = CREATURES[creature.evolvesTo]) playable.add(creature.sprite);
}
assert.equal(playable.size, 174, 'The rear atlas covers every complete playable family');
assert.deepEqual(Object.keys(rear).sort(), [...playable].sort(), 'Every selectable companion stage has an authored rear cycle');
const layout = JSON.parse(readFileSync(resolve(root, 'assets/illustrated/companion-layouts.json'), 'utf8'));
const roster = Object.values(layout).flat().sort();
assert.equal(new Set(roster).size, 190, 'The atlas plan must cover all 190 companion and obstacle forms once');
assert.deepEqual(Object.keys(stills).sort(), roster, 'Every form must have its new illustrated portrait');
assert.deepEqual(Object.keys(walks).sort(), roster, 'Every form must have articulated locomotion');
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
for (const [key, art] of Object.entries(walks)) validate(key, art, 3);
for (const [key, art] of Object.entries(rear)) validate(`${key} rear`, art, 3);
for (const [key, art] of Object.entries(people)) validate(key, art, 12);

// The full source and prompts must survive outside the original chat. An
// asset change requires updating its provenance, not silently replacing art.
assert.deepEqual(compact.assets.map(({ id }) => id).sort(), kits.map((kit) => kit.replaceAll('_', '-').replace(':', '-')).sort());
for (const asset of compact.assets) {
  assert.ok(asset.prompt.length > 100, `${asset.id}: preserve the complete redraw brief`);
  assert.ok(asset.source_paths.includes(asset.original_identity_source), `${asset.id}: retain the original identity reference`);
  for (const [path, expectedHash] of Object.entries({ ...asset.source_sha256, [asset.output]: asset.output_sha256 })) {
    assert.ok(path.startsWith('assets/'), `${asset.id}: source remains project-relative`);
    assert.equal(createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex'), expectedHash, `${asset.id}: source/output integrity for ${path}`);
  }
}

const { illustratedArtFor, silhouetteColorFor, WALK_CYCLE, HUMAN_WORLD_ASPECT } = runInNewContext(
  readFileSync(resolve(root, 'src/data/characterArt.js'), 'utf8')
    .replace(/^import .*;$/gm, '')
    .replaceAll('export const ', 'const ')
    .replaceAll('export function ', 'function ')
    + '\n({ illustratedArtFor, silhouetteColorFor, WALK_CYCLE, HUMAN_WORLD_ASPECT });',
  registry,
);
assert.deepEqual(Array.from(WALK_CYCLE), [1, 0, 2, 0], 'A gait alternates both feet and includes the passing pose');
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
for (const id of roster) {
  assert.equal(illustratedArtFor(id).source, stills[id].source, `${id}: battle/menu portrait`);
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const art = illustratedArtFor(id, { locomotion: true, walking: true, cycle });
    assert.equal(art.frame, walks[id].frames[WALK_CYCLE[cycle]], `${id}: actual walking pose ${cycle}`);
    const left = illustratedArtFor(id, { locomotion: true, walking: true, cycle, facing: 'left' });
    assert.notEqual(left.mirror, art.mirror, `${id}: leftward movement turns the companion`);
  }
  const idle = illustratedArtFor(id, { locomotion: true, walking: false, cycle: 2 });
  assert.equal(idle.source, walks[id].source, `${id}: stopping retains the same visual scale and drawing style`);
  assert.equal(idle.frame, walks[id].frames[0], `${id}: stopping plants the feet`);
  const reduced = illustratedArtFor(id, { locomotion: true, walking: true, cycle: 2, reduceMotion: true });
  assert.equal(reduced.frame, walks[id].frames[0], `${id}: reduced motion uses the neutral pose`);
}
for (const id of playable) {
  for (let cycle = 0; cycle < 4; cycle += 1) {
    const away = illustratedArtFor(id, { locomotion: true, walking: true, cycle, facing: 'up' });
    assert.equal(away.source, rear[id].source, `${id}: forward travel uses an authored back, not a mirrored front`);
    assert.equal(away.frame, rear[id].frames[WALK_CYCLE[cycle]], `${id}: rear gait alternates the actual two feet`);
    assert.equal(away.mirror, rear[id].frameMirrors?.[WALK_CYCLE[cycle]] ?? false, `${id}: keep the authored rear pose orientation`);
  }
  const stopped = illustratedArtFor(id, { locomotion: true, facing: 'up', cycle: 3 });
  assert.equal(stopped.frame, rear[id].frames[0], `${id}: stopped trail keeps the rear idle stance`);
  const quiet = illustratedArtFor(id, { locomotion: true, walking: true, facing: 'up', cycle: 2, reduceMotion: true });
  assert.equal(quiet.frame, rear[id].frames[0], `${id}: reduced motion remains rear-facing and still`);
}
execFileSync('python3', [resolve(root, 'tools/check_companion_rear.py')], { stdio: 'inherit' });
const authored = JSON.parse(readFileSync(resolve(root, 'assets/illustrated/companions-authored/manifest.json'), 'utf8'));
for (const family of authored.families) {
  assert.deepEqual(family, familyChain(family[0]), 'Use the exact original identities and evolution order');
  for (const identity of family) {
    const sprite = CREATURES[identity].sprite;
    assert.match(stills[sprite].source, /companions-authored/);
    assert.match(walks[sprite].source, /companions-authored/);
    assert.match(rear[sprite].source, /companions-authored/);
  }
}
for (const identity of authored.stationary_opponents) {
  assert.ok(OBSTACLE_IDS.includes(identity));
  assert.match(stills[CREATURES[identity].sprite].source, /companions-authored/);
}
execFileSync('python3', [resolve(root, 'tools/authored_companion_art.py'), '--require-full-roster'], { stdio: 'inherit' });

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
console.log(`ok   ${roster.length} illustrated creatures and ${roster.length} articulated walk cycles`);
console.log(`ok   all ${playable.size} playable companion stages have authored rear idle and opposite-foot poses`);
console.log(`ok   ${kits.length} human kits, nine closet outfits × three genders × four directions × three poses`);
console.log(`ok   ${imageCache.size} transparent atlases: valid crops, shared gait scale and deterministic pose selection`);
console.log('ok   idle, turning, legacy saves, outfit identity and reduced motion');
console.log('ok   11 compact human atlases with durable prompts, original references, hashes and shared room/trail aspect');
