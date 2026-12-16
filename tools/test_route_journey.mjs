import * as towns from '../src/data/travel.js';
// Exercise the actual RouteScreen's contract with the finite world. The view
// may stop at a clearing; it must never fabricate completion or stop accepted
// real activity from reaching the existing distance/reward pipeline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as wilderness from '../src/state/wildernessReducer.js';
import * as routes from '../src/data/routes.js';
import * as pacing from '../src/data/route.js';
import * as journey from '../src/state/trailJourney.js';
import * as travel from '../src/data/trailMotion.js';
import * as sections from '../src/data/trailSections.js';
import * as wardens from '../src/data/wardens.js';
import * as creatures from '../src/data/creatures.js';

const compiled = transformSync(readFileSync(new URL('../src/screens/RouteScreen.js', import.meta.url), 'utf8'), {
  babelrc: false, configFile: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code;

function fixture({ routeId = 'maple', miles = 0.2, reps = 0, pin = false } = {}) {
  const trails = routes.emptyTrails();
  trails.activeId = routeId;
  trails.progress[routeId] = { miles, reps, pin };
  return {
    goalId: 'root', playerGender: 'man', playerOutfit: 'grove', trails,
    stats: { distanceMi: miles, totalSteps: miles * pacing.STEPS_PER_MILE, sets: 0,
      exercises: {}, reps, holdSec: 0, milestonesReached: 0 },
    settings: {}, modules: {}, history: {},
  };
}

function mount(initialState, { practice = true, hasCompanion = true } = {}) {
  let state = initialState, tree, dirty = false, cardioOptions;
  let stateIndex = 0, refIndex = 0, effectIndex = 0, pendingEffects = [];
  const states = [], refs = [], effects = [], timers = [], dispatches = [], practiceSteps = [], battles = [], navigations = [];
  const nativeListeners = new Set(), visibilityListeners = new Set(), savedSpots = new Map();
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useMemo: (compute) => compute(),
    useCallback: (callback) => callback,
    useRef: (initial) => { const index = refIndex++; return refs[index] || (refs[index] = { current: initial }); },
    useState: (initial) => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], (next) => {
        const value = typeof next === 'function' ? next(states[index]) : next;
        if (!Object.is(value, states[index])) { states[index] = value; dirty = true; }
      }];
    },
    useEffect: (effect, deps) => {
      const index = effectIndex++, previous = effects[index];
      if (!previous || !deps || deps.some((dep, slot) => !Object.is(dep, previous.deps[slot]))) {
        pendingEffects.push(() => {
          previous?.cleanup?.();
          effects[index] = { deps, cleanup: effect() };
        });
      }
    },
  };
  const dispatch = (action) => {
    dispatches.push(action);
    if (action.type === 'SET_TRAIL') {
      state = { ...state, trails: routes.setActiveTrail(state.trails, action.payload.routeId) };
      dirty = true;
    }
  };
  const dist = { source: practice ? 'practice' : 'pedometer', running: false,
    advancePractice: (steps) => practiceSteps.push(steps), showInjector: false };
  const companion = hasCompanion ? { creature: { id: 'sproutle', name: 'Sproutle' }, bond: 0 } : null;
  const components = Object.fromEntries(['Screen', 'ProgressBar', 'PixelText', 'PixelButton', 'TrailAction', 'CardioConsole', 'FieldCard', 'CompanionStatus'].map((name) => [name, name]));
  const document = { hidden: false, addEventListener: (_, listener) => visibilityListeners.add(listener),
    removeEventListener: (_, listener) => visibilityListeners.delete(listener) };
  const appState = { currentState: 'active', addEventListener: (_, listener) => { nativeListeners.add(listener); return { remove: () => nativeListeners.delete(listener) }; } };
  const dependencies = {
    react: { __esModule: true, default: React, ...React },
    'react-native': { View: 'View', ScrollView: 'ScrollView', Modal: 'Modal', Pressable: 'Pressable',
      Platform: { OS: practice ? 'web' : 'ios' }, useWindowDimensions: () => ({ width: 390, height: 780 }),
      AppState: appState },
    '../state/useSessionAwake': { useSessionAwake: () => {} },
    '../components': { ...components, TOP_INSET: 12 },
    '../components/PixelHud': { HudButton: 'HudButton', HudPanel: 'HudPanel' },
    '../components/TrailScene': { __esModule: true, default: 'TrailScene' },
    './TrailCampScreen': { __esModule: true, default: 'TrailCampScreen' },
    '../components/WildernessArt': { SkyTint: 'SkyTint' },
    '../components/LaneWeather': { WeatherFront: 'WeatherFront' },
    '../state/wildernessReducer': wilderness,
    '../audio/livingSound': { cue() {} },
    './BagScreen': { __esModule: true, default: 'BagScreen' },
    '../theme': { palette: {}, tokens: {}, space: {} },
    '../state': { useGame: () => ({ state, dispatch }), useCompanion: () => companion },
    '../state/practice': { isPracticeMode: () => practice },
    './navContext': { useNav: () => ({ navigate: (name, params) => navigations.push({ name, params }), toBattle: (battle) => battles.push(battle) }), PLACE_LABELS: { hub: 'Town' } },
    '../audio': { playSfx: () => {} },
    '../data/route': pacing,
    '../data/travel': towns,
    '../data/trailMotion': travel,
    '../data/trailSections': sections,
    '../data/routes': routes,
    '../data/wild': { isGrownForm: () => false, rollWildEncounter: () => ({ creatureId: 'spinseed', isCompanion: true }) },
    '../state/companionLife': { encounterContext: (_, extras) => extras, encounterMeterScale: () => 1 },
    '../data/personality': { encourageLine: () => '' },
    '../data/creatures': creatures,
    '../data/wardens': wardens,
    '../data/exercises': { breakdownSince: () => [], formatBreakdown: () => '' },
    '../data/workouts': { getWorkout: () => null },
    '../coach': { routeCheer: () => '', pickupLine: (name) => name },
    './useCardio': { __esModule: true, default: (options) => { cardioOptions = options; return { dist, moving: true }; } },
    './placeMemory': { recallSpot: (id, fallback) => savedSpots.get(id) || fallback,
      rememberSpot: (id, value) => savedSpots.set(id, value), forgetSpot: (id) => savedSpots.delete(id) },
    '../state/cardioMaths': { DEFAULT_BODY_WEIGHT_LB: 180, formatClock: () => '00:00' },
    '../state/storage': { saveGame: async () => true },
    '../state/trailJourney': journey,
  };
  const exports = {};
  const testMath = Object.create(Math);
  testMath.random = () => 0.5;
  runInNewContext(compiled, {
    exports, Math: testMath, document,
    setInterval: (fn, ms) => { const timer = { fn, ms, active: true }; timers.push(timer); return timer; },
    clearInterval: (timer) => { timer.active = false; },
    setTimeout: (fn, ms) => { const timer = { fn, ms, active: true, timeout: true }; timers.push(timer); return timer; },
    clearTimeout: (timer) => { timer.active = false; },
    require: (name) => { assert.ok(name in dependencies, `Unexpected RouteScreen dependency: ${name}`); return dependencies[name]; },
  });
  const render = () => {
    let renders = 0;
    do {
      dirty = false; stateIndex = 0; refIndex = 0; effectIndex = 0; pendingEffects = [];
      tree = exports.default({});
      pendingEffects.forEach((effect) => effect());
      assert.ok(++renders < 12, 'Route screen settles without a render loop');
    } while (dirty);
    return tree;
  };
  const descendants = (node) => [node, ...(node.children || []).flat(Infinity)
    .filter((child) => child && typeof child === 'object').flatMap(descendants)];
  const find = (type, label) => descendants(tree).find((node) => node.type === type && (!label || node.props.label === label));
  const findButton = (label) => find('PixelButton', label) || find('HudButton', label);
  render();
  return {
    scene: () => find('TrailScene').props,
    arrive: () => { find('TrailScene').props.onArrivalChange(true); render(); },
    travel: (miles, active = true) => { find('TrailScene').props.onTravelFrame({ routeId: state.trails.activeId, miles, active }); render(); },
    visibility: (active) => {
      document.hidden = !active; appState.currentState = active ? 'active' : 'background';
      nativeListeners.forEach((listener) => listener(appState.currentState));
      visibilityListeners.forEach((listener) => listener()); render();
    },
    viewport: () => descendants(tree).find(entry => entry.props.testID === 'trail-scene-viewport').props.ref,
    measure: (id, width, height) => {
      const node = descendants(tree).find((entry) => entry.props.testID === id);
      assert.ok(node, id + ' exists'); node.props.onLayout({ nativeEvent: { layout: { width, height } } }); render();
    },
    button: findButton,
    press: (label) => { const button = findButton(label); assert.ok(button, `Button is reachable: ${label}`); assert.ok(!button.props.disabled); const result = button.props.onPress(); render(); return result; },
    camp: () => find('TrailCampScreen')?.props,
    closeBackpack: () => { find('BagScreen').props.onClose(); render(); },
    backpackOpen: () => Boolean(find('BagScreen')),
    pressAction: (label) => { const button = find('TrailAction', label); assert.ok(button, `Action is reachable: ${label}`); const result = button.props.onPress(); render(); return result; },
    accept: (miles) => {
      state = { ...state, stats: { ...state.stats, distanceMi: state.stats.distanceMi + miles },
        trails: routes.addTrailMiles(state.trails, state.trails.activeId, miles) };
      cardioOptions.onDelta(miles);
      render();
    },
    cardio: () => cardioOptions, state: () => state, dispatches, practiceSteps, timers, battles, navigations,
    dispose: () => effects.forEach((effect) => effect.cleanup?.()),
  };
}

