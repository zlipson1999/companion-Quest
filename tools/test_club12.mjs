import assert from 'node:assert/strict';
import { transformSync } from '@babel/core';
import * as clubLife from '../src/data/clubLife.js';
import * as clubAPI from '../src/state/clubReducer.js';
import * as weight from '../src/modules/forge/weight.js';
import { readFileSync } from 'node:fs';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { STATIONS, CLUB_TRAINERS, CLUB_ROOMS, floorMember, studioMap, GYM_GUIDE } from '../src/data/clubLife.js';
import { getMovement } from '../src/data/movements.js';
import { stationPose } from '../src/data/stationPose.js';
import { gymMoveFor } from '../src/data/gymMoves.js';
import { GYM, isWalkable, tileAt } from '../src/data/maps.js';
import { clubReducer, clubStatus, cupPattern, cupScore, DEFAULT_WEEK, weekOptions } from '../src/state/clubReducer.js';
import * as modules from '../src/modules/index.js';
import * as history from '../src/state/history.js';
import * as life from '../src/state/companionLife.js';
import * as economy from '../src/state/economy.js';
import * as evolution from '../src/state/evolution.js';
import * as leveling from '../src/state/leveling.js';
import { getCreature } from '../src/data/creatures.js';
import { addTrailReps } from '../src/data/routes.js';

// Run the actual reducer without loading the RN provider or persistence.
const source = readFileSync(new URL('../src/state/GameContext.js', import.meta.url), 'utf8');
const symbols = { ...modules, ...history, ...life, ...economy, ...evolution, ...leveling, getCreature, addTrailReps };
delete symbols.default;
const core = new Function(...Object.keys(symbols),
  source.slice(source.indexOf('const today = todayKey'), source.indexOf('const GameContext = createContext')) + '\nreturn reducer;')(...Object.values(symbols));
const run = (s, type, payload) => clubReducer(s, { type: 'CLUB_' + type, payload }, core);
const initial = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, modules.todayKey()), 'free'));
const sample = { code: 'b', movementId: 'dbcurl', memberId: initial.party[0].id, serial: 0, sets: 2, amount: 9, weight: 10 };
const begun = run(initial, 'SET', sample);
const day = clubStatus(initial).day;
assert.equal(begun.meta.club.serial, 1);
assert.equal(begun.modules.forge.records.dbcurl.amount, 9);
assert.equal(begun.meta.club.last.pr, 1);
assert.ok(begun.party[0].xp > initial.party[0].xp);
assert.equal(begun.history[day].sessions, 1);
assert.equal(begun.stats.reps, 18);
assert.equal(begun.stats.sets, 2);
assert.deepEqual(begun.modules.forge.plans, initial.modules.forge.plans);
assert.deepEqual(begun.party[0].gymMoves, ['gym-dbcurl']);
assert.equal(begun.party[1], initial.party[1]);
assert.deepEqual(begun.trails, initial.trails);
assert.equal(run(begun, 'SET', sample), begun);
for (const patch of [{ practice: false }, { sunkistChapter: undefined }, { townTourDone: false }, { sparDone: false }]) {
  const save = { ...initial, meta: { ...initial.meta, ...patch } };
  assert.equal(run(save, 'SET', sample), save);
}
for (const patch of [{ memberId: 'fake' }, { code: 'Q' }, { movementId: 'bad' }, { amount: 0 },
  { sets: 31 }, { sets: 1.2 }, { weight: NaN }, { weight: -1 }, { code: 'U', movementId: 'pullup' }]) {
  assert.equal(run(initial, 'SET', { ...sample, ...patch }), initial);
}
const repeat = run(begun, 'SET', { ...sample, serial: 1, amount: 2 });
assert.equal(repeat.modules.forge.records.dbcurl.amount, 9);
assert.equal(repeat.meta.club.last.pr, 0);
assert.equal(run(repeat, 'EQUIP', { id: 'scarf' }), repeat);
const held = run(repeat, 'SET', { ...sample, serial: 2, code: 'U', movementId: 'hang', amount: 30, weight: 0 });
assert.equal(held.stats.holdSec, 60);
assert.equal(held.stats.reps, repeat.stats.reps);
const scarf = run(held, 'EQUIP', { id: 'scarf' });
assert.equal(scarf.party[0].trainingGear, 'scarf');
const paid = run(scarf, 'SET', { ...sample, serial: 3, movementId: 'dblateral' });
assert.equal(paid.meta.club.last.bonus, true);
assert.equal(run(paid, 'SET', { ...sample, serial: 4 }).meta.club.last.bonus, false);
assert.equal(clubStatus(paid).rank, 3);
const stamped = run(paid, 'STAMP', { id: 'first' });
assert.equal(clubStatus(stamped).rank, 5);
assert.equal(run(stamped, 'STAMP', { id: 'first' }), stamped);
assert.equal(run(initial, 'STAMP', { id: 'first' }), initial);
const visor = run(stamped, 'EQUIP', { id: 'lens' });
const saved = hydrateSave(JSON.parse(JSON.stringify(visor)));
assert.equal(saved.party[0].trainingGear, 'lens');
assert.equal(saved.meta.club.serial, 4);
assert.equal(clubStatus(saved).rank, 5);
console.log('ok    Station save, replay guard, records, health totals, caps, gear, lessons and reload');

