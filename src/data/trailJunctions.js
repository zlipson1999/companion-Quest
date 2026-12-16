// One place to decide where to walk. Routes keep their existing fitness
// record and gate. Compass order follows the ground, not the unlock order.
import { getRoute, ROUTES, trailGateRoute } from './routes';
import { towns, trailTown, localTrail, whereabouts, townChallenge } from './travel';
import { westLayouts } from './junctionLayouts/west';
import { eastLayouts } from './junctionLayouts/east';

const plans = {...westLayouts,...eastLayouts};

function build(town) {
  const plan=plans[town.id];
  const {name,cols,rows,spawn}=plan;
  const routes=plan.gates.map(g=>g.id);
  if (routes.length !== town.trails.length || town.trails.some(id => !routes.includes(id)))
    throw Error('Check the exits at '+name);
  // Geometry belongs to the individual place. The shared code registers
  // interactions; it must never impose a street plan on another town.
  const grid=Array.from({length:rows},()=>Array(cols).fill('W'));
  const furnishings=[], stations=[], gates=[];
  const pave=(x,y,w,h)=>{
    if(x<0||y<0||x+w>cols||y+h>rows)throw Error('Paving outside '+name);
    for(let j=y;j<y+h;j++)grid[j].fill('#',x,x+w);
  };
  function place(sprite,code,x,y,width,height,approach,interaction,detail) {
    if(x<0||y<0||x+width>cols||y>=rows)throw Error('Fixture outside '+name);
    grid[y].fill(code,x,x+width);
    furnishings.push({name:sprite,code,x,y,width,height:1,visualHeight:height,approach,interaction});
    stations.push({label:interaction.label,detail,at:{x:Math.min(x+width-1,Math.max(x,approach.x)),y},approach});
  }

  plan.paving.forEach(rect=>pave(...rect));
  for(const {id,x,y,direction} of plan.gates){
    const r=getRoute(id);
    const gate={id,direction,x,y};
    gates.push(gate);
    place('trailGate','i',x-1,y,3,2.4,{x,y:y+1},
      {kind:'trail',id,label:r.name,verb:'View '+r.name},direction+' · '+r.biomeName);
  }

  const {board,bench,roads,exit}=plan;
  place('wellnessBoard','@',board.x,board.y,2,2.08,{x:board.x+1,y:board.y+1},
    {kind:'board',label:'Trail board',verb:'Choose a trail'},'Compare every local path');
  place('parkBench','+',bench.x,bench.y,2,1.13,{x:bench.x+1,y:bench.y+1},
    {kind:'bench',label:'Garden bench',verb:'Sit on the bench',
      seat:{center:bench.x+1,foot:bench.y+.93,buddy:{x:bench.x,y:bench.y+1,facing:'right'},message:bench.message}},'A quiet stop with your companion');
  place('signpost','i',roads.x,roads.y,1,1.45,{x:roads.x,y:roads.y+1},
    {kind:'roads',label:'Road sign',verb:'Read the road sign'},'Where to go after the last local trail');
  place('signpost','i',exit.x,exit.y,1,1.45,exit.approach,
    {kind:'return',label:town.name,verb:'Back to '+town.name},'Return to the main street');
  const free=p=>grid[p.y]?.[p.x]==='#';
  if(!free(spawn)||furnishings.some(f=>!free(f.approach))||!free({x:bench.x,y:bench.y+1}))
    throw Error('Blocked landing in '+name);
  return {id:'hub',regional:true,junction:town.id,visualId:town.id+'-junction',name,cols,rows,
    grid:grid.map(row=>row.join('')),buildings:[],interactions:{},anchors:{},
    gates,stations:[{heading:name,stations}],furnishings,spawn,residentWalks:plan.walks};
}
export const junctions=Object.fromEntries(towns.map(t=>[t.id,build(t)]));

export function gateDetails(state,id) {
  const {town}=whereabouts(state);
  const gate=junctions[town.id].gates.find(g=>g.id===id);
  if(!gate)return null;
  const route=getRoute(id), progress=state.trails.progress[id]||{}, open=localTrail(state,id);
  const previous=trailGateRoute(id), host=previous&&trailTown(previous.id);
  const next=ROUTES[ROUTES.findIndex(r=>r.id===id)+1];
  const dest=next && trailTown(next.id);
  const unlock=!next ? 'Last trail of the journey' : dest===town ? 'Opens '+next.name :
    'Next town · '+dest.name+' for '+next.name;
  const locked=!open&&previous ? 'Clear '+previous.name+(host===town?' first':' in '+host.name) : '';
  return {...gate,route,progress,open,locked,unlock,level:townChallenge(id,progress.miles).level};
}

export function directions(state) {
  const {town}=whereabouts(state);
  const next=town.trails.find(id=>!state.trails.progress[id]?.pin);
  if(next) {
    const g=gateDetails(state,next);
    return g.locked || g.direction+' gate · '+g.route.name+' · '+g.route.miles+' mi';
  }
  const target=towns[town.tier+1];
  if(!target)return 'All 26 trails cleared · Visit League Hall in Sunkist Lane';
  if(town.id==='pinecross')return 'Return to Sunkist Lane. Cross Glimmerdeep on foot to Alder Reach.';
  return 'Take the road to '+target.name+' for '+getRoute(target.trails[0]).name+'.';
}
