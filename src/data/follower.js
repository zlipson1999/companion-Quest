// Where the companion stands.
//
// The rule while walking is trivial and lives in the component: it occupies the
// tile the player has just left. No pathfinding, so it can never get stuck and
// can never be somewhere it could not have walked, and a creature exactly one
// step behind is what reads as following.
//
// The case that needs a rule is ARRIVAL — a new map, where the footprint it was
// standing in is in another building. It cannot walk there, so it appears; and
// appearing on the player's own tile renders as one sprite drawn on top of
// another, which reads as a bug rather than as company.

import { isWalkable } from './maps';

// One tile back along the way you are facing.
const BEHIND = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] };

// At an entrance, the space behind can be a wall. Check adjacent walkable
// ground before sharing the player's tile so arrival never stacks two bodies
// when there is room beside them. Every candidate remains one step away.
export function restingSpot(map, px, py, facing) {
  const d = BEHIND[facing || 'down'] || BEHIND.down;
  const candidates = [d, [d[1], -d[0]], [-d[1], d[0]], [-d[0], -d[1]]];
  for (const [dx, dy] of candidates) {
    const x = px + dx;
    const y = py + dy;
    if (isWalkable(map, x, y)) return { x, y };
  }
  return { x: px, y: py };
}
