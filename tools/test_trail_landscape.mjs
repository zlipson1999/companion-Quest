// The initial places must read as woodland/coast on a phone, and their water,
// landmarks and ground masks must remain the same world across render windows.
import assert from 'node:assert/strict';
import { coastEdgeAt, landscapePath, pathCenterAt, trailLandscape, trailRoad, trailSeed, trailWindow } from '../src/data/trailWorld.js';

const groups = ['forest', 'deep-forest', 'meadow', 'coast', 'arid', 'volcanic', 'snow', 'wetland', 'rocky', 'ice-cavern', 'geothermal', 'orchard', 'alpine', 'mangrove', 'petrified', 'moonstone'];
let windows = 0;
const supplemental = new Set();
for (const group of groups) {
  const seed = trailSeed(`${group}:landscape-check`);
  for (const viewport of [320, 390, 740, 1365]) {
    const width = viewport + 620;
    const scale = Math.max(0.7, Math.min(1, viewport / 900));
    const roadWidth = Math.max(108, Math.min(186, viewport * 0.28), 148);
    for (const travel of [0, 511.9, 512, 100001]) {
      const bounds = trailWindow(travel, 420);
      const options = { start: bounds.start, height: bounds.height, width, roadWidth, scale, seed, group };
      const plan = trailLandscape(options);
      const next = trailLandscape({ ...options, start: bounds.start + 512 });
      const nextFeatures = new Map(next.features.map((feature) => [feature.id, feature]));
      const nextObjects = new Map(next.objects.map((object) => [object.id, object]));
      for (const feature of plan.features) {
        if (nextFeatures.has(feature.id)) assert.deepEqual(feature, nextFeatures.get(feature.id), `${group}: landscape masks keep their world coordinates`);
        assert.ok(!/NaN|Infinity/.test(landscapePath(feature, bounds.start)), 'Every landscape mask is finite');
        if (feature.kind === 'pond') {
          for (const [x, y] of feature.points) {
            const clearance = (x - pathCenterAt(y, width, seed)) * feature.side;
            assert.ok(clearance > roadWidth / 2, `${group}: pond never enters the reserved travel corridor`);
          }
        }
      }
      for (const object of plan.objects) {
        if (nextObjects.has(object.id)) assert.deepEqual(object, nextObjects.get(object.id), `${group}: a landmark cannot jump at a window boundary`);
        assert.equal(object.mirror, false, 'Pixel artwork keeps its authored lighting and orientation');
        supplemental.add(object.name);
      }
      assert.ok(!/NaN|Infinity/.test(trailRoad(bounds.start, bounds.height, width, seed, roadWidth * 0.74, 0, scale)));
      windows += 1;
    }
  }
}

// Match the root's scenic-header arrangement: a 480px scene leaves a 346px
// playable region and the existing party ground anchor becomes local y=179.
const viewport = 390;
const height = 346;
const width = viewport + 620;
const scale = 0.7;
const roadWidth = 148.544;
const groundY = 179;
for (const [group, route] of [['forest', 'maple'], ['deep-forest', 'ringwood'], ['wetland', 'reedwalk'], ['mangrove', 'rootwater']]) {
  const seed = trailSeed(`${group}:${route}`);
  const bounds = trailWindow(0, height);
  const plan = trailLandscape({ start: bounds.start, height: bounds.height, width, roadWidth, scale, seed, group });
  const cameraX = viewport * 0.52 - pathCenterAt(groundY, width, seed);
  const pond = plan.features.find(({ id }) => id === 'section:0:pond');
  assert.ok(pond, `${route}: first section includes a composed pond clearing`);
  assert.ok(pond.points.some(([x, y]) => x + cameraX > 0 && x + cameraX < viewport && y > 0 && y < height), `${route}: water is visible in the initial phone viewport`);
  if (group === 'forest' || group === 'deep-forest') {
    const visible = plan.objects.filter((object) => object.canopy && object.y > 0 && object.y - object.size < height
      && object.x + cameraX + object.size / 2 > 0 && object.x + cameraX - object.size / 2 < viewport);
    assert.ok(visible.some((object) => object.x + cameraX < viewport / 2), `${route}: left bank has visible canopy`);
    assert.ok(visible.some((object) => object.x + cameraX > viewport / 2), `${route}: right bank has visible canopy`);
    assert.ok(plan.objects.some(({ name }) => name.startsWith('log_')), `${route}: clearings contain a grounded landmark`);
  }
}
for (const route of ['saltglass', 'tideglass']) {
  const seed = trailSeed(`coast:${route}`);
  const cameraX = viewport * 0.52 - pathCenterAt(groundY, width, seed);
  for (const y of [0, groundY, height]) {
    const edge = coastEdgeAt(y, width, roadWidth, scale, seed) + cameraX;
    assert.ok(edge > 24 && edge < viewport * 0.48, `${route}: the ocean shore remains in the visible phone bank`);
  }
}
for (const name of ['canopy_oak', 'canopy_pine', 'canopy_mixed', 'moss_rocks', 'log_horizontal', 'log_diagonal', 'stump', 'ferns', 'mushrooms', 'reeds_patch', 'grass_tuft', 'wildflowers', 'root_arch', 'rock_wall', 'saplings', 'driftwood']) {
  assert.ok(supplemental.has(name), `${name}: the new landscape artwork participates in the seeded world`);
}
console.log(`ok   ${windows} biome/viewport/travel cases preserve landscape masks and landmark identities`);
console.log('ok   initial forest banks and pond clearings are visible beneath the scenic header');
console.log('ok   coastal ocean occupies a visible phone bank; all ponds preserve the walking corridor');
console.log('ok   all 16 supplemental pixel landscape props participate without mirroring');
