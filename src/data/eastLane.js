import { counters } from './passage';
import { GARDEN_COTTAGE } from './maps';

// Keep every earlier coordinate intact, including the bench tour and saved returns.
const places = [
  ['pottingShed', 'Potting Shed', 6, 'Nia’s seed library', 'coffeeTable', 'Gather mint', 'Mint for the window box. Take it to the workbench at Beck’s workshop.', 'homestead', 'Plan a garden'],
  ['workshop', 'Beck’s Workshop', 14, 'Cedar workbench', 'diningTable', 'Build a planter', 'You fit the cedar slats together. Ask Finch for a length of cord at his wagon.', 'homestead', 'Choose furniture'],
  ['caravan', 'Finch’s Wagon', 23, 'Letters and parcels', 'storageChest', 'Tie the cord', 'The parcel is ready. Hang the window box in the League Hall, down the lane.', 'post', 'Open Sunkist Post'],
  ['leagueHall', 'League Hall', 31, 'The champions’ gallery', 'desk', 'Hang planter', 'You hang the mint in the gallery. The neighbors have left a Kinship Knot for your companion.', 'legacy', 'See the League'],
];
export const EAST = {};
export const eastBuildings = [];
export const eastStations = [];
export const eastDoors = [];
const art = [[587,537,295],[595,535,300],[557,523,278],[601,579,300]];
places.forEach(([name,label,y,detail,sprite,verb,words,screen,service],index) => {
  const door = {x:28,y};
  const approach = {x:28,y:y+1,facing:'down'};
  const [width,height,footX] = art[index];
  eastBuildings.push({name, label, door, x:24.85, y:y-4.7, width:7.3, height:5.7,
    entryArt:{width,height,footX}, footprint:{x:25,y:y-3,width:7,height:4}});
  const counter = counters[name];
  eastStations.push({label,detail:counter.detail,at:door,approach});
  eastDoors.push({...door,code:'H',name:'doorway',width:1,height:1,drawnSeparately:true,approach,
    interaction:{label,verb:'Enter '+label,screen:'cottage',params:{east:name}}});
  const grid=['WWHHWWWHHWW', ...Array(9).fill('W.........W'), 'WWWWWXWWWWW'];
  const furnishings=[];
  function put(x,y,name,width,height,interaction) {
    for(let i=y;i<y+height;i++) grid[i]=grid[i].slice(0,x)+'p'.repeat(width)+grid[i].slice(x+width);
    furnishings.push({x,y,width,height,name,code:'p',interaction});
  }
  const inspect=(label,words)=>({ label, words, verb:'Examine' });
  put(4,2,sprite,3,index===1?2:1,{label:detail,verb,words,errand:index});
  const workstation=furnishings[0];
  workstation.visualHeight=[1.68,2.35,1.78,1.91][index];
  workstation.display=['herbPots',null,null,null][index];
  put(8,5,['pottedFern','armchair','desk','bookshelf'][index], index===0?1:2,1,{label:service,screen,verb:service,...(index===3?{params:{tab:'Rowan'}}:index===0?{params:{tab:'garden'}}:{})});
  const fixture = [
    ['herbPots','pottedFern','windowBox','sink','Nia has rooted cuttings in jam jars. Tiny labels give the name of each neighbor who donated one.'],
    ['storageChest','bookshelf','desk','chair','A pencil sketch shows the arch at the south end of town. Beck drew the first stone three winters ago.'],
    ['bookshelf','storageChest','coffeeTable','herbPots','Under a stack of mail there’s a postcard from Kit. She drew a tiny fiddle in place of a stamp.'],
    ['bookshelf','bookshelf','armchair','armchair','Four trail pins glint in the case. Beat Rowan in a rematch and clear four trails to challenge his relay.'],
  ][index];
  const flavor=inspect(detail,fixture[4]);
  const [left,right,lamp]=[
    [['Seed trays','Two rows of seedlings bend toward the west window. A third row is marked for the pond.'],['Mother fern','Every fern along the lane started here as a cutting.'],'A shield keeps the heat off the seedlings.'],
    [['Offcuts','Short lengths of cedar are sorted by size. One has a paw print in the sawdust.'],['Pattern book','A foldout plan shows how to fit a planter around a low sill.'],'Beck has turned the reflector toward the workbench.'],
    [['Mail slots','Mail for the inns is stacked by town. A blue ribbon binds the letters going through the pass.'],['Parcel trunk','A roll of twine runs through a hole in the lid so Finch can wrap parcels one-handed.'],'The coach timetable is pinned just above the flame.'],
    [['First champions','The first entry is a relay time. Someone has written all four partners’ names alongside it.'],['Relay records','Rowan’s last split is circled twice. The ink runs where a wet nose touched the page.'],'By lamplight you can see little leaves engraved in the brass.'],
  ][index];
  put(1,1,fixture[0],2,1,inspect(...left));put(8,1,fixture[1],2,1,inspect(...right));
  put(1,5,fixture[2],2,1,{...counter,passage:name});put(1,8,fixture[3],1,1,flavor);
  put(9,8,'floorLamp',1,1,inspect('Brass lamp',lamp));
  if(!index) for(const x of [3,7]) put(x,7,'herbPots',1,1,inspect('Mint pots',x===3?'A broken stem has already taken root.':'New leaves smell faintly of lemon.'));
  if(index===3) for(const x of [2,7]) put(x,7,'readingBench',2,1,inspect('Gallery bench',x===2?'The wood is worn smooth where partners wait for the relay.':'Someone has carved a tiny paw beside each winning year.'));
  const room={...GARDEN_COTTAGE,visualId:name,grid,furnishings,interactions:{},
    zones:[
      [{field:'kitchen',x0:1,y0:6,x1:3,y1:8},{field:'rug',sprite:'roundRug',x0:4,y0:2,x1:6,y1:4}],
      [{field:'rug',sprite:'wovenRug',x0:3,y0:2,x1:7,y1:5}],
      [{field:'runner',runner:true,color:'#794035',x0:2,y0:4,x1:8,y1:5}],
      [{field:'runner',runner:true,color:'#324665',x0:4,y0:3,x1:6,y1:9}],
    ][index]};
  const guide=[{heading:label,stations:[
    {label:verb,detail,at:{x:5,y:index===1?3:2},approach:{x:5,y:index===1?4:3}},
    {label:counter.verb,detail:counter.detail,at:{x:2,y:5},approach:{x:3,y:5}},
    {label:service,detail:'Right wall',at:{x:8,y:5},approach:{x:7,y:5}},
  ]}];
  const planted=index===3?{...room,furnishings:furnishings.map(p=>p.interaction?.errand===3?{...p,display:'windowBox'}:p)}:room;
  // The workbench holds the optional planter errand. The wall stations
  // always offer their own services, even before the first sprig of mint.
  const objective = counter.verb + ' on the left · ' + service + ' on the right';
  EAST[name]={index,room,label,approach,detail,guide,planted,objective};
});
export function eastRow(row,y) {
  const line=[...row,...'...........T'];
  // Paved front court for the seat. The front steps at (5,9) retain
  // their own landing, and the mail path stays open on the left.
  if(y===10){line[6]='+';line[7]='+';}
  if(y===11)line[7]='#';
  if(y===19)line[20]='!';
  if(y===0||y===37) return row+'T'.repeat(12);
  line[33]=[3,5,11,13,20,22,28,30,35].includes(y)?'T':y%3===1?',':'.';
  // The east street begins at the greenhouse and ends at the hall.
  if(y>=7 && y<=33)line[23]=line[24]='#';
  if(y<7||y>33){line[23]=y%2?',':'T';line[24]=y===6||y===34?',':'.';}
  for(const b of eastBuildings){
    const d=y-b.door.y;
    if(d>=-3&&d<=0) for(let x=25;x<=31;x++)line[x]=d?'h':'H';
    if(d===1)for(let x=24;x<=30;x++)line[x]='#';
    if(d===2)for(let x=24;x<=31;x++)line[x]='#';
    if(d===2){line[32]='!';line[26]='!';}
    if(d===3){line[29]=',';line[31]='T';}
  }
  // Continuous cross streets between the gym and workshop, and the
  // two cottage gardens. Lamps mark the curb instead of the walking line.
  if(y===11)for(let x=18;x<23;x++)line[x]='#';
  if(y===12)for(let x=21;x<=24;x++)line[x]='#';
  if(y===27||y===28)for(let x=16;x<=24;x++)line[x]='#';

  return line.join('');
}
export function errandHint(lane) {
  const at=lane.planter || 0;
  return at===4?'Mint is growing in the League Hall window.':places[at][1]+' · '+places[at][5];
}
