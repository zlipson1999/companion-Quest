// Run with node --import ./tools/register-esm.mjs tools/test_rowan_spar.mjs
import assert from 'node:assert/strict';
import { CLASSIC_PARTNER, SUNKIST_PARTNER, rowanSparFor, sparDamage } from '../src/data/rowanSpar.js';
import { LANE_ROUTINE, LANE_TOUR, SUNKIST_ROUTINE, SUNKIST_TOUR } from '../src/data/laneRoutine.js';
import { WILD_COMPANIONS } from '../src/data/wild.js';
import { battleMovesFor } from '../src/data/battleMoves.js';

const previous = rowanSparFor(false);
const spar = rowanSparFor(true);
assert.equal(spar.targetId, CLASSIC_PARTNER.evolvesTo);
assert.equal(SUNKIST_PARTNER.stage, 2);
assert.equal(SUNKIST_PARTNER.name, 'Shale');
assert.equal(SUNKIST_PARTNER.id, 'cairnhound');
assert.equal(spar.level, CLASSIC_PARTNER.evolveLevel);
assert.equal(spar.catchRate, 0);
assert.equal(spar.isCompanion, false);
assert.equal(spar.trainerBattle, true);
assert.equal(spar.sparIntro, true);
assert.equal(spar.hp, 78);

const [move] = battleMovesFor({ level: 1 }, 0, spar);
let hp = spar.hp;
for (const expected of [72, 66, 60]) {
  const hit = sparDamage(move.power, hp, spar.stoneGuard);
  assert.ok(hit > 0 && hit < move.power);
  hp -= hit;
  assert.equal(hp, expected);
}
assert.ok(sparDamage(500, spar.hp, true) < spar.hp * 0.1);
assert.equal(sparDamage(500, 2, true), 1);
assert.equal(previous.targetId, 'pebblepup');
assert.equal(previous.hp, 26);
assert.equal(sparDamage(move.power, 26, previous.stoneGuard), move.power);
assert.equal(WILD_COMPANIONS.pebblepup.hp, 48);
assert.equal(WILD_COMPANIONS.cairnhound.hp, 78);

for (const [sunkist, classic] of [[SUNKIST_TOUR, LANE_TOUR], [SUNKIST_ROUTINE, LANE_ROUTINE]]) {
  assert.equal(sunkist.length, classic.length);
  sunkist.forEach(({ text, actors }, index) => {
    assert.doesNotMatch(text || '', /Pebblepup/);
    const companion = actors.find(a => a.id !== 'rowan');
    if (!companion) return;
    const old = classic[index].actors.find(a => a.id !== 'rowan');
    assert.equal(old.id, previous.targetId);
    assert.equal(companion.id, spar.targetId);
    assert.equal(companion.name, SUNKIST_PARTNER.name);
    assert.equal(companion.spriteKey, SUNKIST_PARTNER.sprite);
    assert.deepEqual([companion.x, companion.y, companion.facing], [old.x, old.y, old.facing]);
  });
}
console.log('PASS Rowan and Shale, first evolution, 78 → 72 → 66 → 60 Resolve, lane and routine, original encounters');
