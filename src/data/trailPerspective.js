// One direction convention for the whole trail: travel grows toward the
// destination, and depth is the remaining distance ahead of the camera.
// A point getting closer must move down/outward and grow on screen.
import { sceneCoverFrame } from './sceneFrame';

export function trailVanishingPoint(art, width, height, group = 'forest') {
  const frame = sceneCoverFrame(art, { width, height }, 0.86);
  const crop = art.frame || [0, 0, art.width, art.height];
  const sourceHeight = (art.sheet || [art.width, art.height])[1];
  const sourceY = crop[1] + crop[3] * (group === 'forest' ? 0.70 : 0.57);
  const y = frame ? frame.top + sourceY * frame.height / sourceHeight : height * 0.68;
  return { x: width * 0.5, y: Math.max(height * 0.28, Math.min(height * 0.72, y)) };
}

export function trailPerspective(width, height, horizonY = height * 0.69) {
  const range = Math.max(540, height * 1.5 + 120);
  const depths = [-0.24, -0.08, 0, 0.12, 0.28, 0.5, 0.72, 0.9, 1, 1.12].map((part) => part * range);
  const scale = depths.map((depth) => Math.max(0, 1 - depth / range) ** 2);
  return {
    range, depths, scale,
    y: scale.map((amount) => horizonY + (height * 1.22 - horizonY) * amount),
    halfWidth: width * 0.68,
    opacity: [0, 1, 1, 1, 1, 0.9, 0.55, 0.16, 0, 0],
  };
}

// At first the party advances visibly up the path. The camera then follows
// from behind. Accumulated travel owns this lead, so a pause cannot snap the
// party back to its starting mark or play a backwards zoom.
export function trailPartyLead(height) {
  return { distance: [0, 40, 92], y: [0, -height * 0.034, -height * 0.075], scale: [1, 0.965, 0.92] };
}

// These coordinates belong to the world, not a looping strip. The same stones
// survive window changes while new ground enters beyond the vanishing point.
export function trailGroundPatches(start, length, seed) {
  const result = [];
  const first = Math.floor(start / 84);
  const last = Math.ceil((start + length) / 84);
  for (let row = first; row <= last; row += 1) {
    const sample = (Math.imul(row + 7919, 2654435761) ^ seed) >>> 0;
    result.push({ id: `ground:${row}`, y: row * 84, lateral: ((sample % 101) / 100 - 0.5) * 1.18, variant: sample % 3 });
  }
  return result;
}
