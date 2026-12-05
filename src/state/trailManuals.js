import { HOME_TRAIL_MANUAL, TRAIL_MANUALS, trailManualFor } from '../data/battleMoves';

export function canCollectHomeManual(state) {
  return Boolean(state.party?.length && state.meta.sparDone && state.meta.homeTourDone && !state.meta.trailManualCollected);
}

export function collectHomeManual(state) {
  if (!canCollectHomeManual(state)) return state;
  const id = HOME_TRAIL_MANUAL.itemId;
  return {
    ...state,
    bag: { ...state.bag, [id]: (state.bag[id] || 0) + 1 },
    meta: { ...state.meta, trailManualCollected: true },
    stats: { ...state.stats, itemsCollected: state.stats.itemsCollected + 1 },
  };
}

export function teachTrailMove(state, { itemId, memberIndex, memberId }) {
  const manual = trailManualFor(itemId);
  const member = state.party[memberIndex];
  if (!manual || !member || member.id !== memberId || !(state.bag[itemId] > 0)) return state;
  const taught = member.taughtMoves || [];
  if (taught.includes(manual.move.id)) return state;
  const party = state.party.map((m, index) => index === memberIndex
    ? { ...m, taughtMoves: [...taught, manual.move.id] } : m);
  return { ...state, party, bag: { ...state.bag, [itemId]: state.bag[itemId] - 1 } };
}

// A cleared trail is the proof. Older saves can collect these manuals on
// load and a repeat win or rehydration cannot replace a spent copy.
export function grantKeeperManuals(state) {
  const awarded = state.meta.keeperManuals || {};
  const earned = TRAIL_MANUALS.filter(({ itemId, keeperTrail }) =>
    keeperTrail && state.trails.progress[keeperTrail]?.pin && !awarded[itemId]);
  if (!earned.length) return state;
  const bag = { ...state.bag };
  const keeperManuals = { ...awarded };
  earned.forEach(({ itemId }) => {
    bag[itemId] = (bag[itemId] || 0) + 1;
    keeperManuals[itemId] = true;
  });
  return { ...state, bag, meta: { ...state.meta, keeperManuals } };
}
