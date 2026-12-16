import assert from 'node:assert/strict';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { combatReducer, pathOptions, rowanRematch } from '../src/state/combatReducer.js';
import { attackPlan, counterAfter, FRESH_TACTICS, mastery, PATHS, RANKS } from '../src/data/combatArts.js';
import { ROUTE_ORDER } from '../src/data/routes.js';
import { nextBattleMoves, learnedMovesFor, advanceMoveHand } from '../src/data/battleMoves.js';
import { GYM_MOVES } from '../src/data/gymMoves.js';
import { WILD_COMPANION_IDS, familyOf } from '../src/data/creatures.js';

const run = (state, type, payload = {}) => combatReducer(state, { type: 'COMBAT_' + type, payload });
const initial = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, FRESH.meta.createdAt), 'free'));
const active = initial.party[0];
const all = learnedMovesFor({ ...active, level: 11, gymMoves: GYM_MOVES.map((m) => m.id) });
const byName = name => all.find((m) => m.name === name);
assert.equal(new Set(all.map((m) => m.art)).size, 7);
for (const [name, category] of [['Boulder Break', 'Strength'], ['Oak Guard', 'Core'], ['Thunder Stride', 'Agility'],
  ['Solar Burst', 'Endurance'], ['Root Reach', 'Signature'], ['Iron Foundation', 'Core']]) {
  assert.equal(byName(name).art, category);
}
const planArt = (art, posture, roll = 1, member = active) =>
  attackPlan(all.find((m) => m.art === art), member, posture, roll);
const hit = planArt('Strength');
assert.equal(planArt('Agility', hit.next).bonus, 5);
const charge = planArt('Endurance', planArt('Endurance').next);
assert.equal(charge.next.energy, 3);
assert.equal(planArt('Strength', charge.next).bonus, 10);
assert.equal(counterAfter(planArt('Core'), 11), 4);
assert.equal(counterAfter(planArt('Strength', planArt('Core').next), 11), 7);
const focused = planArt('Signature').next;
assert.equal(counterAfter(planArt('Agility', focused), 11), 0);
assert.equal(counterAfter(planArt('Agility'), 11), 6);
assert.equal(planArt('Explosive', focused).critical, true);
assert.equal(planArt('Explosive', FRESH_TACTICS, 0.1).critical, true);
const fatigue = planArt('Explosive').next;
assert.equal(planArt('Strength', fatigue).bonus, -3);
const renew = planArt('Mobility', fatigue);
assert.equal(renew.heal, 8);
assert.equal(renew.next.fatigue, false);
assert.equal(planArt('Strength', { ...FRESH_TACTICS, turn: 2 }, 1, { growthPath: 'swift' }).dodge, true);
assert.equal(planArt('Strength', FRESH_TACTICS, 1, { growthPath: 'guard' }).block, 3);
console.log('ok   all techniques, focus, charge, burst, fatigue, healing, evasion and multi-turn guard');

