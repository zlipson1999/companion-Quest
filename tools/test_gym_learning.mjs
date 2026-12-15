import * as buddy from '../src/state/buddyReducer.js';
import * as bond from '../src/data/bondArts.js';
// Run with node --import ./tools/register-esm.mjs tools/test_gym_learning.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as training from '../src/state/gymLearning.js';
import * as catalog from '../src/data/gymMoves.js';
import * as movements from '../src/data/movements.js';
import * as workouts from '../src/data/workouts.js';
import * as history from '../src/modules/forge/history.js';
import * as analysis from '../src/modules/forge/analysis.js';
import * as weight from '../src/modules/forge/weight.js';
import { finishCardioSession } from '../src/state/cardioHistory.js';
import { moveLearningReducer } from '../src/state/moveLearning.js';

const partner = { id: 'sproutle', xp: 0, level: 1, creature: { name: 'Sproutle' }, gymMoves: ['gym-squat'] };
const state = { meta: { sunkistChapter: 'free', practice: true }, activeIndex: 1, party: [{}, partner] };
const ids = ['squat', 'pushup', 'unknown', 'pushup', null];
assert.deepEqual(training.pendingGymMoves(state, ids).map((m) => m.id), ['gym-pushup']);
for (const other of [{ ...state, meta: {} }, { ...state, party: [] }]) {
  training.learnGymMoves(other, assert.fail, ids);
}
training.learnGymMoves(state, assert.fail, ['squat']);
training.learnGymMoves(state, assert.fail, []);

const session = { endedAt: '2026-01-10T10:00:00Z', station: 'rower', activeSeconds: 0 };
assert.deepEqual(training.savedCardioIds(state, finishCardioSession(session)), []);
const manual = finishCardioSession({ ...session, inactiveSeconds: 70, manual: { machineMeters: 50 } });
assert.deepEqual(training.savedCardioIds(state, manual), ['rowerg']);
assert.deepEqual(training.savedCardioIds({ ...state, cardioSessions: [manual] }, manual), []);
for (const station of ['bike', 'treadmill', 'elliptical', 'rower', 'stairclimber']) {
  const record = finishCardioSession({ ...session, station, activeSeconds: 90 });
  assert.deepEqual(training.savedCardioIds(state, record), [catalog.cardioGymId(station)]);
}

const blocks = ['squat', 'pushup', 'lunge', 'pushup'].map((movementId) => ({ movementId, amount: 5, sets: 1 }));
const plan = { id: 'plan', name: 'Gym', blocks };
assert.deepEqual(training.loggedForgeIds({ blocks: [{ ...blocks[0], sets: 0 }, { ...blocks[1], amount: 0 }] }), []);

