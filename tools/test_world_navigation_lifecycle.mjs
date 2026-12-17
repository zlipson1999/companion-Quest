// Exercise the real hooks and room handlers with deliberately late callbacks.
// Clearing a host timer cannot retract work that was already queued.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as navigation from '../src/state/worldNavigation.js';
import * as homestead from '../src/data/homestead.js';
import * as livingClockHome from '../src/state/livingClock.js';
import * as homeWalk from '../src/state/homeWalk.js';
import * as maps from '../src/data/maps.js';
import { HOME_TRAIL_MANUAL } from '../src/data/battleMoves.js';
import { canCollectHomeManual } from '../src/state/trailManuals.js';
import * as caverns from '../src/data/glimmerdeep.js';
import * as districts from '../src/data/districts.js';
import * as passage from '../src/data/passage.js';
import * as neighbours from '../src/data/neighbours.js';
import * as laneReducer from '../src/state/laneReducer.js';
import * as laneClock from '../src/state/livingClock.js';
import * as roundsData from '../src/data/rowanRounds.js';
import * as lane from '../src/data/laneRoutine.js';
import * as rowanSpar from '../src/data/rowanSpar.js';
import * as travel from '../src/data/travel.js';
import * as trailAccess from '../src/data/trailAccess.js';
import { FRESH } from '../src/state/hydrate.js';

const compiled = new Map();
function source(file) {
  if (!compiled.has(file)) compiled.set(file, transformSync(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), {
    babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code);
  return compiled.get(file);
}

// Layout and passive effects are separate so a test can deliver an old
// callback after render, before commit, and again after effect cleanup.
function runtime(clock = Date) {
  const slots = [], timers = [], listeners = new Map();
  let cursor = 0, dirty = false, disposed = false, postUnmountWrites = 0;
  let component, input, output, layouts = [], effects = [];
  const changed = (previous, deps) => !previous || !deps || deps.some((dep, index) => !Object.is(dep, previous[index]));
  const effect = (queue, setup, deps) => {
    const index = cursor++, slot = slots[index] || (slots[index] = {});
    if (changed(slot.deps, deps)) queue.push(() => {
      slot.cleanup?.();
      slot.deps = deps;
      slot.cleanup = setup();
    });
  };
  const memo = (compute, deps) => {
    const index = cursor++, slot = slots[index] || (slots[index] = {});
    if (changed(slot.deps, deps)) { slot.value = compute(); slot.deps = deps; }
    return slot.value;
  };
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useRef: (initial) => {
      const index = cursor++;
      return slots[index] || (slots[index] = { current: initial });
    },
    useState: (initial) => {
      const index = cursor++, slot = slots[index] || (slots[index] = { value: typeof initial === 'function' ? initial() : initial });
      return [slot.value, (next) => {
        if (disposed) postUnmountWrites += 1;
        const value = typeof next === 'function' ? next(slot.value) : next;
        if (!Object.is(value, slot.value)) { slot.value = value; dirty = true; }
      }];
    },
    useMemo: memo,
    useCallback: (fn, deps) => memo(() => fn, deps),
    useEffect: (setup, deps) => effect(effects, setup, deps),
    useLayoutEffect: (setup, deps) => effect(layouts, setup, deps),
  };
  const addTimer = (fn, ms, interval) => {
    const id = timers.length; // Include timer id 0: it is a valid host handle.
    timers.push({ id, fn, ms, interval, active: true });
    return id;
  };
  const clear = (id) => { if (timers[id]) timers[id].active = false; };
  const renderOnly = (next = input) => {
    input = next; cursor = 0; dirty = false; layouts = []; effects = [];
    output = component(input);
    return output;
  };
  const flush = () => {
    let count = 0;
    do {
      const pendingLayouts = layouts; layouts = [];
      pendingLayouts.forEach((run) => run());
      const pendingEffects = effects; effects = [];
      pendingEffects.forEach((run) => run());
      if (!dirty) break;
      assert.ok(++count < 20, 'Hook tree settles');
      renderOnly();
    } while (true);
    return output;
  };
  return {
    React, timers, listeners,
    load: (file, dependencies = {}) => {
      const exports = {};
      const modules = {
        react: { __esModule: true, default: React, ...React },
        'react-native': { Platform: { OS: 'web' }, View: 'View' },
        './worldNavigation': navigation, ...dependencies,
      };
      runInNewContext(source(file), {
        exports, Date: clock,
        require: (name) => { assert.ok(name in modules, file + ': unexpected dependency ' + name); return modules[name]; },
        setTimeout: (fn, ms) => addTimer(fn, ms, false), clearTimeout: clear,
        setInterval: (fn, ms) => addTimer(fn, ms, true), clearInterval: clear,
        window: {
          addEventListener: (name, fn) => { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); },
          removeEventListener: (name, fn) => listeners.get(name)?.delete(fn),
        },
      });
      return exports.default;
    },
    mount: (fn, props) => { component = fn; renderOnly(props); return flush(); },
    renderOnly,
    render: (props) => { renderOnly(props); return flush(); },
    flush,
    current: () => output,
    active: () => timers.filter((timer) => timer.active),
    fire: (timer, queued = false) => {
      if (!queued && !timer.active) return;
      if (!timer.interval) timer.active = false;
      timer.fn();
    },
    unmount: () => {
      disposed = true;
      slots.forEach((slot) => slot.cleanup?.());
      layouts = []; effects = [];
    },
    postUnmountWrites: () => postUnmountWrites,
  };
}

const floorA = { id: 'home', visualId: 'downstairs', cols: 6, rows: 6, grid: Array(6).fill('......') };
const floorB = { ...floorA, visualId: 'upstairs' };
const start = { x: 1, y: 1 };
function walking(props = {}) {
  const host = runtime(), calls = [];
  const useNavigation = host.load('state/useWorldNavigation.js');
  const initial = { map: floorA, player: start, enabled: true, onMove: (dir) => calls.push(dir), ...props };
  host.mount(useNavigation, initial);
  return { host, calls, initial };
}

{
  const { host, calls } = walking({ smoothWalk: true });
  host.current().walkTo(4, 1);
  const path = host.active()[0];
  assert.equal(path.ms, navigation.WALK_STEP_MS);
  host.fire(path);
  const release = host.current().move('down', true);
  assert.equal(host.active()[0].ms, path.ms);
  host.fire(path, true);
  release();
  assert.deepEqual(calls, ['right', 'right', 'down']);
  assert.equal(host.active().length, 0);
  host.unmount();
}

for (const [map, landing] of [[maps.DOWNSTAIRS, maps.DOWNSTAIRS.anchors.fromStairs], [maps.BEDROOM, maps.BEDROOM.spawn]]) {
  const stair = map.furnishings.find((item) => item.code === 's');
  for (let y = stair.y; y < stair.y + stair.height; y += 1) {
    for (let x = stair.x; x < stair.x + stair.width; x += 1) {
      const calls = [];
      const { host } = walking({ map, player: landing, onMove: (dir) => { calls.push(dir); return false; } });
      host.current().walkTo(x, y);
      assert.deepEqual(calls, ['right'], 'Clicking any tread enters from the left landing toward the wall');
      assert.equal(host.active().length, 0, 'The stair departure stops its click route immediately');
      host.unmount();
    }
  }
}

