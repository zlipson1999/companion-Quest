import manifest from '../../assets/handheld-world/wardrobe-v1/manifest.json';
import { wardrobeGarment } from './wardrobe';

const source = require('../../assets/handheld-world/wardrobe-v1/clothing.png');

export function clothingArtFor(outfit, facing = 'down') {
  const garment = wardrobeGarment(outfit);
  if (!garment) return null;
  const direction = Math.max(0, ['down', 'left', 'right', 'up'].indexOf(facing));
  const frame = manifest.frames[garment.row][direction];
  return { source, sheet: manifest.sheet, frame, aspect: frame[3] / frame[2] };
}
