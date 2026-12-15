// Quest Fitness uses the same movement identifiers, records, and lessons as
// Forge. One floor prompt can lead to a single block or a saved program.
import { GYM, GYM_STATIONS } from './maps';

export const STATIONS = {
  b: { label: 'Dumbbell rack', ids: ['dbcurl', 'dbshoulderpress', 'dbrow', 'dblateral'] },
  R: { label: 'Power rack', ids: ['bbsquat', 'bbfrontsquat', 'bboverhead', 'bbrow'] },
  U: { label: 'Pull-up rig', ids: ['pullup', 'chinup', 'hang', 'scapularpull'] },
  z: { label: 'EZ-bar cradle', ids: ['bbcurl', 'bbrow', 'bbshrug'] },
  K: { label: 'Cable machine', ids: ['cablecurl', 'cabletriceps', 'latpulldown', 'seatedrow'] },
  B: { label: 'Flat bench', ids: ['dbbench', 'bbbench', 'inclinepushup', 'dbfly'] },
  j: { label: 'Kettlebell rack', ids: ['kbgoblet', 'kbrow', 'kbhalo', 'kbdeadlift'] },
  Q: { label: 'Mat floor', ids: ['birddog', 'deadbug', 'hipbridge', 'plank'], workout: 'core' },
  S: { label: 'Turf lane', ids: ['marchinplace', 'armcircles', 'standingkneeraise', 'wristcircles'], workout: 'warmup' },
};
export const FLOOR_INTERACTIONS = Object.fromEntries(Object.entries(STATIONS).map(([code, { label }]) =>
  [code, { screen: 'clubhouse', label, verb: 'Use ' + label.toLowerCase() }]));
export const GYM_GUIDE = GYM_STATIONS.map((section, i) => i !== 1 ? section : {
  ...section,
  stations: [
    ...section.stations.map((s) => ({ ...s, detail: 'Log a set or plan in the Forge' })),
    { label: 'Flat Bench', detail: 'Bench press and flys', at: { x: 5, y: 12 }, approach: { x: 4, y: 12 } },
    { label: 'Kettlebells', detail: 'Goblet squats and rows', at: { x: 1, y: 14 }, approach: { x: 1, y: 13 } },
    { label: 'EZ-bar', detail: 'Curls, rows and shrugs', at: { x: 2, y: 9 }, approach: { x: 2, y: 10 } },
  ],
});

export const CLUB_GEAR = [
  { id: 'bell', name: 'Counting bell', rank: 0, detail: 'Your companion chimes for each counted rep at a station.' },
  { id: 'scarf', name: 'Team scarf', rank: 2, detail: 'Earn 2 extra bond on your partner’s first scarf set each day.' },
  { id: 'lens', name: 'Memory visor', rank: 4, detail: 'Your companion remembers the first cue of each Cup round.' },
];

// Each member walks between a real station and a place to rest. Paths stay
// out of the arrival area, the guide’s aisle and the other circuits.
export const CLUB_TRAINERS = [
  { id: 'jules', name: 'Jules', kit: 'hero_woman', outfit: 'spark', buddy: 'emberkit', hp: 44,
    line: 'My partner watches the cables like they’re vines. Think we could get a round in together?',
    path: [[16, 9], [16, 10], [16, 11], [16, 12], [15, 12], [14, 12]], faces: ['up', 'down'] },
  { id: 'tari', name: 'Tari', kit: 'hero_nonbinary', outfit: 'pace', buddy: 'wispurr', hp: 59,
    line: 'I take a break between sets to watch Wispurr chase its own tail. We’re up for a friendly match.',
    path: [[8, 9], [8, 10], [8, 11], [7, 11], [6, 11]], faces: ['up', 'left'] },
  { id: 'sam', name: 'Sam', kit: 'hero_man', outfit: 'spark', buddy: 'pebblepup', hp: 74,
    line: 'Pebblepup and I walk the long way to the water station. He knows the way back by heart.',
    path: [[17, 6], [18, 6], [18, 7], [18, 8], [19, 8]], faces: ['down', 'up'] },
];

export function floorMember(trainer, tick) {
  const n = trainer.path.length - 1;
  const period = 2 * n + 22;
  const phase = tick % period;
  const index = phase < 14 ? 0 : Math.min(n, phase - 13, period - phase);
  const [x, y] = trainer.path[index];
  const resting = index === n;
  const [a, b] = trainer.path[Math.max(0, Math.min(n, index + (phase < n + 13 ? 1 : -1)))];
  const facing = !index || resting ? trainer.faces[resting ? 1 : 0]
    : a > x ? 'right' : a < x ? 'left' : b > y ? 'down' : 'up';
  return { id: trainer.id, name: trainer.name, kind: 'resident', kit: trainer.kit, outfit: trainer.outfit,
    x, y, facing, pose: !index ? 'exercise' : resting ? 'sit' : 'run', stepMs: 360,
    smallTalk: phase >= 2 && phase < 6 ? 'One more!' : undefined };
}

export const CLUB_ROOMS = [
  { id: 'loft', name: 'Sunroom', rank: 2, detail: 'A quiet loft for stretching, floor exercises and partner work.',
    layout: [['S', 2, 2], ['Q', 6, 2], ['Q', 2, 5], ['S', 8, 5]], floor: 'tile_gym_turf' },
  { id: 'vault', name: 'Iron Hall', rank: 5, detail: 'A separate strength room with a rack, bench and cable station.',
    layout: [['R', 2, 2], ['K', 7, 2], ['B', 3, 5], ['j', 7, 6]], floor: 'tile_gym_platform' },
];

// Keep the same material library, collision dimensions and object footprints
// as the main floor. Every door and item is also targetable by tap to walk.
export function studioMap(room) {
  const grid = ['===O=V=O===', ...Array(7).fill('|.........|'), '=====X====='].map((r) => [...r]);
  const furnishings = room.layout.map(([code, x, y]) => {
    const fixture = GYM.furnishings.find((f) => f.code === code);
    for (let dy = 0; dy < fixture.height; dy++) {
      for (let dx = 0; dx < fixture.width; dx++) grid[y + dy][x + dx] = code;
    }
    return { ...fixture, x, y };
  });
  return { id: 'gym', visualId: 'club-' + room.id, cols: 11, rows: 9, spawn: { x: 5, y: 7 },
    grid: grid.map((row) => row.join('')), interactions: FLOOR_INTERACTIONS, furnishings,
    zones: [{ x0: 1, y0: 2, x1: 4, y1: 6, field: room.floor }, { x0: 6, y0: 2, x1: 9, y1: 6, field: room.floor }] };
}
