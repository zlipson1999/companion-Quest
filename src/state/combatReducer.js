import { onJourney, townChallenge } from '../data/travel';
import { addTrailReps, ROUTE_ORDER } from '../data/routes';
import { familyOf, getCreature } from '../data/creatures';
import { nextBattleMoves } from '../data/battleMoves';
import { mastery, PACES, PATHS } from '../data/combatArts';
import { levelFromXp, maxHpFor } from './leveling';
import { canEvolve } from './evolution';
import { liveOnMember } from './companionLife';

export function completedTrails(state) {
  return ROUTE_ORDER.filter((id) => state.trails?.progress?.[id]?.pin).length;
}

export function rowanRematch(state) {
  const wins = state.meta?.rowanWins || 0;
  if (!state.meta?.sunkistChapter || !state.meta?.townTourDone || !state.party?.length ||
      completedTrails(state) < (wins ? 4 : 1) || wins >= 2) return null;
  const lineup = wins ? [
    { targetId: 'skywhorl', hp: 100, level: 12 },
    { targetId: 'groveheart', hp: 126, level: 13 },
    { targetId: 'monolithound', hp: 170, level: 14 },
  ] : [{ targetId: 'cairnhound', hp: 84, level: 5 }];
  return {
    ...lineup[0], lineup, rowanStage: wins ? 'final' : 'mid', from: 'gym', stageTone: 'hall',
    trainerBattle: true, trainer: 'Rowan', xp: wins ? 160 : 64, bond: wins ? 18 : 8,
  };
}

// After the original finale, keep giving the later Keeper pins a purpose.
// The desk records three distinct challengers and the full-route exhibition.
export const HALL_BOUTS = [
  {pins:4,trainer:'Beck',trainerKit:'hero_man',path:'power',level:16,hp:166,
    opening:'Splitting a cedar log only takes one good swing. Watch his counters. They hit four points harder.',after:'I’ll carve your name into the first plank.'},
  {pins:10,trainer:'Nia',trainerKit:'hero_woman',path:'guard',level:20,hp:212,
    opening:'Even a tiny seed has a coat. Mossward takes three less damage on every hit.',after:'I planted a little mint by your name. Come see it bloom.'},
  {pins:18,trainer:'Finch',trainerKit:'hero_nonbinary',path:'swift',level:24,hp:248,
    opening:'Race you to the bridge! Fellstride slips half the damage on every third move.',after:'I have a letter for you. Rowan wrote it the day you two first met.'},
  {pins:ROUTE_ORDER.length,trainer:'Rowan',trainerKit:'hero_rowan',level:30,hp:332,
    opening:'You walked every trail. When I wrote you that letter, I was still trying to forgive myself for my first loss. Show me how far you’ve come.',
    after:'Here’s what the letter said. “I’ll save you a seat.” There’s room on that bench for the next kid, too.'},
];
export function hallChallenge(state){
  const step=state.meta?.hallWins||0;
  const entry=HALL_BOUTS[step];
  if(!entry||!state.meta?.sunkistChapter||!state.meta.townTourDone||state.meta.rowanWins!==2||
      !state.party?.length||completedTrails(state)<entry.pins)return null;
  return {...entry,hall:step+1,stageTone:'hall',targetId:'monolithound',from:'gym',
    trainerBattle:true,xp:100+45*step,bond:10+2*step};
}

// Each family retains its original lineage. The last transformation also
// chooses a specialization. A recommendation follows this companion's history.
export function pathOptions(member) {
  const target = getCreature(getCreature(member.id)?.evolvesTo);
  if (!target) return [];
  if (target.stage !== 3) return [{ key: 'rise', form: target, name: target.name, effect: 'A stronger family signature.' }];
  const hound = familyOf(member.id)[0] === 'pebblepup';
  const habits = member.behaviors || {};
  const scores = {
    power: (habits.workouts || 0) + (member.disciplines?.Strength || 0),
    guard: (habits.recoveries || 0) + (habits.sleeps || 0) + Math.floor((member.bond || 0) / 12),
    swift: Math.floor(habits.miles || 0) + (habits.cardio || 0) + (member.disciplines?.Agility || 0),
  };
  const best = Math.max(...Object.values(scores));
  return Object.entries(PATHS).map(([key, path]) => {
    const name = hound ? path.hound : target.name;
    return { ...path, key, form: { ...target, name }, recommended: best > 0 && scores[key] === best };
  });
}

export function combatReducer(state, { type, payload = {} }) {
  if (!state.meta?.sunkistChapter || !state.meta.practice) return state;
  const index = payload.memberIndex ?? state.activeIndex;
  const member = state.party[index];
  if (!Number.isInteger(index) || !member) return state;
  const update = (newMember, patch) => ({
    ...state, ...patch, party: state.party.map((m, i) => i === index ? newMember : m),
  });
  switch (type) {
    case 'COMBAT_PACE':
      return PACES.some(([key]) => key === payload.pace) ? update({ ...member, movePace: payload.pace }) : state;
    case 'COMBAT_USE': {
      if (index !== state.activeIndex || payload.memberId !== member.id ||
          payload.turn !== (member.moveTurn || 0) || member.lastTrainedTurn === payload.turn) return state;
      const local = onJourney(state) && townChallenge(payload.routeId);
      const extraReps = local ? local.extraReps : Math.min(4, Math.max(0, Math.floor(payload.extraReps || 0)));
      const move = nextBattleMoves(member, { extraReps })
        .find((m) => m.id === payload.moveId);
      if (!move) return state;
      const uses = mastery(member, move.id).count;
      const next = {
        ...member, moveUses: { ...member.moveUses, [move.id]: uses + 1 },
        disciplines: { ...member.disciplines, [move.art]: (member.disciplines?.[move.art] || 0) + 1 },
        lastTrainedTurn: payload.turn,
      };
      // The separate Sunkist exercise log records only the chosen quantity.
      // Trail progression uses the full challenge value for all pace choices.
      const trails = move.fullKind === 'hold' || !payload.routeId ? state.trails
        : addTrailReps(state.trails, payload.routeId, move.fullTarget);
      return update(next, { trails });
    }
    case 'COMBAT_EVOLVE': {
      const from = getCreature(member.id);
      const level = levelFromXp(member.xp || 0);
      if (member.id !== payload.memberId || !canEvolve(member, from, level)) return state;
      const choice = pathOptions(member).find((option) => option.key === payload.path);
      if (!choice) return state;
      const to = choice.form;
      const entry = { from: from.name, to: to.name, memberId: to.id, path: choice.key };
      const next = liveOnMember({
        ...member, id: to.id, hp: maxHpFor(to, level),
        growthPath: choice.key === 'rise' ? null : choice.key,
        pathName: to.name, growthRecord: [...(member.growthRecord || []), entry],
      }, 'evolve', { fromName: from.name, toName: to.name, toId: to.id }, state);
      return update(next, { dex: { ...state.dex, [to.id]: 'owned' }, meta: { ...state.meta, lastGrowth: entry } });
    }
    case 'COMBAT_HALL': {
      if (!payload.hall || hallChallenge(state)?.hall !== payload.hall) return state;
      return {...state,meta:{...state.meta,hallWins:payload.hall}};
    }
    case 'COMBAT_ROWAN': {
      if (!payload.stage || rowanRematch(state)?.rowanStage !== payload.stage) return state;
      return { ...state, meta: { ...state.meta, rowanWins: payload.stage === 'final' ? 2 : 1 } };
    }
    default: return state;
  }
}
