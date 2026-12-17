import { counters, passageVisit } from './passage';
import { worldClock } from '../state/livingClock';
export const visitCounter = (state, id) => passageVisit(state.meta.lane?.passage || {}, id, worldClock(state).dayKey);
export const cottageGuide = (key, x, y) => [{heading:'Mountain passage',stations:[
  {label:counters[key].verb, detail:counters[key].detail, at:{x,y}, approach:{x,y:y+1}},
]}];
import { HUB, GARDEN_COTTAGE, TOWN_PLACES } from './maps';
import { NEIGHBORS } from '../state/laneReducer';
import { laneFacing, sameLaneTile } from './laneRoutine';
import { expandSunkist } from './westernTownBounds';

// The opening tour keeps its original map. In free play, the south road
// forks around the hill and rejoins in front of the two tunnel lanterns.
const southRoad = [
  'T........###:HHH$HHHH..', // 26
  'Thhhhh...############,.',
  'Thhhhh###########.....T',
  'Thhhhh####i######..,T.T',
  'THHHHH#hhhhhhhh.##...TT', // 30
  'T.#####hhhhhhhh.##..,.T',
  'T..##.#hhhhhhhh###!...T',
  'T..##.#HHHHHHHH###....T',
  'T..#####W###W####..,..T',
  'T..##############.....T', // 35
  'T..,....!...,..!....TTT',
  'TTTTTTTTTTTTTTTTTTTTTTT',
];
const mapGrid = [
  ...HUB.grid.slice(0, 26).map((row,y) => {
    if (y === 22) return row.slice(0, 4) + ',' + row.slice(5);
    if (y === 25) return 'T........###:HHHHHHHH..';
    return row;
  }),
  ...southRoad,
];
import { eastRow, eastBuildings, eastDoors, eastStations } from './eastLane';
export { EAST, errandHint } from './eastLane';
const outskirts=expandSunkist(mapGrid.map(eastRow));
const expanded=outskirts.grid;
const bridgeGrid = expanded.map((row, y) => y === 17 ? row.slice(0, 2) + ':::::' + row.slice(7) : row);
const anchors = { ...HUB.anchors,
  millDoor: { x:3, y:30 }, fromMill: { x:3, y:31, facing:'down' },
  tunnelDoor: { x:10, y:33 }, fromTunnel: { x:10, y:34, facing:'down' },
};
export const millDoor = p => sameLaneTile(p, anchors.millDoor);
const porch={x:6,y:10,width:2,height:1,code:'+',name:'parkBench',visualHeight:1.08,
  approach:{x:6,y:11},interaction:{kind:'bench',label:'Porch bench',verb:'Sit on the bench',
    seat:{center:6.85,foot:10.91,buddy:{x:7,y:11,facing:'left'},message:'From here you can see the gym and the path down to the pond.'}}};
export const LANE_PLACES = [...TOWN_PLACES.map(group=>({...group,stations:group.stations.filter(st=>st.label!=='Trail Gate')})),
  {heading:'Town trailheads and orchard',stations:outskirts.stations},{heading:'Outside home',stations:[
  {label:'Porch bench',detail:'Rest where Rowan waited for you',at:{x:porch.x,y:porch.y},approach:porch.approach}
]}, {heading:'East lane',stations:eastStations}, { heading:'South road', stations:[
  { label:'South Tunnel', at:anchors.tunnelDoor, approach:anchors.fromTunnel, detail:'Glimmerdeep Caves → Alder Reach' },
  { label:'Mill House', at:anchors.millDoor, approach:anchors.fromMill, detail:'Learn Kit’s cave call' },
] }];

