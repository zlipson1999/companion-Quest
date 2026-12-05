// Runtime object art must cover every existing item, reward and habit without
// silently falling back to the archived raster or indexed artwork.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { ITEMS } from '../src/data/items.js';
import { REGIONAL_BADGES } from '../src/data/badges.js';
import { TOKENS } from '../src/data/quests.js';
import { MODULES, FALLBACK_SPRITE } from '../src/modules/index.js';
import { CREATURES } from '../src/data/creatures.js';
import { CHARACTERS, COACH_PORTRAIT, coachSprite, playerPortrait, playerSprite, rowanSprite, wardenSprite } from '../src/data/characters.js';
import { OUTFITS } from '../src/data/outfits.js';
import { WARDENS } from '../src/data/wardens.js';
import { HANDHELD_ICONS, TOKEN_ICON_KEYS, handheldIconFor } from '../src/data/handheldIcons.js';

const items = Object.values(ITEMS).map(({ sprite }) => sprite);
const badges = REGIONAL_BADGES.map(({ sprite }) => sprite);
const modules = [...MODULES.map(({ sprite }) => sprite), FALLBACK_SPRITE];
const tokens = TOKENS.map(({ id }) => TOKEN_ICON_KEYS[id]);
const expected = [...items, ...badges, ...modules, ...tokens, 'ui_art_pending'];
assert.equal(new Set(expected).size, expected.length, 'Each game object has a stable, distinct icon key');
assert.deepEqual(Object.keys(HANDHELD_ICONS).sort(), expected.sort(), 'The redraw registry covers the complete live game object list');
assert.deepEqual(Object.keys(TOKEN_ICON_KEYS).sort(), TOKENS.map(({ id }) => id).sort(), 'Every Quest Token has its existing emblem');

const supported = new Set(['path', 'circle', 'ellipse', 'rect', 'g']);
function validateShape(shape, key) {
  assert.ok(supported.has(shape.type), `${key}: the native/web renderer supports ${shape.type}`);
  for (const [name, value] of Object.entries(shape)) {
    if (typeof value === 'number') assert.ok(Number.isFinite(value), `${key}: ${name} is finite`);
  }
  if (shape.type === 'path') assert.ok(/^M/.test(shape.d) && !/NaN|undefined/.test(shape.d), `${key}: valid path data`);
  if (shape.type === 'g') {
    assert.ok(shape.children.length, `${key}: no empty drawing group`);
    shape.children.forEach((child) => validateShape(child, key));
  }
}
for (const [key, icon] of Object.entries(HANDHELD_ICONS)) {
  assert.ok(icon.label && icon.kind && icon.shapes.length, `${key}: complete icon metadata`);
  icon.shapes.forEach((shape) => validateShape(shape, key));
}

const renderer = readFileSync(new URL('../src/components/PixelSprite.js', import.meta.url), 'utf8');
for (const archivedImport of ['data/sprites', 'data/spriteStandins', 'data/itemImages', 'data/companionImages', 'data/portraitImages', "'./PixelArt'"]) {
  assert.ok(!renderer.includes(archivedImport), `Runtime sprites must not reintroduce ${archivedImport}`);
}
assert.ok(renderer.includes('handheldIconFor(spriteKey)'), 'Game objects use the new vector registry');
assert.ok(renderer.includes('requestedArt ? requestedArt.aspect : 1'), 'An atlas failure retains its requested footprint');
assert.ok(renderer.includes('iconKey="ui_art_pending"'), 'A missing atlas uses a quiet new UI emblem');
assert.equal(handheldIconFor('missing_creature'), null, 'The icon registry cannot stand in for a creature');
assert.equal(HANDHELD_ICONS.ui_art_pending.kind, 'placeholder');

