// Presentation geometry only. Authored map cells remain the navigation and
// interaction authority; the same footprints size the art and frame the camera.
import { isWalkable } from './maps';

export const WORLD_FRAME_PADDING = 12;
export const WORLD_PROP_BASELINE = 0;
export const worldObjectHash = (x, y) => ((x * 92837111) ^ (y * 689287499)) >>> 0;
const OUTDOOR_PROPS = new Set(['T', '*', ',', '^', 'i', '!', '+', '%', '-', 'G', '@', '&', '?', ';']);
const HOME_PROPS = new Set(['e', 'E', 'f', 'a', 'o', 'n', 'c', 'u', 'F', 'P', 'k', 'm', 'l', 'p', 's', 'g', 'v', 'x']);
const GYM_PROPS = new Set(['R', 'b', 'B', 'K', 't', 'c', 'q', 'm', 'x', 'j', 'U', 'S', 'Q', 'N', 'J', 'I', 'L', 'w', 'z']);
const WALL_CELLS = new Set(['W', '=', '|', 'M', 'H', 'V', 'O', 'Z', 'r']);
export const WORLD_WALL_BOARDS = {
  Z: { sprite: 'gymTrainingBoard', width: 2.35, height: 0.86, top: 0.08 },
  r: { sprite: 'gymFriendsBoard', width: 2.35, height: 0.86, top: 0.09 },
  V: { sprite: 'gymNamePlaque', width: 2.8, height: 0.85, top: 0.07, title: 'QUEST FITNESS' },
};
// Equipment in consecutive authored rows needs a small visible floor gap.
const GYM_ROW_HEIGHT = 0.96;

// Paint continuous wall surfaces instead of a visible seam around every cell.
// Door openings are excluded; their authored cells remain unobstructed visually.
export function worldWallRuns(map) {
  if (map.id !== 'home' && map.id !== 'gym') return [];
  const result = [];
  const seen = new Set();
  const edgeAt = (x, y) => y === 0 ? 'back' : y === map.rows - 1 ? 'front'
    : x === 0 ? 'left' : x === map.cols - 1 ? 'right' : 'inner';
  const available = (x, y, edge) => WALL_CELLS.has((map.grid[y] || '')[x])
    && !seen.has(x + ':' + y) && edgeAt(x, y) === edge;
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    if (!WALL_CELLS.has(code)) return;
    const edge = edgeAt(x, y);
    if (!available(x, y, edge)) return;
    let width = 1;
    let height = 1;
    while (available(x + width, y, edge)) width += 1;
    while (Array.from({ length: width }, (_, offset) => available(x + offset, y + height, edge)).every(Boolean)) height += 1;
    for (let dy = 0; dy < height; dy += 1) for (let dx = 0; dx < width; dx += 1) seen.add((x + dx) + ':' + (y + dy));
    result.push({ x, y, width, height, edge });
  }));
  return result;
}