const guard = (x, y, variant, name, words) => ({
  x, y, variant, side:variant % 2 ? 'right' : 'left', code:'W', name:'securityGuard', drawnSeparately:true,
  width:1, height:1, interaction:{ label:'Guard ' + name, verb:'Talk to ' + name, words },
});
const entranceGuards = [
  guard(8,34,0,'Mara','The caves are open. Take the lantern path north. The steps on the far side lead straight into Alder Reach’s harbor.'),
  guard(12,34,1,'Pax','Listen to your footsteps under the arch. Sometimes you hear a second set before your companion even moves.'),
];
const farGuards = [
  guard(2,4,2,'Iris','The blue moss stirs when you step on it. If you want a quiet crossing, get glowmint from Nia’s Potting Shed.'),
  guard(6,4,3,'Sol','Three caves, then daylight. You can turn back anywhere. Finch pays for letters left in the red postbox across the mountain.'),
];
const doorway = (door, approach, interaction) => ({
  ...door, code:'H', name:'doorway', width:1, height:1, drawnSeparately:true, approach, interaction,
});
export const LANE_MAP = {
  ...HUB, cols:outskirts.cols, rows:outskirts.rows, grid:expanded, anchors, guards:entranceGuards,
  gates:outskirts.gates,trailWalks:outskirts.trailWalks,
  buildings:[...HUB.buildings, ...eastBuildings,
    { name:'millHouse', label:'MILL HOUSE', door:anchors.millDoor, x:.72, y:25.8, width:5.65, height:5.2,
      entryArt:{ width:1180, height:946, footX:555 }, footprint:{x:1,y:27,width:5,height:4} },
    { name:'southTunnel', label:'SOUTH TUNNEL', door:anchors.tunnelDoor, x:6.2, y:30, width:8.6, height:4,
      entryArt:{ width:1744, height:720, footX:867 }, footprint:{x:7,y:30,width:8,height:4}, apron:2.32 },
  ],
  furnishings:[...HUB.furnishings, porch, ...eastDoors, ...outskirts.furnishings,
    doorway(anchors.millDoor, anchors.fromMill, { label:'Mill House', verb:'Visit Mill House', screen:'cottage', params:{mill:true} }),
    doorway(anchors.tunnelDoor, anchors.fromTunnel, { label:'South Tunnel', verb:'Enter tunnel', screen:'tunnel' }),
    { x:10,y:29,code:'i',name:'signpost',width:1,height:1,visualHeight:1.4,approach:{x:10,y:28},
      interaction:{ label:'South road',verb:'Read sign',words:'South Tunnel → Follow the road around the hill. Follow the blue crystals north for Glimmerdeep Caves and Alder Reach.\n← Mill House' } },
    ...entranceGuards,
  ],
  interactions:{ ...HUB.interactions, '%':{ label:'Mailbox · News from the lane', verb:'Check mail', screen:'laneLife' } },
};
export const BRIDGE_MAP = { ...LANE_MAP, grid: bridgeGrid };

// The cobbles continue past the lamps. Only the north edge changes maps.
export const SOUTH_TUNNEL = {
  id:'tunnel', visualId:'south-tunnel', cols:9, rows:13, guards:farGuards,
  spawn:{ x:4, y:10, facing:'up' },
  anchors:{ cave:{ x:4, y:0 }, return:{ x:4, y:12 } },
  grid:[
    'WWWWWWWWW','WWW...WWW','WWW...WWW','WWW...WWW',
    'WWW...WWW','WW.....WW','WW.....WW','WW.....WW',
    'WW.....WW','WW.....WW','WW.....WW','WW.....WW',
    'WWWXXXWWW',
  ],
  furnishings:[
    ...farGuards,
    { x:3, y:0, width:3, height:1, code:'W', name:'caveDoor', drawnSeparately:true,
      interaction:{ label:'Glimmerdeep Caves', verb:'Enter caves', screen:'caverns' } },
  ],
  interactions:{},
};


