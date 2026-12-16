import * as artDirection from '../src/data/artDirection.js';
// Runtime acceptance checks for the finite trail. The adapter executes the real
// components while exposing accepted-distance targets and animation callbacks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as world from '../src/data/trailWorld.js';
import * as finite from '../src/data/finiteTrail.js';
import * as biomes from '../src/data/trailBiomes.js';
import * as destination from '../src/data/trailDestination.js';
import * as party from '../src/data/trailParty.js';
import * as sections from '../src/data/trailSections.js';
import * as travel from '../src/data/trailMotion.js';
import * as rendering from '../src/data/trailRendering.js';
import { playerSprite, wardenSprite } from '../src/data/characters.js';
import { outfitPalette } from '../src/data/outfits.js';
import { getWarden } from '../src/data/wardens.js';
import { getCreature } from '../src/data/creatures.js';
import { getRoute, ROUTES } from '../src/data/routes.js';

function compiled(path) {
  return transformSync(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code;
}
const sources = {
  ScrollingTrail: compiled('../src/components/ScrollingTrail.js'),
  TrailScene: compiled('../src/components/TrailScene.js'),
  TrailTerrain: compiled('../src/components/TrailTerrain.js'),
  PixelSprite: compiled('../src/components/PixelSprite.js'),
};
const art = runInNewContext(readFileSync(new URL('../src/data/illustratedAssets.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\n({ ILLUSTRATED_SPRITES, GROUND_MATERIALS });', { require: (path) => path });
const sceneArt = runInNewContext(readFileSync(new URL('../src/data/sceneArt.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\n({ TRAIL_SCENE_GROUPS, TRAIL_VISTA, sceneArtFor });', { require: (path) => path });
const maps = runInNewContext(readFileSync(new URL('../src/data/trailMaps.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\n({ TRAIL_MAP_ART, trailMapArtFor });', { require: (path) => path });
const sectionArt = runInNewContext(readFileSync(new URL('../src/data/trailSectionArt.js', import.meta.url), 'utf8')
  .replaceAll('export ', '') + '\n({ trailSectionArtFor });', { require: (path) => path });
const layout = finite.finiteTrailLayout({ width: 390, height: 600, routeId: 'maple', trailMiles: 1.5 });
const valueOf = (node) => typeof node === 'number' ? node : node.value;
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-8, `${message}: ${actual} != ${expected}`);
const plain = (value) => JSON.parse(JSON.stringify(value));

function mount({ reduced = false, hidden = false, background = false, component = 'ScrollingTrail', initialProps = {} } = {}) {
  const refs = [], states = [], effects = [], memos = [], animations = [], intervals = [], timeouts = [], requestedArt = [];
  const appListeners = new Set(), visibilityListeners = new Set();
  let refIndex = 0, stateIndex = 0, effectIndex = 0, memoIndex = 0, pendingEffects = [], tree, motion, dirty = false;
  let reduce = reduced;
  let props = { layout, progressMiles: 0, moving: true, endpointState: 'walking', bob: false,
    children: (value) => { motion = value; return { type: 'MotionProbe', props: value, children: [] }; }, ...initialProps };
  class Node {
    interpolate({ inputRange, outputRange }) {
      return new Derived(() => {
        const value = Math.max(inputRange[0], Math.min(inputRange.at(-1), this.value));
        let segment = 0;
        while (segment < inputRange.length - 2 && value > inputRange[segment + 1]) segment += 1;
        const amount = (value - inputRange[segment]) / (inputRange[segment + 1] - inputRange[segment]);
        return outputRange[segment] + amount * (outputRange[segment + 1] - outputRange[segment]);
      });
    }
  }
  class Derived extends Node {
    constructor(read) { super(); this.read = read; }
    get value() { return this.read(); }
  }
  class Value extends Node {
    constructor(value) { super(); this.current = value; this.listeners = new Map(); this.nextId = 0; }
    get value() { return this.current; }
    setValue(value) { this.current = value; for (const listener of this.listeners.values()) listener({ value }); }
    addListener(listener) { const key = String(this.nextId++); this.listeners.set(key, listener); return key; }
    removeListener(key) { this.listeners.delete(key); }
    stopAnimation(callback) { this.animation?.stop(); callback?.(this.current); }
  }
  class ValueXY {
    constructor(value) { this.x = new Value(value.x); this.y = new Value(value.y); }
    setValue(value) { this.x.setValue(value.x); this.y.setValue(value.y); }
    stopAnimation() { this.x.stopAnimation(); this.y.stopAnimation(); }
  }
  const depsChanged = (previous, deps) => !previous || !deps || deps.length !== previous.deps?.length
    || deps.some((dep, index) => !Object.is(dep, previous.deps[index]));
  const memoized = (compute, deps) => {
    const index = memoIndex++;
    if (depsChanged(memos[index], deps)) memos[index] = { deps, value: compute() };
    return memos[index].value;
  };
  const React = {
    Fragment: 'Fragment',
    createElement: (type, input, ...children) => ({ type, props: { ...input, ...(children.length ? { children: children.length === 1 ? children[0] : children } : {}) }, children }),
    memo: (value) => value,
    useMemo: memoized,
    useCallback: (fn, deps) => memoized(() => fn, deps),
    useId: () => 'trail-test',
    useRef: (initial) => { const index = refIndex++; return refs[index] || (refs[index] = { current: initial }); },
    useState: (initial) => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], (value) => {
        const next = typeof value === 'function' ? value(states[index]) : value;
        if (!Object.is(next, states[index])) { states[index] = next; dirty = true; }
      }];
    },
    useEffect: (effect, deps) => {
      const index = effectIndex++, previous = effects[index];
      if (depsChanged(previous, deps)) pendingEffects.push(() => {
        previous?.cleanup?.(); effects[index] = { deps, cleanup: effect() };
      });
    },
  };
  const AppState = { currentState: background ? 'background' : 'active', addEventListener: (_, listener) => {
    appListeners.add(listener); return { remove: () => appListeners.delete(listener) };
  } };
  const document = { hidden, addEventListener: (_, listener) => visibilityListeners.add(listener),
    removeEventListener: (_, listener) => visibilityListeners.delete(listener) };
  const Animated = {
    Value, ValueXY, View: 'AnimatedView',
    subtract: (a, b) => new Derived(() => valueOf(a) - valueOf(b)),
    add: (a, b) => new Derived(() => valueOf(a) + valueOf(b)),
    multiply: (a, b) => new Derived(() => valueOf(a) * valueOf(b)),
    timing: (value, config) => {
      const record = { value, config, stopped: false, complete: null, from: value.value };
      const animation = {
        start: (callback) => { record.complete = callback; value.animation = animation; animations.push(record); },
        stop: () => { if (!record.stopped) { record.stopped = true; record.complete?.({ finished: false }); } },
      };
      return animation;
    },
    parallel: (items) => ({ start: () => items.forEach((item) => item.start()) }),
    sequence: (items) => ({ start: () => items.forEach((item) => item.start()) }),
  };
  const Easing = { linear: (v) => v, ease: (v) => v, quad: (v) => v * v, cubic: (v) => v ** 3, inOut: (f) => f, out: (f) => f };
  const exports = {};
  runInNewContext(sources[component], {
    exports, document,
    setInterval: (fn, ms) => { const id = { fn, ms, cleared: false }; intervals.push(id); return id; },
    clearInterval: (id) => { id.cleared = true; },
    setTimeout: (fn, ms) => { const id = { fn, ms, cleared: false }; timeouts.push(id); return id; },
    clearTimeout: (id) => { id.cleared = true; },
    require: (name) => {
      if (name === 'react') return { __esModule: true, default: React, ...React };
      if (name === 'react-native') return { Animated, AppState, Easing, View: 'View', Text: 'Text', Image: 'Image', Platform: { OS: 'web' }, PixelRatio: { get: () => 2 } };
      if (name === 'react-native-svg') return { __esModule: true, default: 'Svg', ...Object.fromEntries(['G', 'Path', 'ClipPath', 'Defs', 'Ellipse', 'Image', 'Line', 'LinearGradient', 'Mask', 'Pattern', 'Polygon', 'Rect', 'Stop', 'Text'].map((key) => [key, key])) };
      if (name === './IllustratedWorld') return { IllustratedSprite: 'IllustratedSprite', WorldMaterial: 'WorldMaterial' };
      if (name === './TrailTerrain') return mount({ component: 'TrailTerrain' }).exports;
      if (name === '../data/illustratedAssets') return art;
      if (name === '../data/artDirection') return artDirection;
      if (name === '../data/trailWorld') return world;
      if (name === '../data/trailBiomes' || name === '../data/trailBiomes.js') return biomes;
      if (name === '../data/trailMaps' || name === '../data/trailMaps.js') return maps;
      if (name === '../data/trailSectionArt' || name === '../data/trailSectionArt.js') return sectionArt;
      if (name === '../data/trailSections' || name === '../data/trailSections.js') return sections;
      if (name === '../data/finiteTrail' || name === '../data/finiteTrail.js') return finite;
      if (name === '../data/trailMotion' || name === '../data/trailMotion.js') return travel;
      if (name === '../data/trailRendering' || name === '../data/trailRendering.js') return rendering;
      if (name === '../data/trailDestination' || name === '../data/trailDestination.js') return destination;
      if (name === '../data/trailParty' || name === '../data/trailParty.js') return party;
      if (name === '../data/characters') return { playerSprite, wardenSprite };
      if (name === '../data/outfits') return { outfitPalette };
      if (name === '../data/sceneArt') return sceneArt;
      if (name === '../data/characterArt') return { HUMAN_WORLD_ASPECT: 1.5, WALK_CYCLE: [1, 0, 2, 0],
        illustratedArtFor: (key, options) => { requestedArt.push({ key, ...options }); return { aspect: 1, kind: 'companion' }; },
        silhouetteColorFor: () => undefined };
      if (name === '../data/handheldIcons') return { handheldIconFor: () => null };
      if (name === '../state/useReducedMotion') return { __esModule: true, default: () => reduce };
      if (['./Expression', './PixelSprite', './PixelText', './CroppedSprite', './GameIcon', './ScrollingTrail', './SceneBackdrop', './CharacterWearables'].includes(name)) return { __esModule: true, default: name.slice(2) };
      throw new Error(`Unexpected component dependency: ${name}`);
    },
  });
  const render = (next = {}) => {
    props = { ...props, ...next };
    for (let pass = 0; pass < 25; pass += 1) {
      dirty = false; refIndex = 0; stateIndex = 0; effectIndex = 0; memoIndex = 0; pendingEffects = [];
      tree = exports.default(props);
      pendingEffects.forEach((effect) => effect());
      if (!dirty) return tree;
    }
    throw new Error('Component state did not settle');
  };
  return {
    render, animations, intervals, timeouts, requestedArt, tree: () => tree, motion: () => motion, exports, Value,
    latest: () => animations.at(-1),
    tick: (amount = 0.5) => { const next = animations.at(-1); next.value.setValue(next.from + (next.config.toValue - next.from) * amount); return render(); },
    complete: () => { const next = animations.at(-1); next.value.setValue(next.config.toValue); next.complete?.({ finished: true }); return render(); },
    hide: () => { document.hidden = true; visibilityListeners.forEach((listener) => listener()); return render(); },
    show: () => { document.hidden = false; visibilityListeners.forEach((listener) => listener()); return render(); },
    background: () => { AppState.currentState = 'background'; appListeners.forEach((listener) => listener('background')); return render(); },
    foreground: () => { AppState.currentState = 'active'; appListeners.forEach((listener) => listener('active')); return render(); },
    reduced: (value) => { reduce = value; return render(); },
    dispose: () => effects.forEach((effect) => effect.cleanup?.()),
  };
}
const childrenOf = (element) => (element?.children || []).flat(Infinity).filter(Boolean);
const descendants = (element) => [element, ...childrenOf(element).filter((child) => typeof child === 'object').flatMap(descendants)];

function inspectGroundSections(ground, layout, frame) {
  const nodes = descendants(ground);
  const planes = nodes.filter(({ type }) => type.name === 'TrailLandscapeSection');
  const expected = layout.map.sections.filter(({ top, height }) =>
    top < frame.cameraY + layout.viewWorldHeight + 96 && top + height > frame.cameraY - 96).slice().reverse();
  assert.deepEqual(planes.map(({ props }) => props.section.id), expected.map(({ id }) => id),
    'Only nearby connected terrain sections are drawn, with the southern plane behind its northern join');
  assert.ok(planes.length > 0 && planes.length <= 3, 'A phone draws nearby terrain rather than the full long route');
  assert.ok(!nodes.some(({ type }) => type === 'Image' || type === 'IllustratedSprite' || type.name === 'TrailHabitat'),
    'No additional plant picture or encounter sticker is placed over the authored field');
  return planes.map((node) => {
    const { section } = node.props;
    assert.equal(node.props.frame, frame, 'Each landscape plane shares the actor camera');
    assert.equal(node.props.layout, layout);
    const drawn = node.type(node.props);
    const children = descendants(drawn);
    const images = children.filter(({ type }) => type === 'Image');
    assert.equal(images.length, 1, 'Ground, path, plants and banks remain integrated within each native landscape');
    const image = images[0], style = drawn.props.style;
    const art = section.kind === 'terminal' ? maps.trailMapArtFor(section.group) : sectionArt.trailSectionArtFor(section.group, layout.routeId, section.id);
    assert.equal(drawn.props.testID, 'trail-landscape-section-' + section.id);
    assert.equal(drawn.props.viewBox, `0 0 ${section.width} ${section.height}`);
    assert.equal(image.props.testID, 'trail-connected-landscape');
    assert.equal(image.props.href, art.source, `${section.group}: each section uses its actual regional terrain painting`);
    close(style.left + drawn.props.width / 2, frame.translateX + layout.worldWidth * layout.scaleX / 2, 'Landscape follows the horizontal world camera');
    close(style.top, (section.top - frame.cameraY) * layout.scaleY, 'Landscape follows the vertical world camera');
    close(drawn.props.width / section.width, layout.scaleX, 'Art and feet share their horizontal scale');
    close(drawn.props.height / section.height, layout.scaleY, 'Art and feet share their vertical scale');
    close(section.width / art.width, section.height / art.height, 'Native terrain is uniformly scaled without stretching its path');
    assert.equal(image.props.width, section.width);
    assert.equal(image.props.height, section.height);
    assert.equal(image.props.x, 0); assert.equal(image.props.y, 0);
    assert.equal(image.props.style.imageRendering, 'pixelated', 'Original pixel clusters remain crisp');
    assert.equal(image.props.style.filter, undefined, 'No blur conceals a scenery seam');
    assert.equal(image.props.transform, section.mirror ? `translate(${section.width} 0) scale(-1 1)` : undefined,
      'Native plants mirror with their soil and the traced route');
    const mask = children.find(({ type }) => type === 'Mask');
    const gradient = children.find(({ type }) => type === 'LinearGradient');
    if (section.blendSouth > 0) {
      assert.equal(section.blendSouth, sections.TRAIL_SECTION_OVERLAP);
      assert.ok(mask && gradient, 'A joining edge has its limited ground collar mask');
      assert.equal(gradient.props.gradientUnits, 'userSpaceOnUse');
      assert.equal(gradient.props.y1, section.height - sections.TRAIL_SECTION_OVERLAP);
      assert.equal(gradient.props.y2, section.height, 'Blending is confined to the southern join, not the walking field');
      assert.equal(image.props.mask, 'url(#' + mask.props.id + ')');
      assert.equal(mask.props.width, section.width); assert.equal(mask.props.height, section.height);
      const stops = children.filter(({ type }) => type === 'Stop').map(({ props }) => [props.offset, props.stopOpacity]);
      assert.deepEqual(stops, [[0, 1], [1, 0]]);
    } else {
      assert.equal(mask, undefined); assert.equal(gradient, undefined);
      assert.equal(image.props.mask, undefined, 'The entrance painting is fully visible through its southern boundary');
    }
    return { section, style, source: image.props.href, width: drawn.props.width, height: drawn.props.height };
  });
}

// Reopening a saved route starts at its saved position. A moving flag with no
// accepted distance cannot manufacture forward movement or keep an endless loop.
const travelFrames = [];
const stationary = mount({ initialProps: { progressMiles: 0.34, moving: false, onTravelFrame: (frame) => travelFrames.push(frame) } });
stationary.render();
assert.deepEqual(plain(stationary.motion().frame), plain(finite.finiteTrailFrame(layout, 0.34, 'walking')));
assert.equal(stationary.animations.length, 0);
for (let frame = 0; frame < 12; frame += 1) stationary.render({ moving: true });
assert.equal(stationary.animations.length, 0, 'Running time without new accepted miles does not move the trail');
close(stationary.motion().frame.miles, 0.34, 'A saved route cannot reset or secretly advance');
assert.equal(stationary.intervals.length + stationary.timeouts.length, 0, 'There is no autonomous distance timer');
assert.deepEqual(plain(travelFrames.at(-1)), { routeId: 'maple', miles: 0.34, active: true }, 'Travel notifications report the displayed position');
stationary.hide();
assert.equal(travelFrames.at(-1).active, false, 'The encounter controller receives the hidden-page state');
stationary.show();
assert.equal(travelFrames.at(-1).active, true, 'Visibility restoration reports the same accepted position');
close(travelFrames.at(-1).miles, 0.34, 'Visibility notifications never invent distance');
stationary.dispose();

const walk = mount({ initialProps: { progressMiles: 0.12 } });
walk.render();
walk.render({ progressMiles: 0.13 });
assert.equal(walk.animations.length, 1, 'An accepted increment starts one bounded interpolation');
assert.equal(walk.latest().config.toValue, 0.13, 'The target is the exact accepted distance');
assert.ok(walk.latest().config.duration >= 1000 - 1e-7, 'Sixty world pixels take at least one second of actual walking');
assert.equal(walk.latest().config.useNativeDriver, false, 'Geometry interpolation updates the real path coordinates');
const phases = new Set();
for (const amount of [0.15, 0.35, 0.6, 0.85]) {
  walk.tick(amount);
  const { frame, cycle } = walk.motion();
  assert.ok(frame.miles > 0.12 && frame.miles < 0.13, 'Rendered distance stays inside the accepted increment');
  close(frame.distance, frame.miles * layout.pixelsPerMile, 'Road distance follows accepted miles');
  close(frame.y, finite.finiteTrailPosition(layout, frame.miles).y, 'World position follows the real traced road');
  close(frame.x, finite.finiteTrailCenterAt(layout, frame.y), 'The hiker follows the real bend');
  assert.ok(cycle >= 0 && cycle < 4);
  phases.add(cycle);
  assert.equal(walk.animations.length, 1, 'Pose updates do not restart the distance interpolation');
}
assert.ok(phases.size > 1, 'Actual displacement advances authored foot poses');
walk.complete();
close(walk.motion().frame.miles, 0.13, 'The animation reaches the accepted position');
const countAfterArrival = walk.animations.length;
for (let frame = 0; frame < 8; frame += 1) walk.render();
assert.equal(walk.animations.length, countAfterArrival, 'Completing a target never appends another journey segment');
close(walk.motion().frame.miles, 0.13, 'An unchanged target remains still');

// Stopping a Sunkist practice walk at 0.06 mi should leave the party
// beyond the 0.05-mi camp even if the camera was still catching up.
const atCamp = mount({initialProps:{progressMiles:.044, moving:true, finishSteps:true}});
atCamp.render();
atCamp.render({progressMiles:.06});
atCamp.tick(.25);
assert.ok(atCamp.motion().frame.miles<.05);
const inFlight = atCamp.latest();
atCamp.render({moving:false});
assert.equal(inFlight.stopped,false,'Let the last accepted steps finish');
atCamp.complete();
close(atCamp.motion().frame.miles,.06,'Arrival stops on the accepted mileage');
assert.equal(atCamp.motion().walking,false);
assert.equal(atCamp.animations.length,1);

// Pausing retains an interpolation's reached position. Resuming can only use
// its already accepted remainder, and an obsolete callback cannot revive it.
walk.render({ progressMiles: 0.14 });
walk.tick(0.4);
const pausedAt = walk.motion().frame.miles;
const pausedAnimation = walk.latest();
walk.render({ moving: false });
assert.ok(pausedAnimation.stopped);
assert.equal(walk.motion().walking, false);
close(walk.motion().frame.miles, pausedAt, 'Stop retains the reached point');
const pausedCount = walk.animations.length;
pausedAnimation.complete?.({ finished: true });
walk.render();
assert.equal(walk.animations.length, pausedCount, 'Late completion cannot restart a stopped walk');
close(walk.motion().frame.miles, pausedAt, 'Late completion cannot move the stopped party');
walk.render({ moving: true });
assert.equal(walk.latest().config.toValue, 0.14, 'Resume uses only the accepted remainder');
assert.ok(walk.latest().from >= pausedAt - 1e-8);
walk.complete();
close(walk.motion().frame.miles, 0.14, 'Resume ends at the accepted distance');
walk.dispose();

// A sensor burst may replace a smaller pending target, but cannot accelerate
// the actors across several bends just to catch up within half a second.
const burst = mount({ initialProps: { progressMiles: 0.2 } });
burst.render();
burst.render({ progressMiles: 0.21 });
const superseded = burst.latest();
burst.tick(0.2);
burst.render({ progressMiles: 0.6 });
assert.ok(superseded.stopped);
assert.equal(burst.latest().config.toValue, 0.6);
const burstPixels = (burst.latest().config.toValue - burst.latest().from) * layout.pixelsPerMile;
assert.ok(burstPixels / (burst.latest().config.duration / 1000) <= 60 + 1e-7,
  'A large accepted batch still moves at no more than sixty world pixels per second');
const burstCount = burst.animations.length;
superseded.complete?.({ finished: true });
burst.render();
assert.equal(burst.animations.length, burstCount, 'A superseded callback cannot add motion');
assert.equal(burst.latest().config.toValue, 0.6);
burst.complete();
close(burst.motion().frame.miles, 0.6, 'The newest accepted target wins');
burst.dispose();

// Arriving while practice switches moving off may finish the last accepted
// interpolation. Further fitness distance does not create terrain after the end.
const arrivals = [];
const end = mount({ initialProps: { progressMiles: 1.49, onArrivalChange: (arrived) => arrivals.push(arrived) } });
end.render();
end.render({ progressMiles: 1.5, endpointState: 'challenge-reps' });
if (end.animations.length) {
  assert.equal(end.latest().config.toValue, 1.5);
  assert.ok(end.latest().config.duration >= 1000 - 1e-7);
  end.tick(0.35);
  assert.deepEqual(arrivals, [false], 'Accepted completion alone cannot report a visual arrival');
  end.render({ moving: false });
  assert.equal(end.latest().config.toValue, 1.5, 'Automatic completion still finishes the final real road segment');
  assert.equal(end.motion().walking, true, 'The party keeps walking until its feet reach the ledge');
  end.complete();
}
assert.deepEqual(arrivals, [false, true], 'Arrival is emitted only once the rendered party reaches the actual endpoint');
assert.ok(end.motion().frame.atEnd);
close(end.motion().frame.y, layout.map.end.y, 'The trail physically ends at its painted clearing');
close(end.motion().frame.cameraY, layout.cameraMinY, 'The following camera holds at the end clearing');
assert.equal(end.motion().walking, false);
const arrived = plain(end.motion().frame);
const endCount = end.animations.length;
for (const progressMiles of [1.51, 2, 1000]) end.render({ progressMiles, moving: true });
assert.deepEqual(plain(end.motion().frame), arrived, 'Extra accepted activity cannot extend the finished trail');
assert.equal(end.animations.length, endCount, 'The endpoint cannot start a new travel loop');
assert.equal(end.motion().walking, false);
end.dispose();
for (const initialProps of [{ progressMiles: 1.8 }, { progressMiles: 0.2, endpointState: 'cleared' }]) {
  const savedEnd = mount({ initialProps }); savedEnd.render();
  assert.ok(savedEnd.motion().frame.atEnd, 'A saved completed route opens at its physical endpoint');
  assert.equal(savedEnd.animations.length, 0);
  savedEnd.dispose();
}

// Background and reduced-motion changes still reflect accepted save progress,
// but may not run a hidden animation or gait. Returning cannot invent a catch-up
// distance; the only target is the last accepted position.
for (const setting of [{ reduced: true }, { hidden: true }, { background: true }]) {
  const quiet = mount({ ...setting, initialProps: { progressMiles: 0.3 } });
  quiet.render(); quiet.render({ progressMiles: 0.36 });
  close(quiet.motion().frame.miles, 0.36, 'Quiet state directly reflects accepted progress');
  assert.equal(quiet.animations.length, 0);
  assert.equal(quiet.motion().walking, false);
  assert.equal(quiet.motion().cycle, 0);
  quiet.dispose();
}
for (const [pause, resume] of [['hide', 'show'], ['background', 'foreground'], ['reduced', 'reduced']]) {
  const quiet = mount({ initialProps: { progressMiles: 0.4 } }); quiet.render();
  quiet.render({ progressMiles: 0.42 }); quiet.tick(0.3);
  const interrupted = quiet.latest();
  if (pause === 'reduced') quiet.reduced(true); else quiet[pause]();
  assert.ok(interrupted.stopped, `${pause} stops the active interpolation`);
  assert.equal(quiet.motion().walking, false);
  assert.equal(quiet.motion().cycle, 0);
  quiet.render({ progressMiles: 0.46 });
  close(quiet.motion().frame.miles, 0.46, `${pause} keeps the actual accepted position`);
  const quietCount = quiet.animations.length;
  interrupted.complete?.({ finished: true }); quiet.render();
  if (resume === 'reduced') quiet.reduced(false); else quiet[resume]();
  assert.equal(quiet.animations.length, quietCount, `${resume} does not invent further distance`);
  close(quiet.motion().frame.miles, 0.46, `${resume} retains saved progress`);
  quiet.dispose();
}

// A shared gait must continue to suppress PixelSprite's independent timer;
// reduced motion also prevents walking poses with either source of gait.
const sharedSprite = mount({ component: 'PixelSprite', initialProps: { spriteKey: 'sproutle', walking: true, locomotion: true, facing: 'up', gaitCycle: 2 } });
sharedSprite.render();
assert.equal(sharedSprite.intervals.length, 0);
assert.equal(sharedSprite.requestedArt.at(-1).cycle, 2);
assert.equal(sharedSprite.requestedArt.at(-1).facing, 'up');
sharedSprite.render({ gaitCycle: 3 });
assert.equal(sharedSprite.requestedArt.at(-1).cycle, 3);
sharedSprite.dispose();
for (const gaitCycle of [undefined, 2]) {
  const reducedSprite = mount({ component: 'PixelSprite', reduced: true,
    initialProps: { spriteKey: 'sproutle', walking: true, locomotion: true, facing: 'up', gaitCycle } });
  reducedSprite.render();
  assert.equal(reducedSprite.intervals.length, 0, 'Reduced motion suppresses local gait with or without a shared phase');
  assert.equal(reducedSprite.requestedArt.at(-1).walking, false);
  assert.equal(reducedSprite.requestedArt.at(-1).reduceMotion, true);
  reducedSprite.dispose();
}
const independentSprite = mount({ component: 'PixelSprite', initialProps: { spriteKey: 'sproutle', walking: true } });
independentSprite.render();
assert.equal(independentSprite.intervals.length, 1, 'Other screens retain their independent gait');
independentSprite.render({ walking: false });
assert.ok(independentSprite.intervals[0].cleared);
independentSprite.dispose();

const companion = { creature: { name: 'Sproutle', sprite: 'sproutle', palette: [] } };
const keeper = { ...getWarden('maple'), creature: getCreature(getRoute('maple').warden) };
const onSceneArrival = () => {};
const onSceneTravel = () => {};
const scene = mount({ component: 'TrailScene', initialProps: {
  width: 390, height: 600, routeId: 'maple', tone: 'maple', progressMiles: 0.32, trailMiles: 1.5,
  encounterAtMiles: 0.35, endpointState: 'walking', playerGender: 'man', playerOutfit: 'grove', companion, keeper,
  onArrivalChange: onSceneArrival, onTravelFrame: onSceneTravel,
} });
scene.render();
const sceneNodes = descendants(scene.tree());
assert.ok(!sceneNodes.some(({ props }) => props.testID === 'trail-distant-rim'), 'No independent scenery strip divides the playable world');
assert.equal(sceneNodes.filter(({ type }) => type === 'SceneBackdrop').length, 0);
const controller = sceneNodes.find(({ type }) => type === 'ScrollingTrail');
assert.equal(controller.props.key, 'maple', 'Changing routes remounts the distance controller');
assert.equal(controller.props.progressMiles, 0.32);
assert.equal(controller.props.layout.trailMiles, 1.5);
assert.equal(controller.props.endpointState, 'walking');
assert.equal(controller.props.onArrivalChange, onSceneArrival, 'The real arrival signal reaches the route instead of ending inside the scenery component');
assert.equal(controller.props.onTravelFrame, onSceneTravel, 'Ordinary encounters consume the actual rendered travel signal');
const sceneLayout = controller.props.layout;
const sharedMotion = { frame: finite.finiteTrailFrame(sceneLayout, 0.32), walking: true, cycle: 2, active: true, reduce: false };
const sceneWorld = controller.props.children(sharedMotion);
assert.equal(sceneWorld.props.motion, sharedMotion);
const renderedWorld = sceneWorld.type(sceneWorld.props);
const worldNodes = descendants(renderedWorld);
const ground = worldNodes.find(({ type }) => type.name === 'TrailGround');
const partyLayer = worldNodes.find(({ type }) => type.name === 'TrailParty');
const destinationLayer = worldNodes.find(({ type }) => type.name === 'TrailDestination');
assert.equal(partyLayer.props.motion, sharedMotion, 'The party consumes the displayed route frame');
assert.equal(destinationLayer.props.frame, sharedMotion.frame, 'The waiting pair consumes the same camera as the approaching party');
assert.equal(destinationLayer.props.layout, sceneLayout);
assert.equal(destinationLayer.props.keeper, keeper, 'The route-selected Keeper and companion reach the actual destination layer');
assert.equal(ground.props.frame, sharedMotion.frame, 'The field, its planted vegetation and party share one camera');
assert.equal(ground.props.layout, sceneLayout);
assert.ok(!worldNodes.some(({ type }) => type.name === 'TrailHabitat' || type === 'IllustratedSprite'),
  'No prop-grid sticker is placed over the authored field or walking corridor');
const renderedGround = ground.type(ground.props);
assert.equal(renderedGround.props.testID, 'trail-traversable-ground');
inspectGroundSections(renderedGround, sceneLayout, sharedMotion.frame);
assert.ok(sceneLayout.map.sections.length > 1, 'The longer walk contains added native terrain before its original destination');

// The live party follows actual bends and shares one gait clock. Its footprint
// remains compact and stable, with feet registered against the painted road.
let firstHikerSize, firstHikerOffset;
const observedFacings = new Set(), observedX = new Set();
for (let i = 1; i <= 96; i += 1) {
  const frame = finite.finiteTrailFrame(sceneLayout, 1.5 * i / 97);
  const props = { layout: sceneLayout, motion: { frame, walking: true, cycle: i % 4 },
    playerGender: 'man', playerOutfit: 'grove', companion };
  const renderedParty = scene.exports.TrailParty(props);
  const nodes = descendants(renderedParty);
  const hiker = nodes.find(({ props: input }) => input.testID === 'trail-hiker');
  const follower = nodes.find(({ props: input }) => input.testID === 'trail-companion');
  const actors = nodes.filter(({ type }) => type === 'PixelSprite');
  const following = party.trailFollowingParty(sceneLayout, frame);
  const approach = destination.trailArrivalParty(sceneLayout, frame,
    following.player, following.companion, following.companionFacing);
  const expectedHiker = finite.finiteTrailProject(sceneLayout, frame, approach.player);
  const expectedFollower = finite.finiteTrailProject(sceneLayout, frame, approach.companion);
  assert.equal(actors.length, 2);
  assert.equal(actors[0].props.facing, approach.playerFacing);
  assert.equal(actors[0].props.backpack, true, 'The travelling player carries the same backpack shown in the closet');
  assert.equal(actors[1].props.backpack, undefined, 'Player equipment is not drawn on the companion');
  assert.equal(actors[1].props.facing, approach.companionFacing);
  assert.equal(actors[0].props.spriteKey, playerSprite('man', approach.playerFacing, [1, 0, 2, 0][i % 4]));
  assert.equal(actors[0].props.gaitCycle, i % 4);
  assert.equal(actors[1].props.gaitCycle, (i + 1) % 4, 'The companion uses the same clock');
  assert.ok(actors.every(({ props: input }) => input.walking && !input.bob));
  close(hiker.props.style.left, expectedHiker.x, 'The hiker uses the shared ground projection through arrival');
  close(hiker.props.style.top, expectedHiker.y, 'Hiker feet touch the same projected ground');
  close(follower.props.style.left, expectedFollower.x, 'The follower uses the shared ground projection through arrival');
  close(follower.props.style.top, expectedFollower.y, 'Companion feet touch the same projected ground');
  const offset = hiker.props.style.left - frame.screen.x;
  if (approach.mix === 0) {
    assert.equal(actors[0].props.facing, frame.facing, 'The hiker follows the road direction before entering the clearing');
    close(hiker.props.style.top, frame.screen.y, 'Following feet touch the traced road');
    close(offset, 0, 'Hiker feet stay on the painted centreline rather than an arbitrary screen-side lane');
    const followerWorldY = follower.props.style.top / sceneLayout.scaleY + frame.cameraY;
    close(follower.props.style.left / sceneLayout.scaleX + frame.cameraX,
      finite.finiteTrailCenterAt(sceneLayout, followerWorldY), 'The companion follows that same ground corridor through bends');
    if (frame.distance >= 47) {
      if (firstHikerOffset === undefined) firstHikerOffset = offset;
      close(offset, firstHikerOffset, 'The following lane does not drift at a camera boundary');
    }
    assert.ok(follower.props.style.top > hiker.props.style.top, 'The companion follows behind on the traced road');
    assert.ok(follower.props.style.top - hiker.props.style.top < 50, 'The party stays together');
  } else {
    assert.ok(sceneLayout.worldLength - frame.distance < destination.TRAIL_ARRIVAL_DISTANCE,
      'The party only leaves its following lane within the final clearing approach');
  }
  if (firstHikerSize === undefined) firstHikerSize = actors[0].props.size;
  close(actors[0].props.size, firstHikerSize, 'Actors keep the same scale all along the world');
  assert.ok(actors[0].props.size <= 36, 'The hiker stays compact in the phone environment');
  observedFacings.add(actors[0].props.facing);
  observedX.add(Math.round(hiker.props.style.left));
  const stopped = scene.exports.TrailParty({ ...props, motion: { frame, walking: false, cycle: 0 } });
  assert.ok(descendants(stopped).filter(({ type }) => type === 'PixelSprite').every(({ props: input }) => !input.walking));
  const stoppedHiker = descendants(stopped).find(({ props: input }) => input.testID === 'trail-hiker');
  assert.deepEqual(plain(stoppedHiker.props.style), plain(hiker.props.style), 'Stopping cannot move feet');
}
assert.deepEqual([...observedFacings].sort(), ['left', 'right', 'up']);
assert.ok(observedX.size > 15, 'The rendered hiker visibly traverses broad lateral bends');

// The route can begin midway around a bend. The party enters on the actual
// road continuation, with enough room for the follower to remain visible and
// settle into the normal following lane without either foot leaving the map.
const entrances = [['maple', 'forest', 1.5], ['frostpine', 'ice-cavern', 1.5],
  ...ROUTES.map((route) => [route.id, undefined, route.miles])];
for (const [routeId, group, trailMiles] of entrances) {
  const entranceLayout = finite.finiteTrailLayout({ width: 320, height: 440, trailMiles, routeId, group });
  for (const distance of [0, 5, 10, 20, 30, 40, 47]) {
    const frame = finite.finiteTrailFrame(entranceLayout, distance / entranceLayout.pixelsPerMile);
    const drawn = scene.exports.TrailParty({ layout: entranceLayout, motion: { frame, walking: distance > 0, cycle: 0 },
      playerGender: 'man', playerOutfit: 'grove', companion });
    const boxes = ['trail-hiker', 'trail-companion'].map((id) => {
      const anchor = descendants(drawn).find(({ props }) => props.testID === id);
      const body = childrenOf(anchor).find(({ props }) => props?.style?.width > 0 && props.style.height > 0).props.style;
      assert.ok(anchor.props.style.left > 0 && anchor.props.style.left < entranceLayout.width);
      assert.ok(anchor.props.style.top > 0 && anchor.props.style.top < entranceLayout.height);
      return { left: anchor.props.style.left + body.left, top: anchor.props.style.top + body.top,
        right: anchor.props.style.left + body.left + body.width, bottom: anchor.props.style.top,
        width: body.width, height: body.height };
    });
    const [hero, follower] = boxes;
    const overlap = Math.max(0, Math.min(hero.right, follower.right) - Math.max(hero.left, follower.left))
      * Math.max(0, Math.min(hero.bottom, follower.bottom) - Math.max(hero.top, follower.top));
    assert.ok(overlap / (follower.width * follower.height) < 0.18, `${routeId}: the entrance road keeps the follower clearly visible`);
    if (distance === 0) {
      assert.equal(overlap, 0, `${routeId}: the two starting bodies are entirely separate`);
      const tail = entranceLayout.map.entrancePoints.at(-1);
      const followerFoot = descendants(drawn).find(({ props }) => props.testID === 'trail-companion').props.style;
      close(followerFoot.left / entranceLayout.scaleX + frame.cameraX, tail.x,
        `${routeId}: the follower starts on its actual road continuation`);
      close(followerFoot.top / entranceLayout.scaleY + frame.cameraY, tail.y,
        `${routeId}: the follower is grounded behind the playable start`);
    }
  }
}

// Encounter timing does not own the landscape. Completing an encounter or
// reopening a trail must never relocate vegetation to the next threshold.
// Native plants are pixels in the same image as their roots, field and path.
const terrain = mount({ component: 'TrailTerrain' });
for (const nextEncounter of [0.35, 0.7, 1.49, null]) {
  scene.render({ encounterAtMiles: nextEncounter });
  const nextController = descendants(scene.tree()).find(({ type }) => type === 'ScrollingTrail');
  const worldNode = nextController.props.children(sharedMotion);
  const nextWorld = worldNode.type(worldNode.props);
  assert.deepEqual(plain(nextWorld), plain(renderedWorld),
    'Encounter thresholds cannot add, remove or move scenery at the same accepted position');
}
const frameA = finite.finiteTrailFrame(sceneLayout, 0.32), frameB = finite.finiteTrailFrame(sceneLayout, 0.34);
const paintingsAt = (frame) => inspectGroundSections(terrain.exports.TrailGround({
  layout: sceneLayout, frame, group: 'forest',
}), sceneLayout, frame);
const paintingsA = paintingsAt(frameA), paintingsB = paintingsAt(frameB);
const sharedPaintings = paintingsA.filter((a) => paintingsB.some((b) => a.section.id === b.section.id));
assert.ok(sharedPaintings.length > 0, 'Accepted movement retains nearby world terrain while the camera advances');
for (const paintingA of sharedPaintings) {
  const paintingB = paintingsB.find((painting) => painting.section.id === paintingA.section.id);
  close(paintingB.style.left - paintingA.style.left, (frameA.cameraX - frameB.cameraX) * sceneLayout.scaleX,
    'Native vegetation pans horizontally with its field');
  close(paintingB.style.top - paintingA.style.top, (frameA.cameraY - frameB.cameraY) * sceneLayout.scaleY,
    'Native vegetation pans vertically with its field');
  assert.equal(paintingA.width, paintingB.width, 'The field and its vegetation retain their authored scale');
  assert.equal(paintingA.height, paintingB.height);
  assert.equal(paintingA.source, paintingB.source, 'Visible vegetation stays in the same painting as its roots');
}

const renderWorldAt = (miles) => {
  const node = controller.props.children({ ...sharedMotion, frame: finite.finiteTrailFrame(sceneLayout, miles), walking: false, cycle: 0 });
  return node.type(node.props);
};
const finalFrame = finite.finiteTrailFrame(sceneLayout, 1.5);
let previousWaiting;
for (const miles of [0, 0.28, 0.35, 0.7, 1.49, 1.5]) {
  const nodes = descendants(renderWorldAt(miles));
  assert.ok(!nodes.some(({ props }) => props.testID === 'trail-end-marker'),
    'The waiting pair identifies the destination without a floating TRAIL END badge');
  const waitingLayer = nodes.find(({ type }) => type.name === 'TrailDestination');
  assert.ok(waitingLayer, 'The destination exists while the hiker is still far down the trail');
  const waitingNodes = descendants(waitingLayer.type(waitingLayer.props));
  const waitingSprites = waitingNodes.filter(({ type }) => type === 'PixelSprite');
  assert.equal(waitingSprites.length, 2);
  assert.equal(waitingSprites[0].props.spriteKey, wardenSprite(keeper.kit, 'down', 0));
  assert.equal(waitingSprites[1].props.spriteKey, keeper.creature.sprite);
  assert.ok(waitingSprites.every(({ props }) => props.walking === false && props.bob === false),
    'The waiting pair stays still while the party approaches');
  const contacts = destination.trailDestinationContacts(sceneLayout.map);
  const frame = waitingLayer.props.frame;
  const waiting = ['trail-keeper', 'trail-keeper-companion'].map((id, index) => {
    const anchor = waitingNodes.find(({ props }) => props.testID === id);
    const source = index ? contacts.opponent : contacts.keeper;
    close(anchor.props.style.left, (source.x - frame.cameraX) * sceneLayout.scaleX,
      'Waiting feet pan horizontally with their own clearing');
    close(anchor.props.style.top, (source.y - frame.cameraY) * sceneLayout.scaleY,
      'Waiting feet pan vertically with their own clearing');
    return { x: anchor.props.style.left / sceneLayout.scaleX + frame.cameraX,
      y: anchor.props.style.top / sceneLayout.scaleY + frame.cameraY };
  });
  if (previousWaiting) waiting.forEach((point, index) => {
    close(point.x, previousWaiting[index].x, 'Accepted progress never shifts a waiting actor across its clearing');
    close(point.y, previousWaiting[index].y, 'Accepted progress never moves or respawns the waiting pair');
  });
  previousWaiting = waiting;
  if (miles === 0) assert.ok(waitingSprites.every(({ props }) => props.accessibilityLabel === undefined),
    'The pair starts offscreen in the actual distant destination');
  if (miles === 1.49 || miles === 1.5) assert.ok(waitingSprites.every(({ props }) => props.accessibilityLabel?.includes('waiting')),
    'Both waiting actors are visible before arrival and at the endpoint');
  assert.ok(!nodes.some(({ props }) => ['trail-grass-marker', 'trail-habitat-cue'].includes(props.testID)),
    'No floating habitat label or viewport-attached plant badge covers the field');
}

// Assert the actual JSX selects every regional map with its own integrated
// field vegetation. No regional route can fall back to a single plant sticker.
const biomeGroups = [...new Set(Object.values(sceneArt.TRAIL_SCENE_GROUPS))].filter((group) => group !== 'gym');
assert.equal(biomeGroups.length, 16);
const renderedSources = new Set();
for (const group of biomeGroups) {
  const tone = Object.keys(sceneArt.TRAIL_SCENE_GROUPS).find((key) => sceneArt.TRAIL_SCENE_GROUPS[key] === group);
  const regionalScene = mount({ component: 'TrailScene', initialProps: {
    width: 390, height: 600, routeId: tone, tone, progressMiles: 0.32, trailMiles: 1.5,
    encounterAtMiles: 0.35, playerGender: 'man', playerOutfit: 'grove', companion,
  } });
  regionalScene.render();
  const regionalController = descendants(regionalScene.tree()).find(({ type }) => type === 'ScrollingTrail');
  const regionalLayout = regionalController.props.layout;
  assert.equal(regionalLayout.map.group, group);
  const regionalFrame = finite.finiteTrailFrame(regionalLayout, 0.32);
  const regionalWorldNode = regionalController.props.children({ ...sharedMotion, frame: regionalFrame });
  const regionalWorld = regionalWorldNode.type(regionalWorldNode.props);
  const regionalGroundNode = descendants(regionalWorld).find(({ type }) => type.name === 'TrailGround');
  const regionalGround = regionalGroundNode.type(regionalGroundNode.props);
  inspectGroundSections(regionalGround, regionalLayout, regionalFrame);
  const destinationFrame = finite.finiteTrailFrame(regionalLayout, regionalLayout.trailMiles);
  const destinationPlanes = inspectGroundSections(terrain.exports.TrailGround({
    layout: regionalLayout, frame: destinationFrame, group,
  }), regionalLayout, destinationFrame);
  const terminal = destinationPlanes.find(({ section }) => section.kind === 'terminal');
  assert.ok(terminal, `${group}: the original destination painting is visible on arrival`);
  assert.equal(terminal.source, maps.TRAIL_MAP_ART[group].source, `${group}: the real renderer keeps its unique original clearing and vista`);
  assert.equal(terminal.section.top, 0, 'Additional terrain does not relocate the original clearing');
  assert.equal(terminal.section.mirror, regionalLayout.map.mirror, `${group}: the terminal mirror matches the route geometry`);
  renderedSources.add(terminal.source);
  regionalScene.dispose();

  assert.ok(!descendants(regionalWorld).some(({ type }) => type.name === 'TrailHabitat' || type === 'IllustratedSprite'),
    `${group}: vegetation remains integrated into the native terrain`);
  for (const fraction of [0.1, 0.35, 0.6, 0.9]) {
    const movingFrame = finite.finiteTrailFrame(regionalLayout, fraction * regionalLayout.trailMiles);
    const movingGround = terrain.exports.TrailGround({ layout: regionalLayout, frame: movingFrame, group });
    inspectGroundSections(movingGround, regionalLayout, movingFrame);
  }
  for (const section of regionalLayout.map.sections.slice(1)) {
    const joinFrame = { ...regionalFrame, cameraY: section.top - regionalLayout.viewWorldHeight / 2 };
    const joiningPlanes = inspectGroundSections(terrain.exports.TrailGround({
      layout: regionalLayout, frame: joinFrame, group,
    }), regionalLayout, joinFrame);
    const southIndex = joiningPlanes.findIndex((plane) => plane.section.id === section.id);
    assert.ok(southIndex >= 0 && southIndex < joiningPlanes.length - 1, `${group}: both sides of a terrain join are present`);
    const south = joiningPlanes[southIndex], north = joiningPlanes[southIndex + 1];
    close(north.section.top + north.section.height - south.section.top, sections.TRAIL_SECTION_OVERLAP,
      `${group}: terrain planes meet at the fixed ground collar without a gap`);
    close(north.style.top + north.height - south.style.top,
      sections.TRAIL_SECTION_OVERLAP * regionalLayout.scaleY, `${group}: the rendered join shares the physical ground scale`);
  }
}
assert.equal(renderedSources.size, 16);

const finalParty = scene.exports.TrailParty({ layout: sceneLayout, motion: { frame: finalFrame, walking: false, cycle: 0 },
  playerGender: 'man', playerOutfit: 'grove', companion });
const arrivalActors = ['trail-hiker', 'trail-companion'].map((id) => {
  const anchor = descendants(finalParty).find(({ props }) => props.testID === id);
  const sprite = childrenOf(anchor).find(({ props }) => props?.style?.width > 0 && props.style.height > 0);
  assert.ok(sprite, `${id}: measurable actor envelope`);
  return { id, left: anchor.props.style.left + sprite.props.style.left,
    top: anchor.props.style.top + sprite.props.style.top,
    width: sprite.props.style.width, height: sprite.props.style.height };
});
for (const actor of arrivalActors) {
  assert.ok(actor.left >= 0 && actor.left + actor.width <= sceneLayout.width,
    `The ${actor.id} remains in the arrival view`);
  assert.ok(actor.top >= 0 && actor.top + actor.height <= sceneLayout.height);
}
assert.ok(!descendants(renderWorldAt(1.5)).some(({ type }) => type.name === 'TrailHabitat' || type === 'IllustratedSprite'),
  'The endpoint stays open without an encounter patch on its battle floor');
scene.dispose(); terrain.dispose();
console.log('ok   only accepted route miles move the real controller; saved routes reopen at the same point');
console.log('ok   pause/resume, superseded callbacks and visibility gates never create extra travel');
console.log('ok   actual arrival clamps the path and camera; further activity cannot extend the world');
console.log('ok   hiker and companion follow the painted bends with shared gait and compact stable scale');
console.log('ok   all sixteen extended environments retain native field vegetation, culled terrain sections and joined ground under one camera');
console.log('ok   encounter thresholds cannot relocate scenery or add floating habitat labels; the clearing stays open');
console.log('ok   the exact waiting Keeper and companion persist at the destination before arrival; the party enters separate clearing contacts');
console.log('ok   reduced motion stops gait and animation while preserving accepted progress');

assert.match(sectionArt.trailSectionArtFor('forest','maple','middle-2').source,/waysides\/maple.jpg$/);
assert.match(sectionArt.trailSectionArtFor('forest','maple','middle-0').source,/waysides\/ruins.jpg$/);
assert.match(sectionArt.trailSectionArtFor('forest','rill','middle-2').source,/forest.png$/);

// These are walking contacts in the original paintings, not overlay anchors.
// A revised middle section must never move one of these four landmarks.
const contacts = [[.05,369,847],[.10,656,761],[.20,495,449],[.30,512,116]];
const styles = new Set();
for (const {id:routeId,miles:trailMiles} of ROUTES) {
  const l = finite.finiteTrailLayout({width:390,height:580,routeId,trailMiles});
  const entrance = l.map.sections.at(-1);
  const art = sectionArt.trailSectionArtFor(l.group,routeId,entrance.id);
  assert.match(art.source,/waysides\/(maple|coast|arid|snow)\.jpg$/);
  styles.add(art.source);
  assert.equal(l.map.sections.filter(s => s.id.startsWith('entry-')).length, routeId==='maple'?0:1);
  assert.ok(Math.abs(l.worldLength - trailMiles * 6000) < 1e-6);
  for (const [miles,x,y] of contacts) {
    const frame = finite.finiteTrailFrame(l,miles);
    assert.ok(Math.abs((entrance.mirror ? l.worldWidth - frame.x : frame.x) - x) < 2, routeId+' x '+miles);
    assert.ok(Math.abs(frame.y - entrance.top - y) < 2, routeId+' y '+miles);
    assert.ok(sections.visibleTrailSections(l,frame).includes(entrance));
    const follower = party.trailFollowingParty(l,frame);
    assert.ok(follower.investigating);
    if(miles===.30)assert.equal(follower.companionFacing,entrance.mirror?'left':'right');
    assert.ok(!party.trailFollowingParty(l,finite.finiteTrailFrame(l,miles+.015)).investigating);
  }
  assert.ok(l.map.points.every(p=>p.x > 40 && p.x < l.worldWidth-40));
  assert.ok(l.map.sections.every(s=>s.width>=l.worldWidth && s.width<=l.worldWidth*1.25));
}
assert.equal(styles.size,4);
console.log('ok   all four walking landmarks align across '+ROUTES.length+' trails, including reflected routes');
