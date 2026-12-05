// Exercise the real hooks and room handlers with deliberately late callbacks.
// Clearing a host timer cannot retract work that was already queued.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as navigation from '../src/state/worldNavigation.js';
import * as maps from '../src/data/maps.js';
import { HOME_TRAIL_MANUAL } from '../src/data/battleMoves.js';
import { canCollectHomeManual } from '../src/state/trailManuals.js';
import * as lane from '../src/data/laneRoutine.js';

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
function runtime() {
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
        exports,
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

function room(file, entries = [], props = {}, meta = {}) {
  const host = runtime(), spots = new Map(entries), visits = [], dispatches = [];
  const useTransition = host.load('state/useWorldTransition.js');
  const useResidents = host.load('state/useLaneResidents.js', { '../data/laneRoutine': lane, '../data/maps': maps });
  const Screen = host.load('screens/' + file, {
    '../components': Object.fromEntries(['Screen', 'WorldScreen', 'DialogueBox', 'CompanionStatus'].map((name) => [name, name])),
    '../theme': { palette: {}, screen: {}, space: { md: 12 }, tokens: {} },
    '../state': { useGame: () => ({ state: { meta, stats: { distanceMi: 0 } }, dispatch: (action) => dispatches.push(action) }), useCompanion: () => null },
    '../state/practice': { isPracticeMode: () => false },
    '../state/useWorldTransition': { __esModule: true, default: useTransition },
    '../state/useLaneResidents': { __esModule: true, default: useResidents },
    './navContext': { useNav: () => ({ navigate: (name, params) => visits.push({ name, params }) }) },
    '../audio': { playSfx() {} },
    '../data/maps': maps,
    '../data/battleMoves': { HOME_TRAIL_MANUAL },
    '../state/trailManuals': { canCollectHomeManual },
    './placeMemory': {
      recallSpot: (key, fallback, valid) => spots.has(key) && (!valid || valid(spots.get(key))) ? spots.get(key) : fallback,
      rememberSpot: (key, value) => spots.set(key, value),
      forgetSpot: (key) => spots.delete(key),
    },
  });
  host.mount(Screen, props);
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
  return { host, spots, visits, dispatches, walk };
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