const mill = {
  ...GARDEN_COTTAGE, visualId: 'mill-house',
  grid: ['WWHHWWWHHWW','Wp..oo..ppW','W.........W','W..m......W','W..aa..ff.W',
    'W..aa.....W','W......x..W','W.p......lW','W.........W','W.........W','WWWWWXWWWWW'],
  furnishings: [
    ['p','herbPots',1,1], ['o','bookshelf',4,1,2], ['p','storageChest',8,1,2],
    ['m','chair',3,3], ['a','diningTable',3,4,2,2], ['f','sofaBack',7,4,2],
    ['x','coffeeTable',7,6], ['p','pottedFern',2,7], ['l','floorLamp',9,7],
  ].map(([code, name, x, y, width = 1, height = 1]) => ({ code, name, x, y, width, height })),
  interactions: {},
  zones: [{ field: 'tile_home_rug', x0: 6, y0: 3, x1: 9, y1: 7, rug: true, sprite: 'roundRug' }],
};
export const MILL_HOUSE = { ...mill, interactions: {
  a: { ...counters.mill, passage:'mill' },
  x: { words: 'There’s a brass plaque on the case. “Kit, my first duet was with you. Dad.”', label: 'Fiddle case', verb: 'Read' },
  o: { words: 'Every Sunkist melody is here, from the morning march to the last autumn dance.', label: 'Sheet music', verb: 'Read' },
  p: { words: 'The trunk still smells faintly of the cedar woods across the river.', label: 'Cedar and herbs', verb: 'Examine' },
  f: { screen: 'laneLife', label: 'Read the village post', verb: 'Browse' },
} };
export const VACANT_MILL = {
  ...mill, grid: mill.grid.map((row, y) => y === 1 ? 'W.......ppW' : row.replace(/[maxflp]/g,'.')),
  furnishings: mill.furnishings.filter(item => item.name === 'storageChest'),
  interactions: { p: { ...counters.mill, label:'Kit’s packing chest', passage:'mill' } },
  zones: [],
};

// Each route is authored as turns on real floor tiles. The walker waits
// at the start for a beat, turns to converse, then makes another circuit.
function lap(id, title, pose, words, corners) {
  const track = [];
  corners.forEach(([x, y], i) => {
    const [nx, ny] = corners[(i + 1) % corners.length];
    const steps = Math.abs(nx - x) + Math.abs(ny - y);
    for (let d = 0; d < steps; d++) track.push({ x: x + Math.sign(nx - x) * d, y: y + Math.sign(ny - y) * d });
  });
  const person = NEIGHBORS[id];
  const pet = id === 'drip' ? { name: 'Drip', spriteKey: 'dewbble' } : id === 'button' ? { name: 'Button', spriteKey: 'sporelet' } : { name: 'Glim', spriteKey: 'lanternbud' };
  // Every lap repeats exactly. Reuse the same descriptor across the nine
  // waiting beats and unrelated renders so idle actors can skip rendering.
  const actor = { ...(person ? { ...person, kind: 'resident' } : pet), id, stepMs: 390 };
  const frames = track.map((at, index) => {
    const prior = track[(index + track.length - 1) % track.length];
    return { ...actor, ...at, facing: index ? laneFacing(prior, at) : pose === 'sit' ? (id === 'nia' ? 'left' : 'right') : id === 'nia' ? 'left' : 'down',
      pose: index ? undefined : pose, smallTalk: index ? undefined : words };
  });
  return { id, title, pose, words, track, actor, frames };
}

