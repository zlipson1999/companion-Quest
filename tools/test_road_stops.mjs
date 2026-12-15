import assert from 'node:assert/strict';
import { FRESH, hydrateSave } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState, resumeChapter } from '../src/state/sunkistReview.js';
import { livingJourney } from '../src/state/livingJourney.js';
import { awardPin, ROUTE_ORDER, setActiveTrail, getRoute } from '../src/data/routes.js';
import { towns, localTrail, taxiPlan, whereabouts, roadOpen, reachableScreen, crossing, townChallenge } from '../src/data/travel.js';

const seed=episodeState(FRESH,createPracticeSave(FRESH,FRESH.meta.lastPlayedDate),'free');
let s=hydrateSave(seed);
const core=(state,a)=>a.type==='SET_TRAIL' ? {...state,trails:setActiveTrail(state.trails,a.payload.routeId)} : state;
const act=(what,id)=>livingJourney(s,{type:'TRAVEL_'+what,payload:{id}},core);
const here=()=>whereabouts(s).town.id;
const step=id=>{ const before=s; s=act('STEP',id); assert.notEqual(s,before,id); };
const pin=id=>{ assert.ok(localTrail(s,id)); s={...s,trails:awardPin(s.trails,id).trails}; };
const reload=()=>{s=hydrateSave(JSON.parse(JSON.stringify(s)));};
const sameStats=()=>{assert.deepEqual(s.stats,seed.stats);assert.equal(s.credits,seed.credits);};
const set=id=>livingJourney(s,{type:'SET_TRAIL',payload:{routeId:id}},core);
const backToSave=()=>livingJourney(s,{type:'TRAVEL_TAXI',payload:{resume:true}},core);
assert.deepEqual(towns.flatMap(t=>t.trails),ROUTE_ORDER);
assert.equal(towns.length,7);
assert.equal(act('ROAD','pinecross'),s);
assert.equal(act('STEP','alder'),s);
assert.equal(taxiPlan(s,'alder'),null);
assert.equal(taxiPlan(s,'constructor'),null);
assert.equal(act('TAXI','pinecross'),s);
assert.equal(set('cairn'),s);
assert.equal(backToSave(),s);
assert.equal(here(),'sunkist');
const west=s;
for(const id of crossing.slice(1,-1)) {
  step(id);reload();
  assert.equal(resumeChapter(s),id==='tunnel'?'tunnel':'caverns');
  assert.equal(taxiPlan(s,'sunkist'),null);
  for(const action of ['SAVE','ROAD','TAXI']) assert.equal(act(action,'sunkist'),s);
  for(const screen of ['hub','gym','station','route','cottage','rest','homestead']) assert.equal(reachableScreen(s,screen),resumeChapter(s));
}
step('alder');reload();
assert.equal(here(),'alder');
assert.ok(!localTrail(s,'saltglass'));
assert.equal(reachableScreen(s,'route'),'caverns');
assert.equal(reachableScreen(s,'hub'),'caverns');
assert.equal(taxiPlan(s,'sunkist').stop.id,'alder');
s=act('SAVE');s=act('TAXI','sunkist');
assert.equal(here(),'alder');
for (const id of crossing.slice(0,-1).reverse()) step(id);
assert.equal(here(),'sunkist');
assert.equal(backToSave().meta.travel.town,'sunkist');
sameStats();
s=west;
let previousLevel=0;
for (const t of towns) {
  if (t.id==='alder') {
    assert.equal(act('ROAD',t.id),s);
    assert.equal(act('TAXI',t.id),s);
    s=act('TAXI','sunkist');
    for (const id of crossing.slice(1)) step(id);
  } else if (t.tier) {
    assert.equal(act('TAXI',t.id),s);
    assert.ok(roadOpen(s,t.id));
    s=act('ROAD',t.id);
  }
  reload();
  assert.equal(here(),t.id);
  assert.equal(resumeChapter(s),t.id==='alder'?'caverns':t.tier?'station':'hub');
  assert.equal(s.trails.activeId,t.trails[0]);
  if (t.tier) assert.equal(set('maple'),s);
  for (const id of t.trails) {
    assert.ok(localTrail(s,id));
    s=set(id);
    assert.equal(s.trails.activeId,id);
    const level=townChallenge(id);
    assert.equal(level.extraReps,t.tier);
    assert.ok(level.level>previousLevel);
    previousLevel=level.level;
    assert.equal(townChallenge(id,getRoute(id).miles).level,level.level+2);
    pin(id);
  }
  sameStats();
}
s=act('SAVE');reload();
assert.deepEqual(whereabouts(s).saved,{town:'ringhaven',trail:'deephorizon'});
assert.equal(act('ROAD','alder'),s);
assert.equal(taxiPlan(s,'pinecross').stop.id,'alder');
s=act('TAXI','sunkist');
assert.equal(here(),'alder');
assert.equal(reachableScreen(s,'gym'),'caverns');
for (const id of crossing.slice(0,-1).reverse()) step(id);
s=act('TAXI','pinecross');
assert.equal(here(),'pinecross');
s=backToSave();assert.equal(here(),'sunkist');
for (const id of crossing.slice(1)) step(id);
s=backToSave();reload();
assert.equal(here(),'ringhaven');
assert.equal(s.trails.activeId,'deephorizon');
assert.equal(reachableScreen(s,'hub'),'station');
assert.equal(reachableScreen(s,'route'),'route');
assert.equal(Object.keys(whereabouts(s).visited).length,7);
sameStats();
s={...west,meta:{...west.meta,lane:{passage:{crossed:true}}}};
assert.equal(taxiPlan(s,'alder').stop.id,'sunkist');
s={...west,meta:{...west.meta,townTourDone:false}};
assert.equal(act('STEP','tunnel'),s);
s=FRESH;
assert.equal(act('SAVE'),s);
assert.equal(act('ROAD','pinecross'),s);
assert.equal(reachableScreen(s,'gym'),'gym');
console.log('PASS all 26 trail gates, 7 towns, return point, road transfers, underground restrictions, saves and isolated preview');
