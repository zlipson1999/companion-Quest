// Run the real Backpack screen's handlers. Slot selection is inspection;
// explicit actions still reach the existing inventory reducer contract.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { transformSync } from '@babel/core';
import * as battleMoves from '../src/data/battleMoves.js';
import * as exercises from '../src/data/exercises.js';
import * as items from '../src/data/items.js';
import * as charms from '../src/data/charms.js';
import * as badges from '../src/data/badges.js';
import * as goals from '../src/data/goals.js';
import * as quests from '../src/data/quests.js';
import * as cardioMaths from '../src/state/cardioMaths.js';
import { gymCheckInStats } from '../src/state/gymCheckIns.js';
import * as layout from '../src/components/backpackLayout.js';
import { packColors } from '../src/theme/packColors.js';

const source = readFileSync(new URL('../src/screens/BagScreen.js', import.meta.url), 'utf8');
const compiled = transformSync(source, { babelrc: false, configFile: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code;
const reducerSource = readFileSync(new URL('../src/state/GameContext.js', import.meta.url), 'utf8');
const reducer = runInNewContext(reducerSource.slice(reducerSource.indexOf('function reducer('), reducerSource.indexOf('const GameContext =')) + '\nreducer;', {
  CHARM_BY_ID: charms.CHARM_BY_ID,
  getItem: items.getItem,
  // Inventory ownership uses the actual reducer branches. Effects and module
  // rewards have their own gates; this screen only chooses the item/action.
  updateActive: (state, fn) => ({ ...state, party: state.party.map((member, index) => index === state.activeIndex ? fn(member) : member) }),
  applyEffect: (member) => member,
  logModule: (state) => state,
});

function fixture() {
  return {
    party: [{ id: 'sproutle', name: 'Sproutle', charm: null }, { id: 'emberling', name: 'Emberling', charm: null }], activeIndex: 0,
    credits: 37, goalId: 'root', settings: {}, stats: { machineSessions: { treadmill: 21 } },
    history: {}, gymCheckIns: [], cardioSessions: [], trails: { progress: {} },
    quests: { active: [], completed: [], tokens: {} },
    discoveredCharms: { 'second-wind-band': true, 'morning-dew': true },
    bag: { apple: 1, water: 2, knot: 3, 'second-wind-band': 1, 'morning-dew': 1 },
  };
}

function mount(initialState, width, height = 780) {
  let state = structuredClone(initialState), tree, stateIndex = 0, refIndex = 0;
  const states = [], refs = [], dispatched = [], navigation = [], sounds = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useMemo: (fn) => fn(),
    useState: (initial) => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], (value) => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
    },
    useRef: (initial) => { const index = refIndex++; return refs[index] || (refs[index] = { current: initial }); },
  };
  const companion = () => {
    const member = state.party[state.activeIndex];
    return member ? { ...member, level: 4, bond: 20, creature: { name: member.name, sprite: member.id } } : null;
  };
  const components = Object.fromEntries(['Screen', 'PixelText', 'PixelButton', 'PixelSprite', 'CardioHistoryList', 'GymCheckInList', 'FieldCard'].map((key) => [key, key]));
  const dependencies = {
    react: { __esModule: true, default: React, ...React },
    'react-native': { View: 'View', ScrollView: 'ScrollView', useWindowDimensions: () => ({ width, height }) },
    '../components': components,
    '../components/FieldJournal': {},
    '../components/InventorySlot': { __esModule: true, default: 'InventorySlot' },
    '../components/TrailManualMark': { __esModule: true, default: 'TrailManualMark' },
    '../components/InterfaceGlyph': { __esModule: true, default: 'InterfaceGlyph' },
    '../components/TokenSprite': { __esModule: true, default: 'TokenSprite' },
    '../components/BackpackFrame': { __esModule: true, default: 'BackpackFrame', BackpackPocket: 'BackpackPocket', BackpackSectionTitle: 'BackpackSectionTitle', BackpackWell: 'BackpackWell', EmptyInventorySlot: 'EmptyInventorySlot', packColors },
    '../components/backpackLayout': layout,
    '../theme': { palette: {}, space: {}, tokens: {} },
    '../state': { gymCheckInStats, useCompanion: companion, useParty: () => ({ members: state.party }), useGame: () => ({ state, dispatch: (action) => { dispatched.push(action); state = reducer(state, action); } }) },
    './navContext': { useNav: () => ({ navigate: (name) => navigation.push(name), goBack: () => navigation.push('back'), back: { label: 'Back to Town' } }) },
    '../audio': { playSfx: (name) => sounds.push(name) },
    '../data/battleMoves': battleMoves, '../data/exercises': exercises, '../data/items': items, '../data/charms': charms, '../data/badges': badges,
    '../data/goals': goals, '../state/cardioMaths': cardioMaths, '../data/quests': quests,
    '../modules': { todayKey: () => '2026-12-03' },
  };
  const exports = {};
  runInNewContext(compiled, { exports, requestAnimationFrame: (fn) => fn(), require: (name) => {
    assert.ok(name in dependencies, `Unexpected backpack dependency ${name}`);
    return dependencies[name];
  } });
  const render = () => { stateIndex = 0; refIndex = 0; tree = exports.default(); };
  const nodes = (value) => {
    if (Array.isArray(value)) return value.flatMap(nodes);
    if (!value || typeof value !== 'object' || !('type' in value)) return [];
    if (typeof value.type === 'function') return nodes(value.type(value.props));
    return [value, ...Object.values(value.props).flatMap(nodes)];
  };
  const find = (type, label) => nodes(tree).find((node) => node.type === type && (label === undefined || node.props.label === label));
  const press = (type, label) => {
    const node = find(type, label);
    assert.ok(node, `${width}px: reachable ${type} ${label}`);
    assert.equal(!!node.props.disabled, false);
    node.props.onPress(); render();
  };
  render();
  return { find, press, nodes: () => nodes(tree), dispatched, navigation, sounds, state: () => state,
    change: (fn) => { state = fn(state); render(); } };
}

