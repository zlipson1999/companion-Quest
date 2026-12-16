// Order matches the four rows of the discovery panorama. Both the trail
// and the close-up must agree about the weathering, vegetation and shore.
export const waysideRows = ['forest', 'snow', 'arid', 'coast'];
const climates = {
  snow: 1, alpine: 1, 'ice-cavern': 1,
  arid: 2, volcanic: 2, geothermal: 2, petrified: 2,
  coast: 3, mangrove: 3, wetland: 3,
};
export const waysideRow = group => climates[group] || 0;

// The same painted landmarks drive discovery distances and the follower's
// eyeline. X is measured before mirroring and Y is local to the trailhead.
export const landmarks = {
  tent:   { miles: .05, x: 375, y: 776 },
  fish:   { miles: .10, x: 636, y: 692 },
  market: { miles: .20, x: 405, y: 327 },
  tree:   { miles: .30, x: 662, y: 86 },
};
