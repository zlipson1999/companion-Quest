import { whereabouts, onJourney } from './travel';
import { caveBattle } from './glimmerdeep';
import { districtEdges,trailhead } from './westernTownBounds';

// The fourth and fifth stops in each panorama are open stalls and a bench.
// Only solid façades with a threshold can lead indoors. Coordinates for the
// clickable silhouettes are measured on the 1254 × 1254 source paintings.
const streets={
  alder:[
    ['gym','Harbor Gym',7,10,'Captain Lio','Cardio circuits and endurance training',[25,147,165,142,260,28,366,142,439,145,438,342,41,342]],
    // The live mailbox overlaps the inn's painted edge, so its foreground
    // silhouette must own the tap before the larger building outline.
    ['postbox','Alder Reach postbox',13,10,null,'Deliver Finch’s letter between Harbor Gym and Bluebell Inn',[463,339,504,339,504,396,463,396]],
    ['inn','Bluebell Inn',18,10,'Bea','Rest your team and mark this stop',[492,150,540,98,760,92,822,158,821,364,492,364]],
    ['research','Tide Observatory',29,10,'Dr. Ines','Identify rare companions and check sightings',[914,194,955,180,971,97,1052,37,1147,97,1160,184,1216,214,1212,333,915,333]],
    ['market','Quayside Market',6,19,'Orla','Trade sea glass at the fruit stall',[46,559,107,521,343,521,409,608,390,708,73,708]],
    ['bench','Harbor bench',17,19,null,'Sit in the shade facing the fishing pier',[577,639,681,639,681,705,577,705]],
    ['beacon','Lighthouse',29,20,'Sol','Restore the signal and call a rare visitor',[994,510,1114,510,1111,562,1218,579,1218,672,1091,698,1055,741,1001,725,991,577]],
    ['pier','Fishing Pier',7,33,null,'Cast a line and wait for a bite'],
  ],
  pinecross:[
    ['lodge','Pine Ranger Lodge',6,10,'Ranger Jules','Training and forest tracking',[57,244,102,135,233,55,354,116,411,260,359,315,273,349,229,374,194,344,57,322]],
    ['inn','Fircone Inn',17,10,'Fern','Rest your team and mark this stop',[444,205,499,75,708,68,777,233,769,351,621,373,466,336]],
    ['mill','Watermill',28,10,'Ida','Restore the signal gear',[820,238,993,62,1106,187,1092,349,1030,373,981,349,975,300,828,300]],
    ['market','Forager’s Market',7,20,'Remy','Buy supplies under the mushroom awning',[82,576,194,482,349,551,379,676,356,727,98,729]],
    ['bench','Pine bench',16,20,null,'Sit beside the mountain stream',[548,665,625,665,625,724,548,724]],
    ['signal','Signal Cabin',26,20,'Eli','Send a whistle across the valley',[804,626,899,542,991,463,1103,595,1084,710,949,737,820,698]],
    ['timber','Timber yard',10,26,null,'Collect wood for the watermill',[108,875,258,879,404,946,407,1002,176,1059,68,979]],
    ['lumber','Mill lumber',25,10,null,'Check the curing boards',[844,318,954,318,954,376,844,376]],
  ],
};
const benches={
  alder:{center:17.58,foot:19.38,buddy:{x:18,y:20,facing:'left'},message:'You hear the ropes tap the masts below the quay.'},
  pinecross:{center:16.34,foot:19.86,buddy:{x:17,y:20,facing:'left'},message:'The wheel turns slowly. The waterfall fills the pauses.'},
};
function district(id) {
  const port=id==='alder',edge=districtEdges[id],tiles=Array.from({length:edge.rows},()=>Array(edge.cols).fill('W'));
  const open=(x,y,w,h)=>{for(let j=y;j<y+h;j++)tiles[j].fill('.',x,x+w);};
  // Keep feet on the cobbles. The front of the lower block obscures the
  // far pavement, and neither flower beds nor tree tops are walkable.
  open(1,11,port?33:31,1);
  open(1,21,port?33:28,1);
  if(port){
    open(21,12,2,4);open(22,16,1,5);open(21,20,1,1);
    open(2,20,9,1);open(16,20,3,1);open(23,20,2,1);
    open(16,22,3,12);
    open(6,22,3,12);open(9,24,2,1);open(4,24,2,1);
  }else{
    open(20,12,1,9);open(17,20,3,1);
    open(15,22,4,1);open(16,23,2,11);
    open(11,23,5,3);open(11,26,4,1);
  }
  const furnishings=[],stations=[],targets=[];
  function add(kind,label,x,y,name,detail,shape){
    const approach=kind==='timber'?{x:x+1,y}:{x,y:y+(['pier','exit'].includes(kind)?-1:1)};
    const inside=['gym','inn','research','beacon','lodge','mill','signal'].includes(kind);
    const verb=inside?'Enter '+label:kind==='bench'?'Sit on the bench':kind==='market'?'Shop with '+name:
      kind==='exit'?(port?'Enter Glimmerdeep':'Leave town'):kind==='postbox'?'Check postbox':kind==='pier'?'Fish from the pier':kind==='timber'?'Gather cedar':'Inspect lumber';
    const interaction={kind,label,verb,detail,name,inside};
    if(kind==='bench')interaction.seat=benches[id];
    if(kind==='lumber')interaction.words='The boards are still drying. Ida keeps the spare cedar by the chopping block, south of the market.';
    if(kind==='exit'||kind==='pier')tiles[y][x]='W';
    if(tiles[y][x]!== 'W'||tiles[approach.y][approach.x]!=='.')throw Error('Check approach to '+label);
    furnishings.push({name:kind,x,y,width:1,height:1,drawnSeparately:true,code:'W',approach,interaction});
    stations.push({label,detail,at:{x,y},approach});
    if(shape)targets.push({shape,at:{x,y}});
  }
  streets[id].forEach(s=>add(...s));
  // Streets continue through the actual working edge of town. The former
  // selection map is gone; each open gate starts its own trail immediately.
  edge.paving.forEach(r=>open(...r));
  const gates=[];
  for(const spec of edge.trails){
    const t=trailhead(spec);
    tiles[spec.y].fill('i',spec.x-1,spec.x+2);
    gates.push(t.gate);furnishings.push(t.furnishing);stations.push(t.station);
  }
  for(const f of edge.fixtures){
    tiles[f.y][f.x]='W';
    const interaction={kind:'memo',label:f.label,verb:'Inspect '+f.label,words:f.words};
    furnishings.push({...f,code:'W',width:1,height:1,drawnSeparately:true,interaction});
    stations.push({label:f.label,detail:f.words,at:{x:f.x,y:f.y},approach:f.approach});
  }
  add('exit',port?'Glimmerdeep Caves':'Pinecross road',17,34,null,port?'Return along the stone causeway to Windrise Steps':'Leave by the south road');
  return {id:'district',visualId:id,cols:edge.cols,rows:edge.rows,grid:tiles.map(r=>r.join('')),interactions:{},targets,
    panorama:{cols:35,rows:35},extensionArt:id,gates,trailWalks:edge.trailWalks,
    furnishings,spawn:{x:17,y:32,facing:'up'},
    anchors:port?{caveEntrance:{x:17,y:33,facing:'down'}}:{},
    stations:[{heading:port?'Alder Reach':'Pinecross',stations}]};
}
export const DISTRICTS={alder:district('alder'),pinecross:district('pinecross')};
export const wares={alder:[['water','Spring Water',2],['knot','Kinship Knot',5]],pinecross:[['apple','Crisp Apple',2],['knot','Kinship Knot',5]]};
export const localToken=id=>id==='alder'?'sea glass':'pinecones';
export const signalKeys={alder:'light',pinecross:'whistle'};
export function districtAction(state,{type,payload={}}){
  const {town,chamber}=whereabouts(state), id=town.id;
  if(!onJourney(state)||chamber||!Object.hasOwn(DISTRICTS,id))return state;
  const local=state.meta.districts||{}, book=local[id]||{};
  const write=(patch,changes={})=>({...state,...changes,meta:{...state.meta,districts:{...local,[id]:{...book,...patch}}}});
  const shells=book.tokens||0;
  if(type==='TOWN_TRADE'){
    const item=wares[id].find(([key])=>key===payload.item);
    if(!item||(!payload.cash && shells<1)||(payload.cash && !(state.credits>=item[2])))return state;
    return write({tokens:shells-(payload.cash?0:1)},{credits:state.credits-(payload.cash?item[2]:0),
      bag:{...state.bag,[item[0]]:(state.bag[item[0]]||0)+1}});
  }
  if(type==='TOWN_CATCH'&&id==='alder')return write({landings:(book.landings||0)+1,tokens:shells+1});
  if(type==='TOWN_TIMBER'&&id==='pinecross'&&!book.wood)return write({wood:true,tokens:shells+1});
  if(type==='TOWN_REPAIR'&&id==='pinecross'&&book.wood&&!book.gear)return write({gear:true,tokens:shells+1});
  if(type==='TOWN_TRACK'&&id==='pinecross'&&book.tracked!==payload.day&&payload.day)return write({tracked:payload.day,tokens:shells+1});
  if(type==='TOWN_RESEARCH'&&id==='alder'&&!book.lens&&(book.landings||state.meta.lane?.passage?.stones?.mirror))return write({lens:true,tokens:shells+1});
  if(type==='TOWN_SIGNAL' && !book[signalKeys[id]] && (id==='alder'?book.lens:book.gear))
    return write({[signalKeys[id]]:true,tokens:shells+2});
  return state;
}
export function waterfrontBattle(id,rare=false){
  const port=id==='alder';
  const b=caveBattle({tone:port?'coast':'forest',pool:port?['kitefin','stillcup','dewbble']:['fernap','bramblet']},
    rare?(port?'brineling':'loftburr'):null);
  const strain=port?'Beacon':'Pinecrest';
  return {...b,from:'district',...(rare?{strain,alias:strain+' '+(port?'Nori':'Pom'),gem:port?'#63e9f9':'#abdb70',homeChamber:id}:{})};
}
