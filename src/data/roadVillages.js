import {townById,whereabouts,onJourney} from './travel';
import {worldClock} from '../state/livingClock';
import {isWalkable,interactionFrom} from './maps';
import {villagePlans} from './villagePlans';
import {getRoute} from './routes';
import {villageFacades} from './villageFacades';
import {worldBuildingLayouts} from './worldFrame';

// Work and people keep their identities when their streets expand. The
// authored ground plans live separately from service and reward rules.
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
function village(id){
  const info=villageLife[id],plan=villagePlans[id],name=townById(id).name;
  const {cols,rows}=plan;
  const grid=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>
    x===0||x===cols-1||y===0||y===rows-1?plan.boundary:plan.base));
  const buildings=[],furnishings=[],stations=[];
  function paint(code,[x,y,w,h]){
    if(x<0||y<0||x+w>cols||y+h>rows)throw Error('Outside '+name+' ground plan');
    for(let j=y;j<y+h;j++)grid[j].fill(code,x,x+w);
  }
  for(const rect of plan.land||[])paint('.',rect);
  for(const rect of plan.water||[])paint('~',rect);
  for(const rect of [...plan.paths,...plan.extraPaths||[]])paint('#',rect);
  for(const rect of plan.fences||[])paint('-',rect);
  for(const gate of plan.trails)for(const rect of gate.continuation||[])paint('#',rect);

  const services={
    hall:[info.hall,info.host,'Hear the local story'],
    craft:[info.craft,info.keeper,'Help out today'],
    inn:[info.inn,plan.innkeeper,'Rest and mark a return point'],
    taxi:['Lane Taxi','Dispatcher','Travel to a visited stop'],
  };
  for(const [kind,[x,y,sprite]] of Object.entries(plan.sites)){
    const [label,person,detail]=services[kind],door={x,y},approach={x,y:y+1};
    const facade=id+':'+kind,spec=villageFacades[facade],footprint={x:x-3,y:y-3,width:7,height:4};
    if(!spec)throw Error('Missing facade for '+facade);
    paint('h',[footprint.x,footprint.y,footprint.width,footprint.height]);
    grid[y][x]='H';
    buildings.push({name:sprite,facade,label,door,x:x-3,y:y-5,width:7.6,height:6,
      entryArt:{...spec.entryArt,shape:spec.outline},footprint});
    furnishings.push({name:'doorway',...door,code:'H',width:1,height:1,drawnSeparately:true,approach,
      interaction:{kind,inside:true,label,name:person,detail,verb:'Enter '+label}});
    stations.push({label,detail,at:door,approach});
  }

  // Trees frame the working lots. They never replace paving or a doorstep.
  for(const [x,y] of plan.trees)if(grid[y][x]==='.')grid[y][x]='T';
  function fixture({sprite,code,x,y,width=1,height=1,visualHeight,approach,interaction,detail}){
    if(furnishings.some(f=>x<f.x+f.width&&x+width>f.x&&y<f.y+f.height&&y+height>f.y))
      throw Error('Overlapping '+name+' fixture: '+interaction.label);
    paint(code,[x,y,width,height]);
    furnishings.push({name:sprite,code,x,y,width,height,visualHeight,approach,interaction});
    stations.push({label:interaction.label,detail,at:{x:approach.x,y:y+height-1},approach});
  }
  const bench=plan.bench,bx=bench.x,by=bench.y;
  fixture({sprite:'parkBench',code:'+',x:bx,y:by,width:2,visualHeight:1.12,
    approach:{x:bx+1,y:by+1},detail:bench.message,
    interaction:{kind:'bench',label:bench.label,verb:'Sit on the bench',
      seat:{center:bx+1,foot:by+.93,buddy:{x:bx,y:by+1,facing:'right'},message:bench.message}}});
  const landmark=plan.landmark;
  fixture({sprite:landmark.name,code:'p',...landmark,
    approach:{x:landmark.x+Math.floor(landmark.width/2),y:landmark.y+landmark.height},
    interaction:{kind:'memo',label:landmark.label,verb:'Inspect '+landmark.label,words:landmark.words},
    detail:'A local landmark'});
  for(const feature of plan.features||[]){
    fixture({...feature,sprite:feature.name,code:'p',detail:'A working part of '+name,
      interaction:{kind:'memo',label:feature.label,verb:'Inspect '+feature.label,words:feature.words}});
  }
  // Each arch is the entrance to its own trail. Its street-side approach is
  // also the return point, so there is no second outdoor selection map.
  const gates=plan.trails.map(gate=>{
    const route=getRoute(gate.id),approach={x:gate.x,y:gate.y+1};
    fixture({sprite:'trailGate',code:'i',x:gate.x-1,y:gate.y,width:3,visualHeight:2.4,
      approach,detail:gate.direction,
      interaction:{kind:'trail',id:gate.id,direction:gate.direction,label:route.name,verb:'Enter '+route.name}});
    return {id:gate.id,direction:gate.direction,x:gate.x,y:gate.y,approach};
  });
  const exit=plan.exit;
  fixture({sprite:'signpost',code:'i',x:exit.x,y:exit.y,visualHeight:1.45,
    approach:exit.approach,detail:exit.detail,
    interaction:{kind:'exit',label:'Town stops',verb:'Take the road'}});
  // A sign reached from the side still owns its exact cell in the guide.
  stations[stations.length-1].at={x:exit.x,y:exit.y};
  const map={id:'hub',regional:true,authoredShoreline:true,visualId:id,cols,rows,anchors:{},
    grid:grid.map(row=>row.join('')),buildings,plantings:plan.plantings,furnishings,
    stations:[{heading:name,stations}],interactions:{},spawn:plan.spawn,objective:info.objective,
    residentWalks:plan.residentWalks,trailWalks:plan.trailWalks,gates,
    streetSurface:plan.surface,treeSprite:plan.treeSprite};
  // Clicks use the same measured silhouette, crop and scale as rendering.
  // The shared target system stores source coordinates at 1254 px / 35 tiles.
  map.targets=worldBuildingLayouts(map).map(building=>{
    const project=shape=>shape.map((coordinate,index)=>1254/35*(index%2
      ?building.y+coordinate/building.entryArt.height*building.height
      :building.x+coordinate/building.entryArt.width*building.width));
    return {at:building.door,shape:project(building.entryArt.shape),
      holes:villageFacades[building.facade].holes.map(project)};
  });
  validateStreet(map);
  return map;
}