const ids = new Set();
let workouts = initial;
for (const [code, station] of Object.entries(STATIONS)) {
  for (const id of station.ids) {
    ids.add(id);
    assert.ok(getMovement(id) && gymMoveFor(id), id);
    for (let i = 0; i < 20; i++) {
      const pose = stationPose(code, id, i);
      const coords = [...pose.arms, ...pose.legs].flatMap((limb) => [limb.root, limb.joint, limb.end]);
      assert.ok([pose.head, pose.hips, pose.shoulders, ...coords].flat().every(Number.isFinite));
    }
    const count = workouts.meta.club?.serial || 0;
    const next = run(workouts, 'SET', { ...sample, code, movementId: id, weight: 0, serial: count });
    assert.equal(next.meta.club.serial, count + 1, id);
    assert.ok(next.meta.gymLibrary.includes(gymMoveFor(id).id));
    workouts = next;
  }
}
assert.equal(workouts.meta.gymLibrary.length, ids.size);
assert.equal(workouts.modules.forge.log.length, 35);
assert.equal(workouts.modules.forge.log[0].xp, 0);
assert.deepEqual(workouts.modules.forge.plans, initial.modules.forge.plans);
console.log('ok    35 exercise choices, 34 unique lessons, 700 pose frames and end-of-day XP cap');

for (const trainer of CLUB_TRAINERS) {
  let prior = null;
  assert.ok(getCreature(trainer.buddy));
  for (let t = 0; t < 300; t++) {
    const actor = floorMember(trainer, t);
    assert.ok(isWalkable(GYM, actor.x, actor.y));
    if (prior) assert.ok(Math.abs(actor.x - prior.x) + Math.abs(actor.y - prior.y) <= 1);
    prior = actor;
  }
}
const guides = GYM_GUIDE.flatMap((section) => section.stations);
for (const code of Object.keys(STATIONS)) assert.ok(guides.some(({ at, approach }) =>
  tileAt(GYM, at.x, at.y) === code && isWalkable(GYM, approach.x, approach.y)
  && Math.abs(at.x - approach.x) + Math.abs(at.y - approach.y) === 1));
for (const room of CLUB_ROOMS) {
  const map = studioMap(room);
  const open = [map.spawn], seen = new Set(), reachable = new Set();
  for (const pos of open) {
    const key = pos.x + '/' + pos.y;
    if (seen.has(key)) continue;
    seen.add(key);
    assert.ok(pos.x >= 0 && pos.x < map.cols && pos.y >= 0 && pos.y < map.rows);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = pos.x + dx, y = pos.y + dy;
      reachable.add(x + '/' + y);
      if (isWalkable(map, x, y)) open.push({ x, y });
    }
  }
  assert.ok(seen.has('5/8'));
  for (const [code, x, y] of room.layout) {
    assert.equal(tileAt(map, x, y), code);
    assert.ok(!isWalkable(map, x, y) && reachable.has(x + '/' + y));
  }
}
console.log('ok    Complete equipment guide, 900 trainer positions, both rooms, reachable equipment and exits');