// Resolve the real game tables through the current art selector. Assets are
// represented by their real project paths so the test remains independent of
// React Native's bundler, while still checking the production selector.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const provenance = JSON.parse(readFileSync(resolve(root, 'assets/illustrated/ui-icons/provenance.json'), 'utf8'));
assert.deepEqual(provenance.assets.map(({ key }) => key).sort(), Object.keys(HANDHELD_ICONS).sort(), 'Every current icon retains its authorship and identity record');
assert.equal(createHash('sha256').update(readFileSync(resolve(root, provenance.vector_source))).digest('hex'), provenance.vector_source_sha256, 'The recorded vector source is the source being rendered');
for (const asset of provenance.assets) {
  assert.ok(asset.preserved_form && asset.vector_source, `${asset.key}: identity and redraw source remain documented`);
  if (asset.identity_reference) {
    assert.equal(createHash('sha256').update(readFileSync(resolve(root, asset.identity_reference))).digest('hex'), asset.identity_reference_sha256, `${asset.key}: the identity reference remains intact`);
  }
}
const registryPath = resolve(root, 'src/data/illustratedCharacters.js');
const registry = runInNewContext(
  readFileSync(registryPath, 'utf8').replaceAll('export const ', 'const ')
    + '\n({ ILLUSTRATED_COMPANIONS, ILLUSTRATED_PEOPLE, COMPANION_WALKS });',
  { require: (path) => resolve(dirname(registryPath), path) },
);
const rearPath = resolve(root, 'src/data/companionRear.js');
Object.assign(registry, runInNewContext(
  readFileSync(rearPath, 'utf8').replaceAll('export const ', 'const ') + '\n({ COMPANION_REAR_WALKS });',
  { require: (path) => resolve(dirname(rearPath), path) },
));
registry.basePlayerOutfit = (await import('../src/data/wardrobe.js')).basePlayerOutfit;
const { illustratedArtFor } = runInNewContext(
  readFileSync(resolve(root, 'src/data/characterArt.js'), 'utf8')
    .replace(/^import .*;$/gm, '').replaceAll('export const ', 'const ').replaceAll('export function ', 'function ')
    + '\n({ illustratedArtFor });', registry,
);
for (const creature of Object.values(CREATURES)) {
  for (const walking of [false, true]) {
    const art = illustratedArtFor(creature.sprite, { walking, locomotion: walking });
    assert.equal(art && art.kind, 'companion', `${creature.id}: current creature art is mandatory`);
    assert.ok(art.source.includes('/assets/illustrated/companions-'), `${creature.id}: no original master can be displayed`);
  }
}
let humanPoses = 0;
for (const direction of ['down', 'left', 'right', 'up']) {
  for (const frame of [0, 1, 2]) {
    const callers = [coachSprite(direction, frame), rowanSprite(direction, frame), ...Object.values(WARDENS).map(({ kit }) => wardenSprite(kit, direction, frame))];
    for (const { id } of CHARACTERS) {
      for (const { id: outfit } of OUTFITS) {
        const key = playerSprite(id, direction, frame);
        const art = illustratedArtFor(key, { outfit });
        assert.equal(art && art.kind, 'person', `${key}/${outfit}: current compact person art is mandatory`);
        assert.ok(art.source.endsWith(`hero-${id}-${outfit}.png`), `${key}: the selected outfit retains its identity`);
        humanPoses += 1;
      }
    }
    for (const key of callers) assert.equal(illustratedArtFor(key)?.kind, 'person', `${key}: NPC/Warden art resolves to a compact kit`);
  }
}
for (const key of [...CHARACTERS.map(({ id }) => playerPortrait(id)), COACH_PORTRAIT, 'hero_down', 'coach_maple']) {
  assert.equal(illustratedArtFor(key)?.kind, 'person', `${key}: portraits and legacy save aliases resolve to current art`);
}
assert.equal(illustratedArtFor('missing_creature'), null, 'Unknown creature IDs never substitute another body');

console.log(`ok   ${items.length} inventory/charm objects, ${badges.length} badges, ${modules.length} habit icons and ${tokens.length} Quest Tokens use new art`);
console.log('ok   47 original vector icons plus one neutral fallback, with no archived renderer path');
console.log(`ok   every active creature (${Object.keys(CREATURES).length}), player outfit (${humanPoses} poses), NPC, Warden and portrait resolves to current illustrated art`);

