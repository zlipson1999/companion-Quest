// Opt-in presentation experiment. These helpers never alter a map, collision,
// camera bound, source image or interaction; the baseline path stays available.
import { worldSpriteFrame } from './worldFrame';

export function worldDepthIndex(groundY, tie = 0, enabled = false) {
  // Hundredth-cell depth bands leave tie-breaking smaller than a visible step.
  // The largest room remains below TileMap's highlight/input overlay layers.
  return enabled ? Math.round(groundY * 100) * 10 + tie : Math.round(groundY * 10) + tie;
}

export function renderedWorldPoint(point, tileSize, fallback) {
  return tileSize > 0 && Number.isFinite(point?.x) && Number.isFinite(point?.y)
    ? { x: point.x / tileSize, y: point.y / tileSize }
    : { x: fallback.x, y: fallback.y };
}

export function worldOcclusionOpacity(rect, bottom, player, faded = 0.5, enabled = false) {
  if (!player || (enabled
    ? worldDepthIndex(player.y + 1, 5, true) >= worldDepthIndex(bottom, 0, true)
    : player.y + 1 >= bottom - 0.06)) return 1;
  const body = { left: player.x + 0.18, right: player.x + 0.82,
    top: player.y - 0.58, bottom: player.y + 1 };
  return body.right > rect.x && body.left < rect.x + rect.width
    && body.bottom > rect.y && body.top < rect.y + rect.height ? faded : 1;
}

export function worldSpritePlacement(sprite, atlas, width, height, align = 'center') {
  const placement = worldSpriteFrame(sprite, atlas, width, height);
  if (!placement || align !== 'right') return placement;
  const inkWidth = (sprite.contentBounds?.[2] || sprite.frame?.[2] || width) * placement.scale;
  return { ...placement, cell: { ...placement.cell,
    left: placement.cell.left + (width - inkWidth) / 2 } };
}

export function worldSpriteInkBounds(sprite, atlas, width, height, align = 'center') {
  const placement = worldSpritePlacement(sprite, atlas, width, height, align);
  if (!placement) return null;
  const [x, y, inkWidth, inkHeight] = sprite.contentBounds || [0, 0,
    sprite.frame?.[2] || width, sprite.frame?.[3] || height];
  return { x: placement.cell.left + x * placement.scale,
    y: placement.cell.top + y * placement.scale,
    width: inkWidth * placement.scale, height: inkHeight * placement.scale };
}

export function worldFurnishingSegments(object, width, height, enabled = false) {
  const count = enabled && object.name === 'kitchenCounter'
    && object.width === 3 && object.height === 1 ? 2 : 1;
  const align = enabled && object.name === 'sink' && object.width === 2 ? 'right' : 'center';
  return Array.from({ length: count }, (_, index) => ({
    left: index * width / count, width: width / count, height, align,
  }));
}

export function worldContactShadow(tileSize, width = 0.56) {
  return { position: 'absolute', left: tileSize * (1 - width) / 2,
    bottom: -tileSize * 0.025, width: tileSize * width, height: tileSize * 0.11,
    borderRadius: tileSize, backgroundColor: '#1b302c2b' };
}
