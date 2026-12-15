// The compiled review copy can also be opened directly from a local file.
// Like practice, the mode is fixed while the module is loaded.
const review = typeof window !== 'undefined' && typeof document !== 'undefined' &&
  (window.__CQ_SUNKIST__ === true || new URLSearchParams(window.location?.search || '').get('sunkist') === '1');
export const isSunkistReview = () => review;
const preview = review && new URLSearchParams(window.location?.search || '').get('cave');
export const previewScene = () => preview === 'tunnel' ? 'tunnel' : preview === '1' ? 'caverns' : null;
export const isCavePreview = () => !!previewScene();

export function episodeState(base, sample, chapter) {
  const fresh = chapter === 'start';
  const state = fresh ? base : sample;
  const afterRest = chapter === 'morning' || chapter === 'free';
  return {
    ...state,
    settings: { ...state.settings, ...sample.settings },
    meta: {
      ...state.meta, practice: true, sunkistChapter: chapter,
      createdAt: sample.meta.createdAt, lastPlayedDate: sample.meta.lastPlayedDate,
      coachIntroDone: !fresh, sparDone: afterRest, homeTourDone: chapter === 'free', sunkistAtDoor: false, sunkistHomeStop: 0,
      townTourDone: chapter === 'free', mapleSessionDone: false,
      rowanStartedAt: chapter === 'free' ? Date.now() : null,
    },
  };
}
export function resumeChapter(state) {
  const { meta } = state;
  if (!meta.sunkistChapter) return null;
  if (!state.started) return state.playerGender ? 'homeIntro' : 'intro';
  if (!meta.sparDone) return 'gym';
  if (!meta.homeTourDone || meta.sunkistAtDoor) return 'rest';
  return 'hub';
}
