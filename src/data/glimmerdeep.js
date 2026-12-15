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
    stone:[20,6], special:[4,17,'cache'],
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
    stone:[3,15],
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
    stone:[4,19], special:[18,15,'bell'],
  },
  alder:{
    title:'Alder Reach', hint:'Walk north into Alder Reach, post a letter or head south to the caves.',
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
  gate:['Alder Reach · Town gate','Enter town'],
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
  area:room.visualId, ...(goingNorth ? room.spawn : room.fromNorth), quiet:6, rustle:0, footsteps:0,
});

// Encounters exist only as completed walking steps. No hidden actor can
// block a path or be accidentally selected before the encounter reveal.
export function mossStep(spot, tile, sheltered, random=Math.random) {
  const quiet = Math.max(0,(spot.quiet || 0)-1);
  if (sheltered || spot.quiet>0) return {quiet,rustle:0,footsteps:0};
  const footsteps=(spot.footsteps||0)+1;
  const rustle=tile===',' ? (spot.rustle||0)+1 : 0;
  const chance=rustle>=2 ? 0.32 : footsteps>=9 ? 0.047 : 0;
  if (rustle>=5 || footsteps>=38 || (chance && random()<chance))
    return {quiet:10,rustle:0,footsteps:0,encounter:true};
  return {quiet,rustle,footsteps};
}
export function caveBattle(room, key) {
  const id = key || room.pool[Math.floor(Math.random()*room.pool.length)];
  const creature = getCreature(id);
  return { ...WILD_COMPANIONS[id], creatureId:id, isCompanion:!!creature.catchable,
    catchRate:creature.catchRate, stageTone:room.tone, from:'caverns' };
}