export { streetPath, streetExchange, streetFrame, frontStep } from './streetWalk';
const lanes = {
  supper:lap('nia','Potting Shed','talk','A night cutting.',[[4,5],[6,5],[6,6],[4,6]]),
  finish:lap('beck','Workshop','talk','Nice and smooth.',[[4,5],[6,5],[6,6],[4,6]]),
  letters:lap('finch','Wagon','talk','Last letter.',[[4,5],[6,5],[6,6],[4,6]]),
  nia: lap('nia','Garden fountain','talk','Mint for tea?', [[18,15],[20,15],[20,16],[18,16]]),
  plant: lap('nia','Mint beds','talk','A little shade.', [[18,14],[19,14],[19,15],[18,15]]),
  picnic: lap('nia','Picnic lawn','sit','Saved a seat!', [[3,21],[4,21],[3,21],[3,22]]),
  beck: lap('beck','Pond bank','stretch','Good stretch.', [[5,21],[2,21],[2,20],[1,20],[1,21],[2,21]]),
  saw: lap('beck','Pond bank','exercise','Pass the saw?', [[5,13],[4,13],[4,12],[5,12]]),
  bread: lap('beck','Picnic lawn','sit','Fresh bread!', [[2,21],[1,21],[2,21],[2,22]]),
  training: lap('beck','Gym courtyard','exercise','Best of three?', [[14,11],[13,11],[13,10],[14,10]]),
  spar: lap('nia','Gym courtyard','exercise','You’re on!', [[19,11],[20,11],[20,10],[19,10]]),
  market: lap('finch','Market corner','talk','Fresh apples!', [[13,11],[14,11],[14,10],[13,10]]),
  wagon: lap('finch','Mailbox','talk','Letters!', [[4,12],[5,12],[5,13],[4,13]]),
  arrival: lap('oren','South road','talk','Mind the case.', [[9,25],[8,25],[8,26],[9,26]]),
  sail: lap('oren','South road','talk','Hear the birds?', [[9,26],[9,25],[8,25],[8,26]]),
  fiddle: lap('kit','Stretch Green','celebrate','One, two, three!', [[4,23],[3,23],[3,24],[4,24]]),
  lamps: lap('kit','Lamp walk','celebrate','Light them up!', [[10,14],[10,17],[11,17],[11,14]]),
  splash: lap('drip','Picnic lawn','celebrate','Catch!', [[2,23],[1,23]]),
  chase: lap('button','Picnic lawn','celebrate','Bup!', [[1,24],[2,24]]),
  lost: lap('button','Stretch Green','talk','…?', [[6,25],[7,25],[7,26],[6,26]]),
  found: lap('button','Garden','celebrate','Bup!', [[19,18],[20,18],[19,18],[19,19]]),
  night: lap('glim','Pond','talk','Glim!', [[5,14],[6,14],[6,13],[5,13]]),
  dad: lap('oren','Mill House','sit','In tune.', [[4,6],[5,6],[5,5],[5,4],[5,6]]),
  kid: lap('kit','Mill House','celebrate','One more?', [[7,5],[8,5],[8,6],[8,5]]),
};

export function community(lane, hour, place = 'hub') {
  const evening = hour >= 18 && hour < 20;
  const lunch = hour === 12 || hour === 13;
  const closed = hour < 6 || hour >= 21;
  if(place==='pottingShed')return closed?[lanes.supper]:[];
  if(place==='workshop')return closed?[lanes.finish]:[];
  if(place==='caravan')return hour<8||hour>=18?[lanes.letters]:[];
  if(place==='leagueHall')return [];
  if (place === 'mill') return closed && lane.moved ? [lanes.dad, lanes.kid] : [];
  if (closed) return [lanes.night];
  const routes = [
    evening ? lanes.spar : lunch ? lanes.picnic : hour === 15 || hour === 16 ? lanes.plant : lanes.nia,
    evening ? lanes.training : lunch ? lanes.bread : hour < 10 ? lanes.saw : lanes.beck,
    lane.moved ? lanes.sail : lanes.arrival,
  ];
  if (hour >= 8 && hour < 18) routes.push(hour < 12 || lunch ? lanes.market : lanes.wagon);
  if (lane.moved) routes.push(hour >= 17 ? lanes.lamps : lanes.fiddle);
  if (lunch) routes.push(lanes.splash);
  if (lane.rescue !== 'found') routes.push(lane.rescue === 'home' ? (lunch ? lanes.chase : lanes.found) : lanes.lost);
  if (hour === 20) routes.push(lanes.night);
  return routes;
}

export function stroll(route, step) {
  const beat = (step + (route.pose === 'sit' ? 0 : route.id.length * 2)) % (route.track.length + 9);
  return route.frames[Math.max(0, beat - 9)];
}
