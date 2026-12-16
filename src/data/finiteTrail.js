// Accepted miles choose a point on the path actually painted into the map.
// Image, character feet, habitats and camera all use the same image coordinates.
// These numbers are presentation geometry; fitness quotas/rewards do not change.
import { trailSeed } from './trailWorld.js';
import { trailMapGeometryFor } from './trailMapGeometry.js';
import { extendTrailMap } from './trailSections.js';

export const FINITE_TRAIL = Object.freeze({
  worldWidth: 1024, worldHeight: 1536, roadWidth: 76,
  chunk: 128, overscan: 96, roadPitch: 12,
});
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const rounded = (value) => Math.round(value * 10000) / 10000;

export function finiteTrailLayout({ width, height, trailMiles, routeId = 'trail', group }) {
  width = Math.max(1, finite(width, 1));
  height = Math.max(1, finite(height, 1));
  trailMiles = Math.max(0, finite(trailMiles));
  const map = extendTrailMap(trailMapGeometryFor(String(routeId), group), trailMiles, routeId);
  // Uniform scaling preserves the painted terrain's angle and pixel grain.
  // A phone sees a connected section; larger canvases show more of the map.
  const scale = Math.max(width / map.width, height / map.height, Math.min(1, width / 520));
  const viewWorldWidth = width / scale;
  const viewWorldHeight = height / scale;
  const worldLength = map.length;
  return {
    width, height, routeId: String(routeId), trailMiles, group: map.group, map,
    seed: trailSeed(`finite:${routeId}`), worldWidth: map.width, worldHeight: map.height,
    worldLength, pixelsPerMile: trailMiles > 0 ? worldLength / trailMiles : 0,
    roadWidth: FINITE_TRAIL.roadWidth, scaleX: scale, scaleY: scale,
    horizonY: 0, groundHeight: height, viewWorldWidth, viewWorldHeight,
    cameraMinX: 0, cameraMaxX: Math.max(0, map.width - viewWorldWidth),
    cameraMinY: 0, cameraMaxY: Math.max(0, map.height - viewWorldHeight),
    terrainMinY: 0, terrainMaxY: map.height,
  };
}

export function finiteTrailCenterAt(layout, y) {
  const points = layout.map.points;
  y = clamp(finite(y, layout.map.start.y), layout.map.end.y, layout.map.start.y);
  let low = 1, high = points.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (points[middle].y > y) low = middle + 1;
    else high = middle;
  }
  const south = points[low - 1], north = points[low];
  const t = (south.y - y) / Math.max(0.00001, south.y - north.y);
  return south.x + (north.x - south.x) * t;
}

export function finiteTrailTangentAt(layout, y) {
  y = clamp(finite(y, layout.map.start.y), layout.map.end.y, layout.map.start.y);
  const points = layout.map.points;
  let low = 1, high = points.length - 1;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (points[middle].y > y) low = middle + 1;
    else high = middle;
  }
  // Use the segment under the feet. Looking ahead through a sharp bend can
  // turn the sprite before its actual direction of travel has changed.
  const dx = points[low].x - points[low - 1].x;
  const dy = points[low].y - points[low - 1].y;
  const length = Math.hypot(dx, dy);
  return length ? { x: dx / length, y: dy / length } : { x: 0, y: -1 };
}

export function finiteTrailPosition(layout, progressMiles, endpointState) {
  const accepted = progressMiles === Infinity ? layout.trailMiles : finite(progressMiles);
  const miles = endpointState === 'cleared' ? layout.trailMiles : clamp(accepted, 0, layout.trailMiles);
  const fraction = layout.trailMiles > 0 ? miles / layout.trailMiles : 0;
  const distance = fraction * layout.worldLength;
  // Arc length gives bends and bridge decks their fair share of progress.
  // Binary search keeps long routes as cheap to navigate as short ones.
  const { points, distances } = layout.map;
  let segment = 1, high = distances.length - 1;
  while (segment < high) {
    const middle = (segment + high) >>> 1;
    if (distance > distances[middle]) segment = middle + 1;
    else high = middle;
  }
  const from = points[segment - 1], to = points[segment];
  const t = (distance - distances[segment - 1]) / (distances[segment] - distances[segment - 1]);
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const tangent = finiteTrailTangentAt(layout, y);
  const sideFacing = Math.abs(tangent.x) > Math.abs(tangent.y) * 0.72;
  return { miles, fraction, distance, x, y, tangent,
    facing: sideFacing ? (tangent.x < 0 ? 'left' : 'right') : 'up',
    atStart: fraction <= 1e-9, atEnd: layout.trailMiles > 0 && fraction >= 1 - 1e-9 };
}

