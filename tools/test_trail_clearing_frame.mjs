// A finale must keep the actual last walking viewport and all four bodies.
// Reusing a PNG with a new crop is not spatial continuity.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import { ROUTES } from '../src/data/routes.js';
import { TRAIL_MAP_GEOMETRY, TRAIL_MAP_GROUPS } from '../src/data/trailMapGeometry.js';
import { finiteTrailLayout, finiteTrailFrame, finiteTrailProject } from '../src/data/finiteTrail.js';
import { trailActorMetrics, trailDestinationContacts } from '../src/data/trailDestination.js';
import { trailClearingBattleFrame, trailClearingContains } from '../src/data/trailClearingFrame.js';
import { trailBattleViewport } from '../src/data/trailBattleViewport.js';

const fingerprint = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const close = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-7, `${label}: ${a} vs ${b}`);
const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const cases = [[310,440],[390,330],[320,440],[360,256],[476,292],[740,720],[900,800],
  [368,227],[248,227],[248,180],[220,160],[844,220],[390,600],[1148,740]];
const React = { createElement: (type, props, ...children) => ({ type, props: props || {}, children }) };
const exports = {};
runInNewContext(transformSync(readFileSync(new URL('../src/components/TrailClearingStage.js', import.meta.url), 'utf8'), {
  babelrc: false, configFile: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code, { exports, require: (name) => {
  if (name === 'react') return { __esModule: true, default: React };
  if (name === 'react-native') return { View: 'View' };
  if (name === './TrailTerrain') return { TrailGround: 'TrailGround' };
  throw new Error('Unexpected clearing-stage dependency: ' + name);
} });
const descendants = (node) => !node || typeof node !== 'object' ? [] : [node,
  ...node.children.flat(Infinity).flatMap(descendants)];
let placements = 0;
const covered = new Set();
for (const route of ROUTES) for (const [width, height] of cases) {
  const input = { width, height, routeId: route.id, group: route.stageTone, trailMiles: route.miles };
  const battle = trailClearingBattleFrame(input);
  const walkLayout = finiteTrailLayout({ ...input, group: TRAIL_MAP_GROUPS[route.id] });
  const walkFrame = finiteTrailFrame(walkLayout, route.miles, 'cleared');
  const contacts = trailDestinationContacts(walkLayout.map);
  const sizes = trailActorMetrics(walkLayout);
  covered.add(battle.group);
  assert.equal(fingerprint(battle.trailLayout), fingerprint(walkLayout), `${route.id}: finale uses the exact walk layout, including route length and resolved biome`);
  assert.deepEqual(battle.trailFrame, walkFrame, 'There is no independent final-battle camera');
  close(battle.projection.scale, walkLayout.scaleX, 'Arrival scale is retained');
  close(battle.projection.left, walkFrame.translateX, 'Arrival horizontal camera is retained');
  close(battle.projection.top, walkFrame.translateY, 'Arrival vertical camera is retained');
  close(battle.ally.size, sizes.companionSize, 'Your companion does not grow when controls change');
  close(battle.enemy.size, sizes.companionSize, 'Waiting companion remains the same size');
  close(battle.player.size, sizes.humanWidth, 'Player remains beside the companion');
  close(battle.keeper.size, sizes.humanWidth, 'Keeper keeps the same overworld footprint');
  assert.equal(battle.player.facing, walkLayout.map.mirror ? 'left' : 'right');
  const bodies = [];
  for (const [key, contact] of [['player','player'],['ally','companion'],['enemy','opponent'],['keeper','keeper']]) {
    const actor = battle[key], projected = finiteTrailProject(walkLayout, walkFrame, contacts[contact]);
    assert.deepEqual(actor.source, contacts[contact], `${key} stays on its arrival contact`);
    close(actor.x, projected.x, `${key}: no sideways jump on entry`);
    close(actor.feet, projected.y, `${key}: no vertical jump on entry`);
    assert.ok(trailClearingContains(battle.sourceFloor, actor.source), `${key} is on the actual ledge`);
    const body = { left: actor.x - actor.size / 2, right: actor.x + actor.size / 2,
      top: actor.feet - (actor.height || actor.size), bottom: actor.feet };
    assert.ok(body.left >= -1e-7 && body.right <= width + 1e-7 && body.top >= -1e-7 && body.bottom <= height + 1e-7,
      `${route.id} ${width}x${height}: complete ${key} remains visible`);
    bodies.push(body);
    const attackingFeet = { x: actor.source.x + actor.lunge.x / battle.projection.scale,
      y: actor.source.y + actor.lunge.y / battle.projection.scale };
    assert.ok(trailClearingContains(battle.sourceFloor, attackingFeet), 'Attack contacts remain on the ledge');
  }
  for (let a = 0; a < bodies.length; a += 1) for (let b = a + 1; b < bodies.length; b += 1) {
    assert.ok(!overlap(bodies[a], bodies[b]), `${route.id}: the arrived party remains distinct`);
  }
  const nodes = descendants(exports.default({ frame: battle, children: { type: 'LiveBattleContent', props: {}, children: [] } }));
  const terrain = nodes.filter(({ type }) => type === 'TrailGround');
  assert.equal(terrain.length, 1, 'The final challenge renders the very same terrain component');
  assert.equal(terrain[0].props.layout, battle.trailLayout);
  assert.equal(terrain[0].props.frame, battle.trailFrame);
  assert.ok(nodes.some(({ type }) => type === 'LiveBattleContent'));
  placements += 1;
}
assert.deepEqual([...covered].sort(), Object.keys(TRAIL_MAP_GEOMETRY).sort());

const captures = [
  { frameWidth: 390, frameHeight: 780, width: 390, height: 440, headerHeight: 110, landscape: false },
  { frameWidth: 320, frameHeight: 530, width: 320, height: 260, headerHeight: 106, landscape: false },
  { frameWidth: 1400, frameHeight: 850, width: 1148, height: 796, headerHeight: 54, landscape: true },
  { frameWidth: 740, frameHeight: 282, width: 488, height: 230, headerHeight: 52, landscape: true },
  { frameWidth: 1000, frameHeight: 900, width: 1000, height: 610, headerHeight: 110, landscape: false },
  { frameWidth: 1000, frameHeight: 680, width: 1000, height: 400, headerHeight: 110, landscape: false },
];
for (const capture of captures) {
  const pane = trailBattleViewport(capture.frameWidth, capture.frameHeight, capture);
  assert.equal(pane.exact, true);
  close(pane.sceneWidth, capture.width, 'The actual scene rectangle keeps its width');
  close(pane.sceneHeight, capture.height, 'The actual scene rectangle keeps its height');
  close(pane.headerHeight, capture.headerHeight, 'The image keeps the same screen origin');
  for (const [width,height] of [[320,568],[740,320],[1440,900]]) {
    const resized = trailBattleViewport(width,height,capture);
    assert.ok(resized.sceneWidth > 0 && resized.sceneHeight > 0 && resized.actionHeight > 0);
    assert.ok(resized.sceneWidth <= width && resized.sceneHeight + resized.headerHeight <= height + 1e-7);
  }
}
for (const bounds of [{ width: 0, height: 0 }, { width: NaN, height: Infinity }]) {
  const frame = trailClearingBattleFrame(bounds);
  for (const value of [frame.image.left, frame.image.top, frame.image.width, frame.image.height, frame.ally.x, frame.ally.feet]) {
    assert.ok(Number.isFinite(value), 'Unmeasured inputs cannot emit invalid native styles');
  }
}
console.log(`ok   ${placements} finale frames: identical final walking camera, original terrain and four unchanged arrival bodies`);
console.log('ok   all sixteen actual ledges hold both companions, player, Keeper and bounded attack travel');
console.log('ok   portrait, desktop and short-landscape handoffs preserve the exact scene rectangle and remain responsive');
