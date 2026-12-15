// Trusted-friend correspondence. Only these fields travel. No account, real
// location, workout amounts, journal text or identifier from a device.
import { getCreature } from '../data/creatures';
import { worldClock } from './livingClock';

export const plays = ['Dash','Guard','Feint'];
export const tracks = ['Pine Bridge', 'Fern Hollow', 'Windmill Hill', 'Blue Creek', 'Old Quarry', 'Sky Meadow'];
export const clubTasks = ['Greet a companion','Meet a neighbor','Choose a trail','Set a weekly plan','Share a meal','Rest together'];
const safeId = s => typeof s === 'string' && /^[a-z0-9]{8}$/.test(s);
const species = id => typeof id === 'string' && /^[a-z0-9-]{1,36}$/.test(id) && [1,2,3].includes(getCreature(id)?.stage);
export const freshId = () => Math.random().toString(36).slice(2,10).padEnd(8,'0');
export const nickname = id => ['Willow','Rowanwood','Sycamore','Cherry','Hawthorn','Hazel','Cedar','Oak'][parseInt(id[0],36)%8] + ' ' + id.slice(-4).toUpperCase();
export function postBox(state) {
  return { inbox: [], sent: [], used: [], plan: '012', ...state.meta.post };
}
export const weekKey = (date) => Math.floor((Date.parse(date + 'T12:00:00Z') + 3 * 86400000) / 604800000);
export function clubWeek(state) {
  const box = postBox(state);
  const week = weekKey(worldClock(state).dayKey);
  const club = box.club || box.me;
  // Six turns belong to the trainer. Joining or rejoining a club never
  // resets them, even if old postcards are still in circulation.
  const tasks = box.week === week ? box.tasks || [] : [];
  const roster = box.inbox.filter(m => m.week === week && m.club === club);
  const progress = roster.reduce((n,m) => n + m.points, tasks.length);
  return { week, club, tasks, roster, progress, boss: Math.max(0, 12 - progress) };
}
// Each weekly route has two of each stance. A retry cannot reroll a tell.
// Use the same cyclic counter rules as postcard duels.
export function guardianMove({ week, club }, index) {
  const seed = week + parseInt(club, 36);
  const order = seed % 2 ? [0,2,1,2,0,1] : [2,0,1,0,2,1];
  return (seed + order[index]) % 3;
}
export function encodeCard(state, extra = {}) {
  const box = postBox(state);
  const { week, club, tasks } = clubWeek(state);
  const lane = state.meta.lane || {};
  const member = state.party[state.activeIndex];
  if (!box.me || !member) return '';
  return 'CQ12-' + [
    box.me, member.id, box.plan, club, week, tasks.length,
    Number(!!lane.bridge) + 2 * Number(!!lane.moved) + 4 * Number(lane.rescue === 'home'), worldClock(state).hour,
    extra.kind || 'visit', extra.to || 'all', extra.ref || 'none', extra.buddy || 'none',
  ].join('.');
}
export function readCard(raw) {
  if (typeof raw !== 'string' || raw.length > 220 || !raw.trim().startsWith('CQ12-')) return null;
  const parts = raw.trim().slice(5).split('.');
  if (parts.length !== 12) return null;
  const [id,lead,plan,club,week,n,flags,hour,kind,to,ref,buddy] = parts;
  if (!safeId(id) || !species(lead) || !/^[012]{3}$/.test(plan) || !safeId(club) ||
      !/^\d{1,6}$/.test(week) || !/^[0-6]$/.test(n) || !/^[0-7]$/.test(flags) || !/^([0-9]|1\d|2[0-3])$/.test(hour)) return null;
  if (kind === 'visit') {
    if (to !== 'all' || ref !== 'none' || buddy !== 'none') return null;
  } else {
    if (!['gift','offer','reply'].includes(kind) || !safeId(to) || !safeId(ref) || to === id) return null;
    if (kind === 'gift' ? buddy !== 'none' : !species(buddy)) return null;
  }
  return { id, lead, plan, club, week: +week, points: +n, flags: +flags, hour: +hour, kind,to,ref,buddy };
}
export function duel(myPlan, theirPlan) {
  return [...myPlan].map((p,i) => [0,1,-1][(+p - +theirPlan[i] + 3) % 3]);
}
// Two friends lend actual reserve party places. Save the entire original
// member at home. Nobody risks losing trained companions to a lost reply.
function exchange(state, index, id, owner) {
  const party = [...state.party];
  const original = party[index];
  party[index] = { id, baseId: id, xp: 0, bond: 0, hp: null, evo: 0, behaviors: {}, memories: [],
    hostedBy: owner, returnHome: original };
  return { party, dex: { ...state.dex, [id]: state.dex[id] || 'seen' } };
}
export function postReducer(state, action) {
  if (!state.meta.sunkistChapter || !state.meta.practice || !state.meta.townTourDone) return state;
  const b = postBox(state);
  const { id, index, raw, ref, plan } = action.payload || {};
  const save = (updates, extra) => ({ ...state, ...extra, meta: { ...state.meta, post: { ...b, ...updates } } });
  if (action.type === 'POST_OPEN') return b.me || !safeId(id) ? state : save({ me: id });
  if (!b.me) return state;
  const target = b.inbox.find(m => m.id === id);
  const member = state.party[index];
  const available = member && Number.isInteger(index) && index !== state.activeIndex && !member.hostedBy;
  const send = (card, patch, extra) => save({ ...patch, sent: [encodeCard(state,card),...b.sent].slice(0,12) },extra);
  const w = clubWeek(state);
  switch (action.type) {
    case 'POST_IMPORT': {
      const m = readCard(raw);
      if (!m || m.id === b.me || (m.kind !== 'visit' && m.to !== b.me)) return state;
      const key = m.id + '.' + m.ref;
      if (m.kind !== 'visit' && b.used.includes(key)) return state;
      const used = [...b.used, key];
      const previous = b.inbox.find(card => card.id === m.id);
      if (previous?.week === m.week && m.club === previous.club) m.points = Math.max(previous.points,m.points);
      const inbox = [m,...b.inbox.filter(card => card.id !== m.id)].slice(0,24);
      if (m.kind === 'gift') return save({ used, inbox }, { bag: { ...state.bag, knot:(state.bag.knot || 0)+1 } });
      if (m.kind === 'offer') {
        if (!available) return state;
        return send({kind:'reply', to:m.id, buddy:member.id, ref:m.ref},{ used, inbox },exchange(state,index,m.buddy,m.id));
      }
      if (m.kind === 'reply') {
        const pending = b.pending;
        if (!pending || pending.id !== m.id || pending.ref !== m.ref || pending.index !== index ||
            !available || pending.buddy !== member.id) return state;
        return save({ used, inbox, pending:null },exchange(state,index,m.buddy,m.id));
      }
      return save({ inbox });
    }
    case 'POST_PLAN': return typeof plan === 'string' && /^[012]{3}$/.test(plan) ? save({ plan }) : state;
    case 'POST_GIFT':
      if (!target || !state.bag.knot || !safeId(ref) || b.sent.some(x=>readCard(x)?.ref===ref)) return state;
      return send({ kind:'gift', to:id, ref },{}, { bag:{ ...state.bag,knot:state.bag.knot-1 } });
    case 'POST_OFFER':
      if (!target || b.pending || !available || !safeId(ref)) return state;
      return send({ kind:'offer', to:id, ref, buddy:member.id },{ pending:{ ref,id,index,buddy:member.id } });
    case 'POST_CANCEL': return b.pending ? save({ pending:null }) : state;
    case 'POST_RETURN': {
      if (!member?.returnHome || !member.hostedBy || index === state.activeIndex) return state;
      const party = [...state.party];
      party[index] = member.returnHome;
      const bag = { ...state.bag };
      if (member.charm) bag[member.charm] = (bag[member.charm] || 0) + 1;
      return save({}, { party, bag });
    }
    case 'POST_JOIN':
      return target || id === b.me ? save({ club:target?.club || b.me }) : state;
    case 'POST_TASK': {
      const { play, week, club } = action.payload || {};
      if (!Number.isInteger(index) || index < 0 || index >= clubTasks.length || w.tasks.includes(index) ||
          week !== w.week || club !== w.club || play !== (guardianMove(w,index) + 1) % 3) return state;
      return save({ week:w.week, tasks:[...w.tasks,index] });
    }
    case 'POST_CLAIM': {
      const { goal, week, club } = action.payload || {};
      if (![12,18].includes(goal) || week !== w.week || club !== w.club ||
          !w.tasks.length || w.progress < goal || b.claimed?.[goal] === week) return state;
      const claimed = { ...b.claimed, [goal]: week };
      return save({ claimed }, { bag:{ ...state.bag, knot:(state.bag.knot || 0) + 1 } });
    }
    default: return state;
  }
}