for (const [width, height] of [[360, 640], [390, 780], [768, 780], [1280, 800], [844, 390], [667, 375]]) {
  const app = mount(fixture(), width, height);
  assert.equal(app.nodes().filter((node) => node.type === 'BackpackPocket').length, 6, 'All six pockets remain reachable');
  const open = (label) => app.press('BackpackPocket', label);
  const inspect = (label) => app.press('InventorySlot', label);
  const act = (label) => app.press('PixelButton', label);
  const count = () => app.dispatched.length;

  inspect('Morning Dew');
  assert.equal(count(), 0, 'Selecting a charm never equips it');
  act('Equip on Sproutle');
  assert.equal(app.state().party[0].charm, 'morning-dew');
  assert.equal(app.state().bag['morning-dew'], 0, 'Equipping transfers the actual copy out of the pack');
  assert.equal(app.find('InventorySlot', 'Morning Dew').props.status, 'WORN', 'Zero-spare equipped charm stays inspectable');
  assert.equal(app.find('InventorySlot', 'Morning Dew').props.quantity, 0, 'No fabricated spare quantity');
  act("Take off Sproutle's charm");
  assert.equal(app.state().party[0].charm, null);
  assert.equal(app.state().bag['morning-dew'], 1, 'Removing returns the actual copy');

  act('Equip on Sproutle');
  inspect('Second Wind Band');
  act('Equip on Sproutle');
  assert.equal(app.state().party[0].charm, 'second-wind-band');
  assert.equal(app.state().bag['morning-dew'], 1, 'Replacing a charm returns the previous one');
  app.change((state) => ({ ...state, activeIndex: 1 }));
  assert.ok(!app.find('PixelButton', 'Equip on Sproutle'), 'Actions follow the current companion');
  assert.ok(!app.find('PixelButton', 'Equip on Emberling'), 'A copy worn by another member cannot be equipped again');
  inspect('Morning Dew');
  act('Equip on Emberling');
  assert.equal(app.state().party[1].charm, 'morning-dew');
  assert.equal(app.state().party[0].charm, 'second-wind-band');

  open('Smoothies & Snacks');
  let before = count();
  inspect('Crisp Apple');
  assert.equal(count(), before, 'Selecting food never consumes it');
  act('Use');
  assert.equal(app.dispatched.at(-1).type, 'USE_ITEM');
  assert.equal(app.dispatched.at(-1).payload.itemId, 'apple');
  assert.equal(app.state().bag.apple, 0);
  assert.ok(!app.find('InventorySlot', 'Crisp Apple'), 'The last consumed item leaves the visible collection');
  assert.ok(app.find('InventorySlot', 'Spring Water'), 'Another owned item remains selectable');
  assert.equal(app.state().credits, 37, 'Inventory actions do not alter credits');

  open('Kinship Knots');
  before = count(); inspect('Kinship Knot');
  assert.equal(count(), before, 'Knots are inspected, never consumed in the backpack');
  assert.ok(!app.find('PixelButton', 'Use'));
  open('Badge Case');
  assert.equal(app.nodes().filter((node) => node.type === 'InventorySlot').length, badges.REGIONAL_BADGES.length);
  assert.ok(app.nodes().filter((node) => node.type === 'InventorySlot').every((node) => node.props.faded));
  open('Personal Items'); assert.ok(!app.find('PixelButton', 'Use'));
  open('Phone');
  assert.ok(app.find('CardioHistoryList'));
  assert.ok(app.find('GymCheckInList'));
  act('Log / Update Weight'); assert.equal(app.navigation.at(-1), 'options');
  const frame = app.find('BackpackFrame').props;
  act(frame.wide && !frame.compact ? 'Your Team' : 'Team'); assert.equal(app.navigation.at(-1), 'party');
  act('Back to Town'); assert.equal(app.navigation.at(-1), 'back');

  const noCompanion = fixture(); noCompanion.party = []; noCompanion.discoveredCharms = {};
  const fresh = mount(noCompanion, width, height);
  assert.ok(fresh.find('InventorySlot', 'Crisp Apple'), 'Fresh packs open their provisions');
  fresh.press('PixelButton', 'Use');
  assert.equal(fresh.dispatched.length, 0, 'Using food without a companion never consumes it');
}