// Old miners used the plates as a counterweight. Both weights must sit
// on their seats together. The crank always restores a solvable layout.
export const plates=[[8,10],[16,10]];
const original=[[8,14],[16,14]];
export const seated=([x,y])=>plates.some(([a,b])=>a===x&&b===y);
export const weights=book=>book.weights || original;
export const balanced=book=>weights(book).every(seated);
export const minePass=book=>!!(book.guardian && book.crossed);
export function shove(book,{x,y,dx,dy}) {
  const list=weights(book);
  const i=list.findIndex(([a,b])=>a===x&&y===b);
  if(i<0 || balanced(book) || Math.abs(dx)+Math.abs(dy)!==1 || !Number.isInteger(dx)) return null;
  const a=x+dx,b=y+dy;
  if(a<6 || a>18 || b<9 || b>17 || list.some(([col,row])=>a===col&&b===row))return null;
  return list.map((p,j)=>j===i?[a,b]:p);
}
export function mineAction(state,{type,payload={}}) {
  const {lane={},travel={}}=state.meta, book=lane.passage || {};
  const patch=changes=>({...state,meta:{...state.meta,lane:{...lane,passage:{...book,...changes}}}});
  if(type==='MINE_LIFT'){
    if(!minePass(book) || !['lantern','windrise'].includes(travel.chamber))return state;
    return {...state,meta:{...state.meta,travel:{...travel,chamber:travel.chamber==='lantern'?'windrise':'lantern'}}};
  }
  if(type==='MINE_DOOR'){
    const inVault=travel.chamber==='vault';
    if(!inVault && travel.chamber!=='lantern')return state;
    return {...state,meta:{...state.meta,travel:{...travel,chamber:inVault?'lantern':'vault',north:true}}};
  }
  if(travel.chamber!=='vault')return state;
  if(type==='MINE_PUSH'){
    const next=shove(book,payload);
    return next ? patch({weights:next}) : state;
  }
  if(type==='MINE_RESET' && !balanced(book))return patch({weights:original});
  if(type==='MINE_CLEAR' && !book.guardian && balanced(book) && payload.id==='dolmenhold')return patch({guardian:true});
  return state;
}
function attach(map,x,y,kind,label,verb,art,extra={}) {
  const row=map.grid[y];
  map.grid[y]=row.slice(0,x)+'W'+row.slice(x+1);
  map.furnishings.push({x,y,name:kind,art,width:1,height:1,drawnSeparately:true,code:'W',interaction:{kind,label,verb,...extra}});
}
function guide(map,label,x,y,dir=1) {
  map.stations[0].stations.push({label,at:{x,y},approach:{x,y:y+dir}});
}
attach(CAVERNS.lantern,12,15,'seam','Hollow seam','Listen to rock','geode');
attach(CAVERNS.lantern,8,15,'log','Shift ledger','Read ledger','ledger');
attach(CAVERNS.lantern,15,20,'lift','West ore car','Ride the rails','car');
attach(CAVERNS.windrise,14,18,'lift','East ore car','Ride the rails','car');
guide(CAVERNS.lantern,'Shift ledger',8,15);
guide(CAVERNS.lantern,'West ore car',15,20);
guide(CAVERNS.windrise,'East ore car',14,18);
const vaultRows=[[],[],[],[],[],[9,15],[7,18],[5,20],[4,20],...[...Array(10)].map(()=>[3,21]),[4,20],[6,18],[9,15],[10,14],[10,14],[11,13]];
export function vaultMap(book) {
  const room={id:'caverns',visualId:'vault',title:'Amber Vault',cols:25,rows:25,
    grid:vaultRows.map(([a,b])=>Array.from({length:25},(_,x)=>x>=a&&x<=b?'.':'W').join('')),
    furnishings:[],interactions:{},stations:[{heading:'Old pump house',stations:[]}],
    north:{x:12,y:5},south:{x:12,y:24},spawn:{x:12,y:22,facing:'up'},fromNorth:{x:12,y:7,facing:'down'}};
  room.grid[24]='W'.repeat(11)+'XXX'+'W'.repeat(11);
  room.furnishings.push({x:11,y:24,width:3,height:1,code:'X',name:'arch',interaction:{label:'Lantern Hollow',verb:'Leave vault',dir:'down',kind:'exit'}});
  attach(room,12,5,'altar','Amber heart','Touch crystal',null);
  attach(room,4,9,'crank','Counterweight winch','Reset boulders','winch');
  attach(room,20,9,'history','Last shift','Read the last page','ledger');
  for(const [x,y] of weights(book))attach(room,x,y,'weight','Ore boulder','Push boulder',seated([x,y])?'lit':'rock',{x,y});
  guide(room,'Amber heart',12,5);guide(room,'Reset winch',4,9);guide(room,'Last shift',20,9);guide(room,'Lantern Hollow',12,24,-1);
  room.hint=book.guardian?'The guardian sleeps. The ore cars run once you’ve reached Alder Reach.'
    :balanced(book)?'Both plates are lit. Touch the amber heart between the falls.'
    :'Stand below each boulder and push it north onto a brass plate. The west winch resets both.';
  return room;
}
export const vaultGuardian={creatureId:'dolmenhold',from:'caverns',guardian:true,level:16,alias:'The Amber Keeper',
  stageTone:'rocky',hp:178,xp:125,bond:18,catchRate:0,isCompanion:false,
  opening:'The falls fall silent. A great shape unfolds from the rock and takes its place between you and the amber heart.',
  after:'The Keeper rests its chin on your hand. The ore cars stir. Once you’ve reached Alder Reach, use either car to skip Mirror Lake.'};
export const formations={
  lantern:['rubblet','Cindervein','#ffb86c'], mirror:['facetel','Moonpearl','#8ceaf2'], windrise:['wispurr','Violetwind','#dcabff'],
};
export function cavernEncounter(room,key,random=Math.random){
  if(!key && formations[room.visualId] && random()<.09){
    const [id,strain,gem]=formations[room.visualId];
    return {...caveBattle(room,id),strain,gem,alias:strain+' '+getCreature(id).name,homeChamber:room.visualId};
  }
  return caveBattle(room,key);
}
