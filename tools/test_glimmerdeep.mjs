import assert from 'node:assert/strict';
import { CAVERNS, caveBattle, mossStep } from '../src/data/glimmerdeep.js';
import { counters, passageVisit, surveyCount } from '../src/data/passage.js';
import { isWalkable, tileAt, GARDEN_COTTAGE, interactionAt } from '../src/data/maps.js';
import { EAST, MILL_HOUSE, VACANT_MILL } from '../src/data/neighbours.js';
import { pathToTile } from '../src/state/worldNavigation.js';
import { laneReducer } from '../src/state/laneReducer.js';
import { eligibleCompanions } from '../src/state/companionLife.js';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
const steps = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
for (const room of Object.values(CAVERNS)) {
  assert.ok(!room.furnishings.some(f=>f.name==='wild'));
  assert.equal(room.grid.length,room.rows);
  assert.ok(room.grid.every(r=>r.length===room.cols));
  assert.ok(isWalkable(room,room.spawn.x,room.spawn.y));
  for (const from of [room.spawn,room.fromNorth]) {
    for(const to of room.furnishings) {
      const path=pathToTile(room,from,to);
      assert.ok(path.length,room.title+' '+to.name);
      let {x,y}=from;
      for(const dir of path.slice(0,-1)) {
        const [dx,dy]=steps[dir]; x+=dx; y+=dy;
        assert.ok(isWalkable(room,x,y));
        assert.notEqual(tileAt(room,x,y),'X');
        if (['arch','bell'].includes(to.name)) assert.notEqual(tileAt(room,x,y),',',room.title+' '+to.name);
      }
    }
  }
  for (const k of room.pool||[]) {
    const battle=caveBattle(room,k);
    assert.ok(battle.hp>0 && battle.isCompanion && battle.catchRate>0);
    assert.deepEqual(eligibleCompanions([k],{}),[k],'no gated creature in the free pool');
  }
}
for(let y=9;y<=13;y++) for(let x=0;x<25;x++)
  assert.equal(isWalkable(CAVERNS.mirror,x,y),[6,18].includes(x),'only the two bridges span the lake');
assert.deepEqual(Object.keys(CAVERNS),['lantern','mirror','windrise']);
assert.equal(CAVERNS.windrise.after,'alder','The final cavern opens directly into Alder Reach');
assert.equal(mossStep({footsteps:37},'.',false,()=>1).encounter,true);
assert.ok(!mossStep({footsteps:37},'.',true,()=>0).encounter);
let meter={quiet:0,rustle:0};
assert.equal(mossStep(meter,',',true).rustle,0);
for(let i=0;i<4;i++) { meter=mossStep(meter,',',false,()=>1); assert.ok(!meter.encounter); }
meter=mossStep(meter,',',false,()=>1);
assert.equal(meter.encounter,true);
for(let i=0;i<8;i++) {meter=mossStep(meter,',',false,()=>0); assert.ok(!meter.encounter);}
const act=(s,id)=>laneReducer(s,{type:'LANE_PASSAGE',payload:{id}});
let state={...FRESH,meta:{...FRESH.meta,practice:true,sunkistChapter:'free',townTourDone:true},bag:{}};
for (const key of Object.keys(counters)) {
  const maps=key==='mill'?[MILL_HOUSE,VACANT_MILL]:key==='cottage'?[GARDEN_COTTAGE]:[EAST[key].room,EAST[key].planted];
  for(const map of maps) {
    const target=map.furnishings.find(f=>interactionAt(map,f.x,f.y)?.passage===key);
    assert.ok(target && pathToTile(map,map.spawn,target).length,key+' has an accessible service');
  }
  assert.equal(act(FRESH,key),FRESH);
}
assert.equal(act(state,'postbox'),state);
assert.equal(act(state,'leagueHall'),state);
for(const key of ['pottingShed','workshop','mill','caravan','cottage','lantern','mirror','windrise','cache','leagueHall','cross','postbox','leave']) {
  const next=act(state,key);
  assert.notEqual(next,state,key);
  state=next;
  assert.equal(act(state,key),state,'No duplicate reward for '+key);
}
assert.equal(act(state,'caravan'),state);
assert.deepEqual(state.bag,{knot:2,charm:1,water:1});
const saved=hydrateSave(JSON.parse(JSON.stringify(state)));
assert.deepEqual(saved.meta.lane.passage,state.meta.lane.passage);
assert.equal(surveyCount(saved.meta.lane.passage),3);
assert.ok(saved.meta.lane.passage.badge && !saved.meta.lane.passage.mint);
assert.ok(passageVisit(saved.meta.lane.passage,'caravan','next-day').changes.letter);
assert.deepEqual(state.history,FRESH.history);
assert.deepEqual(state.stats,FRESH.stats);
console.log('PASS Glimmerdeep routes, battles, moss, dry paths, all six counter services, daily mail, survey, save and reward guards');
