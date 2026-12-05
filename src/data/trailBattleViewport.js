// A finale keeps the measured trail pane in place. Only its journal controls
// change. After a resize it remains responsive without stretching the ground.
const positive = (value, fallback) => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : fallback;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function trailBattleViewport(width, height, captured = {}) {
  width = positive(width, captured.frameWidth || 390);
  height = positive(height, captured.frameHeight || 780);
  const sameBounds = Math.abs(width - positive(captured.frameWidth, -1)) < 0.5
    && Math.abs(height - positive(captured.frameHeight, -1)) < 0.5
    && typeof captured.landscape === 'boolean';
  // Safe areas and the practice banner reduce the measured frame height; they
  // must not reinterpret the orientation that the route just used.
  const landscape = sameBounds ? captured.landscape : width >= 620 && width > height * 1.45;
  const exact = sameBounds;
  const headerHeight = exact ? positive(captured.headerHeight, landscape ? 52 : 108)
    : Math.min(height * 0.3, landscape === captured.landscape
      ? positive(captured.headerHeight, landscape ? 52 : 108) : landscape ? 52 : 108);
  const actionWidth = landscape ? Math.min(252, width * 0.42) : width;
  const recordedActions = positive(captured.frameHeight, height)
    - positive(captured.headerHeight, headerHeight) - positive(captured.height, height * 0.6);
  const actionHeight = landscape ? height : exact ? Math.max(0, recordedActions)
    : clamp(recordedActions / positive(captured.frameHeight, height) * height, Math.min(170, height * 0.32), height * 0.43);
  return { width, height, landscape, exact, headerHeight, actionWidth, actionHeight,
    sceneWidth: width - (landscape ? actionWidth : 0),
    sceneHeight: Math.max(1, height - headerHeight - (landscape ? 0 : actionHeight)) };
}
