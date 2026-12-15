// Authored places. Every furnishing owns an exact occupied floor rectangle;
// visual height may overlap the floor behind it, but cannot invent a collision.
// Full-room views use visualId to distinguish both floors of the same home.

import { LANE_WARMUP_ID } from './workouts';

// The central lane links Home, Quest Fitness, the trail gate and Garden Cottage.
// Cottage has its own forecourt south of the public garden.
export const HUB = {
  id: 'hub',
  visualId: 'sunkist-lane',
  cols: 23,
  rows: 29,
  spawn: {"x": 10, "y": 20},
  anchors: {
    houseDoor: { x: 5, y: 9 }, fromHouse: { x: 5, y: 10, facing: 'down' },
    gymDoor: { x: 16, y: 9 }, fromGym: { x: 16, y: 10, facing: 'down' },
    cottageDoor: { x: 16, y: 26 }, fromCottage: { x: 16, y: 27, facing: 'down' },
    trailGate: { x: 10, y: 0 },
  },
  trailArrival: [{"x": 10, "y": 0, "facing": "down"}, {"x": 10, "y": 1, "facing": "down"}, {"x": 10, "y": 2, "facing": "down"}, {"x": 10, "y": 3, "facing": "down"}],
  buildings: [
    { name: 'cottage', label: 'HOME', x: 2, y: 4, width: 7, height: 6, door: { x: 5, y: 9 },
      entryArt: { width: 1085, height: 1122, footX: 418 },
      footprint: { x: 2, y: 5, width: 7, height: 5 } },
    { name: 'fitnessHall', label: 'QUEST FITNESS', x: 12, y: 3, width: 9.5, height: 7,
      door: { x: 16, y: 9 }, entryArt: { width: 1371, height: 904, footX: 528 },
      footprint: { x: 12, y: 4, width: 9, height: 6 } },
    { name: 'gardenCottage', label: 'GARDEN COTTAGE', x: 13.45, y: 21.45, width: 7.4, height: 5.55, apron: 3.1,
      door: { x: 16, y: 26 }, entryArt: { width: 1232, height: 879, footX: 485 },
      footprint: { x: 13, y: 24, width: 8, height: 3 } },
  ],
  grid: [
    'TTT..TT..#G#..TT....TTT',
    'T........###..........T',
    'T........###..........T',
    '.T......i###.........T.',
    '........:###yyyyyyyyy..',
    '..hhhhhhh###yyyyyyyyy..',
    '..hhhhhhh###yyyyyyyyy..',
    'T.hhhhhhh###yyyyyyyyy.T',
    '..HHHHHHH###YYYYYYYYY..',
    '..HHHDHHH###YYYYdYYYY..',
    '....###..###...###.....',
    'T..%###.!###!..###....T',
    '...#################!..',
    '...#########-----::---.',
    '.......@@###-....::..-T',
    'T..~~~,::###-.11:::,.-.',
    '..~~~~~:####:::::;:::-.',
    '..~~~~~:+###::,22::33-.',
    '..~~~~~:####-.:::::::-.',
    'T.~~~~.:####-.,.:++:^-.',
    '...~~~&&:###----::----.',
    'T........###..:::......',
    'TT..T.??.###.::.......T',
    'T.......####:..........',
    '.........###:hhhhhhhh..',
    'T...TT...###:HHHHHHHH..',
    'T........###:HHH$HHHH..',
    'T........############,.',
    'TTTTTT..T###..,....,..T',
  ],
  trainingPad: { x: 5, y: 22, width: 4, height: 3 },
  furnishings: [
    { code: 'i', name: 'signpost', x: 8, y: 3, width: 1, height: 1, visualHeight: 1.4, approach: { x: 8, y: 4 } },
    { code: '@', name: 'wellnessBoard', x: 7, y: 14, width: 2, height: 1, visualHeight: 2.02, approach: { x: 8, y: 15 } },
    { code: '%', name: 'mailbox', x: 3, y: 11, width: 1, height: 1, visualHeight: 1.4, approach: { x: 3, y: 12 } },
    { code: '+', name: 'pondBenchWest', x: 8, y: 17, width: 1, height: 1, visualHeight: 1.6, approach: { x: 7, y: 17 },
      interaction: { kind:'bench', label:'Pond Bench', verb:'Sit on the bench',
        seat:{center:8.37, foot:17.93, facing:'left', buddy:{x:7,y:18,facing:'left'}, meditate:true,
          message:'Small rings spread across the pond under the reeds.'} } },
    { code: '&', name: 'pondTapEast', x: 6, y: 20, width: 2, height: 1, visualHeight: 1.82, approach: { x: 8, y: 20 } },
    { code: '?', name: 'stretchRail', x: 6, y: 22, width: 2, height: 1, approach: { x: 7, y: 23 } },
    { code: '1', name: 'gardenHerbs', x: 14, y: 15, width: 2, height: 1, visualHeight: 1.29 },
    { code: '2', name: 'gardenFlowers', x: 15, y: 17, width: 2, height: 1, visualHeight: 1.39 },
    { code: '3', name: 'gardenTrellis', x: 19, y: 17, width: 2, height: 1, visualHeight: 1.83 },
    { code: '+', name: 'gardenBenchNorth', x: 17, y: 19, width: 2, height: 1, visualHeight: 1.2, approach: { x: 17, y: 18 },
      interaction: { kind:'bench', label:'Garden Bench', verb:'Sit on the bench',
        seat:{center:18, foot:19.29, facing:'up', buddy:{x:19,y:18,facing:'left'}, meditate:true,
          message:'From the bench you can hear the fountain beyond the flowers.'} } },
  ],
  interactions: {
    '@': { screen: 'townWellness', verb: 'Read board', label: 'Wellness Board — today’s activity and where to go' },
    '&': { screen: 'habit', params: { moduleId: 'hydration' }, verb: 'Log water', label: 'Pond tap — log the water you drank' },
    '?': { screen: 'workout', params: { workoutId: LANE_WARMUP_ID }, verb: 'Warm up', label: 'Stretch Green — three minutes of easy movement' },
    ';': { verb: 'Listen', label: 'Garden fountain — water trickles between the flower beds.' },
    i: { verb: 'Read sign', label: 'North to the trails. Home and Quest Fitness are south.' },
    '%': { verb: 'Check mail', label: 'Lane notice — Garden Cottage is open, just south of the flower beds.' },
  },
};

