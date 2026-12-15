// The preview and the completion event use the same list for the partner who
// trained. The reducer still owns the save and checks the IDs independently.
import { cardioGymId, gymMoveFor } from '../data/gymMoves';

export function pendingGymMoves(state, gymIds) {
  if (!state.meta?.sunkistChapter) return [];
  const partner = state.party?.[state.activeIndex];
  if (!partner) return [];
  const seen = new Set(partner.gymMoves || []);
  const pending = [];
  for (const gymId of gymIds) {
    const move = gymMoveFor(gymId);
    if (!move || seen.has(move.id)) continue;
    pending.push(move);
    seen.add(move.id);
  }
  return pending;
}

export function learnGymMoves(state, dispatch, completedIds) {
  const gymIds = pendingGymMoves(state, completedIds).map((move) => move.gymId);
  if (gymIds.length) dispatch({ type: 'LEARN_GYM_MOVES', payload: { gymIds } });
}

// Only the recorded blocks count. A partial session can still teach a move,
// even if the player has reached today's XP cap.
export function loggedForgeIds(entry) {
  return entry.blocks.filter(({ sets, amount }) =>
    Number.isInteger(sets) && sets > 0 && Number.isFinite(amount) && amount > 0
  ).map(({ movementId }) => movementId);
}

// completeSession has validated the work, including manual machine records.
// A recovered summary may already have been saved under a different partner.
export function savedCardioIds(state, record) {
  if (!record || record.completion !== 'completed' || state.cardioSessions?.some((row) => row.id === record.id)) return [];
  const id = cardioGymId(record.station);
  return id ? [id] : [];
}