{
  const { host, calls, initial } = walking();
  const oldControls = host.current();
  oldControls.walkTo(4, 1);
  const oldTimer = host.active()[0];
  assert.equal(oldTimer.ms, 175);
  assert.deepEqual(calls, ['right'], 'Click takes its first step immediately');
  const newCalls = [];
  // Same map id, rows and columns: only the scene/floor identity changed.
  host.renderOnly({ ...initial, map: floorB, onMove: (dir) => newCalls.push(dir) });
  host.fire(oldTimer, true);
  oldControls.move('down');
  oldControls.walkTo(3, 1);
  assert.equal(newCalls.length, 0, 'Old work cannot call the new room before layout cleanup');
  host.flush();
  assert.equal(host.active().length, 0);
  assert.equal(host.current().target, null);
  host.current().walkTo(1, 4);
  const newTimer = host.active()[0];
  host.fire(oldTimer, true);
  assert.equal(newTimer.active, true, 'Old completion cannot cancel the new room path');
  assert.deepEqual(newCalls, ['down']);
  host.fire(newTimer);
  host.fire(newTimer);
  host.flush();
  assert.deepEqual(newCalls, ['down', 'down', 'down'], 'New room completes normal walking');
  assert.equal(host.current().target, null);
  assert.equal(host.active().length, 0);
  host.unmount();
}

{
  const { host, calls } = walking();
  host.current().walkTo(4, 1);
  const replaced = host.active()[0];
  host.current().walkTo(1, 4);
  const current = host.active()[0];
  host.fire(replaced, true);
  assert.deepEqual(calls, ['right', 'down'], 'Replacing a click path discards an already queued old step');
  assert.equal(current.active, true);
  host.current().move('left');
  host.fire(current, true);
  assert.deepEqual(calls, ['right', 'down', 'left'], 'Manual input also cancels the click path');
  host.unmount();
}

{
  const { host, calls, initial } = walking();
  const controls = host.current();
  controls.walkTo(4, 1);
  const timer = host.active()[0];
  const keydown = [...host.listeners.get('keydown')][0];
  host.renderOnly({ ...initial, enabled: false });
  host.fire(timer, true);
  controls.move('up');
  keydown({ key: 'ArrowDown', target: { tagName: 'DIV' }, preventDefault() {} });
  assert.deepEqual(calls, ['right'], 'A menu/dialog disables both queued and manual input before effects run');
  host.flush();
  assert.equal(host.active().length, 0);
  host.unmount();
  host.fire(timer, true);
  controls.walkTo(1, 4);
  assert.equal(host.postUnmountWrites(), 0, 'Disposed controls do not update unmounted state');
}

{
  const blocked = walking({ onMove: () => false });
  blocked.host.current().walkTo(4, 1);
  blocked.host.flush();
  assert.equal(blocked.host.active().length, 0, 'A blocked step/door stops the rest of the path');
  assert.equal(blocked.host.current().target, null);
  blocked.host.unmount();
  const host = runtime();
  const useNavigation = host.load('state/useWorldNavigation.js');
  host.mount(useNavigation, { map: floorA, player: start, enabled: true, onMove: () => host.unmount() });
  host.current().walkTo(4, 1);
  assert.equal(host.active().length, 0, 'Synchronous departure on the first step cannot orphan an interval');
  assert.equal(host.postUnmountWrites(), 0);
}

{
  const host = runtime(), actions = [];
  const useTransition = host.load('state/useWorldTransition.js');
  const old = host.mount(useTransition, 'downstairs');
  assert.equal(old.schedule(() => actions.push('downstairs'), 120), true);
  const oldTimer = host.active()[0];
  assert.equal(old.isBlocked(), true, 'Departure locks synchronously, before rerender');
  assert.equal(old.schedule(() => actions.push('duplicate'), 140), false);
  host.renderOnly('upstairs');
  host.fire(oldTimer, true);
  assert.equal(actions.length, 0, 'An old action cannot run across the scene render boundary');
  assert.equal(old.schedule(() => actions.push('stale schedule'), 120), false);
  host.flush();
  assert.equal(host.current().isBlocked(), false);
  host.current().schedule(() => actions.push('upstairs'), 120);
  const nextTimer = host.active()[0];
  host.fire(oldTimer, true);
  host.fire(nextTimer);
  assert.deepEqual(actions, ['upstairs']);
  assert.equal(host.current().isBlocked(), true, 'Departure stays locked through the action/commit gap');
  assert.equal(host.current().schedule(() => actions.push('duplicate after fire'), 120), false);
  host.fire(nextTimer, true);
  assert.deepEqual(actions, ['upstairs'], 'The same queued callback only acts once');
  host.unmount();
  host.fire(nextTimer, true);
  assert.equal(old.schedule(() => actions.push('unmounted'), 120), false);
}

function room(file, entries = [], props = {}, meta = {}, { review = false, companion = null } = {}) {
  const host = runtime(), spots = new Map(entries), visits = [], dispatches = [];
  const state = { meta, party: companion ? [companion] : [], stats: { distanceMi: 0 }, trails: FRESH.trails };
  const dispatch = (action) => {
    dispatches.push(action);
    if (action.type === 'MARK_META') state.meta = { ...state.meta, ...action.payload };
  };
  const useTransition = host.load('state/useWorldTransition.js');
  const useResidents = host.load('state/useLaneResidents.js', { '../data/laneRoutine': lane, '../data/maps': maps });
  const useRounds = host.load('state/useRowanRounds.js', {
    '../data/laneRoutine': lane, '../data/maps': maps, '../data/rowanRounds': roundsData, './laneReducer': laneReducer,
  });
  const useNeighbours = host.load('state/useNeighbours.js', {
    '../data/laneRoutine': lane, '../data/neighbours': neighbours, '../data/maps': maps,
    './laneReducer': laneReducer, './livingClock': laneClock,
  });
  const Screen = host.load('screens/' + file, {
    '../data/neighbours': neighbours,
    '../data/travel': travel, '../data/trailAccess': trailAccess,
    '../components/LocalTrails': {__esModule:true,default:'LocalTrails'},
    '../state/useStreetLife': {__esModule:true,default:()=>({actors:[],pass:()=>true,approach(){}})},
    '../data/glimmerdeep': caverns, '../data/passage': passage, '../data/districts': districts,
    '../state/useNeighbours': { __esModule: true, default: useNeighbours },
    '../state/useRowanRounds': { __esModule: true, default: useRounds },
    '../components': Object.fromEntries(['Screen', 'WorldScreen', 'DialogueBox', 'CompanionStatus'].map((name) => [name, name])),
    '../theme': { palette: {}, screen: {}, space: { md: 12 }, tokens: {} },
    '../state': { useGame: () => ({ state, dispatch }), useCompanion: () => companion },
    '../state/practice': { isPracticeMode: () => review },
    '../state/sunkistReview': { isSunkistReview: () => review },
    '../state/homeWalk': homeWalk,
    '../data/homestead': homestead,
    '../state/livingClock': livingClockHome,
    '../state/useWorldTransition': { __esModule: true, default: useTransition },
    '../state/useLaneResidents': { __esModule: true, default: useResidents },
    './navContext': { useNav: () => ({ navigate: (name, params) => visits.push({ name, params }), toBattle: params => visits.push({name:'battle',params}) }) },
    '../audio': { playSfx() {} },
    '../data/maps': maps,
    '../data/rowanSpar': rowanSpar,
    '../data/battleMoves': { HOME_TRAIL_MANUAL },
    '../state/trailManuals': { canCollectHomeManual },
    './placeMemory': {
      recallSpot: (key, fallback, valid) => spots.has(key) && (!valid || valid(spots.get(key))) ? spots.get(key) : fallback,
      rememberSpot: (key, value) => spots.set(key, value),
      forgetSpot: (key) => spots.delete(key),
    },
  });
  host.mount(Screen, props);
  const currentTree=host.current;
  const worldNode=node=>!node||typeof node!=='object'?null:Array.isArray(node)?node.map(worldNode).find(Boolean):node.type==='WorldScreen'?node:worldNode(node.children);
  host.current=()=>worldNode(currentTree())||currentTree();
  const walk = (target) => {
    const before = host.current().props;
    const path = navigation.pathToTile(before.map, before.player, target);
    assert.ok(path.length, file + ': destination has an actual walk path');
    for (const dir of path) {
      const proceed = host.current().props.onMove(dir);
      host.flush();
      if (proceed === false) break;
    }
  };
  return { host, spots, visits, dispatches, walk, state };
}

