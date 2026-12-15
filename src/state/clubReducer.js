import { STATIONS, CLUB_GEAR } from '../data/clubLife';
import { getMovement } from '../data/movements';
import { WORKOUTS } from '../data/workouts';
import { getModule, moduleStateFor, logModuleAction } from '../modules';
import { analysePlan } from '../modules/forge/analysis';
import { sessionEntry, recordSession, prsSetBy } from '../modules/forge/history';
import { MAX_WEIGHT } from '../modules/forge/weight';
import { loadOf } from './recovery';
import { weekOf, weekStart } from './history';
import { worldClock } from './livingClock';
import { moveLearningReducer } from './moveLearning';

export const CUP_SIGNS = ['Leaf', 'Sun', 'Wave', 'Stone'];
export const DEFAULT_WEEK = ['rest', 'mobility', 'rest', 'lane-warmup', 'rest', 'forge', 'rest'];

export function weekOptions(state) {
  return [{ id: 'rest', name: 'Rest' }, { id: 'forge', name: 'Workout Forge' },
    ...(state.modules?.forge?.plans || []).filter((p) => p.blocks?.length).map((p) => ({id: 'plan-' + p.id, name: p.name})),
    ...WORKOUTS.filter((w) => !w.guided)];
}

export function cupPattern(month, round) {
  const [yearNum, m] = month.split('-').map(Number);
  let n = Math.imul(yearNum * 12 + m, 313) + 712 * round;
  return Array.from({ length: round + 3 }, () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n >>> 30;
  });
}

export function cupScore(month, rounds) {
  if (!Array.isArray(rounds) || rounds.length !== 3) return null;
  let total = 0;
  for (let i = 0; i < 3; i++) {
    const answer = rounds[i];
    const pattern = cupPattern(month, i);
    if (!Array.isArray(answer) || answer.length !== pattern.length) return null;
    for (let j = 0; j < answer.length; j++) {
      if (!Number.isInteger(answer[j]) || !CUP_SIGNS[answer[j]]) return null;
      if (answer[j] === pattern[j]) total++;
    }
  }
  return total;
}

export function clubStatus(state, day = worldClock(state).dayKey) {
  const club = state.meta.club || {};
  const month = day.slice(0, 7);
  const week = weekStart(day);
  const days = weekOf(state.history, day);
  const trained = days.filter((d) => d.workouts + d.sessions + d.cardioSessions > 0).length;
  const learned = state.meta.gymLibrary?.length || 0;
  const score = club.cups?.[month];
  const challenges = [
    { id: 'first', label: 'Meet your partner', hint: 'Learn any three gym moves.', done: learned, target: 3 },
    { id: week, label: 'A good week', hint: 'Log a gym session on two days this week.', done: trained, target: 2 },
    { id: month, label: 'The Maple Cup', hint: 'Match eight signs in this month’s memory relay.', done: score || 0, target: 8 },
  ].map((c) => ({ ...c, claimed: !!club.stamps?.[c.id] }));
  const rank = learned + 2 * Object.keys(club.stamps || {}).length;
  const title = rank >= 12 ? 'Floor captain' : rank >= 5 ? 'Regular' : rank >= 2 ? 'Teammate' : 'New member';
  return { day, month, week, score, challenges, days, rank, title, club };
}

const store = (state, club) => ({ ...state, meta: { ...state.meta, club } });

