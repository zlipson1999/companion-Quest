// Waiting opponents use persistent contacts on the destination's real floor.
// Exercise actual JSX as well as geometry, including mirrored route variants.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import { ROUTES, wardenBattle } from '../src/data/routes.js';
import { getWarden } from '../src/data/wardens.js';
import { getCreature } from '../src/data/creatures.js';
import * as finite from '../src/data/finiteTrail.js';
import * as destination from '../src/data/trailDestination.js';
import * as party from '../src/data/trailParty.js';
import * as rendering from '../src/data/trailRendering.js';
import * as characters from '../src/data/characters.js';
import * as outfits from '../src/data/outfits.js';
import * as biomes from '../src/data/trailBiomes.js';
import { trailClearingBattleFrame, trailClearingContains } from '../src/data/trailClearingFrame.js';
import { TRAIL_MAP_GEOMETRY, TRAIL_MAP_GROUPS } from '../src/data/trailMapGeometry.js';

const React = { createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
  useMemo: (compute) => compute(), Fragment: 'Fragment' };
const exports = {};
runInNewContext(transformSync(readFileSync(new URL('../src/components/TrailScene.js', import.meta.url), 'utf8'), {
  babelrc: false, configFile: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code, { exports, require: (name) => {
  if (name === 'react') return { __esModule: true, default: React, ...React };
  if (name === 'react-native') return { View: 'View', PixelRatio: { get: () => 2 } };
  if (name === '../data/characters') return characters;
  if (name === '../data/outfits') return outfits;
  if (name === '../data/trailBiomes') return biomes;
  if (name === '../data/finiteTrail') return finite;
  if (name === '../data/trailDestination') return destination;
  if (name === '../data/trailParty') return party;
  if (name === '../data/trailRendering' || name === '../data/trailRendering.js') return rendering;
  if (name === '../data/sceneArt') return { TRAIL_SCENE_GROUPS: TRAIL_MAP_GROUPS };
  if (name === '../data/characterArt') return { HUMAN_WORLD_ASPECT: 1.5, WALK_CYCLE: [1,0,2,0] };
  if (name === './TrailTerrain') return { TrailGround: 'TrailGround' };
  if (['./PixelSprite', './ScrollingTrail'].includes(name)) return { __esModule: true, default: name.slice(2) };
  throw new Error('Unexpected destination dependency: ' + name);
} });

const children = (node) => (node?.children || []).flat(Infinity).filter(Boolean);
const descendants = (node) => !node || typeof node !== 'object' ? [] : [node,
  ...children(node).flatMap(descendants)];
const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-7,
  `${label}: ${actual} != ${expected}`);
const plain = (value) => JSON.parse(JSON.stringify(value));
const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const bodyFor = (nodes, id) => {
  const anchor = nodes.find(({ props }) => props.testID === id);
  assert.ok(anchor, id + ' exists in the real scene');
  const body = children(anchor).find(({ props }) => props?.style?.width > 0 && props.style.height > 0);
  assert.ok(body, id + ' has a measurable complete sprite envelope');
  return { id, left: anchor.props.style.left + body.props.style.left,
    right: anchor.props.style.left + body.props.style.left + body.props.style.width,
    top: anchor.props.style.top + body.props.style.top,
    bottom: anchor.props.style.top,
    x: anchor.props.style.left, y: anchor.props.style.top };
};

const sizes = [
  [390,600], [320,440], [900,650], [844,220], [476,292], [248,180], [220,160],
];
const companion = { creature: getCreature('sproutle') };
let checked = 0;
const coveredGroups = new Set();
for (const route of ROUTES) {
  const keeper = { ...getWarden(route.id), creature: getCreature(route.warden) };
  const battle = wardenBattle(route);
  assert.equal(keeper.name, battle.trainer);
  assert.equal(keeper.kit, battle.trainerKit);
  assert.equal(keeper.creature.id, battle.creatureId);
  for (const [width, height] of sizes) {
    const layout = finite.finiteTrailLayout({ width, height, routeId: route.id,
      group: TRAIL_MAP_GROUPS[route.id], trailMiles: route.miles });
    const contacts = destination.trailDestinationContacts(layout.map);
    const battleFrame = trailClearingBattleFrame({ width, height, routeId: route.id });
    coveredGroups.add(layout.map.group);
    assert.deepEqual(contacts.keeper, battleFrame.sourceActors.keeper,
      'Journey and battle use the same Keeper floor contact');
    assert.deepEqual(contacts.opponent, battleFrame.sourceActors.enemy,
      'The already-visible companion stays on its real battle contact');
    for (const actor of ['player', 'companion', 'keeper', 'opponent']) {
      assert.ok(trailClearingContains(contacts.floor, contacts[actor]),
        `${route.id}: ${actor} has its own foot position inside the annotated clearing`);
    }

    for (const fraction of [0,0.4,0.8,0.94,0.98,1]) {
      const frame = finite.finiteTrailFrame(layout, route.miles * fraction);
      const waiting = destination.trailWaitingPair(layout, frame);
      assert.deepEqual(waiting.keeper.source, contacts.keeper, 'Progress cannot move the waiting Keeper');
      assert.deepEqual(waiting.companion.source, contacts.opponent, 'Progress cannot move the waiting companion');
      const rendered = exports.TrailDestination({ layout, frame, keeper, group: layout.map.group });
      const nodes = descendants(rendered);
      const actorSprites = nodes.filter(({ type }) => type === 'PixelSprite');
      assert.equal(actorSprites.length, 2, 'Both waiters exist before and after arrival');
      assert.equal(actorSprites[0].props.spriteKey, characters.wardenSprite(battle.trainerKit, 'down', 0));
      assert.equal(actorSprites[1].props.spriteKey, keeper.creature.sprite, 'The visible opponent is this exact route creature');
      assert.ok(actorSprites.every(({ props }) => props.walking === false && props.bob === false),
        'Neither waiting actor walks with the approaching party');
      for (const [id, source] of [['trail-keeper', contacts.keeper], ['trail-keeper-companion', contacts.opponent]]) {
        const body = bodyFor(nodes, id);
        close(body.x, (source.x - frame.cameraX) * layout.scaleX, 'Waiter uses the terrain horizontal camera');
        close(body.y, (source.y - frame.cameraY) * layout.scaleY, 'Waiter uses the terrain vertical camera');
      }
    }

    const frame = finite.finiteTrailFrame(layout, route.miles);
    const party = exports.TrailParty({ layout, motion: { frame, walking: false, cycle: 0 },
      playerGender: 'man', playerOutfit: 'grove', companion, group: layout.map.group });
    const waiters = exports.TrailDestination({ layout, frame, keeper, group: layout.map.group });
    const nodes = [...descendants(party), ...descendants(waiters)];
    const bodies = ['trail-hiker', 'trail-companion', 'trail-keeper', 'trail-keeper-companion'].map((id) => bodyFor(nodes, id));
    for (const body of bodies) {
      assert.ok(body.left >= 0 && body.right <= width && body.top >= 0 && body.bottom <= height,
        `${route.id} ${width}x${height}: the complete ${body.id} is visible on arrival`);
      const source = { x: body.x / layout.scaleX + frame.cameraX, y: body.y / layout.scaleY + frame.cameraY };
      assert.ok(trailClearingContains(contacts.floor, source), `${body.id} stands on the clearing, not the vista or vegetation`);
    }
    for (let a = 0; a < bodies.length; a += 1) for (let b = a + 1; b < bodies.length; b += 1) {
      assert.ok(!overlap(bodies[a], bodies[b]), `${route.id}: ${bodies[a].id} and ${bodies[b].id} have separate arrival space`);
    }
    const cleared = finite.finiteTrailFrame(layout, route.miles, 'cleared');
    assert.deepEqual(plain(exports.TrailDestination({ layout, frame: cleared, keeper, group: layout.map.group })),
      plain(waiters), 'Clearing the trail does not respawn, relocate or replace its resident pair');
    checked += 1;
  }
}
assert.deepEqual([...coveredGroups].sort(), Object.keys(TRAIL_MAP_GEOMETRY).sort(), 'All sixteen destination landscapes are covered');
assert.equal(exports.TrailDestination({ keeper: null }), null, 'Missing route data cannot invent a generic opponent');
console.log(`ok   ${checked} waiting-pair layouts: exact Keeper/companion identity, persistent world contacts, camera projection and clear arrival spacing`);
console.log('ok   all sixteen clearing floors and mirrored routes keep both parties visible; cleared state preserves the resident pair');
