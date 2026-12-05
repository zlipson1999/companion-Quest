// A continuous procedural world measured in world pixels. A viewport only
// chooses a window of this space; advancing never stretches or repeats a scene.
export const TRAIL_CHUNK = 512;
export const TRAIL_OVERSCAN = 360;

const THEMES = {
  forest: { ground: '#81955f', groundTexture: 'grass', textureOpacity: 0.9, path: '#af9466', trees: ['broadleaf', 'pine'], small: ['shrub', 'flowers', 'rocks'], water: true },
  'deep-forest': { ground: '#687f54', groundTexture: 'grass', textureOpacity: 0.65, path: '#9e875f', trees: ['broadleaf', 'pine'], small: ['reeds', 'shrub', 'rocks'], water: true },
  meadow: { ground: '#98a66c', groundTexture: 'grass', textureOpacity: 0.85, path: '#baa276', trees: ['broadleaf'], small: ['flowers', 'tallGrass', 'shrub'] },
  coast: { ground: '#b9b08a', groundTexture: 'earth', textureOpacity: 0.48, path: '#bfaa7c', trees: ['coastShrub', 'basaltStack'], small: ['coastReeds', 'shellRock', 'rocks'], water: true },
  arid: { ground: '#a58b65', groundTexture: 'earth', textureOpacity: 0.7, path: '#c0a078', trees: ['mesaRock', 'cactus'], small: ['dryScrub', 'obsidianRock'] },
  volcanic: { ground: '#68675c', groundTexture: 'earth', textureOpacity: 0.35, path: '#93846b', trees: ['volcanicBasalt', 'emberRock'], small: ['ashShrub', 'mineralVent'] },
  snow: { ground: '#c4cec4', groundTexture: 'earth', textureOpacity: 0.1, path: '#dde0cf', trees: ['snowPine'], small: ['snowRock', 'snowShrub', 'iceSpire'] },
  wetland: { ground: '#778964', groundTexture: 'grass', textureOpacity: 0.5, path: '#ab9a70', trees: ['cypress', 'mangroveRoots'], small: ['lotusReeds', 'mossRock'], water: true },
  rocky: { ground: '#97957b', groundTexture: 'earth', textureOpacity: 0.45, path: '#b3a480', trees: ['mountainCrag', 'quartzRock'], small: ['rocks', 'heather'] },
  'ice-cavern': { ground: '#9eafb3', groundTexture: 'earth', textureOpacity: 0.12, path: '#c2ccc5', trees: ['iceSpire', 'snowRock'], small: ['glowCrystal', 'snowShrub'] },
  geothermal: { ground: '#a5a58b', groundTexture: 'earth', textureOpacity: 0.3, path: '#bcb08b', trees: ['quartzRock', 'mineralVent'], small: ['mossRock', 'ferns'], water: true },
  orchard: { ground: '#8f9a5b', groundTexture: 'grass', textureOpacity: 0.75, path: '#b29a69', trees: ['appleTree', 'amberTree'], small: ['flowerHedge', 'orchardShrub'] },
  alpine: { ground: '#7f9475', groundTexture: 'grass', textureOpacity: 0.45, path: '#a9a68a', trees: ['windPine', 'mountainCrag'], small: ['quartzRock', 'heather'] },
  mangrove: { ground: '#697f5c', groundTexture: 'grass', textureOpacity: 0.4, path: '#a28f68', trees: ['mangroveRoots', 'cypress'], small: ['lotusReeds', 'mossRock'], water: true },
  petrified: { ground: '#8c9275', groundTexture: 'earth', textureOpacity: 0.45, path: '#aaa184', trees: ['petrifiedTree', 'moonstonePillar'], small: ['heather', 'rocks'] },
  moonstone: { ground: '#7a858b', groundTexture: 'earth', textureOpacity: 0.28, path: '#a5a8a1', trees: ['moonstonePillar', 'stoneArch'], small: ['glowCrystal', 'quartzRock'] },
};

