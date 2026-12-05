// The distant scenery and playable ground share one regional palette.
// Texture overlays stay quiet enough for the biome's light and materials to read.
export const TRAIL_BIOMES = Object.freeze({
  forest: {
    ground: '#678653', path: '#bfa879', edge: '#43664a', water: '#3a989d',
    waterBank: '#41684f', highlight: '#d2e4bf', shadow: '#213d38', habitat: '#486743',
    textureOpacity: 0.38, pathTextureOpacity: 0.26, waterTextureOpacity: 0.28,
  },
  'deep-forest': {
    ground: '#5c7f43', path: '#b39464', edge: '#3d6240', water: '#72b6b1',
    waterBank: '#456e54', highlight: '#d5e3a4', shadow: '#193e3d', habitat: '#365e3e',
    textureOpacity: 0.32, pathTextureOpacity: 0.24, waterTextureOpacity: 0.22,
  },
  meadow: {
    ground: '#92965a', path: '#c0af78', edge: '#677444', water: '#4e8286',
    waterBank: '#6b8057', highlight: '#e4dba7', shadow: '#294a43', habitat: '#67794b',
    textureOpacity: 0.3, pathTextureOpacity: 0.27, waterTextureOpacity: 0.24,
  },
  coast: {
    ground: '#6e9165', path: '#c7c1a0', edge: '#526c5a', water: '#388fb6',
    waterBank: '#c1c5a1', highlight: '#d3efe5', shadow: '#183748', habitat: '#668369',
    textureOpacity: 0.2, pathTextureOpacity: 0.18, waterTextureOpacity: 0.2,
  },
  arid: {
    ground: '#b16d4c', path: '#d69762', edge: '#78504b', water: '#749299',
    waterBank: '#b58c72', highlight: '#f4c880', shadow: '#442d49', habitat: '#816443',
    textureOpacity: 0.16, pathTextureOpacity: 0.13, waterTextureOpacity: 0.18,
  },
  volcanic: {
    ground: '#394554', path: '#766b69', edge: '#202e3e', water: '#ef6c31',
    waterBank: '#613b36', highlight: '#ffc775', shadow: '#172332', habitat: '#363a3f',
    textureOpacity: 0.08, pathTextureOpacity: 0.1, waterTextureOpacity: 0,
  },
  snow: {
    ground: '#bddde5', path: '#e0f2ee', edge: '#699fac', water: '#3c89af',
    waterBank: '#83bacb', highlight: '#f2f8dc', shadow: '#173b59', habitat: '#8fb8c0',
    textureOpacity: 0.05, pathTextureOpacity: 0.05, waterTextureOpacity: 0.12,
  },
  wetland: {
    ground: '#76966b', path: '#a9b692', edge: '#4a6d52', water: '#a5d6d8',
    waterBank: '#6a8f64', highlight: '#e3ecc0', shadow: '#214b48', habitat: '#577a54',
    textureOpacity: 0.26, pathTextureOpacity: 0.16, waterTextureOpacity: 0.15,
  },
  rocky: {
    ground: '#8a9486', path: '#bdbaa3', edge: '#626f68', water: '#5b929e',
    waterBank: '#778c7b', highlight: '#d1d5c4', shadow: '#34454c', habitat: '#6f806d',
    textureOpacity: 0.16, pathTextureOpacity: 0.18, waterTextureOpacity: 0.24,
  },
  'ice-cavern': {
    ground: '#80bbc8', path: '#b7dde1', edge: '#467d9c', water: '#326b92',
    waterBank: '#70aabd', highlight: '#e5f4ec', shadow: '#1c4168', habitat: '#5f96ad',
    textureOpacity: 0.04, pathTextureOpacity: 0.05, waterTextureOpacity: 0.12,
  },
  geothermal: {
    ground: '#799284', path: '#c8c3a5', edge: '#526b64', water: '#248f99',
    waterBank: '#aab6a2', highlight: '#e3e4bd', shadow: '#243f45', habitat: '#637a61',
    textureOpacity: 0.12, pathTextureOpacity: 0.15, waterTextureOpacity: 0.12,
  },
  orchard: {
    ground: '#9c9d52', path: '#d8b476', edge: '#6f7141', water: '#77a0a3',
    waterBank: '#8a9257', highlight: '#f0d99d', shadow: '#3c493a', habitat: '#707c3d',
    textureOpacity: 0.32, pathTextureOpacity: 0.2, waterTextureOpacity: 0.2,
  },
  alpine: {
    ground: '#73828e', path: '#aeb6be', edge: '#46586b', water: '#3f5b78',
    waterBank: '#647888', highlight: '#d2c9ca', shadow: '#1e304a', habitat: '#576d7b',
    textureOpacity: 0.16, pathTextureOpacity: 0.12, waterTextureOpacity: 0.08,
  },
  mangrove: {
    ground: '#496c5c', path: '#9ba18d', edge: '#355449', water: '#527f77',
    waterBank: '#4c6c55', highlight: '#bad0b3', shadow: '#173b39', habitat: '#345849',
    textureOpacity: 0.2, pathTextureOpacity: 0.18, waterTextureOpacity: 0.12,
  },
  petrified: {
    ground: '#8b9680', path: '#b7b299', edge: '#626f64', water: '#6d9fa0',
    waterBank: '#7f9280', highlight: '#d4cfb1', shadow: '#354d50', habitat: '#727b68',
    textureOpacity: 0.15, pathTextureOpacity: 0.2, waterTextureOpacity: 0.2,
  },
  moonstone: {
    ground: '#465772', path: '#adb6c6', edge: '#303e5e', water: '#4467a6',
    waterBank: '#657799', highlight: '#d7d9ee', shadow: '#182541', habitat: '#41516b',
    textureOpacity: 0.05, pathTextureOpacity: 0.06, waterTextureOpacity: 0.08,
  },
});

export function trailBiome(group) {
  return TRAIL_BIOMES[group] || TRAIL_BIOMES.forest;
}