{
  const { host, visits } = room('HubScreen.js', [['hub', maps.HUB.anchors.fromHouse]]);
  const oldMove = host.current().props.onMove;
  assert.equal(oldMove('up'), false);
  const door = host.active()[0];
  assert.equal(door.ms, 130);
  oldMove('up'); oldMove('down');
  assert.equal(host.active().length, 1, 'Repeated porch input schedules one departure');
  host.fire(door);
  host.flush();
  assert.equal(visits.length, 1);
  assert.equal(visits[0].name, 'rest', 'The home porch still enters Home');
  oldMove('up');
  assert.equal(host.active().length, 0);
  host.unmount();
  host.fire(door, true);
  assert.equal(visits.length, 1, 'A stale town door cannot redirect the next screen');
}

{
  const { host, visits, walk } = room('HubScreen.js', [['hub', maps.HUB.anchors.fromGym]]);
  // Live 390px-wide iframe after the gym menu returns to town. Outer browser
  // click (666,269) becomes client (179,181) within that iframe.
  const tile = navigation.tileForWorldPress({
    nativeEvent: { clientX: 179, clientY: 181 },
    currentTarget: { getBoundingClientRect: () => ({
      left: 20.371895, top: 175.94232, width: 347.25, height: 347.25,
    }) },
  }, { tileSize: 347.25 / maps.HUB.cols, cols: maps.HUB.cols, rows: maps.HUB.rows });
  assert.deepEqual(tile, maps.HUB.anchors.trailGate);
  walk(tile);
  assert.equal(host.current().props.player.x, tile.x);
  assert.equal(host.current().props.player.y, tile.y);
  assert.equal(visits.length, 0);
  assert.equal(host.active().length, 1, 'The gate path schedules only its intended destination');
  host.fire(host.active()[0]);
  assert.equal(visits.length, 1);
  assert.equal(visits[0].name, 'route', 'A gate click from the gym doorstep cannot re-enter the gym');
  host.unmount();
}

{
  const { host, spots } = room('HubScreen.js', [], { params: { entry: 'trail' } });
  const arrival = host.active().slice();
  assert.equal(arrival.length, maps.HUB.trailArrival.length - 1);
  host.unmount();
  arrival.forEach((timer) => host.fire(timer, true));
  assert.equal(spots.has('hub'), false, 'A disposed arrival cannot overwrite the current town position');
  assert.equal(host.postUnmountWrites(), 0);
}

{
  const { host } = room('HubScreen.js', [], { params: { entry: 'trail' } }, { sparDone: true, homeTourDone: true });
  const arrival = host.active().slice();
  arrival.forEach((timer) => {
    const world = host.current().props;
    assert.equal(world.showControl, false, 'Movement is locked during the trail return');
    assert.equal(world.menu.length, 0, 'The menu stays hidden during the trail return');
    assert.equal(world.townResidents, null, 'The town walk starts after the scripted arrival');
    assert.equal(world.onMove('left'), false);
    host.fire(timer); host.flush();
  });
  assert.equal(host.current().props.showControl, true);
  assert.ok(host.current().props.menu.length > 0);
  assert.equal(host.current().props.townResidents.length, 2);
  host.unmount();
}

{
  const { LANE_ROUTINE, besideLaneActor, sameLaneTile } = lane;
  LANE_ROUTINE.forEach((stop, index) => {
    const next = LANE_ROUTINE[(index + 1) % LANE_ROUTINE.length];
    assert.ok(besideLaneActor(...stop.actors), 'Pebblepup stays a step behind Rowan');
    stop.actors.forEach((actor, i) => {
      assert.ok(maps.isWalkable(maps.HUB, actor.x, actor.y));
      assert.ok(!maps.triggerForCode(maps.tileAt(maps.HUB, actor.x, actor.y)));
      assert.ok(besideLaneActor(actor, next.actors[i]), 'Every step follows the town grid, including the end of the loop');
    });
  });

  const besidePond = [['hub', { x: 8, y: 18, facing: 'left' }]];
  const beforeGym = room('HubScreen.js', besidePond).host;
  assert.equal(beforeGym.current().props.townResidents, null);
  beforeGym.unmount();

  const beforeWake = room('HubScreen.js', besidePond, {}, { sparDone: true }).host;
  assert.equal(beforeWake.current().props.townResidents, null, 'The spar alone does not start the town tour');
  beforeWake.unmount();

  const { host, visits, dispatches } = room('HubScreen.js', besidePond, {}, { sparDone: true, homeTourDone: true, townTourDone: true });
  const opening = host.current().props;
  assert.equal(opening.residentAction.verb, 'Talk to Rowan');
  const queuedWalk = host.active()[0];
  opening.residentAction.onPress(); host.flush();
  assert.equal(host.current().props.showControl, false);
  assert.ok(host.current().props.dialogue.props.lines[0].text.includes('reeds'));
  host.fire(queuedWalk, true); host.flush();
  assert.ok(sameLaneTile(host.current().props.townResidents[0], opening.townResidents[0]));
  host.current().props.dialogue.props.onComplete(); host.flush();
  host.current().props.onMove('left'); host.flush();
  const { townResidents, player } = host.current().props;
  assert.ok(sameLaneTile(player, opening.townResidents[0]), 'Rowan leaves room for the player');
  assert.ok(besideLaneActor(townResidents[0], player));
  assert.ok(townResidents.every((actor) => !sameLaneTile(actor, player)));
  host.fire(host.active()[0]); host.flush();
  assert.ok(besideLaneActor(host.current().props.townResidents[0], player), 'Rowan waits until the tile clears');
  host.current().props.onMove('right'); host.flush();
  host.fire(host.active()[0]); host.flush();
  assert.ok(sameLaneTile(host.current().props.townResidents[0], opening.townResidents[0]));
  host.fire(host.active()[0]); host.flush();
  assert.ok(sameLaneTile(host.current().props.townResidents[0], LANE_ROUTINE[1].actors[0]));
  const lastTimer = host.active()[0];
  host.unmount();
  host.fire(lastTimer, true);
  assert.equal(host.postUnmountWrites(), 0);
  assert.deepEqual(visits, []);
  assert.deepEqual(dispatches, []);
}

