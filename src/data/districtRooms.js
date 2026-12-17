import {villageLife,villages} from './roadVillages';
import {GARDEN_COTTAGE,isWalkable,interactionFrom} from './maps';
import {DISTRICTS} from './districts';
import {districtRoomPlans} from './districtRoomPlans';
import {buildingFeatures} from './buildingIdentity';

// Compile an authored room without moving its service or return contract.
// Furniture, staff, windows and partitions all occupy the same live grid.
function makeRoom(id,f,order){
  const host=f.interaction,key=id+'-'+host.kind,plan=districtRoomPlans[key],feature=buildingFeatures[key];
  if(!plan)throw Error('Missing room plan for '+key);
  if(!feature)throw Error('Missing building identity for '+key);
  const cols=plan.cols,rows=11;
  const cells=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>
    x===0||x===cols-1||y===0||y===rows-1?'W':'.'));
  for(const [x,width] of plan.windows)cells[0].fill('H',x,x+width);
  for(const [x,y,w,h] of plan.walls){
    if(x<1||y<1||x+w>=cols||y+h>=rows)throw Error('Bad partition in '+key);
    for(let row=y;row<y+h;row++)cells[row].fill('W',x,x+w);
  }
  cells[10][5]='X';
  const furnishings=[],stations=[],actors=[];
  function block(x,y,w,h,label){
    if(x<1||y<1||x+w>=cols||y+h>=rows)throw Error('Outside '+key+' '+label);
    for(let row=y;row<y+h;row++){
      if(!cells[row].slice(x,x+w).every(c=>c==='.'))
        throw Error('Overlapping '+key+' '+label+' at '+x+','+row);
      cells[row].fill('p',x,x+w);
    }
  }
  for(const [name,x,y,width,height,label,words] of plan.items){
    block(x,y,width,height,label);
    const signature=label===feature.fixture;
    const interaction=signature?{label:feature.title,kind:'venueFeature',feature:key,verb:'Use '+feature.title}:
      words?{label,kind:'memo',verb:'Inspect '+label,words}:{...host,label,verb:label};
    const col=x+Math.floor(width/2),approach={x:col,y:y+height};
    const chair=['readingBench','armchair'].includes(name);
    if(chair){
      interaction.verb='Sit down';
      interaction.seat={center:x+width/2,foot:y+height-.07,
        buddy:{x:col-1,y:approach.y,facing:'right'},message:words};
    }
    const worktop=host.kind==='craft'&&label===villageLife[id].field?id:null;
    furnishings.push({x,y,name,width,height,code:'p',interaction,worktop,approach,
      ...(signature?{venueFeature:key}:null)});
    stations.push({label:interaction.label,detail:signature?'Use the working exhibit':chair?'Sit down':words?'Inspect':host.label,
      at:{x:col,y:y+height-1},approach});
  }
  if(furnishings.filter(p=>p.venueFeature).length!==1)throw Error('Place one signature feature in '+key);
  const [sx,sy]=plan.staff;
  block(sx,sy,1,1,host.name||'Dispatcher');
  actors.push({id:key,name:host.name||'Dispatcher',x:sx,y:sy,kind:'resident',
    kit:['hero_woman','hero_man','hero_nonbinary'][order%3],facing:'down',pose:'talk'});
  furnishings.push({name:'host',width:1,height:1,x:sx,y:sy,code:'p',drawnSeparately:true,interaction:host});
  stations.push({label:'Outside',detail:'Return to the street',at:{x:5,y:10},approach:{x:5,y:9}});
  const map={...GARDEN_COTTAGE,cols,rows,visualId:key,label:host.label,objective:plan.objective,
    grid:cells.map(row=>row.join('')),furnishings,actors,venue:host.kind,buildingFeature:key,
    interactions:{},zones:plan.zones,wallDecor:plan.wallDecor||[],
    stations:[{heading:host.label,stations}]};
  validateRoom(map);
  return map;
}

function validateRoom(map){
  const seen=new Set(),queue=[map.spawn],steps=[[0,-1],[1,0],[0,1],[-1,0]];
  if(!isWalkable(map,5,9)||!isWalkable(map,5,10))throw Error('Blocked return in '+map.visualId);
  for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;
    if(seen.has(key))continue;
    seen.add(key);
    for(const [dx,dy] of steps){
      const x=p.x+dx,y=p.y+dy;
      if(isWalkable(map,x,y)&&!seen.has(x+','+y))queue.push({x,y});
    }
  }
  for(const f of map.furnishings){
    if(f.approach){
      const p=f.approach;
      if(!seen.has(p.x+','+p.y))throw Error('Unreachable '+map.visualId+' '+f.interaction.label);
      if(!steps.some(([dx,dy])=>interactionFrom(map,p.x+dx,p.y+dy,p)===f.interaction))
        throw Error('Wrong approach at '+map.visualId+' '+f.interaction.label);
      const buddy=f.interaction.seat?.buddy;
      if(buddy&&!seen.has(buddy.x+','+buddy.y))throw Error('Blocked companion at '+map.visualId);
    }else if(!steps.some(([dx,dy])=>seen.has((f.x+dx)+','+(f.y+dy)))){
      throw Error('Unreachable host in '+map.visualId);
    }
  }
}
export const venues=Object.fromEntries(Object.entries({...DISTRICTS,...villages}).map(([id,map])=>[id,Object.fromEntries(
  map.furnishings.filter(f=>f.interaction.inside).map((f,i)=>[f.interaction.kind,makeRoom(id,f,i)]))]));
const built=Object.values(venues).flatMap(town=>Object.values(town));
if(built.length!==Object.keys(districtRoomPlans).length)throw Error('An authored room has no doorway');
if(new Set(built.map(room=>room.grid.join('\n'))).size!==built.length)
  throw Error('Two regional rooms share a floor plan');
