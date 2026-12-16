// Genuine middle terrain, drawn at its native proportions. Final clearings
// continue to use the unchanged original trailMaps registry.
export const TRAIL_SECTION_ART = Object.freeze({
  "alpine": { source: require('../../assets/handheld-world/trail-sections-v3/alpine.png'), width: 1024, height: 1536 },
  "arid": { source: require('../../assets/handheld-world/trail-sections-v3/arid.png'), width: 1024, height: 1536 },
  "coast": { source: require('../../assets/handheld-world/trail-sections-v3/coast.png'), width: 1024, height: 1536 },
  "deep-forest": { source: require('../../assets/handheld-world/trail-sections-v3/deep-forest.png'), width: 1024, height: 1536 },
  "forest": { source: require('../../assets/handheld-world/trail-sections-v3/forest.png'), width: 1024, height: 1536 },
  "geothermal": { source: require('../../assets/handheld-world/trail-sections-v3/geothermal.png'), width: 1024, height: 1536 },
  "ice-cavern": { source: require('../../assets/handheld-world/trail-sections-v3/ice-cavern.png'), width: 1024, height: 1536 },
  "mangrove": { source: require('../../assets/handheld-world/trail-sections-v3/mangrove.png'), width: 1024, height: 1536 },
  "meadow": { source: require('../../assets/handheld-world/trail-sections-v3/meadow.png'), width: 1024, height: 1536 },
  "moonstone": { source: require('../../assets/handheld-world/trail-sections-v3/moonstone.png'), width: 1024, height: 1536 },
  "orchard": { source: require('../../assets/handheld-world/trail-sections-v3/orchard.png'), width: 1024, height: 1536 },
  "petrified": { source: require('../../assets/handheld-world/trail-sections-v3/petrified.png'), width: 1024, height: 1536 },
  "rocky": { source: require('../../assets/handheld-world/trail-sections-v3/rocky.png'), width: 1024, height: 1536 },
  "snow": { source: require('../../assets/handheld-world/trail-sections-v3/snow.png'), width: 1024, height: 1536 },
  "volcanic": { source: require('../../assets/handheld-world/trail-sections-v3/volcanic.png'), width: 1024, height: 1536 },
  "wetland": { source: require('../../assets/handheld-world/trail-sections-v3/wetland.png'), width: 1024, height: 1536 },
});

export function trailSectionArtFor(group, routeId, sectionId) {
  if (entrances[sectionId]) return entrances[sectionId];
  if (routeId === 'maple' && group === 'forest') {
    if (sectionId === 'middle-2') return mapleBend;
    if (sectionId === 'middle-0') return mapleArch;
  }
  return TRAIL_SECTION_ART[group] || TRAIL_SECTION_ART.forest;
}

// These are entire terrain paintings with a matching path, never a floating prop.
const mapleBend = {source: require('../../assets/handheld-world/waysides/maple.jpg'),width:1024,height:1536};
const mapleArch = {source: require('../../assets/handheld-world/waysides/ruins.jpg'),width:1024,height:1536};

const entrances = {
  'entry-forest': mapleBend,
  'entry-snow': {source: require('../../assets/handheld-world/waysides/snow.jpg'),width:1024,height:1536},
  'entry-arid': {source: require('../../assets/handheld-world/waysides/arid.jpg'),width:1024,height:1536},
  'entry-coast': {source: require('../../assets/handheld-world/waysides/coast.jpg'),width:1024,height:1536},
};