{
  const tour = lane.LANE_TOUR;
  const { HUB, tileAt, isWalkable, triggerForCode } = maps;
  const ready = room('HubScreen.js', [], {}, { sparDone: true, homeTourDone: true }).host;
  assert.equal(ready.current().props.residentAction.verb, 'Join town tour');
  assert.deepEqual(ready.current().props.player, HUB.anchors.fromHouse);
  assert.equal(ready.active().length, 0, 'Rowan waits outside for the player to join');
  ready.unmount();

  const host = runtime();
  const useResidents = host.load('state/useLaneResidents.js', { '../data/laneRoutine': lane, '../data/maps': maps });
  const playerRef = { current: HUB.anchors.fromHouse };
  const renderAt = (player) => {
    playerRef.current = player;
    return host.render({ available: true, toured: false, player, playerRef });
  };
  host.mount(useResidents, { available: true, toured: false, player: playerRef.current, playerRef });
  tour.forEach((frame, index) => {
    if (index > 0 && frame.actors.length === 2) {
      assert.ok(!lane.sameLaneTile(frame.actors[0], tour[index - 1].actors[1]), 'Rowan never walks through Pebblepup');
    }
    frame.actors.forEach((actor) => {
      assert.ok(isWalkable(HUB, actor.x, actor.y));
      const door = triggerForCode(tileAt(HUB, actor.x, actor.y));
      if (door) assert.ok(frame.leaving && lane.sameLaneTile(actor, HUB.anchors.cottageDoor));
      if (index > 0) assert.ok(lane.besideLaneActor(actor, tour[index - 1].actors.find(({ id }) => id === actor.id)));
    });
    if (frame.label) {
      const [rowan, partner] = frame.actors;
      if (frame.label === 'Garden Cottage') {
        renderAt(rowan);
        assert.equal(host.current().action, null);
        assert.match(host.current().objective, /Step beside the cottage path/);
      }
      const adjacent = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x: rowan.x + x, y: rowan.y + y }))
        .find((p) => isWalkable(HUB, p.x, p.y) && !lane.sameLaneTile(p, partner) && !triggerForCode(tileAt(HUB, p.x, p.y)));
      renderAt(adjacent);
      assert.equal(host.active().length, 0, frame.label + ' requires the player to catch up and talk');
      host.current().action.onPress(); host.flush();
      assert.equal(host.current().lines[0].text, frame.text);
      if (frame.label === 'Home') assert.match(frame.text, /spar/);
      if (frame.label === 'Garden Cottage') assert.match(frame.text, /run.*north gate/i);
      host.current().finishTalk(); host.flush();
    }
    const next = tour[index + 1];
    if (!next) return;
    const [rowan] = frame.actors;
    if (!frame.leaving && !next.leaving) {
      renderAt({ x: 1, y: 1 });
      host.fire(host.active()[0]); host.flush();
      assert.ok(lane.sameLaneTile(host.current().actors[0], rowan), 'The guide never outruns the player');
      renderAt({ x: rowan.x + 2, y: rowan.y + 2 });
    }
    host.fire(host.active()[0]); host.flush();
    assert.equal(host.current().actors.map(({ id }) => id).join(','), next.actors.map(({ id }) => id).join(','), 'Actors leave through the door one at a time');
    next.actors.forEach((actor, i) => assert.ok(lane.sameLaneTile(actor, host.current().actors[i])));
  });
  assert.equal(host.current().finished, true);
  host.unmount();
}

{
  const { host, spots, visits, walk } = room('HomeRestScreen.js');
  for (let round = 0; round < 3; round += 1) {
    const downstairsMove = host.current().props.onMove;
    walk(maps.DOWNSTAIRS.anchors.stairs);
    const up = host.active()[0];
    assert.equal(up.ms, 120);
    host.fire(up); host.flush();
    assert.equal(host.current().props.map.visualId, maps.BEDROOM.visualId);
    assert.equal(host.current().props.player.x, maps.BEDROOM.spawn.x);
    assert.equal(host.current().props.player.y, maps.BEDROOM.spawn.y);
    const spot = JSON.stringify(host.current().props.player);
    downstairsMove('up'); host.fire(up, true); host.flush();
    assert.equal(JSON.stringify(host.current().props.player), spot, 'Old floor controls and timer cannot move upstairs');
    walk(maps.BEDROOM.anchors.stairs);
    host.fire(host.active()[0]); host.flush();
    assert.equal(host.current().props.map.visualId, maps.DOWNSTAIRS.visualId);
    assert.equal(JSON.stringify(host.current().props.player), JSON.stringify(maps.DOWNSTAIRS.anchors.fromStairs),
      'Descending always lands beside the visible staircase');
  }
  assert.equal(visits.length, 0, 'Using stairs never opens another screen');
  walk(maps.DOWNSTAIRS.anchors.door);
  host.fire(host.active()[0]); host.flush();
  assert.equal(visits[0].name, 'hub');
  assert.equal(JSON.stringify(spots.get('hub')), JSON.stringify(maps.HUB.anchors.fromHouse));
  host.unmount();
}

for (const [floorId, map, nextMap] of [['downstairs', maps.DOWNSTAIRS, maps.BEDROOM], ['upstairs', maps.BEDROOM, maps.DOWNSTAIRS]]) {
  const stair = map.furnishings.find((item) => item.code === 's');
  const landing = floorId === 'downstairs' ? map.anchors.fromStairs : map.spawn;
  const manual = room('HomeRestScreen.js', [['home:floor', floorId], ['home:' + floorId, landing]]);
  manual.host.current().props.onMove('right'); manual.host.flush();
  assert.equal(manual.host.current().props.player.x, map.anchors.stairs.x, 'Right from the left landing enters the flight');
  assert.equal(manual.host.current().props.player.y, map.anchors.stairs.y);
  assert.equal(manual.host.active().length, 1, 'The open left foot schedules exactly one floor change');
  manual.host.fire(manual.host.active()[0]); manual.host.flush();
  assert.equal(manual.host.current().props.map.visualId, nextMap.visualId);
  const nextLanding = nextMap === maps.BEDROOM ? nextMap.spawn : nextMap.anchors.fromStairs;
  assert.equal(JSON.stringify(manual.host.current().props.player), JSON.stringify(nextLanding),
    'Both floor changes finish on the clear left landing facing back into the room');
  manual.host.unmount();

  const beside = { x: stair.x + 1, y: stair.y + stair.height, facing: 'up' };
  const { host, walk } = room('HomeRestScreen.js', [['home:floor', floorId], ['home:' + floorId, beside]]);
  host.current().props.onMove('up'); host.flush();
  assert.equal(host.current().props.player.x, beside.x);
  assert.equal(host.current().props.player.y, beside.y, 'Manual input cannot enter through the south stair cheek');
  assert.equal(host.active().length, 0, 'Bumping a stair cheek cannot change floors');
  walk({ x: stair.x + stair.width - 1, y: stair.y + 1 });
  assert.equal(host.current().props.player.x, map.anchors.stairs.x);
  assert.equal(host.current().props.player.y, map.anchors.stairs.y, 'A shaft click reaches the foot before changing floors');
  const departure = host.active()[0];
  assert.equal(departure.ms, 120);
  host.fire(departure); host.flush();
  assert.equal(host.current().props.map.visualId, nextMap.visualId);
  host.unmount();
}

{
  const upstairs = [['home:floor', 'upstairs']];
  const { host, visits, walk } = room('HomeRestScreen.js', upstairs);
  const stair = maps.BEDROOM.furnishings.find((item) => item.code === 's');
  const beyondStairs = { x: stair.x + stair.width - 1, y: stair.y + stair.height };
  walk(beyondStairs);
  assert.equal(host.active().length, 0, 'A normal floor click goes around the stairwell instead of descending');
  assert.equal(host.current().props.player.x, beyondStairs.x);
  assert.equal(host.current().props.player.y, beyondStairs.y);
  assert.equal(host.current().props.map.visualId, maps.BEDROOM.visualId);
  const wardrobe = maps.BEDROOM.furnishings.find((item) => item.code === 'P');
  walk(wardrobe);
  const openBag = host.active()[0];
  assert.equal(openBag.ms, 140);
  host.current().props.onMove('down');
  assert.equal(host.active().length, 1);
  host.unmount();
  host.fire(openBag, true);
  assert.equal(visits.length, 0, 'A wardrobe interaction cannot reopen Backpack after leaving Home');
}

