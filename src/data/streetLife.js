// These neighbours stay outside. The owners of shops and inns are still at
// their counters. Each walk is a return trip between two points on real paving.
import {DISTRICTS} from './districts';
import {LANE_MAP} from './neighbours';
import {villages} from './roadVillages';
const locals={
  sunkist:[
    ['June','Orchard hand','Keep the windfalls. I’ve got a whole crate for the cider press.'],
    ['Rafi','Hill runner','Gale Reach has a lovely long bend. I can see the inn from there.'],
    ['Opal','Pack maker','I stitched the canvas at the first camp. Has it held up?'],
  ],
  pinecross:[
    ['Cleo','Seed collector','The cones open near the mill where the boards are warm.'],
    ['Ash','Roof thatcher','I trade dry reeds for a bed at the Fircone.'],
    ['Gus','Millwright','Ida needs cedar before she can cut a gear. Follow the west bank south.'],
    ['Tess','Basket maker','Remy always puts the best mushrooms at the back.'],
    ['Fenn','Signal runner','If the mill turns, we can get Eli’s whistle working again.'],
    ['Milo','Wood carver','I save the smallest offcuts for toy boats.'],
    ['Sorrel','Forager','Count the white marks on the pines. They lead into Canopy Run.'],
    ['Paz','Bridge tender','I listen to Rill Crossing from here. The posts sing in high water.'],
    ['Vera','Courier','Once you finish Ember Grade, go back to Sunkist for the South Tunnel.'],
  ],
  alder:[
    ['Etta','Net mender','I tie a red thread into the last knot. It helps me find the edge at dawn.'],
    ['Hugo','Inn porter','Bea keeps a dry towel for every guest, even the ones with four paws.'],
    ['Uma','Lens maker','Take your sea glass to Ines. She can turn it into a lens for the lighthouse.'],
    ['Nell','Fishmonger','Try casting from the end of the pier. Wait for the float to dip.'],
    ['Teo','Lamp keeper','Two quick flashes and one long one. That’s how Sol says we’re home.'],
    ['Boone','Boat builder','My father built this pier. The last board is still the one we put in together.'],
    ['Azra','Tide reader','Saltglass Strand is our first shore walk. The tide goes all the way out at the glass flats.'],
    ['Perry','Ferry hand','The dry terraces above the harbor lead toward Suncrack and Glassfire.'],
    ['Luz','Shell painter','I draw the reef in charcoal first. The light changes so quickly here.'],
  ],
  fenlight:[
    ['Ana','Reed weaver','I leave the hollow stems for the birds.'],
    ['Wren','Nest watcher','The chicks settle as soon as Pip wraps the bell.'],
    ['Bess','Lamplighter','A mist this thick turns every lantern into a moon.'],
    ['Noel','Kayak guide','Two paddles out, then let the current do the work.'],
    ['Vik','Bell founder','Some days the bell is louder underwater.'],
    ['Dara','Heron keeper','Stand still by the bench and watch the reeds part.'],
    ['Linn','Marsh guide','Silver Reed is a marsh walk. The ice starts above the lotus pools.'],
    ['Ro','Skater','The cavern keeps its ice even in summer.'],
    ['Sia','Flower seller','Lotus petals fold up before the sun goes down.'],
  ],
  coppervale:[
    ['Hal','Track walker','The rails click when the sun heats them.'],
    ['Cai','Apprentice','Bram hangs the weight before winding the clock.'],
    ['Goldie','Porter','The last train drops its letters at the inn.'],
    ['Lars','Conductor','By the time the whistle sounds, our clock should already be running.'],
    ['Nola','Canal pilot','My boat is narrow enough to turn under the lock.'],
    ['Koa','Gleaner','The grain wheels turn all through harvest.'],
    ['Edie','Surveyor','Follow the rail cut. Steamstone is on the other side.'],
    ['Moss','Miller','Cometgrass shines brightest after the train goes by.'],
    ['Jay','Clock hand','I set the square clock by the first whistle each morning.'],
  ],
  amberwick:[
    ['Lou','Hive keeper','My bees follow the blossom uphill in spring.'],
    ['Dove','Press hand','Wash the grit away before pressing. Alba can taste a single grain.'],
    ['Kip','Bottle maker','I blow a tiny apple into the heel of every bottle.'],
    ['Nan','Jam maker','A few tart apples keep the jam bright.'],
    ['Elio','Race steward','I chalk the finish line twice if it looks like rain.'],
    ['Mira','Grafter','That one tree grows three kinds of apple.'],
    ['Pipin','Picker','Start among the honey rows. The ridge comes later.'],
    ['Joss','Kite maker','Static Ridge is where my last kite went.'],
    ['Sadie','Hill guide','Heartstone is a long climb. I split it across several visits.'],
  ],
  ringhaven:[
    ['Cal','Map binder','Salt makes the pages curl. I store the charts under a flat stone.'],
    ['Ione','Skiff pilot','From the buoy we keep the mangroves on our left until we see the dock.'],
    ['Ollie','Tide cook','I trade a bowl of broth for each new story at the inn.'],
    ['Maris','Root keeper','We built the planks around the roots. The trees were here first.'],
    ['Ari','Buoy painter','A dab of red is enough to guide a boat home.'],
    ['Len','Librarian','Our oldest signal book is full of little drawings of the moon.'],
    ['Della','Chart reader','Start on the boardwalk. The giant trees stand just beyond it.'],
    ['Rue','Stone finder','Those rings in the stone were once real bark.'],
    ['Walt','Retired walker','After Bubble Archway, I went home to put my name on the shield.'],
  ],
};

