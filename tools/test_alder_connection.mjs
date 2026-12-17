// Exercise the public travel rules and actual screen handlers. The removed
// meadow must not survive as a hidden stop, return route or saved location.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as maps from '../src/data/maps.js';
import * as caverns from '../src/data/glimmerdeep.js';
import * as districts from '../src/data/districts.js';
import * as travel from '../src/data/travel.js';
import * as neighbours from '../src/data/neighbours.js';
import * as passage from '../src/data/passage.js';
import * as villages from '../src/data/roadVillages.js';
import * as trailAccess from '../src/data/trailAccess.js';
import * as rooms from '../src/data/districtRooms.js';
import * as duels from '../src/data/duels.js';
import * as routes from '../src/data/routes.js';
import * as clock from '../src/state/livingClock.js';
import * as memory from '../src/screens/placeMemory.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState, resumeChapter } from '../src/state/sunkistReview.js';
import { livingJourney } from '../src/state/livingJourney.js';
import { pathToTile, tileForWorldPress } from '../src/state/worldNavigation.js';

const clone = value => JSON.parse(JSON.stringify(value));
const base = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, FRESH.meta.lastPlayedDate), 'free'));
const harbor = districts.DISTRICTS.alder;
const windrise = caverns.CAVERNS.windrise;
const apply = (state, action) => livingJourney(state, action, (previous,a) =>
  a.type==='SET_TRAIL'?{...previous,trails:routes.setActiveTrail(previous.trails,a.payload.routeId)}:previous);
const step = (state, id) => apply(state, { type: 'TRAVEL_STEP', payload: { id } });
const at = (trip, book = {}) => ({ ...clone(base), meta: { ...clone(base.meta),
  travel: clone(trip), lane: { ...clone(base.meta.lane || {}), passage: clone(book) } } });
const fitness = state => ({ stats: state.stats, credits: state.credits, history: state.history,
  party: state.party, progress: state.trails.progress });
const allNodes = value => !value || typeof value !== 'object' ? [] : Array.isArray(value)
  ? value.flatMap(allNodes) : [value, ...allNodes(value.children)];
const compiled = new Map();

