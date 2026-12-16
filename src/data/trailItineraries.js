// Ordered landscape chapters are authored for each walk. Their geometry
// comes from the same paintings as their pixels; rewards and mile markers
// continue to belong to routes.js and waysides.js.
export const trailItineraries = Object.freeze({
  maple: [['forest','Crooked maple'],['forest','Spring bank'],['forest','Sun gate']],
  cairn: [['rocky','Split cairns'],['meadow','Heather shelf'],['rocky','High stone cut']],
  gale: [['meadow','Windflower rise'],['rocky','Exposed saddle'],['alpine','Far valley overlook']],
  canopy: [['deep-forest','Old root aisle'],['wetland','Flooded grove'],['forest','Sunlit clearing']],
  rill: [['forest','Cedar bank'],['wetland','Reed ford'],['deep-forest','Shaded river bend']],
  ember: [['volcanic','Ash approach'],['rocky','Cooling ridge'],['arid','Copper cliff']],
  saltglass: [['coast','Shell strand'],['wetland','Saltmarsh channel'],['rocky','Glass bluff']],
  tideglass: [['rocky','Black headland'],['coast','Wave shelf'],['wetland','Quiet tide inlet']],
  redmesa: [['arid','Red escarpment'],['rocky','Dry gorge'],['volcanic','Basalt descent']],
  suncrack: [['volcanic','Glass slope'],['arid','Sunlit fissure'],['geothermal','Warm spring basin']],
  moonfen: [['wetland','Silver reeds'],['moonstone','Moonlit outcrop'],['mangrove','Low mist channel']],
  reedwalk: [['wetland','Lotus pools'],['mangrove','Root causeway'],['forest','Willow bank']],
  needlesnow: [['snow','Needle pines'],['rocky','Snowline stairs'],['alpine','Cloud saddle']],
  frostpine: [['ice-cavern','Blue ice hall'],['snow','Frozen air shaft'],['moonstone','Crystal chamber']],
  echorail: [['rocky','Old rail cutting'],['arid','Ochre embankment'],['petrified','Sleeper ridge']],
  copper: [['geothermal','Steam terraces'],['volcanic','Mineral vent'],['rocky','Cool upper quarry']],
  starfall: [['meadow','Comet field'],['moonstone','Pale crater rim'],['alpine','Star lookout']],
  cometgrass: [['meadow','Grainwheel verge'],['forest','Sheltered mill road'],['orchard','Harvest boundary']],
  amber: [['orchard','Honey rows'],['meadow','Bee pasture'],['forest','Old hive copse']],
  honeyfall: [['orchard','Cindergrass rows'],['rocky','Press-stone ridge'],['meadow','Autumn common']],
  staticridge: [['alpine','Kite saddle'],['moonstone','Charged stone field'],['rocky','Storm spine']],
  thunderstep: [['rocky','Heartstone stairs'],['alpine','High bowl'],['volcanic','Red summit rock']],
  rootwater: [['mangrove','Tidal roots'],['wetland','Open reed basin'],['coast','Outer inlet']],
  mangrove: [['deep-forest','Giant tree aisle'],['mangrove','High root bridge'],['forest','Canopy window']],
  ringwood: [['petrified','Stone rings'],['rocky','Broken trunk gulch'],['arid','Fossil shelf']],
  deephorizon: [['moonstone','Bubble stones'],['coast','Horizon ledge'],['petrified','Ancient arch approach']],
});

export function landscapeChapter(routeId, index, fallback) {
  const chapters=trailItineraries[routeId];
  if(!chapters)return {group:fallback,label:'Trail'};
  const [group,label]=chapters[index % chapters.length];
  return {group,label};
}
