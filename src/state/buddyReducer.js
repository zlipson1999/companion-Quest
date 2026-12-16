// A companion is an individual even in a party of the same species.
// Keep its disposition, finds and friendships with the member through evolution.
import { worldClock } from './livingClock';
import { isWalkable } from '../data/maps';
import { getRoute } from '../data/routes';

export const TEMPERAMENTS = [
  { name: 'Adventurous', range: 3, pace: 330, favorite: 'play', instinct: 'Takes the long way around and scouts ahead.', play: 'Races to the far end and looks back to check you’re following.' },
  { name: 'Protective', range: 1, pace: 480, favorite: 'watch', instinct: 'Stays close and checks who’s approaching.', play: 'Stands guard over your bag until the coast is clear.' },
  { name: 'Shy', range: 1, pace: 650, favorite: 'rest', instinct: 'Keeps close to you until a familiar face appears.', play: 'Peeks out, taps your hand and darts back.' },
  { name: 'Mischievous', range: 3, pace: 300, favorite: 'play', instinct: 'Dashes after butterflies and splashes in puddles.', play: 'Steals your shoelace, then gives it right back.' },
  { name: 'Affectionate', range: 1, pace: 540, favorite: 'pet', instinct: 'Curls up beside you and greets friends.', play: 'Nuzzles your sleeve and asks for another turn.' },
  { name: 'Competitive', range: 2, pace: 275, favorite: 'play', instinct: 'Tries to get to the next corner first.', play: 'Wins the race by a whisker and demands a rematch.' },
  { name: 'Lazy', range: 1, pace: 680, favorite: 'rest', instinct: 'Finds a quiet spot to doze whenever you stop.', play: 'Rolls over, stretches and declares victory.' },
  { name: 'Curious', range: 2, pace: 415, favorite: 'watch', instinct: 'Sniffs around for tiny treasures and new friends.', play: 'Invents a new game with two leaves and a pebble.' },
];
export const KEEPSAKES = [
  ['Glass pebble', 'The pond has polished one side perfectly flat.', '#72c7bb'],
  ['Robin feather', 'A coppery stripe runs down the middle.', '#b57643'],
  ['Pressed clover', 'Four tiny leaves fit between two pages.', '#70a65e'],
  ['Sun button', 'A little brass sun with two eyes.', '#e1a539'],
  ['Maple seed', 'It spins all the way to the ground.', '#bf5942'],
  ['Shell chip', 'It looks like a tiny crescent moon.', '#9a87b3'],
  ['Pine cone', 'A single drop of sap catches the light.', '#966038'],
  ['Blue marble', 'There’s a miniature sky trapped inside.', '#5995ca'],
];
export const BUDDY_ACTIONS = {
  pet: { label: 'Pet', phrase: 'Leans into your hand and closes both eyes.', pose: 'love' },
  play: { label: 'Play', phrase: '', pose: 'celebrate' },
  watch: { label: 'Look around', phrase: 'Follows your gaze and listens for a moment.', pose: 'watch' },
  rest: { label: 'Rest together', phrase: 'Settles against your side for a quiet moment.', pose: 'sleep' },
};
const nameHash = (name) => [...String(name)].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 1);
export function disposition(member, index = 0) {
  const n = nameHash(member.baseId || member.id) + index * 3;
  return TEMPERAMENTS.find((t) => t.name === member.buddy?.trait) || TEMPERAMENTS[n % TEMPERAMENTS.length];
}

export function companionFind(member, index, dayKey) {
  // Prefer a new find until the complete collection has been discovered.
  const choices = KEEPSAKES.map((_, i) => i);
  const missing = choices.filter((i) => !member.buddy?.finds?.includes(i));
  const pool = missing.length ? missing : choices;
  return pool[(nameHash((member.baseId || member.id) + dayKey) + index) % pool.length];
}

// Learn from the first shared activity of each day. The last week of
// visits matters more than a lifetime total. Ties favor the latest choice.
const habits={
  pet:['Checks in for a pat','love','A little closer?'],
  play:['Invites you to race','run','Catch me!'],
  watch:['Pauses to listen','watch','Hear that?'],
  rest:['Finds a quiet spot','sit','Here’s good.'],
};
export function learnedHabit(member){
  const days=Array.isArray(member?.buddy?.rituals)?member.buddy.rituals.slice(0,7):[];
  let best=null, count=1;
  for(const id of days){
    if(!Object.hasOwn(habits,id))continue;
    const n=days.filter(v=>v===id).length;
    if(n>count){best=id;count=n;}
  }
  if(!best)return null;
  const [label,pose,words]=habits[best];
  return {id:best,label,pose,words};
}
export function fieldImpulse(member,trait,clock,cycle){
  if(clock.weather==='storm')return {pose:'sit',words:'I’m staying close.'};
  if(clock.weather==='snow')return trait.range>1?{pose:'celebrate',words:'Fresh tracks!'}:{pose:'love',words:'Warm here.'};
  if(clock.weather==='rain')return trait.name==='Shy'?{pose:'sit',words:'Under here!'}:null;
  if(cycle%3===1)return learnedHabit(member);
  return null;
}

