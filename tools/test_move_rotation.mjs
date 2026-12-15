// node --import ./tools/register-esm.mjs tools/test_move_rotation.mjs
import assert from 'node:assert/strict';
import {
  HOME_TRAIL_MANUAL, decorateBattleMove, learnedMovesFor, nextBattleMoves,
} from '../src/data/battleMoves.js';
import { EXERCISES, LEARNSET } from '../src/data/exercises.js';
import { GYM_MOVES, gymMoveFor } from '../src/data/gymMoves.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { moveLearningReducer } from '../src/state/moveLearning.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { collectHomeManual, teachTrailMove } from '../src/state/trailManuals.js';

const sample = createPracticeSave(FRESH, FRESH.meta.createdAt);
const start = () => hydrateSave(episodeState(FRESH, sample, 'free'));
const reload = (state) => hydrateSave(JSON.parse(JSON.stringify(state)));
const ids = (moves) => moves.map((m) => m.id);
const hand = (state) => ids(nextBattleMoves(state.party[state.activeIndex]));
const learn = (state, gymIds) => moveLearningReducer(state, {
  type: 'LEARN_GYM_MOVES', payload: { gymIds },
});
const teach = (state, memberIndex, moveId, memberId = state.party[memberIndex].id) =>
  moveLearningReducer(state, { type: 'TEACH_GYM_MOVE', payload: { memberIndex, memberId, moveId } });
const commit = (state, offered = hand(state), memberIndex = state.activeIndex) =>
  moveLearningReducer(state, { type: 'ADVANCE_MOVE_HAND', payload: {
    memberIndex, memberId: state.party[memberIndex].id, offered,
  } });

const fresh = start();
const lead = fresh.party[0];
const rep = gymMoveFor('squat');
const timed = gymMoveFor('plank');
for (const state of [hydrateSave(sample), hydrateSave({ ...FRESH, party: sample.party })]) {
  assert.equal(learn(state, [rep.gymId]), state);
  assert.equal(teach(state, 1, rep.id), state);
  assert.equal(commit(state), state);
}
assert.equal(learn(fresh, ['unknown']), fresh);
assert.equal(teach(fresh, 1, rep.id), fresh);
const trained = learn(fresh, [rep.gymId, 'unknown', rep.gymId, timed.gymId]);
assert.deepEqual(new Set(trained.meta.gymLibrary), new Set([rep.id, timed.id]));
assert.equal(trained.meta.gymLibrary.length, 2);
assert.deepEqual(trained.party[0].gymMoves, trained.meta.gymLibrary);
assert.ok(hand(trained).includes(rep.id) && hand(trained).includes(timed.id));
assert.equal(trained.party[0].xp, lead.xp);
assert.deepEqual(trained.stats, fresh.stats);
assert.equal(learn(trained, [timed.gymId, rep.gymId]), trained);
assert.equal(teach(trained, 1, rep.id, lead.id), trained);
assert.equal(teach(trained, 0, rep.id), trained);
assert.ok(!ids(learnedMovesFor(trained.party[1])).includes(rep.id));
const taught = teach(trained, 1, rep.id);
assert.equal(teach(taught, 1, rep.id), taught);
assert.deepEqual(taught.meta.gymLibrary, trained.meta.gymLibrary);
assert.deepEqual(reload(taught).party[1].gymMoves, [rep.id]);
assert.equal(commit(taught, hand(taught).slice(1)), taught);
assert.equal(commit(taught, hand(taught), 1), taught);
const after = commit(taught);
assert.notDeepEqual(hand(after), hand(taught));
assert.equal(commit(after, hand(taught)), after);
assert.deepEqual(after.party[1], taught.party[1]);
assert.deepEqual(hand(reload(after)), hand(after));
const stale = JSON.parse(JSON.stringify(after));
stale.party[0].moveQueue.push('unknown', stale.party[0].moveQueue[0]);
stale.party[0].gymMoves.push('unknown', rep.id);
stale.meta.gymLibrary = ['unknown'];
const repaired = hydrateSave(stale);
assert.deepEqual(repaired.party[0].moveQueue, after.party[0].moveQueue);
assert.deepEqual(repaired.party[0].gymMoves, after.party[0].gymMoves);
assert.deepEqual(repaired.meta.gymLibrary, after.meta.gymLibrary);
const swapped = { ...after, activeIndex: 1 };
const returned = { ...commit(swapped), activeIndex: 0 };
assert.deepEqual(hand(returned), hand(after));
assert.notDeepEqual(hand({ ...returned, activeIndex: 1 }), hand(swapped));
console.log('ok   isolated learning, library sharing, stale turns, companion independence and save reload');

