// Clothing is cosmetic. A closet change reuses the existing persisted outfit
// field and never changes the player's identity, stats, or inventory.
export const WARDROBE_GARMENTS = [
  { id: 'cream-hoodie', name: 'Oat Hoodie', description: 'A soft pullover with a pouch pocket.', base: 'grove', row: 0, starterFor: 'nonbinary' },
  { id: 'coral-tee', name: 'Coral Raglan', description: 'Cream cotton with coral sleeves.', base: 'spark', row: 1, starterFor: 'woman' },
  { id: 'navy-stripes', name: 'Harbor Stripes', description: 'An ivory top with deep blue stripes.', base: 'pace', row: 2, starterFor: 'man' },
  { id: 'field-vest', name: 'Field Vest', description: 'Olive pockets over a sage shirt.', base: 'grove', row: 3, starterFor: 'nonbinary' },
  { id: 'plum-knit', name: 'Plum Knit', description: 'A plum sweater with a mint collar.', base: 'spark', row: 4, starterFor: 'woman' },
  { id: 'trail-jacket', name: 'Trail Jacket', description: 'A warm brown jacket over a cream tee.', base: 'grove', row: 5, starterFor: 'man' },
];

export const TRAINING_OUTFIT_IDS = ['pace', 'grove', 'spark'];
export function starterWardrobeGarments(gender) {
  const starters = WARDROBE_GARMENTS.filter(({ starterFor }) => starterFor === gender);
  return starters.length ? starters : WARDROBE_GARMENTS;
}
export const wardrobeGarment = (id) => WARDROBE_GARMENTS.find((item) => item.id === id) || null;
export const validPlayerOutfit = (id) => TRAINING_OUTFIT_IDS.includes(id) || Boolean(wardrobeGarment(id));
export const basePlayerOutfit = (id) => wardrobeGarment(id)?.base || id;
