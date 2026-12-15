import { trainMove, PATHS } from './combatArts';
import { levelFromXp } from '../state/leveling';
import { GYM_MOVES, normalizeGymMoves } from './gymMoves';
// A signature belongs to the family across all three forms. Shared exercises
// round out the move list and use their original training-log identifiers.
import { familyOf, getCreature } from './creatures';
import { EXERCISES, LEARNSET, decorateMove } from './exercises';
import { getMovement } from './movements';
import { getRoute, ROUTE_ORDER } from './routes';

const FAMILY_SIGNATURES = {
  sproutle: ['Root Reach', 'birddog', 8],
  emberkit: ['Ember Press', 'wallpushup', 10],
  dewbble: ['Ripple Step', 'standingkneeraise', 12],
  pebblepup: ['Paw Rise', 'calfraise', 12],
  wispurr: ['Wisp Lift', 'superman', 8],
  sporelet: ['Spore Lift', 'hipbridge', 10],
  spinseed: ['Seed Spiral', 'russiantwist', 10],
  bramblet: ['Bramble Brace', 'sumosquat', 10],
  lanternbud: ['Lantern Lift', 'calfraise', 12],
  rubblet: ['Rubble Rise', 'sittostand', 10],
  chockit: ['Chock Press', 'wallpushup', 10],
  facetel: ['Facet Set', 'sumosquat', 10],
  whistlet: ['Whistle Step', 'standingkneeraise', 12],
  kitefin: ['Kite Reach', 'birddog', 8],
  loftburr: ['Burr Lift', 'calfraise', 12],
  fernap: ['Fern Unfurl', 'hipbridge', 10],
  dapple: ['Dapple Turn', 'russiantwist', 10],
  stillcup: ['Still Rise', 'sittostand', 10],
};

const TYPE_SIGNATURES = {
  grove: ['Reach', 'birddog', 8],
  stone: ['Rise', 'sumosquat', 10],
  wind: ['Lift', 'calfraise', 12],
  rest: ['Unfurl', 'hipbridge', 10],
  tide: ['Step', 'standingkneeraise', 12],
  ember: ['Press', 'wallpushup', 10],
};

function movementMove(id, name, movementId, target, power) {
  const movement = getMovement(movementId);
  if (!movement || movement.unit !== 'reps') {
    throw new Error(`Battle move ${id} needs a repetition-based movement`);
  }
  return {
    id, name, movementId, target, power, kind: 'reps',
    exercise: movement.name, blurb: movement.cues[0],
  };
}

export const TRAIL_MANUALS = [
  { itemId: 'manual-switchback', name: 'Switchback Manual',
    move: movementMove('switchback', 'Switchback Step', 'lunge', 10, 21) },
  { itemId: 'manual-anchor', name: 'Anchor Manual', keeperTrail: 'cairn',
    move: movementMove('anchor', 'Anchor Reach', 'deadbug', 10, 21) },
  { itemId: 'manual-ridge', name: 'Ridge Manual', keeperTrail: 'rill',
    move: movementMove('ridge', 'Ridge Lift', 'legraise', 12, 21) },
];

export const HOME_TRAIL_MANUAL = TRAIL_MANUALS[0];

export function trailManualFor(itemId) {
  return TRAIL_MANUALS.find((manual) => manual.itemId === itemId);
}

export function normalizeTaughtMoves(raw) {
  return TRAIL_MANUALS.filter(({ move }) => Array.isArray(raw) && raw.includes(move.id))
    .map(({ move }) => move.id);
}

function signatureFor(companion) {
  const root = getCreature(familyOf(companion.id)[0]) || companion.creature;
  const [suffix, movementId, target] = TYPE_SIGNATURES[root.type] || TYPE_SIGNATURES.grove;
  const [name, exerciseId, reps] = FAMILY_SIGNATURES[root.id]
    || [`${root.name} ${suffix}`, movementId, target];
  return movementMove(`signature-${root.id}`, name, exerciseId, reps, 20);
}

export function battleMoveRound(value) {
  return Number.isSafeInteger(value) && value >= 0 && value < Number.MAX_SAFE_INTEGER ? value : 0;
}

export function trailBattleDifficulty(routeId, miles) {
  const index = ROUTE_ORDER.indexOf(routeId);
  if (index < 0) return { extraReps: 0, resolveMult: 1, counterBonus: 0 };
  const progress = Math.min(1, Math.max(0, (miles || 0) / getRoute(routeId).miles));
  const rank = (index + progress) / ROUTE_ORDER.length;
  return {
    extraReps: Math.floor(rank * 4.01),
    resolveMult: 1 + rank * 0.4,
    counterBonus: Math.floor(rank * 3.01),
  };
}

