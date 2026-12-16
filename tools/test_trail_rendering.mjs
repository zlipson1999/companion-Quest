// The experiment may change a shared render translation, never the accepted
// journey, source artwork, relative contacts, or the trail-to-battle handoff.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as artDirection from '../src/data/artDirection.js';
import * as finite from '../src/data/finiteTrail.js';
import * as destination from '../src/data/trailDestination.js';
import * as party from '../src/data/trailParty.js';
import * as biomes from '../src/data/trailBiomes.js';
import * as sections from '../src/data/trailSections.js';
import { trailRenderFrame } from '../src/data/trailRendering.js';
import { trailClearingBattleFrame } from '../src/data/trailClearingFrame.js';
import { playerSprite, wardenSprite } from '../src/data/characters.js';
import { outfitPalette } from '../src/data/outfits.js';
import { getRoute } from '../src/data/routes.js';
import { getWarden } from '../src/data/wardens.js';
import { getCreature } from '../src/data/creatures.js';

const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-7,
  `${label}: ${actual} vs ${expected}`);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const freeze = (value) => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.values(value).forEach(freeze);
  return Object.freeze(value);
};
const data = (path, names) => runInNewContext(readFileSync(new URL(path, import.meta.url), 'utf8')
  .replaceAll('export ', '') + `\n({ ${names.join(', ')} });`, { require: (path) => path });
const sceneArt = data('../src/data/sceneArt.js', ['TRAIL_SCENE_GROUPS']);
const mapArt = data('../src/data/trailMaps.js', ['trailMapArtFor']);
const sectionArt = data('../src/data/trailSectionArt.js', ['trailSectionArtFor']);

const originalMaps = JSON.parse(readFileSync(new URL('../assets/handheld-world/trails-v2/provenance.json', import.meta.url)));
const sources = [];
for (const group of ['forest', 'ice-cavern']) {
  const terminal = originalMaps.assets.find(({ key }) => key === group);
  const middle = JSON.parse(readFileSync(new URL(`../assets/handheld-world/trail-sections-v3/${group}.provenance.json`, import.meta.url)));
  for (const [path, expected] of [[terminal.destination, terminal.sha256], [middle.asset, middle.sha256]]) {
    const bytes = readFileSync(new URL('../' + path, import.meta.url));
    assert.equal(hash(bytes), expected, `${path}: original source pixels are retained`);
    assert.equal(bytes.readUInt32BE(16), 1024);
    assert.equal(bytes.readUInt32BE(20), 1536);
    sources.push({ path, expected });
  }
}

const fixtures = [
  { routeId: 'maple', group: 'forest' }, { routeId: 'rill', group: 'forest' },
  { routeId: 'frostpine', group: 'ice-cavern' }, { routeId: 'rill', group: 'ice-cavern' },
];
const viewports = [[320,440], [390,600], [844,220], [1024,700], [391.25,601.75], [1440,800]];
const ratios = [1, 1.25, 1.5, 2, 3];
const renderKeys = new Set(['cameraX', 'cameraY', 'translateX', 'translateY', 'screen']);
let framesChecked = 0, handoffsChecked = 0, changedFrames = 0;

