import {underPlan,mechanism} from '../data/underways';
// All side paths are measured from the same accepted miles as the Keeper.
// Backtracking to a marked place is free. A shortcut opens a side area only.
import { getCreature } from '../data/creatures';
import { getItem } from '../data/items';
import { priceOf } from '../data/shop';
import { ROUTE_ORDER, trailOf, isTrailUnlocked } from '../data/routes';
import { WILD_COMPANIONS } from '../data/wild';
import { eligibleCompanions, encounterContext } from './companionLife';
import { levelFromXp, maxHpFor } from './leveling';
import { worldClock } from './livingClock';
import { landmarks } from '../data/waysides';

const waypoints = [
  ['tent', 'Abandoned camp', 'A stitched pack hangs under a sagging canvas roof.', landmarks.tent.miles],
  ['fish', 'Fishing pool', 'Watch for two ripples off the end of the dock.', landmarks.fish.miles],
  ['market', 'Traveling merchant', 'Piper brings Knots in wet weather and charms after dark.', landmarks.market.miles],
  ['tree', 'Fallen tree', 'A white trail mark peeks through the broken branches.', landmarks.tree.miles],
  ['cave', 'Whispering cave', 'Two tunnels return your footsteps. The third carries the sound of water.', 0.39],
  ['trainer', 'Wandering trainer', 'A visitor has stopped to practice just off the path.', 0.48],
  ['pass', 'Secret shortcut', 'An old blaze on a stump points to a concealed wildlife hide.', 0.57],
  ['ruins', 'Ancient ruins', 'Three stone discs sit in a ring of weathered carvings.', 0.69],
  ['habitat', 'Hidden habitat', 'The tracks here change with the hour. Step softly.', 0.81],
  ['vista', 'Scenic overlook', 'One last ridge before the clearing. Your partner knows just where to stand.', 0.93],
];

const seasonFish = { spring: 'Blossom dace', summer: 'Sunscale', autumn: 'Copper trout', winter: 'Icefin' };
const nightFish = { clear: 'Moon minnow', rain: 'Storm carp', storm: 'Storm carp', snow: 'Glass char' };
const glyphs = ['Leaf', 'Sun', 'Wave'];
const trainers = [
  ['Scout Lina', 'hero_woman', 'sproutle'], ['Ranger Jules', 'hero_nonbinary', 'emberkit'],
  ['Hiker Sol', 'hero_man', 'dewbble'], ['Scout Noor', 'hero_woman', 'pebblepup'],
];
const whole = (x) => Number.isSafeInteger(x) && x > 0 ? x : 0;
const EPSILON = 1e-7;
export const weatherHour = ({ hour }) => hour < 5 || hour >= 17 ? 'evening' : hour < 11 ? 'morning' : 'midday';
export const wildDay = ({ season, weather, night }) => night ? nightFish[weather] :
  weather === 'rain' || weather === 'storm' ? 'Raindrop loach' : seasonFish[season];

export function trailNotes(state, routeId = state.trails.activeId) {
  return state.meta?.wilderness?.routes?.[routeId] || {};
}

export function waypointsFor(route, progress, notes = {}) {
  const mi = progress.pin ? route.miles : progress.miles;
  return waypoints.map(([id, title, hint, offset], idx) => {
    const miles = idx < 4 ? offset : Math.round(route.miles * offset * 100) / 100;
    const shortcut = id === 'habitat' && !!notes.pass && mi + EPSILON < miles;
    return { id, title, hint, miles, shortcut,
      reached: shortcut || mi + EPSILON >= miles };
  });
}

// The walking party can be behind the fitness total during a long step
// batch. Show only the next named stop until both distances agree on entry.
export function trailGuideAt(stops, miles) {
  const here = stops.find(s => s.reached && miles + EPSILON >= s.miles && miles - s.miles < .044);
  const ahead = stops.find(s => !s.shortcut && s.miles > miles + EPSILON);
  const remaining = ahead ? Math.ceil((ahead.miles - miles - EPSILON) * 100) / 100 : 0;
  return {site:here?.id, next:ahead?.id, remaining};
}