function townFixturePlace(name, label, detail) {
  const { x, y, width, height, approach } = HUB.furnishings.find((item) => item.name === name);
  const at = {
    x: Math.max(x, Math.min(x + width - 1, approach.x)),
    y: Math.max(y, Math.min(y + height - 1, approach.y)),
  };
  return { label, detail, at, approach };
}

export const TOWN_PLACES = [
  { heading: 'Buildings and trails', stations: [
    { label: 'Home', at: HUB.anchors.houseDoor, approach: HUB.anchors.fromHouse },
    { label: 'Quest Fitness', at: HUB.anchors.gymDoor, approach: HUB.anchors.fromGym },
    { label: 'Garden Cottage', at: HUB.anchors.cottageDoor, approach: HUB.anchors.fromCottage },
    { label: 'Trail Gate', at: HUB.anchors.trailGate, approach: { x: 10, y: 1 } },
  ] },
  { heading: 'Wellness', stations: [
    townFixturePlace('wellnessBoard', 'Wellness Board', 'See today’s activities'),
    townFixturePlace('pondTapEast', 'Pond Tap', 'Log water'),
    townFixturePlace('pondBenchWest', 'Pond Bench', 'Take a quiet break'),
    townFixturePlace('stretchRail', 'Stretch Green', 'Start a gentle warm-up'),
    townFixturePlace('gardenBenchNorth', 'Garden Bench', 'Sit by the flowers'),
  ] },
  { heading: 'Around town', stations: [
    { label: 'Garden Fountain', at: { x: 17, y: 16 }, approach: { x: 17, y: 17 } },
    townFixturePlace('mailbox', 'Mailbox'),
    townFixturePlace('signpost', 'Trail Sign'),
  ] },
];