export function trailTheme(group) { return THEMES[group] || THEMES.forest; }
export function trailSeed(value) {
  return [...String(value)].reduce((seed, letter) => (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0, 17);
}
function randomAt(seed, row, slot) {
  let n = (seed ^ Math.imul(row, 374761393) ^ Math.imul(slot, 668265263)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function pathCenterAt(y, width, seed) {
  const phase = (seed % 628) / 100;
  const amplitude = Math.min(105, width * 0.085);
  return width / 2 + Math.sin(y / 570 + phase) * amplitude + Math.sin(y / 1390 + phase * 0.6) * amplitude * 0.4;
}
function pathSlopeAt(y, width, seed) {
  const phase = (seed % 628) / 100;
  const amplitude = Math.min(105, width * 0.085);
  return Math.cos(y / 570 + phase) * amplitude / 570 + Math.cos(y / 1390 + phase * 0.6) * amplitude * 0.4 / 1390;
}
const n = (value) => Math.round(value * 100) / 100;
export function trailPath(start, height, width, seed, shift = 0) {
  const pitch = 128;
  const first = Math.floor(start / pitch) * pitch;
  const end = start + height + pitch;
  let d = `M ${n(pathCenterAt(first, width, seed) + shift)} ${n(first - start)}`;
  for (let y = first; y < end; y += pitch) {
    const next = y + pitch;
    d += ` C ${n(pathCenterAt(y, width, seed) + shift + pathSlopeAt(y, width, seed) * pitch / 3)} ${n(y - start + pitch / 3)}`;
    d += ` ${n(pathCenterAt(next, width, seed) + shift - pathSlopeAt(next, width, seed) * pitch / 3)} ${n(next - start - pitch / 3)}`;
    d += ` ${n(pathCenterAt(next, width, seed) + shift)} ${n(next - start)}`;
  }
  return d;
}

// Ground edges follow the unchanged centerline in world coordinates. Small
// snapped variations make a worn track rather than a smooth vector corridor.
export function trailRoad(start, height, width, seed, roadWidth, padding = 0, scale = 1) {
  const pitch = 12 * scale;
  const first = Math.floor(start / pitch) - 1;
  const last = Math.ceil((start + height) / pitch) + 1;
  const pixel = Math.max(1, 2 * scale);
  const point = (row, side) => {
    const y = row * pitch;
    const wear = (randomAt(seed + 73, row, side) - 0.5) * 5 * scale;
    const verge = roadWidth / 2 + padding + 4 * scale + Math.sin(y / 93 + side) * 4 * scale + wear;
    return [Math.round((pathCenterAt(y, width, seed) + side * verge) / pixel) * pixel, y - start];
  };
  const points = [];
  for (let row = first; row <= last; row += 1) points.push(point(row, -1));
  for (let row = last; row >= first; row -= 1) points.push(point(row, 1));
  return 'M ' + points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ') + ' Z';
}

const WOODLAND = new Set(['forest', 'deep-forest']);
const WET = new Set(['wetland', 'mangrove']);
const CANOPIES = ['canopy_oak', 'canopy_pine', 'canopy_mixed'];

// A coast is an actual expanse of water ending at the visible bank. The old
// river sat 350+ pixels outside the party and disappeared on a phone.
export function coastEdgeAt(y, width, roadWidth, scale, seed) {
  return pathCenterAt(y, width, seed) - roadWidth / 2 - 42 * scale
    + Math.sin(y / (156 * scale) + seed % 19) * 10 * scale;
}
export function trailCoast(start, height, width, roadWidth, scale, seed) {
  const pitch = 16 * scale;
  const first = Math.floor(start / pitch) - 1;
  const last = Math.ceil((start + height) / pitch) + 1;
  const pixel = Math.max(1, 2 * scale);
  const points = [];
  for (let row = first; row <= last; row += 1) {
    const y = row * pitch;
    const x = coastEdgeAt(y, width, roadWidth, scale, seed) + (randomAt(seed + 97, row, 0) - 0.5) * 5 * scale;
    points.push([Math.round(x / pixel) * pixel, y - start]);
  }
  const edge = 'M ' + points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ');
  return { edge, fill: edge + ` L -2 ${n(last * pitch - start)} L -2 ${n(first * pitch - start)} Z` };
}

function landscapePatch(id, kind, x, y, rx, ry, seed, side, width, roadWidth, scale) {
  const points = [];
  const pixel = Math.max(1, 2 * scale);
  const shapeSeed = seed ^ trailSeed(id);
  for (let step = 0; step < 48; step += 1) {
    const angle = step / 48 * Math.PI * 2;
    const irregularity = 0.9 + randomAt(shapeSeed, step, 11) * 0.13;
    const py = y + Math.sin(angle) * ry * irregularity;
    let px = x + Math.cos(angle) * rx * irregularity;
    if (kind === 'pond') {
      const laneEdge = pathCenterAt(py, width, seed) + side * (roadWidth / 2 + 12 * scale);
      px = side < 0 ? Math.min(px, laneEdge) : Math.max(px, laneEdge);
    }
    points.push([Math.round(px / pixel) * pixel, Math.round(py / pixel) * pixel]);
  }
  return { id, kind, x, y, rx, ry, side, points };
}

export function landscapePath(feature, start, inset = 0) {
  return 'M ' + feature.points.map(([x, y]) => `${n(x + (feature.x - x) * inset)} ${n(y + (feature.y - y) * inset - start)}`).join(' L ') + ' Z';
}

// A section describes a place, not a fresh random sprinkling of objects. All
// coordinates depend only on its index and seed, so view/window boundaries do
// not move ponds, rocks or the banks enclosing a clearing.
export function trailLandscape({ start, height, width, roadWidth, scale, seed, group }) {
  const theme = trailTheme(group);
  const woodland = WOODLAND.has(group);
  const wet = WET.has(group);
  const coast = group === 'coast';
  const span = 640 * scale;
  const first = Math.floor((start - 600) / span);
  const last = Math.ceil((start + height + 600) / span);
  const sections = [];
  const features = [];
  const objects = [];
  for (let row = first; row <= last; row += 1) {
    const r = randomAt(seed + 17, row, 4);
    const kind = coast ? 'shore' : wet || group === 'geothermal' ? 'pond'
      : woodland && row === 0 ? 'pond'
        : ['clearing', 'pond', 'wooded-neck', 'rock-edge'][Math.floor(r * 4)];
    const y = row * span + span * (0.48 + r * 0.1);
    const x = pathCenterAt(y, width, seed);
    const side = row === 0 || randomAt(seed + 23, row, 5) < 0.6 ? -1 : 1;
    const clearing = landscapePatch(`section:${row}:clearing`, 'clearing', x, y,
      roadWidth / 2 + (woodland ? 100 : 125) * scale, span * 0.32, seed, 0, width, roadWidth, scale);
    features.push(clearing);
    const section = { id: row, kind, x, y, side, span };
    if ((woodland || wet || group === 'geothermal') && kind === 'pond') {
      const rx = (wet ? 120 : 94) * scale;
      const ry = (wet ? 166 : 145) * scale;
      const pondX = x + side * (roadWidth / 2 + rx + 16 * scale);
      const pond = landscapePatch(`section:${row}:pond`, 'pond', pondX, y + 8 * scale, rx, ry, seed, side, width, roadWidth, scale);
      features.push(pond);
      section.pond = pond;
    }
    // A short worn opening joins the track to a log or rock overlook. It stays
    // part of the same ground surface, with no separate menu or interaction.
    const spurSide = section.pond ? -side : side;
    features.push(landscapePatch(`section:${row}:dirt`, 'dirt', x + spurSide * roadWidth * 0.35,
      y + 60 * scale, roadWidth * 0.6, 34 * scale, seed, 0, width, roadWidth, scale));
    sections.push(section);
  }

  const ponds = features.filter((feature) => feature.kind === 'pond');
  const add = (object, side) => {
    const center = pathCenterAt(object.y, width, seed);
    const clearance = roadWidth / 2 + object.size * (object.canopy ? 0.38 : 0.42) + 10 * scale;
    const x = side < 0 ? Math.min(object.x, center - clearance) : Math.max(object.x, center + clearance);
    if (coast && x - object.size * 0.2 < coastEdgeAt(object.y, width, roadWidth, scale, seed) + 6 * scale) return;
    if (!object.aquatic && ponds.some((pond) => {
      const dx = (x - pond.x) / (pond.rx + object.size * 0.15);
      const dy = (object.y - pond.y) / (pond.ry + object.size * 0.08);
      return dx * dx + dy * dy < 0.94;
    })) return;
    if (x + object.size < 0 || x - object.size > width) return;
    objects.push({ ...object, x, mirror: false });
  };

  // Overlapping crown groups create a woodland boundary. Two staggered depths
  // and wide clearing openings prevent it reading as rows of standalone icons.
  const bankPitch = (woodland ? 170 : wet ? 205 : 264) * scale;
  for (let row = Math.floor((start - 340) / bankPitch); row <= Math.ceil((start + height + 340) / bankPitch); row += 1) {
    for (const side of [-1, 1]) {
      for (let band = 0; band < (woodland || wet ? 2 : 1); band += 1) {
        const slot = (side + 1) * 3 + band;
        const r = randomAt(seed + 31, row, slot);
        if ((!woodland && r < 0.14) || (band && r < 0.24)) continue;
        const y = row * bankPitch + bankPitch * (0.62 + (side > 0 ? 0.43 : 0))
          + (randomAt(seed + 37, row, slot) - 0.5) * bankPitch * 0.42;
        const sectionIndex = Math.floor(y / span);
        const sectionY = sectionIndex * span + span * (0.48 + randomAt(seed + 17, sectionIndex, 4) * 0.1);
        const opening = Math.max(0, 1 - Math.abs(y - sectionY) / (span * 0.4));
        const size = (woodland ? 184 + r * 34 : 148 + r * 40) * scale;
        const offset = roadWidth / 2 + size * 0.43 + (woodland ? 5 : 23) * scale
          + opening * (woodland ? 27 : 18) * scale + band * 93 * scale;
        const x = pathCenterAt(y, width, seed) + side * offset;
        const name = woodland ? CANOPIES[(row === 0 && !band) ? 2 : Math.floor(randomAt(seed + 41, row, slot) * CANOPIES.length)]
          : theme.trees[Math.floor(randomAt(seed + 41, row, slot) * theme.trees.length)];
        const id = `bank:${row}:${side}:${band}`;
        add({ id, name, x, y, size, tree: true, canopy: woodland, bed: true }, side);
        if (!band && r > 0.3) {
          const name = woodland ? (r > 0.68 ? 'ferns' : 'saplings') : theme.small[Math.floor(r * theme.small.length)];
          add({ id: id + ':growth', name, x: x - side * size * 0.28, y: y + 12 * scale,
            size: (woodland ? 42 : 38) * scale, tree: false, bed: false }, side);
        }
      }
    }
  }

  for (const section of sections) {
    const { id, x, y, side, pond, kind } = section;
    const landmarkSide = pond ? -side : side;
    const near = roadWidth / 2 + 50 * scale;
    const landmarkX = x + landmarkSide * near;
    const landmark = coast ? 'driftwood' : woodland ? (kind === 'wooded-neck' ? 'root_arch' : id % 2 ? 'log_diagonal' : 'log_horizontal')
      : ['rocky', 'alpine', 'petrified', 'moonstone'].includes(group) ? 'rock_wall' : wet ? 'stump'
        : ({ arid: 'mesaRock', volcanic: 'volcanicBasalt', snow: 'snowRock', 'ice-cavern': 'iceSpire', geothermal: 'quartzRock', orchard: 'log_horizontal' })[group] || 'moss_rocks';
    add({ id: `place:${id}:landmark`, name: landmark, x: landmarkX, y: y + 76 * scale,
      size: (woodland || coast ? 118 : 86) * scale, tree: false, bed: true }, landmarkSide);
    const supporting = woodland ? ['moss_rocks', 'ferns', 'mushrooms'] : coast ? ['shellRock', 'coastReeds', 'grass_tuft']
      : wet ? ['moss_rocks', 'ferns', 'reeds_patch'] : theme.small;
    for (let detail = 0; detail < 3; detail += 1) {
      const r = randomAt(seed + 67, id, detail);
      add({ id: `place:${id}:detail:${detail}`, name: supporting[detail % supporting.length],
        x: landmarkX + (detail - 1) * 33 * scale, y: y + (97 + r * 30) * scale,
        size: (30 + r * 21) * scale, tree: false, bed: false }, landmarkSide);
    }
    if (pond) {
      for (let reed = 0; reed < 3; reed += 1) {
        const ry = pond.y + (reed - 1) * pond.ry * 0.63;
        add({ id: `place:${id}:reed:${reed}`, name: 'reeds_patch',
          x: pond.x - side * pond.rx * (reed === 1 ? 0.8 : 0.64), y: ry,
          size: (35 + reed * 4) * scale, tree: false, aquatic: true, bed: false }, side);
      }
    }
    if (woodland) {
      add({ id: `place:${id}:stump`, name: 'stump', x: x + landmarkSide * (near + 86 * scale),
        y: y - 42 * scale, size: 52 * scale, tree: false, bed: true }, landmarkSide);
    }
    // Small ground details sit in asymmetrical patches outside the lane, not
    // as a repeated flower border along its entire length.
    for (let detail = 0; detail < 5; detail += 1) {
      const r = randomAt(seed + 79, id, detail);
      const detailSide = detail % 2 ? -1 : 1;
      const py = y + (r - 0.5) * span * 0.75;
      const groundDetail = ({ arid: 'dryScrub', volcanic: 'ashShrub', snow: 'snowShrub', 'ice-cavern': 'glowCrystal', geothermal: 'quartzRock' })[group];
      add({ id: `place:${id}:floor:${detail}`, name: groundDetail || (detail === 0 ? 'wildflowers' : 'grass_tuft'),
        x: pathCenterAt(py, width, seed) + detailSide * (roadWidth / 2 + (23 + r * 28) * scale),
        y: py, size: (14 + r * 10) * scale, tree: false, bed: false }, detailSide);
    }
  }
  objects.sort((a, b) => a.y - b.y);
  return { sections, features, objects, coast: coast ? trailCoast(start, height, width, roadWidth, scale, seed) : null };
}

export function trailObjects(options) { return trailLandscape(options).objects; }

// Pure bounds used by the visual clock. A fixed-size window advances by whole
// chunks; object identity and path coordinates never change at the boundary.
export function trailWindow(travel, height) {
  const base = Math.floor(Math.max(0, travel) / TRAIL_CHUNK) * TRAIL_CHUNK;
  return { base, start: base - TRAIL_OVERSCAN, height: height + TRAIL_OVERSCAN * 2 + TRAIL_CHUNK };
}