export function survey(state, clock = worldClock(state)) {
  const { route, progress } = trailOf(state.trails);
  const notes = trailNotes(state, route.id);
  const stops = waypointsFor(route, progress, notes);
  const index = ROUTE_ORDER.indexOf(route.id);
  const seed = index + Number(clock.dayKey.slice(-2));
  const today = (key) => notes[key] === clock.dayKey;
  const forecast = clock.weather === 'storm' || clock.weather === 'rain';
  const season = Object.keys(seasonFish).indexOf(clock.season);
  const [trainer, kit, buddy] = trainers[(seed + (clock.night ? 2 : 0)) % trainers.length];
  const runes = glyphs.map((_, i) => glyphs[(i + index) % glyphs.length]);
  const stock = ['water', 'apple', forecast ? 'knot' : clock.night ? 'charm' : 'energybar'];
  const member = state.party?.[state.activeIndex];
  const context = encounterContext(state, { trailId: route.id, sessionMiles: progress.miles,
    bond: member?.bond, hour: weatherHour(clock), unusual: !!notes.cave || forecast });
  const eligible = eligibleCompanions(route.companions, context).filter((id) => getCreature(id)?.catchable);
  const rare = eligible.filter((id) => route.rare?.includes(id) || getCreature(id)?.rarity === 'rare');
  const choices = rare.length ? rare : eligible;
  const guest = choices[(seed + season + (clock.night ? 1 : 0) + (forecast ? 2 : 0)) % choices.length];
  return { route, progress, clock, notes, stops, today, trainer, kit, buddy, stock, guest, runes,
    tunnel: (index + 1) % 3, fish: wildDay(clock), member,
    berries: whole(state.meta.wilderness?.berries), fillets: whole(state.meta.wilderness?.fillets) };
}

// Neither the challenge nor the habitat can mark a route cleared. A companion
// can only be caught through the regular Knot and battle rules.
export function expeditionBattle(view, id) {
  const { route, stops, today, member, trainer, kit, buddy, guest } = view;
  if (!member || !['trainer', 'habitat'].includes(id) || !stops.some((s) => s.id === id && s.reached)
    || today(id) || (id === 'habitat' && !guest)) return null;
  const spar = id === 'trainer';
  const creatureId = spar ? buddy : guest;
  return {
    from: 'route', routeId: route.id, stageTone: route.stageTone, horizon: route.horizon, creatureId,
    ...(spar ? { trainer, trainerKit: kit, trainerBattle: true, hp: 52 + Math.min(80, levelFromXp(member.xp || 0) * 4),
      xp: 26, bond: 4, isCompanion: false } : {
      ...WILD_COMPANIONS[creatureId], catchRate: getCreature(creatureId).catchRate || 0.5, isCompanion: true,
    }),
  };
}

export function trailPhoto(state, route, clock) {
  return { routeId: route.id, title: route.biomeName || route.name, region: route.region,
    memberId: state.party[state.activeIndex]?.id, growthPath:state.party[state.activeIndex]?.growthPath ?? null, gender: state.playerGender, outfit: state.playerOutfit,
    season: clock.season, weather: clock.weather, period: clock.period, dayKey: clock.dayKey };
}

const jobs = {
  caveDeep:'cave',ruinsDeep:'ruins',mend: 'tent', catch: 'fish', buy: 'market', clear: 'tree', search: 'cave', trainer: 'trainer',
  cut: 'pass', decipher: 'ruins', habitat: 'habitat', photograph: 'vista',
};

