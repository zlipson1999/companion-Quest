// Companion Quest — warm walnut, leather, parchment and brass interface.
// Creature palettes below remain untouched: the art owns its original colours.

export const palette = {
  ink: '#38271D',
  inkSoft: '#3A2921',
  bg: '#241A16',
  bgAlt: '#3A2921',
  windowFill: '#F2E3BE',
  windowFillAlt: '#E5D0A2',
  windowBorder: '#77543B',
  windowBorderLight: '#B79965',
  windowFrame: '#67472B',
  windowFrameLight: '#B79459',
  windowFrameDark: '#17120F',
  windowStud: '#E4BE75',
  windowFillHi: '#FFF4D8',
  // Legacy text aliases stay distinct from explicit semantic token colours;
  // PixelText adapts these two aliases to their surrounding surface.
  windowText: '#39281E',
  windowTextDim: '#6B513E',
  primary: '#754332',
  primaryDark: '#3D241C',
  secondary: '#E4BE75',
  accent: '#D5A354',
  accentDark: '#745025',
  grass: '#5aa86b',
  grassDark: '#3f7d50',
  grassTall: '#3e9156',
  path: '#d8c08a',
  pathDark: '#b89a64',
  water: '#4aa6d6',
  waterDark: '#2f7fb0',
  tree: '#2f6b43',
  treeDark: '#1f4a2e',
  roof: '#d65b6b',
  roofDark: '#a83b4b',
  wall: '#e8d8b8',
  wallDark: '#b8a07a',
  sand: '#e6d4a0',
  hpHigh: '#8BBC72',
  hpMid: '#E3B95E',
  hpLow: '#D97566',
  xp: '#79B6B2',
  barTrack: '#211713',
  white: '#FFF5DC',
  shadow: '#100C0966',
  flash: '#FFF4D8',
  danger: '#9F4C3F',
  success: '#8BBC72',
};

// Small named palettes used by the in-engine pixel-art renderer.
// Each creature/sprite references a palette by key + a grid of indices.
// Index 0 is ALWAYS transparent.
export const spritePalettes = {
  sprout: ['transparent', '#3f7d50', '#5aa86b', '#8fd99a', '#2a1e3d', '#ffcf4d', '#ffffff'],
  ember: ['transparent', '#c43e2f', '#ff7a3d', '#ffcf4d', '#2a1e3d', '#fff1c2', '#ffffff'],
  dew: ['transparent', '#2f7fb0', '#4aa6d6', '#9fe0f5', '#1a2a40', '#ffffff', '#cfeeff'],
  sludge: ['transparent', '#5a6b3f', '#7d9150', '#3a4a28', '#2a1e3d', '#b8d97a', '#ffffff'],
  snooze: ['transparent', '#5b5b8c', '#8c8cc4', '#3a3a5e', '#2a1e3d', '#cfcfff', '#ffffff'],
  ache: ['transparent', '#a83b4b', '#d65b6b', '#ff9db0', '#2a1e3d', '#ffd6de', '#ffffff'],
  couch: ['transparent', '#7a5a3f', '#a8825a', '#5a3f28', '#2a1e3d', '#d9b98a', '#ffffff'],
  hero: ['transparent', '#2f4fb0', '#5b8cff', '#ffcf4d', '#2a1e3d', '#f7c9a8', '#ffffff'],
  item: ['transparent', '#c43e6f', '#ff6b9d', '#ffcf4d', '#2a1e3d', '#5ed46a', '#ffffff'],
  rock: ['transparent', '#6b6b7a', '#9a9aad', '#c9c9d6', '#2a2438', '#ffcf4d', '#ffffff'],
  air: ['transparent', '#8fb8d6', '#bcdcee', '#eaf6ff', '#2a3a4a', '#ffcf4d', '#ffffff'],
  spore: ['transparent', '#a83b4b', '#d65b6b', '#ffd0b0', '#3a1e28', '#f7f0d8', '#ffffff'],
};

// Lighten (amt > 0) or darken (amt < 0) a hex colour. Used for bar tube
// shading and bevels, so the highlight of a green bar is a green highlight
// rather than a wash of white laid over it.
export function shade(hex, amt) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const to = amt > 0 ? 255 : 0;
  const t = Math.abs(amt);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * t));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export default palette;
