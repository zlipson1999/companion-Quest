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
