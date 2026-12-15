// The compiled review copy can also be opened directly from a local file.
// Like practice, the mode is fixed while the module is loaded.
const review = typeof window !== 'undefined' && typeof document !== 'undefined' &&
  (window.__CQ_SUNKIST__ === true || new URLSearchParams(window.location?.search || '').get('sunkist') === '1');
export const isSunkistReview = () => review;
const preview = review && new URLSearchParams(window.location?.search || '').get('cave');
const visit=review && new URLSearchParams(window.location?.search||'').get('visit');
export const previewScene = () => visit==='story'?'story':['alder','pinecross','fenlight','coppervale','amberwick','ringhaven'].includes(visit) ? 'district' : preview === 'tunnel' ? 'tunnel' : preview === '1' ? 'caverns' : null;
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
export function previewState(base,sample) {
  const seed=episodeState(base,sample,'free');
  if(previewScene()==='story')return seed;
  if(previewScene()==='district')return {...seed,meta:{...seed.meta,travel:{town:visit,visited:{[visit]:true}}}};
  return {...seed,meta:{...seed.meta,travel:{town:'sunkist',chamber:previewScene()==='tunnel'?'tunnel':'lantern',north:true}}};
}
export function resumeChapter(state) {
  const { meta } = state;
  if (!meta.sunkistChapter) return null;
  if (!state.started) return state.playerGender ? 'homeIntro' : 'intro';
  if (!meta.sparDone) return 'gym';
  if (!meta.homeTourDone || meta.sunkistAtDoor) return 'rest';
  const trip=meta.travel;
  if (trip?.chamber==='tunnel') return 'tunnel';
  if (trip?.chamber || trip?.town==='alder') return 'caverns';
  return trip?.town && trip.town!=='sunkist' ? 'station' : 'hub';
}