function assertWaitingPair(scene, routeId) {
  const battle = routes.wardenBattle(routes.getRoute(routeId));
  assert.ok(scene.keeper, `${routeId}: the route supplies its waiting Keeper before the challenge opens`);
  assert.equal(scene.keeper.name, battle.trainer, `${routeId}: the visible Keeper is the final battle trainer`);
  assert.equal(scene.keeper.kit, battle.trainerKit, `${routeId}: the visible Keeper uses the final battle's art kit`);
  assert.equal(scene.keeper.creature, creatures.getCreature(battle.creatureId),
    `${routeId}: the waiting companion is the exact final opponent from the creature catalog`);
}

for (const route of routes.ROUTES) {
  assert.equal(journey.trailEndpointState(route, { miles: route.miles - 0.001, reps: route.reps, pin: false }), 'walking');
  assert.equal(journey.trailEndpointState(route, { miles: route.miles, reps: route.reps - 1, pin: false }), 'challenge-reps');
  assert.equal(journey.trailEndpointState(route, { miles: route.miles + 10, reps: route.reps - 1, pin: false }), 'challenge-reps');
  assert.equal(journey.trailEndpointState(route, { miles: route.miles, reps: route.reps, pin: false }), 'keeper-ready');
  assert.equal(journey.trailEndpointState(route, { miles: 0, reps: 0, pin: true }), 'cleared');
  const visit = mount(fixture({ routeId: route.id, miles: 0 }));
  assertWaitingPair(visit.scene(), route.id);
  visit.dispose();
}