// Quest Fitness is a training hall with full equipment footprints and working
// aisles. All five cardio machines share one north-wall row and a clear two-tile
// approach aisle. Strength sits behind that aisle; reception stays by the door.
// Multi-cell art, movement and the seated/standing mounts share these footprints.
export const GYM = {
  id: 'gym',
  visualId: 'quest-fitness',
  cols: 21,
  rows: 19,
  spawn: {"x": 10, "y": 17},
  anchors: {"coach": {"x": 8, "y": 14}, "rowan": {"x": 10, "y": 14}},
  tourStops: {"reception": {"x": 7, "y": 15}, "board": {"x": 5, "y": 17}, "smoothies": {"x": 16, "y": 15}, "lockers": {"x": 2, "y": 15}, "mirror": {"x": 1, "y": 5}, "kettlebells": {"x": 2, "y": 15}, "dumbbells": {"x": 2, "y": 12}, "bench": {"x": 4, "y": 12}, "ezbar": {"x": 2, "y": 10}, "racks": {"x": 3, "y": 9}, "pullups": {"x": 8, "y": 9}, "whiteboard": {"x": 18, "y": 1}, "machines": {"x": 12, "y": 9}, "water": {"x": 19, "y": 8}, "cardio": {"x": 10, "y": 4}, "mats": {"x": 12, "y": 13}, "turf": {"x": 7, "y": 13}},
  grid: [
    '=========V=====O==Z==',
    'M...................|',
    'M.tt.............mm.|',
    'M.tt..c..qqq..x..mm.|',
    'M...................|',
    'M...................|',
    'M..................w|',
    'M.RR.RR.UU..KK..KK.w|',
    'M.RR.RR.UU..KK..KK..|',
    'Mzz.................|',
    'M...................|',
    'Mbbb.B..............|',
    'M....B..............|',
    '|.....S......QQ.....|',
    '|jj.....C.A.........|',
    '|...................|',
    '|LLL..NNN......JIJ..|',
    '|...................|',
    '=====r====X==========',
  ],
  furnishings: [
    {"code": "R", "name": "powerRack", "x": 2, "y": 7, "width": 2, "height": 2},
    {"code": "R", "name": "powerRack", "x": 5, "y": 7, "width": 2, "height": 2},
    {"code": "U", "name": "pullupRig", "x": 8, "y": 7, "width": 2, "height": 2},
    {"code": "w", "name": "waterStation", "x": 19, "y": 6, "width": 1, "height": 2},
    {"code": "b", "name": "dumbbellRack", "x": 1, "y": 11, "width": 3, "height": 1},
    {"code": "B", "name": "flatBench", "x": 5, "y": 11, "width": 1, "height": 2},
    {"code": "z", "name": "dumbbellRack", "x": 1, "y": 9, "width": 2, "height": 1},
    {"code": "j", "name": "kettlebells", "x": 1, "y": 14, "width": 2, "height": 1},
    {"code": "K", "name": "cableMachine", "x": 12, "y": 7, "width": 2, "height": 2},
    {"code": "K", "name": "cableMachine", "x": 16, "y": 7, "width": 2, "height": 2},
    {"code": "S", "name": "pullupRig", "x": 6, "y": 13, "width": 1, "height": 1},
    {"code": "Q", "name": "medicineBalls", "x": 13, "y": 13, "width": 2, "height": 1},
    {"code": "L", "name": "lockers", "x": 1, "y": 16, "width": 3, "height": 1},
    {"code": "N", "name": "reception", "x": 6, "y": 16, "width": 3, "height": 1},
    {"code": "t", "name": "treadmill", "x": 2, "y": 2, "width": 2, "height": 2, "mount": {"x": 2, "y": 3}, "companionSpot": {"x": 3, "y": 4, "facing": "up"}},
    {"code": "c", "name": "bike", "x": 6, "y": 3, "width": 1, "height": 1, "mount": {"x": 6, "y": 3}, "companionSpot": {"x": 7, "y": 4, "facing": "up"}},
    {"code": "q", "name": "rower", "x": 9, "y": 3, "width": 3, "height": 1, "mount": {"x": 10, "y": 3}, "companionSpot": {"x": 11, "y": 4, "facing": "up"}},
    {"code": "x", "name": "stairclimber", "x": 14, "y": 3, "width": 1, "height": 1, "mount": {"x": 14, "y": 3}, "companionSpot": {"x": 15, "y": 4, "facing": "up"}},
    {"code": "m", "name": "elliptical", "x": 17, "y": 2, "width": 2, "height": 2, "mount": {"x": 17, "y": 3}, "companionSpot": {"x": 18, "y": 4, "facing": "up"}},
    {"code": "J", "name": "smoothieBar", "x": 15, "y": 16, "width": 3, "height": 1},
  ],
  zones: [
    {"field": "tile_gym_cardio", "x0": 1, "y0": 1, "x1": 19, "y1": 4},
    {"field": "tile_gym_platform", "x0": 1, "y0": 6, "x1": 10, "y1": 9},
    {"field": "tile_gym_iron", "x0": 1, "y0": 10, "x1": 5, "y1": 14},
    {"field": "tile_gym_iron", "x0": 11, "y0": 6, "x1": 18, "y1": 9},
    {"field": "tile_gym_turf", "x0": 6, "y0": 11, "x1": 9, "y1": 14},
    {"field": "tile_gym_mats", "x0": 11, "y0": 11, "x1": 18, "y1": 14},
    {"field": "tile_gym_entry", "x0": 1, "y0": 15, "x1": 19, "y1": 17},
  ],
  interactions: {
    x: { cardio: 'stairclimber', verb: 'Use stair climber', label: 'Stair Climber — step tracking' },
    m: { cardio: 'elliptical', verb: 'Use elliptical', label: 'Elliptical — step tracking' },
  },
};

