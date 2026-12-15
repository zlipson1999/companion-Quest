import assert from 'node:assert/strict';
import { BAYS, BUILD_PRICE, CROPS, FURNITURE, GUESTS, HABITATS, ROOMS, BACK_FROM_SUN,
  furnishHome, homeOf, plotState, printsOf, trophyList } from '../src/data/homestead.js';
import { isWalkable, interactionAt } from '../src/data/maps.js';
import { homeReducer } from '../src/state/homeReducer.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { pathToTile } from '../src/state/worldNavigation.js';

const start = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, FRESH.meta.createdAt), 'free'));
const at = Date.parse('2026-12-15T15:00:00Z');
function apply(state, name, payload, ms = 0) {
  return homeReducer(state, { type: 'HOME_LIFE_' + name, payload }, at + ms);
}
assert.strictEqual(apply(FRESH, 'BUILD'), FRESH);
const chapter = { ...start, meta: { ...start.meta, townTourDone: false } };
assert.strictEqual(apply(chapter, 'BUILD'), chapter);
const broke = { ...start, credits: 0 };
assert.strictEqual(apply(broke, 'PLACE', { id: 'hearth', bay: 'nook' }), broke);
assert.strictEqual(apply(broke, 'BUILD'), broke);
assert.strictEqual(apply(start, 'PLACE', { id: 'chest', bay: 'west' }), start);
let state = apply(start, 'PLACE', { id: 'chest', bay: 'nook' });
state = apply(state, 'PLACE', { id: 'fern', bay: 'window' });
const paid = state.credits;
state = apply(state, 'PLACE', { id: 'chest', bay: 'window' });
assert.deepEqual(homeOf(state).layout, { nook: 'fern', window: 'chest' });
state = apply(state, 'PLACE', { id: null, bay: 'window' });
assert.deepEqual(homeOf(state).layout, { nook: 'fern' });
assert.equal(state.credits, paid);
state = apply(state, 'BUILD');
assert.strictEqual(apply(state, 'BUILD'), state);
assert.equal(state.credits, paid - BUILD_PRICE);
state = apply(state, 'BED', { id: 'brook', index: 1 });
assert.equal(paid - BUILD_PRICE - HABITATS.find((b) => b.id === 'brook').price, state.credits);
assert.equal(apply(state, 'BED', { id: 'brook', index: 0 }).credits, state.credits);
assert.strictEqual(apply(state, 'BED', { id: 'brook', index: 7 }), state);
assert.strictEqual(apply(state, 'INVITE', { id: 'nia' }), state);
assert.strictEqual(apply(state, 'INVITE', { id: 'someone' }), state);
state = apply(state, 'INVITE', { id: 'rowan' });
assert.equal(homeOf(state).guest, 'rowan');
for (const [index, crop] of CROPS.entries()) {
  const payload = { index, id: crop.id };
  assert.strictEqual(apply(state, 'COOK', payload), state);
  state = apply(state, 'PLANT', payload);
  assert.ok(plotState(homeOf(state).plots[index], at).dry);
  state = apply(state, 'WATER', payload);
  assert.strictEqual(apply(state, 'WATER', payload), state);
  assert.strictEqual(apply(state, 'PICK', payload, crop.seconds * 1000 - 1), state);
  state = apply(state, 'PICK', payload, crop.seconds * 1000);
  assert.strictEqual(apply(state, 'PICK', payload, crop.seconds * 1000), state);
  assert.equal(homeOf(state).pantry[crop.id], 1);
  state = apply(state, 'COOK', payload);
  assert.equal(homeOf(state).pantry[crop.id], 0);
  state = apply(state, 'SHARE', payload);
  assert.equal(homeOf(state).dishes[crop.id], 0);
  assert.strictEqual(apply(state, 'SHARE', payload), state);
}
state = hydrateSave(JSON.parse(JSON.stringify(state)));
assert.equal(homeOf(state).meals, 3);
assert.equal(printsOf(state)[0].id, 'table-rowan');
assert.equal(trophyList(state).length, 3);
assert.equal(apply(state, 'TROPHY', { id: 'harvest' }).meta.homestead.trophy, 'harvest');
assert.strictEqual(apply(state, 'TROPHY', { id: 'pin' }), state);
assert.deepEqual(state.stats, start.stats);
assert.deepEqual(state.history, start.history);
assert.deepEqual(state.party, start.party);
console.log('ok   home economy, unlocked visits, garden timers, one-time consumption, photo, trophy and independent reload');

const full = { ...state, party: [...state.party, ...state.party],
  credits: 200, meta: { ...state.meta, lane: { met: Object.fromEntries(GUESTS.map((g) => [g.id, true])) } } };
for (const guest of GUESTS) {
  assert.equal(homeOf(apply(full, 'INVITE', { id: guest.id })).guest, guest.id);
}
const before = JSON.stringify(ROOMS);
let paths = 0;
for (const expanded of [false, true]) {
  for (let offset = 0; offset < FURNITURE.length; offset++) {
    let save = { ...full, meta: { ...full.meta, homestead: { ...homeOf(full), expanded, layout: {} } } };
    for (const [n, slot] of BAYS.entries()) {
      save = apply(save, 'PLACE', { bay: slot.id, id: FURNITURE[(offset + n) % FURNITURE.length].id });
    }
    let companions = 0;
    for (const [key, base] of Object.entries(ROOMS)) {
      if (key === 'sunroom' && !expanded) continue;
      const room = furnishHome(base, key, save, true);
      companions += room.housemates.filter((p) => p.habitat).length;
      const seen = new Set();
      assert.ok(isWalkable(room, room.spawn.x, room.spawn.y));
      if (key === 'downstairs') assert.ok(isWalkable(room, BACK_FROM_SUN.x, BACK_FROM_SUN.y));
      for (const fixture of room.furnishings) {
        for (let y = fixture.y; y < fixture.y + fixture.height; ++y) {
          for (let x = fixture.x; x < fixture.x + fixture.width; ++x) {
            assert.ok(!seen.has(x + ',' + y), 'occupied twice in ' + key + ' at ' + x + ',' + y);
            seen.add(x + ',' + y);
          }
        }
        if (!interactionAt(room, fixture.x, fixture.y)) continue;
        assert.ok(pathToTile(room, room.spawn, fixture).length, 'walk to ' + (fixture.name || fixture.interaction.label));
        paths++;
      }
      for (const anchor of [room.anchors.stairs, room.anchors.door].filter(Boolean)) {
        assert.ok(pathToTile(room, room.spawn, anchor).length, 'reachable stairs and exits');
      }
    }
    assert.equal(companions, 5);
  }
}
assert.equal(JSON.stringify(ROOMS), before);
console.log('ok  ', paths, 'interactive destinations across three rooms, full party and rotating sets of furniture');
