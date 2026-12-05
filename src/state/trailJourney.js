// View-only state for a finite outdoor trail. Accepted distance, exercise
// requirements, rewards, and first-clear ownership remain in their reducers.
export function trailEndpointState(route, progress) {
  if (progress.pin) return 'cleared';
  if (progress.miles < route.miles) return 'walking';
  return progress.reps >= route.reps ? 'keeper-ready' : 'challenge-reps';
}

// Anchor the visible habitat to the entry point of the current encounter
// window. Using the traveller's current position here would make the grass
// retreat on every step instead of becoming a place they can reach.
export function trailEncounterLandmark(routeMiles, startMiles, thresholdMiles) {
  return Math.min(routeMiles, Math.max(0, startMiles + thresholdMiles));
}
