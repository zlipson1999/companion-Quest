import assert from 'node:assert/strict';
globalThis.window = {location:{search:'?sunkist=1&cave=tunnel'}};
globalThis.document = {};
const {previewScene,previewState,resumeChapter} = await import('../src/state/sunkistReview.js');
const {storageKeysFor,createPracticeSave,canSyncState} = await import('../src/state/practice.js');
const {FRESH,hydrateSave} = await import('../src/state/hydrate.js');
assert.equal(previewScene(),'tunnel');
assert.equal(storageKeysFor().save,'companionquest:cave-preview:v1');
assert.notEqual(storageKeysFor(false).save,storageKeysFor().save);
const save = hydrateSave(previewState(FRESH,createPracticeSave(FRESH,FRESH.meta.lastPlayedDate)));
assert.equal(resumeChapter(save),'tunnel');
assert.equal(canSyncState(save),false);
assert.ok(save.meta.townTourDone && save.started && save.party[0].id);
for (const [search,scene] of [['?sunkist=1&cave=1','caverns'],['?cave=1',null],['?sunkist=1',null]]) {
  window.location.search=search;
  const other = await import('../src/state/sunkistReview.js?'+search.slice(1));
  assert.equal(other.previewScene(),scene);
  assert.equal(previewScene(),'tunnel');
}
console.log('PASS isolated one-click tunnel and cave previews');
