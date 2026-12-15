import * as finish from '../src/data/artDirection.js';
// Opt-in depth experiment: actual renderer wiring, continuous walking order,
// unchanged atlas crops, and a kitchen run that contacts its occupied floor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import { DOWNSTAIRS, BEDROOM, GYM, HUB, isWalkable } from '../src/data/maps.js';
import * as frame from '../src/data/worldFrame.js';
import { WALK_STEP_MS } from '../src/state/worldNavigation.js';
import * as depth from '../src/data/worldDepth.js';
import { CARDIO_MACHINES } from '../src/data/cardioMachines.js';
import { EXERCISE_CYCLE_MS } from '../src/data/cardioExercise.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = resolve(root, 'src/data/illustratedAssets.js');
const art = runInNewContext(readFileSync(registryPath, 'utf8').replaceAll('export ', '')
  + '\n({ ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES, illustratedObjects });',
{ require: (name) => resolve(dirname(registryPath), name) });
const mapsBefore = JSON.stringify([DOWNSTAIRS, BEDROOM, GYM, HUB]);
const epsilon = 1e-7;
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < epsilon, message);
const sink = DOWNSTAIRS.furnishings.find((item) => item.name === 'sink');
const counter = DOWNSTAIRS.furnishings.find((item) => item.name === 'kitchenCounter');
const oven = DOWNSTAIRS.furnishings.find((item) => item.name === 'oven');

function inkUnits(object, tileSize, enabled) {
  const rect = frame.worldObjectRect(object, DOWNSTAIRS);
  const sprite = art.ILLUSTRATED_SPRITES[object.name];
  const atlas = art.ILLUSTRATED_ATLASES[sprite.atlas];
  return depth.worldFurnishingSegments(object, rect.width * tileSize, rect.height * tileSize, enabled).map((unit) => {
    const placement = depth.worldSpritePlacement(sprite, atlas, unit.width, unit.height, unit.align);
    near(placement.image.width / atlas.width, placement.image.height / atlas.height, 'Atlas art keeps one uniform scale');
    const ink = depth.worldSpriteInkBounds(sprite, atlas, unit.width, unit.height, unit.align);
    return { x: rect.x * tileSize + unit.left + ink.x, y: rect.y * tileSize + ink.y,
      width: ink.width, height: ink.height };
  });
}

for (const tileSize of [12, 24.4, 40]) {
  const baseline = inkUnits(counter, tileSize, false);
  const cabinetUnits = inkUnits(counter, tileSize, true);
  const sinkInk = inkUnits(sink, tileSize, true)[0];
  const ovenInk = inkUnits(oven, tileSize, true)[0];
  assert.equal(cabinetUnits.length, 2, 'Two complete original cabinets compose one three-cell worktop fixture');
  assert.ok(baseline[0].width < tileSize * 1.5, 'The baseline visibly leaves over half of its wide footprint empty');
  assert.ok(cabinetUnits.reduce((sum, unit) => sum + unit.width, 0) > tileSize * 2.9,
    'The experiment actually occupies over 96% of the existing worktop width');
  near(sinkInk.x + sinkInk.width, (sink.x + sink.width) * tileSize, 'Sink meets the right edge of its unchanged footprint');
  for (const unit of [sinkInk, ...cabinetUnits, ovenInk]) {
    near(unit.y + unit.height, 2 * tileSize, 'All kitchen units have the same floor contact line');
  }
  const row = [sinkInk, ...cabinetUnits, ovenInk];
  for (let i = 1; i < row.length; i += 1) {
    const gap = row[i].x - row[i - 1].x - row[i - 1].width;
    assert.ok(gap >= -epsilon && gap < tileSize * 0.05, 'Visible neighbouring kitchen units join without overlap or a false walking gap');
  }
}
for (const map of [DOWNSTAIRS, BEDROOM, GYM]) for (const object of map.furnishings) {
  if (object === counter || object === sink) continue;
  assert.deepEqual(depth.worldFurnishingSegments(object, 60, 40, true), depth.worldFurnishingSegments(object, 60, 40, false),
    'Other furniture is not recomposed or resized');
}
for (const groundY of [0, 1, 6.5, 12, 24]) {
  assert.equal(depth.worldDepthIndex(groundY, 5), Math.round(groundY * 10) + 5, 'Default sorting exactly preserves the baseline');
  assert.ok(depth.worldDepthIndex(groundY, 5, true) < 99999, 'World depth remains below highlight and input overlays');
}
assert.ok(depth.worldDepthIndex(7.99, 5, true) < depth.worldDepthIndex(8, 0, true), 'Tie order cannot move an actor visibly ahead of its feet');
assert.ok(depth.worldDepthIndex(8, 5, true) > depth.worldDepthIndex(8, 0, true), 'An actor at the same floor contact can stand in front');