// Separate lanes keep the walkers off doors and seats. A player can cross
// any patrol, including the single-file walkways through the painted towns.
const streets={
  alder:[[2,11,6,11],[11,11,16,11],[24,11,28,11],[3,21,10,21],[23,21,29,21],[16,24,16,31]],
  pinecross:[[2,11,5,11],[10,11,16,11],[21,11,24,11],[4,21,12,21],[21,21,25,21],[16,24,16,32]],
};
// Short calls are written for passing by. Tap for a longer conversation.
const calls={
  sunkist:['Fresh cider!', 'Hill day!', 'Need a patch?'],
  pinecross:['Pine cones!', 'Dry reeds!', 'Got cedar?', 'Look in back!', 'Hear that?', 'Toy boats!', 'White marks!', 'High water!', 'Mind the ash.'],
  alder:['One more knot.', 'Dry towels!', 'Sea glass?', 'Watch the float.', 'Two flashes!', 'Solid oak.', 'Low tide!', 'All aboard!', 'Hold that light.'],
  fenlight:['Hollow reeds!', 'Shh, chicks!', 'Such a mist.', 'Paddles out!', 'Hear the bell?', 'A heron!', 'Ice up ahead.', 'Still frozen!', 'Fresh lotus!'],
  coppervale:['Hot rails.', 'Clockwork!', 'Last post!', 'All aboard!', 'Lock’s open!', 'Harvest day.', 'Steam ahead.', 'There it glows!', 'Right on time.'],
  amberwick:['Hear the bees?', 'Clean apples!', 'Glass apples!', 'Tart is best.', 'Rain coming?', 'Three kinds!', 'Honey rows!', 'My kite!', 'Take a breather.'],
  ringhaven:['Dry charts!', 'Port side!', 'Hot broth!', 'Mind the roots.', 'Bright red!', 'Moonrise!', 'This way!', 'Stone rings!', 'Home soon.'],
};
const kits=['hero_woman','hero_man','hero_nonbinary'];
const coats=['pace','grove','spark'];
export const sameSpot=(a,b)=>a.x===b.x && a.y===b.y;
export function streetPath(waypoints) {
  const path=[];
  for(let i=0;i<waypoints.length;i++){
    const [x,y]=waypoints[i];
    if(!i){path.push({x,y});continue;}
    const [fromX,fromY]=waypoints[i-1];
    if(x!==fromX&&y!==fromY)throw Error('A resident needs an axis-aligned walkway');
    const length=Math.abs(x-fromX)+Math.abs(y-fromY);
    for(let d=1;d<=length;d++)path.push({x:fromX+d*Math.sign(x-fromX),y:fromY+d*Math.sign(y-fromY)});
  }
  if(path.length<2)throw Error('A resident needs somewhere to walk');
  return path;
}
export function streetResidents(town, garden, hour) {
  const map=town.id==='sunkist'?LANE_MAP:DISTRICTS[town.id]||villages[town.id];
  const outer=map.trailWalks||[];
  const core=map.residentWalks||streets[town.id]?.map(([x,y,endX,endY])=>[[x,y],[endX,endY]])||[];
  const walks=garden?outer:[...core,...outer];
  if(!walks)throw Error('No authored walks for '+town.id);
  return walks.map((waypoints,i)=>{
    const n=garden&&town.id!=='sunkist'?i+6:i;
    const [name,role,words]=locals[town.id][n];
    const path=streetPath(waypoints);
    const step=(hour+2*i+town.tier)%path.length;
    const sign=i%2===0?1:-1;
    return {id:town.id+'-'+n,kind:'resident',kit:kits[(n+town.tier)%3],outfit:coats[Math.floor(n/3)],
      name,role,words,call:calls[town.id][n],path,step,sign,...path[step],facing:'down',stepMs:480,wait:i%3};
  });
}
const look=(p,q)=>q.x!==p.x?q.x>p.x?'right':'left':q.y>p.y?'down':'up';
export function yieldSpace(actors,from,to) {
  if(!actors.some(a=>sameSpot(a,to)))return actors;
  return actors.map(a=>{
    if(!sameSpot(a,to))return a;
    const path=a.detour||[];
    const index=path.findIndex(p=>sameSpot(p,from));
    const detour=index<0?[{x:a.x,y:a.y},...path]:path.slice(index+1);
    return {...a,x:from.x,y:from.y,facing:look(a,from),detour,wait:1,smallTalk:null};
  });
}
export function streetStep(actors,player,focus,beat) {
  const next=actors.slice();
  // One shared pulse per street. When the player passes on a narrow lane,
  // the displaced resident can take one step back to their own route.
  actors.forEach((a,i)=>{
    if(a.id===focus)return;
    if(a.wait>0){next[i]={...a,wait:a.wait-1};return;}
    const off=!sameSpot(a,a.path[a.step]);
    const sign=a.step===0?1:a.step===a.path.length-1?-1:a.sign;
    const step=off?a.step:a.step+sign;
    const target=off?a.detour[0]:a.path[step];
    if(sameSpot(target,player)||next.some(b=>sameSpot(target,b)))return;
    const pause=step===0||step===a.path.length-1;
    next[i]={...a,...target,step,sign,detour:off?a.detour.slice(1):null,facing:look(a,target),wait:pause?3+i%3:0,
      smallTalk:pause&&(beat+i)%3===0?a.call:null};
  });
  return next;
}
