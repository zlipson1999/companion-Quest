// Original battle clearings, authored separately from the travelling vistas.
// PNG bytes are preserved; four outdoor scenes share each source sheet.
const SHEETS = {
  a: require('../../assets/handheld-world/battle-v3/battle-a.png'),
  b: require('../../assets/handheld-world/battle-v3/battle-b.png'),
  c: require('../../assets/handheld-world/battle-v3/battle-c.png'),
  d: require('../../assets/handheld-world/battle-v3/battle-d.png'),
};

function panel(id, sheet, column, row, solidFrom) {
  return {
    id, source: SHEETS[sheet], width: 760, height: 504,
    sheet: [1536, 1024], frame: [column * 768 + 4, row * 512 + 4, 760, 504],
    // Conservative start of unobstructed floor across the central combat band.
    // Camera framing uses this line, never a painted platform or invisible pad.
    solidFrom,
  };
}

export const BATTLE_SCENE_ART = {
  forest: panel('forest', 'a', 0, 0, 0.44),
  meadow: panel('meadow', 'a', 1, 0, 0.40),
  coast: panel('coast', 'a', 0, 1, 0.38),
  arid: panel('arid', 'a', 1, 1, 0.38),
  volcanic: panel('volcanic', 'b', 0, 0, 0.42),
  snow: panel('snow', 'b', 1, 0, 0.42),
  wetland: panel('wetland', 'b', 0, 1, 0.42),
  'deep-forest': panel('deep-forest', 'b', 1, 1, 0.44),
  rocky: panel('rocky', 'c', 0, 0, 0.38),
  'ice-cavern': panel('ice-cavern', 'c', 1, 0, 0.38),
  geothermal: panel('geothermal', 'c', 0, 1, 0.40),
  orchard: panel('orchard', 'c', 1, 1, 0.42),
  alpine: panel('alpine', 'd', 0, 0, 0.39),
  mangrove: panel('mangrove', 'd', 1, 0, 0.40),
  petrified: panel('petrified', 'd', 0, 1, 0.42),
  moonstone: panel('moonstone', 'd', 1, 1, 0.40),
  gym: {
    id: 'gym', source: require('../../assets/handheld-world/battle-v3/battle-hall.png'),
    width: 1536, height: 1024, sheet: [1536, 1024], frame: [0, 0, 1536, 1024],
    solidFrom: 0.44, indoor: true,
  },
};

// Preserve every existing route's scene family, including the legacy defaults.
// The Mangrove Maze route uses deep forest; Rootwater owns the tidal clearing.
export const BATTLE_SCENE_GROUPS = {
  maple: 'forest', rill: 'forest',
  gale: 'meadow', cometgrass: 'meadow', starfall: 'meadow',
  saltglass: 'coast', tideglass: 'coast',
  suncrack: 'arid', redmesa: 'arid',
  ember: 'volcanic', needlesnow: 'snow',
  reedwalk: 'wetland', moonfen: 'wetland',
  canopy: 'deep-forest', mangrove: 'deep-forest',
  cairn: 'rocky', echorail: 'rocky',
  frostpine: 'ice-cavern', copper: 'geothermal',
  honeyfall: 'orchard', amber: 'orchard',
  staticridge: 'alpine', thunderstep: 'alpine',
  rootwater: 'mangrove', ringwood: 'petrified', deephorizon: 'moonstone',
  grass: 'forest', dusk: 'forest', trail: 'meadow', hall: 'gym',
};

export function battleSceneArtFor(tone) {
  return BATTLE_SCENE_ART[BATTLE_SCENE_GROUPS[tone]] || BATTLE_SCENE_ART[tone] || BATTLE_SCENE_ART.forest;
}
