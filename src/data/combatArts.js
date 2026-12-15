// Combat is resolved once from the same plan that the player previews.
import { getMovement } from './movements';

export const RANKS = [
  ['Bronze', 0, 'The move’s own effect'],
  ['Silver', 3, 'Two more damage'],
  ['Gold', 7, 'A second effect on every hit'],
  ['Diamond', 12, 'A ring of sparks on impact'],
  ['Master', 20, 'A signature finish on a winning hit'],
];

export const PACES = [
  ['regular', 'Full', 'Use the listed exercise and full target.'],
  ['light', 'Short', 'Keep the exercise and halve the reps or time, rounded up.'],
  ['adapt', 'Your move', 'Choose your own movement, seated or standing. Count up to five reps.'],
];

export const PATHS = {
  power: { name: 'Force', hound: 'Bouldog', move: 'Summit Break', tint: '#ffac66', effect: 'Deals 5 more damage per hit.' },
  guard: { name: 'Guardian', hound: 'Mossward', move: 'Shelter Song', tint: '#87dfc5', effect: 'Blocks 3 damage from counters.' },
  swift: { name: 'Runner', hound: 'Fellstride', move: 'Wind Sprint', tint: '#9fc8ff', effect: 'Dodges every third counter on attacks.' },
};

export const ARTS = {
  Strength: ['Crack', 'Breaks guard for +5 on the next hit.', '#ffad74'],
  Endurance: ['Charge', 'Stores 2 energy. At 3, release +10 on your next hit.', '#ffd877'],
  Agility: ['Step', 'Cuts the counter in half. A focused step dodges it.', '#95d8ff'],
  Core: ['Guard', 'Blocks 7 now, then 4 on the next attack.', '#91e7ca'],
  Mobility: ['Renew', 'Restores 8 Resolve and clears fatigue.', '#bef597'],
  Explosive: ['Burst', '25% chance of a critical hit. Focus guarantees it. A regular hit costs 3 power next turn.', '#ffaeae'],
  Signature: ['Focus', 'Aims the next attack for +3 and primes Step or Burst.', '#ffe698'],
};

const FIXED = {
  pushups: 'Strength', squats: 'Strength', plank: 'Core', jacks: 'Endurance',
  lunges: 'Agility', highknees: 'Agility', burpees: 'Explosive', situps: 'Core',
  'gym-bblunge': 'Agility', 'gym-jumpingjack': 'Endurance', 'gym-wallsit': 'Core',
};

export function styleFor(move) {
  if (move.id.startsWith('signature-') || move.id.startsWith('path-')) return 'Signature';
  if (FIXED[move.id]) return FIXED[move.id];
  const id = move.gymId || move.movementId || move.id;
  if (/jump|burpee|pogo|slam|clean|snatch|swing|boxhop|clap|splitjack/.test(id)) return 'Explosive';
  if (/lunge|step|shuffle|dash|skater|carioca|shuttle|kneeraise|kick/.test(id)) return 'Agility';
  const pattern = getMovement(id)?.pattern;
  if (pattern === 'mobility') return 'Mobility';
  if (pattern === 'brace') return 'Core';
  if (pattern === 'carry' || pattern === 'condition') return 'Endurance';
  return move.kind === 'hold' ? 'Core' : 'Strength';
}

export function mastery(member, id) {
  const raw = member?.moveUses?.[id];
  const count = Number.isSafeInteger(raw) && raw > 0 ? raw : 0;
  const rank = RANKS.filter(([, n]) => n <= count).length - 1;
  return { count, rank, name: RANKS[rank][0], next: RANKS[rank + 1]?.[1] };
}

export function trainMove(move, member) {
  const skill = mastery(member, move.id);
  const art = styleFor(move);
  const power = move.power + (skill.rank > 0 ? 2 : 0) + (member.growthPath === 'power' ? 5 : 0);
  const result = { ...move, art, skill, power, fullTarget: move.target, fullKind: move.kind };
  if (member.movePace === 'adapt') return {
    ...result, kind: 'reps', movementId: 'Adapted movement', exercise: 'Your movement',
    target: Math.min(5, move.target), blurb: 'Use your own movement. Confirm only the reps you completed.',
  };
  if (member.movePace === 'light') {
    const target = Math.ceil(move.target / 2);
    return { ...result, target, blurb: move.gymId ? move.blurb : 'Short target. You earn full move progress.' };
  }
  return result;
}

export const FRESH_TACTICS = { energy: 0, guard: 0, opening: 0, focus: false, fatigue: false, turn: 0 };
const GOLD = {
  Strength: 'Block 3', Endurance: 'Heal 4', Agility: '+1 energy', Core: 'Heal 3',
  Mobility: 'Gain focus', Explosive: 'Break guard', Signature: '+1 energy',
};

// The current posture is per companion, per battle. The next opponent
// always starts fresh. Chance is sampled by the battle only on confirmation.
export function attackPlan(move, member, stance = FRESH_TACTICS, criticalRoll = 1) {
  const { art, skill } = move;
  const gold = skill.rank >= 2;
  const is = (key) => art === key;
  const charged = stance.energy >= 3;
  const critical = is('Explosive') && (stance.focus || criticalRoll < 0.25);
  const bonus = stance.opening + (stance.focus ? 3 : 0) + (charged ? 10 : 0)
    + (critical ? Math.round(move.power / 2) : 0) - (stance.fatigue && !is('Mobility') ? 3 : 0);
  const turn = stance.turn + 1;
  const dodge = (is('Agility') && stance.focus) || (member.growthPath === 'swift' && turn % 3 === 0);
  const block = stance.guard + (is('Core') ? 7 : 0) + (member.growthPath === 'guard' ? 3 : 0)
    + (gold && is('Strength') ? 3 : 0);
  const heal = is('Mobility') ? 8 : gold && is('Endurance') ? 4 : gold && is('Core') ? 3 : 0;
  const stored = (charged ? 0 : stance.energy) + (is('Endurance') ? 2 : 0)
    + (gold && (is('Signature') || is('Agility')) ? 1 : 0);
  const next = {
    energy: Math.min(3, stored), guard: is('Core') ? 4 : 0,
    opening: is('Strength') || (gold && is('Explosive')) ? 5 : 0,
    focus: is('Signature') || (gold && is('Mobility')),
    fatigue: is('Explosive') && !critical, turn,
  };
  const description = ARTS[art][1] + (gold ? ' Gold bonus · ' + GOLD[art] + '.' : '');
  return { bonus, critical, dodge, block, heal, next, description,
    evade: is('Agility'), burstChance: is('Explosive') && !stance.focus };
}

export function counterAfter(plan, incoming) {
  if (!plan || !incoming) return incoming;
  if (plan.dodge) return 0;
  return Math.max(0, Math.ceil(incoming * (plan.evade ? 0.5 : 1)) - plan.block);
}

export function stanceText(stance) {
  return [
    stance.focus && 'Focused', stance.opening && '+5 on hit',
    stance.guard && 'Guard 4', stance.energy === 3 ? 'Charged +10' : stance.energy && ('Energy ' + stance.energy + '/3'),
    stance.fatigue && 'Fatigue −3',
  ].filter(Boolean).join(' · ');
}
