import { getCreature } from './creatures';
import { WILD_COMPANIONS } from './wild';
import { stoneNames } from './passage';

// Each span is the inclusive horizontal extent of walkable ground in a row
// of the original painting. Keep collision, tap targets and art in one space.
const sequence = ['lantern','mirror','windrise','alder'];
const rooms = {
  lantern: {
    title:'Lantern Hollow', tone:'rocky', pool:['pebblepup','rubblet','sporelet','lanternbud'],
    hint:'Circle the mine cart. Glowing moss attracts wild companions.',
    north:2, rows:[
      [],[],[11,13],[9,15],[5,20],[3,19],[4,9,13,22],[3,7,14,21],[2,7,16,20],
      [2,6,17,22],[1,6,18,22],[1,5,18,22],[1,5,18,22],[1,5,18,23],
      [2,7,16,23],[3,10,14,22],[3,21],[2,21],[2,21],[3,20],[5,19],[7,16],[10,14],[10,14],[11,13],
    ],
    moss:[[3,8,3,3],[1,11,2,2],[19,5,3,2],[20,13,3,3],[4,19,4,2],[17,19,3,2]],
    stone:[20,6], creature:[5,9,'pebblepup'], special:[4,17,'cache'],
  },
  mirror:{
    title:'Mirror Lake', tone:'ice-cavern', pool:['dewbble','facetel','stillcup','kitefin'],
    hint:'Either bridge leads north. Look for a pearl near the water.',
    north:2, rows:[
      [],[],[11,13],[9,15],[6,18],[4,20],[2,22],[2,4,6,6,8,16,18,18,20,22],
      [3,4,6,6,8,16,18,18,20,21],[6,6,18,18],[6,6,18,18],[6,6,18,18],[6,6,18,18],
      [6,6,18,18],[2,4,6,6,8,16,18,18,20,21],[2,22],[1,23],[3,21],[4,19],[6,19],
      [7,18],[8,16],[6,18],[7,17],[11,13],
    ],
    moss:[[6,4,2,1],[17,4,2,1],[2,15,1,2],[20,16,3,2],[7,19,3,2],[15,21,2,2]],
    stone:[3,15], creature:[18,16,'facetel'],
  },
  windrise:{
    title:'Windrise Steps', tone:'moonstone', pool:['wispurr','fernap','bramblet','loftburr'],
    hint:'Take the stone steps toward daylight. A bell waits in the east.',
    north:3, rows:[
      [],[],[],[11,13],[10,14],[6,18],[6,18],[4,20],[3,5,10,14,19,21],
      [2,3,10,14],[2,3,10,14,21,22],[2,5,10,14,18,21],[3,20],
      [4,6,9,14,16,19],[3,5,11,14,17,20],[2,5,11,14,17,22],
      [3,7,10,13,19,22],[3,4,8,13,19,21],[2,4,8,14,17,20],[3,17,19,20],
      [4,5,10,15,19,20],[9,14],[9,14],[9,14],[11,13],
    ],
    moss:[[2,15,2,1],[3,17,2,3],[19,15,3,2],[19,19,2,2]],
    stone:[4,19], creature:[6,12,'wispurr'], special:[18,15,'bell'],
  },
  alder:{
    title:'Alder Reach', hint:'The town is taking shape. Post a letter or go south to the caves.',
    north:9, rows:[
      [],[],[],[],[],[],[],[],[],[10,14],[5,6,8,16,18,18],[4,18],[3,21],[3,21],[3,22],
      [3,22],[3,21],[5,20],[3,20],[3,20],[3,19],[3,18],[6,18],[6,18],[11,13],
    ],
    moss:[], special:[15,12,'postbox'],
  },
};
const services = {
  bell:['Echo bell','Sound the bell'],
  cache:['Survey chest','Search chest'],
  postbox:['Alder Reach postbox','Check postbox'],
  gate:['Alder Reach · Town gate','Read notice'],
};
function buildRoom(id, number) {
  const plan = rooms[id];
  const tiles = plan.rows.map(spans => {
    const row = Array(25).fill('W');
    for(let n=0;n<spans.length;n+=2) row.fill('.',spans[n],spans[n+1]+1);
    return row;
  });
  for(const [x,y,w,h] of plan.moss) {
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(tiles[j][i]==='.') tiles[j][i]=',';
  }
  const furnishings=[];
  function fixture(x,y,kind,label,verb,width=1,extra={}) {
    tiles[y].fill('W',x,x+width);
    furnishings.push({x,y,width,height:1,code:'W',drawnSeparately:true,name:kind,
      interaction:{label,verb,kind,...extra}});
  }
  function service(x,y,key,width) { fixture(x,y,key,...services[key],width); }
  if (plan.stone) fixture(...plan.stone,'stone',stoneNames[id],'Take rubbing');
  if (plan.special) service(...plan.special);
  if (plan.creature) {
    const [x,y,key] = plan.creature;
    fixture(x,y,'wild',getCreature(key).name,'Meet '+getCreature(key).name,1,{key});
  }
  const south={x:12,y:24}, north={x:12,y:plan.north};
  const before = sequence[number-1], after = sequence[number+1];
  const from = before ? rooms[before].title : 'South Tunnel';
  const to = after ? rooms[after].title : 'Alder Reach gate';
  function portal(y,label,dir) {
    tiles[y].fill('X',11,14);
    furnishings.push({x:11,y,width:3,height:1,code:'X',name:'arch',drawnSeparately:true,
      interaction:{kind:'exit',label,verb:(dir==='up'?'Enter ':'Back to ')+label,dir}});
  }
  if (after) portal(north.y,to,'up');
  else service(10,north.y,'gate',5);
  portal(24,from,'down');
  return {
    id:'caverns', visualId:id, title:plan.title, number, before, after,
    cols:25, rows:25, grid:tiles.map(r=>r.join('')), furnishings, interactions:{},
    north,south,spawn:{x:12,y:22,facing:'up'},fromNorth:{x:12,y:north.y+2,facing:'down'},
    hint:plan.hint,tone:plan.tone,pool:plan.pool,
    stations:[{heading:plan.title,stations:[
      {label:to,at:north,approach:{x:12,y:north.y+1}},
      {label:from,at:south,approach:{x:12,y:23}},
    ]}],
  };
}
export const CAVERNS = Object.fromEntries(sequence.map((id,i)=>[id,buildRoom(id,i)]));
export const arrival = (room, goingNorth) => ({
  area:room.visualId, ...(goingNorth ? room.spawn : room.fromNorth), quiet:4, rustle:0,
});

// Crossings are free. Only successful steps in luminous moss count towards
// a surprise meeting. Plain paths and bridges stay safe in both directions.
export function mossStep(spot, tile, sheltered, random=Math.random) {
  const quiet = Math.max(0,(spot.quiet || 0)-1);
  if (sheltered || tile!==',' || spot.quiet>0) return {quiet,rustle:sheltered?0:spot.rustle||0};
  const rustle=(spot.rustle||0)+1;
  if (rustle>=5 || (rustle>=2 && random()<0.32)) return {quiet:8,rustle:0,encounter:true};
  return {quiet,rustle};
}
export function caveBattle(room, key) {
  const id = key || room.pool[Math.floor(Math.random()*room.pool.length)];
  const creature = getCreature(id);
  return { ...WILD_COMPANIONS[id], creatureId:id, isCompanion:!!creature.catchable,
    catchRate:creature.catchRate, stageTone:room.tone, from:'caverns' };
}
