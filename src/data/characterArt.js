import { ILLUSTRATED_COMPANIONS, ILLUSTRATED_PEOPLE, COMPANION_WALKS, COMPANION_REAR_WALKS } from './residentAtlas';
import { basePlayerOutfit } from './wardrobe';

const OUTFIT_COLOR = { '#12345a': 'pace', '#183f32': 'grove', '#632a35': 'spark' };
const DEFAULT_OUTFIT = { woman: 'pace', man: 'grove', nonbinary: 'spark' };
export const WALK_CYCLE = [1, 0, 2, 0];
// Reserve the same compact body footprint in rooms and trails. Anatomy is
// authored in the atlas; this box leaves room for a full sideways stride.
export const HUMAN_WORLD_ASPECT = 1.5;

// Existing Index/World Map callers pass a uniform palette for unknown forms.
// Preserve that discovery state when drawing full-color atlas images too.
// New callers can be explicit with `silhouette={true}` or a tint color.
export function silhouetteColorFor(palette, silhouette) {
  if (silhouette === false) return undefined;
  if (typeof silhouette === 'string') return silhouette;
  const colors = Array.isArray(palette) ? palette.filter((color) => color && color !== 'transparent') : [];
  const uniform = colors.length > 1 && colors.every((color) => color === colors[0]) ? colors[0] : undefined;
  return uniform || (silhouette === true ? '#203e52' : undefined);
}

export function illustratedArtFor(key, { outfit, palette, walking = false, locomotion = false, cycle = 0, facing = 'down', reduceMotion = false, growthPath, expression } = {}) {
  const portrait = /^portrait_(woman|man|nonbinary|maple)$/.exec(key || '');
  const normalizedKey = portrait
    ? `${portrait[1] === 'maple' ? 'coach_maple' : `hero_${portrait[1]}`}_down`
    : key === 'coach_maple' ? 'coach_maple_down'
      : /^hero_(down|left|right|up)/.test(key || '') ? key.replace(/^hero_/, 'hero_woman_') : key;
  const human = /^(hero_(woman|man|nonbinary)|coach_maple|hero_rowan)_(down|left|right|up)(_a|_b)?$/.exec(normalizedKey || '');
  if (human) {
    const clothing = basePlayerOutfit(outfit) || (Array.isArray(palette) && palette.map((color) => OUTFIT_COLOR[color]).find(Boolean)) || DEFAULT_OUTFIT[human[2]] || 'default';
    const kit = ILLUSTRATED_PEOPLE[`${human[1]}:${clothing}`] || ILLUSTRATED_PEOPLE[`${human[1]}:default`];
    if (!kit) return null;
    const row = reduceMotion ? 0 : human[4] === '_a' ? 1 : human[4] === '_b' ? 2 : 0;
    const column = ['down', 'left', 'right', 'up'].indexOf(human[3]);
    return { ...kit, frame: kit.frames[row * 4 + column], aspect: portrait ? (portrait[1] === 'maple' ? 128 / 88 : 2) : (kit.aspect || HUMAN_WORLD_ASPECT), kind: 'person', person: human[1], direction: human[3], pose: row };
  }
  const drawing = ILLUSTRATED_COMPANIONS[key];
  if (drawing?.resolve) return drawing.resolve(key, { walking, locomotion, cycle, facing, growthPath, expression, reduceMotion });
  // A trail walk points into the scene. Use authored backs for both its idle
  // and walking poses; horizontal mirroring cannot turn a front into a back.
  const animated = (locomotion || walking) && (facing === 'up' && COMPANION_REAR_WALKS[key] || COMPANION_WALKS[key]);
  if (animated) {
    const direction = ['down', 'left', 'right', 'up'].indexOf(facing);
    const pose = walking && !reduceMotion ? WALK_CYCLE[cycle % WALK_CYCLE.length] : 0;
    const index = animated.directions === 4 ? pose * 4 + Math.max(0, direction) : pose;
    const mirror = animated.frameMirrors?.[index] ?? animated.mirror;
    return { ...animated, frame: animated.frames[index], aspect: 1, kind: 'companion', mirror: Boolean(mirror) !== (animated.directions !== 4 && facing === 'left') };
  }
  const still = ILLUSTRATED_COMPANIONS[key];
  return still ? { ...still, aspect: 1, kind: 'companion' } : null;
}