{
  const { host, spots, visits, dispatches, walk } = room('HomeRestScreen.js', [['home:floor', 'upstairs']]);
  walk(maps.BEDROOM.anchors.bed);
  host.fire(host.active()[0]); host.flush();
  assert.equal(dispatches.filter((action) => action.type === 'HEAL_FULL').length, 1);
  assert.equal(host.current().type, 'Screen');
  host.current().children[0].props.onComplete();
  assert.equal(visits[0].name, 'hub');
  assert.equal(JSON.stringify(spots.get('hub')), JSON.stringify(maps.HUB.anchors.fromHouse),
    'Waking returns to the house doorstep');
  host.unmount();
}

function checkGuidedTour({ host, state, visits, dispatches }) {
  const { HUB, isWalkable, tileAt, triggerForCode } = maps;
  const { SUNKIST_TOUR: LANE_TOUR, sameLaneTile, laneDistance } = lane;
  const stops = [], entered = [];
  const advance = () => {
    assert.equal(host.active().length, 1, 'One automatic guide cue at a time');
    const metaBefore = state.meta;
    host.fire(host.active()[0]); host.flush();
    if (state.meta !== metaBefore) host.render(); // Reflect context updates caused by layout effects.
  };
  let previous = HUB.anchors.fromHouse;
  assert.deepEqual(host.current().props.player, previous);
  for (const [i, frame] of LANE_TOUR.entries()) {
    const { player, townResidents, objective, showControl, onMove } = host.current().props;
    assert.doesNotMatch(objective, /Maple called|first session/i);
    assert.equal(townResidents?.length || 0, frame.actors.length);
    townResidents?.forEach((actor, index) => {
      assert.equal(actor.id, frame.actors[index].id);
      if (actor.id !== 'rowan') {
        assert.equal(actor.name, 'Shale');
        assert.equal(actor.spriteKey, 'cairnhound');
      }
      assert.ok(sameLaneTile(actor, frame.actors[index]), actor.id + ' follows the route at step ' + i);
      assert.ok(!sameLaneTile(player, actor), 'The player never overlaps a guide');
      if (actor.entering) {
        assert.ok(sameLaneTile(actor, HUB.anchors.cottageDoor));
        entered.push(actor.id);
      }
    });
    const following = i >= 2 && frame.actors.length && !frame.leaving;
    assert.equal(laneDistance(previous, player), following ? 1 : 0, 'One tile per step, no teleporting');
    if (following) assert.ok(sameLaneTile(player, LANE_TOUR[i - 1].actors[1]), 'Follow Shale’s footsteps');
    assert.ok(isWalkable(HUB, player.x, player.y));
    assert.ok(!triggerForCode(tileAt(HUB, player.x, player.y)), 'No accidental doorway or trail exits');
    previous = player;
    if (!frame.actors.length) break;
    assert.equal(state.meta.townTourDone, false, 'Both guides have to go inside first');
    assert.equal(showControl, false);
    assert.equal(onMove('up'), false, 'Directional input is locked while following the guides');
    if (frame.label) {
      stops.push(frame.label);
      if (i === 0) {
        assert.ok(townResidents[0].seated, 'Rowan is waiting at the house');
        advance();
        assert.ok(host.current().props.townResidents[0].guide, 'Rowan notices the player');
      }
      advance();
      const dialogue = host.current().props.dialogue.props;
      assert.equal(dialogue.lines[0].speaker, 'Rowan');
      for (const { text } of dialogue.lines) assert.doesNotMatch(text, /Pebblepup/i);
      if (frame.label === 'Garden Cottage') {
        assert.ok(dialogue.lines.at(-1).text.endsWith('Why don’t you start by exploring the trails?'));
      } else if (i > 0) assert.equal(dialogue.lines[0].text, frame.text);
      assert.equal(host.active().length, 0, 'Wait for the player to finish reading at ' + frame.label);
      dialogue.onComplete(); host.flush();
    }
    advance();
  }
  assert.deepEqual(stops, ['Home', 'Wellness Board', 'Pond Bench', 'Pond Tap', 'Stretch Green', 'Garden Fountain', 'Garden Cottage']);
  assert.deepEqual(entered, ['rowan', 'cairnhound']);
  assert.equal(dispatches.filter((action) => action.payload?.townTourDone).length, 1);
  assert.equal(state.meta.townTourDone, true);
  assert.ok(state.meta.rowanStartedAt);
  assert.equal(host.active().length, 1, 'Only the community clock remains');
  assert.ok(host.active()[0].ms > 30000, 'Rowan is home long enough for a visit');
  assert.equal(host.current().props.showControl, true);
  assert.match(host.current().props.objective, /trail/i);
  host.current().props.onMove('left'); host.flush();
  assert.equal(host.current().props.player.x, previous.x - 1, 'Walking resumes outside the cottage');
  assert.deepEqual(visits, [], 'There was no redirect to another screen');
  host.unmount();
}