// The gym guide sends the player to the free tile next to the equipment.
// The station's usual interaction handles everything after arrival.
export const GYM_STATIONS = [
  { heading: 'Cardio deck', stations: [
    { label: 'Treadmill', detail: 'Walk or run with step tracking', at: { x: 2, y: 3 }, approach: { x: 2, y: 4 } },
    { label: 'Bike', detail: 'Start a GPS-tracked Bike Ride', at: { x: 6, y: 3 }, approach: { x: 6, y: 4 } },
    { label: 'Rower', detail: 'Log strokes while you row', at: { x: 10, y: 3 }, approach: { x: 10, y: 4 } },
    { label: 'Stair Climber', detail: 'Climb with step tracking', at: { x: 14, y: 3 }, approach: { x: 14, y: 4 } },
    { label: 'Elliptical', detail: 'Move with step tracking', at: { x: 17, y: 3 }, approach: { x: 17, y: 4 } },
  ] },
  { heading: 'Strength floor', stations: [
    { label: 'Power Racks', detail: 'Plan lifts in the Forge', at: { x: 3, y: 7 }, approach: { x: 3, y: 6 } },
    { label: 'Pull-Up Rig', detail: 'Plan bodyweight or bar work', at: { x: 8, y: 8 }, approach: { x: 8, y: 9 } },
    { label: 'Cable Machines', detail: 'Plan machine work in the Forge', at: { x: 16, y: 8 }, approach: { x: 16, y: 9 } },
    { label: 'Free Weights', detail: 'Dumbbells, benches, and kettlebells', at: { x: 2, y: 11 }, approach: { x: 2, y: 12 } },
  ] },
  { heading: 'Warm-up and form', stations: [
    { label: 'Turf Lane', detail: 'Dynamic warm-up routine', at: { x: 6, y: 13 }, approach: { x: 6, y: 12 } },
    { label: 'Mat Floor', detail: 'Bodyweight and core routine', at: { x: 13, y: 13 }, approach: { x: 13, y: 12 } },
    { label: 'Form Mirror', detail: 'Open the form check', at: { x: 0, y: 5 }, approach: { x: 1, y: 5 } },
    { label: 'Water Station', detail: 'Log hydration and other habits', at: { x: 19, y: 6 }, approach: { x: 18, y: 6 } },
  ] },
  { heading: 'Coaching and records', stations: [
    { label: 'Coach Maple', detail: 'Talk about training', at: { x: 8, y: 14 }, approach: { x: 8, y: 15 } },
    { label: 'Training Whiteboard', detail: 'Review this week’s training', at: { x: 18, y: 0 }, approach: { x: 18, y: 1 } },
    { label: 'Friends Noticeboard', detail: 'See how friends are doing', at: { x: 5, y: 18 }, approach: { x: 5, y: 17 } },
  ] },
  { heading: 'Front of house', stations: [
    { label: 'Reception', detail: 'Check in and find the Quest Ledger', at: { x: 7, y: 16 }, approach: { x: 7, y: 15 } },
    { label: 'Smoothie Bar', detail: 'Browse drinks and Kinship Knots', at: { x: 16, y: 16 }, approach: { x: 16, y: 15 } },
    { label: 'Lockers', detail: 'Open your supplies', at: { x: 2, y: 16 }, approach: { x: 2, y: 17 } },
  ] },
];

// Home ground floor. The north kitchen opens to dining; the lounge faces its
// screen across a rug. The stair flight runs left-to-right into the northeast
// corner, with its far end on the right wall and a clear landing to its left.
export const DOWNSTAIRS = {
  id: 'home',
  visualId: 'home-downstairs',
  cols: 15,
  rows: 17,
  spawn: {"x":7,"y":15},
  anchors: {"door":{"x":7,"y":16},"stairs":{"x":10,"y":2},"fromStairs":{"x":9,"y":2,"facing":"left"}},
  grid: [
    'WWHHWHHWWWWWWWW',
    'WccnnnuFoossssW',
    'W......F..ssssW',
    'W.........ssssW',
    'W...m.........W',
    'W..aaa........W',
    'W..aaa........W',
    'W...m.........W',
    'WWWWWWW...WWWWW',
    'W...vv.....oo.W',
    'W.............W',
    'W...xx........W',
    'W.l........ff.W',
    'W..fff.p.....pW',
    'W.............W',
    'W.............W',
    'WWWWWWWDWWWWWWW',
  ],
  furnishings: [
    {"code":"c","name":"sink","x":1,"y":1,"width":2,"height":1,"facing":"down"},
    {"code":"n","name":"kitchenCounter","x":3,"y":1,"width":3,"height":1,"facing":"down"},
    {"code":"u","name":"oven","x":6,"y":1,"width":1,"height":1,"facing":"down"},
    {"code":"F","name":"fridge","x":7,"y":1,"width":1,"height":2,"facing":"down"},
    {"code":"a","name":"diningTable","x":3,"y":5,"width":3,"height":2,"facing":"down"},
    {"code":"m","name":"chair","x":4,"y":4,"width":1,"height":1,"facing":"down"},
    {"code":"m","name":"chairBack","x":4,"y":7,"width":1,"height":1,"facing":"up"},
    {"code":"o","name":"bookshelf","x":8,"y":1,"width":2,"height":1,"facing":"down"},
    {"code":"v","name":"television","x":4,"y":9,"width":2,"height":1,"facing":"down"},
    {"code":"f","name":"sofaBack","x":3,"y":13,"width":3,"height":1,"facing":"up"},
    {"code":"x","name":"coffeeTable","x":4,"y":11,"width":2,"height":1,"facing":"down"},
    {"code":"l","name":"floorLamp","x":2,"y":12,"width":1,"height":1,"facing":"down"},
    {"code":"p","name":"plant","x":7,"y":13,"width":1,"height":1,"facing":"down"},
    {"code":"o","name":"bookshelf","x":11,"y":9,"width":2,"height":1,"facing":"down",
      "interaction": { screen: 'cookbook', label: 'Reading shelf — browse the cookbook' }},
    {"code":"f","name":"readingBench","x":11,"y":12,"width":2,"height":1,"facing":"down",
      "interaction": { screen: 'habit', params: { moduleId: 'meditation' }, verb: 'Sit', label: 'Reading bench — sit and be still' }},
    {"code":"p","name":"pottedFern","x":13,"y":13,"width":1,"height":1,"facing":"down"},
    {"code":"s","name":"stairs","x":10,"y":1,"width":4,"height":3,"facing":"right","stairsDirection":"up"},
  ],
  partitions: [{"x":1,"y":8,"width":6,"height":1},{"x":10,"y":8,"width":4,"height":1}],
  doorways: [{"x":7,"y":8,"width":3}],
  wallDecor: [{"name":"wallClock","x":8.25,"y":0.12,"width":0.6,"height":0.65},{"name":"landscapeFrame","x":11.1,"y":8.08,"width":1.8,"height":0.7}],
  zones: [
    {"field":"tile_home_kitchen","x0":1,"y0":1,"x1":9,"y1":3},
    {"field":"tile_home_dining","x0":2,"y0":4,"x1":6,"y1":7,"rug":true,"sprite":"roundRug"},
    {"field":"tile_home_rug","x0":2,"y0":11,"x1":7,"y1":14},
    {"field":"tile_home_entry","x0":7,"y0":4,"x1":9,"y1":15},
    {"field":"tile_home_door_rug","x0":6,"y0":15,"x1":8,"y1":15,"runner":true},
    {"field":"tile_home_reading","x0":10,"y0":10,"x1":13,"y1":13,"rug":true,"sprite":"roundRug"},
  ],
  interactions: {
    n: { screen: 'habit', params: { moduleId: 'diet' }, label: 'Worktop — log a meal' },
    c: { screen: 'habit', params: { moduleId: 'diet' }, label: 'Sink — log a meal' },
    u: { screen: 'habit', params: { moduleId: 'diet' }, label: 'Cooker — log a meal' },
    F: { screen: 'habit', params: { moduleId: 'diet' }, label: 'Fridge — log a meal' },
    a: { screen: 'habit', params: { moduleId: 'diet' }, label: 'Table — log a meal' },
    o: { screen: 'cookbook', label: 'Shelf — the kitchen cookbook' },
    f: { screen: 'habit', params: { moduleId: 'meditation' }, label: 'Sofa — sit and be still' },
    v: { screen: 'week', label: 'Screen — this week so far' },
  },
};