function validateStreet(map){
  const title=map.visualId,seen=new Set(),queue=[map.spawn];
  if(!isWalkable(map,map.spawn.x,map.spawn.y))throw Error('Blocked arrival in '+title);
  for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;
    if(seen.has(key))continue;
    seen.add(key);
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const x=p.x+dx,y=p.y+dy;
      if(isWalkable(map,x,y)&&!seen.has(x+','+y))queue.push({x,y});
    }
  }
  for(const f of map.furnishings){
    const p=f.approach;
    if(!seen.has(p.x+','+p.y))throw Error('Unreachable '+title+' '+f.interaction.label);
    if(![[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>interactionFrom(map,p.x+dx,p.y+dy,p)===f.interaction))
      throw Error('Wrong landing at '+title+' '+f.interaction.label);
    const buddy=f.interaction.seat?.buddy;
    if(buddy&&!seen.has(buddy.x+','+buddy.y))throw Error('No companion space at '+title+' bench');
  }
  if(map.residentWalks.length!==6)throw Error('Six street residents belong in '+title);
  if(map.trailWalks.length!==3)throw Error('Three outer-street residents belong in '+title);
  const local=townById(title).trails;
  if(map.gates.length!==local.length||new Set(map.gates.map(g=>g.id)).size!==local.length||
    map.gates.some(g=>!local.includes(g.id)))throw Error('Wrong town trails in '+title);
  for(const waypoints of [...map.residentWalks,...map.trailWalks])for(let i=1;i<waypoints.length;i++){
    const [x0,y0]=waypoints[i-1],[x1,y1]=waypoints[i];
    if(x0!==x1&&y0!==y1)throw Error('Diagonal street patrol in '+title);
    const length=Math.abs(x1-x0)+Math.abs(y1-y0);
    for(let d=0;d<=length;d++){
      const x=x0+Math.sign(x1-x0)*d,y=y0+Math.sign(y1-y0)*d;
      if(!seen.has(x+','+y))throw Error('Resident off the street in '+title+' at '+x+','+y);
    }
  }
}
export const villages=Object.fromEntries(Object.keys(villageLife).map(id=>[id,village(id)]));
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