for (const [i, [name, count]] of RANKS.entries()) {
  const move = { ...active, moveUses: { pushups: count } };
  const skill = mastery(move, 'pushups');
  assert.equal(skill.name, name);
  assert.equal(skill.rank, i);
  const press = learnedMovesFor(move).find((m) => m.id === 'pushups');
  assert.equal(press.power, i ? 20 : 18);
  assert.equal(attackPlan(press, move).block, i >= 2 ? 3 : 0);
}
let journey = initial;
for (let i = 0; i < 25; i++) {
  const member = journey.party[0];
  const hand = nextBattleMoves(member);
  const saved = run(journey, 'USE', { memberId: member.id, moveId: hand[0].id, turn: i });
  assert.equal(run(saved, 'USE', { memberId: member.id, moveId: hand[0].id, turn: i }), saved);
  journey = { ...saved, party: [advanceMoveHand(saved.party[0], hand.map((m) => m.id)), ...saved.party.slice(1)] };
}
assert.equal(Object.values(journey.party[0].moveUses).reduce((s, n) => s + n), 25);
assert.equal(journey.party[1], initial.party[1]);
const goal = nextBattleMoves(active).find((move) => move.kind === 'reps');
for (const pace of ['regular', 'light', 'adapt']) {
  const state = run(initial, 'PACE', { pace });
  const move = nextBattleMoves(state.party[0]).find((m) => m.id === goal.id);
  assert.equal(move.power, goal.power);
  assert.equal(move.target, pace === 'light' ? Math.ceil(goal.target / 2) : pace === 'adapt' ? Math.min(5, goal.target) : goal.target);
  const used = run(state, 'USE', { memberId: active.id, moveId: move.id, turn: 0, routeId: 'maple' });
  assert.equal(used.trails.progress.maple.reps, goal.target);
  assert.equal(hydrateSave(JSON.parse(JSON.stringify(used))).party[0].moveUses[move.id], 1);
}
assert.equal(run(FRESH, 'PACE', { pace: 'adapt' }), FRESH);
assert.equal(run(initial, 'USE', { memberId: active.id, moveId: 'fake', turn: 0 }), initial);
console.log('ok   mastery thresholds, replay protection, separate companions, equal pace credit, classic isolation');

assert.equal(rowanRematch(initial), null);
const clear = n => ({ ...initial, trails: { progress: Object.fromEntries(ROUTE_ORDER.slice(0, n).map((id) => [id, { pin: true }])) } });
assert.equal(rowanRematch(clear(1)).rowanStage, 'mid');
const mid = run(clear(1), 'ROWAN', { stage: 'mid' });
assert.equal(rowanRematch(mid), null);
const final = { ...mid, trails: clear(4).trails };
assert.deepEqual(rowanRematch(final).lineup.map((m) => m.targetId), ['skywhorl', 'groveheart', 'monolithound']);
assert.equal(rowanRematch(run(final, 'ROWAN', { stage: 'final' })), null);
for (const id of WILD_COMPANION_IDS) {
  const [, second] = familyOf(id);
  assert.equal(pathOptions({ id: second }).length, 3, id);
}
const pup = { ...active, id: 'pebblepup', baseId: 'pebblepup', xp: 3100, evo: 150 };
const old = { ...initial, party: [pup] };
const shale = run(old, 'EVOLVE', { memberId: 'pebblepup', path: 'rise' });
assert.equal(shale.party[0].id, 'cairnhound');
for (const [key, path] of Object.entries(PATHS)) {
  const state = run(shale, 'EVOLVE', { memberId: 'cairnhound', path: key });
  const member = hydrateSave(JSON.parse(JSON.stringify(state))).party[0];
  assert.equal(member.id, 'monolithound');
  assert.equal(member.pathName, path.hound);
  assert.equal(member.growthRecord.length, 2);
  assert.ok(member.memories.some((m) => m.title === 'Became ' + path.hound));
  assert.ok(learnedMovesFor(member).some((m) => m.id === 'path-' + key));
  assert.equal(run(state, 'EVOLVE', { memberId: 'cairnhound', path: key }), state);
}
console.log('ok   two rematch gates, three-part finale, 58 family paths, named alternatives and lasting memories');

import { cameraCue, growthSignature } from '../src/data/duels.js';
for (const width of [280,390,844,1280]) for (const shape of ['leaf','star','arc','fissure','spiral','wave','ring']){
  const a=cameraCue({shape},width),b=cameraCue({guard:true,shape},width,true);
  for (const shot of [a,b])assert.ok(Math.abs(shot.pan)<width*(shot.zoom-1)/2);
  assert.ok(a.pan<0&&b.pan>0&&Math.abs(b.lean)<Math.abs(a.lean));
}
const stars=['bloomtail','pyrelynx','dewbble','cairnhound'].map(id=>growthSignature({id,type:'grove'}));
assert.equal(new Set(stars.map(s=>s.shape)).size,4);