// Upstairs uses one open floor. Furniture and rugs define the sleeping,
// study and reading areas, leaving a clear aisle from the northeast landing.
// The northeast stairwell ends at the right wall and opens to the left,
// matching the flight and unobstructed approach downstairs.
export const BEDROOM = {
  id: 'home',
  visualId: 'home-upstairs',
  cols: 13,
  rows: 15,
  spawn: {"x":7,"y":2,"facing":"left"},
  anchors: {
    introSpawn: { x: 5, y: 7 }, stairs: { x: 8, y: 2 }, bed: { x: 2, y: 3 }, desk: { x: 10, y: 8 },
    deskApproaches: [
      { x: 11, y: 7 }, { x: 10, y: 7 }, { x: 9, y: 7 }, { x: 8, y: 7 },
      { x: 8, y: 8 }, { x: 8, y: 9 }, { x: 8, y: 10 }, { x: 9, y: 10 },
      { x: 10, y: 10 }, { x: 11, y: 10 }, { x: 11, y: 9 },
    ],
  },
  grid: [
    'WWHHWWWWWWWWW',
    'W.eeg.vvssssW',
    'W.EE....ssssW',
    'W.EE....ssssW',
    'W...........W',
    'W...........W',
    'WPP.........W',
    'WPP.........W',
    'W........kkkW',
    'Woo.......m.W',
    'W...........W',
    'Wmml........W',
    'Wmm.p.......W',
    'W...........W',
    'WWWWWWWWWWWWW',
  ],
  furnishings: [
    {"code":"e","name":"bed","x":2,"y":1,"width":2,"height":3,"facing":"up"},
    {"code":"g","name":"nightstand","x":4,"y":1,"width":1,"height":1,"facing":"down"},
    {"code":"P","name":"wardrobe","x":1,"y":6,"width":2,"height":2,"facing":"down"},
    {"code":"v","name":"television","x":6,"y":1,"width":2,"height":1,"facing":"down"},
    {"code":"k","name":"desk","x":9,"y":8,"width":3,"height":1,"facing":"down"},
    {"code":"m","name":"chairBack","x":10,"y":9,"width":1,"height":1,"facing":"up"},
    {"code":"o","name":"bookshelf","x":1,"y":9,"width":2,"height":1,"facing":"down"},
    {"code":"m","name":"armchair","x":1,"y":11,"width":2,"height":2,"facing":"down"},
    {"code":"l","name":"floorLamp","x":3,"y":11,"width":1,"height":1,"facing":"down"},
    {"code":"p","name":"pottedFern","x":4,"y":12,"width":1,"height":1,"facing":"down"},
    {"code":"s","name":"stairs","x":8,"y":1,"width":4,"height":3,"facing":"right","stairsDirection":"down"},
  ],
  wallDecor: [{"name":"wallClock","x":5.2,"y":0.12,"width":0.6,"height":0.65},{"name":"landscapeFrame","x":0.55,"y":0.12,"width":1.25,"height":0.7}],
  zones: [
    {"field":"tile_home_bedside","x0":1,"y0":4,"x1":4,"y1":4,"runner":true},
    {"field":"tile_home_study","x0":8,"y0":8,"x1":11,"y1":11,"rug":true},
    {"field":"tile_home_rug","x0":1,"y0":10,"x1":4,"y1":13,"sprite":"roundRug"},
  ],
  interactions: {
    e: { screen: 'habit', params: { moduleId: 'sleep' }, verb: 'Rest', label: 'Bed — log last night' },
    E: { screen: 'habit', params: { moduleId: 'sleep' }, verb: 'Rest', label: 'Bed — log last night' },
    k: { screen: 'habits', label: 'Desk — your daily habits' },
    o: { screen: 'index', label: 'Shelf — your creature index' },
    v: { screen: 'week', label: 'Screen — this week so far' },
    P: { screen: 'wardrobe', label: 'Closet — choose your clothes' },
  },
};