export function finiteTrailProject(layout, frame, point) {
  return { x: (point.x - frame.cameraX) * layout.scaleX,
    y: (point.y - frame.cameraY) * layout.scaleY };
}

export function finiteTrailWindow(layout, cameraY, overscan = FINITE_TRAIL.overscan) {
  cameraY = clamp(finite(cameraY, layout.cameraMaxY), layout.cameraMinY, layout.cameraMaxY);
  overscan = Math.max(0, finite(overscan));
  const { chunk } = FINITE_TRAIL;
  const start = Math.max(0, Math.floor((cameraY - overscan) / chunk) * chunk);
  const end = Math.min(layout.worldHeight, Math.ceil((cameraY + layout.viewWorldHeight + overscan) / chunk) * chunk);
  return { base: Math.floor(cameraY / chunk) * chunk, start, end, height: end - start,
    firstChunk: Math.floor(start / chunk), lastChunk: Math.ceil(end / chunk) - 1, chunk };
}

export function finiteTrailFrame(layout, progressMiles, endpointState) {
  const party = finiteTrailPosition(layout, progressMiles, endpointState);
  // Soft horizontal tracking leaves the character visibly traversing broad bends.
  // Both axes stop at the painted map edge; the party keeps walking to its cap.
  const cameraX = clamp(party.x - layout.viewWorldWidth / 2, layout.cameraMinX, layout.cameraMaxX);
  const cameraY = clamp(party.y - layout.viewWorldHeight * 0.62, layout.cameraMinY, layout.cameraMaxY);
  const frame = { ...party, party, cameraX, cameraY,
    translateX: -cameraX * layout.scaleX, translateY: -cameraY * layout.scaleY,
    window: finiteTrailWindow(layout, cameraY) };
  return { ...frame, screen: finiteTrailProject(layout, frame, party) };
}

// Useful for route inspection and geometry assertions. Runtime renders the
// unchanged terrain planes, whose walking corridors these points were traced on.
export function finiteTrailRoadPoints(layout, startY = layout.map.end.y, endY = layout.map.start.y, padding = 0) {
  const start = clamp(finite(startY, layout.map.end.y), layout.map.end.y, layout.map.start.y);
  const end = clamp(finite(endY, layout.map.start.y), layout.map.end.y, layout.map.start.y);
  if (end <= start) return [];
  const rows = [start];
  for (let y = (Math.floor(start / FINITE_TRAIL.roadPitch) + 1) * FINITE_TRAIL.roadPitch; y < end; y += FINITE_TRAIL.roadPitch) rows.push(y);
  rows.push(end);
  const half = Math.max(1, layout.roadWidth / 2 + finite(padding));
  return [...rows.map((y) => ({ x: finiteTrailCenterAt(layout, y) - half, y })),
    ...rows.slice().reverse().map((y) => ({ x: finiteTrailCenterAt(layout, y) + half, y }))];
}
export function finiteTrailRoad(layout, startY, endY, padding = 0) {
  const points = finiteTrailRoadPoints(layout, startY, endY, padding);
  return points.length ? 'M ' + points.map(({ x,y }) => `${rounded(x)} ${rounded(y)}`).join(' L ') + ' Z' : '';
}

export function finiteTrailEncounter(layout, encounterAtMiles) {
  if (encounterAtMiles == null || !Number.isFinite(Number(encounterAtMiles))) return null;
  const miles = Number(encounterAtMiles);
  if (miles < 0 || miles > layout.trailMiles) return null;
  const point = finiteTrailPosition(layout, miles);
  const endpoint = point.y <= layout.map.end.y + 80;
  const center = endpoint ? layout.map.end : point;
  return {
    id: `encounter:${layout.routeId}:${Math.round(miles * 1e8)}`,
    miles, endpoint, x: center.x - (endpoint ? 104 : 0), y: center.y + (endpoint ? 26 : 0),
    width: endpoint ? 74 : 94, height: endpoint ? 46 : 58, tangent: point.tangent,
  };
}
