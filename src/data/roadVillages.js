import {townById,whereabouts,onJourney} from './travel';
import {worldClock} from '../state/livingClock';

// Reuse the lane's measured doorways and route materials. The south road
// stays clear, with two green spaces and four businesses at each crossing.
export const villageLife={
  fenlight:{
    host:'Ivo',inn:'Reed Nest',hall:'Marsh Hide',craft:'Bird Sanctuary',keeper:'Pip',feature:'herbPots',
    field:'Reeds and sleeping nests',objective:'Visit Ivo at the hide. Help Pip settle the nesting birds.',
    task:'The parent circles twice before landing. Still the bell first and feed the chicks last.',
    choices:['Scatter seed','Muffle the bell','Wait for landing'],answer:[1,2,0],
    done:'The chicks tuck their heads under one wing. Pip leaves spring water for your next walk.',
    log:'The old brass bell is wrapped in moss. Two tiny footprints cross its rim.'},
  coppervale:{
    host:'Nessa',inn:'Switchback Inn',hall:'Signal Archive',craft:'Clock Works',keeper:'Bram',feature:'storageChest',
    field:'A watch with a cracked face',objective:'Read Nessa’s log and get the clock running before the train leaves.',
    task:'The brass weight hangs from the chain. The train whistle must sound after the clock starts ticking.',
    choices:['Hang the weight','Signal the train','Wind the clock'],answer:[0,2,1],
    done:'The minute hand moves. A porter drops off fresh water as the last carriage pulls away.',
    log:'A note inside the cover says that Nessa’s father set this clock on her first day of school.'},
  amberwick:{
    host:'Vale',inn:'Honeycomb House',hall:'Finish Line Studio',craft:'Cider Press',keeper:'Alba',feature:'diningTable',
    field:'A basket of windfalls',objective:'Meet Vale at the studio. Help Alba put the orchard harvest away.',
    task:'Wash off the dust before the fruit goes in the press. The juice goes straight into clean bottles.',
    choices:['Bottle the juice','Press the apples','Wash the fruit'],answer:[2,1,0],
    done:'Vale brings out glasses for the entire crew. Alba packs a crisp apple for the road.',
    log:'Every September, the last basket of the day goes to the slowest picker to take home.'},
  ringhaven:{
    host:'Sela',inn:'Tidepool House',hall:'Signal Library',craft:'Chart Room',keeper:'Ori',feature:'bookshelf',
    field:'A watermarked map',objective:'Find Sela’s signal book and help Ori plot a safe way through the roots.',
    task:'Start offshore at the buoy. The boat must pass between the mangroves before reaching the dock.',
    choices:['Mangrove channel','Red buoy','Sheltered dock'],answer:[1,0,2],
    done:'The skiff slips into the dock. Ori saves a piece of fruit for your companion.',
    log:'A water stain marks the highest tide. The boardwalk sits one hand above it.'},
};
const art={cottage:[1085,1122,418],pottingShed:[587,537,295],leagueHall:[601,579,300],
  workshop:[595,535,300],caravan:[557,523,278],gardenCottage:[1232,879,485]};