for (const fixture of fixtures) for (const [width, height] of viewports) {
  const input = { ...fixture, width, height, trailMiles: 1.5 };
  const layout = freeze(finite.finiteTrailLayout(input));
  const sourceLayout = JSON.stringify(layout);
  const baselineBattle = trailClearingBattleFrame(input);
  assert.deepEqual(trailClearingBattleFrame({ ...input, renderOptions: { snapCamera: false, dpr: 3 } }), baselineBattle,
    'An explicitly disabled battle is identical to the checkpoint renderer');
  for (let step = 0; step <= 64; step += 1) {
    const physics = freeze(finite.finiteTrailFrame(layout, layout.trailMiles * step / 64));
    const originalFrame = JSON.stringify(physics);
    assert.equal(trailRenderFrame(layout, physics), physics, 'Default rendering is strict identity');
    assert.equal(trailRenderFrame(layout, physics, { snapCamera: false, dpr: 2 }), physics,
      'Disabled options never clone or change the baseline frame');
    const following = party.trailFollowingParty(layout, physics);
    const arrival = destination.trailArrivalParty(layout, physics, following.player, following.companion, following.companionFacing);
    const contacts = destination.trailDestinationContacts(layout.map);
    const worldPoints = [arrival.player, arrival.companion, contacts.keeper, contacts.opponent, ...contacts.floor];
    for (const dpr of ratios) {
      const rendered = trailRenderFrame(layout, physics, { snapCamera: true, dpr });
      for (const [key, value] of Object.entries(physics)) if (!renderKeys.has(key)) {
        assert.equal(rendered[key], value, `${key}: the physical frame and accepted travel are unchanged`);
      }
      assert.deepEqual(rendered.screen, finite.finiteTrailProject(layout, rendered, physics.party));
      for (const axis of ['X', 'Y']) {
        const translation = rendered['translate' + axis];
        const minimum = -layout['cameraMax' + axis] * layout['scale' + axis];
        const maximum = -layout['cameraMin' + axis] * layout['scale' + axis];
        assert.ok(translation >= minimum && translation <= maximum, 'Camera stays inside painted coverage');
        assert.ok(Math.abs(translation - physics['translate' + axis]) * dpr <= 0.5 + 1e-7,
          'Camera moves by no more than half a physical pixel');
        if (translation !== minimum && translation !== maximum) {
          close(translation * dpr, Math.round(translation * dpr), 'Interior camera uses the device pixel lattice');
        }
      }
      assert.ok(rendered.translateX + layout.worldWidth * layout.scaleX >= width - 1e-7);
      assert.ok(rendered.translateY + layout.worldHeight * layout.scaleY >= height - 1e-7);
      assert.ok(rendered.translateX <= 1e-7 && rendered.translateY <= 1e-7);
      const projected = worldPoints.map((point) => finite.finiteTrailProject(layout, rendered, point));
      for (let i = 0; i < worldPoints.length; i += 1) {
        const before = finite.finiteTrailProject(layout, physics, worldPoints[i]);
        close(projected[i].x - before.x, rendered.translateX - physics.translateX, 'Every contact shares one horizontal shift');
        close(projected[i].y - before.y, rendered.translateY - physics.translateY, 'Every contact shares one vertical shift');
        close(projected[i].x, worldPoints[i].x * layout.scaleX + rendered.translateX, 'Feet coincide with the painted world X');
        close(projected[i].y, worldPoints[i].y * layout.scaleY + rendered.translateY, 'Feet coincide with the painted world Y');
        if (i) {
          close(projected[i].x - projected[0].x, (worldPoints[i].x - worldPoints[0].x) * layout.scaleX,
            'No independent actor rounding changes horizontal spacing');
          close(projected[i].y - projected[0].y, (worldPoints[i].y - worldPoints[0].y) * layout.scaleY,
            'No independent actor rounding changes vertical spacing');
        }
      }
      if (rendered.translateX !== physics.translateX || rendered.translateY !== physics.translateY) changedFrames += 1;
      assert.equal(JSON.stringify(physics), originalFrame, 'The source frame is immutable');
      framesChecked += 1;
    }
  }
  assert.equal(JSON.stringify(layout), sourceLayout, 'Source paths, terrain dimensions, scale and contacts are immutable');
  for (const dpr of ratios) {
    const renderOptions = { snapCamera: true, dpr };
    const endpoint = trailRenderFrame(layout, finite.finiteTrailFrame(layout, layout.trailMiles, 'cleared'), renderOptions);
    const battle = trailClearingBattleFrame({ ...input, renderOptions });
    assert.deepEqual(battle.trailLayout, layout, 'Battle retains the original world and scale');
    assert.deepEqual(battle.trailFrame, endpoint, 'Battle begins with exactly the last rendered trail camera');
    assert.deepEqual(battle.sourceActors, baselineBattle.sourceActors, 'All four actors keep their original world contacts');
    assert.deepEqual(battle.sourceFloor, baselineBattle.sourceFloor, 'The real ledge geometry stays unchanged');
    for (const key of ['player', 'ally', 'enemy', 'keeper']) {
      const projected = finite.finiteTrailProject(layout, endpoint, battle[key].source);
      close(battle[key].x, projected.x, `${key}: no sideways jump into battle`);
      close(battle[key].feet, projected.y, `${key}: no vertical jump into battle`);
      assert.equal(battle[key].size, baselineBattle[key].size, 'Rendering options never change actor dimensions');
      assert.deepEqual(battle[key].lunge, baselineBattle[key].lunge, 'Battle movement remains unchanged');
    }
    handoffsChecked += 1;
  }
}
assert.ok(changedFrames > framesChecked / 2, 'Fixtures exercise fractional camera positions rather than only unchanged boundaries');
const fallbackLayout = finite.finiteTrailLayout({ width: 390, height: 600, trailMiles: 1.5 });
const fallbackFrame = finite.finiteTrailFrame(fallbackLayout, 0.55);
for (const dpr of [undefined, 0, -1, NaN, Infinity]) {
  assert.deepEqual(trailRenderFrame(fallbackLayout, fallbackFrame, { snapCamera: true, dpr }),
    trailRenderFrame(fallbackLayout, fallbackFrame, { snapCamera: true, dpr: 1 }), 'An invalid ratio has a finite pure-helper fallback');
}
console.log(`ok   ${framesChecked} immutable render frames: physical-pixel camera bounds, half-pixel error and exact terrain/actor coupling`);
console.log(`ok   ${handoffsChecked} forest/ice-cavern handoffs: same clearing, camera, contacts, actor sizes and battle motion`);

