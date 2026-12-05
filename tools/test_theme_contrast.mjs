// Palette changes affect every journal, action and HUD. Check the actual text
// roles on both surfaces rather than relying on a screenshot of one screen.
import assert from 'node:assert/strict';
import { palette } from '../src/theme/colors.js';
import { tokens, scale } from '../src/theme/tokens.js';
import { packColors } from '../src/theme/packColors.js';

const luminance = (hex) => {
  const channels = hex.slice(1, 7).match(/../g).map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
const ratio = (first, second) => {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
};
const pairs = [
  ['parchment body', tokens.textOnPaper, tokens.sheet],
  ['parchment secondary', tokens.textOnPaperDim, tokens.sheet],
  ['parchment alternate body', tokens.textOnPaper, tokens.sheetAlt],
  ['parchment alternate secondary', tokens.textOnPaperDim, tokens.sheetAlt],
  ['leather body', tokens.textOnDark, tokens.surfaceRaised],
  ['leather secondary', tokens.textOnDarkDim, tokens.surfaceRaised],
  ['selected slot body', tokens.textOnDark, tokens.surfaceTop],
  ['selected slot secondary', tokens.textOnDarkDim, tokens.surfaceTop],
  ['primary action', palette.white, palette.primary],
  ['danger action', palette.white, palette.danger],
  ['brass action', tokens.textOnPaper, tokens.accent],
  ['brass action secondary', tokens.textOnPaperDim, tokens.accent],
  ['paper success', tokens.successOnPaper, tokens.sheet],
  ['paper warning', tokens.dangerOnPaper, tokens.sheet],
  ['paper information', tokens.infoOnPaper, tokens.sheet],
  ['dark warning', tokens.danger, tokens.surfaceRaised],
  ['dark accent', tokens.accent, tokens.surfaceRaised],
  ['HUD shortcut label', tokens.textOnDark, packColors.leatherDark],
  ['HUD shortcut glyph', tokens.accent, packColors.leatherDark],
  ['HUD status detail', tokens.textOnDarkDim, tokens.surface],
  ['HUD Growth label', tokens.info, tokens.surface],
];
for (const [name, foreground, background] of pairs) {
  const value = ratio(foreground, background);
  assert.ok(value >= 4.5, `${name}: ${value.toFixed(2)}:1 contrast is below 4.5:1`);
  console.log(`ok   ${name}: ${value.toFixed(2)}:1`);
}
assert.ok(scale.touchMin >= 44, 'Shared actions keep at least a 44-point target');
console.log('ok   warm HUD text roles, status text and actions retain readable contrast and touch targets');