// The cottage uses the home material and furniture set, with its own layout
// and return spot. Each station has a clear approach off the central aisle.
export const GARDEN_COTTAGE = {
  id: 'home',
  visualId: 'garden-cottage',
  cols: 11,
  rows: 11,
  spawn: { x: 5, y: 9, facing: 'up' },
  anchors: { door: { x: 5, y: 10 } },
  grid: [
    'WWHHWWWHHWW',
    'Wpoo...kkpW',
    'W.........W',
    'W.m.......W',
    'W.aa......W',
    'W.aa...x..W',
    'W..m.....lW',
    'Wp.....ff.W',
    'W.........W',
    'W.........W',
    'WWWWWXWWWWW',
  ],
  furnishings: [
    { code: 'p', name: 'herbPots', x: 1, y: 1, width: 1, height: 1 },
    { code: 'o', name: 'bookshelf', x: 2, y: 1, width: 2, height: 1 },
    { code: 'k', name: 'desk', x: 7, y: 1, width: 2, height: 1 },
    { code: 'p', name: 'pottedFern', x: 9, y: 1, width: 1, height: 1 },
    { code: 'm', name: 'chair', x: 2, y: 3, width: 1, height: 1 },
    { code: 'a', name: 'diningTable', x: 2, y: 4, width: 2, height: 2 },
    { code: 'm', name: 'chairBack', x: 3, y: 6, width: 1, height: 1 },
    { code: 'x', name: 'coffeeTable', x: 7, y: 5, width: 1, height: 1 },
    { code: 'l', name: 'floorLamp', x: 9, y: 6, width: 1, height: 1 },
    { code: 'p', name: 'plant', x: 1, y: 7, width: 1, height: 1 },
    { code: 'f', name: 'sofaBack', x: 7, y: 7, width: 2, height: 1 },
  ],
  wallDecor: [{ name: 'landscapeFrame', x: 4.4, y: 0.16, width: 2.2, height: 0.68 }],
  zones: [
    { field: 'tile_home_dining', x0: 1, y0: 3, x1: 4, y1: 6, rug: true, sprite: 'roundRug' },
    { field: 'tile_home_rug', x0: 6, y0: 4, x1: 9, y1: 8 },
  ],
  interactions: {
    x: { label: 'Rowan’s tea table', verb: 'Fill flask', passage:'cottage' },
    o: { screen: 'index', verb: 'Browse', label: 'Field shelf — browse your Creature Index' },
    k: { screen: 'world', verb: 'Read', label: 'Trail almanac — explore the regions' },
    a: { screen: 'cookbook', verb: 'Open cookbook', label: 'Garden table — browse the cookbook' },
    f: { screen: 'habit', params: { moduleId: 'meditation' }, verb: 'Sit', label: 'Reading nook — pause with your companion' },
    p: { verb: 'Look', label: 'Potted greens — the cottage volunteers water them every morning.' },
  },
};

