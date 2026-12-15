// Run with node --import ./tools/register-esm.mjs tools/test_sunkist_review.mjs
import assert from 'node:assert/strict';

globalThis.window = { location: { search: '?sunkist=1' } };
globalThis.document = {};
const { isSunkistReview, episodeState, resumeChapter } = await import('../src/state/sunkistReview.js');
const { isPracticeMode, createPracticeSave, storageKeysFor, canSaveState, canSyncState } = await import('../src/state/practice.js');
const { FRESH, hydrateSave } = await import('../src/state/hydrate.js');
assert.ok(isSunkistReview() && isPracticeMode());
assert.equal(storageKeysFor().save, 'companionquest:sunkist:save:v1');
assert.equal(storageKeysFor().cardio, 'companionquest:sunkist:cardio-draft:v1');
assert.notEqual(storageKeysFor(false).save, storageKeysFor().save);
const seed = createPracticeSave(FRESH, FRESH.meta.lastPlayedDate);
const original = JSON.stringify(FRESH);
assert.equal(resumeChapter(seed), null);
for (const [chapter,screen,won,toured] of [['start','intro',false,false],['gym','gym',false,false],['morning','rest',true,false],['free','hub',true,true]]) {
  const next = hydrateSave(episodeState(FRESH, seed, chapter));
  assert.equal(next.meta.sparDone, won);
  assert.equal(next.meta.townTourDone, toured);
  assert.equal(next.meta.homeTourDone, toured);
  assert.equal(next.party.length, chapter === 'start' ? 0 : 3);
  assert.equal(resumeChapter(next), screen);
  assert.equal(canSaveState(next), true);
  assert.equal(canSyncState(next), false);
  assert.equal(canSaveState(next, false), false);
  if (chapter === 'gym') {
    next.meta.sparDone = true;
    assert.equal(resumeChapter(next), 'rest');
    next.meta.homeTourDone = true;
    next.meta.sunkistAtDoor = true;
    assert.equal(resumeChapter(next), 'rest');
    next.meta.sunkistAtDoor = false;
    assert.equal(resumeChapter(next), 'hub');
  }
}
assert.equal(JSON.stringify(FRESH), original);
console.log('PASS Sunkist Lane chapters, recovery, save separation and cloud isolation');