// Execute the real render boundary and terrain component. This catches an
// integration that snaps the background but forgets an actor or destination.
let ratioReads = 0, helperCalls = 0;
const React = {
  Fragment: 'Fragment', memo: (component) => component, useMemo: (compute) => compute(), useId: () => 'render-test',
  createElement: (type, props, ...children) => ({ type,
    props: { ...props, ...(children.length ? { children: children.length === 1 ? children[0] : children } : {}) }, children }),
};
const dependencies = {
  react: { __esModule: true, default: React, ...React },
  'react-native': { View: 'View', Platform: { OS: 'web' }, PixelRatio: { get: () => { ratioReads += 1; return 2; } } },
  'react-native-svg': { __esModule: true, default: 'Svg', ...Object.fromEntries(['Defs', 'Image', 'LinearGradient', 'Mask', 'Rect', 'Stop'].map((name) => [name, name])) },
  '../data/artDirection': artDirection,
  '../data/finiteTrail': finite, '../data/trailDestination': destination, '../data/trailParty': party,
  '../data/trailBiomes': biomes, '../data/trailSections': sections, '../data/sceneArt': sceneArt,
  '../data/trailMaps': mapArt, '../data/trailSectionArt': sectionArt,
  '../data/characters': { playerSprite, wardenSprite }, '../data/outfits': { outfitPalette },
  '../data/characterArt': { WALK_CYCLE: [1, 0, 2, 0] },
  '../data/trailRendering': { trailRenderFrame: (...args) => { helperCalls += 1; return trailRenderFrame(...args); } },
  './PixelSprite': { __esModule: true, default: 'PixelSprite' },
  './ScrollingTrail': { __esModule: true, default: 'ScrollingTrail' },
};
const load = (path) => {
  const exports = {};
  const code = transformSync(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code;
  runInNewContext(code, { exports, require: (name) => {
    assert.ok(dependencies[name], 'Unexpected render dependency: ' + name);
    return dependencies[name];
  } });
  return exports;
};
dependencies['./TrailTerrain'] = load('../src/components/TrailTerrain.js');
const TrailScene = load('../src/components/TrailScene.js').default;
const descendants = (node) => !node || typeof node !== 'object' ? [] : [node,
  ...(node.children || []).flat(Infinity).flatMap(descendants)];
const expand = (node) => !node || typeof node !== 'object' ? node : typeof node.type === 'function'
  ? expand(node.type(node.props)) : { ...node, children: (node.children || []).flat(Infinity).map(expand) };
const keeper = { ...getWarden('maple'), creature: getCreature(getRoute('maple').warden) };
let scenesChecked = 0;
for (const fixture of fixtures) for (const [width, height] of [[390,600], [844,220]]) {
  for (const renderOptions of [undefined, { snapCamera: false }, { snapCamera: true }, { snapCamera: true, dpr: 1.5 }]) {
    const arrivalCallback = () => {}, travelCallback = () => {};
    const readsBefore = ratioReads;
    const tree = TrailScene({ ...fixture, tone: fixture.group, width, height, trailMiles: 1.5, progressMiles: 0.55,
      renderOptions, playerGender: 'man', playerOutfit: 'grove', companion: { creature: getCreature('sproutle') }, keeper,
      onArrivalChange: arrivalCallback, onTravelFrame: travelCallback });
    assert.equal(ratioReads - readsBefore, renderOptions?.snapCamera && renderOptions.dpr === undefined ? 1 : 0,
      'Only an enabled scene without an explicit ratio reads the device ratio');
    const controller = descendants(tree).find(({ type }) => type === 'ScrollingTrail');
    assert.equal(controller.props.progressMiles, 0.55, 'Continuous accepted miles stay in the motion controller');
    assert.equal(controller.props.onArrivalChange, arrivalCallback);
    assert.equal(controller.props.onTravelFrame, travelCallback);
    const layout = controller.props.layout;
    const physics = freeze(finite.finiteTrailFrame(layout, 0.55));
    const motion = freeze({ frame: physics, walking: true, cycle: 2, active: true, reduce: false });
    const callsBefore = helperCalls;
    const world = controller.props.children(motion);
    assert.equal(helperCalls - callsBefore, 1, 'One render frame is derived before the world renders');
    const rendered = world.props.motion.frame;
    if (!renderOptions?.snapCamera) assert.equal(world.props.motion, motion, 'Disabled rendering keeps the exact motion object');
    assert.equal(world.props.motion.cycle, motion.cycle, 'Gait does not change');
    const children = world.type(world.props).children;
    assert.equal(children.length, 3, 'Only terrain, the waiting pair and the walking pair occupy the scene');
    assert.equal(children[0].props.frame, rendered, 'Terrain receives the shared render frame');
    assert.equal(children[1].props.frame, rendered, 'Waiting challengers receive the shared render frame');
    assert.equal(children[2].props.motion.frame, rendered, 'Both arriving actors receive the shared render frame');
    const nodes = descendants(expand(world));
    const following = party.trailFollowingParty(layout, physics);
    const arrival = destination.trailArrivalParty(layout, physics, following.player, following.companion, following.companionFacing);
    const contacts = destination.trailDestinationContacts(layout.map);
    for (const [id, point] of [['trail-hiker', arrival.player], ['trail-companion', arrival.companion],
      ['trail-keeper', contacts.keeper], ['trail-keeper-companion', contacts.opponent]]) {
      const node = nodes.find(({ props }) => props.testID === id);
      const projected = finite.finiteTrailProject(layout, rendered, point);
      close(node.props.style.left, projected.x, `${id}: exact shared horizontal projection`);
      close(node.props.style.top, projected.y, `${id}: exact shared vertical projection`);
    }
    for (const section of sections.visibleTrailSections(layout, rendered)) {
      const node = nodes.find(({ props }) => props.testID === 'trail-landscape-section-' + section.id);
      close(node.props.style.left + node.props.width / 2, rendered.translateX + layout.worldWidth * layout.scaleX / 2, 'Every terrain section shares the horizontal camera');
      close(node.props.style.top, (section.top - rendered.cameraY) * layout.scaleY, 'Terrain section registration stays exact');
      close(node.props.width, section.width * layout.scaleX, 'Image width is unchanged');
      close(node.props.height, section.height * layout.scaleY, 'Image height is unchanged');
    }
    scenesChecked += 1;
  }
}
for (const { path, expected } of sources) {
  assert.equal(hash(readFileSync(new URL('../' + path, import.meta.url))), expected, 'Rendering never modifies source artwork');
}
console.log(`ok   ${scenesChecked} actual TrailScene renders: opt-in identity, device-DPR fallback and one shared terrain/party/destination frame`);
console.log('ok   four original 1024x1536 terrain images retain their provenance hashes and dimensions');