// Render the actual frame and pocket controls to verify the short viewport's
// layout choices and height budget, including the observed 58px practice bar.
const frameExports = {};
const frameReact = { createElement: (type, props, ...children) => ({ type, props: { ...props, children } }), useState: (value) => [value, () => {}] };
const frameDependencies = {
  '../state/useReducedMotion': { __esModule:true, default:()=>false },
  react: { __esModule: true, default: frameReact, ...frameReact },
  'react-native': { View: 'View', Pressable: 'Pressable', ScrollView: 'ScrollView', StyleSheet: { absoluteFillObject: {} } },
  './PixelText': { __esModule: true, default: 'PixelText' }, './PixelSprite': { __esModule: true, default: 'PixelSprite' },
  './InterfaceGlyph': { __esModule: true, default: 'InterfaceGlyph' }, './WorldSurface': { __esModule: true, default: 'WorldSurface' },
  '../theme': { tokens: {} }, '../theme/TextSurfaceContext': { __esModule: true, default: { Provider: 'Provider' } },
  '../theme/packColors': { packColors },
};
runInNewContext(transformSync(readFileSync(new URL('../src/components/BackpackFrame.js', import.meta.url), 'utf8'), {
  babelrc: false, configFile: false, plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code, { exports: frameExports, require: (name) => {
  assert.ok(name in frameDependencies, `Unexpected frame dependency ${name}`); return frameDependencies[name];
} });
assert.equal(frameExports.packColors, packColors, 'The actual frame re-exports the shared carried-pack palette');
for (const [width, height, shortLandscape, sideRail, split] of [[360, 640, false, false, false], [390, 780, false, false, false],
  [1280, 800, false, true, true], [844, 390, true, true, true], [667, 375, true, true, false]]) {
  const app = mount(fixture(), width, height);
  const frame = app.find('BackpackFrame').props;
  assert.equal(frame.compact, shortLandscape, `${width}×${height}: height-aware mode`);
  assert.equal(frame.wide, sideRail, `${width}×${height}: appropriate pocket navigation`);
  assert.equal(layout.backpackLayout(width, height).splitInventory, split, 'Short landscape splits only when the panes have room');
  if (!shortLandscape) continue;
  assert.equal(frame.navigation.props.style.width, 144, 'Short landscape moves pockets into a compact side rail');
  assert.equal(frame.header.props.style.height, 44);
  assert.equal(frame.footer.props.style.height, 50);
  assert.equal(frame.footer.props.style.flexDirection, 'row', 'Status and navigation share one footer row');
  const pockets = app.nodes().filter((node) => node.type === 'BackpackPocket');
  assert.equal(pockets.length, 6);
  pockets.forEach((node) => {
    assert.ok(node.props.compact && node.props.stacked);
    const control = frameExports.BackpackPocket(node.props);
    const controlStyle = control.props.style({ pressed: false, hovered: false })[0];
    assert.ok(controlStyle.minHeight >= 44, 'Compacting never removes the touch minimum');
  });
  assert.ok(app.nodes().filter((node) => node.type === 'BackpackSectionTitle').every((node) => node.props.compact));
  const rendered = frameExports.default(frame);
  const handlePad = rendered.props.style[0].paddingTop;
  const shell = rendered.props.children[1].props.style;
  assert.equal(shell.backgroundColor, packColors.leather, 'The actual shell uses the shared leather color');
  assert.equal(shell.borderColor, packColors.edge, 'The actual shell uses the shared edge color');
  const screen = app.find('Screen').props.style;
  const viewport = height - 58 - screen.paddingTop - screen.paddingBottom - handlePad
    - shell.paddingVertical * 2 - shell.borderWidth - shell.borderBottomWidth
    - frame.header.props.style.height - frame.header.props.style.marginBottom - frame.footer.props.style.height;
  assert.ok(viewport >= 180, `${width}×${height}: inventory retains ${viewport}px beneath the practice bar`);
}
console.log('ok     backpack: six pockets, inspect/use separation, charm ownership, active companion changes, zero-spare charms, tracker/navigation, and usable short-landscape frames at six sizes');