for (const move of [EXERCISES.pushups, EXERCISES.plank, rep, timed]) {
  const unit = move.kind === 'hold' ? 2 : 1;
  for (const level of [1, 2, 5, 11, 25]) {
    const decorated = decorateBattleMove(move, { ...lead, level });
    assert.equal(decorated.power, move.power + (level - 1) * 2);
    assert.equal(decorated.target, move.target + Math.min(level - 1, 10) * unit);
    const trail = decorateBattleMove(move, { ...lead, level }, { extraReps: 3 });
    assert.equal(trail.target, decorated.target + 3 * unit);
    assert.equal(trail.power, decorated.power);
  }
  const evolved = decorateBattleMove(move, { ...lead, id: 'bloomtail', level: 5 });
  assert.equal(evolved.power, move.power + 8 + 8);
  assert.equal(evolved.target, Math.round(move.target * 1.5) + 4 * unit);
}
assert.deepEqual(learnedMovesFor({ ...lead, xp: 140 }), learnedMovesFor({ ...lead, level: 3 }));
for (const { id, atLevel } of LEARNSET) {
  assert.ok(ids(learnedMovesFor({ ...lead, level: atLevel })).includes(id));
  if (atLevel > 1) assert.ok(!ids(learnedMovesFor({ ...lead, level: atLevel - 1 })).includes(id));
}
const manual = teachTrailMove(collectHomeManual(after), {
  itemId: HOME_TRAIL_MANUAL.itemId, memberIndex: 0, memberId: lead.id,
});
const sources = learnedMovesFor(reload(manual).party[0]);
assert.deepEqual(new Set(sources.map((m) => m.source)), new Set(['signature', 'gym', 'manual', 'level']));
assert.ok(ids(sources).includes(HOME_TRAIL_MANUAL.move.id));
// An existing queue must absorb level and manual unlocks, even when the
// creature has evolved between encounters and a save was reloaded.
const grown = { ...manual.party[0], xp: 360, id: 'bloomtail' };
let ongoing = reload({ ...manual, party: [grown, ...manual.party.slice(1)] });
const appearances = new Set();
for (let i = 0; i < 5; i += 1) {
  for (const id of hand(ongoing)) appearances.add(id);
  ongoing = commit(ongoing);
}
assert.deepEqual(appearances, new Set([...ids(sources), 'lunges', 'situps']));
console.log('ok   power, reps, seconds, capped level workload, stage and trail bonuses, manuals and XP unlocks');

// Four slots over N turns offer every learned move exactly four times.
// Include sizes on either side of multiples of four and the entire gym.
for (const added of [0, 1, 2, 3, 4, 5, 6, 7, 8, GYM_MOVES.length]) {
  let state = learn(start(), GYM_MOVES.slice(0, added).map((m) => m.gymId));
  const known = ids(learnedMovesFor(state.party[0]));
  assert.equal(known.length, 5 + added);
  const counts = new Map(known.map((id) => [id, 0]));
  for (let turn = 0; turn < known.length; turn += 1) {
    const offered = hand(state);
    assert.equal(offered.length, 4);
    assert.equal(new Set(offered).size, 4);
    assert.deepEqual(offered, hand(state));
    assert.deepEqual(offered, ids(nextBattleMoves(state.party[0], { extraReps: 4 })));
    for (const id of offered) counts.set(id, counts.get(id) + 1);
    const values = [...counts.values()];
    assert.ok(Math.max(...values) - Math.min(...values) <= 1, 'a move was skipped in the rotation');
    state = commit(state, offered);
    assert.equal(new Set([...offered, ...hand(state)]).size, Math.min(8, known.length));
    if (turn === Math.floor(known.length / 2)) state = reload(state);
  }
  for (const [id, count] of counts) assert.equal(count, 4, id);
}
console.log('ok   every learned move gets equal time in four unique slots across even, uneven and full pools');
