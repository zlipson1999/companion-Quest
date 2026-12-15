import { advanceMoveHand, battleMoveRound, moveRotation } from '../data/battleMoves';
import { gymMoveFor, normalizeGymMoves } from '../data/gymMoves';

export function restoreMoves(save) {
  if (!save.meta?.sunkistChapter || !save.meta.practice) return save;
  const party = save.party.map((member) => {
    const m = { ...member, gymMoves: normalizeGymMoves(member.gymMoves), moveTurn: battleMoveRound(member.moveTurn) };
    const { queue, offset } = moveRotation(m);
    return { ...m, moveQueue: queue, moveOffset: offset };
  });
  const gymLibrary = normalizeGymMoves([...normalizeGymMoves(save.meta.gymLibrary), ...party.flatMap((m) => m.gymMoves)]);
  return { ...save, party, meta: { ...save.meta, gymLibrary } };
}

export function moveLearningReducer(state, { type, payload = {} }) {
  if (!state.meta.sunkistChapter || !state.meta.practice) return state;
  const training = type === 'LEARN_GYM_MOVES';
  const index = training ? state.activeIndex : payload.memberIndex;
  const member = state.party[index];
  if (!Number.isInteger(index) || !member || (!training && member.id !== payload.memberId)) return state;
  const update = (next, meta = state.meta) => ({
    ...state, meta, party: state.party.map((m, i) => i === index ? next : m),
  });
  if (type === 'ADVANCE_MOVE_HAND') {
    if (index !== state.activeIndex) return state;
    const next = advanceMoveHand(member, payload.offered);
    return next === member ? state : update(next);
  }

  const library = normalizeGymMoves(state.meta.gymLibrary);
  let ids;
  if (training && Array.isArray(payload.gymIds)) {
    ids = normalizeGymMoves(payload.gymIds.map((gymId) => gymMoveFor(gymId)?.id));
  } else if (type === 'TEACH_GYM_MOVE' && library.includes(payload.moveId)) {
    ids = [payload.moveId];
  } else return state;
  const known = normalizeGymMoves(member.gymMoves);
  const newIds = ids.filter((id) => !known.includes(id));
  if (!newIds.length) return state;
  // Keep the pending order. New lessons join at the front next time it is read.
  const next = { ...member, gymMoves: [...known, ...newIds], moveQueue: moveRotation(member).queue, moveOffset: 0 };
  return update(next, {
    ...state.meta, gymLibrary: normalizeGymMoves([...library, ...newIds]),
    lastGymLesson: { memberId: member.id, moveIds: newIds },
  });
}