function village(id,i){
  const info=villageLife[id],name=townById(id).name;
  const grid=Array.from({length:25},(_,y)=>Array.from({length:25},(_,x)=>
    x===0||x===24||y===0||y===24?'T':'.'));
  const buildings=[],furnishings=[],stations=[];
  const sites=[
    ['hall',info.hall,info.host,'Hear the local story','leagueHall'],
    ['craft',info.craft,info.keeper,'Help out today',['pottingShed','workshop','gardenCottage','workshop'][i]],
    ['inn',info.inn,['Lark','Bo','Cora','Ren'][i],'Rest and mark a return point','cottage'],
    ['taxi','Lane Taxi','Dispatcher','Travel to a visited stop','caravan'],
  ];
  // The markets grew along the water in Fenlight, a square in Coppervale,
  // staggered orchard plots in Amberwick and a tidal inlet at Ringhaven.
  const lots=[
    [[5,7],[18,8],[5,16],[18,17]], [[5,7],[18,7],[5,17],[18,17]],
    [[5,8],[18,6],[5,17],[18,16]], [[5,6],[18,8],[5,15],[18,17]],
  ][i];
  const plantings=[];
  const verge=['laneCattails','laneGroundcover','laneMarigolds','laneFernClump'][i];
  for(let y=1;y<24;y++){
    const half=i===1&&y>=9&&y<=18?2:1;
    for(let x=12-half;x<=12+half;x++)grid[y][x]='#';
  }
  for(const [x,y] of lots){
    for(let j=y+1;j<=y+2;j++) grid[j].fill('#',Math.min(x-1,12),Math.max(13,x+2));
    // Local flowers frame the steps. Never plant across the landing.
    plantings.push([verge,x-2.3,y+1.34,1.35],['laneBlossoms',x+2.8,y+1.27,1.1]);
  }
  sites.forEach(([kind,label,person,detail,sprite],n)=>{
    const [x,y]=lots[(n+i)%4],door={x,y},approach={x,y:y+1},[width,height,footX]=art[sprite];
    const footprint={x:x-3,y:y-3,width:7,height:4};
    for(let j=y-3;j<=y;j++)grid[j].fill('h',x-3,x+4);
    grid[y][x]='H';
    grid[y][x+4]='!';
    buildings.push({name:sprite,label,door,x:x-3,y:y-5,width:7.6,height:6,entryArt:{width,height,footX},footprint});
    furnishings.push({name:'doorway',...door,code:'H',width:1,height:1,drawnSeparately:true,approach,
      interaction:{kind,inside:true,label,name:person,detail,verb:'Enter '+label}});
    stations.push({label,detail,at:door,approach});
  });
  for(let y=20;y<24;y++)for(let x=1;x<=23;x++){
    const bank=Math.min(x,24-x);
    if(bank>=10)continue;
    const edge=([3,5,6,8][y-20]+(x>12?0:1));
    if(i===0)grid[y][x]=bank<edge?'~':bank===edge?'^':'.';
    if(i===1)grid[y][x]=y===22?'~':y===21&&bank<=7?'-':bank%3===0?'*':'.';
    if(i===2)grid[y][x]=y%2===1 && bank%3===2?'T':bank%3===0?',':'.';
    if(i===3)grid[y][x]=bank<edge+2?'~':bank===edge+2?'T':'.';
  }
  for(let y=2;y<=17;y+=2)for(const x of [1,10,14,23]){
    if(grid[y][x]==='.' && !(y===10&&x===10)) grid[y][x]=i===1&&x%2?'*':'T';
  }
  if(i===0||i===3) for(const x of [2,21,4,19]){
    plantings.push(['laneLilies',x+.4,22.75,1.05],['laneCattails',x+.4,20.95,1.13]);
  }
  if(i===2)for(const x of [2,5,8,16,19,22])plantings.push(['laneMarigolds',x+.35,21.1,1.12]);
  // A pull-off beside the south road, facing the view. The neighboring
  // companion and approach have their own clear cells on the path.
  const bx=8, by=20, approach={x:9,y:21};
  grid[by][bx]=grid[by][bx+1]='+';
  grid[21].fill('#',8,12);grid[20][10]='!';
  const label=['Birdwatch bench','Canal bench','Orchard bench','Inlet bench'][i];
  const message=['A heron steps into its reflection.','A bell carries across the canal.',
    'One apple drops into the grass.','The tide lifts a trail of leaves.'][i];
  furnishings.push({name:'parkBench',code:'+',x:bx,y:by,width:2,height:1,visualHeight:1.12,approach,
    interaction:{kind:'bench',label,verb:'Sit on the bench',seat:{center:9,foot:20.93,buddy:{x:8,y:21,facing:'right'},message}}});
  stations.push({label,detail:message,at:{x:bx+1,y:by},approach});
  const arch={x:12,y:3};
  grid[2].fill('i',11,14);
  furnishings.push({name:'trailGate',code:'i',x:11,y:2,width:3,height:1,visualHeight:2.4,approach:arch,
    interaction:{kind:'junction',label:'Trail junction',verb:'Enter trail junction'}});
  stations.push({label:'Trail junction',detail:'North end of the main street',at:{x:12,y:2},approach:arch});
  grid[24][12]='i';
  furnishings.push({name:'signpost',x:12,y:24,width:1,height:1,code:'i',approach:{x:12,y:23},interaction:{kind:'exit',label:'Town stops',verb:'Take the road'}});
  stations.push({label:'Town stops',detail:'Roads and trails',at:{x:12,y:24},approach:{x:12,y:23}});
  return {id:'hub',regional:true,visualId:id,cols:25,rows:25,anchors:{},grid:grid.map(row=>row.join('')),
    buildings,plantings,furnishings,stations:[{heading:name,stations}],interactions:{},spawn:{x:12,y:22,facing:'up'},objective:info.objective};
}
export const villages=Object.fromEntries(Object.keys(villageLife).map((id,i)=>[id,village(id,i)]));
export function localShift(state,{payload}){
  const {town,chamber}=whereabouts(state),id=town.id,info=villageLife[id];
  if(!onJourney(state)||!info||chamber||payload?.id!==id||!Array.isArray(payload.input)||
    payload.input.length!==3||!info.answer.every((a,i)=>a===payload.input[i]))return state;
  const day=worldClock(state).dayKey;
  if(state.meta.shifts?.[id]===day)return state;
  const item=town.tier<5?'water':'apple';
  return {...state,bag:{...state.bag,[item]:(state.bag[item]||0)+1},
    meta:{...state.meta,shifts:{...state.meta.shifts,[id]:day}}};
}
