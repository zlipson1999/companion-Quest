import {localShift} from '../data/roadVillages';
import {errandAction} from '../data/errands';
import {chorusAction} from '../data/chorus';
import {duelResult} from '../data/duels';
import {districtAction} from '../data/districts';
import { mineAction } from '../data/glimmerdeep';
import { localTrail, onJourney, travelReducer } from '../data/travel';
// The Sunkist chapter is a separate local save. Neither the guide clock,
// correspondence nor any story reward may touch the normal journey.
import { adjustSky, worldClock } from './livingClock';
import { laneReducer } from './laneReducer';
import { combatReducer } from './combatReducer';
import { buddyReducer } from './buddyReducer';
import { clubReducer } from './clubReducer';
import { homeReducer } from './homeReducer';
import { wildernessReducer } from './wildernessReducer';
import { postReducer } from './postOffice';
import { getCreature } from '../data/creatures';

const actions = [
  ['LANE_', laneReducer], ['COMBAT_', combatReducer], ['BUDDY_', buddyReducer],
  ['CLUB_', clubReducer], ['HOME_LIFE_', homeReducer], ['WILD_LIFE_', wildernessReducer],
  ['POST_', postReducer], ['TRAVEL_', travelReducer], ['MINE_',mineAction], ['TOWN_',districtAction], ['DUEL_',duelResult], ['STORY_',chorusAction], ['ERRAND_',errandAction],
];
const shops = {
  HOME_LIFE_: 'At home', LANE_: 'Sunkist Lane', CLUB_: 'Quest Fitness',
  WILD_LIFE_: 'On the trail', POST_: 'Post office', COMBAT_: 'The League',
  ERRAND_: 'Town errand', BUY_ITEM: 'Shop', BUY_CHARM: 'Trail gear', WIN_BATTLE: 'Challenge won', COMPLETE_WORKOUT: 'Training session',
  COMPLETE_CARDIO: 'Cardio session', LOG_MODULE: 'Daily goal', LOG_STEPS: 'Trail miles',
};
function update(state, action, core) {
  if (action.type === 'VILLAGE_SHIFT') return localShift(state,action);
  if (action.type === 'SET_TRAIL' && onJourney(state) && !localTrail(state,action.payload?.routeId)) return state;
  if (action.type === 'SET_ALMANAC') return adjustSky(state, action);
  if (action.type === 'JOURNAL_NOTE') {
    const text = String(action.payload?.text || '').trim().slice(0,180);
    if (!text) return state;
    const notes = [{ day: worldClock(state).dayKey, text }, ...(state.meta.journal || [])].slice(0,60);
    return { ...state, meta: { ...state.meta, journal: notes } };
  }
  for (const [prefix, apply] of actions) if (action.type.startsWith(prefix)) return apply === clubReducer ? apply(state, action, core) : apply(state, action);
  return core(state, action);
}

export function livingJourney(state, action, core) {
  if (!state.meta?.sunkistChapter || !state.meta.practice ||
      action.type === 'HYDRATE' || action.type === 'RESET') return core(state, action);
  const result = update(state, action, core);
  if (result === state) return state;
  const meta = { ...result.meta };
  if (result.credits !== state.credits) {
    const key = Object.keys(shops).find((k) => action.type.startsWith(k));
    const entry = { day: worldClock(state).dayKey, name: shops[key] || 'Journey reward',
      amount: result.credits - state.credits, balance: result.credits };
    meta.receipts = [entry, ...(meta.receipts || [])].slice(0,40);
  }
  const m = result.party[result.activeIndex];
  const name = m?.pathName || getCreature(m?.id)?.name;
  let text = '';
  if (result.meta.lastGrowth && state.meta.lastGrowth !== result.meta.lastGrowth && name) text = result.meta.lastGrowth.to + ' took a new form.';
  else if (action.type === 'COMBAT_HALL') text = 'Cedar shield · ' + meta.hallWins + ' of 4 carvings earned at League Hall.';
  else if (action.type === 'EVOLVE' && name) text = name + ' evolved.';
  else if (action.type === 'CATCH' && result.party.length > state.party.length) text = getCreature(result.party[result.party.length - 1].id).name + ' joined your team.';
  else if (result.meta.townTourDone && !state.meta.townTourDone) text = 'Rowan and Shale showed you the lane.';
  else if ((result.meta.rowanWins || 0) > (state.meta.rowanWins || 0)) text = 'You beat Rowan at Quest Fitness!';
  else if (meta.lastGymLesson && state.meta.lastGymLesson !== meta.lastGymLesson) text = (getCreature(meta.lastGymLesson.memberId)?.name || 'Your buddy') + ' learned ' + meta.lastGymLesson.moveIds.length + ' gym move' + (meta.lastGymLesson.moveIds.length === 1 ? '.' : 's.');
  if (text) meta.milestones = [{ day: worldClock(state).dayKey, text }, ...(meta.milestones || [])].slice(0,100);
  return text || meta.receipts !== result.meta.receipts ? { ...result, meta } : result;
}
