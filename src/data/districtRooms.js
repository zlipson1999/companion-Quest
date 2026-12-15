import {villageLife,villages} from './roadVillages';
import {GARDEN_COTTAGE} from './maps';
import {DISTRICTS} from './districts';

// Coordinates are measured in the same cells as the cottage. The sill and
// staff have real collision. Every station can be reached from the south door.
const rooms={
  'alder-gym':['Run by the harbor windows or ask Lio about the tide.',
    ['treadmill',1,2,2,2,'Harbor intervals'],['bike',4,3,1,1,'Cycle warm-up'],['rower',6,2,3,1,'Rowing deck'],
    ['reception',6,6,3,1,'Captain Lio'],['lockers',1,7,3,1,'Race results','Lio’s first time is pencilled under the new record. Both are marked with a tiny wave.']],
  'pinecross-lodge':['Find Jules by the rack. Follow the prints in the ranger log.',
    ['powerRack',1,2,2,2,'Ranger circuit'],['dumbbellRack',6,2,3,1,'Strength bench'],
    ['desk',1,6,3,1,'Ranger Jules'],['bookshelf',8,5,2,1,'Tracking log'],['readingBench',7,8,2,1,'Whistle marks','Jules cut three grooves. A long whistle and two short ones mean the river is safe.']],
  'alder-inn':['Check in with Bea or rest by the west window.',
    ['bed',1,1,2,3,'Sea room'],['nightstand',3,1,1,1,'Guestbook','A drawing shows Vale looking rather green on a little blue boat.'],
    ['wardrobe',8,1,2,2,'Linen press','Driftwood soap and fresh towels.'],['desk',6,5,3,1,'Bea’s register'],
    ['armchair',1,7,2,2,'Window seat','You hear the fishing boats returning.']],
  'pinecross-inn':['Check in with Fern. Pick either bunk to rest and save.',
    ['bed',1,1,2,3,'Pine bunk'],['bed',7,1,2,3,'River bunk'],['desk',2,6,3,1,'Fern’s register'],
    ['bookshelf',8,5,2,1,'Guestbook','A ranger paid for the next traveller’s stay with a bag of pinecones.'],
    ['floorLamp',9,8,1,1,'Storm lamp','A brass hurricane lamp glows through green glass.']],
  'alder-research':['Check your sightings at the desk and inspect the lens table.',
    ['bookshelf',1,1,2,1,'Field guide'],['desk',4,2,3,1,'Dr. Ines'],['bookshelf',8,1,2,1,'Survey archive','Moonpearl facets cast a double reflection at Mirror Lake.'],
    ['diningTable',2,5,2,2,'Lens table'],['pottedFern',9,8,1,1,'Salt fern','A leaf unfurls as a drop of seawater hits it.'],['storageChest',7,6,2,1,'Sample case']],
  'alder-market':['Trade sea glass at the counter or browse supplies.',
    ['storageChest',1,2,2,1,'Knot basket'],['herbPots',4,1,2,1,'Sea mint','This mint thrives in cracks between the quay stones.'],
    ['diningTable',7,3,2,2,'Quayside goods'],['reception',1,6,3,1,'Orla’s counter'],['storageChest',8,8,2,1,'Water crates']],
  'pinecross-market':['Bring pinecones to Remy for fruit and travelling supplies.',
    ['herbPots',2,2,2,1,'Pine shoots','These seedlings came from the first grove replanted after the flood.'],
    ['reception',6,3,3,1,'Remy’s counter'],['coffeeTable',1,5,2,1,'Knot bundles'],['storageChest',6,7,2,1,'Apple crates'],['pottedFern',1,8,1,1,'Forest fern','Three sets of prints lead back towards the lodge.']],
  'alder-beacon':['Fit the polished glass at the lamp. Use the log for a clue.',
    ['floorLamp',5,2,1,1,'Beacon lens'],['bookshelf',1,2,2,1,'Lightkeeper log','Short, short, long. A small shape rises in the foam every time the beacon shines.'],
    ['desk',7,5,3,1,'Sol’s controls'],['storageChest',1,7,2,1,'Spare wicks','Each wick is braided from three strands.'],['floorLamp',8,8,1,1,'Signal lamp']],
  'pinecross-signal':['Play the old mountain call on Eli’s console.',
    ['desk',2,2,3,1,'Eli’s console'],['television',7,2,2,1,'Signal receiver'],['storageChest',1,6,2,1,'Replacement cogs','A fresh cog still smells of cedar.'],
    ['bookshelf',7,6,2,1,'Field manual','One long whistle. Two short whistles. Listen for an answer across the valley.'],['floorLamp',9,8,1,1,'Signal lamp']],
  'pinecross-mill':['Bring cedar to Ida at the workbench.',
    ['storageChest',1,1,2,1,'Timber bin'],['diningTable',6,3,3,2,'Ida’s workbench'],
    ['desk',1,6,3,1,'Cutting plans'],['bookshelf',8,7,2,1,'Mill ledger','There is a drawing of a gear exactly the size of your palm.'],['floorLamp',1,8,1,1,'Work light','The shadows sweep in circles with each turn of the mill wheel.']],
};
function taxi(port,eastern=port){
  return ['Use the dispatch desk or the phone to call Lane Taxi.',
    ['desk',port?2:6,2,3,1,'Dispatch desk'],['television',port?7:2,2,2,1,'Call Lane Taxi'],
    ['readingBench',1,6,2,1,'Waiting bench','The drivers change shifts at dusk. Your home stop stays on the register.'],
    ['readingBench',7,6,2,1,'Road map',eastern?'East road. The last stop to the west is Alder Reach.':'West road. Drivers turn back at Sunkist Lane.'],
    ['pottedFern',port?9:1,8,1,1,'Lost property','Someone left a hat here. A tiny paw print marks the brim.']];
}
for(const [i,[id,info]] of Object.entries(villageLife).entries()){
  const east=i%2===1,north=i<2;
  rooms[id+'-hall']=['Ask '+info.host+' about the next call or lend a hand.',
    ['desk',east?1:7,3,3,1,info.host+'’s desk'],
    ['bookshelf',east?7:1,1,2,1,'Signal book'],
    ['readingBench',north?6:1,7,2,1,'Visitor log',info.log],
    ['floorLamp',north?9:4,7,1,1,'Signal light','The glass has the same color as the badge on the signal book.']];
  rooms[id+'-craft']=[info.task,
    [info.feature,east?6:1,2,3,info.feature==='diningTable'?2:1,info.field],
    ['desk',east?1:7,6,3,1,info.keeper+'’s workspace'],
    ['pottedFern',east?2:9,1,1,1,'Pinned note',info.log],
    ['storageChest',east?8:1,7,2,1,'Delivery box','The next delivery leaves with the evening coach.']];
  rooms[id+'-inn']=['Take a break at '+info.inn+' and save this stop.',
    ['bed',east?8:1,1,2,3,'Rest by the window'],
    ['nightstand',east?7:3,1,1,1,'Bedside book',info.log],
    ['desk',east?1:7,north?4:6,3,1,'Register'],
    ['armchair',east?7:1,7,2,2,'Window seat','A soft cushion, a woollen rug and the murmur of the street.'],
    ['floorLamp',east?9:3,7,1,1,'Reading light','A local map is pinned to the shade.']];
  rooms[id+'-taxi']=[...taxi(east,true),['windowBox',5,5,1,1,'Driver’s note','The last pickup before Glimmerdeep is at Alder Reach. Keep your walking shoes handy.']];
}
function makeRoom(id,f,order){
  const host=f.interaction,key=id+'-'+host.kind;
  const [objective,...layout]=rooms[key]||taxi(id==='alder');
  const grid=['WWHHWWWHHWW', ...Array(9).fill('W.........W'), 'WWWWWXWWWWW'];
  const furnishings=[],stations=[],actors=[];
  const block=(x,y,w,h)=>{
    for(let j=y;j<y+h;j++){
      if(!/^\.+$/.test(grid[j].slice(x,x+w)))throw Error('Overlapping '+key);
      grid[j]=grid[j].slice(0,x)+'p'.repeat(w)+grid[j].slice(x+w);
    }
  };
  for(const [name,x,y,width,height,label,words] of layout){
    block(x,y,width,height);
    const interaction=words?{label,kind:'memo',verb:'Inspect '+label,words}:{...host,label,verb:label};
    furnishings.push({x,y,name,width,height,code:'p',interaction});
    const col=x+Math.floor(width/2);
    stations.push({label,detail:words?'Inspect':host.label,at:{x:col,y:y+height-1},approach:{x:col,y:y+height}});
  }
  const main=layout.find(a=>a[0]==='desk'||a[0]==='reception')||layout.find(a=>a[0]==='diningTable');
  if(main){
    const x=main[1]+1,y=main[2]-1;
    block(x,y,1,1);
    actors.push({id:key,name:host.name||'Dispatcher',x,y,kind:'resident',kit:['hero_woman','hero_man','hero_nonbinary'][order%3],facing:'down',pose:'talk'});
    furnishings.push({name:'host',width:1,height:1,x,y,code:'p',drawnSeparately:true,interaction:host});
  }
  stations.push({label:'Outside',detail:'Return to the street',at:{x:5,y:10},approach:{x:5,y:9}});
  return {...GARDEN_COTTAGE,visualId:key,label:host.label,objective,grid,furnishings,actors,venue:host.kind,
    interactions:{},zones:[{field:'tile_home_rug',x0:4,y0:4,x1:6,y1:7,rug:true,sprite:id==='alder'?'roundRug':'wovenRug'}],
    stations:[{heading:host.label,stations}]};
}
export const venues=Object.fromEntries(Object.entries({...DISTRICTS,...villages}).map(([id,map])=>[id,Object.fromEntries(
  map.furnishings.slice(0,map.regional?4:6).map((f,i)=>[f.interaction.kind,makeRoom(id,f,i)]))]));
