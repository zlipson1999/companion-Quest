// Unchanged original paintings: terrain, landmarks and distant scenery share
// one source image and one camera. No independent horizon or transition layer.
export const TRAIL_MAP_ART = Object.freeze({
  'forest': { source: require('../../assets/handheld-world/trails-v2/forest.png'), width: 1024, height: 1536 },
  'deep-forest': { source: require('../../assets/handheld-world/trails-v2/deep-forest.png'), width: 1024, height: 1536 },
  'meadow': { source: require('../../assets/handheld-world/trails-v2/meadow.png'), width: 1024, height: 1536 },
  'coast': { source: require('../../assets/handheld-world/trails-v2/coast.png'), width: 1024, height: 1536 },
  'arid': { source: require('../../assets/handheld-world/trails-v2/arid.png'), width: 1024, height: 1536 },
  'volcanic': { source: require('../../assets/handheld-world/trails-v2/volcanic.png'), width: 1024, height: 1536 },
  'snow': { source: require('../../assets/handheld-world/trails-v2/snow.png'), width: 1024, height: 1536 },
  'wetland': { source: require('../../assets/handheld-world/trails-v2/wetland.png'), width: 1024, height: 1536 },
  'rocky': { source: require('../../assets/handheld-world/trails-v2/rocky.png'), width: 1024, height: 1536 },
  'ice-cavern': { source: require('../../assets/handheld-world/trails-v2/ice-cavern.png'), width: 1024, height: 1536 },
  'geothermal': { source: require('../../assets/handheld-world/trails-v2/geothermal.png'), width: 1024, height: 1536 },
  'orchard': { source: require('../../assets/handheld-world/trails-v2/orchard.png'), width: 1024, height: 1536 },
  'alpine': { source: require('../../assets/handheld-world/trails-v2/alpine.png'), width: 1024, height: 1536 },
  'mangrove': { source: require('../../assets/handheld-world/trails-v2/mangrove.png'), width: 1024, height: 1536 },
  'petrified': { source: require('../../assets/handheld-world/trails-v2/petrified.png'), width: 1024, height: 1536 },
  'moonstone': { source: require('../../assets/handheld-world/trails-v2/moonstone.png'), width: 1024, height: 1536 },
});

export function trailMapArtFor(group) {
  return TRAIL_MAP_ART[group] || TRAIL_MAP_ART.forest;
}
