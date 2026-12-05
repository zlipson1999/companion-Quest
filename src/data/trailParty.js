// The follower has actual road behind the entrance, even when the accepted
// route starts midway around a bend. Only accepted distance moves the party.
import { finiteTrailPosition } from './finiteTrail.js';

const FOLLOW_GAP = 47;
const ENTRANCE_GAP = 80;
const ENTRANCE_JOIN = 100;
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const facingNorth = (north, south) => {
  const dx = north.x - south.x, dy = north.y - south.y;
  return Math.abs(dx) > Math.abs(dy) * 0.72 ? dx < 0 ? 'left' : 'right' : 'up';
};

function entranceContact(points, behind) {
  for (let i = 1; i < points.length; i += 1) {
    const north = points[i - 1], south = points[i];
    const length = distance(north, south);
    if (behind <= length || i === points.length - 1) {
      const amount = length ? Math.min(1, behind / length) : 0;
      return { x: north.x + (south.x - north.x) * amount,
        y: north.y + (south.y - north.y) * amount, facing: facingNorth(north, south) };
    }
    behind -= length;
  }
  return { ...points[0], facing: 'up' };
}

export function trailFollowingParty(layout, frame) {
  const entrance = layout.map.entrancePoints || [];
  const entranceLength = entrance.reduce((length, point, index) =>
    index ? length + distance(entrance[index - 1], point) : 0, 0);
  const onEntranceRoad = entranceLength >= ENTRANCE_GAP - 1e-6;
  const amount = Math.max(0, 1 - frame.distance / ENTRANCE_JOIN);
  const ease = amount * amount * (3 - 2 * amount);
  const gap = FOLLOW_GAP + (onEntranceRoad ? (ENTRANCE_GAP - FOLLOW_GAP) * ease : 0);
  const behind = gap - frame.distance;
  const follower = onEntranceRoad && behind > 0 ? entranceContact(entrance, behind)
    : finiteTrailPosition(layout, layout.pixelsPerMile ? Math.max(0, frame.distance - gap) / layout.pixelsPerMile : 0);
  // Degenerate short views can still end at the native painting's edge. Keep
  // their bounded entrance stance rather than placing feet outside the map.
  const stance = onEntranceRoad ? 0 : Math.max(0, 1 - Math.pow(Math.min(1, frame.distance / FOLLOW_GAP), 3));
  return {
    player: { x: frame.x - 20 * stance, y: frame.y },
    companion: { x: follower.x + 29 * stance, y: follower.y },
    companionFacing: follower.facing,
  };
}