export function worldObjectFootprint({ code, name, width = 1, height = 1, x = 0, y = 0 }, map) {
  const furnishing = (map.furnishings || []).find((item) => item.x === x && item.y === y && (!name || item.name === name));
  if (furnishing) {
    if (furnishing.visualHeight) return { w: furnishing.width, h: furnishing.visualHeight, shadow: 0.6 };
    // Width is the occupied floor width. Only the upright part extends behind
    // the footprint, so a desk never appears to block the aisle beside it.
    const rise = {
      bed: 0.2, sofa: 0.55, sofaBack: 0.55, desk: 0.55,
      diningTable: 0.35, coffeeTable: 0.25, bookshelf: 0.85, wardrobe: 0.65,
      kitchenCounter: 0.55, sink: 0.55, oven: 0.55, fridge: 0.35,
      chair: 0.3, chairBack: 0.3, armchair: 0.35, readingBench: 0.35, floorLamp: 0.8, plant: 0.35, pottedFern: 0.35,
      nightstand: 0.35, television: 0.65, stairs: 0.15,
      powerRack: 0.85, pullupRig: 0.85, cableMachine: 0.7,
      treadmill: 0.45, bike: 0.45, rower: 0.25, elliptical: 0.45,
      stairclimber: 0.45, dumbbellRack: 0.5, flatBench: 0.25,
      kettlebells: 0.3, medicineBalls: 0.3, reception: 0.6,
      smoothieBar: 0.65, lockers: 1, waterStation: 0.35, stretchRail: 0.67,
    }[furnishing.name] || 0;
    return { w: furnishing.width, h: furnishing.height + rise, shadow: 0.6 };
  }
  if (map.id !== 'home' && map.id !== 'gym') {
    if (!OUTDOOR_PROPS.has(code)) return null;
    if (code === 'T') {
      const variation = 1 + (worldObjectHash(x, y) % 5) * 0.035;
      return { w: 1.85 * variation, h: 2.1 * variation, shadow: 0.65 };
    }
    if (code === ',') return { w: 1.05, h: 0.8, shadow: 0 };
    if (code === '^') return { w: 1.15, h: 1.1, shadow: 0 };
    if (code === '*') return { w: 1.25, h: 1.2, shadow: 0.45 };
    if (code === 'G') return { w: 1.8, h: 1.7, shadow: 0.6 };
    if (code === '-') return { w: 1.28, h: 1.12, shadow: 0.5 };
    if (code === '!') return { w: 1.15, h: 1.8, shadow: 0.45 };
    if (code === ';') return { w: 1.43, h: 1.57, shadow: 0.6 };
    return { w: code === '+' ? 1.5 : 1.2, h: 1.4, shadow: 0.55 };
  }
  if (map.id === 'home') {
    if (!HOME_PROPS.has(code)) return null;
    if (code === 'e' || code === 'E') return { w: 1.6, h: height + 0.2, shadow: 0.7 };
    if (code === 'f') return { w: width + 0.1, h: 1.3, shadow: 0.8 };
    if (code === 'P') return { w: width + 0.1, h: 1.85, shadow: 0.7 };
    if (code === 's') return { w: 1.2, h: 1.4, shadow: 0.6 };
    if (code === 'o') return { w: 1.3, h: 1.8, shadow: 0.55 };
    if (code === 'F') return { w: 1.1, h: 1.65, shadow: 0.55 };
    if (code === 'l') return { w: 0.95, h: 1.65, shadow: 0.4 };
    if (code === 'p') return { w: 1, h: 1.25, shadow: 0.4 };
    if (code === 'v') return { w: 1.25, h: 1.1, shadow: 0.4 };
    if (code === 'x') return { w: 1.3, h: 0.8, shadow: 0.65 };
    if (code === 'm') return { w: 0.78, h: 1.05, shadow: 0.4 };
    if (code === 'a') return { w: 1.4, h: 1.15, shadow: 0.65 };
    if (code === 'k') return { w: 1.3, h: 1.2, shadow: 0.55 };
    if (code === 'g') return { w: 0.9, h: 1.05, shadow: 0.45 };
    return { w: 0.98, h: 1.15, shadow: 0.55 };
  }
  if (!GYM_PROPS.has(code)) return null;
  if (code === 'N') return { w: width + 0.1, h: 1.5, shadow: 0.75 };
  if (code === 'L') return { w: width + 0.06, h: 1.9, shadow: 0.75 };
  if (code === 'J' || code === 'I') return { w: width + 0.1, h: 1.65, shadow: 0.75 };
  if (code === 'R') return { w: 1.65, h: 1.9, shadow: 0.65 };
  if (code === 'U' || code === 'S') return { w: 1.5, h: 1.85, shadow: 0.6 };
  if (code === 'K') return { w: 1.12, h: GYM_ROW_HEIGHT, shadow: 0.58 };
  if (code === 'b' || code === 'z') return { w: 0.96, h: 1.02, shadow: 0.6 };
  if (code === 'B') return { w: 1.1, h: 0.88, shadow: 0.6 };
  if (code === 'j') return { w: 0.94, h: 0.84, shadow: 0.5 };
  if (code === 'Q') return { w: 1.1, h: GYM_ROW_HEIGHT, shadow: 0.55 };
  if (code === 'w') return { w: 1.08, h: 1.32, shadow: 0.5 };
  if (code === 'q') return { w: 1.16, h: GYM_ROW_HEIGHT, shadow: 0.6 };
  return { w: 1.06, h: GYM_ROW_HEIGHT, shadow: 0.6 };
}

export function worldObjectRect(object, map) {
  const footprint = worldObjectFootprint(object, map);
  if (!footprint) return null;
  return {
    x: object.x + (object.width || 1) / 2 - footprint.w / 2,
    y: object.y + (object.height || 1) - footprint.h + WORLD_PROP_BASELINE,
    width: footprint.w, height: footprint.h,
  };
}

// One uniform scale preserves the authored prop's proportions. A nested cell
// clip prevents neighbouring atlas art from entering unused space in the box.
export function worldSpriteFrame(sprite, atlas, width, height) {
  if (!(width > 0) || !(height > 0)) return null;
  const [x, y, cellWidth, cellHeight] = sprite.frame || [
    sprite.column * atlas.width / atlas.columns, sprite.row * atlas.height / atlas.rows,
    atlas.width / atlas.columns, atlas.height / atlas.rows,
  ];
  const [inkX, inkY, inkWidth, inkHeight] = sprite.contentBounds || [0, 0, cellWidth, cellHeight];
  const scale = Math.min(width / inkWidth, height / inkHeight);
  return {
    scale,
    cell: {
      position: 'absolute', overflow: 'hidden',
      left: (width - inkWidth * scale) / 2 - inkX * scale,
      top: height - inkHeight * scale - inkY * scale,
      width: cellWidth * scale, height: cellHeight * scale,
    },
    image: { position: 'absolute', left: -x * scale, top: -y * scale,
      width: atlas.width * scale, height: atlas.height * scale },
  };
}

