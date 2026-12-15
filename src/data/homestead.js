import { getCreature } from './creatures';
import { BEDROOM, DOWNSTAIRS } from './maps';

// The walls, exits and major fixtures remain fixed. Every optional bay is
// two tiles wide, so a swap is safe on both floors and in the extension.
export const SUNROOM = {
  id: 'home', visualId: 'home-sunroom', name: 'Home — Sunroom', cols: 13, rows: 11,
  spawn: { x: 6, y: 9, facing: 'up' }, anchors: { door: { x: 6, y: 10 } },
  hint: 'Check the planters or step south to return to the dining room.',
  grid: [
    'WWHHHWWHHHWWW',
    'Wp.........pW',
    'W...........W',
    'W...........W',
    'W....xx.....W',
    'W...........W',
    'W....ff.....W',
    'W...........W',
    'W...........W',
    'W...........W',
    'WWWWWWDWWWWWW',
  ],
  zones: [
    { field: 'tile_home_dining', x0: 4, y0: 3, x1: 7, y1: 7, rug: true, sprite: 'roundRug' },
    { field: 'tile_home_door_rug', x0: 5, y0: 9, x1: 7, y1: 9, runner: true },
  ],
  furnishings: [
    { code: 'p', name: 'pottedFern', x: 1, y: 1, width: 1, height: 1 },
    { code: 'p', name: 'pottedFern', x: 11, y: 1, width: 1, height: 1 },
    { code: 'x', name: 'coffeeTable', x: 5, y: 4, width: 2, height: 1 },
    { code: 'f', name: 'sofaBack', x: 5, y: 6, width: 2, height: 1 },
  ],
  interactions: {
    x: { screen: 'homestead', params: { tab: 'garden' }, verb: 'Prepare', label: 'Tea table · use your harvest' },
    f: { screen: 'habit', params: { moduleId: 'meditation' }, verb: 'Sit', label: 'Window seat · a quiet moment' },
  },
};
export const ROOMS = { downstairs: DOWNSTAIRS, upstairs: BEDROOM, sunroom: SUNROOM };
export const ROOMS_LABEL = { downstairs: 'Living room', upstairs: 'Bedroom', sunroom: 'Sunroom' };
export const BUILD_PRICE = 16;
export const BAYS = [
  ['nook', 'downstairs', 'By the television', 1, 9],
  ['porch', 'downstairs', 'West of the door', 1, 15],
  ['alcove', 'downstairs', 'East of the door', 11, 15],
  ['window', 'upstairs', 'Dressing corner', 1, 4],
  ['landing', 'upstairs', 'Across from the stairs', 9, 5],
  ['den', 'upstairs', 'Reading corner', 6, 12],
  ['west', 'sunroom', 'West of the tea table', 1, 8],
  ['east', 'sunroom', 'East of the tea table', 9, 8],
].map(([id, room, label, x, y]) => ({ id, room, label, x, y }));
export const FURNITURE = [
  ['chest', 'Cedar chest', 'storageChest', 0, 2, 1.26, 'bag'],
  ['blossom', 'Meadow box', 'windowBox', 3, 2, 1.04],
  ['lamp', 'Brass lamp', 'floorLamp', 4, 1, 1.78],
  ['bench', 'Pine bench', 'readingBench', 5, 2, 1.35, 'habit'],
  ['books', 'Recipe shelf', 'bookshelf', 6, 2, 1.86, 'cookbook'],
  ['hearth', 'Stone fireplace', 'fireplace', 8, 2, 1.86],
  ['fern', 'Boston fern', 'pottedFern', 3, 1, 1.4],
  ['oakdesk','Carved writing desk','desk',6,2,1.52],
  ['teatable','Low tea table','coffeeTable',4,2,1.06],
  ['seat','Reading chair','armchair',5,1,1.37],
  ['pots','Kitchen herbs','herbPots',3,1,1.17],
  ['armoire','Carved armoire','wardrobe',8,2,2.04,'wardrobe'],
  ['wallclock','Mantel clock','wallClock',5,1,1.24],
  ['clock', 'Walnut side table', 'nightstand', 4, 1, 1.35],
].map(([id, name, art, price, width, visualHeight, screen]) => ({ id, name, art, price, width, visualHeight, screen }));
export const GUESTS = [
  { id: 'maple', name: 'Coach Maple', kind: 'coach', line: 'Remember when I called you here that first morning? It feels like home now.' },
  { id: 'rowan', name: 'Rowan', kind: 'rowan', line: 'Shale still checks the bench for you every morning. He gets there before I do.' },
  { id: 'nia', name: 'Nia', kit: 'hero_woman', outfit: 'spark', line: 'I leave a little mint by the window. Even in winter the whole room smells like summer.' },
  { id: 'beck', name: 'Beck', kit: 'hero_man', outfit: 'pace', line: 'I know that oak grain. The bridge boards came from the same mill.' },
  { id: 'finch', name: 'Finch', kit: 'hero_nonbinary', outfit: 'grove', line: 'Every trail town has a house I remember. I’ll remember the tea here.' },
  { id: 'kit', name: 'Kit', kit: 'hero_nonbinary', outfit: 'pace', line: 'Listen to the little feet in the other room. That’s how I found the rhythm for my new tune.' },
  { id: 'oren', name: 'Oren', kit: 'hero_man', outfit: 'spark', line: 'My little one wanted to know where your companions sleep. Now I can tell them.' },
];
export const HABITATS = [
  { id: 'nest', name: 'Quilted bed', art: 'wovenRug', price: 0, verb: 'curls up in the patchwork quilt' },
  { id: 'grove', name: 'Fern nest', art: 'gardenHerbs', price: 4, verb: 'peeks through the leaves' },
  { id: 'brook', name: 'Pebble pool', art: 'laneLilies', price: 4, verb: 'makes tiny ripples in the pool' },
  { id: 'stone', name: 'Boulder den', art: 'mossRock', price: 4, verb: 'finds the warmest stone' },
];
export const CROPS = [
  { id: 'mint', name: 'Mint', art: 'gardenHerbs', dish: 'Mint tea', seconds: 12, description: 'Steep the leaves in the green teapot.' },
  { id: 'berry', name: 'Sunberry', art: 'gardenFlowers', dish: 'Sunberry tart', seconds: 20, description: 'Fold the berries into pastry and bake until golden.' },
  { id: 'bean', name: 'Snap bean', art: 'gardenTrellis', dish: 'Garden stew', seconds: 30, description: 'Simmer the pods in a pot with the kitchen herbs.' },
];
export function homeOf(state) {
  return {
    owned: ['chest'], layout: {}, guest: null, visitors: {}, plots: [], expanded: false,
    pantry: {}, dishes: {}, meals: 0, harvests: 0, beds: {}, trophy: 'start', photo: null,
    ...(state.meta.homestead || {}),
  };
}
export function canHost(state, guest) {
  return guest && (!!guest.kind || !!state.meta.lane?.met?.[guest.id]);
}
export function plotState(plot, now) {
  const crop = CROPS.find((c) => c.id === plot?.crop);
  if (!crop) return { empty: true, status: 'Ready for seeds' };
  if (!plot.readyAt) return { crop, dry: true, status: 'Needs water' };
  const left = Math.ceil((plot.readyAt - now) / 1000);
  return { crop, ready: left <= 0, status: left <= 0 ? 'Ready to harvest' : 'Growing · ' + left + 's' };
}
export function trophyList(state) {
  const h = homeOf(state);
  return [
    { id: 'start', name: 'First morning', note: 'Walked Sunkist Lane with Rowan and Shale.', color: '#efba5a' },
    h.harvests > 0 && { id: 'harvest', name: 'Green thumb', note: 'Gathered a harvest at home.', color: '#85cf85' },
    h.meals >= 3 && { id: 'table', name: 'Open table', note: 'Shared three garden meals.', color: '#ef9c66' },
    state.stats.workoutsDone >= 1 && { id: 'train', name: 'Quest Fitness', note: 'Completed a gym session.', color: '#9accec' },
    state.stats.battlesWon >= 1 && { id: 'combat', name: 'First victory', note: 'Won a challenge together.', color: '#ef9caa' },
    Object.values(state.trails?.progress || {}).some((entry) => entry.pin)
      && { id: 'pin', name: 'Keeper star', note: 'Won a trail pin.', color: '#dec1fe' },
  ].filter(Boolean);
}
export function printsOf(state) {
  return [
    ...Object.values(state.meta.wilderness?.routes || {}).map((r) => r.photo).filter((p) => p?.routeId && getCreature(p.memberId))
      .map((p) => ({ ...p, id: 'route-' + p.routeId })),
    ...Object.values(homeOf(state).visitors).filter((p) => p?.id && getCreature(p.memberId)),
  ];
}
export const BAY_DOOR = { x: 13, y: 6 };
export const BACK_FROM_SUN = { x: 12, y: 6, facing: 'left' };
export const PLOTS = [
  ['downstairs', 1, 6], ['sunroom', 3, 2], ['sunroom', 8, 2],
].map(([room, x, y], index) => ({ room, x, y, index }));

