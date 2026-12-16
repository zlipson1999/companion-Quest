import assert from 'node:assert/strict';
import { LANE_MAP, BRIDGE_MAP, EAST, LANE_PLACES, community, stroll, frontStep, streetPath } from '../src/data/neighbours.js';
import { isWalkable, interactionFrom, tileAt, triggerForCode } from '../src/data/maps.js';
import { laneReducer,festivalRoute } from '../src/state/laneReducer.js';
import { pathToTile,worldWalkTarget } from '../src/state/worldNavigation.js';
import { fieldRoom, solveFieldRoom } from '../src/data/fieldRooms.js';
import { combatReducer,hallChallenge } from '../src/state/combatReducer.js';
import { ROUTE_ORDER } from '../src/data/routes.js';
import { compositions, scoreFor } from '../src/audio/livingSound.js';
import { freshRelay, advanceRelay, relayWon, validRelay, parseSignal, fires, meeting } from '../src/state/lanternRelay.js';
import { sniffOut, puddleAt } from '../src/state/buddyReducer.js';

const at=(p,q)=>p.x===q.x&&p.y===q.y;
function route(map,from,to){
  const path=streetPath(map,from,to);
  assert.ok(at(from,to)||path.length,map.visualId+' cannot reach '+JSON.stringify(to)+' from '+JSON.stringify(from));
  let p=from;
  for(const step of path){
    assert.equal(Math.abs(p.x-step.x)+Math.abs(p.y-step.y),1);
    assert.ok(isWalkable(map,step.x,step.y)&&!triggerForCode(tileAt(map,step.x,step.y)));
    p=step;
  }
  assert.ok(at(p,to));
}
for(const map of [LANE_MAP, BRIDGE_MAP]){
  assert.equal(map.grid.length,map.rows);
  assert.ok(map.grid.every(line=>line.length===map.cols));
  for(const building of map.buildings.slice(-6,-2)){
    const to=EAST[building.name];
    assert.ok(to);
    route(map,map.spawn,to.approach);
    assert.deepEqual(worldWalkTarget(map,{...building.door,y:building.door.y-2}),building.door);
    const entry=interactionFrom(map,building.door.x,building.door.y,to.approach);
    assert.equal(entry.params.east,building.name);
    assert.ok(LANE_PLACES.some(g=>g.stations.some(st=>st.label===to.label)));
    const r=to.room;
    for(const item of r.furnishings) {
      assert.ok(pathToTile(r,r.spawn,item).length,building.name+' '+item.name);
      assert.equal(isWalkable(r,item.x,item.y),false);
    }
    assert.equal(tileAt(r,r.spawn.x,r.spawn.y+1),'X');
  }
  const lane={moved:true,rescue:'home'};
  for(let hour=0;hour<24;hour++){
    const routes=community(lane,hour);
    for(const track of routes){
      const pos=stroll(track,0);
      route(map,frontStep(track.id),pos);
      for(const other of community(lane,(hour+1)%24)){
        if(other.id===track.id)route(map,pos,stroll(other,0));
      }
    }
  }
  let found=0;
  for(let y=1;y<map.rows-1;y++)for(let x=1;x<map.cols-1;x++){
    if(!isWalkable(map,x,y)||map.grid[y][x]!=='#')continue;
    const path=sniffOut(map,{x,y},{x:x-1,y},[],3,p=>puddleAt(map.grid[p.y][p.x],p.x,p.y));
    if(path.length){const p=path.at(-1);assert.ok(puddleAt(map.grid[p.y][p.x],p.x,p.y));found++;}
  }
  assert.ok(found>50);
}
const initial={meta:{practice:true,sunkistChapter:'free',townTourDone:true},bag:{}};
let state=initial;
for(let id=0;id<4;id++){
  const action={type:'LANE_PLANTER',payload:{id}};
  assert.equal(laneReducer(state,{...action,payload:{id:id+1}}),state);
  state=laneReducer(state,action);
  assert.equal(laneReducer(state,action),state);
}
assert.equal(state.bag.knot,1);
const seasons=new Set();
for (const season of ['spring','summer','autumn','winter']){
  let s=laneReducer({...initial,meta:{...initial.meta,almanac:{season,hour:18}}},{type:'LANE_FESTIVAL'});
  const walk=festivalRoute(s.meta.lane.festival);
  seasons.add(walk.map(l=>l.name).join(','));
  for(const l of walk){
    route(LANE_MAP,LANE_MAP.spawn,l);
    assert.ok([-1,1].some(dx=>tileAt(LANE_MAP,l.x+dx,l.y)==='!'));
    s=laneReducer(s,{type:'LANE_LIGHT',payload:{id:l.name}});
  }
  assert.ok(s.meta.lane.festival.done);
}
assert.equal(seasons.size,4);
console.log('PASS four interiors and window box, both bridges, commutes across all hours, puddles and four seasonal walks');
for (const id of ROUTE_ORDER){
  for(const type of ['cave','ruins']){
    const map=fieldRoom(type,id);
    const view={tunnel:2,runes:['Leaf','Sun','Wave']};
    for (const g of map.goals){
      assert.ok(pathToTile(map,map.spawn,g).length,id+' '+g.interaction.label);
      assert.ok(!isWalkable(map,g.x,g.y));
      const first=solveFieldRoom(map,view,g,[]);
      if(map.cave)assert.equal(!!first.job,g.index===2);
    }
    if(!map.cave){
      let seq=[];
      for(const index of [1,2,0]){
        const hit=solveFieldRoom(map,view,map.goals[index],seq);
        seq=hit.sequence;
        if(!index)assert.equal(hit.value,view.runes.join('/'));
      }
    }
    assert.equal(tileAt(map,map.exit.x,map.exit.y),'X');
  }
}
assert.equal(new Set(Object.keys(compositions).map(id=>scoreFor('trail-'+id,false,false).song.join(''))).size,11);
console.log('PASS '+ROUTE_ORDER.length*2+' entered rooms, seals, exits and 11 distinct regional melodies');
let relay=freshRelay();
for(let i=0;i<2;i++){
  for(const goal of [...fires.slice(i*3,i*3+3),meeting[i]]){
    const q=[relay],seen=new Set();
    let solved=false;
    for(const p of q){
      if(seen.has(p.feet[i]))continue;
      seen.add(p.feet[i]);
      if(p.feet[i]===goal){relay=p;solved=true;break;}
      for(const d of 'udlr')q.push(advanceRelay(p,i,d));
    }
    assert.ok(solved);
  }
}
assert.ok(relayWon(relay)&&validRelay(relay));
assert.equal(advanceRelay(relay,1,'d'),relay);
assert.ok(!validRelay({...relay,feet:[-1,200]}));
assert.throws(()=>parseSignal('invalid','answer'));
console.log('PASS relay board, both players, all six lights, reunion, invalid link and state rejection');

