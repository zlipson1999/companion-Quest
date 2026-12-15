import assert from 'node:assert/strict';
import { CARDIO_MACHINES } from '../src/data/cardioMachines.js';
import {
  GYM_MOVES, cardioGymId, gymMoveFor, mapleGymId, normalizeGymMoves, workoutGymIds,
} from '../src/data/gymMoves.js';
import { MOVEMENTS, getMovement } from '../src/data/movements.js';
import { WORKOUTS } from '../src/data/workouts.js';

assert.equal(GYM_MOVES.length, MOVEMENTS.length);
assert.equal(new Set(GYM_MOVES.map(({ name }) => name.toLowerCase())).size, MOVEMENTS.length);
for (const source of MOVEMENTS) {
  const move = gymMoveFor(source.id);
  assert.ok(move, 'Missing gym lesson for ' + source.id);
  assert.equal(move.id, 'gym-' + source.id);
  assert.equal(move.gymId, source.id);
  assert.equal(move.gymName, source.name);
  assert.ok(move.name.trim() && move.blurb.trim());
  const activity = getMovement(move.movementId);
  assert.equal(activity.equipment, 'bodyweight', move.name);
  assert.equal(move.exercise, activity.name);
  assert.equal(activity.unit, move.kind === 'reps' ? 'reps' : 'seconds');
  assert.ok(['hold', 'reps'].includes(move.kind));
  assert.ok(Number.isInteger(move.target) && move.target > 0 && move.target <= (move.kind === 'reps' ? 12 : 20));
  assert.ok(Number.isInteger(move.power) && move.power >= 16 && move.power <= 24);
  // Some entries in Forge's bodyweight category still require gear.
  assert.doesNotMatch(move.exercise, /bar |towel|loaded|hang|chair|table|suitcase|box |step-up|assisted|band |carry/i);
}

assert.equal(gymMoveFor('bbbench').movementId, 'pushup');
assert.equal(gymMoveFor('bbrdl').movementId, 'goodmorning');
assert.equal(gymMoveFor('rowerg').movementId, 'superman');
assert.equal(gymMoveFor('plank').kind, 'hold');
assert.equal(gymMoveFor('treadmillrun').kind, 'hold');
console.log('ok  ', GYM_MOVES.length, 'distinct gym lessons with equipment-free battle actions and matching log units');

const allIds = GYM_MOVES.map(({ id }) => id);
assert.deepEqual(normalizeGymMoves([...allIds, ...allIds]), allIds);
assert.deepEqual(
  normalizeGymMoves(['gym-squat', 'squat', 'gym-deleted', null, 'gym-squat', {}, 'gym-pushup', 'pushups']),
  ['gym-squat', 'gym-pushup'],
);
for (const invalid of [null, undefined, 'gym-squat', '__proto__', 'constructor', 9, -1, 1.1, {}, ['squat']]) {
  assert.deepEqual(normalizeGymMoves(invalid), []);
  assert.equal(gymMoveFor(invalid), null);
  assert.equal(mapleGymId(invalid), null);
  assert.equal(cardioGymId(invalid), null);
  assert.deepEqual(workoutGymIds(invalid), []);
}
console.log('ok   unknown, duplicate and malformed lessons cannot inflate the rotation');

const machines = { treadmill: 'treadmillrun', bike: 'bike', rower: 'rowerg', stairclimber: 'stairclimb', elliptical: 'elliptical' };
for (const machine of CARDIO_MACHINES) {
  assert.equal(cardioGymId(machine.id), machines[machine.id]);
  assert.ok(gymMoveFor(cardioGymId(machine.id)));
}

const cardioActions = CARDIO_MACHINES.map((machine) => gymMoveFor(cardioGymId(machine.id)).movementId);
assert.equal(new Set(cardioActions).size, CARDIO_MACHINES.length, 'Every cardio station teaches a different exercise');

const guided = WORKOUTS.find(({ id }) => id === 'firstsession');
assert.deepEqual(guided.steps.map((_, i) => mapleGymId(i)),
  ['marchinplace', 'squat', 'wallpushup', 'standingkneeraise', 'standingpike']);
assert.equal(mapleGymId(guided.steps.length), null);
for (const workout of WORKOUTS) {
  const ids = workoutGymIds(workout.id);
  if (workout.guided) {
    assert.deepEqual(ids, [], 'Guided workouts grant individual completed stages only');
    continue;
  }
  assert.ok(ids.length, 'No lessons for ' + workout.name);
  assert.equal(ids.length, new Set(ids).size, 'Repeated lesson in ' + workout.name);
  for (const id of ids) assert.ok(gymMoveFor(id), workout.name + ' uses unknown lesson ' + id);
}
assert.deepEqual(workoutGymIds('strength'), ['pushup', 'squat', 'lunge', 'plank']);
assert.deepEqual(workoutGymIds('fullbodydb'), ['dbgoblet', 'dbrow', 'dbshoulderpress', 'dbrdl', 'dbcurl']);
assert.deepEqual(workoutGymIds('pushupladder'), ['pushup']);
assert.deepEqual(workoutGymIds('hiit'), ['jumpingjack', 'highknees', 'burpee']);
assert.equal(workoutGymIds('strength')[1], mapleGymId(1));
assert.equal(workoutGymIds('stairsession')[0], cardioGymId('stairclimber'));
console.log('ok   routines, cardio and Maple stages share the Forge exercise IDs');
