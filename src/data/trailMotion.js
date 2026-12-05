// Batches move at a walking pace instead of crossing several turns in one
// fixed-duration tween. The target is still exclusively accepted distance.
export const TRAIL_MAX_WORLD_SPEED = 60;
export const TRAIL_MIN_TWEEN_MS = 500;

export function trailTravelDuration(worldPixels) {
  return Math.max(TRAIL_MIN_TWEEN_MS, Math.max(0, worldPixels) / TRAIL_MAX_WORLD_SPEED * 1000);
}