// Every map's grid must match the cols/rows it claims.
//
// Cheap to assert, and it fails at import rather than as a blank screen or a
// player standing in a wall. Added after a bulk edit spliced the whole gym out
// of this file between two anchors and nothing noticed until the door to it
// threw at runtime.
for (const [name, map] of Object.entries({ HUB, GYM, DOWNSTAIRS, BEDROOM, GARDEN_COTTAGE })) {
  if (map.grid.length !== map.rows) {
    throw new Error(`maps.js: ${name} claims ${map.rows} rows and has ${map.grid.length}`);
  }
  const wrong = map.grid.findIndex((row) => row.length !== map.cols);
  if (wrong >= 0) {
    throw new Error(
      `maps.js: ${name} row ${wrong} is ${map.grid[wrong].length} wide, expected ${map.cols}`
    );
  }
  const occupied = new Set();
  for (const item of map.furnishings || []) {
    if (![item.x, item.y, item.width, item.height].every(Number.isInteger)
      || item.width < 1 || item.height < 1 || item.x < 0 || item.y < 0
      || item.x + item.width > map.cols || item.y + item.height > map.rows) {
      throw new Error(`maps.js: ${name} has an invalid ${item.name} footprint`);
    }
    const compatible = item.code === 'e' ? ['e', 'E'] : item.code === 'J' ? ['J', 'I'] : [item.code];
    for (let y = item.y; y < item.y + item.height; y += 1) {
      for (let x = item.x; x < item.x + item.width; x += 1) {
        const key = `${x},${y}`;
        if (occupied.has(key) || !compatible.includes(map.grid[y][x])) {
          throw new Error(`maps.js: ${name} ${item.name} disagrees with the floor at ${key}`);
        }
        occupied.add(key);
      }
    }
  }
}

const BLOCKED = new Set([
  'T', '~', 'h', 'H', 'y', 'Y',
  'W', '=', '|', 'M', 'R', 'b', 'K', 't', 'B', 'w', 'C', 'A', 'V', 'O', 'Z',
  // Furniture. A rug is walkable; everything else you walk around.
  'e', 'E', 'v', 'k', 'f', 'a', 'c', 'F', 'o', 'p',
  'L', 'U', 'j', 'q', 'N', 'z', 'S', 'Q', 'J', 'I', 'r',
  // House furniture.
  'n', 'u', 'm', 'x', 'l', 'P', 'g',
  // Out on the lane.
  'i', '!', '+', '%', '-', '@', '&', '?', '1', '2', '3', ';',
]);

// Walking into a station is how you use it. A blocked tile that answers a bump
// gives the room its affordances: the equipment IS the menu, so the gym does
// not need a wall of buttons explaining itself.
// The gym's equipment IS the menu. Each piece opens the system it stands for,
// so the room teaches by being walked around rather than by listing itself.
//
// The cardio deck is the one that needed a distinction rather than a link.
// Treadmill, bike and rower share the room's cardio console. Treadmill/rower
// listen for movement on the phone; the bike explicitly starts outdoor GPS.
// None passes a route id, so gym effort never fills an outdoor trail quota.
const INTERACTIONS = {
  // The iron is where you WRITE a session. Ask Coach if you want one handed to
  // you. That split is the whole logic of the room: equipment is the work,
  // people are the advice.
  // EVERY piece of equipment in the room opens the Forge. There is one place
  // you write a session, and which lump of iron you happened to walk up to
  // does not change that — the label says what you are standing at, the
  // destination is always the same.
  R: { screen: 'forge', verb: 'Plan lifts', label: 'Power rack — build your own session' },
  b: { screen: 'forge', verb: 'Plan weights', label: 'Dumbbell run — build your own session' },
  K: { screen: 'forge', verb: 'Plan cable work', label: 'Cable machine — build your own session' },
  U: { screen: 'forge', verb: 'Plan pull-ups', label: 'Pull-up bar — build your own session' },
  z: { screen: 'forge', verb: 'Plan bar work', label: 'EZ-bar cradle — build your own session' },
  j: { screen: 'forge', verb: 'Plan kettlebells', label: 'Kettlebells — build your own session' },
  // Not a screen: you step ONTO these and the room stays around you.
  t: { cardio: 'treadmill', verb: 'Use treadmill', label: 'Treadmill — step tracking' },
  // `c` is a kitchen counter at home, whose map-local interaction overrides
  // this one. In the gym it is the cycle station; TileMap has the matching
  // map-local prop override so the code cannot draw a counter on the cardio wall.
  c: { cardio: 'bike', verb: 'Use bike', label: 'Bike — start a GPS-tracked Bike Ride' },
  q: { cardio: 'rower', verb: 'Use rower', label: 'Rower — log strokes as you row' },
  Z: { screen: 'week', verb: 'Read training log', label: "Whiteboard — this week's work" },
  L: { screen: 'bag', verb: 'Open lockers', label: 'Lockers — your supplies' },
  // Reception is attendance and the Quest Ledger. Walking into the desk
  // records today's first arrival time; the Phone owns the broader record.
  // The cork noticeboard is the friends board — the same BoardScreen Friends
  // opens. Do not move the boards onto N.
  N: { screen: 'reception', verb: 'Check in', label: 'Reception — check in and the Quest Ledger' },
  r: { screen: 'board', verb: 'Read friends board', label: 'Noticeboard — how your friends are doing' },
  // Front of house. The bar and the reception Quest Ledger are the only
  // places credit is spent, and credit is only ever minted by real effort —
  // see src/state/economy.js.
  J: { screen: 'smoothiebar', verb: 'Browse drinks', label: 'Smoothie bar — blends and Kinship Knots' },
  I: { screen: 'smoothiebar', verb: 'Browse drinks', label: 'Smoothie bar — blends and Kinship Knots' },
  // A flat bench is iron, not furniture. It used to open 'rest', which is the
  // HOUSE — so walking into a bench in the middle of the gym put you in your
  // own kitchen. It belongs with the racks: something you write a session on.
  B: { screen: 'forge', verb: 'Plan bench work', label: 'Flat bench — build your own session' },
  w: { screen: 'habits', verb: 'Open habits', label: 'Water station — daily habits' },
  M: { screen: 'formcheck', verb: 'Check form', label: 'Mirror — form check' },
  // Coach Maple is chat once you have a companion; before that she is the
  // goal conversation. GymScreen resolves it, because sending a live save
  // to the goal screen would re-run START_GAME and replace the party.
  // Bumping her is how you talk. Shelf sessions live on the gym menu.
  C: { screen: 'coach', verb: 'Talk', label: 'Coach Maple — she will talk with you' },
  A: { screen: 'sparIntro', verb: 'Talk', label: 'Rowan — he wants a challenge with his companion' },
  // The two zones at the south end. Each opens the routine it is FOR rather
  // than the list of all of them: you walked to the turf, so you already
  // said which one you wanted.
  S: { screen: 'workout', params: { workoutId: 'warmup' }, verb: 'Open warm-up', label: 'Turf lane — dynamic walking stretches' },
  Q: { screen: 'workout', params: { workoutId: 'core' }, verb: 'Open core routine', label: 'Mat floor — bodyweight and core' },
  // Route 1 is the version WITH encounters. This is the one without.
  // (See the treadmill entry above.)
};