// Inspect the rendered player position, furniture and words independently of
// the scripted route. A series of cards shown from bed is not a walking tour.
function checkMorningWalk({ host, visits, dispatches, state }) {
  const { BEDROOM, DOWNSTAIRS, isWalkable, tileAt } = maps;
  const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const waking = host.current().props;
  assert.equal(waking.map.visualId, BEDROOM.visualId);
  assert.equal(waking.player.inBed, true);
  assert.deepEqual([waking.player.x, waking.player.y], [BEDROOM.anchors.bed.x, BEDROOM.anchors.bed.y]);
  assert.ok(waking.dialogue, 'A conversation begins in bed without a click on furniture');
  const stops = [];
  let previous = null;
  for (let tick = 0; !host.current().props.showControl; tick++) {
    assert.ok(tick < 150, 'The walkthrough finishes at the front door');
    const { map, player, dialogue, onMove, tourTarget } = host.current().props;
    const { x, y } = player;
    assert.equal(state.meta.homeTourDone, false);
    assert.equal(onMove('up'), false, 'Movement stays locked while walking or reading');
    if (!player.inBed) assert.ok(isWalkable(map, x, y), 'Walk around the furniture');
    if (previous && !previous.player.inBed) {
      if (previous.map.visualId === map.visualId) {
        assert.ok(lane.laneDistance(previous.player, player) <= 1, 'Only one walking tile per frame');
      } else {
        assert.equal(map.visualId, DOWNSTAIRS.visualId);
        const landing = DOWNSTAIRS.anchors.fromStairs;
        assert.deepEqual([x, y], [landing.x, landing.y], 'Arrive at the foot of the stairs');
      }
    }
    previous = { map, player };
    const metaBefore = state.meta;
    if (dialogue) {
      const { lines, onComplete } = dialogue.props;
      const [dx, dy] = directions[player.facing];
      const code = player.inBed ? 'bed' : tileAt(map, x + dx, y + dy);
      if (!player.inBed) assert.deepEqual(tourTarget, { x: x + dx, y: y + dy }, 'Highlight the fixture the player faces');
      const words = lines.map((line) => line.text).join(' ');
      assert.ok(words.length > 15, 'Each stop explains an activity');
      stops.push({ code, words });
      assert.equal(host.active().length, 0, 'Dialogue waits for Continue');
      if (code === 'k' || code === 'F') {
        // Mount with only serialized story data, as on a full browser reload.
        const resumed = room('HomeRestScreen.js', [], {}, JSON.parse(JSON.stringify(state.meta)),
          { review: true, companion: state.party[0] });
        const restart = resumed.host.current().props;
        assert.equal(restart.map.visualId, map.visualId);
        assert.deepEqual(restart.player, player);
        assert.deepEqual(restart.dialogue.props.lines, lines);
        assert.equal(restart.showControl, false);
        restart.dialogue.props.onComplete(); resumed.host.flush();
        const queuedStep = resumed.host.active()[0];
        assert.ok(queuedStep, 'Continue resumes the walk from the saved stop');
        resumed.host.unmount();
        resumed.host.fire(queuedStep, true);
        assert.equal(resumed.host.postUnmountWrites(), 0);
        assert.deepEqual(resumed.dispatches, [], 'A discarded walkthrough cannot overwrite a newer save');
      }
      onComplete();
    } else {
      assert.equal(host.active().length, 1, 'One automatic step between conversations');
      host.fire(host.active()[0]);
    }
    host.flush();
    if (state.meta !== metaBefore) host.render();
  }
  const expected = [
    ['bed', /rest|resolve|sleep/i], ['P', /clothes|outfit/i], ['o', /index/i],
    ['k', /habit/i], ['v', /week/i], ['s', /downstairs|stairs/i],
    ['o', /cookbook|recipe/i], ['F', /meal/i], ['a', /meal/i],
    ['v', /week/i], ['f', /meditat|quiet/i], ['o', /cookbook|recipe/i],
    ['f', /meditat|quiet/i], ['D', /door|outside/i],
  ];
  assert.deepEqual(stops.map(({ code }) => code), expected.map(([code]) => code));
  stops.forEach(({ words }, i) => assert.match(words, expected[i][1]));
  assert.equal(/trail manual/i.test(stops[3].words), !state.meta.trailManualCollected,
    'Explain the manual only while it is available at the desk');
  const { map, player, dialogue } = host.current().props;
  assert.equal(map.visualId, DOWNSTAIRS.visualId);
  assert.deepEqual([player.x, player.y], [7, 15]);
  assert.equal(dialogue, null);
  assert.equal(host.active().length, 0);
  assert.equal(state.meta.homeTourDone, true);
  assert.equal(state.meta.townTourDone, false);
  assert.equal(state.meta.sunkistHomeStop, null);
  assert.equal(state.meta.sunkistAtDoor, true, 'Reloading must wait for the player to leave the house');
  assert.ok(dispatches.every((action) => action.type === 'MARK_META'),
    'No log, manual pickup or duplicate healing during the walkthrough');
  assert.deepEqual(visits, [], 'Leaving the house remains the player’s choice');
}

for (const trailManualCollected of [false, true]) {
  const meta = { sunkistChapter: 'gym', coachIntroDone: true, sparDone: true, homeTourDone: false, townTourDone: false, trailManualCollected };
  const companion = { creature: { name: 'Sproutle' } };
  const review = { review: true, companion };
  const home = room('HomeRestScreen.js', [], {}, meta, review);
  const { host, spots, visits, walk, state } = home;
  checkMorningWalk(home);
  assert.equal(canCollectHomeManual(state), !trailManualCollected);
  walk(maps.DOWNSTAIRS.anchors.door);
  assert.equal(host.active().length, 1);
  host.fire(host.active()[0]); host.flush();
  assert.deepEqual(visits.map(({ name }) => name), ['hub']);
  assert.equal(state.meta.sunkistAtDoor, false);
  host.unmount();

  checkGuidedTour(room('HubScreen.js', spots, {}, state.meta, review));

  const normal = room('HomeRestScreen.js', [], {}, meta, { companion }).host;
  assert.equal(normal.current().props.showControl, false);
  assert.equal(normal.current().props.dialogue.props.lines[0].speaker, 'Coach Maple', 'Regular saves retain the home lesson');
  normal.unmount();
}

{
  const { host, visits, walk } = room('HomeIntroScreen.js');
  const upstairsMove = host.current().props.onMove;
  walk(maps.BEDROOM.anchors.stairs);
  const down = host.active()[0];
  host.fire(down); host.flush();
  assert.equal(host.current().props.map.visualId, maps.DOWNSTAIRS.visualId);
  const position = JSON.stringify(host.current().props.player);
  upstairsMove('up'); host.fire(down, true); host.flush();
  assert.equal(JSON.stringify(host.current().props.player), position);
  walk(maps.DOWNSTAIRS.anchors.door);
  host.fire(host.active()[0]);
  assert.equal(visits.length, 1);
  assert.equal(visits[0].name, 'hub', 'The introductory house journey still reaches the lane');
  host.unmount();
}

console.log('PASS click-path cancellation across floor renders, replacement, disabled input and unmount');
console.log('PASS single scene-bound departures, queued timer rejection and immediate input locks');
console.log('PASS actual town/intro/home handlers: repeat stairs, correct landings, wardrobe cleanup and sleep return');
console.log('PASS review morning: in-bed wake-up, 14 stops, reloading on both floors, playable exit and Rowan tour with or without the manual');
console.log('PASS guided tour: all ' + lane.SUNKIST_TOUR.length + ' frames, seven stops, trail invitation, cottage entry order and return to free play');

{
  const meta = { sunkistChapter:'gym', sparDone:true, homeTourDone:true, townTourDone:true, rowanHome:true };
  const indoor = room('GardenCottageScreen.js', [], {}, meta, { review:true });
  const { host,walk } = indoor;
  const inside = host.current().props;
  assert.equal(inside.townResidents.length,2);
  const partner = inside.townResidents.find((actor) => actor.id === 'cairnhound');
  assert.equal(partner.name, 'Shale');
  assert.equal(partner.spriteKey, 'cairnhound');
  for (const { id } of inside.townResidents) {
    const npc = host.current().props.townResidents.find(actor => actor.id === id);
    host.current().props.onResidentApproach(npc.x, npc.y);
    walk(npc);
    assert.equal(host.current().props.dialogue.props.lines[0].speaker,npc.name);
    host.current().props.dialogue.props.onComplete();
    host.flush();
  }
  host.unmount();
  const outside = room('HubScreen.js',[],{},meta,{ review:true });
  assert.equal(outside.host.current().props.townResidents,null);
  outside.host.unmount();
  console.log('PASS cottage visit, both conversations and no duplicate residents');
}


