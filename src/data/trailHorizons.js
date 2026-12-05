// Original wide panoramas adapted from the December3 biome references.
// Atlas crops preserve source pixels and exclude adjacent panorama rows.
export const TRAIL_HORIZONS = {
  "forest": { source: require("../../assets/handheld-world/trail-horizons-a.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 4, 1246, 305] },
  "deep-forest": { source: require("../../assets/handheld-world/trail-horizons-a.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 317, 1246, 306] },
  "meadow": { source: require("../../assets/handheld-world/trail-horizons-a.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 631, 1246, 305] },
  "coast": { source: require("../../assets/handheld-world/trail-horizons-a.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 944, 1246, 306] },
  "arid": { source: require("../../assets/handheld-world/trail-horizons-b.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 4, 1246, 305] },
  "volcanic": { source: require("../../assets/handheld-world/trail-horizons-b.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 317, 1246, 306] },
  "snow": { source: require("../../assets/handheld-world/trail-horizons-b.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 631, 1246, 305] },
  "wetland": { source: require("../../assets/handheld-world/trail-horizons-b.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 944, 1246, 306] },
  "rocky": { source: require("../../assets/handheld-world/trail-horizons-c.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 4, 1246, 305] },
  "ice-cavern": { source: require("../../assets/handheld-world/trail-horizons-c.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 317, 1246, 306] },
  "geothermal": { source: require("../../assets/handheld-world/trail-horizons-c.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 631, 1246, 305] },
  "orchard": { source: require("../../assets/handheld-world/trail-horizons-c.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 944, 1246, 306] },
  "alpine": { source: require("../../assets/handheld-world/trail-horizons-d.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 4, 1246, 305] },
  "mangrove": { source: require("../../assets/handheld-world/trail-horizons-d.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 317, 1246, 306] },
  "petrified": { source: require("../../assets/handheld-world/trail-horizons-d.png"), width: 1246, height: 305, sheet: [1254, 1254], frame: [4, 631, 1246, 305] },
  "moonstone": { source: require("../../assets/handheld-world/trail-horizons-d.png"), width: 1246, height: 306, sheet: [1254, 1254], frame: [4, 944, 1246, 306] },
};

export function trailHorizonFor(group) {
  return TRAIL_HORIZONS[group] || TRAIL_HORIZONS.forest;
}