export function worldBuildingLayouts(map) {
  if (map.id !== 'hub') return [];
  if (map.buildings) return map.buildings.map((building) => {
    const { door, entryArt } = building;
    if (!door || !entryArt) return building;
    // A three-quarter facade's steps are off-center within its silhouette.
    // Fit the art envelope with the actual step midpoint over the doorway.
    const { width, height, footX, footY=height } = entryArt;
    const entry = door.x + 0.5;
    const scale = Math.min(building.height / height,
      (entry - building.x) / footX, (building.x + building.width - entry) / (width - footX));
    return { ...building, x: entry - footX * scale, y: door.y + 1 - footY * scale,
      width: width * scale, height: height * scale };
  });
  const result = [];
  for (const [name, codes, doorCode, label] of [
    ['cottage', new Set(['h', 'H', 'D']), 'D', 'HOME'],
    ['fitnessHall', new Set(['y', 'Y', 'd']), 'd', 'QUEST FITNESS'],
  ]) {
    const cells = [];
    map.grid.forEach((row, y) => [...row].forEach((code, x) => { if (codes.has(code)) cells.push({ x, y, code }); }));
    if (!cells.length) continue;
    const x0 = Math.min(...cells.map((cell) => cell.x));
    const x1 = Math.max(...cells.map((cell) => cell.x));
    const y0 = Math.min(...cells.map((cell) => cell.y));
    const y1 = Math.max(...cells.map((cell) => cell.y));
    const width = x1 - x0 + 1.3;
    const door = cells.find((cell) => cell.code === doorCode);
    // The facade's centered entrance must meet the authored door cell, even
    // when that cell is off-center in the building's collision footprint.
    result.push({ name, label, x: door ? door.x + 0.5 - width / 2 : x0 - 0.15, y: y0 - 0.6,
      width, height: y1 - y0 + 1.65, door });
  }
  return result;
}

export function worldArtBounds(map) {
  const bounds = { minX: 0, minY: 0, maxX: map.cols, maxY: map.rows };
  const include = ({ x, y, width, height }) => {
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x + width);
    bounds.maxY = Math.max(bounds.maxY, y + height);
  };
  const furnished = new Set();
  for (const furnishing of map.furnishings || []) {
    const rect = worldObjectRect(furnishing, map);
    if (rect) include(rect);
    for (let y = furnishing.y; y < furnishing.y + furnishing.height; y += 1) {
      for (let x = furnishing.x; x < furnishing.x + furnishing.width; x += 1) furnished.add(x + ':' + y);
    }
  }
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    // The union of individual horizontal cells has exactly the grouped sofa,
    // locker and counter bounds. The bed alone spans two authored rows.
    const height = map.id === 'home' && code === 'e' && (map.grid[y + 1] || '')[x] === 'E' ? 2 : 1;
    const rect = furnished.has(x + ':' + y) ? null : worldObjectRect({ code, x, y, width: 1, height }, map);
    if (rect) include({ ...rect, height: rect.height + 0.06 });
    if (isWalkable(map, x, y) || code === 'C' || code === 'A'
      || (map.id === 'gym' && ['t', 'c', 'q', 'm', 'x'].includes(code))) {
      // Covers the human's head/stride and the companion's side stagger.
      include({ x: x - 0.62, y: y - 0.9, width: 1.87, height: 2.1 });
    }
    const board = WORLD_WALL_BOARDS[code];
    if ((map.id === 'home' || map.id === 'gym') && board) {
      include({ x: x + (1 - board.width) / 2, y: y + board.top, width: board.width, height: board.height });
    }
  }));
  for (const building of worldBuildingLayouts(map)) include(building);
  return { ...bounds, width: bounds.maxX - bounds.minX, height: bounds.maxY - bounds.minY };
}

export function worldFitLayout(map, viewport, padding = WORLD_FRAME_PADDING) {
  const bounds = worldArtBounds(map);
  if (!viewport || !(viewport.width > 0) || !(viewport.height > 0)) return { tile: 0, bounds, camera: { x: 0, y: 0 } };
  const inset = Math.max(0, Math.min(padding, (viewport.width - 1) / 2, (viewport.height - 1) / 2));
  const tile = Math.min((viewport.width - inset * 2) / bounds.width, (viewport.height - inset * 2) / bounds.height);
  return {
    tile, bounds,
    camera: {
      x: (viewport.width - bounds.width * tile) / 2 - bounds.minX * tile,
      y: (viewport.height - bounds.height * tile) / 2 - bounds.minY * tile,
    },
  };
}

export function worldCameraFor(bounds, viewport, tile, player, padding = WORLD_FRAME_PADDING, edgeShare = 0.5) {
  if (!viewport) return { x: 0, y: 0 };
  const axis = (low, high, extent, point) => {
    const size = (high - low) * tile;
    const center = (extent - size) / 2 - low * tile;
    if (size <= extent - padding * 2) return center;
    const actor = (point + 0.5) * tile;
    // A broad town view holds its center until the player approaches an edge.
    const target = Math.max(extent * edgeShare - actor, Math.min(extent * (1 - edgeShare) - actor, center));
    return Math.max(extent - padding - high * tile, Math.min(padding - low * tile, target));
  };
  return { x: axis(bounds.minX, bounds.maxX, viewport.width, player.x),
    y: axis(bounds.minY, bounds.maxY, viewport.height, player.y) };
}
