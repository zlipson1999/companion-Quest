import {townById,towns,whereabouts} from '../data/travel.js';
import {awardPin,setActiveTrail} from '../data/routes.js';

// The compiled review copy can also be opened directly from a local file.
// Like practice, the mode is fixed while the module is loaded.
const review = typeof window !== 'undefined' && typeof document !== 'undefined' &&
  (window.__CQ_SUNKIST__ === true || new URLSearchParams(window.location?.search || '').get('sunkist') === '1');
export const isSunkistReview = () => review;
const preview = review && new URLSearchParams(window.location?.search || '').get('cave');
const visit=review && new URLSearchParams(window.location?.search||'').get('visit');
const destination=visit && townById(visit);
const atGate=review && new URLSearchParams(window.location?.search||'').get('gates')==='1';
export const previewScene = () => visit==='story'?'story':destination ? (atGate?'junction':destination.tier?'district':'hub')
  : preview === 'tunnel' ? 'tunnel' : preview === '1' ? 'caverns' : null;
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
  // Direct visits are disposable previews. Supply predecessor clears so
  // the player can try a local trail without changing the regular save.
  if(destination){
    let trails=seed.trails;
    const visited={[visit]:true};
    for(const t of towns.slice(0,destination.tier)){
      visited[t.id]=true;
      for(const id of t.trails)trails=awardPin(trails,id).trails;
    }
    return {...seed,trails:setActiveTrail(trails,destination.trails[0]),
      meta:{...seed.meta,travel:{town:visit,visited}}};
  }
  return {...seed,meta:{...seed.meta,travel:{town:'sunkist',chamber:previewScene()==='tunnel'?'tunnel':'lantern',north:true}}};
}
export function resumeChapter(state) {
  const { meta } = state;
  if (!meta.sunkistChapter) return null;
  if (!state.started) return state.playerGender ? 'homeIntro' : 'intro';
  if (!meta.sparDone) return 'gym';
  if (!meta.homeTourDone || meta.sunkistAtDoor) return 'rest';
  const {town,chamber}=whereabouts(state);
  if (chamber==='tunnel') return 'tunnel';
  if (chamber) return 'caverns';
  return town.id==='alder'?'district':town.id!=='sunkist'?'station':'hub';
}