export function wildernessReducer(state, action) {
  if (!state.meta?.sunkistChapter || !state.meta.practice || action.type !== 'WILD_LIFE_DO') return state;
  const { routeId, job, value } = action.payload || {};
  if (routeId !== state.trails.activeId || !isTrailUnlocked(routeId, state.trails)) return state;
  const view = survey(state);
  const { member, stops, today, route, stock, runes, tunnel, berries, fillets, fish, clock } = view;
  if (!member) return state;
  const target = jobs[job];
  if (target && !stops.some((s) => s.id === target && s.reached)) return state;
  const notes = { ...view.notes };
  const pack = { ...state.meta.wilderness, berries, fillets };
  const bag = { ...state.bag };
  const partner = { ...member };
  const name = getCreature(member.id).name;
  const limit = maxHpFor(getCreature(member.id), levelFromXp(member.xp || 0));
  let credits = state.credits;
  let dex = state.dex;
  const addItem = (id) => { bag[id] = whole(bag[id]) + 1; };
  const heal = (amount, bond) => {
    partner.hp = Math.min(limit, (member.hp ?? limit) + amount);
    partner.bond = (member.bond || 0) + bond;
  };
  let receipt;
  switch (job) {
    case 'forage':
      if (today(job)) return state;
      notes[job] = clock.dayKey;
      pack.berries += clock.season === 'summer' ? 3 : 2;
      receipt = name + ' found ' + (clock.season === 'summer' ? 'three' : 'two') + ' handfuls of berries.';
      break;
    case 'care':
      if (today(job)) return state;
      notes[job] = clock.dayKey;
      heal(0, 3);
      receipt = name + ' leans in while you brush out the trail dust. +3 bond.';
      break;
    case 'rest':
      if (today(job) || (member.hp ?? limit) >= limit) return state;
      notes[job] = clock.dayKey;
      heal(notes.tent ? limit : 15, 0);
      receipt = name + ' wakes with ' + partner.hp + ' Resolve.';
      break;
    case 'stew':
      if (!fillets || !berries) return state;
      pack.fillets--; pack.berries--;
      heal(40, 6);
      receipt = 'Berry-glazed fish for two. +6 bond and up to 40 Resolve.';
      break;
    case 'bake':
      if (berries < 2) return state;
      pack.berries -= 2;
      addItem('energybar');
      receipt = 'A berry bar goes into your backpack for the next battle.';
      break;
    case 'mend':
      if (notes.tent) return state;
      notes.tent = true;
      addItem('water'); addItem('apple');
      receipt = 'You fixed the ridge pole and found spring water and an apple. Rest here restores all Resolve.';
      break;
    case 'catch':
      if (today('fish') || value !== fish) return state;
      notes.fish = clock.dayKey;
      notes.catch = fish;
      pack.fillets++;
      pack.species = [...new Set([...(pack.species || []), fish])];
      receipt = fish + ' caught. You have a fillet for the campfire.';
      break;
    case 'buy': {
      if (!stock.includes(value)) return state;
      const cost = priceOf(value);
      if (!Number.isFinite(cost) || !(credits >= cost)) return state;
      credits -= cost;
      addItem(value);
      notes.market = true;
      receipt = getItem(value).name + ' packed. You have ' + credits + ' credits left.';
      break;
    }
    case 'clear':
      if (notes.tree) return state;
      notes.tree = true;
      receipt = 'You pulled the branches aside. The blaze points toward a hidden footpath.';
      break;
    case 'caveDeep':
    case 'ruinsDeep':
      if(!notes[target]||notes[job]||!Array.isArray(value)||!mechanism(underPlan(routeId,target),value)?.done)return state;
      notes[job]=true;
      credits+=5;
      addItem('knot');
      receipt='Hidden gallery opened. Five credits and a Kinship Knot packed.';
      break;
    case 'search':
      if (notes.cave || value !== tunnel) return state;
      notes.cave = true;
      addItem('knot');
      receipt = 'A spring feeds the cave. You found a Kinship Knot. Unusual tracks are easier to find here.';
      break;
    case 'cut':
      if (notes.pass || !notes.tree) return state;
      notes.pass = true;
      receipt = 'You followed the blaze to the hide. The side path opens the habitat early. Your Keeper distance stays the same.';
      break;
    case 'decipher':
      if (notes.ruins || value !== runes.join('/')) return state;
      notes.ruins = true;
      addItem('charm');
      receipt = 'The discs align. You recover a Bond Charm and copy the carvings into your album.';
      break;
    case 'photograph':
      notes.photo = trailPhoto(state, route, clock);
      receipt = 'Your overlook portrait is in the album.';
      break;
    case 'habitat':
    case 'trainer': {
      const meeting = expeditionBattle(view, job);
      if (!meeting || meeting.creatureId !== value) return state;
      notes[job] = clock.dayKey;
      if (!dex[value]) dex = { ...dex, [value]: 'seen' };
      receipt = 'You met ' + (job === 'trainer' ? view.trainer : getCreature(value).name) + ' on ' + route.name + '.';
      break;
    }
    default: return state;
  }
  pack.routes = { ...pack.routes, [routeId]: notes };
  pack.receipt = { text: receipt, routeId, job };
  return { ...state, credits, dex, bag, meta: { ...state.meta, wilderness: pack },
    party: state.party.map((m, i) => i === state.activeIndex ? partner : m) };
}