// A station set follows exactly the Forge history, daily cap, effort and PR
// pipeline. The temporary plan only exists during this atomic reducer action.
function stationSet(state, payload, reduce, status) {
  const { club, day } = status;
  const { code, movementId, amount, sets, weight, serial } = payload;
  const member = state.party[state.activeIndex];
  const exercise = getMovement(movementId);
  if (!exercise || !STATIONS[code]?.ids?.includes(movementId) ||
    serial !== (club.serial || 0) || member.id !== payload.memberId ||
    !Number.isInteger(sets) || sets < 1 || sets > 30 || !Number.isInteger(amount) ||
    amount < 1 || amount > 999 || !Number.isFinite(weight) || weight < 0 ||
    weight > MAX_WEIGHT || (exercise.equipment === 'bodyweight' && weight !== 0) || !reduce) return state;
  const plan = { id: 'station-' + movementId, name: exercise.name, blocks: [{ movementId, amount, weight, sets }] };
  const forge = moduleStateFor(state.modules, 'forge', day);
  const temp = { ...forge, plans: [plan] };
  const analysis = analysePlan(plan);
  const load = loadOf(analysis);
  const actionId = 'plan:' + plan.id;
  const preview = logModuleAction(getModule('forge'), temp, actionId, day, analysis.reward);
  if (!preview) return state;
  let next = reduce({ ...state, modules: { ...state.modules, forge: temp } },
    { type: 'MODULE_LOG', payload: { moduleId: 'forge', actionId, load, capped: analysis.reward } });
  if (next.modules.forge === temp) return state;
  const entry = sessionEntry(plan, analysis, day, load, preview.reward.xp);
  const pr = prsSetBy(forge, entry).length;
  next = reduce(next, { type: 'MODULE_PATCH', payload: { moduleId: 'forge',
    patch: { ...recordSession(forge, entry), plans: forge.plans } } });
  if (pr) next = reduce(next, { type: 'RECORD_PR', payload: { count: pr } });
  for (let i = 0; i < sets; i++) {
    next = reduce(next, { type: 'LOG_EXERCISE', payload: {
      id: movementId, kind: exercise.unit === 'seconds' ? 'hold' : 'reps', target: amount, routeId: null,
    } });
  }
  const bonus = member.trainingGear === 'scarf' && club.scarfDay !== day;
  if (bonus) next = reduce(next, { type: 'GAIN_BOND', payload: { amount: 2 } });
  next = moveLearningReducer(next, { type: 'LEARN_GYM_MOVES', payload: { gymIds: [movementId] } });
  return store(next, { ...club, serial: serial + 1, ...(bonus ? { scarfDay: day } : {}),
    last: { movementId, amount, weight, sets, pr, xp: next.party[state.activeIndex].xp - member.xp, bonus } });
}

export function clubReducer(state, action, reduce) {
  if (!state.meta?.sunkistChapter || !state.meta.practice || !state.meta.sparDone ||
    !state.meta.townTourDone || !state.party?.[state.activeIndex]) return state;
  const status = clubStatus(state);
  const { club, month, challenges, rank } = status;
  const p = action.payload || {};
  switch (action.type) {
    case 'CLUB_SET': return stationSet(state, p, reduce, status);
    case 'CLUB_PLAN': {
      if (!Number.isInteger(p.day) || p.day < 0 || p.day > 6 || !weekOptions(state).some((w) => w.id === p.id)) return state;
      const schedule = [...(club.schedule || DEFAULT_WEEK)];
      schedule[p.day] = p.id;
      return store(state, { ...club, schedule });
    }
    case 'CLUB_EQUIP': {
      if (p.id !== null && !CLUB_GEAR.some((item) => item.id === p.id && rank >= item.rank)) return state;
      return { ...state, party: state.party.map((m, i) => i === state.activeIndex ? { ...m, trainingGear: p.id } : m) };
    }
    case 'CLUB_STAMP': {
      const q = challenges.find((c) => c.id === p.id);
      if (!q || q.claimed || q.done < q.target) return state;
      return store(state, { ...club, stamps: { ...club.stamps, [q.id]: true } });
    }
    case 'CLUB_CUP': {
      const score = cupScore(month, p.rounds);
      if (p.month !== month || score == null || (club.cups?.[month] ?? -1) >= score) return state;
      return store(state, { ...club, cups: { ...club.cups, [month]: score } });
    }
    default: return state;
  }
}