// A map may override what its own furniture does. The bookshelf in a kitchen is
// a cookbook and the one in a bedroom is not, so the meaning belongs to the
// room rather than to the tile code.
// A map with some of its people taken out of it.
//
// Rowan is mid-session with Coach when you first walk in, and the push-up
// contest is that scene. Afterwards he has finished and gone home — leaving him
// standing on the mats forever made the one staged moment in the room read as
// furniture. Returns the SAME object when there is nothing to remove, so the
// common case allocates nothing and TileMap's memo does not churn.
export function mapWithout(map, codes) {
  const drop = new Set(codes);
  if (!map.grid.some((row) => [...row].some((c) => drop.has(c)))) return map;
  return {
    ...map,
    grid: map.grid.map((row) => [...row].map((c) => (drop.has(c) ? '.' : c)).join('')),
  };
}

export function interactionForCode(code, map) {
  if (map && map.interactions && map.interactions[code]) return map.interactions[code];
  return INTERACTIONS[code] || null;
}

export function tileAt(map, x, y) {
  if (y < 0 || y >= map.rows || x < 0 || x >= map.cols) return 'T';
  return map.grid[y][x];
}

export function furnishingAt(map, x, y) {
  return (map.furnishings || []).find((item) => x >= item.x && y >= item.y
    && x < item.x + item.width && y < item.y + item.height) || null;
}

export function interactionAt(map, x, y) {
  return furnishingAt(map, x, y)?.interaction || interactionForCode(tileAt(map, x, y), map);
}

export function interactionFrom(map, x, y, player) {
  const approach = furnishingAt(map, x, y)?.approach;
  return !approach || (approach.x === player.x && approach.y === player.y) ? interactionAt(map, x, y) : null;
}

export function isWalkable(map, x, y) {
  const code = tileAt(map, x, y);
  if (map.id === 'home' && code === 's' && map.anchors?.stairs) {
    // The stair shaft has structural cheeks. Its open foot is the only
    // entrance, so a manual side step cannot pass through the wall or rail.
    return x === map.anchors.stairs.x && y === map.anchors.stairs.y;
  }
  return !BLOCKED.has(code);
}

export function triggerForCode(code) {
  switch (code) {
    case 'D':
      return 'rest';
    case 'd':
      return 'gym';
    case 'G':
      return 'route';
    case 'X':
      return 'hub';
    case '$':
      return 'cottage';
    default:
      return null;
  }
}

// A code that leads somewhere and a code that opens something must never be the
// same letter.
//
// Every walking screen asks `interactionForCode` FIRST and falls through to
// `triggerForCode`, so a shared interaction silently shadows a door. The
// noticeboard was added on 'G' — which is the north gate — and Sunkist Lane's way
// out to Route 1 became a noticeboard. Nothing complained: both codes were
// valid, both tables were well formed, and the only symptom was a door that led
// somewhere else.
//
// Picking the letter by checking the sprite tables is not enough; it has to be
// free in the GRIDS and in every table that claims a code.
const TRIGGER_CODES = ['D', 'd', 'G', 'X', '$'];
const shadowed = TRIGGER_CODES.filter((c) => INTERACTIONS[c]);
if (shadowed.length) {
  throw new Error(
    `maps: ${shadowed.join(', ')} is both a trigger and a shared interaction — `
    + 'the interaction wins and the door stops working.'
  );
}

export const TRIGGER_LABELS = {
  rest: 'Home',
  gym: 'Quest Fitness',
  route: 'the trails',
  hub: 'Sunkist Lane',
  cottage: 'Garden Cottage',
};

export default HUB;