const walk = mount(fixture());
const habitat = walk.scene().encounterAtMiles;
assert.ok(habitat > walk.scene().progressMiles);
walk.accept(0.03); walk.accept(0.03);
assert.equal(walk.scene().progressMiles, 0.26, 'The scene receives actual accepted miles');
assert.equal(walk.scene().encounterAtMiles, habitat, 'Companion habitat remains at a world location while the player approaches');
assert.ok(Math.abs(walk.scene().encounterProgress - 0.4) < 1e-10);
assert.equal(walk.scene().endpointState, 'walking');
assertWaitingPair(walk.scene(), 'maple');
walk.dispose();

// Accepted sensor/practice batches may take several seconds to walk. The
// discovery roll still happens once at its existing threshold; a rendered
// progress event, not elapsed wall time, releases its battle handoff.
const discovery = mount(fixture());
discovery.press('Start walking');
discovery.accept(0.16);
assert.equal(discovery.dispatches.filter(({ type }) => type === 'SEE_CREATURE').length, 1);
assert.equal(discovery.scene().moving, true, 'An encounter finishes the already accepted approach at walking pace');
assert.ok(!discovery.timers.some((timer) => timer.active && timer.timeout && timer.ms === 550),
  'No encounter timer can expire before the party reaches its destination');
discovery.travel(0.28);
assert.equal(discovery.battles.length, 0);
discovery.accept(0.03);
assert.ok(Math.abs(discovery.state().trails.progress.maple.miles - 0.39) < 1e-8,
  'Real accepted distance continues to be recorded during the approach');
