// Regression: a sample adventure must never write, reset, upload or restore
// the real fitness journey. Exercise the storage boundary with an in-memory
// AsyncStorage adapter; the production module is otherwise unchanged.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const { practiceRequested, storageKeysFor, createPracticeSave, practiceStepCount, practiceUrl, canSyncState } = await import('../src/state/practice.js');

assert.equal(practiceRequested({ browser: true, search: '?practice=1' }), true);
assert.equal(practiceRequested({ browser: true, search: '?practice=0' }), false);
assert.equal(practiceRequested({ browser: false, search: '?practice=1' }), false);
assert.equal(practiceRequested({ browser: true, search: '?practices=1' }), false);
assert.equal(practiceStepCount(500, false), 0);
assert.equal(practiceStepCount(500, true), 500);
assert.equal(practiceStepCount(Infinity, true), 0);
assert.equal(practiceStepCount(-5, true), 0);
assert.equal(practiceStepCount(9000, true), 2000);
assert.equal(practiceUrl(true, 'https://example.com/game/?x=2#play'), 'https://example.com/game/?x=2&practice=1#play');
assert.equal(practiceUrl(false, 'https://example.com/game/?x=2&practice=1#play'), 'https://example.com/game/?x=2#play');

const realKeys = storageKeysFor(false);
const practiceKeys = storageKeysFor(true);
assert.notEqual(realKeys.save, practiceKeys.save);
assert.notEqual(realKeys.cardio, practiceKeys.cardio);
const real = { started: true, stats: { totalSteps: 8123 }, meta: {}, party: [{ id: 'sproutle' }] };
const sample = createPracticeSave({ settings: {}, bag: {}, stats: { totalSteps: 0 }, meta: {}, trails: { activeId: 'maple' } }, '2026-12-02');
assert.equal(sample.meta.practice, true);
assert.deepEqual(sample.party.map((m) => m.id), ['sproutle', 'emberkit', 'dewbble']);
assert.equal(sample.stats.totalSteps, 0);
assert.equal(canSyncState(sample, false), false);
assert.equal(canSyncState(real, true), false);
assert.equal(canSyncState(real, false), true);

const store = new Map();
const calls = { network: 0, accountReads: 0, accountStorageReads: 0, accountStorageWrites: 0, requests: 0 };
globalThis.__practiceTestStorage = {
  getItem: async (key) => {
    if (key === 'companionquest:account:v1') calls.accountStorageReads++;
    return store.get(key) || null;
  },
  setItem: async (key, value) => {
    if (key === 'companionquest:account:v1') calls.accountStorageWrites++;
    store.set(key, value);
  },
  removeItem: async (key) => {
    if (key === 'companionquest:account:v1') calls.accountStorageWrites++;
    store.delete(key);
  },
};
globalThis.__practiceTestCalls = calls;
const priorFetch = globalThis.fetch;
const priorApiUrl = process.env.EXPO_PUBLIC_COACH_API_URL;
process.env.EXPO_PUBLIC_COACH_API_URL = 'https://fixture.invalid';
globalThis.fetch = async () => {
  calls.requests++;
  return { ok: true, json: async () => ({ me: { name: 'Fixture' } }) };
};
store.set(realKeys.save, JSON.stringify(real));
store.set(realKeys.cardio, JSON.stringify({ machineId: 'treadmill', minutes: 8 }));
store.set('companionquest:account:v1', JSON.stringify({ token: 'untouched-test-token' }));

function sourceModule(source) {
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}

const storageSource = await fs.readFile(new URL('src/state/storage.js', ROOT), 'utf8');
const cloudSource = await fs.readFile(new URL('src/state/cloudSave.js', ROOT), 'utf8');
const accountSource = await fs.readFile(new URL('src/state/account.js', ROOT), 'utf8');
const apiSource = await fs.readFile(new URL('src/net/api.js', ROOT), 'utf8');
const coachSource = await fs.readFile(new URL('src/coach/api.js', ROOT), 'utf8');
async function modulesFor(mode) {
  globalThis.window = { location: { search: mode ? '?practice=1' : '', href: `https://example.com/${mode ? '?practice=1' : ''}` } };
  globalThis.document = {};
  const practiceImport = new URL(`src/state/practice.js?test=${mode ? 'practice' : 'real'}`, ROOT).href;
  const storage = await sourceModule(storageSource
    .replace("import AsyncStorage from '@react-native-async-storage/async-storage';", 'const AsyncStorage = globalThis.__practiceTestStorage;')
    .replace("from './practice'", `from '${practiceImport}'`));
  const cloud = await sourceModule(cloudSource
    .replace("import { loadAccount } from './account';", 'const loadAccount = async () => { globalThis.__practiceTestCalls.accountReads++; return { token: "fixture" }; };')
    .replace("import api from '../net/api';", 'const api = { putSave: async () => { globalThis.__practiceTestCalls.network++; }, getSave: async () => { globalThis.__practiceTestCalls.network++; return { save: { started: true } }; } };')
    .replace("from './practice'", `from '${practiceImport}'`));
  const account = await sourceModule(accountSource
    .replace("from 'react'", `from '${new URL('node_modules/react/index.js', ROOT).href}'`)
    .replace("import AsyncStorage from '@react-native-async-storage/async-storage';", 'const AsyncStorage = globalThis.__practiceTestStorage;')
    .replace("import api, { ApiError, configured } from '../net/api';", 'const api = {}; class ApiError extends Error {} const configured = () => false;')
    .replace("import { syncPayload } from '../net/sync';", 'const syncPayload = (state) => state;')
    .replace("from './practice'", `from '${practiceImport}'`));
  const api = await sourceModule(apiSource.replace("from '../state/practice'", `from '${practiceImport}'`));
  const coach = await sourceModule(coachSource
    .replace("import { COACH_API_URL } from '../config';", "const COACH_API_URL = 'https://fixture.invalid';")
    .replace("from '../state/practice'", `from '${practiceImport}'`));
  return { storage, cloud, account, api, coach };
}

