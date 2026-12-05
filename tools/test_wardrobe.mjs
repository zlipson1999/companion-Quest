// Exercise the real closet controls and actual outfit reducer. Clothing is a
// preview until Wear is pressed, and its saved field remains purely cosmetic.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import * as wardrobe from '../src/data/wardrobe.js';
import { OUTFITS } from '../src/data/outfits.js';
import { playerSprite } from '../src/data/characters.js';
import { packColors } from '../src/theme/packColors.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const text = (path) => readFileSync(resolve(root, path), 'utf8');
const compile = (path) => transformSync(text(path), { babelrc: false, configFile: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'] }).code;
const plain = (value) => JSON.parse(JSON.stringify(value));
const close = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-7, `${message}: ${a} != ${b}`);
const load = (path, dependencies) => {
  const exports = {};
  runInNewContext(compile(path), { exports, require: (name) => {
    assert.ok(name in dependencies, `${path}: unexpected dependency ${name}`); return dependencies[name];
  } });
  return exports;
};
const reducerSource = text('src/state/GameContext.js');
const reducer = runInNewContext(reducerSource.slice(reducerSource.indexOf('function reducer('),
  reducerSource.indexOf('const GameContext =')) + '\nreducer;', {
  validPlayerOutfit: wardrobe.validPlayerOutfit, hydrateSave,
});
const manifest = JSON.parse(text('assets/handheld-world/wardrobe-v1/manifest.json'));
const sourcePath = resolve(root, 'assets/handheld-world/wardrobe-v1/clothing.png');
const clothing = load('src/data/clothingArt.js', {
  '../../assets/handheld-world/wardrobe-v1/manifest.json': manifest,
  '../../assets/handheld-world/wardrobe-v1/clothing.png': sourcePath,
  './wardrobe': wardrobe,
});
const collection = [...wardrobe.WARDROBE_GARMENTS, ...OUTFITS];
const starterNames = {
  man: ['Harbor Stripes', 'Trail Jacket'],
  woman: ['Coral Raglan', 'Plum Knit'],
  nonbinary: ['Oat Hoodie', 'Field Vest'],
};
assert.equal(wardrobe.WARDROBE_GARMENTS.length, 6);
assert.equal(OUTFITS.length, 3);
assert.equal(new Set(collection.map(({ id }) => id)).size, 9, 'Six garments and three original outfits are distinct closet choices');
assert.deepEqual(wardrobe.TRAINING_OUTFIT_IDS, OUTFITS.map(({ id }) => id), 'Legacy outfit ids remain unchanged');
for (const entry of collection) assert.ok(wardrobe.validPlayerOutfit(entry.id));
for (const entry of wardrobe.WARDROBE_GARMENTS) assert.ok(wardrobe.TRAINING_OUTFIT_IDS.includes(entry.base));

function fixture(gender = 'man', outfit = 'grove') {
  return hydrateSave({ ...structuredClone(FRESH), started: true, goalId: 'root', playerGender: gender,
    playerOutfit: outfit, credits: 37, bag: { apple: 2, knot: 3, water: 1 },
    stats: { ...FRESH.stats, totalSteps: 4250, distanceMi: 2.125, reps: 35, exercises: { squat: 35 } },
    party: [{ id: 'sproutle', baseId: 'sproutle', xp: 120, bond: 14, evo: 6, hp: 30 }],
  });
}
function mount(initialState, width = 390, height = 780) {
  let state = initialState, index = 0, tree;
  const local = [], dispatches = [], navigation = [], sounds = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState: (initial) => {
      const slot = index++;
      if (!(slot in local)) local[slot] = typeof initial === 'function' ? initial() : initial;
      return [local[slot], (next) => { local[slot] = typeof next === 'function' ? next(local[slot]) : next; }];
    },
  };
  const components = Object.fromEntries(['Screen', 'PixelText', 'PixelSprite', 'PixelButton', 'TrailAction'].map((name) => [name, name]));
  const screen = load('src/screens/WardrobeScreen.js', {
    react: { __esModule: true, default: React, ...React },
    'react-native': { View: 'View', Pressable: 'Pressable', ScrollView: 'ScrollView', useWindowDimensions: () => ({ width, height }) },
    '../components': components, '../components/CroppedSprite': { __esModule: true, default: 'CroppedSprite' },
    '../state': { useGame: () => ({ state, dispatch: (action) => { dispatches.push(action); state = reducer(state, action); } }) },
    './navContext': { useNav: () => ({ goBack: () => navigation.push('back'), navigate: (name) => navigation.push(name) }) },
    '../data/characters': { playerSprite }, '../data/outfits': { OUTFITS },
    '../data/wardrobe': wardrobe, '../data/clothingArt': clothing,
    '../theme': { tokens: {}, space: {} }, '../audio': { playSfx: (value) => sounds.push(value) },
  });
  const nodes = (node) => Array.isArray(node) ? node.flatMap(nodes) : node && typeof node === 'object' && 'type' in node
    ? [node, ...Object.values(node.props).flatMap(nodes)] : [];
  const render = () => { index = 0; tree = screen.default(); };
  const find = (type, label) => nodes(tree).find((node) => node.type === type && (label === undefined
    || node.props.label === label || node.props.accessibilityLabel === label));
  const press = (type, label) => {
    const button = find(type, label); assert.ok(button, `${width}x${height}: ${label} is reachable`);
    assert.equal(Boolean(button.props.disabled), false, `${label} is enabled`); button.props.onPress(); render();
  };
  render();
  return { press, find, nodes: () => nodes(tree), state: () => state, dispatches, navigation, sounds,
    preview: () => nodes(tree).find((node) => node.type === 'PixelSprite' && node.props.backpack) };
}