{
  let now = 5000;
  for (const [place, map] of [['cottage', maps.GARDEN_COTTAGE], ['gym', maps.GYM], ['hub', maps.HUB]]) {
    const host = runtime({ now: () => now });
    const hook = host.load('state/useRowanRounds.js', {
      '../data/laneRoutine': lane, '../data/maps': maps, '../data/rowanRounds': roundsData, './laneReducer': laneReducer,
    });
    const meta = { sunkistChapter: 'morning', townTourDone: true, rowanStartedAt: now };
    const playerRef = { current: { x: -1, y: -1 } };
    host.mount(hook, { meta, map, place, playerRef });
    const route = roundsData.ROWAN_ROUNDS;
    for (let i = 0; i < route.length; i++) {
      const f = route[i];
      const residents = host.current();
      assert.equal(!!residents.actors, f.place === place);
      assert.equal(residents.lines, null, 'Passing conversations never seize control');
      if (f.place === place) assert.deepEqual(residents.actors.map(a => a.id), f.actors.map(a => a.id));
      if (place === 'gym' && f.place === place && f.label === 'Free Weights' && f.pause > 2000) {
        const coach = f.actors[0];
        playerRef.current = { x: coach.x + 1, y: coach.y, facing:'left' };
        host.render();
        assert.equal(host.current().action.verb, 'Talk to Rowan');
        host.current().action.onPress(); host.flush();
        assert.equal(host.current().lines[0].text, f.text);
        assert.equal(host.active().length, 0);
        now += 12000;
        host.current().finishTalk(); host.flush();
        playerRef.current = { x: -1, y: -1 };
      }
      assert.equal(host.active().length, 1);
      const t = host.active()[0];
      now += t.ms;
      host.fire(t); host.flush();
      if (f.place !== place && route[(i + 1) % route.length].place !== place) {
        assert.ok(host.current() === residents, 'Remote movement does not render the current room');
      }
    }
    const late = host.active()[0];
    host.unmount();
    host.fire(late, true);
    assert.equal(host.postUnmountWrites(), 0);
  }
  console.log('PASS one Rowan and Shale across three rooms, a complete route, optional gym conversation and timer cleanup');
}

{
  const meta = { practice: true, sunkistChapter: 'free', townTourDone: true, homeTourDone: true,
    sparDone: true, homestead: { expanded: true, guest: 'rowan', owned: ['chest'], layout: { nook: 'chest' } } };
  const { host, visits, walk } = room('HomeRestScreen.js', [], {}, meta,
    { review: true, companion: { id: 'sproutle', creature: { name: 'Sproutle' } } });
  const cross = () => {
    assert.equal(host.active().length, 1);
    host.fire(host.active()[0]);
    host.flush();
  };
  assert.ok(host.current().props.menu.some((entry) => entry.value === 'room'));
  walk({ x: 6, y: 6 });
  assert.equal(host.current().props.dialogue.props.lines[0].speaker, 'Rowan');
  host.current().props.dialogue.props.onComplete();
  host.flush();
  walk(homestead.BAY_DOOR);
  cross();
  assert.equal(host.current().props.map.visualId, 'home-sunroom');
  walk(homestead.SUNROOM.anchors.door);
  cross();
  assert.equal(host.current().props.map.visualId, 'home-downstairs');
  assert.deepEqual([host.current().props.player.x, host.current().props.player.y], [12,6]);
  walk({ x: 1, y: 9 });
  cross();
  assert.equal(visits[0].name, 'bag');
  host.unmount();
  console.log('PASS home guest conversations, garden arch, sunroom, return tile and a placed chest');
}

{
  const meta = { practice: true, sunkistChapter: 'free', townTourDone: true, homeTourDone: true,
    sparDone: true, almanac: { hour: 15 }, lane: { met: { beck: 1 } } };
  const town = room('HubScreen.js', [], {}, meta, { review: true });
  const nia = town.host.current().props.townResidents.find(a => a.id === 'nia');
  assert.ok(nia);
  town.host.current().props.onResidentApproach(nia.x, nia.y);
  town.walk(nia);
  assert.equal(town.host.current().props.dialogue.props.lines[0].speaker, 'Nia');
  assert.equal(town.dispatches.at(-1).payload.id, 'nia');
  town.host.current().props.dialogue.props.onComplete();
  town.host.flush();
  const late = town.host.active();
  town.host.unmount();
  late.forEach(t => town.host.fire(t, true));
  assert.equal(town.host.postUnmountWrites(), 0);
  const cottage = room('GardenCottageScreen.js', [], {}, meta, { review: true });
  cottage.walk({ x: 1, y: 7 });
  assert.equal(cottage.dispatches.at(-1).type, 'LANE_BOARDS');
  cottage.host.unmount();
  const mill = room('GardenCottageScreen.js', [], { params: { mill: true } },
    { ...meta, almanac: { hour: 22 }, lane: { moved: true } }, { review: true });
  assert.equal(mill.host.current().props.map.visualId, 'mill-house');
  const kit = mill.host.current().props.townResidents.find(a => a.id === 'kit');
  mill.host.current().props.onResidentApproach(kit.x, kit.y);
  mill.walk(kit);
  assert.equal(mill.host.current().props.dialogue.props.lines[0].speaker, 'Kit');
  mill.host.unmount();
  console.log('PASS garden conversation, timer cancellation, collecting bridge planks and a night visit at Mill House');
}

{
  const { LANE_MAP, SOUTH_TUNNEL } = neighbours;
  const { tunnelDoor, fromTunnel, millDoor, fromMill } = LANE_MAP.anchors;
  const meta = { practice: true, sunkistChapter: 'free', townTourDone: true, homeTourDone: true,
    sparDone: true, almanac: { hour: 0 } };
  const enter = (file, entries = [], params = {}) => room(file, entries, { params }, meta, { review: true });
  const scene = ({ host }) => host.current().props;
  const depart = ({ host, visits, walk }, target, destination) => {
    // Rowan may already have a timer. Only fire the new departure callback.
    const active = host.active();
    walk(target);
    const scheduled = host.active().filter(t => !t.interval && !active.includes(t));
    assert.equal(scheduled.length, 1, 'Exactly one departure from ' + host.current().props.map.visualId);
    host.fire(scheduled[0]);
    assert.equal(visits.length, 1);
    assert.equal(visits[0].name, destination);
    host.unmount();
    return visits[0].params;
  };
  const inspect = (place, target) => {
    place.walk(target);
    const { player, dialogue, map } = scene(place);
    const dx = player.facing === 'left' ? -1 : player.facing === 'right' ? 1 : 0;
    const dy = player.facing === 'up' ? -1 : player.facing === 'down' ? 1 : 0;
    const station = maps.interactionFrom(map, player.x + dx, player.y + dy, player);
    assert.ok(dialogue && station?.words, 'A walk ends facing an interactive post');
    assert.equal(dialogue.props.lines.map(line => line.text).join('\n'), station.words);
    assert.equal(place.visits.length, 0, 'Reading a notice or speaking to a guard never leaves the room');
    dialogue.props.onComplete();
    place.host.flush();
    assert.ok(!scene(place).dialogue);
    return station.words;
  };
  const town = enter('HubScreen.js');
  const sign = LANE_MAP.furnishings.find(f => f.name === 'signpost' && f.y > maps.HUB.anchors.cottageDoor.y);
  assert.match(inspect(town, sign), /South Tunnel/i);
  for (const post of LANE_MAP.guards) assert.equal(inspect(town, post), post.interaction.words);
  depart(town, { x: tunnelDoor.x, y: tunnelDoor.y - 2 }, 'tunnel');

  const inside = enter('SouthTunnelScreen.js');
  assert.ok(lane.sameLaneTile(scene(inside).player, SOUTH_TUNNEL.spawn));
  for (const post of SOUTH_TUNNEL.guards) assert.equal(inspect(inside, post), post.interaction.words);
  depart(inside, SOUTH_TUNNEL.anchors.cave, 'caverns');
  let mine = enter('CavernsScreen.js',inside.spots);
  function through(south=false) {
    const map=scene(mine).map;
    mine.walk(south?map.south:map.north);
    const pending=mine.host.active().filter(t=>!t.interval);
    assert.equal(pending.length,1,'The arch owns one transition in '+map.title);
    assert.equal(scene(mine).onMove('right'),false,'Lock additional movements during crossing');
    mine.host.fire(pending[0]);
    mine.host.flush();
    assert.equal(scene(mine).map.visualId,south?map.before:map.after);
    assert.ok(lane.sameLaneTile(scene(mine).player,south?scene(mine).map.fromNorth:scene(mine).map.spawn));
  }
  assert.equal(scene(mine).map.visualId,'lantern');
  for(let i=0;i<2;i++) through();
  depart(mine,scene(mine).map.north,'district');
  assert.equal(mine.dispatches.at(-2).payload.id,'cross');
  assert.equal(mine.dispatches.at(-1).payload.id,'alder');
  assert.equal(mine.spots.has('caverns'),false,'Leaving the mountain forgets the old cavern square');
  assert.ok(lane.sameLaneTile(mine.spots.get('alder'),districts.DISTRICTS.alder.spawn),
    'The north arch arrives at the waterfront causeway');
  mine=room('CavernsScreen.js',[['caverns',caverns.arrival(caverns.CAVERNS.windrise,false)]],{},
    {...meta,travel:{town:'alder',chamber:'windrise',north:false}},{review:true});
  assert.ok(lane.sameLaneTile(scene(mine).player,caverns.CAVERNS.windrise.fromNorth));
  for(let i=0;i<2;i++) through(true);
  depart(mine,scene(mine).map.south,'tunnel');
  const returned = enter('SouthTunnelScreen.js',mine.spots);
  assert.equal(scene(returned).player.y,2);
  for (const x of [4, 3, 5]) {
    const tunnel = x === 4 ? returned : enter('SouthTunnelScreen.js');
    depart(tunnel, { x, y: SOUTH_TUNNEL.anchors.return.y }, 'hub');
    assert.ok(lane.sameLaneTile(tunnel.spots.get('hub'), fromTunnel));
  }
  const verge = {area:'lantern',x:7,y:21,quiet:0,rustle:4,facing:'up'};
  const fighter=room('CavernsScreen.js',[['caverns',verge]],{},meta,{review:true,companion:{id:'sproutle'}});
  assert.equal(scene(fighter).map.furnishings.some(f=>f.name==='wild'),false);
  const encounter=depart(fighter,{x:7,y:20},'battle');
  assert.equal(encounter.from,'caverns');
  assert.ok(caverns.CAVERNS.lantern.pool.includes(encounter.creatureId));
  const resume=enter('CavernsScreen.js',fighter.spots);
  assert.ok(lane.sameLaneTile(scene(resume).player,fighter.spots.get('caverns')));
  assert.equal(scene(resume).player.quiet,10);
  resume.host.unmount();
  const back = enter('HubScreen.js', returned.spots);
  assert.ok(lane.sameLaneTile(scene(back).player, fromTunnel));
  const millParams = depart(back, millDoor, 'cottage');
  assert.ok(millParams.mill);
  const mill = enter('GardenCottageScreen.js', back.spots, millParams);
  depart(mill, scene(mill).map.anchors.door, 'hub');
  assert.ok(lane.sameLaneTile(mill.spots.get('hub'), fromMill));
  console.log('PASS South Tunnel walk, three cave rooms, direct waterfront arrival, wild encounter return, guards, return lanes and mill');
}

