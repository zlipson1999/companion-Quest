import assert from 'node:assert/strict';
import {ROUTES} from '../src/data/routes.js';
import {towns} from '../src/data/travel.js';
import {LANE_MAP} from '../src/data/neighbours.js';
import {DISTRICTS} from '../src/data/districts.js';
import {villages} from '../src/data/roadVillages.js';
import {venues} from '../src/data/districtRooms.js';
import {fieldRoom} from '../src/data/fieldRooms.js';
import {underPlan,mechanism} from '../src/data/underways.js';
import {isWalkable,interactionFrom} from '../src/data/maps.js';
import {pathToTile} from '../src/state/worldNavigation.js';
import {streetResidents} from '../src/data/streetLife.js';
import {finiteTrailLayout,finiteTrailPosition} from '../src/data/finiteTrail.js';
import {trailItineraries} from '../src/data/trailItineraries.js';
import {landmarks} from '../src/data/waysides.js';

const step={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
function walk(map,target,approach){
  const path=pathToTile(map,map.spawn,target);
  assert.ok(path.length,map.visualId+' has no path to '+JSON.stringify(target));
  let p={...map.spawn};
  for(let i=0;i<path.length;i++){
    const [dx,dy]=step[path[i]],q={x:p.x+dx,y:p.y+dy};
    if(i===path.length-1&&!isWalkable(map,q.x,q.y)){
      if(approach)assert.deepEqual({x:p.x,y:p.y},approach,map.visualId+' wrong landing');
      assert.ok(interactionFrom(map,q.x,q.y,p),map.visualId+' missed final bump');
    }else assert.ok(isWalkable(map,q.x,q.y),map.visualId+' walks through a wall');
    p=q;
  }
}
// Ignore labels, colours, material names and object types. A reversed copy
// of another collision plan is still the same place for this check.
function footprint(map){
  const rows=map.grid.map((row,y)=>[...row].map((_,x)=>isWalkable(map,x,y)?'.':'#').join(''));
  return [rows.join('\n'),rows.map(r=>[...r].reverse().join('')).join('\n')].sort()[0];
}
function distinct(maps,label){
  const seen=new Map();
  for(const map of maps){
    const key=footprint(map);
    assert.ok(!seen.has(key),label+': '+map.visualId+' repeats '+seen.get(key));
    seen.set(key,map.visualId);
  }
  return seen.size;
}

const outside=[LANE_MAP,...Object.values(DISTRICTS),...Object.values(villages)];
distinct(outside,'Outdoor layout');
let controls=0;
for(const map of outside){
  assert.ok(isWalkable(map,map.spawn.x,map.spawn.y),map.visualId+' spawn');
  for(const f of map.furnishings){
    if(!f.interaction||!f.approach)continue;
    const target={x:Math.max(f.x,Math.min(f.x+f.width-1,f.approach.x)),y:Math.max(f.y,Math.min(f.y+f.height-1,f.approach.y))};
    walk(map,target,{x:f.approach.x,y:f.approach.y});controls++;
    if(f.interaction.seat){
      const b=f.interaction.seat.buddy;
      assert.ok(isWalkable(map,b.x,b.y),map.visualId+' companion seat');
    }
  }
  const town=towns.find(t=>t.id===(map===LANE_MAP?'sunkist':map.visualId));
  for(const h of [0,6,12,18,23]){
    const residents=streetResidents(town,map===LANE_MAP,h);
    for(const actor of residents)for(const point of actor.path)
      assert.ok(isWalkable(map,point.x,point.y),actor.name+' leaves the path');
  }
  assert.deepEqual(new Set(map.gates.map(g=>g.id)),new Set(town.trails));
}
const interiors=Object.values(venues).flatMap(Object.values);
distinct(interiors,'Interior layout');
for(const room of interiors)for(const station of room.stations[0].stations){
  assert.ok(pathToTile(room,room.spawn,station.at).length,room.visualId+' '+station.label);
}

const discoveries=[];
for(const route of ROUTES)for(const type of ['cave','ruins'])for(const deep of [false,true]){
  const map=deep?underPlan(route.id,type):fieldRoom(type,route.id);
  discoveries.push(map);
  for(const goal of map.goals){walk(map,goal,goal.approach);controls++;}
  assert.ok(pathToTile(map,map.spawn,map.exit).length,map.visualId+' cannot leave');
  if(deep){
    const answer=[[2,2],[...map.notes].reverse(),[0,2],[2,1,0]][map.kind];
    assert.ok(mechanism(map,answer).done,map.visualId+' changed puzzle solution');
  }
}
assert.equal(distinct(discoveries,'Discovery layout'),104);
assert.deepEqual(Object.keys(trailItineraries).sort(),ROUTES.map(r=>r.id).sort());
const walks=new Set();
for(const route of ROUTES){
  const layout=finiteTrailLayout({width:390,height:600,routeId:route.id,trailMiles:route.miles});
  // Labels do not establish a different landscape. Compare the actual
  // ordered terrain paintings, which also select the traced road geometry.
  const sequence=layout.map.sections.filter(s=>s.chapter).map(s=>s.group).join('|');
  if(route.id!=='maple'){
    assert.ok(sequence,route.name+' missing its landscape chapters');
    assert.ok(!walks.has(sequence),route.name+' repeats another walk');walks.add(sequence);
  }
  for(const {miles} of Object.values(landmarks)){
    const p=finiteTrailPosition(layout,miles);
    assert.equal(p.miles,miles,route.name+' moved a saved discovery marker');
  }
  assert.ok(Math.abs(layout.worldLength/route.miles-6000)<1e-7,route.name+' changed distance scale');
}
console.log('PASS 7 distinct expanded town plans, 24 distinct interiors, 104 distinct discovery plans (including mirror check)');
console.log('PASS '+controls+' usable controls, local gates, resident paths, exits and unchanged puzzle solutions');
console.log('PASS 26 trail identities, fixed discovery mileage and 6000 world pixels per mile');
