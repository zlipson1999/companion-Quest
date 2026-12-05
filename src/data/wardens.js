// Trail Wardens. A Warden is a person who battles WITH a companion —
// same loop as Rowan in the gym, not a creature standing in as the HP bar.
//
// Grove keeps the original six obstacle partners. Horizon capstones each
// bring a new obstacle (still uncleared, never caught). Approach trails
// use the original six as junior keepers.
//
// Sprite prefixes reuse the existing walk kits. No new character pipeline.

export const WARDENS = {
  maple: {
    name: 'Keeper Ash', kit: 'hero_woman',
    line: 'Maple Trail is mine to keep. Sludge has been waiting.',
  },
  cairn: {
    name: 'Keeper Flint', kit: 'hero_man',
    line: 'The stones remember who came back. Doze does not.',
  },
  gale: {
    name: 'Keeper Wren', kit: 'hero_nonbinary',
    line: 'Open country. Grumble runs it with me.',
  },
  canopy: {
    name: 'Keeper Moss', kit: 'hero_woman',
    line: 'Shade is a kind of work. Slump still has to lose.',
  },
  rill: {
    name: 'Keeper Brine', kit: 'hero_man',
    line: 'Drink, then step. Cramp is the lesson.',
  },
  ember: {
    name: 'Keeper Cinder', kit: 'hero_nonbinary',
    line: 'The Grade does not applaud overwork. Burnout still stands.',
  },

  saltglass: {
    name: 'Keeper Pearl', kit: 'hero_woman',
    line: 'The strand teaches the bottle. Sludge first.',
  },
  tideglass: {
    name: 'Warden Shell', kit: 'hero_man',
    line: 'Blackwave is mine. Dryspell has the tide.',
  },
  suncrack: {
    name: 'Keeper Ochre', kit: 'hero_nonbinary',
    line: 'Heat first. Grumble walks this shelf with me.',
  },
  redmesa: {
    name: 'Warden Glass', kit: 'hero_woman',
    line: 'The mesa does not rush. Scald does not sit.',
  },
  reedwalk: {
    name: 'Keeper Reed', kit: 'hero_man',
    line: 'Night in the marsh. Doze still wants five more minutes.',
  },
  moonfen: {
    name: 'Warden Lotus', kit: 'hero_woman',
    line: 'The delta is still water. Bogey is the slump that will not float.',
  },
  needlesnow: {
    name: 'Keeper Needle', kit: 'hero_nonbinary',
    line: 'Snow likes bedtime. Doze does not.',
  },
  frostpine: {
    name: 'Warden Rime', kit: 'hero_man',
    line: 'The cavern keeps night. Hush has to yield.',
  },
  echorail: {
    name: 'Keeper Bell', kit: 'hero_woman',
    line: 'The rail remembers yesterday. Sludge is the mute day.',
  },
  copper: {
    name: 'Warden Ring', kit: 'hero_nonbinary',
    line: 'Steam and copper. Mute is a streak that stopped ringing.',
  },
  cometgrass: {
    name: 'Keeper Dawn', kit: 'hero_woman',
    line: 'Morning is the prairie\'s hour. Sludge slept it.',
  },
  starfall: {
    name: 'Warden Comet', kit: 'hero_man',
    line: 'The miles are the point. Stall never left the gate.',
  },
  honeyfall: {
    name: 'Keeper Comb', kit: 'hero_nonbinary',
    line: 'Eat, then walk. Sludge skipped lunch.',
  },
  amber: {
    name: 'Warden Wax', kit: 'hero_woman',
    line: 'The orchard feeds the work. Hollow is a coffee-only day.',
  },
  staticridge: {
    name: 'Keeper Spark', kit: 'hero_man',
    line: 'The ridge likes a heartbeat. Grumble is yesterday\'s climb.',
  },
  thunderstep: {
    name: 'Warden Horn', kit: 'hero_nonbinary',
    line: 'Storms are weather you trained in. Doldrum never started.',
  },
  rootwater: {
    name: 'Keeper Prop', kit: 'hero_woman',
    line: 'Rest is training. Cramp skipped the water and the pause.',
  },
  mangrove: {
    name: 'Warden Grove', kit: 'hero_man',
    line: 'The maze is kinder when you stop. Overrun will not.',
  },
  ringwood: {
    name: 'Keeper Ring', kit: 'hero_nonbinary',
    line: 'A ring is a ring. Slump would skip the year.',
  },
  deephorizon: {
    name: 'Warden Spiral', kit: 'hero_woman',
    line: 'Ruins are kept promises. Blank is the day you erased.',
  },
};

export function getWarden(routeId) {
  return WARDENS[routeId] || null;
}

export default WARDENS;
