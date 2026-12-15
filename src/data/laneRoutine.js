import { CLASSIC_PARTNER, SUNKIST_PARTNER } from './rowanSpar';
import { HUB, isWalkable, tileAt, triggerForCode } from './maps';
import { pathToTile } from '../state/worldNavigation';

const STEP_MS = 290;
export const LANE_STEP_INTERVAL_MS = STEP_MS + 40;
const ROUTE = [
  [7, 18, 'pond', 'left'], [7, 17], [7, 16], [8, 16], [9, 16], [10, 16],
  [11, 16], [12, 16], [13, 16], [14, 16, 'herbs', 'up'], [15, 16], [16, 16],
  [16, 15], [17, 15], [18, 15], [18, 16, 'fountain', 'left'], [18, 17],
  [18, 18], [17, 18], [16, 18], [16, 19], [16, 20], [16, 21], [15, 21],
  [14, 21], [13, 21], [12, 21], [11, 21], [10, 21], [9, 21], [8, 21],
  [8, 20], [8, 19], [7, 19],
];

const stopsFor = (name) => ({
  pond: { pause: 4100, text: `${name} likes the reeds here. I usually let him pick where we stop.` },
  herbs: { pause: 2200, text: `We take the long way past the herbs. ${name} has to sniff every planter.` },
  fountain: { pause: 3200, text: `We stop at the fountain after a walk. ${name} could listen to it all afternoon.` },
});

const tile = ([x, y]) => ({ x, y });
export const sameLaneTile = (a, b) => a.x === b.x && a.y === b.y;
export const laneDistance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const besideLaneActor = (player, actor) => laneDistance(player, actor) === 1;

export function laneFacing(from, to) {
  if (from.x !== to.x) return to.x > from.x ? 'right' : 'left';
  return to.y > from.y ? 'down' : 'up';
}

function lanePair(partner, at, behind, facing, partnerFacing) {
  return [
    { ...at, id: 'rowan', name: 'Rowan', kind: 'rowan', facing, stepMs: STEP_MS },
    { ...behind, id: partner.id, name: partner.name, spriteKey: partner.sprite, facing: partnerFacing, stepMs: STEP_MS },
  ];
}

function buildLaneRoutine(partner) {
  const stops = stopsFor(partner.name);
  return ROUTE.map(([x, y, stop, look], i) => {
    const before = tile(ROUTE[(i + ROUTE.length - 1) % ROUTE.length]);
    const earlier = tile(ROUTE[(i + ROUTE.length - 2) % ROUTE.length]);
    const at = { x, y };
    return {
      pause: stops[stop]?.pause || LANE_STEP_INTERVAL_MS,
      text: stops[stop]?.text || 'We’re making a loop from the pond to the garden. Come say hi at the next stop.',
      actors: lanePair(partner, at, before, look || laneFacing(before, at), look || laneFacing(earlier, before)),
    };
  });
}

export const LANE_ROUTINE = buildLaneRoutine(CLASSIC_PARTNER);
export const SUNKIST_ROUTINE = buildLaneRoutine(SUNKIST_PARTNER);

const TOUR_START = { x: 6, y: 10 };
const tourStops = (name) => [
  { at: { x: 9, y: 15 }, look: 'left', label: 'Wellness Board',
    text: 'Check the Wellness Board when you’re wondering what to do. It shows your activity and where to find things around town.' },
  { at: { x: 7, y: 18 }, look: 'up', label: 'Pond Bench',
    text: `${name} and I sit here after a busy day. Use the bench if you want a quiet break with your companion.` },
  { at: { x: 9, y: 20 }, via: [{ x: 7, y: 19 }], look: 'left', label: 'Pond Tap',
    text: 'The pond tap is where you can log the water you drank. I usually stop here after a walk.' },
  { at: { x: 8, y: 23 }, look: 'left', label: 'Stretch Green',
    text: 'The rail at Stretch Green starts an easy three-minute warm-up. Try it when you’re getting ready to head out.' },
  { at: { x: 18, y: 16 }, via: [{ x: 16, y: 15 }, { x: 18, y: 15 }], look: 'left', label: 'Garden Fountain',
    text: 'Here’s the garden. You can listen to the fountain or take a quiet break on the bench by the flowers.' },
  { at: HUB.anchors.fromCottage, look: 'up', label: 'Garden Cottage',
    text: 'This is home for us. If you feel like a run, take the trail through the north gate. Tap Start Run when you’re ready. See you out there!' },
];
const STEP_OFFSETS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

function buildLaneTour(partner) {
  const name = partner.name;
  let at = TOUR_START;
  let behind = { x: 6, y: 11 };
  const frames = [{
    actors: lanePair(partner, at, behind, 'left', 'up'), label: 'Home',
    text: `Good morning! Remember ${name} from our spar? We’re about to make our rounds. Come with us and I’ll show you what you can do around town.`,
  }];
  for (const stop of tourStops(name)) {
    for (const waypoint of [...(stop.via || []), stop.at]) {
      for (const dir of pathToTile(HUB, at, waypoint)) {
        const [dx, dy] = STEP_OFFSETS[dir];
        const next = { x: at.x + dx, y: at.y + dy };
        frames.push({ actors: lanePair(partner, next, at, dir, laneFacing(behind, at)) });
        behind = at;
        at = next;
      }
    }
    frames[frames.length - 1] = { actors: lanePair(partner, at, behind, stop.look, stop.look), label: stop.label, text: stop.text };
  }
  const [rowan, companion] = lanePair(partner, HUB.anchors.cottageDoor, at, 'up', laneFacing(behind, at));
  frames.push({ actors: [{ ...rowan, entering: true }, companion], leaving: true },
    { actors: [{ ...companion, ...HUB.anchors.cottageDoor, facing: 'up', entering: true }], leaving: true }, { actors: [] });
  return frames;
}

export const LANE_TOUR = buildLaneTour(CLASSIC_PARTNER);
export const SUNKIST_TOUR = buildLaneTour(SUNKIST_PARTNER);

// A pedestrian makes room as the player approaches, without changing the
// underlying walkable grid or breaking an automatic route to a town station.
export function laneYield(map, actors, player, next, routeActors) {
  const actor = actors.find((item) => sameLaneTile(item, next));
  if (!actor) return actors;
  const routeTile = routeActors.find((item) => item.id === actor.id);
  const candidates = [
    { x: next.x + (next.y - player.y), y: next.y + (player.x - next.x) },
    { x: next.x - (next.y - player.y), y: next.y - (player.x - next.x) },
    { x: next.x + (next.x - player.x), y: next.y + (next.y - player.y) },
  ];
  const open = candidates.find((p) => (besideLaneActor(p, routeTile) || sameLaneTile(p, routeTile))
    && isWalkable(map, p.x, p.y) && !triggerForCode(tileAt(map, p.x, p.y))
    && !actors.some((item) => sameLaneTile(item, p)));
  if (!open) return null;
  return actors.map((item) => item === actor ? { ...item, ...open, facing: laneFacing(item, open) } : item);
}
