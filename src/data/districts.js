import { whereabouts, onJourney } from './travel';
import { caveBattle } from './glimmerdeep';

const services={
  alder:[
    ['gym','Harbor Gym',7,10,'Captain Lio','Cardio circuits and endurance training'],
    ['inn','Bluebell Inn',18,10,'Bea','Rest your team and mark this stop'],
    ['research','Tide Observatory',29,10,'Dr. Ines','Identify rare companions and check sightings'],
    ['market','Quayside Market',6,19,'Orla','Trade sea glass for supplies'],
    ['taxi','Lane Taxi',17,19,null,'Visited towns only'],
    ['beacon','Lighthouse',29,20,'Sol','Restore the signal and call a rare visitor'],
    ['pier','Fishing Pier',7,33,null,'Cast a line and wait for a bite'],
  ],
  pinecross:[
    ['lodge','Pine Ranger Lodge',6,10,'Ranger Jules','Training and forest tracking'],
    ['inn','Fircone Inn',17,10,'Fern','Rest your team and mark this stop'],
    ['mill','Watermill',28,10,'Ida','Restore the signal gear'],
    ['market','Forager’s Market',7,20,'Remy','Trade pinecones for supplies'],
    ['taxi','Lane Taxi',16,20,null,'Visited towns only'],
    ['signal','Signal Cabin',26,20,'Eli','Send a whistle across the valley'],
    ['timber','Timber yard',12,25,null,'Collect wood for the watermill'],
  ],
};
function district(id) {
  // 35 cells match the painted street widths. Keep roof hit areas
  // separate from the door tile so tapping a roof still walks to its sill.
  const port=id==='alder', tiles=Array.from({length:35},()=>Array(35).fill('W'));
  const open=(x,y,w,h)=>{for(let j=y;j<y+h;j++)tiles[j].fill('.',x,x+w);};
  open(1,11,port?33:31,2);
  open(port?22:20,12,port?1:2,10);
  open(1,21,port?33:28,1);
  open(15,22,5,1);
  open(port?17:16,22,2,13);
  if(port){open(6,22,3,12);open(9,24,2,1);open(4,24,2,1);open(5,20,3,1);open(15,20,5,1);}
  else{open(12,23,5,3);open(13,26,3,2);}
  const servicesHere=services[id],fixtures=[],stations=[],actors=[],roofs=[];
  const add=(kind,label,x,y,name,detail,order)=>{
    tiles[y][x]='W';
    const south=kind==='pier'||kind==='exit';
    const approach=kind==='timber'?{x:x+1,y}:{x,y:y+(south?-1:1)};
    const interaction={kind,label,verb:name?'Talk to '+name:kind==='exit'?'Leave town':kind==='taxi'?'Call a taxi':'Visit '+label,detail,name};
    fixtures.push({name:kind,x,y,width:1,height:1,drawnSeparately:true,code:'W',interaction});
    stations.push({label,detail,at:{x,y},approach});
    if(name)actors.push({id:kind,name,x,y,kind:'resident',kit:['hero_woman','hero_man','hero_nonbinary'][order%3],facing:'down',pose:order===0?'exercise':'talk'});
    if(order<6)roofs.push({x0:Math.floor(order%3*35/3),x1:Math.floor((order%3+1)*35/3),y0:order<3?1:13,y1:y,door:{x,y}});
  };
  servicesHere.forEach((s,i)=>add(...s,i));
  add('exit',port?'Glimmerdeep meadow':'Pinecross road',17,34,null,'Leave by the south road',7);
  tiles[34][port?18:16]='W';
  return {id:'district',visualId:id,cols:35,rows:35,grid:tiles.map(r=>r.join('')),interactions:{},roofs,
    actors,furnishings:fixtures,spawn:{x:17,y:32,facing:'up'},stations:[{heading:port?'Alder Reach':'Pinecross',stations}]};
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