let selections = 0;
for (const gender of ['man', 'woman', 'nonbinary']) for (const [width,height] of [[320,568],[844,390],[1280,900]]) {
  const initial = fixture(gender), app = mount(initial, width, height);
  const starterLabels = [...starterNames[gender], ...OUTFITS.map(({ name }) => name)].map((name) => 'Try on ' + name);
  assert.deepEqual(app.nodes().filter(({ type }) => type === 'Pressable').map(({ props }) => props.accessibilityLabel),
    starterLabels, 'The closet opens with the chosen identity’s two starter garments and three shared kits');
  assert.equal(app.find('PixelButton', 'Wearing this').props.disabled, true);
  app.press('PixelButton', 'All outfits');
  assert.equal(app.nodes().filter(({ type }) => type === 'Pressable').length, 9, 'Browsing all outfits preserves access to every garment');
  for (const entry of collection) {
    const before = app.state(), dispatchCount = app.dispatches.length;
    app.press('Pressable', 'Try on ' + entry.name);
    assert.equal(app.state(), before, 'Trying on clothing cannot mutate persisted game state');
    assert.equal(app.dispatches.length, dispatchCount, 'Preview is not a reducer action');
    assert.equal(app.preview().props.outfit, entry.id, 'The mirror shows the selected garment');
    assert.equal(app.nodes().filter(({ type, props }) => type === 'Pressable' && props.accessibilityState.selected).length, 1);
    for (const direction of ['down','left','up','right']) {
      assert.equal(app.preview().props.spriteKey, playerSprite(gender, direction), 'Turning preserves the selected identity');
      assert.equal(app.preview().props.backpack, true, 'The backpack is shown in every mirror direction');
      app.press('TrailAction', 'Turn around');
    }
    assert.equal(app.state(), before, 'Rotating the preview cannot equip, spend, or grant anything');
    if (before.playerOutfit !== entry.id) {
      app.press('PixelButton', 'Wear this outfit');
      assert.equal(app.dispatches.length, dispatchCount + 1);
      assert.deepEqual(plain(app.dispatches.at(-1)), { type: 'SET_PLAYER_OUTFIT', payload: { outfitId: entry.id } });
      assert.equal(app.state().playerOutfit, entry.id);
      assert.deepEqual(Object.keys(app.state()).filter((key) => app.state()[key] !== before[key]), ['playerOutfit'],
        'The actual reducer changes exactly the cosmetic outfit field');
      assert.equal(app.state().bag, before.bag);
      assert.equal(app.state().stats, before.stats);
      assert.equal(app.state().party, before.party);
      assert.equal(app.state().playerGender, gender);
      assert.equal(app.find('PixelButton', 'Wearing this').props.disabled, true);
    }
    const hydrated = reducer(FRESH, { type: 'HYDRATE', payload: plain(app.state()) });
    assert.equal(hydrated.playerOutfit, entry.id, 'The actual save hydration preserves every new and original outfit id');
    assert.equal(hydrated.playerGender, gender);
    assert.deepEqual(plain(hydrated.bag), plain(app.state().bag));
    const reopened = mount(hydrated, width, height);
    assert.equal(reopened.preview().props.outfit, entry.id, 'Reopening the closet starts with the outfit actually worn');
    assert.equal(reopened.find('PixelButton', 'Wearing this').props.disabled, true);
    selections += 1;
  }
  app.press('TrailAction', 'Open backpack');
  app.press('PixelButton', 'Back to room');
  assert.deepEqual(app.navigation, ['bag','back'], 'Closet routes to the real bag and the previous room');
}
const existing = mount(fixture('man', 'plum-knit'));
assert.equal(existing.find('Pressable', 'Try on Plum Knit').props.accessibilityState.selected, true,
  'An outfit already worn on an older save appears on the starter rail');