export function buddyReducer(state, { type, payload = {} }) {
  if (!(state.meta?.practice && state.meta?.sunkistChapter)) return state;
  const { memberIndex = state.activeIndex, memberId, action, friend } = payload;
  const member = state.party[memberIndex];
  if (!Number.isInteger(memberIndex) || !member || memberId !== member.id) return state;
  const trait = disposition(member, memberIndex);
  const { dayKey } = worldClock(state);
  const life = member.buddy || {};
  const next = { ...life, trait: trait.name };
  let bond = 0;
  let memory;
  if (type === 'BUDDY_CARE') {
    if (!Object.prototype.hasOwnProperty.call(BUDDY_ACTIONS, action)) return state;
    if (life.cared?.[action] === dayKey) return state;
    if(life.ritualDay!==dayKey){
      next.ritualDay=dayKey;
      next.rituals=[action,...(Array.isArray(life.rituals)?life.rituals:[])].slice(0,7);
    }
    next.cared = { ...life.cared, [action]: dayKey };
    bond = action === trait.favorite ? 2 : 1;
    memory = action === 'play' ? trait.play : BUDDY_ACTIONS[action].phrase;
  } else if (type === 'BUDDY_TRAIL') {
    const trail = getRoute(state.trails?.activeId || 'maple');
    if (life.favoriteTrail === trail.id) return state;
    next.favoriteTrail = trail.id;
    memory = 'Chose a favorite place together. Next time, take ' + trail.name + '.';
  } else if (type === 'BUDDY_FIND') {
    if (memberIndex !== state.activeIndex || life.lastFind === dayKey) return state;
    const find = companionFind(member, memberIndex, dayKey);
    if (life.finds?.includes(find)) return state;
    next.finds = [...(life.finds || []), find];
    next.lastFind = dayKey;
    memory = 'Brought you a keepsake. ' + KEEPSAKES[find][0] + ' tucked into the field journal.';
  } else if (type === 'BUDDY_MEET') {
    if (memberIndex !== state.activeIndex || typeof friend !== 'string' || !friend.trim() || friend.length > 40) return state;
    if (life.friends?.includes(friend) || life.friends?.length >= 48) return state;
    next.friends = [...(life.friends || []), friend];
    memory = 'Met ' + friend + ' on the lane. Next time there’ll be a familiar face.';
  } else return state;
  next.notes = [{ dayKey, memory }, ...(life.notes || [])].slice(0, 18);
  const party = state.party.slice();
  party[memberIndex] = { ...member, buddy: next, bond: (member.bond || 0) + bond };
  return { ...state, party };
}

const neighbors = [[1, 0], [0, -1], [-1, 0], [0, 1]];
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function floorIsClear(map, p, occupied) {
  const code = map.grid[p.y]?.[p.x];
  return Boolean(code && !'DdG$Xs'.includes(code) && isWalkable(map, p.x, p.y) && !occupied.some((other) => distance(p, other) === 0));
}

// Every outward step has a safe path back. Check occupancy again just before
// walking each step because residents may cross the trail in the meantime.
export function wanderPath(map, start, player, occupied, range, seed) {
  const blockers = [...occupied, player];
  let here = start;
  const path = [];
  for (let i = 0; i < range; i++) {
    const options = neighbors.map(([dx, dy]) => ({ x: here.x + dx, y: here.y + dy }))
      .filter((p) => distance(p, player) <= range + 1 && floorIsClear(map, p, blockers));
    if (!options.length) break;
    blockers.push(here);
    here = options[(seed + i * 3) % options.length];
    path.push(here);
  }
  return path;
}

// The weather renderer and the partner agree on which stones are wet.
export const puddleAt = (tile,x,y) => tile==='#' && ((x*171+y*83+17*x*y)%101)%4===0;
export function sniffOut(map,start,player,residents,range,matches){
  const seen=[start,player,...residents];
  const q=[{spot:start,trail:[]}];
  for(const {spot,trail} of q){
    if(trail.length && matches(spot))return trail;
    if(trail.length>=range)continue;
    for(const [dx,dy] of neighbors){
      const next={x:spot.x+dx,y:spot.y+dy};
      if(!floorIsClear(map,next,seen))continue;
      seen.push(next);
      q.push({spot:next,trail:[...trail,next]});
    }
  }
  return [];
}
export function buddyBehavior({ trait, map, clock, player, nearby, cycle, readyToFind, favoriteGate = true }) {
  if (map.visualId === 'home-upstairs' && map.anchors?.bed && distance(player, map.anchors.bed) < 4) return 'sleep';
  if (nearby && cycle % 2 === 0) return 'meet';
  if (map.id === 'gym') return cycle % 2 ? 'sit' : 'exercise';
  if (map.id === 'hub') {
    if (player.y < 5 && favoriteGate) return 'celebrate';
    if (readyToFind && cycle % 3 === 0) return 'find';
    if (clock.weather === 'rain' || clock.weather === 'storm') return 'splash';
    if (!clock.night && cycle % 2 === 1 && trait.range > 1) return 'chase';
  }
  if (trait.name === 'Lazy' || clock.night && cycle % 2) return 'sleep';
  if (trait.name === 'Affectionate') return 'love';
  if (trait.name === 'Competitive' || trait.name === 'Mischievous') return 'run';
  if (trait.name === 'Adventurous' || trait.name === 'Curious') return 'watch';
  return 'sit';
}

