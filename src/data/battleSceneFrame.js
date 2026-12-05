import { battleLayout } from './battleLayout';

// Keep the complete authored distance whenever both actors can stand on the
// floor. Short battle panes may need a closer camera; crop only as much of the
// top as the far actor's actual feet require. SceneBackdrop then scales the
// source uniformly and aligns its bottom, with no stretched ground or sky.
export function battleSceneCrop(art, bounds, groundAt) {
  if (!art || !(bounds.width > 0) || !(bounds.height > 0)) return art;
  const [x, y, width, height] = art.frame || [0, 0, art.width, art.height];
  const solidFrom = Math.max(0, Math.min(0.95, art.solidFrom ?? 0.44));
  const fallbackFeet = battleLayout(bounds.width, bounds.height).enemy.feet;
  const farFeet = Number.isFinite(groundAt)
    ? Math.max(0, Math.min(1, groundAt)) * bounds.height
    : fallbackFeet;
  const clearance = Math.max(8, bounds.height * 0.075);
  const floorLimit = Math.max(0, farFeet - clearance);
  const solidHeight = height * (1 - solidFrom);
  const coverScale = Math.max(bounds.width / width, bounds.height / height);
  if (bounds.height - solidHeight * coverScale <= floorLimit) return art;
  const neededScale = (bounds.height - floorLimit) / solidHeight;
  const cropHeight = Math.min(height, Math.max(1, Math.floor(bounds.height / neededScale)));
  if (cropHeight === height) return art;
  return {
    ...art,
    width, height: cropHeight,
    sheet: art.sheet || [art.width, art.height],
    frame: [x, y + height - cropHeight, width, cropHeight],
  };
}