// React elements and host timers are inert; movement, transitions, pathfinding,
// reducers and screen callbacks are the production implementations.
function mount(file, scenario, route = 'district') {
  const slots = [], timers = [], visits = [];
  let cursor = 0, dirty = false, effects = [], tree, Screen;
  const changed = (before, after) => !before || !after || after.some((dep, i) => !Object.is(dep, before[i]));
  const memoValue = (compute, deps) => {
    const i = cursor++, slot = slots[i] || (slots[i] = {});
    if (changed(slot.deps, deps)) { slot.value = compute(); slot.deps = deps; }
    return slot.value;
  };
  const useEffect = (setup, deps) => {
    const i = cursor++, slot = slots[i] || (slots[i] = {});
    if (changed(slot.deps, deps)) effects.push(() => {
      slot.cleanup?.(); slot.deps = deps; slot.cleanup = setup();
    });
  };
  const React = {
    Fragment: 'Fragment',
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: initial => {
      const i = cursor++, slot = slots[i] || (slots[i] = { value: typeof initial === 'function' ? initial() : initial });
      return [slot.value, next => { slot.value = typeof next === 'function' ? next(slot.value) : next; dirty = true; }];
    },
    useRef: initial => { const i = cursor++; return slots[i] || (slots[i] = { current: initial }); },
    useMemo: memoValue, useCallback: (fn, deps) => memoValue(() => fn, deps), useEffect, useLayoutEffect: useEffect,
  };
  const dispatch = action => {
    scenario.actions.push(clone(action));
    scenario.state = apply(scenario.state, action);
    dirty = true;
  };
  const dependencies = {
    react: { __esModule: true, default: React, ...React },
    'react-native': { View: 'View', Modal: 'Modal', ScrollView: 'ScrollView', Image: 'Image',
      Pressable: 'Pressable', useWindowDimensions: () => ({ width: 1000, height: 800 }) },
    '../components': Object.fromEntries(['WorldScreen', 'Screen', 'FieldCard', 'TrailAction',
      'PixelText', 'PixelButton', 'CompanionStatus', 'DialogueBox'].map(name => [name, name])),
    '../components/Errand': { __esModule: true, default: 'Errand' },
    '../components/LocalTrails': { __esModule: true, default: 'LocalTrails' },
    '../components/VenueFeature': { __esModule: true, default: 'VenueFeature' },
    '../theme': { tokens: {} }, '../audio': { playSfx() {} },
    '../state': { useGame: () => ({ state: scenario.state, dispatch }), useCompanion: () => null },
    '../state/livingClock': clock,
    '../state/practice': {isPracticeMode:()=>true},
    '../state/useRowanRounds': {__esModule:true,default:()=>null},
    '../state/useLaneResidents': {__esModule:true,default:()=>({actors:[],makeRoom:()=>true,finished:false})},
    '../state/useNeighbours': {__esModule:true,default:()=>({actors:[],makeRoom:()=>true,passLamp(){},approach(){}})},
    '../state/useStreetLife': { __esModule: true, default: () => ({ actors: [], pass: () => true }) },
    './navContext': { useNav: () => ({ route: { name: route }, navigate: (name, params) => visits.push({ name, params }),
      toBattle: params => visits.push({ name: 'battle', params }), goBack() {} }) },
    './placeMemory': memory,
    '../data/maps': maps, '../data/glimmerdeep': caverns, '../data/districts': districts,
    '../data/travel': travel, '../data/neighbours': neighbours, '../data/passage': passage,
    '../data/roadVillages': villages, '../data/trailAccess': trailAccess, '../data/districtRooms': rooms,
    '../data/duels': duels, '../data/routes': routes,
    '../data/trailMaps': { trailMapArtFor: () => ({ source: 'trail.png' }) },
    '../data/trailMapGeometry': { TRAIL_MAP_GROUPS: {} },
  };
  const load = path => {
    if (!compiled.has(path)) compiled.set(path, transformSync(readFileSync(new URL('../src/' + path, import.meta.url), 'utf8'), {
      babelrc: false, configFile: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code);
    const exports = {};
    runInNewContext(compiled.get(path), { exports, Date,
      require: name => {
        if (name.endsWith('.png')) return name;
        assert.ok(name in dependencies, path + ': unexpected dependency ' + name);
        return dependencies[name];
      },
      setTimeout: (fn, ms) => { const id = timers.length; timers.push({ fn, ms, active: true }); return id; },
      clearTimeout: id => { if (timers[id]) timers[id].active = false; },
    });
    return exports.default;
  };
  dependencies['../state/useWorldTransition'] = { __esModule: true, default: load('state/useWorldTransition.js') };
  Screen = load('screens/' + file);
  const render = () => {
    let passes = 0;
    do {
      assert.ok(++passes < 20, file + ': hook tree settles');
      cursor = 0; dirty = false; effects = []; tree = Screen({});
      effects.forEach(effect => effect());
    } while (dirty);
  };
  const world = () => allNodes(tree).find(node => node.type === 'WorldScreen')?.props;
  const press = label => {
    const control = allNodes(tree).find(node => node.props.label === label && node.props.onPress);
    assert.ok(control, file + ': visible control ' + label);
    assert.ok(!control.props.disabled, label + ' is enabled');
    control.props.onPress(); render();
  };
  const walk = target => {
    const path = pathToTile(world().map, world().player, target);
    assert.ok(path.length, file + ': reachable destination ' + target.x + ',' + target.y);
    for (const direction of path) {
      const keepWalking = world().onMove(direction); render();
      if (keepWalking === false) break;
    }
  };
  render();
  return { visits, timers, render, world, press, walk, nodes: () => allNodes(tree),
    fire: timer => { timer.active = false; timer.fn(); render(); },
    dispose: () => slots.forEach(slot => slot.cleanup?.()) };
}

let passed = 0;
function check(name, run) {
  memory.forgetAll();
  run(); passed += 1;
  console.log('ok   ' + name);
}

check('three cave rooms connect to reachable harbor services and the return causeway', () => {
  assert.deepEqual(Object.keys(caverns.CAVERNS), ['lantern', 'mirror', 'windrise']);
  assert.equal(windrise.after, 'alder');
  assert.equal(maps.tileAt(windrise, windrise.north.x, windrise.north.y), 'X');
  const exit = harbor.furnishings.find(thing => thing.interaction.kind === 'exit');
  const postbox = harbor.furnishings.find(thing => thing.interaction.kind === 'postbox');
  assert.ok(postbox && exit);
  assert.deepEqual({ x: postbox.x, y: postbox.y }, { x: 13, y: 10 });
  assert.deepEqual(postbox.approach, { x: 13, y: 11 });
  assert.deepEqual(exit.approach, { x: 17, y: 33 });
  assert.deepEqual(harbor.anchors.caveEntrance, { ...exit.approach, facing: 'down' });
  for (const from of [harbor.spawn, harbor.anchors.caveEntrance]) {
    assert.ok(maps.isWalkable(harbor, from.x, from.y));
    for (const station of harbor.stations[0].stations) {
      assert.ok(pathToTile(harbor, from, station.at).length, station.label + ' from the cave entrance');
    }
  }
  assert.equal(maps.interactionFrom(harbor, postbox.x, postbox.y, postbox.approach).kind, 'postbox');
});

check('walking the mountain and reloading arrives directly in town without changing fitness progress', () => {
  let state = at({ town: 'sunkist' });
  const before = clone(fitness(state));
  assert.equal(step(state, 'alder'), state, 'A new journey cannot jump across the mountain');
  for (const id of travel.crossing.slice(1)) {
    const previous = state;
    state = hydrateSave(clone(step(state, id)));
    assert.notDeepEqual(state.meta.travel, previous.meta.travel);
    const screen = id === 'alder' ? 'district' : id === 'tunnel' ? 'tunnel' : 'caverns';
    assert.equal(travel.homeScreen(state), screen);
    assert.equal(resumeChapter(state), screen);
  }
  assert.equal(travel.whereabouts(state).town.id, 'alder');
  assert.equal(travel.whereabouts(state).chamber, null);
  for (const stale of ['caverns', 'tunnel', 'hub', 'gym']) assert.equal(travel.reachableScreen(state, stale), 'district');
  assert.equal(step(state, 'mirror'), state, 'The harbor return cannot skip Windrise');
  for (const id of travel.crossing.slice(0, -1).reverse()) {
    const next = step(state, id);
    assert.notEqual(next, state, 'Return path enters ' + id);
    state = next;
  }
  assert.equal(travel.homeScreen(state), 'hub');
  assert.deepEqual(fitness(state), before);
});

check('legacy Alder town and meadow saves resume on the waterfront with progress intact', () => {
  for (const old of [{ town: 'alder' }, { town: 'alder', chamber: 'alder' },
    { town: 'sunkist', chamber: 'alder' }, { chamber: 'alder' }]) {
    const trip = { ...old, visited: { coppervale: true }, saved: { town: 'coppervale', trail: 'copper' },
      selected: { alder: 'saltglass', coppervale: 'copper' } };
    const state = hydrateSave(at(trip, { crossed: true, letter: true, stones: { mirror: true } }));
    const before = clone(state);
    const where = travel.whereabouts(state);
    assert.equal(where.town.id, 'alder');
    assert.equal(where.chamber, null);
    assert.ok(where.visited.alder && where.visited.coppervale);
    assert.deepEqual(where.saved, trip.saved);
    assert.equal(travel.homeScreen(state), 'district');
    assert.equal(resumeChapter(state), 'district');
    assert.equal(travel.reachableScreen(state, 'caverns'), 'district');
    assert.deepEqual(state, before, 'Resolving an old location does not rewrite earned progress');
    const returned = step(state, 'windrise');
    assert.equal(returned.meta.travel.chamber, 'windrise');
    assert.equal(returned.meta.travel.north, false);
    assert.deepEqual(returned.meta.lane.passage, before.meta.lane.passage);
    assert.deepEqual(fitness(returned), fitness(before));
  }
  const scenario = { state: at({ town: 'alder', chamber: 'windrise', north: false }), actions: [] };
  memory.rememberSpot('caverns', { area: 'alder', x: 12, y: 13, facing: 'up' });
  const cave = mount('CavernsScreen.js', scenario);
  assert.deepEqual(clone(cave.world().player), caverns.arrival(windrise, false), 'A stale meadow square cannot be reused inside a cavern');
  cave.dispose();
});

check('real cave and harbor handlers cross directly in both directions and lock duplicate departures', () => {
  const scenario = { state: at({ town: 'sunkist', chamber: 'windrise', north: true }), actions: [] };
  const before = clone(fitness(scenario.state));
  memory.rememberSpot('alder', { x: 3, y: 11, facing: 'left' });
  const cave = mount('CavernsScreen.js', scenario);
  cave.walk(windrise.north);
  const pending = cave.timers.filter(timer => timer.active);
  assert.equal(pending.length, 1);
  assert.equal(cave.visits.length, 0);
  assert.equal(cave.world().onMove('up'), false);
  cave.fire(pending[0]); cave.fire(pending[0]);
  assert.deepEqual(cave.visits.map(visit => visit.name), ['district']);
  assert.deepEqual(scenario.actions.map(action => [action.type, action.payload.id]),
    [['LANE_PASSAGE', 'cross'], ['TRAVEL_STEP', 'alder']]);
  assert.equal(travel.whereabouts(scenario.state).chamber, null);
  assert.ok(scenario.state.meta.lane.passage.crossed);
  assert.equal(memory.recallSpot('caverns', null), null);
  assert.deepEqual(memory.recallSpot('alder', null), harbor.spawn);
  cave.dispose();
  const town = mount('DistrictScreen.js', scenario);
  assert.deepEqual(clone(town.world().player), harbor.spawn);
  town.walk(harbor.furnishings.find(thing => thing.interaction.kind === 'exit'));
  assert.deepEqual(town.visits.map(visit => visit.name), ['caverns']);
  assert.equal(scenario.state.meta.travel.chamber, 'windrise');
  assert.equal(scenario.state.meta.travel.north, false);
  assert.equal(town.world().onMove('down'), false, 'The outgoing harbor handler cannot enter twice');
  assert.equal(scenario.actions.filter(action => action.type === 'TRAVEL_STEP' && action.payload.id === 'windrise').length, 1);
  assert.deepEqual(memory.recallSpot('caverns', null), caverns.arrival(windrise, false));
  town.dispose();
  const returned = mount('CavernsScreen.js', scenario);
  assert.deepEqual(clone(returned.world().player), caverns.arrival(windrise, false));
  assert.equal(returned.world().map, windrise);
  returned.walk(windrise.north);
  returned.fire(returned.timers.find(timer => timer.active));
  assert.equal(returned.visits[0].name, 'district');
  assert.equal(resumeChapter(hydrateSave(clone(scenario.state))), 'district');
  assert.deepEqual(fitness(scenario.state), before);
  returned.dispose();
});

check('the waterfront postbox pays the carried letter once, survives reload and permits another day', () => {
  const scenario = { state: at({ town: 'alder' }), actions: [] };
  const before = clone(fitness(scenario.state)), knots = scenario.state.bag.knot || 0;
  const postbox = harbor.furnishings.find(thing => thing.interaction.kind === 'postbox');
  let town = mount('DistrictScreen.js', scenario);
  town.walk(postbox);
  assert.equal(scenario.actions.length, 0, 'Inspecting an empty postbox does not issue a reward');
  assert.ok(town.nodes().some(node => node.props.caption?.includes('Finch has letters')));
  town.press('Keep walking');
  scenario.state = apply(scenario.state, { type: 'LANE_PASSAGE', payload: { id: 'caravan' } });
  town.render(); town.walk(postbox);
  assert.equal(scenario.state.bag.knot, knots + 1);
  assert.equal(scenario.state.meta.lane.passage.letter, false);
  assert.equal(scenario.state.meta.lane.passage.delivered, clock.worldClock(scenario.state).dayKey);
  assert.ok(town.nodes().some(node => node.props.caption?.includes('one Kinship Knot')));
  town.dispose();
  scenario.state = hydrateSave(clone(scenario.state));
  town = mount('DistrictScreen.js', scenario);
  town.walk(postbox);
  assert.equal(scenario.state.bag.knot, knots + 1);
  assert.equal(scenario.actions.filter(action => action.payload?.id === 'postbox').length, 1);
  assert.ok(town.nodes().some(node => node.props.caption?.includes('Today’s letter is safe')));
  town.press('Keep walking');
  scenario.state = { ...scenario.state, meta: { ...scenario.state.meta, lane: { ...scenario.state.meta.lane,
    passage: { ...scenario.state.meta.lane.passage, delivered: '2000-01-01' } } } };
  scenario.state = apply(scenario.state, { type: 'LANE_PASSAGE', payload: { id: 'caravan' } });
  town.render(); town.walk(postbox);
  assert.equal(scenario.state.bag.knot, knots + 2);
  assert.deepEqual(fitness(scenario.state), before);
  town.dispose();
});

check('visible postbox taps reach the mailbox instead of the inn at three map scales', () => {
  // Include the flag-up sprite's wider right edge after a delivery.
  const pixels = [[483.7, 348.4], [498.3, 351.2], [483, 390], [502.03, 345.13]];
  for (const tileSize of [12, 32, 48]) {
    memory.forgetAll();
    const scenario = { state: at({ town: 'alder' }, { letter: true }), actions: [] };
    const knots = scenario.state.bag.knot || 0;
    const town = mount('DistrictScreen.js', scenario);
    for (const [x, y] of pixels) {
      // The wider town preserves the original 35-cell painting at (0, 0).
      const scale = harbor.panorama.cols * tileSize / 1254;
      const target = tileForWorldPress({ nativeEvent: { locationX: x * scale, locationY: y * scale } },
        { ...harbor, tileSize });
      assert.deepEqual(target, { x: 13, y: 10 }, 'Postbox pixel ' + x + ',' + y + ' at tile size ' + tileSize);
      town.walk(target);
      assert.equal(town.world().map, harbor, 'The foreground postbox cannot open the inn behind it');
      assert.ok(town.nodes().some(node => node.type === 'FieldCard' && node.props.title === 'Alder Reach postbox'));
      assert.equal(town.visits.length, 0);
      town.press('Keep walking');
    }
    assert.equal(scenario.state.bag.knot, knots + 1);
    assert.equal(scenario.actions.filter(action => action.payload?.id === 'postbox').length, 1);
    town.dispose();
  }
});

check('taxi transfers stop outside the cave and direct rides arrive on the waterfront', () => {
  const scenario = { state: at({ town: 'ringhaven', visited: { ringhaven: true, alder: true, sunkist: true } }), actions: [] };
  memory.rememberSpot('caverns', { area: 'alder', x: 12, y: 13 });
  memory.rememberSpot('route:session', { obsolete: true });
  const taxi = mount('TravelScreen.js', scenario, 'taxi');
  taxi.press('Go home · Sunkist Lane'); taxi.press('Ride to Alder Reach');
  assert.deepEqual(taxi.visits.map(visit => visit.name), ['district']);
  assert.equal(travel.whereabouts(scenario.state).town.id, 'alder');
  assert.equal(travel.whereabouts(scenario.state).chamber, null, 'Taxi transfer does not enter the mountain');
  assert.deepEqual(memory.recallSpot('alder', null), harbor.anchors.caveEntrance);
  assert.equal(memory.recallSpot('caverns', null), null);
  assert.equal(memory.recallSpot('route:session', null), null);
  taxi.dispose();
  const stops = mount('TravelScreen.js', scenario, 'station');
  const state = scenario.state;
  stops.press('Glimmerdeep → Sunkist Lane');
  assert.equal(scenario.state, state, 'The entrance shortcut only walks to the causeway');
  assert.equal(stops.visits[0].name, 'district');
  assert.deepEqual(memory.recallSpot('alder', null), harbor.anchors.caveEntrance);
  stops.dispose();
  const town = mount('DistrictScreen.js', scenario);
  assert.equal(town.world().onMove('down'), false);
  town.render();
  assert.equal(town.visits[0].name, 'caverns');
  assert.equal(travel.whereabouts(scenario.state).chamber, 'windrise');
  assert.equal(travel.taxiPlan(scenario.state, 'sunkist'), null);
  town.dispose();
  scenario.state = at({ town: 'fenlight', visited: { fenlight: true, alder: true } });
  const direct = mount('TravelScreen.js', scenario, 'taxi');
  direct.press('Alder Reach'); direct.press('Ride to Alder Reach');
  assert.equal(direct.visits[0].name, 'district');
  assert.deepEqual(memory.recallSpot('alder', null), harbor.spawn);
  assert.equal(travel.whereabouts(scenario.state).chamber, null);
  direct.dispose();
});

check('legacy junction links resume the actual harbor without a detour or cave shortcut', () => {
  const state=at({town:'alder',visited:{sunkist:true,alder:true}});
  assert.equal(travel.reachableScreen(state,'junction'),'district');
  assert.equal(resumeChapter(state),'district');
  assert.equal(travel.whereabouts(state).chamber,null);
});

check('the optional trail guide accepts one departure and ignores callbacks after unmount', () => {
  let state=at({town:'alder',visited:{alder:true}});
  for(const id of routes.ROUTE_ORDER)state={...state,trails:routes.awardPin(state.trails,id).trails};
  const scenario={state,actions:[]};
  const screen=mount('DistrictScreen.js',scenario);
  screen.world().onSelect(screen.world().menu.find(item=>item.value==='trails'));
  screen.render();
  const enter=screen.nodes().find(node=>node.type==='LocalTrails').props.onEnter;
  const before=clone(fitness(scenario.state));
  enter('saltglass');
  enter('tideglass');
  screen.render();
  assert.equal(scenario.state.trails.activeId,'saltglass');
  assert.equal(scenario.actions.filter(action=>action.type==='SET_TRAIL').length,1);
  assert.deepEqual(clone(screen.visits),[{name:'route',params:{from:'town'}}]);
  assert.deepEqual(fitness(scenario.state),before);
  screen.dispose();
  enter('tideglass');
  assert.equal(screen.visits.length,1);
  assert.equal(scenario.actions.length,1);

  // A guide can also disappear without having started a trail at all.
  // Its old callback must not revive a departed town or change the route.
  const abandoned={state:clone(state),actions:[]};
  const old=mount('DistrictScreen.js',abandoned);
  old.world().onSelect(old.world().menu.find(item=>item.value==='trails'));
  old.render();
  const stale=old.nodes().find(node=>node.type==='LocalTrails').props.onEnter;
  old.dispose();
  stale('saltglass');
  assert.equal(old.visits.length,0);
  assert.equal(abandoned.actions.length,0);
});

check('all 26 open trailheads enter directly from their own town and return to the same approach', () => {
  let gates=0;
  for(const town of travel.towns){
    const map=town.id==='sunkist'?neighbours.LANE_MAP:districts.DISTRICTS[town.id]||villages.villages[town.id];
    assert.deepEqual(new Set(map.gates.map(g=>g.id)),new Set(town.trails));
    assert.ok(!map.furnishings.some(f=>f.interaction?.kind==='junction'));
    for(const id of town.trails){
      memory.forgetAll();
      let state=at({town:town.id,visited:{[town.id]:true}});
      for(const previous of routes.ROUTE_ORDER.slice(0,routes.ROUTE_ORDER.indexOf(id)))
        state={...state,trails:routes.awardPin(state.trails,previous).trails};
      const before=clone(fitness(state));
      const scenario={state,actions:[]},file=town.id==='sunkist'?'HubScreen.js':'DistrictScreen.js';
      const screen=mount(file,scenario,town.id==='sunkist'?'hub':'district');
      const gate=map.furnishings.find(f=>f.interaction?.kind==='trail'&&f.interaction.id===id);
      assert.ok(gate,id+' has a physical entrance');
      const target={x:Math.max(gate.x,Math.min(gate.x+gate.width-1,gate.approach.x)),y:gate.y};
      screen.walk(target);
      for(const timer of screen.timers.filter(t=>t.active))screen.fire(timer);
      assert.deepEqual(clone(screen.visits),[{name:'route',params:{from:'town'}}],id+' enters without a selection map');
      assert.equal(scenario.state.trails.activeId,id);
      assert.equal(scenario.actions.filter(a=>a.type==='SET_TRAIL').length,1);
      assert.deepEqual(fitness(scenario.state),before,id+' town walking adds no fitness rewards');
      const remembered={x:screen.world().player.x,y:screen.world().player.y};
      assert.deepEqual(remembered,{x:gate.approach.x,y:gate.approach.y});
      screen.dispose();
      const back=mount(file,scenario,town.id==='sunkist'?'hub':'district');
      assert.deepEqual({x:back.world().player.x,y:back.world().player.y},remembered,id+' return landing');
      back.dispose();gates++;
    }
  }
  assert.equal(gates,26);
});

check('locked physical trailheads stay in town and explain the real predecessor', () => {
  for(const town of travel.towns){
    memory.forgetAll();
    const scenario={state:at({town:town.id}),actions:[]};
    const screen=mount(town.id==='sunkist'?'HubScreen.js':'DistrictScreen.js',scenario);
    const map=screen.world().map;
    const id=town.trails.at(-1),gate=map.furnishings.find(f=>f.interaction?.kind==='trail'&&f.interaction.id===id);
    screen.walk({x:gate.approach.x,y:gate.y});
    assert.equal(screen.visits.length,0,id+' cannot bypass a gate');
    assert.equal(scenario.actions.length,0,id+' cannot select a locked route');
    const panel=screen.nodes().find(n=>n.type==='LocalTrails');
    assert.equal(panel?.props.selected,id);
    assert.ok(trailAccess.gateDetails(scenario.state,id).locked.includes(routes.trailGateRoute(id).name));
    screen.dispose();
  }
});

console.log('PASS '+passed+' world connection regressions: caves, mail, saves, taxi, 26 direct trailheads and locked entrances');
