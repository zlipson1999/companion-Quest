// Final challenges inhabit the same finite destination as the journey. The
// last walking camera and all four arrival contacts carry into the challenge
// unchanged; the battle controls live outside that landscape.
import { TRAIL_MAP_GEOMETRY, TRAIL_MAP_GROUPS } from './trailMapGeometry.js';
import { finiteTrailLayout, finiteTrailFrame, finiteTrailProject } from './finiteTrail.js';
import { trailActorMetrics, trailDestinationContacts } from './trailDestination.js';
import { trailRenderFrame } from './trailRendering.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const positive = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback;

export function trailClearingContains(floor, candidate) {
  let inside = false;
  for (let i = 0, j = floor.length - 1; i < floor.length; j = i++) {
    const a = floor[i], b = floor[j];
    if ((a.y > candidate.y) !== (b.y > candidate.y)
      && candidate.x < (b.x - a.x) * (candidate.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function trailClearingBattleFrame({ width, height, routeId = 'maple', group, trailMiles = 1.5, renderOptions } = {}) {
  width = positive(width, 1); height = positive(height, 1);
  const resolved = group === routeId && TRAIL_MAP_GROUPS[routeId] ? TRAIL_MAP_GROUPS[routeId]
    : TRAIL_MAP_GEOMETRY[group] ? group : TRAIL_MAP_GROUPS[group]
    || TRAIL_MAP_GROUPS[routeId] || (TRAIL_MAP_GEOMETRY[routeId] ? routeId : 'forest');
  const layout = finiteTrailLayout({ width, height, routeId, group: resolved, trailMiles });
  const frame = trailRenderFrame(layout, finiteTrailFrame(layout, trailMiles, 'cleared'), renderOptions);
  const { map } = layout;
  const contacts = trailDestinationContacts(map);
  const { humanWidth, humanHeight, companionSize } = trailActorMetrics(layout);
  const floor = contacts.floor;
  const sourceActors = { player: contacts.player, ally: contacts.companion,
    enemy: contacts.opponent, keeper: contacts.keeper };
  const project = (point) => finiteTrailProject(layout, frame, point);
  const scale = layout.scaleX;
  const left = frame.translateX, top = frame.translateY;
  const lunge = (from, to) => {
    let amount = 0.1;
    let destination = { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount };
    while (amount > 0.001 && !trailClearingContains(floor, destination)) {
      amount /= 2;
      destination = { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount };
    }
    return { x: clamp((destination.x - from.x) * scale, -10, 10),
      y: clamp((destination.y - from.y) * scale, -5, 5) };
  };
  const actor = (key, size, toward) => {
    const point = project(sourceActors[key]);
    return { x: point.x, feet: point.y, size, source: sourceActors[key],
      shadowWidth: size * 0.7,
      lunge: toward ? lunge(sourceActors[key], sourceActors[toward]) : { x: 0, y: 0 } };
  };
  const screenFloor = floor.map(project);
  return {
    kind: 'trail-clearing', width, height, routeId, group: map.group, mirror: map.mirror,
    // The ground renderer receives the same layout/frame objects that the
    // final walking frame uses. No new crop, zoom, backdrop or contact exists.
    trailLayout: layout, trailFrame: frame,
    mapEndpoint: map.end, sourceSize: { width: map.width, height: 1536 },
    sourceFloor: floor, sourceActors, floor: screenFloor,
    projection: { left, top, scale },
    image: { position: 'absolute', left, top, width: map.width * scale, height: 1536 * scale,
      transform: [{ scaleX: map.mirror ? -1 : 1 }] },
    sourceBounds: { x: frame.cameraX, y: frame.cameraY,
      width: layout.viewWorldWidth, height: layout.viewWorldHeight },
    vistaHeight: clamp(Math.min(...screenFloor.map(({ y }) => y)), 0, height),
    ally: actor('ally', companionSize, 'enemy'), enemy: actor('enemy', companionSize, 'ally'),
    keeper: { ...actor('keeper', humanWidth), height: humanHeight, shadowWidth: humanWidth * 0.8 },
    player: { ...actor('player', humanWidth), height: humanHeight, shadowWidth: humanWidth * 0.94,
      facing: map.mirror ? 'left' : 'right' },
  };
}