// Reserve footprints for visitors and companions in both input modes. The
// sprite layer draws them while the navigation grid keeps feet from merging.
function residents(state, home, room, night) {
  const result = [];
  const guest = GUESTS.find((g) => g.id === home.guest);
  if (guest && room === 'downstairs') {
    result.push({ ...guest, line:state.meta.rowanWins===2 ? guest.line?.replaceAll('Shale','Cairn') : guest.line, kind: guest.kind || 'resident', x: 6, y: 6, facing: 'left', pose: 'talk' });
    if (guest.id === 'rowan') result.push({ id: 'guest-shale', name: state.meta.rowanWins===2?'Cairn':'Shale', x: 6, y: 4, spriteKey: state.meta.rowanWins===2?'monolithound':getCreature(getCreature('pebblepup').evolvesTo).sprite, facing: 'down', line: 'A heavy tail thumps against the table leg.' });
  }
  const beds = [
    ['downstairs', 10, 5], ['upstairs', 5, 4], ['downstairs', 2, 11],
    home.expanded ? ['sunroom', 9, 5] : ['upstairs', 6, 8],
    home.expanded ? ['sunroom', 2, 5] : ['downstairs', 10, 13],
  ];
  let i = 0;
  state.party.forEach((member, index) => {
    const creature = getCreature(member.id);
    if (index === state.activeIndex || !creature) return;
    const bed = beds[i++];
    if (!bed || room !== bed[0]) return;
    const habitat = HABITATS.find((h) => h.id === home.beds[index]) || HABITATS[0];
    result.push({ id: 'housemate-' + index, name: member.pathName || creature.name, spriteKey: creature.sprite, growthPath:member.growthPath, habitat, index,
      x: bed[1], y: bed[2], facing: 'down', pose: night ? 'sleep' : 'sit',
      line: (member.pathName || creature.name) + ' ' + (night ? 'is fast asleep. The room falls quiet.' : habitat.verb + ' as you walk over.') });
  });
  return result;
}
export function furnishHome(base, room, state, night = false) {
  const h = homeOf(state);
  const grid = base.grid.map((row) => [...row]);
  const furnishings = base.furnishings.slice();
  const housemates = residents(state, h, room, night);
  const extras = [];
  const add = (x, y, code, interaction, fixture) => {
    grid[y][x] = code;
    furnishings.push({ x, y, code, width: 1, height: 1, facing: 'down', interaction, ...fixture });
  };
  const page = (tab, label, params = {}) => ({ screen: 'homestead', params: { tab, ...params }, label, verb: 'Open' });
  for (const spot of BAYS.filter((s) => s.room === room)) {
    const item = FURNITURE.find((f) => f.id === h.layout[spot.id] && h.owned.includes(f.id));
    if (!item) continue;
    const interaction = item.screen ? { screen: item.screen, label: item.name, params: item.screen === 'habit' ? { moduleId: 'meditation' } : {} }
      : page('room', item.name + ' · rearrange', { bay: spot.id, room });
    add(spot.x, spot.y, 'g', interaction, { name: item.art, width: item.width, visualHeight: item.visualHeight });
    if (item.width === 2) grid[spot.y][spot.x + 1] = 'g';
  }
  for (const person of housemates) {
    add(person.x, person.y, 'z', { label: person.name, verb: 'Say hello', homeLine: person.line, speaker: person.name });
  }
  for (const plot of PLOTS.filter((item) => item.room === room)) {
    add(plot.x, plot.y, 'z', page('garden', 'Garden box · tend your plants', { plot: plot.index }));
    extras.push({ ...plot, crop: h.plots[plot.index], kind: 'plot' });
  }
  if (room === 'downstairs') {
    add(BAY_DOOR.x, BAY_DOOR.y, 'z', h.expanded ? { homeDoor: true, label: 'Garden arch · enter the sunroom', verb: 'Enter' }
      : page('room', 'East wall · build a sunroom', { expansion: true }));
    extras.push({ ...BAY_DOOR, kind: 'arch', built: h.expanded });
    extras.push({ x: 4, y: 8, kind: 'mantel', trophy: trophyList(state).find((t) => t.id === h.trophy),
      print: printsOf(state).find((p) => p.id === h.photo) });
    add(4, 8, 'W', page('wall', 'Memory shelf · hang a photo or trophy'), { width: 2 });
  }
  const interactions = room === 'downstairs' ? {
    ...base.interactions, u: page('garden', 'Cooker · prepare your harvest'),
  } : base.interactions;
  return { ...base, furnishings, interactions, grid: grid.map((row) => row.join('')), housemates, homeExtras: extras };
}
