// One place to decide where to walk. Routes keep their existing fitness
// record and gate. Compass order follows the ground, not the unlock order.
import { getRoute, ROUTES, trailGateRoute } from './routes';
import { towns, trailTown, localTrail, whereabouts, townChallenge } from './travel';

const plans = {
  sunkist:    ['Orchard Common',    ['maple','gale','cairn'], 'My first camp was under that crooked maple.'],
  pinecross:  ['Millrace Green',    ['rill','canopy','ember'], 'The whistle carries all the way to Ember Grade.'],
  alder:      ['Saltwind Gardens',  ['saltglass','tideglass','redmesa','suncrack'], 'Low tide leaves a line of blue shells on the strand.'],
  fenlight:   ['Reedbank Walk',     ['moonfen','reedwalk','needlesnow','frostpine'], 'The reeds bend before the snow comes over the pass.'],
  coppervale: ['Switchyard Square', ['echorail','copper','starfall','cometgrass'], 'You can hear a second train here. It’s the echo off the ridge.'],
  amberwick:  ['Windfall Park',     ['amber','honeyfall','staticridge','thunderstep'], 'The apples from the uphill rows ripen last.'],
  ringhaven:  ['Tide Ring',         ['rootwater','mangrove','deephorizon','ringwood'], 'The oldest roots run right under the boardwalk.'],
};
const positions = {
  3: [[4,5,'West'],[16,3,'North'],[28,5,'East']],
  4: [[4,6,'West'],[12,3,'Northwest'],[20,3,'Northeast'],[28,6,'East']],
};

function build(town) {
  const [name, routes, view] = plans[town.id];
  if (routes.length !== town.trails.length || town.trails.some(id => !routes.includes(id)))
    throw Error('Check the exits at '+name);
  const layout = positions[routes.length];
  const cols=33, rows=27;
  // Only painted paving is walkable. The road is visible beyond the
  // portals, but the local map ends under each arch.
  const grid=Array.from({length:rows},()=>Array(cols).fill('W'));
  const furnishings=[], stations=[], gates=[];
  const pave=(x,y,w,h)=>{
    for(let j=y;j<y+h;j++)grid[j].fill('#',x,x+w);
  };
  function place(sprite,code,x,y,width,height,approach,interaction,detail) {
    grid[y].fill(code,x,x+width);
    furnishings.push({name:sprite,code,x,y,width,height:1,visualHeight:height,approach,interaction});
    stations.push({label:interaction.label,detail,at:{x:approach.x,y},approach});
  }

  // The upper promenade has three or four actual road openings. Behind
  // each arch keep the path open to the horizon. Stand on the apron to use it.
  pave(3,10,27,3);
  pave(15,10,3,17);
  pave(12,12,9,6);
  for(const [i,id] of routes.entries()){
    const [x,y,direction]=layout[i], r=getRoute(id);
    pave(x-1,y+1,3,10-y);
    for(const dx of [-2,2]) {
      grid[y][x+dx]='!';
    }
    const gate={id,direction,x,y};
    gates.push(gate);
    place('trailGate','i',x-1,y,3,2.4,{x,y:y+1},
      {kind:'trail',id,label:r.name,verb:'View '+r.name},direction+' · '+r.biomeName);
  }

  // The lower loop passes the seat, then returns to the main street.
  pave(3,19,27,2);
  pave(3,12,2,8);
  pave(28,12,2,8);
  grid[26].fill('W');
  place('wellnessBoard','@',15,14,2,2.08,{x:16,y:15},
    {kind:'board',label:'Trail board',verb:'Choose a trail'},'Compare every local path');
  place('parkBench','+',9,18,2,1.13,{x:10,y:19},
    {kind:'bench',label:'Garden bench',verb:'Sit on the bench',
      seat:{center:10,foot:18.93,buddy:{x:9,y:19,facing:'right'},message:view}},'A quiet stop with your companion');
  place('signpost','i',22,18,1,1.45,{x:22,y:19},
    {kind:'roads',label:'Road sign',verb:'Read the road sign'},'Where to go after the last local trail');
  place('signpost','i',16,26,1,1.45,{x:16,y:25},
    {kind:'return',label:town.name,verb:'Back to '+town.name},'Return to the main street');
  return {id:'hub',regional:true,junction:town.id,visualId:town.id+'-junction',name,cols,rows,
    grid:grid.map(row=>row.join('')),buildings:[],interactions:{},anchors:{},
    gates,stations:[{heading:name,stations}],furnishings,spawn:{x:16,y:22,facing:'up'}};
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