const practice = await modulesFor(true);
assert.equal(await practice.storage.loadGame(), null, 'practice cannot read the real save');
assert.equal(await practice.storage.loadCardioDraft(), null, 'practice cannot read real cardio drafts');
assert.equal(await practice.storage.saveGame(real), false, 'a real save cannot enter the practice namespace');
assert.equal(await practice.storage.saveGame(sample), true);
assert.equal((await practice.storage.loadGame()).meta.practice, true);
await practice.storage.saveCardioDraft({ sample: true });
assert.equal(await practice.cloud.pushCloudSaveNow(sample), false);
practice.cloud.pushCloudSaveSoon(sample);
assert.equal(await practice.cloud.pullCloudSave(), null);
assert.equal(calls.accountReads, 0, 'practice must not read the account');
assert.equal(calls.network, 0, 'practice must never make cloud requests');
assert.equal(await practice.account.loadAccount(), null);
await practice.account.saveAccount({ token: 'sample-token' });
await practice.account.saveAccount(null);
assert.equal(calls.accountStorageReads, 0, 'practice cannot inspect the real account key');
assert.equal(calls.accountStorageWrites, 0, 'practice cannot replace or erase the real account key');
assert.equal(practice.api.configured(), false, 'a configured server is hidden in practice');
for (const action of [
  () => practice.api.api.signIn('apple', 'sample', 'Sample'),
  () => practice.api.api.signOut('sample'),
  () => practice.api.api.deleteAccount('sample'),
  () => practice.api.api.sync('sample', sample),
  () => practice.api.api.getSave('sample'),
  () => practice.api.api.putSave('sample', sample),
  () => practice.api.api.trade('sample',{op:'list'}),
  () => practice.api.api.friends('sample'),
]) {
  await assert.rejects(action, (error) => error.code === 'practice_mode');
}
assert.equal(practice.coach.isCoachConfigured(), false);
assert.equal((await practice.coach.sendCoachMessage({ messages: [] })).ok, false);
assert.equal(calls.requests, 0, 'practice account, friends and coach methods never reach fetch');
await Promise.all([1,2,3].map(credits=>practice.storage.saveGame({...sample,credits})));
assert.equal((await practice.storage.loadGame()).credits,3);
store.set(practiceKeys.save,'{');
assert.equal((await practice.storage.loadGame()).credits,2,'recover interrupted save');
store.set(practiceKeys.save,JSON.stringify(real));
assert.equal((await practice.storage.loadGame()).credits,2,'reject misplaced normal save');
await practice.storage.clearGame();
assert.equal(store.has(practiceKeys.save+'.previous'),false);
assert.equal(store.has(practiceKeys.save), false);
assert.equal(store.has(practiceKeys.cardio), false);
assert.deepEqual(JSON.parse(store.get(realKeys.save)), real, 'practice reset preserves real progress');
assert.equal(JSON.parse(store.get(realKeys.cardio)).minutes, 8, 'practice reset preserves the real cardio draft');
assert.equal(JSON.parse(store.get('companionquest:account:v1')).token, 'untouched-test-token');

const normal = await modulesFor(false);
assert.deepEqual(await normal.storage.loadGame(), real);
assert.equal(await normal.storage.saveGame(sample), false, 'sample progress cannot enter real storage');
assert.equal(await normal.cloud.pushCloudSaveNow(sample), false, 'a sample payload is rejected even outside practice');
assert.equal(calls.network, 0);
assert.equal(await normal.cloud.pushCloudSaveNow(real), true, 'normal cloud saving still works');
assert.equal(calls.network, 1);
assert.equal((await normal.account.loadAccount()).token, 'untouched-test-token');
assert.equal(normal.api.configured(), true);
assert.equal((await normal.api.api.me('fixture')).me.name, 'Fixture');
assert.equal(calls.requests, 1, 'normal API requests still reach the configured server');

delete globalThis.window;
delete globalThis.document;
delete globalThis.__practiceTestStorage;
delete globalThis.__practiceTestCalls;
globalThis.fetch = priorFetch;
if (priorApiUrl === undefined) delete process.env.EXPO_PUBLIC_COACH_API_URL;
else process.env.EXPO_PUBLIC_COACH_API_URL = priorApiUrl;
console.log('Practice isolation: PASS — separate saves/drafts, reset protection, no account reads/writes or network requests, bounded sample input, normal saves and requests preserved.');
