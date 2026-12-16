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
const {towns,localTrail}=await import('../src/data/travel.js');
const sample=createPracticeSave(FRESH,FRESH.meta.lastPlayedDate);
const original=JSON.stringify(sample);
for(const t of towns)for(const gates of [0,1]){
  window.location.search='?sunkist=1&visit='+t.id+'&gates='+gates;
  const preview=await import('../src/state/sunkistReview.js'+window.location.search);
  assert.equal(preview.previewScene(),gates?'junction':t.tier?'district':'hub');
  const state=hydrateSave(preview.previewState(FRESH,sample));
  assert.equal(canSyncState(state),false);
  assert.equal(state.trails.activeId,t.trails[0]);
  assert.deepEqual(t.trails.filter(id=>localTrail(state,id)),[t.trails[0]]);
  assert.equal(JSON.stringify(sample),original);
}
console.log('PASS isolated tunnel, cave, town and trail junction previews');