existing.press('PixelButton', 'All outfits');
existing.press('Pressable', 'Try on Oat Hoodie');
existing.press('PixelButton', 'Starter outfits');
assert.equal(existing.preview().props.outfit, 'plum-knit', 'Returning to the starter rail restores the worn preview');
assert.equal(existing.dispatches.length, 0, 'Switching rails never equips an outfit');
assert.equal(wardrobe.starterWardrobeGarments(null).length, 6, 'An unknown identity can browse the existing collection');
const invalidState = fixture();
for (const outfitId of [undefined, null, '', 'missing-coat', '__proto__', 123, {}, []]) {
  assert.equal(reducer(invalidState, { type: 'SET_PLAYER_OUTFIT', payload: { outfitId } }), invalidState,
    'Invalid outfit ids are rejected without changing state');
}
assert.equal(reducer(invalidState, { type: 'SET_PLAYER_OUTFIT' }), invalidState, 'Missing payload is rejected');
const unchosen = { ...invalidState, playerGender: null };
assert.equal(reducer(unchosen, { type: 'SET_PLAYER_OUTFIT', payload: { outfitId: 'cream-hoodie' } }), unchosen,
  'The closet cannot bypass initial character selection');

const png = readFileSync(sourcePath);
assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
assert.equal(png[25], 6, 'The original clothing sheet keeps RGBA transparency');
assert.deepEqual(manifest.sheet, [png.readUInt32BE(16), png.readUInt32BE(20)]);
assert.equal(createHash('sha256').update(png).digest('hex'), manifest.sha256, 'Generated source pixels remain byte-identical');
assert.equal(manifest.frames.length, 6);
const crops = new Set();
for (const garment of wardrobe.WARDROBE_GARMENTS) for (const [column,direction] of ['down','left','right','up'].entries()) {
  const art = clothing.clothingArtFor(garment.id, direction), [x,y,w,h] = art.frame;
  assert.deepEqual(plain(art.frame), manifest.frames[garment.row][column]);
  assert.equal(art.source, sourcePath);
  assert.ok([x,y,w,h].every(Number.isInteger) && x >= 0 && y >= 0 && w > 0 && h > 0
    && x + w <= manifest.sheet[0] && y + h <= manifest.sheet[1], 'Every garment direction has an in-bounds nonempty crop');
  crops.add(art.frame.join(','));
  close(art.aspect, h / w, 'Garment icon retains authored proportions');
}
assert.equal(crops.size, 24, 'Six garments have four distinct authored views');
for (const id of wardrobe.TRAINING_OUTFIT_IDS) assert.equal(clothing.clothingArtFor(id), null, 'Original outfit kits need no clothing overlay');
assert.equal(clothing.clothingArtFor('not-an-outfit'), null);

// Render the actual wearable component over the actual resolved body frames.
const registryPath = resolve(root, 'src/data/illustratedCharacters.js');
const registry = runInNewContext(text('src/data/illustratedCharacters.js').replaceAll('export const ', 'const ')
  + '\n({ ILLUSTRATED_COMPANIONS, ILLUSTRATED_PEOPLE, COMPANION_WALKS });', { require: (path) => resolve(dirname(registryPath), path) });
registry.COMPANION_REAR_WALKS = {};
registry.basePlayerOutfit = wardrobe.basePlayerOutfit;
const { illustratedArtFor, silhouetteColorFor } = runInNewContext(text('src/data/characterArt.js').replace(/^import .*;$/gm, '')
  .replaceAll('export const ', 'const ').replaceAll('export function ', 'function ') + '\n({ illustratedArtFor, silhouetteColorFor });', registry);
const React = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
const wearable = load('src/components/CharacterWearables.js', {
  react: { __esModule: true, default: React },
  'react-native': { Image: 'Image', Platform: { OS: 'web' }, View: 'View' },
  'react-native-svg': { __esModule: true, default: 'Svg', G: 'G', Path: 'Path', Rect: 'Rect' },
  '../data/clothingArt': clothing, '../theme/packColors': { packColors },
});
const renderNodes = (node) => Array.isArray(node) ? node.flatMap(renderNodes)
  : node && typeof node === 'object' && 'type' in node ? typeof node.type === 'function'
    ? renderNodes(node.type(node.props)) : [node, ...Object.values(node.props).flatMap(renderNodes)] : [];