// Run the actual screen handlers against the same catalog as the game.
// Clock ticks and screen transitions are explicit so a skip can race a rep.
function mount(name, params, save = state) {
  const slots = [], actions = [], effects = [];
  let index, timer, tick, tree;
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useRef: (initial) => (slots[index++] ??= { current: initial }),
    useMemo: (fn) => fn(),
    useEffect: (fn, deps) => {
      const key = index++;
      if (slots[key] && deps.every((value, i) => value === slots[key].deps[i])) return;
      slots[key]?.cleanup?.();
      effects.push(() => { slots[key] = { deps, cleanup: fn() }; });
    },
    useState: (initial) => {
      const i = index++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], (next) => { slots[i] = typeof next === 'function' ? next(slots[i]) : next; }];
    },
  };
  const imports = {
    '../state/buddyReducer':buddy, '../data/bondArts':bond, '../components/LivingMotion':{LifePose:'LifePose'},
    react, 'react-native': {}, '../components': {}, '../theme': { space: {}, palette: {} },
    '../state': { useGame: () => ({ state: save, dispatch: (action) => actions.push(action) }),
      useCompanion: () => save.party[save.activeIndex], useRecovery: () => ({}) },
    '../audio': { playSfx() {} }, './navContext': { useNav: () => ({ back: { label: 'Back' } }) },
    '../data/gymMoves': catalog, '../state/gymLearning': training, '../data/workouts': workouts,
    '../state/leveling': { levelFromXp: () => 1 }, '../coach': { workoutComplete: () => 'Done.' },
    '../data/route': { pacingForGoal: () => ({}) },
    '../data/movements': movements, '../modules/forge/analysis': analysis, '../modules/forge/history': history,
    '../modules/forge/weight': weight, '../state/evolution': { canEvolve: () => false, pointsFor: () => 0, xpFor: () => 0 },
    '../modules': { getModule: () => ({}), moduleStateFor: () => ({ plans: [plan] }), todayKey: () => '2026-01-10',
      logModuleAction: () => ({ reward: { xp: 0 } }) },
    '../modules/forge/suggest': { suggestPlan: () => null }, '../coach/context': { neglectedMuscles: () => [] },
    '../state/recovery': { loadOf: () => 0 }, '../data/creatures': { getCreature: () => ({}) },
  };
  const source = readFileSync(new URL('../src/screens/' + name + 'Screen.js', import.meta.url), 'utf8');
  const code = transformSync(source, { babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'] }).code;
  const exports = {};
  runInNewContext(code, {
    exports, require: (key) => imports[key] || {},
    setTimeout: (fn) => (timer = fn), clearTimeout: () => { timer = null; },
    setInterval: (fn) => (tick = fn), clearInterval: () => { tick = null; },
  });
  function render() {
    index = 0;
    tree = exports.default({ params });
    effects.splice(0).forEach((effect) => effect());
  }
  function find(match, el = tree) {
    if (match(el.props)) return el.props;
    for (const child of el.children.flat().filter((c) => c?.props)) {
      const result = find(match, child);
      if (result) return result;
    }
  }
  render();
  return {
    actions, find, render,
    press(label) { find((p) => p.label === label).onPress(); render(); },
    advance() { timer(); render(); },
    seconds(n) { for (let i = 0; i < n; i++) { tick(); render(); } },
    learned() { return actions.filter((a) => a.type === 'LEARN_GYM_MOVES').map((a) => a.payload.gymIds); },
    leave() { for (const slot of slots) slot?.cleanup?.(); assert.equal(timer, null); },
  };
}

const shelf = mount('Workout', { workoutId: 'strength' });
const steps = workouts.getWorkout('strength').steps;
shelf.press(steps[0]);
shelf.press('Log Session'); // Also guarded if the disabled button is invoked.
assert.deepEqual(shelf.actions, []);
steps.slice(1).forEach((step) => shelf.press(step));
assert.deepEqual(shelf.actions, []);
const save = shelf.find((p) => p.label === 'Log Session').onPress;
save();
save();
assert.deepEqual(shelf.learned(), [catalog.workoutGymIds('strength').filter((id) => id !== 'squat')]);
const trained = moveLearningReducer(state, shelf.actions.find((a) => a.type === 'LEARN_GYM_MOVES'));
assert.deepEqual(trained.party[1].gymMoves, ['gym-squat', 'gym-pushup', 'gym-lunge', 'gym-plank']);
assert.deepEqual(trained.party[0], {});
assert.deepEqual(training.pendingGymMoves(trained, catalog.workoutGymIds('strength')), []);
const ordinary = mount('Workout', { workoutId: 'strength' }, { ...state, meta: {} });
ordinary.press('I Did It!');
assert.deepEqual(ordinary.actions.map((a) => a.type), ['COMPLETE_WORKOUT']);

const forge = mount('Forge', { resume: { planId: plan.id } });
forge.press('Log 0/4');
assert.deepEqual(forge.actions, []);
for (const index of [0, 1, 3]) forge.find((p) => p.index === index).onToggle();
forge.render();
assert.deepEqual(forge.learned(), []);
forge.press('Log 3/4');
assert.deepEqual(forge.learned(), [['pushup']]);

const maple = mount('MapleSession', {}, { ...state, party: [{}, { ...partner, gymMoves: [] }] });
maple.find((p) => p.onComplete).onComplete();
maple.render();
maple.press('START');
maple.seconds(60);
maple.advance();
maple.press('Skip this one');
maple.advance();
for (let i = 0; i < 8; i++) maple.press('REP');
maple.press('Skip this one'); // completed stage already advancing
maple.advance();
maple.press('LEFT');
maple.press('Skip this one');
maple.advance();
assert.deepEqual(maple.learned(), []);
maple.press('Skip this one');
maple.advance();
assert.deepEqual(maple.learned(), [['marchinplace', 'wallpushup']]);

const cancelled = mount('MapleSession');
cancelled.find((p) => p.onComplete).onComplete();
cancelled.render();
for (let i = 0; i < 4; i++) {
  cancelled.press('Skip this one');
  cancelled.advance();
}
cancelled.press('START');
cancelled.seconds(60);
cancelled.leave(); // last stage complete, but session not yet committed
assert.deepEqual(cancelled.actions, []);

const skipped = mount('MapleSession');
skipped.find((p) => p.onComplete).onComplete();
skipped.render();
for (let i = 0; i < 5; i++) {
  skipped.press('Skip this one');
  skipped.advance();
}
assert.deepEqual(skipped.learned(), []);
console.log('Gym learning passed for shelf checkoffs, partial Forge logs, Maple timers, reps, skips, cancellation and saved cardio.');