{
  const { host, calls, initial } = walking();
  const fireKey = (name, key, repeat = false, tagName = 'DIV') => {
    const event = { key, target: { tagName }, repeat, preventDefault() {} };
    host.listeners.get(name).forEach(fn => fn(event));
  };
  const press = (key, ...params) => fireKey('keydown', key, ...params);
  const lift = key => fireKey('keyup', key);
  press('ArrowRight');
  const old = host.active()[0];
  assert.equal(old.ms, 135);
  press('ArrowRight',true);
  host.fire(old);
  press('w');
  host.fire(old,true);
  assert.deepEqual(calls,['right','right','up'],'A quick turn is accepted even before the OS repeat delay');
  lift('w');
  host.fire(host.active()[0]);
  assert.deepEqual(calls,['right','right','up','right'],'The earlier direction remains held');
  lift('ArrowRight');
  assert.equal(host.active().length,0);
  press('a'); lift('a'); press('a'); lift('a');
  assert.deepEqual(calls.slice(4),['left','left'],'Fast individual presses survive');
  press('s',false,'INPUT');
  press('s',false,'TEXTAREA');
  assert.equal(calls.length,6);
  press('s');
  const beforeBlur = host.active()[0];
  host.listeners.get('blur').forEach(fn=>fn());
  host.fire(beforeBlur,true);
  press('s',true);
  assert.equal(host.active().length,0,'A held key cannot start walking on refocus');
  assert.equal(calls.length,7);
  press('w');
  const oldKey = host.active()[0];
  host.render({...initial,map:floorB});
  host.fire(oldKey,true);
  press('w',true);
  assert.equal(calls.length,8,'An OS repeat cannot move the player on a new floor');
  press('ArrowDown');
  const keyboard = host.active()[0];
  host.current().walkTo(4,1);
  lift('ArrowDown');
  host.fire(keyboard,true);
  assert.equal(host.active().length,1);
  assert.equal(host.active()[0].ms,175,'Tap path takes priority over a held key');
  host.unmount();
  assert.equal(host.active().length,0);
  assert.equal(host.listeners.get('keyup').size,0);

  const blocked = walking({ onMove: () => false });
  blocked.host.current().move('right',true);
  assert.equal(blocked.host.active().length,0,'A blocked step or door ends repeat');
  blocked.host.unmount();
  console.log('PASS immediate keyboard turns, controlled repeat, release, focus, path takeover and room cancellation');
}

{
  const { host, calls } = walking();
  const buttons = runtime();
  const Dpad = buttons.load('components/Dpad.js', {
    './Triangle':{ __esModule:true, default:'Triangle' }, '../theme':{ tokens:{}, palette:{} },
    '../audio':{ playSfx:()=>{} },
  });
  const dpad = Dpad({onMove:host.current().move,compact:true});
  const up = dpad.children[0];
  const key = buttons.mount(up.type,up.props).props;
  key.onPressIn();
  assert.deepEqual(calls,['up'],'Button takes a step on press, before release');
  const late = host.active()[0];
  key.onPressOut(); key.onPress();
  host.fire(late,true);
  assert.deepEqual(calls,['up'],'Tap release and stale repeat do not double-step');
  key.onPressIn();
  host.fire(host.active()[0]);
  host.fire(host.active()[0]);
  key.onPressOut(); key.onPress();
  assert.equal(calls.length,4);
  assert.equal(host.active().length,0);
  key.onPress();
  assert.equal(calls.length,5,'Assistive activation works without a pointer press');
  key.onPressIn();
  buttons.unmount();
  assert.equal(host.active().length,0,'D-pad removal cancels repeat');
  host.unmount();
  console.log('PASS D-pad press, one-step tap, hold, assistive activation, unmount');
}

{
  const meta = { practice:true, sunkistChapter:'free', townTourDone:true, almanac:{hour:0}, rowanStartedAt:1 };
  const laneAtNight = room('HubScreen.js',[],{},meta,{review:true});
  const { host } = laneAtNight;
  const first = host.current();
  const local = host.active().find(t=>t.interval);
  assert.equal(first.props.townResidents.length,1);
  assert.equal(first.props.townResidents[0].name,'Glim');
  host.fire(local);host.flush();
  assert.ok(host.current() === first,'Motionless residents keep the current screen intact');
  host.fire(local);host.flush();
  assert.ok(host.current() !== first,'Movement resumes at the next step');
  host.unmount();
  console.log('PASS motionless neighbors preserve the current room');
}