const element = (type, props, ...children) => ({ type, props: props || {}, children });
const plainReact = { createElement: element, Fragment: 'Fragment', memo: (value) => value, useMemo: (fn) => fn(), useId: () => 'test' };
const compiled = new Map();
function load(file, react, dependencies) {
  if (!compiled.has(file)) compiled.set(file, transformSync(readFileSync(resolve(root, 'src', file), 'utf8'), {
    babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code);
  const exports = {};
  runInNewContext(compiled.get(file), { exports, window: {},
    require: (name) => name === 'react' ? { __esModule: true, default: react, ...react }
      : name === '../data/artDirection' ? finish : name === '../components/PartnerMotion' ? {__esModule:true,default:'PartnerMotion'} : name in dependencies ? dependencies[name] : assert.fail(file + ': missing dependency ' + name),
    setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
  });
  return exports;
}
const native = { View: 'View', Image: 'Image', Platform: { OS: 'web' }, Text: 'Text' };
const world = load('components/IllustratedWorld.js', plainReact, {
  'react-native': native,
  'react-native-svg': { __esModule: true, default: 'Svg', Defs: 'Defs', Path: 'Path', Rect: 'Rect' },
  './TrailManualMark': { __esModule: true, default: 'TrailManualMark' },
  './CardioMachineParts': { __esModule: true, default: 'CardioMachineParts' },
  './WorldSurface': { __esModule: true, default: 'WorldMaterial', MaterialPattern: 'MaterialPattern' },
  '../data/illustratedAssets': art, '../data/sceneArt': { TRAIL_SCENE_GROUPS: {} },
  '../data/trailWorld': { trailTheme: () => ({}) }, '../data/worldFrame': frame, '../data/worldDepth': depth,
  '../state/useReducedMotion': { __esModule: true, default: () => false },
});
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return tree && typeof tree === 'object' && tree.type ? [tree, ...nodes(tree.children)] : [];
}
function expandKitchen(tree) {
  if (Array.isArray(tree)) return tree.map(expandKitchen);
  if (!tree || typeof tree !== 'object' || !tree.type) return tree;
  if (typeof tree.type === 'function' && ['KitchenSegments', 'IllustratedSprite'].includes(tree.type.name)) {
    return expandKitchen(tree.type(tree.props));
  }
  return { ...tree, children: tree.children.map(expandKitchen) };
}
const baselineProps = world.IllustratedObjects({ map: DOWNSTAIRS, tileSize: 20 });
const labProps = world.IllustratedObjects({ map: DOWNSTAIRS, tileSize: 20, depthExperiment: true });
const baselineCounter = nodes(baselineProps).find((node) => node.props.key === '3-1-n');
const labCounter = nodes(labProps).find((node) => node.props.key === '3-1-n');
assert.ok(baselineCounter && labCounter);
for (const axis of ['left', 'top', 'width', 'height']) near(baselineCounter.props.style[axis], labCounter.props.style[axis], 'A/B furniture bounds and camera footprint stay identical');
assert.equal(nodes(expandKitchen(baselineCounter)).filter((node) => node.props.testID === 'kitchen-source-unit').length, 0);
assert.equal(nodes(expandKitchen(labCounter)).filter((node) => node.props.testID === 'kitchen-source-unit').length, 2,
  'The actual IllustratedObjects branch renders both original cabinet units');

function actorRuntime(enabled, review = false, lightTown = false) {
  const slots = [], positions = [], timings = [];
  let cursor = 0, queue = [], dirty = false, disposed = false, lateWrites = 0, input, output;
  const changed = (before, after) => !before || after.some((value, index) => !Object.is(value, before[index]));
  const effect = (setup, deps) => {
    const index = cursor++, slot = slots[index] || (slots[index] = {});
    if (changed(slot.deps, deps)) queue.push(() => { slot.cleanup?.(); slot.deps = deps; slot.cleanup = setup(); });
  };
  const react = { ...plainReact,
    useRef: (initial) => { const index = cursor++; return slots[index] || (slots[index] = { current: initial }); },
    useState: (initial) => {
      const index = cursor++, slot = slots[index] || (slots[index] = { value: typeof initial === 'function' ? initial() : initial });
      return [slot.value, (next) => {
        if (disposed) lateWrites += 1;
        const value = typeof next === 'function' ? next(slot.value) : next;
        if (!Object.is(value, slot.value)) { slot.value = value; dirty = true; }
      }];
    },
    useMemo: (fn, deps) => {
      const index = cursor++, slot = slots[index] || (slots[index] = {});
      if (changed(slot.deps, deps)) { slot.value = fn(); slot.deps = deps; }
      return slot.value;
    }, useLayoutEffect: effect, useEffect: effect,
  };
  class ValueXY {
    constructor(point) { this.value = point; this.listeners = new Map(); this.nextId = 0; this.x = {}; this.y = {}; positions.push(this); }
    addListener(fn) { const id = String(++this.nextId); this.listeners.set(id, fn); return id; }
    removeListener(id) { this.listeners.delete(id); }
    setValue(point) { this.emit(point); }
    stopAnimation() {}
    emit(point) { this.value = point; this.listeners.forEach((listener) => listener(point)); }
  }
  const animated = { ValueXY, Value: class {}, View: 'Animated.View',
    timing: (position, options) => ({ start: () => timings.push({ position, ...options }) }) };
  const module = load('components/TileMap.js', react, {
    'react-native': { ...native, Pressable: 'Pressable', Animated: animated },
    './IllustratedWorld': { IllustratedTerrain: 'IllustratedTerrain', IllustratedObjects: 'IllustratedObjects', IllustratedStructures: 'IllustratedStructures' },
    './PixelSprite': { __esModule: true, default: 'PixelSprite' }, '../data/characterArt': { illustratedArtFor: () => ({ aspect: 1.5 }) },
    '../theme': { tokens: { accent: '#598A75' } }, '../data/outfits': { outfitPalette: () => [] },
    '../data/characters': { playerSprite: () => 'hero_woman_down', coachSprite: () => 'coach', rowanSprite: () => 'rowan' },
    '../state/sunkistReview': { isSunkistReview: () => review },
    './LaneWeather': { LaneGround:'LaneGround', LanternSky:'LanternSky', Footprints:'Footprints', WeatherFront:'WeatherFront' },
    './LivingMotion': { LifePose:'LifePose', useExerciseCadence: () => 0 },
    '../audio/livingSound': { cue: () => {} },
    '../state/livingClock': { worldClock: () => ({ dayKey:'2026-12-15', weather:'rain', season:'summer', period:'dusk' }) },
    '../state': { useGame: () => ({ state: { meta: review ? { sunkistChapter:'free' } : {}, settings:{ lightTown }, playerGender: 'woman', playerOutfit: 'pace' } }), useCompanion: () => null },
    '../data/follower': { restingSpot: () => ({ x: 0, y: 0 }) },
    '../data/cardioMachines': { CARDIO_MACHINES }, '../data/cardioExercise': { EXERCISE_CYCLE_MS },
    '../data/maps': { isWalkable }, '../state/useReducedMotion': { __esModule: true, default: () => false },
    '../state/worldNavigation': { WALK_STEP_MS, tileForWorldPress: () => null }, '../data/worldFrame': frame, '../data/worldDepth': depth,
  });
  const render = (next = input) => { input = next; cursor = 0; dirty = false; queue = []; output = module.default(input); return output; };
  const flush = () => {
    for (let i = 0; i < 12; i += 1) {
      const work = queue; queue = []; work.forEach((run) => run());
      if (!dirty) return output;
      render();
    }
    assert.fail('The actual actor hooks must settle');
  };
  render({ map: HUB, player: { x: 1, y: 6, facing: 'down' }, tileSize: 20, viewport:review ? { width:260, height:220 } : undefined, depthExperiment: enabled }); flush();
  return { positions, timings, render: (player) => { render({ ...input, player }); return flush(); },
    emit: (point) => { positions[0].emit(point); return flush(); }, output: () => output,
    unmount: () => { disposed = true; slots.forEach((slot) => slot.cleanup?.()); }, lateWrites: () => lateWrites };
}
function renderedState(tree, position, enabled) {
  const objects = nodes(tree).find((node) => node.type === 'IllustratedObjects');
  const actor = nodes(tree).find((node) => node.type === 'Animated.View' && node.props.style?.transform?.[0]?.translateX === position.x);
  assert.ok(actor && objects);
  const propTree = world.IllustratedObjects(objects.props);
  const treeProp = nodes(propTree).find((node) => node.props.key === '0-7-T');
  assert.ok(treeProp);
  return { player: objects.props.player, actorDepth: actor.props.style.zIndex,
    propDepth: treeProp.props.style.zIndex, opacity: treeProp.props.style.opacity,
    shadow: nodes(tree).some((node) => typeof node.type === 'function' && node.type.name === 'ContactShadow'), enabled };
}
assert.ok(isWalkable(HUB, 1, 6) && isWalkable(HUB, 1, 7), 'The depth crossing is a real walkable aisle beside an overhanging tree');
const lab = actorRuntime(true);
const before = renderedState(lab.output(), lab.positions[0], true);
assert.ok(before.actorDepth < before.propDepth && before.opacity === 0.5 && before.shadow);
lab.render({ x: 1, y: 7, facing: 'down' });
const justStarted = renderedState(lab.output(), lab.positions[0], true);
assert.equal(justStarted.player.y, 6, 'A new destination cannot advance the visual occlusion position');
assert.ok(justStarted.actorDepth < justStarted.propDepth && justStarted.opacity === 0.5);
assert.ok(lab.timings.some((move) => move.position === lab.positions[0] && move.duration === 120 && move.toValue.y === 140));
for (const y of [6.5, 6.95]) {
  lab.emit({ x: 20, y: y * 20 });
  const during = renderedState(lab.output(), lab.positions[0], true);
  near(during.player.y, y, 'Occlusion follows the actual Animated.ValueXY sample');
  assert.ok(during.actorDepth < during.propDepth && during.opacity === 0.5, 'Actor and canopy agree until the feet cross the contact line');
}
lab.emit({ x: 20, y: 140 });
const after = renderedState(lab.output(), lab.positions[0], true);
assert.ok(after.actorDepth > after.propDepth && after.opacity === 1, 'Actor and canopy agree after the feet cross');
lab.render({ x: 1, y: 6, facing: 'up' });
assert.equal(renderedState(lab.output(), lab.positions[0], true).player.y, 7, 'Reverse travel also starts at the current drawn position');
lab.emit({ x: 20, y: 130 });
assert.equal(renderedState(lab.output(), lab.positions[0], true).opacity, 0.5);
const late = [...lab.positions[0].listeners.values()][0];
lab.unmount(); late({ x: 20, y: 120 });
assert.equal(lab.positions[0].listeners.size, 0);
assert.equal(lab.lateWrites(), 0, 'Late animation callbacks cannot update an unmounted experiment');
const baseline = actorRuntime(false);
baseline.render({ x: 1, y: 7, facing: 'down' });
const unchanged = renderedState(baseline.output(), baseline.positions[0], false);
assert.equal(unchanged.player.y, 7);
assert.equal(unchanged.actorDepth, 85);
assert.equal(unchanged.shadow, false);
assert.equal(baseline.positions[0].listeners.size, 0, 'The default path adds no animation listener');
baseline.unmount();
for (const light of [false, true]) {
  const desktop = actorRuntime(false, true, light);
  const find = name => nodes(desktop.output()).find(n => n.type === name);
  for (let i = 0; i < 40; i++) {
    const y = 7 - (i % 2);
    desktop.render({ x:1, y, facing:y === 7 ? 'down' : 'up' });
    const trainer = nodes(desktop.output()).find(n => n.props.testID === 'sunkist-trainer').props.style;
    const camera = find('Animated.View').props.style.flat().find(style => style?.transitionProperty === 'transform');
    assert.equal(camera.transitionDuration, WALK_STEP_MS + 'ms');
    assert.equal(trainer.transitionDuration.split(',')[0], camera.transitionDuration);
    assert.equal(trainer.transform[1].translateY, 20 * y);
    assert.equal(find('IllustratedObjects').props.wind, !light);
    assert.equal(find('IllustratedTerrain').props.still, light);
    for (const layer of ['LanternSky', 'LaneGround', 'WeatherFront']) assert.equal(find(layer).props.light, light);
  }
  assert.equal(desktop.timings.length, 0, 'No JS player or camera tween for Sunkist desktop');
  assert.equal(desktop.positions[0].listeners.size, 0, 'No per-frame player subscription');
  desktop.unmount();
}
console.log('PASS 80 Sunkist steps with matched camera and actor timing, Full and Light town effects');
assert.equal(JSON.stringify([DOWNSTAIRS, BEDROOM, GYM, HUB]), mapsBefore, 'The A/B experiment cannot mutate the authored world');

console.log('PASS actual actor/prop renderers share rendered-Y depth and occlusion through a 120ms forward/reverse step');
console.log('PASS unchanged original kitchen crops fill the run, preserve aspect and share one floor-contact line');
console.log('PASS baseline rendering, map geometry, camera bounds and source atlases remain unchanged; listeners clean up');
