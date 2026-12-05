// Waiting challengers belong to the painted destination, not to the viewport
// or the completion state. These contacts are also used by the final battle.
import { TRAIL_CLEARING_GEOMETRY } from './trailClearingGeometry.js';
import { finiteTrailProject } from './finiteTrail.js';

export const TRAIL_ARRIVAL_DISTANCE = 80;

// Arrival and its challenge keep the same bodies at the same scale. The
// compact human footprint is 1.5 high for every authored overworld kit.
export function trailActorMetrics(layout) {
  const humanHeight = Math.min(52, Math.max(24, 64 * layout.scaleX), layout.groundHeight * 0.25);
  return { humanHeight, humanWidth: humanHeight / 1.5, companionSize: humanHeight * 0.76 };
}

// The arriving pair stands on the open side of each particular clearing.
// These are separate feet on its annotated floor, with room for the waiting
// companion and Keeper on the opposite side and the approach between them.
const ARRIVAL_PARTY = Object.freeze({
  forest: { player: [416,421], companion: [468,424] },
  'deep-forest': { player: [445,439], companion: [494,449] },
  meadow: { player: [395,427], companion: [455,432] },
  coast: { player: [420,441], companion: [475,446] },
  arid: { player: [395,434], companion: [455,438] },
  snow: { player: [416,432], companion: [472,433] },
  wetland: { player: [412,455], companion: [470,461] },
  rocky: { player: [413,425], companion: [470,431] },
  orchard: { player: [427,426], companion: [482,426] },
  alpine: { player: [427,484], companion: [481,487] },
  mangrove: { player: [414,432], companion: [474,442] },
  volcanic: { player: [397,412], companion: [461,424] },
  geothermal: { player: [400,423], companion: [456,430] },
  petrified: { player: [409,442], companion: [472,449] },
  moonstone: { player: [416,437], companion: [477,447] },
  'ice-cavern': { player: [427,437], companion: [486,445] },
});

// The final section retains its original painted coordinate system. Keep
// orientation here so every actor and its shadow share the same world contact.
export function trailDestinationPoint(map, [x, y]) {
  return { x: map.mirror ? map.width - x : x, y };
}

export function trailDestinationContacts(map) {
  const clearing = TRAIL_CLEARING_GEOMETRY[map.group] || TRAIL_CLEARING_GEOMETRY.forest;
  const arrival = ARRIVAL_PARTY[map.group] || ARRIVAL_PARTY.forest;
  const point = (value) => trailDestinationPoint(map, value);
  return {
    floor: clearing.floor.map(point),
    player: point(arrival.player), companion: point(arrival.companion),
    opponent: point(clearing.enemy), keeper: point(clearing.keeper),
  };
}

const clamp = (value) => Math.max(0, Math.min(1, value));
const toward = (from, to, amount) => ({ x: from.x + (to.x - from.x) * amount,
  y: from.y + (to.y - from.y) * amount });
const facingToward = (from, to, fallback) => {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 1) return fallback;
  return Math.abs(dx) > Math.abs(dy) * 0.72 ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down';
};

export function trailArrivalParty(layout, frame, player, companion, followerFacing = frame.facing) {
  const contacts = trailDestinationContacts(layout.map);
  const remaining = Math.max(0, layout.worldLength - frame.distance);
  const amount = clamp(1 - remaining / TRAIL_ARRIVAL_DISTANCE);
  const mix = amount * amount * (3 - 2 * amount);
  const playerPoint = toward(player, contacts.player, mix);
  const companionPoint = toward(companion, contacts.companion, mix);
  const atEnd = frame.atEnd;
  const waitingFacing = layout.map.mirror ? 'left' : 'right';
  return {
    mix, player: playerPoint, companion: companionPoint,
    playerFacing: atEnd ? waitingFacing : mix ? facingToward(player, contacts.player, frame.facing) : frame.facing,
    companionFacing: atEnd ? waitingFacing : mix ? facingToward(companion, contacts.companion, followerFacing) : followerFacing,
  };
}

export function trailWaitingPair(layout, frame) {
  const contacts = trailDestinationContacts(layout.map);
  return {
    keeper: { source: contacts.keeper, ...finiteTrailProject(layout, frame, contacts.keeper) },
    companion: { source: contacts.opponent, ...finiteTrailProject(layout, frame, contacts.opponent) },
  };
}
