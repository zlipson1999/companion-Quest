import assert from 'node:assert/strict';
import { battleMovesFor, HOME_TRAIL_MANUAL, trailBattleDifficulty, TRAIL_MANUALS } from '../src/data/battleMoves.js';
import { STARTER_IDS, WILD_COMPANION_IDS, familyChain, getCreature } from '../src/data/creatures.js';
import { ROUTES } from '../src/data/routes.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { collectHomeManual, grantKeeperManuals, teachTrailMove } from '../src/state/trailManuals.js';

const member = (id, level = 1, taughtMoves = []) => ({ id, creature: getCreature(id), level, taughtMoves });

const signatureIds = WILD_COMPANION_IDS.map((id) => battleMovesFor(member(id), 0)[0].id);
assert.equal(new Set(signatureIds).size, WILD_COMPANION_IDS.length);
const starters = STARTER_IDS.map((id) => member(id));
assert.deepEqual(starters.map((m) => battleMovesFor(m, 0)[0].movementId), ['birddog', 'wallpushup', 'standingkneeraise']);
for (const starter of starters) {
  const first = battleMovesFor(starter, 0);
  const next = battleMovesFor(starter, 1);
  assert.equal(first.length, 4);
  assert.equal(first[0].id, next[0].id);
  assert.equal(first[2].kind, 'hold');
  assert.notDeepEqual(first, next);
  assert.deepEqual(first, battleMovesFor(starter, 0));
  const evolved = battleMovesFor(member(familyChain(starter.id)[1], 5), 0);
  assert.equal(evolved[0].id, first[0].id);
  assert.equal(evolved[0].target, Math.round(first[0].target * 1.5));
  assert.deepEqual(battleMovesFor(starter, 5, { sparIntro: true }).map((m) => m.id), ['pushups']);
}
console.log('ok   unique family signatures, three starter movements, stable turns, rotating battles and evolution continuity');

let previous = trailBattleDifficulty();
for (const route of ROUTES) {
  for (const miles of [0, route.miles / 2, route.miles]) {
    const current = trailBattleDifficulty(route.id, miles);
    assert.ok(current.extraReps >= previous.extraReps);
    assert.ok(current.resolveMult >= previous.resolveMult);
    assert.ok(current.counterBonus >= previous.counterBonus);
    previous = current;
  }
}
assert.deepEqual(previous, { extraReps: 4, resolveMult: 1.4, counterBonus: 3 });
assert.equal(battleMovesFor(starters[0], 0, previous)[2].target, 28);
console.log('ok   cadence of exercise, Resolve and counter difficulty across all trails');

let state = hydrateSave({ ...FRESH, party: STARTER_IDS.map((id) => ({ id, xp: 0 })) });
assert.equal(collectHomeManual(state), state);
state = collectHomeManual({ ...state, meta: { ...state.meta, sparDone: true, homeTourDone: true } });
const itemId = HOME_TRAIL_MANUAL.itemId;
assert.equal(state.bag[itemId], 1);
assert.equal(collectHomeManual(state), state);
const action = { itemId, memberIndex: 1, memberId: 'emberkit' };
assert.equal(teachTrailMove(state, { ...action, memberIndex: 0 }), state);
state = teachTrailMove(state, action);
assert.equal(state.bag[itemId], 0);
assert.equal(teachTrailMove(state, action), state);
state = hydrateSave(JSON.parse(JSON.stringify(state)));
assert.deepEqual(state.party.map((m) => m.taughtMoves), [[], ['switchback'], []]);
assert.ok(battleMovesFor(member('emberkit', 1, state.party[1].taughtMoves), 2).some((m) => m.id === 'switchback'));
for (const { itemId: id, keeperTrail } of TRAIL_MANUALS.filter((manual) => manual.keeperTrail)) {
  state.trails.progress[keeperTrail].pin = true;
  state = grantKeeperManuals(state);
  assert.equal(state.bag[id], 1);
  assert.equal(grantKeeperManuals(state), state);
  assert.equal(hydrateSave(state).bag[id], 1);
}
console.log('ok   desk and first-clear manuals, one-time claims, per-companion teaching and save reload');
