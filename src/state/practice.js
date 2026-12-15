// Browser practice is a different journey, not a source of fitness records.
// Resolve its mode once per page load so a URL edit cannot move an in-flight
// write between namespaces. Native builds never have a browser document.

import { isCavePreview, isSunkistReview } from './sunkistReview.js';

export function practiceRequested({ browser = false, search = '' } = {}) {
  return browser && new URLSearchParams(search).get('practice') === '1';
}

const PRACTICE_MODE = isSunkistReview() || practiceRequested({
  browser: typeof window !== 'undefined' && typeof document !== 'undefined',
  search: typeof window !== 'undefined' && window.location ? window.location.search : '',
});

export function isPracticeMode() {
  return PRACTICE_MODE;
}

export function storageKeysFor(practice = PRACTICE_MODE) {
  if (practice && isCavePreview()) return {
    save:'companionquest:cave-preview:v1', cardio:'companionquest:cave-preview:cardio:v1',
  };
  if (practice && isSunkistReview()) return {
    save: 'companionquest:sunkist:save:v1', cardio: 'companionquest:sunkist:cardio-draft:v1',
  };
  return practice
    ? { save: 'companionquest:practice:save:v1', cardio: 'companionquest:practice:cardio-draft:v1' }
    : { save: 'companionquest:save:v1', cardio: 'companionquest:cardio-draft:v1' };
}

export function canSyncState(state, practice = PRACTICE_MODE) {
  return !practice && !(state && state.meta && state.meta.practice);
}

export function canSaveState(state, practice = PRACTICE_MODE) {
  return !!state && !!(state.meta && state.meta.practice) === practice;
}

export function practiceUrl(enabled, href) {
  const current = href || (typeof window !== 'undefined' ? window.location.href : 'https://localhost/');
  const url = new URL(current);
  if (enabled) url.searchParams.set('practice', '1');
  else url.searchParams.delete('practice');
  return url.toString();
}

// Start with the three original friends so the whole Circle can be explored.
// All levels and training records start empty; only this isolated sample has
// supplies to try the shop and quest ledger immediately.
export function createPracticeSave(fresh, day) {
  const state = JSON.parse(JSON.stringify(fresh));
  const ids = ['sproutle', 'emberkit', 'dewbble'];
  return {
    ...state,
    started: true,
    goalId: 'root',
    playerOutfit: 'grove',
    playerGender: 'man',
    party: ids.map((id) => ({ id, baseId: id, xp: 0, bond: 0, evo: 0, hp: null, memories: [] })),
    activeIndex: 0,
    dex: Object.fromEntries(ids.map((id) => [id, 'owned'])),
    credits: 40,
    bag: { ...state.bag, knot: 5 },
    settings: { ...state.settings, bgmMuted: true },
    meta: {
      ...state.meta, practice: true, createdAt: day, lastPlayedDate: day,
      sparDone: true, coachIntroDone: true, homeTourDone: true, mapleSessionDone: true,
    },
  };
}

// This input exists separately from the development-only sensor injector.
// Its caller must be in the isolated browser journey, even in release builds.
export function practiceStepCount(value, enabled = PRACTICE_MODE) {
  if (!enabled) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(2000, Math.floor(n))) : 0;
}