let overlays = 0;
for (const gender of ['man','woman','nonbinary']) for (const garment of wardrobe.WARDROBE_GARMENTS) {
  for (const direction of ['down','left','right','up']) for (const [pose,suffix] of ['', '_a', '_b'].entries()) {
    const art = illustratedArtFor(`hero_${gender}_${direction}${suffix}`, { outfit: garment.id });
    assert.equal(art.source, registry.ILLUSTRATED_PEOPLE[`hero_${gender}:${garment.base}`].source);
    assert.equal(art.direction, direction); assert.equal(art.pose, pose);
    const view = wearable.default({ art, size: 48, outfit: garment.id, backpack: true });
    const nodes = renderNodes(view), clothes = nodes.find(({ props }) => props.testID === 'character-clothing');
    const pack = nodes.find(({ props }) => props.testID === 'character-backpack');
    assert.ok(clothes && pack, 'Both the selected garment and carried pack are present');
    const body = view.props.style, cut = clothes.props.style;
    assert.ok(body.left >= 0 && body.top >= 0 && body.left + body.width <= 48 + 1e-7
      && body.top + body.height <= 48 * art.aspect + 1e-7, 'Wearables follow the full cropped body inside its reserved footprint');
    assert.ok(cut.left >= 0 && cut.left + cut.width <= body.width + 1e-7, 'Clothing stays on the body horizontally');
    assert.ok(cut.top >= body.height * 0.4 && cut.top + cut.height <= body.height * 0.85,
      'Clothing remains below the face and above the feet for standing and stride poses');
    assert.equal(cut.overflow, 'hidden', 'A garment crop cannot leak neighboring atlas cells');
    close(pack.props.width, body.width, 'Pack tracks cropped-body width');
    close(pack.props.height, body.height, 'Pack tracks cropped-body height');
    const unclothed = renderNodes(wearable.default({ art, size: 48, outfit: garment.base, backpack: true }));
    assert.ok(!unclothed.some(({ props }) => props.testID === 'character-clothing'));
    assert.ok(unclothed.some(({ props }) => props.testID === 'character-backpack'), 'Original outfits still carry the same pack');
    overlays += 1;
  }
}
assert.equal(wearable.default({ art: { kind: 'companion' }, size: 48, outfit: 'cream-hoodie', backpack: true }), null,
  'Companions never inherit human clothes or a backpack');
// PixelSprite must actually attach those layers to the rendered person. This
// catches a correct wardrobe component that is never used by the world.
class MotionValue {
  constructor(value) { this.value = value; }
  interpolate() { return 0; }
}
const idleReact = { ...React, useEffect: () => {}, useRef: (value) => ({ current: value }),
  useState: (value) => [typeof value === 'function' ? value() : value, () => {}] };
const pixels = load('src/components/PixelSprite.js', {
  react: { __esModule: true, default: idleReact, ...idleReact },
  'react-native': { View: 'View', Easing: {}, Animated: { View: 'AnimatedView', Value: MotionValue,
    ValueXY: class { constructor(value) { this.x = new MotionValue(value.x); this.y = new MotionValue(value.y); } },
    add: () => 0, multiply: () => 1 } },
  '../state/useReducedMotion': { __esModule: true, default: () => false },
  '../data/characterArt': { illustratedArtFor, silhouetteColorFor },
  '../data/handheldIcons': { handheldIconFor: () => null },
  './CroppedSprite': { __esModule: true, default: 'CroppedSprite' },
  './GameIcon': { __esModule: true, default: 'GameIcon' },
  './CharacterWearables': wearable,
});
for (const direction of ['down','left','right','up']) {
  const props = { spriteKey: playerSprite('woman', direction, 1), outfit: 'trail-jacket', size: 48, backpack: true };
  const wearing = renderNodes(pixels.default(props));
  assert.ok(wearing.some(({ props: p }) => p.testID === 'character-clothing'));
  assert.ok(wearing.some(({ props: p }) => p.testID === 'character-backpack'), 'Actual PixelSprite renders the carried pack');
  const ordinary = renderNodes(pixels.default({ ...props, outfit: 'grove', backpack: false }));
  assert.ok(!ordinary.some(({ props: p }) => p.testID === 'character-backpack'), 'Unrequested backpacks do not appear on every NPC or menu figure');
  const silhouette = renderNodes(pixels.default({ ...props, silhouette: true }));
  assert.ok(!silhouette.some(({ props: p }) => p.testID === 'character-wearables'), 'Undiscovered silhouettes do not reveal colored clothes');
}
console.log(`ok   ${selections} closet choices across three identities and responsive layouts: preview, turn, explicit Wear, reentry and hydration`);
console.log('ok   actual SET_PLAYER_OUTFIT changes only outfit, rejects invalid ids and preserves identity, bag, party and fitness data');
console.log(`ok   ${overlays} actual body/garment/pack combinations remain grounded across all directions and stride poses`);
console.log('ok   six original garment designs, 24 valid directional crops and unchanged RGBA source hash');