let champ={meta:{practice:true,sunkistChapter:true,townTourDone:true,rowanWins:1},activeIndex:0,party:[{id:'sproutle'}],trails:{progress:{}}};
assert.equal(hallChallenge(champ),null);
champ.meta.rowanWins=2;
for (const [step,pins] of [4,10,18,26].entries()){
  champ.trails.progress=Object.fromEntries(ROUTE_ORDER.slice(0,pins-1).map(id=>[id,{pin:true}]));
  assert.equal(hallChallenge(champ),null);
  champ.trails.progress[ROUTE_ORDER[pins-1]]={pin:true};
  const battle=hallChallenge(champ);
  assert.equal(battle.hall,step+1);
  assert.equal(battle.path,['power','guard','swift',undefined][step]);
  const action={type:'COMBAT_HALL',payload:{hall:battle.hall}};
  champ=combatReducer(champ,action);
  assert.equal(champ.meta.hallWins,step+1);
  assert.equal(combatReducer(champ,action),champ);
}
assert.equal(hallChallenge(champ),null);
console.log('PASS all four post-League opponents, pin gates, duplicate results and final exhibition');

// The turn frame is presentation only. A conversation keeps the same pair
// for both halves of the exchange and varies on a later lap.
import {pivotFace, streetExchange} from '../src/data/streetWalk.js';
assert.equal(pivotFace('right','left'),'down');
assert.equal(pivotFace('up','down'),'right');
assert.equal(pivotFace('left','up'),'up');
const duo=[{id:'nia',x:2,y:21},{id:'beck',x:3,y:21}];
assert.equal(streetExchange(duo,0).target,streetExchange(duo,6).speaker);
assert.notEqual(streetExchange(duo,0).words,streetExchange(duo,28).words);
assert.equal(streetExchange(duo,13),null);