assert.ok(Math.abs(discovery.scene().progressMiles - 0.36) < 1e-8,
  'Additional steps do not keep moving a pending encounter farther away');
assert.equal(discovery.dispatches.filter(({ type }) => type === 'SEE_CREATURE').length, 1,
  'Waiting never rerolls or duplicates the discovery');
discovery.travel(0.3599);
assert.ok(!discovery.timers.some((timer) => timer.active && timer.timeout && timer.ms === 550));
discovery.travel(0.36);
const discoveryTimer = discovery.timers.find((timer) => timer.active && timer.timeout && timer.ms === 550);
assert.ok(discoveryTimer, 'The reading pause starts only after the pictured traversal completes');
assert.equal(discovery.scene().moving, false, 'The party waits at its actual encounter contact');
discoveryTimer.fn(); discoveryTimer.fn();
assert.equal(discovery.battles.length, 1, 'A settled discovery enters exactly one battle');
assert.equal(discovery.battles[0].creatureId, 'spinseed');
assert.equal(discovery.battles[0].routeId, 'maple');
discovery.dispose();

const pausedDiscovery = mount(fixture());
pausedDiscovery.accept(0.16); pausedDiscovery.travel(0.36);
const firstPause = pausedDiscovery.timers.find((timer) => timer.active && timer.timeout && timer.ms === 550);
pausedDiscovery.press('Journal'); pausedDiscovery.travel(0.36);
assert.equal(firstPause.active, false, 'Opening the journal cancels the pending reading timer');
firstPause.fn(); assert.equal(pausedDiscovery.battles.length, 0);
pausedDiscovery.press('Close'); pausedDiscovery.travel(0.36);
const afterJournal = pausedDiscovery.timers.filter((timer) => timer.active && timer.timeout && timer.ms === 550).at(-1);
assert.notEqual(afterJournal, firstPause);
pausedDiscovery.visibility(false); pausedDiscovery.travel(0.36, false);
assert.equal(afterJournal.active, false, 'Backgrounding cannot open a battle behind a hidden page');
pausedDiscovery.visibility(true); pausedDiscovery.travel(0.36, true);
const afterReturn = pausedDiscovery.timers.filter((timer) => timer.active && timer.timeout && timer.ms === 550).at(-1);
afterJournal.fn();
assert.equal(pausedDiscovery.battles.length, 0, 'A cancelled timer cannot fire after a newer reading pause starts');
afterReturn.fn();
assert.equal(pausedDiscovery.battles.length, 1, 'Returning resumes the same pending discovery without rerolling it');
pausedDiscovery.dispose();

const withBackpack = mount(fixture(), { practice: false });
withBackpack.press('Open backpack');
assert.ok(withBackpack.backpackOpen());
assert.equal(withBackpack.navigations.length, 0, 'The backpack opens over the live trail');
withBackpack.accept(0.16);
withBackpack.travel(0.36);
assert.ok(Math.abs(withBackpack.state().trails.progress.maple.miles - 0.36) < 1e-8,
  'Accepted activity still accrues while the backpack is open');
assert.ok(!withBackpack.timers.some((timer) => timer.active && timer.timeout && timer.ms === 550),
  'A discovery cannot start a battle over the backpack');
withBackpack.closeBackpack();
assert.ok(!withBackpack.backpackOpen());
withBackpack.travel(0.36);
const afterBackpack = withBackpack.timers.find((timer) => timer.active && timer.timeout && timer.ms === 550);
assert.ok(afterBackpack);
afterBackpack.fn();
assert.equal(withBackpack.battles.length, 1, 'The same discovery resumes after closing the backpack');
withBackpack.dispose();

for (const cancel of ['route', 'session', 'unmount']) {
  const pending = mount(fixture());
  pending.accept(0.16); pending.travel(0.36);
  const delayed = pending.timers.find((timer) => timer.active && timer.timeout && timer.ms === 550);
  if (cancel === 'route') pending.press('Maple Trail');
  if (cancel === 'session') await pending.pressAction('End Trail Session & Save');
  if (cancel === 'unmount') pending.dispose();
  delayed.fn();
  assert.equal(pending.battles.length, 0, `${cancel}: an abandoned discovery cannot navigate later`);
  assert.equal(delayed.active, false, `${cancel}: the old timer is explicitly cancelled`);
  if (cancel === 'session') assert.equal(pending.navigations.at(-1).name, 'hub');
  if (cancel !== 'unmount') pending.dispose();
}

