// node --import ./tools/register-esm.mjs tools/test_rowan_rounds.mjs
import assert from 'node:assert/strict';
import { GARDEN_COTTAGE, GYM, GYM_STATIONS, HUB, TOWN_PLACES, isWalkable, tileAt, triggerForCode } from '../src/data/maps.js';
import { laneDistance, sameLaneTile } from '../src/data/laneRoutine.js';
import { SUNKIST_PARTNER as partner } from '../src/data/rowanSpar.js';
import { ROWAN_ROUNDS as loop, FREE_ROUND_INDEX, walkAroundPlayer } from '../src/data/rowanRounds.js';

import { LANE_MAP, LANE_PLACES } from '../src/data/neighbours.js';
const maps = { cottage: GARDEN_COTTAGE, hub: HUB, gym: GYM };
const expectedDoors = ['X$', 'dX', 'Xd', '$X'];
const duration = (frames) => frames.reduce((total, frame) => total + frame.pause, 0);
const gymTime = duration(loop.filter(f => f.place === 'gym'));
assert.ok(duration(loop) >= 150000 && duration(loop) <= 180000);
assert.ok(gymTime >= 40000 && gymTime <= 50000);
assert.equal(loop[0].pause, 40000);
assert.equal(loop[0].place, 'cottage');
assert.deepEqual(loop[0].actors.map(({ x, y }) => [x, y]), [[4, 5], [5, 5]]);
assert.equal(loop[FREE_ROUND_INDEX].label, 'Pond Bench');
assert.equal(loop[FREE_ROUND_INDEX].place, 'hub');
assert.ok(loop[FREE_ROUND_INDEX].pause >= 6000);
const stops = loop.filter(f => f.pause > 340);
for (const label of ['Wellness Board', 'Home', 'Trail Gate', 'Free Weights', 'Cardio Deck', 'Water Station',
  'Smoothie Bar', 'Garden Fountain', 'Garden Bench']) {
  assert.ok(stops.some(f => f.label === label), 'Missing stop at ' + label);
}

const crossings = [];
for (const [i, frame] of loop.entries()) {
  const { actors, place, label, text, pause } = frame;
  const map = maps[place];
  const next = loop[(i + 1) % loop.length];
  const where = place + ' frame ' + i;
  assert.ok(map && label && text.trim() && !text.includes('undefined'), where);
  assert.ok(Number.isInteger(pause) && (pause === 340 || (actors.length === 2 && (!i || (pause >= 6000 && pause <= 10000)))), where);
  if (actors.length === 2) {
    assert.equal(actors[0].id, 'rowan');
    assert.equal(actors[1].id, partner.id);
    assert.equal(laneDistance(...actors), 1, 'Separated or overlapping pair at ' + where);
  } else {
    assert.equal(actors.length, 1);
    assert.ok(triggerForCode(tileAt(map, actors[0].x, actors[0].y)), 'Single actor away from a door at ' + where);
  }
  for (const actor of actors) {
    const { x, y, id } = actor;
    assert.ok(isWalkable(map, x, y), where);
    if(place==='hub'){
      assert.ok(isWalkable(LANE_MAP,x,y),'Walked into furniture at '+where);
      if(pause>340)assert.ok(!LANE_PLACES.some(g=>g.stations.some(s=>sameLaneTile(s.approach,actor))),'Blocked a landing at '+where);
    }
    assert.ok(['left', 'right', 'up', 'down'].includes(actor.facing), where);
    assert.equal(actor.stepMs, 300);
    assert.equal(actor.name, id === 'rowan' ? 'Rowan' : partner.name);
    if (id === 'rowan') assert.equal(actor.kind, 'rowan');
    else assert.equal(actor.spriteKey, partner.sprite);
    if (pause > 340) {
      const groups = place === 'gym' ? GYM_STATIONS : place === 'hub' ? TOWN_PLACES : [];
      assert.ok(!groups.some(g => g.stations.some(s => sameLaneTile(s.approach, actor))), 'Blocks an interaction at ' + where);
      assert.ok(!triggerForCode(tileAt(map, x, y)), 'Blocks a door at ' + where);
    }
    if (place !== next.place) continue;
    const moved = next.actors.find(a => a.id === id);
    if (moved) assert.equal(laneDistance(actor, moved), 1, 'Skipped a step at ' + where);
    else assert.ok(triggerForCode(tileAt(map, x, y)), 'Vanished at ' + where);
    if (id === 'rowan') {
      const follower = next.actors.find(a => a.id === partner.id);
      assert.ok(follower && sameLaneTile(follower, actor), 'Companion missed a footprint at ' + where);
      if (moved && actors[1]) assert.ok(!sameLaneTile(moved, actors[1]), 'Crossed through companion at ' + where);
    }
  }
  if (place !== next.place) {
    assert.deepEqual(actors.map(a => a.id), [partner.id]);
    assert.deepEqual(next.actors.map(a => a.id), ['rowan']);
    const door = f => tileAt(maps[f.place], f.actors[0].x, f.actors[0].y);
    crossings.push(door(frame) + door(next));
    assert.equal(triggerForCode(door(frame)), next.place);
    assert.equal(triggerForCode(door(next)), frame.place);
  }
}
assert.deepEqual(crossings, expectedDoors);
console.log(`PASS Rowan and ${partner.name}: ${loop.length} consecutive frames, ${stops.length} stops, ${crossings.length} door crossings, ${duration(loop) / 1000}s round, ${gymTime / 1000}s in Quest Fitness`);

let bypasses = 0;
loop.forEach((frame, i) => {
  const map = maps[frame.place];
  const obstacle = loop[(i + 1) % loop.length].actors[0];
  const path = walkAroundPlayer(map, i, obstacle);
  if (!path.length) return;
  bypasses += 1;
  let prior = frame.actors;
  for (const { actors } of path) {
    actors.forEach((a, n) => {
      assert.equal(laneDistance(a, prior[n]), 1);
      assert.ok(!sameLaneTile(a, obstacle));
      assert.ok(isWalkable(map, a.x, a.y));
      assert.ok(!triggerForCode(tileAt(map, a.x, a.y)));
    });
    assert.equal(laneDistance(...actors), 1);
    assert.ok(!sameLaneTile(actors[0], prior[1]));
    prior = actors;
  }
  assert.ok(sameLaneTile(loop[path.at(-1).resume].actors[0], prior[0]));
});
assert.ok(bypasses > 80);
console.log('PASS Rowan and Shale can detour together around ' + bypasses + ' occupied tiles on their route');