export function battleMovesFor(companion, round, { sparIntro = false, extraReps = 0 } = {}) {
  if (sparIntro) return [decorateMove(EXERCISES.pushups, 1)];

  const signature = signatureFor(companion);
  const reps = LEARNSET.filter(({ id, atLevel }) => companion.level >= atLevel && EXERCISES[id].kind === 'reps')
    .map(({ id }) => EXERCISES[id]);
  const taught = TRAIL_MANUALS.filter(({ move }) => companion.taughtMoves?.includes(move.id))
    .map(({ move }) => move);
  const taughtMove = taught.length ? taught[round % taught.length] : null;
  const first = round % reps.length;
  const fourth = taughtMove || reps[(first + 1) % reps.length];
  return [signature, reps[first], EXERCISES.plank, fourth]
    .map((move) => decorateMove(move, companion.creature.stage, extraReps));
}

// The journal and battles both accept saved members or the decorated party view.
const levelOf = (m) => m.level || levelFromXp(m.xp || 0);

export function decorateBattleMove(move, member, { extraReps = 0 } = {}) {
  const levels = Math.max(0, levelOf(member) - 1);
  const stage = (member.creature || getCreature(member.id))?.stage || 1;
  const result = decorateMove(move, stage, extraReps + Math.min(10, levels));
  return trainMove({ ...result, power: result.power + levels * 2, blurb: move.gymId ? move.blurb : result.blurb }, member);
}

export function learnedMovesFor(member, options) {
  if (!member) return [];
  const level = levelOf(member);
  const learned = [{ ...signatureFor(member), source: 'signature', sourceLabel: 'Family signature' }];
  for (const { id, atLevel } of LEARNSET) {
    if (atLevel <= level) learned.push({ ...EXERCISES[id], source: 'level', sourceLabel: 'Level ' + atLevel });
  }
  for (const { move, name } of TRAIL_MANUALS) {
    if (member.taughtMoves?.includes(move.id)) learned.push({ ...move, source: 'manual', sourceLabel: name });
  }
  const path = PATHS[member.growthPath];
  if (path) {
    const signature = signatureFor(member);
    learned.push({ ...signature, id: 'path-' + member.growthPath, name: path.move, power: 26,
      source: 'signature', sourceLabel: path.name + ' evolution' });
  }
  const gymIds = new Set(normalizeGymMoves(member.gymMoves));
  for (const move of GYM_MOVES) {
    if (gymIds.has(move.id)) learned.push({ ...move, source: 'gym', sourceLabel: move.gymName });
  }
  return learned.map((move) => decorateBattleMove(move, member, options));
}

// A reproducible shuffle keeps previews, saves and confirmed hands in sync.
function shuffle(ids, seed) {
  let hash = 2166136261;
  for (const c of seed) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  const copy = ids.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    hash ^= hash << 13; hash ^= hash >>> 17; hash ^= hash << 5;
    const j = (hash >>> 0) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function moveRotation(member, options) {
  const moves = learnedMovesFor(member, options);
  const byId = new Map(moves.map((m) => [m.id, m]));
  const kept = [...new Set(Array.isArray(member.moveQueue) ? member.moveQueue : [])]
    .filter((id) => byId.has(id));
  const known = new Set(kept);
  const added = moves.filter((move) => !known.has(move.id));
  // Make new lessons playable immediately, including before the first fight.
  const fresh = shuffle(added.map((m) => m.id), member.baseId || member.id);
  const lesson = (id) => ['gym', 'manual'].includes(byId.get(id).source);
  const queue = [...fresh.filter(lesson), ...fresh.filter((id) => !lesson(id)), ...kept];
  const offset = kept.length === queue.length ? battleMoveRound(member.moveOffset) % queue.length : 0;
  return { queue, offset, hand: queue.slice(0, 4).map((id) => byId.get(id)) };
}

export function nextBattleMoves(member, options) {
  return member ? moveRotation(member, options).hand : [];
}

export function advanceMoveHand(member, offered) {
  const { queue, offset, hand } = moveRotation(member);
  if (!Array.isArray(offered) || hand.length !== offered.length ||
      hand.some((move, i) => move.id !== offered[i])) return member;
  // Rotate all four choices. Only remix after a whole number of complete
  // passes so exposure is exactly equal even for pools not divisible by 4.
  const moveOffset = (offset + hand.length) % queue.length;
  const turn = battleMoveRound(member.moveTurn) + 1;
  let moveQueue = [...queue.slice(hand.length), ...offered];
  if (!moveOffset) {
    const seed = (member.baseId || member.id) + '/' + turn;
    const other = shuffle(queue.slice(hand.length), seed);
    const next = [...other, ...shuffle(offered, seed + '/last')];
    moveQueue = [...shuffle(next.slice(0, 4), seed + '/first'), ...shuffle(next.slice(4), seed + '/rest')];
  }
  return { ...member, moveQueue, moveOffset, moveTurn: turn };
}