const arrival = mount(fixture({ miles: 1.49 }));
arrival.press('Start walking');
assert.equal(arrival.scene().moving, true);
assert.ok(arrival.timers.some((timer) => timer.active && timer.ms === 500));
arrival.accept(0.02);
assert.equal(arrival.scene().endpointState, 'challenge-reps');
assertWaitingPair(arrival.scene(), 'maple');
assert.equal(arrival.scene().moving, false, 'The party stops upon reaching the finite route endpoint');
assert.equal(arrival.button('Start walking'), undefined);
assert.ok(!arrival.timers.some((timer) => timer.active && timer.ms === 500), 'Practice continuous walking stops at arrival');
assert.equal(arrival.button('Explore clearing').props.disabled, true, 'Accepted miles cannot open a clearing before the visible party arrives');
arrival.arrive();
const priorInputs = arrival.practiceSteps.length;
arrival.press('Explore clearing');
assert.equal(arrival.practiceSteps.length, priorInputs + 1);
assert.equal(arrival.practiceSteps.at(-1), 100, 'Practice exploration uses a readable short walk instead of a large teleporting batch');
assert.equal(arrival.scene().moving, false, 'Clearing activity does not extend the route');
assert.equal(arrival.scene().encounterAtMiles, 1.5, 'Habitat remains in the arrival clearing');
assert.equal(arrival.dispatches.length, 0, 'Arrival and exploration never synthesize a pin or challenge reps');
arrival.dispose();

const real = mount(fixture({ miles: 1.5 }), { practice: false });
assert.notEqual(real.cardio().active, false, 'Reaching the clearing cannot disable real distance accounting');
real.accept(0.02);
assert.equal(real.scene().progressMiles, 1.52, 'Accepted real activity still reaches the view and reward pipeline');
assert.equal(real.scene().moving, false);
assert.equal(real.scene().endpointState, 'challenge-reps', 'Distance alone never satisfies the challenge requirement');
real.dispose();

const ready = mount(fixture({ miles: 1.5, reps: 30 }));
assert.equal(ready.scene().endpointState, 'keeper-ready');
assert.ok(ready.button('Challenge the Keeper'), 'The original Keeper gate remains reachable at the physical endpoint');
assertWaitingPair(ready.scene(), 'maple');
const waitingKeeper = ready.scene().keeper;
ready.measure('trail-screen-frame', 390, 780);
ready.measure('trail-scene-header', 390, 108);
ready.measure('trail-scene-viewport', 390, 420);
ready.press('Challenge the Keeper');
const battleTimer = ready.timers.find((timer) => timer.active && timer.timeout && timer.ms === 550);
assert.ok(battleTimer, 'The existing challenge transition remains reachable');
battleTimer.fn();
assert.equal(ready.battles.length, 1);
assert.equal(ready.battles[0].trainer, waitingKeeper.name);
assert.equal(ready.battles[0].trainerKit, waitingKeeper.kit);
assert.equal(ready.battles[0].creatureId, waitingKeeper.creature.id,
  'Challenging the waiting pair opens the battle against that same visible companion');
assert.equal(ready.battles[0].trailViewport.width, 390);
assert.equal(ready.battles[0].trailViewport.height, 420);
assert.equal(ready.battles[0].trailViewport.headerHeight, 108);
assert.equal(ready.battles[0].trailViewport.frameHeight, 780);
assert.equal(ready.battles[0].trailViewport.trailMiles, 1.5);
ready.dispose();

const arrivingReady = mount(fixture({ miles: 1.49, reps: 30 }));
arrivingReady.accept(0.02);
assert.equal(arrivingReady.button('Challenge the Keeper').props.disabled, true, 'Quota credit cannot teleport the final camera to its endpoint');
arrivingReady.arrive();
assert.equal(arrivingReady.button('Challenge the Keeper').props.disabled, false, 'Challenge opens once the actual walking camera reaches the ledge');
arrivingReady.dispose();