const { month, week, days } = clubStatus(initial);
const rounds = [0, 1, 2].map((i) => cupPattern(month, i));
assert.equal(cupScore(month, rounds), 12);
assert.equal(cupScore(month, [[], [], []]), null);
assert.equal(cupScore(month, [[8, 0, 0], ...rounds.slice(1)]), null);
assert.equal(run(initial, 'CUP', { month: 'other', rounds }), initial);
const won = run(initial, 'CUP', { month, rounds });
assert.equal(clubStatus(won).score, 12);
assert.equal(run(won, 'CUP', { month, rounds: rounds.map((r) => r.map((v) => (v + 1) % 4)) }), won);
assert.equal(clubStatus(run(won, 'STAMP', { id: month })).rank, 2);
assert.equal(clubStatus(won, '2003-01-01').score, undefined);
const weekState = { ...initial, history: { [days[0].date]: { workouts: 1 }, [days[1].date]: { cardioSessions: 1 } } };
assert.equal(clubStatus(run(weekState, 'STAMP', { id: week })).rank, 2);
assert.equal(run(initial, 'PLAN', { day: 7, id: 'rest' }), initial);
assert.equal(run(initial, 'PLAN', { day: 0, id: 'missing' }), initial);
assert.ok(DEFAULT_WEEK.every((id) => weekOptions(initial).some((o) => o.id === id)));
for (const o of weekOptions(initial)) {
  assert.equal(run(initial, 'PLAN', { day: 2, id: o.id }).meta.club.schedule[2], o.id);
}
console.log('ok    Weekly schedule, challenge stamps, score validation, best retention and calendar rollover');

// Isolate just the screen handlers. The gym data, calculations and save path
// remain the same ones the app uses. Only rendering and navigation are faked.
let game = initial, battle, active;
function load(file) {
  let slots, cursor;
  const react = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState(value) {
      const key = cursor++;
      if (!(key in slots)) slots[key] = value;
      return [slots[key], (v) => { slots[key] = v; }];
    },
    useRef(value) { return slots[cursor++] ??= { current: value }; },
    useMemo(fn) { return fn(); },
  };
  const env = {
    react, 'react-native': { StyleSheet: { create: (s) => s } }, '../theme': { tokens: {}, space: {} },
    '../data/clubLife': clubLife, '../state/clubReducer': clubAPI, '../modules/forge/weight': weight,
    '../data/creatures': { getCreature }, '../data/movements': { getMovement }, '../data/gymMoves': { gymMoveFor },
    '../audio/livingSound': { cue() {} },
    '../state': {
      useGame: () => ({ state: game, dispatch: (action) => { game = clubReducer(game, action, core); } }),
      useCompanion: () => ({ ...game.party[0], creature: getCreature(game.party[0].id) }),
    },
    './navContext': { useNav: () => ({ toBattle: (match) => { battle = match; } }) },
  };
  env['../screens/navContext'] = env['./navContext'];
  const code = transformSync(readFileSync(new URL('../src/' + file + '.js', import.meta.url), 'utf8'), {
    babelrc: false, configFile: false,
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  }).code;
  const out = {};
  new Function('exports', 'require', code)(out, (key) => env[key] || {});
  return function mount(render = out.default, props = {}) {
    const own = [];
    const read = () => { slots = own; cursor = 0; return render(props); };
    function find(test, node = read()) {
      if (test(node)) return node;
      for (const child of node.children.flat().filter((v) => v?.children)) {
        const found = find(test, child);
        if (found) return found;
      }
      return null;
    }
    const press = (label) => {
      const button = find((el) => el.props?.label === label);
      assert.ok(button, label);
      assert.ok(!button.props.disabled, label);
      button.props.onPress();
    };
    return { press, find };
  };
}
const station = load('components/StationPanel')(undefined, { code: 'b', onActive: (v) => { active = v; } });
station.press('DB Curl');
assert.equal(active, true);
assert.equal(station.find((el) => el.props?.label === 'Log set').props.disabled, true);
station.press('+1');
station.press('Back');
assert.equal(game, initial);
station.press('DB Curl');
station.press('+1');
station.press('Log set');
assert.equal(active, false);
assert.equal(game.modules.forge.records.dbcurl.amount, 1);
assert.ok(station.find((el) => el.props?.label === 'Back to floor'));
const mount = load('screens/ClubhouseScreen');
const club = mount(undefined, { params: { tab: 'Arena' } });
const panel = club.find((item) => item.type?.name === 'Arena');
const arena = mount(panel.type, panel.props);
arena.press('Friendly battle · 44 resolve');
assert.equal(battle.from, 'gym');
assert.equal(battle.targetId, 'emberkit');
assert.equal(battle.trainerBattle, true);
assert.equal(battle.isCompanion, false);
const relay = arena.find((item) => item.type?.name === 'Cup');
const cup = mount(relay.type, relay.props);
cup.press('Start memory relay');
for (const pattern of rounds) {
  cup.press('Hide signs');
  cup.press('Leaf');
  cup.press('Undo');
  for (const v of pattern) cup.press(clubAPI.CUP_SIGNS[v]);
  cup.press('Submit');
}
assert.equal(clubStatus(game).score, 12);
console.log('ok    Station controls, preview cancellation, friendly trainer match and complete Cup handler sequence');
