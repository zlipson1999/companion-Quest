// An optional presentation-only camera. Accepted travel and authored contacts
// remain continuous; every painted surface and actor shares this same shift.
import { finiteTrailProject } from './finiteTrail.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function trailRenderFrame(layout, frame, { snapCamera = false, dpr = 1 } = {}) {
  if (!snapCamera) return frame;
  const ratio = Number.isFinite(Number(dpr)) && Number(dpr) > 0 ? Number(dpr) : 1;
  const snap = (translation, min, max, scale) => clamp(
    Math.round(translation * ratio) / ratio, -max * scale, -min * scale,
  );
  // A fractional outer bound stays exact so snapping cannot reveal blank art.
  // Interior translations use physical pixels, not whole CSS/native points.
  const translateX = snap(frame.translateX, layout.cameraMinX, layout.cameraMaxX, layout.scaleX);
  const translateY = snap(frame.translateY, layout.cameraMinY, layout.cameraMaxY, layout.scaleY);
  const rendered = { ...frame, translateX, translateY,
    cameraX: -translateX / layout.scaleX, cameraY: -translateY / layout.scaleY };
  return { ...rendered, screen: finiteTrailProject(layout, rendered, frame.party) };
}