const completed = mount(fixture({ miles: 0.12, pin: true }));
assert.equal(completed.scene().progressMiles, 0.12, 'Legacy clear bits do not rewrite saved mileage');
assert.equal(completed.scene().endpointState, 'cleared', 'Existing clears remain at the endpoint even if old mileage is below the current quota');
assert.equal(completed.scene().moving, false);
assertWaitingPair(completed.scene(), 'maple');
completed.press('Continue to Cairn Cut');
assert.equal(completed.scene().routeId, 'cairn');
assert.equal(completed.scene().progressMiles, 0);
assert.equal(completed.scene().endpointState, 'walking');
assertWaitingPair(completed.scene(), 'cairn');
assert.equal(completed.dispatches.length, 1);
assert.equal(completed.dispatches[0].type, 'SET_TRAIL', 'Continuing selects the unlocked route without fabricating any activity');
completed.dispose();

const resumed = mount(fixture({ miles: 0.64 }));
assert.equal(resumed.scene().progressMiles, 0.64, 'A battle return/remount retains route position');
assert.ok(resumed.scene().encounterAtMiles > 0.64, 'The next encounter window starts ahead of the resumed traveller');
resumed.dispose();
const alone = mount(fixture(), { hasCompanion: false });
assert.equal(alone.scene().encounterAtMiles, null, 'No encounter is promised when the existing companion prerequisite is absent');
assertWaitingPair(alone.scene(), 'maple');
alone.dispose();

console.log('ok   RouteScreen passes accepted progress and anchored companion habitat to the finite world');
console.log('ok   arrival stops continuous practice walking while preserving clearing activity, exercise gates and real distance accounting');
console.log('ok   legacy completed saves, battle returns and the next unlocked trail retain coherent positions');
console.log('ok   finale waits for visual arrival and carries the measured scenery rectangle into battle');
console.log('ok   every trail supplies its exact waiting Keeper and companion before arrival; challenging them preserves those identities');
console.log('ok   ordinary discoveries wait for rendered travel, preserve accepted miles, and cancel safely on journal/background/session/route changes');

const wildFixture = fixture({ miles: 0 });
wildFixture.meta = { practice: true, sunkistChapter: 'free' };
wildFixture.party = [{ id: 'sproutle', xp: 0, bond: 0 }];
wildFixture.activeIndex = 0;
const hike = mount(wildFixture);
assert.equal(hike.scene().renderSites, undefined, 'No map symbols on top of the trail painting');
const firstPreview='Abandoned camp, 0.05 mi ahead. View discoveries';
assert.equal(hike.scene().finishSteps,true);
hike.press(firstPreview);
assert.equal(hike.scene().finishSteps,false);
assert.equal(hike.camp().params.site,'Discoveries');
hike.camp().onClose();
// A late event from the stacked layout cannot crop the wider desktop camera.
let rect={width:1111,height:880};
hike.viewport().current={getBoundingClientRect:()=>rect};
hike.measure('trail-scene-viewport',1363,681);
assert.equal(hike.scene().width,1111);
assert.equal(hike.scene().height,880);
rect={width:390,height:485};
hike.measure('trail-scene-viewport',1111,880);
assert.equal(hike.scene().width,390);
assert.equal(hike.scene().height,485);
hike.viewport().current=null;
hike.press('Trail camp');
assert.equal(hike.camp().params.site, 'Camp');
hike.camp().onClose();
hike.travel(0);
hike.accept(0.05);
assert.ok(!hike.button('Abandoned camp'));
assert.ok(hike.button(firstPreview));
hike.travel(0.049);
assert.ok(hike.button('Abandoned camp, 0.01 mi ahead. View discoveries'));
hike.travel(0.05);
hike.press('Abandoned camp');
assert.equal(hike.camp().params.site, 'tent');
assert.equal(hike.state().trails.progress.maple.miles, 0.05);
hike.camp().onClose();
hike.accept(.01);
hike.travel(.06);
assert.ok(hike.button('Abandoned camp'), 'Camp stays open at 0.06 miles');
hike.accept(.035);
hike.travel(.095);
assert.ok(hike.button('Fishing pool, 0.01 mi ahead. View discoveries'));
hike.dispose();
console.log('ok   trail camp opens from the HUD, and the shelter appears after the walking animation reaches it');
