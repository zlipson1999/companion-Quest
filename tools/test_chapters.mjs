import assert from 'node:assert/strict';
import { vaultMap,mineAction,balanced,shove,formations,cavernEncounter,CAVERNS,minePass } from '../src/data/glimmerdeep.js';
import { pathToTile } from '../src/state/worldNavigation.js';
import { hydrateSave,FRESH } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { taxiPlan } from '../src/data/travel.js';
const start=episodeState(FRESH,createPracticeSave(FRESH,FRESH.meta.lastPlayedDate),'free');
let state={...start,meta:{...start.meta,travel:{town:'sunkist',chamber:'lantern'},lane:{passage:{crossed:true}}}};
const act=(type,payload)=>{state=mineAction(state,{type:'MINE_'+type,payload});};
const getBook=()=>state.meta.lane.passage;
act('DOOR');assert.equal(state.meta.travel.chamber,'vault');assert.equal(taxiPlan(state,'sunkist'),null);
const map=vaultMap(getBook());
assert.equal(map.grid.length,25); for(const f of map.furnishings)assert.ok(pathToTile(map,map.spawn,f).length,f.name);
act('CLEAR',{id:'dolmenhold'});assert.ok(!getBook().guardian);
act('PUSH',{x:8,y:14,dx:-1,dy:0});act('RESET');
for(const x of [8,16])for(let y=14;y>10;y--){
  assert.ok(pathToTile(vaultMap(getBook()),map.spawn,{x,y:y+1}).length);
  act('PUSH',{x,y,dx:0,dy:-1});state=hydrateSave(JSON.parse(JSON.stringify(state)));
}
assert.ok(balanced(getBook()));assert.ok(!shove(getBook(),{x:8,y:10,dx:0,dy:-1}));
act('CLEAR',{id:'dolmenhold'});assert.ok(minePass(getBook()));act('DOOR');act('LIFT');
assert.equal(state.meta.travel.chamber,'windrise');act('LIFT');assert.equal(state.meta.travel.chamber,'lantern');
for(const id of Object.keys(formations)){
 const r=cavernEncounter(CAVERNS[id],null,()=>0);assert.ok(r.isCompanion && r.strain && r.homeChamber===id && r.hp>0);
}
console.log('V17 · Secret vault, weighted plates, crank, guardian, two-way lift and three rare strains pass');
import {DISTRICTS,districtAction,waterfrontBattle} from '../src/data/districts.js';
import {isWalkable} from '../src/data/maps.js';
for(const [id,town] of Object.entries(DISTRICTS)){
  assert.equal(isWalkable(town,town.spawn.x,town.spawn.y),true);
  for(const station of town.stations[0].stations){
    assert.ok(pathToTile(town,town.spawn,station.at).length,station.label);
    assert.ok(isWalkable(town,station.approach.x,station.approach.y),station.label);
    assert.ok(pathToTile(town,town.spawn,station.approach).length,station.label);
  }
  let s={...start,meta:{...start.meta,travel:{town:id}}};
  const townAct=(key,payload)=>s=districtAction(s,{type:'TOWN_'+key,payload});
  const before=s;townAct('SIGNAL');townAct('TRADE',{item:'knot'});assert.equal(before,s);
  if(id==='alder'){townAct('CATCH');townAct('RESEARCH');}
  else{townAct('TIMBER');townAct('REPAIR');}
  townAct('SIGNAL');const done=s;townAct('SIGNAL');assert.equal(done,s);
  assert.equal(s.meta.districts[id].tokens,4);
  townAct('TRADE',{item:'knot'});assert.equal(s.bag.knot,before.bag.knot+1);
  assert.ok(waterfrontBattle(id,true).isCompanion);
}
console.log('V18 · All town doors, travel stops, token trades, signals, regional encounters and replay protection pass');
import {gaitOf,attraction,workoutMood,bondArts} from '../src/data/bondArts.js';
import {TEMPERAMENTS} from '../src/state/buddyReducer.js';
import {getCreature,WILD_COMPANION_IDS} from '../src/data/creatures.js';
const gaits=new Set(WILD_COMPANION_IDS.map(id=>gaitOf({id,creature:getCreature(id)}).key));
assert.ok(gaits.size>=5);
for(const t of TEMPERAMENTS)assert.ok(workoutMood(t,'hiit').line);
assert.equal(bondArts({bond:14}).shield,0);
assert.equal(bondArts({bond:15}).shield,3);
assert.equal(bondArts({bond:35}).strike,5);
assert.equal(bondArts({bond:60}).friend,.08);
assert.equal(bondArts({bond:100},false).friend,0);
assert.equal(attraction({furnishings:[{x:3,y:2,name:'sofaBack'}]},{x:3,y:3},TEMPERAMENTS[2]).pose,'sleep');
console.log('V19 · Gaits, preferences, furniture, bond thresholds and practice protection pass');
import {GYM_MOVES} from '../src/data/gymMoves.js';
import {leaders,choreography,duelResult,trainerBattle,forecast} from '../src/data/duels.js';
const effects=GYM_MOVES.map(m=>choreography(m,'coast'));
assert.equal(new Set(effects.map(e=>e.seed)).size, GYM_MOVES.length);
assert.ok(effects.every(e=>e.tint && e.shape && e.field==='spray'));
for(const [id,leader] of Object.entries(leaders)){
  let s={...start,meta:{...start.meta,travel:{town:id}}};
  const battle=trainerBattle(id),payload={id,foe:leader.id};
  assert.ok(getCreature(leader.id).sprite && battle.trainerBattle);
  assert.deepEqual(forecast(battle,0),forecast(battle,3));
  assert.equal(duelResult(s,{type:'DUEL_LOSE',payload}),s);
  s=duelResult(s,{type:'DUEL_WIN',payload});
  assert.equal(s.meta.seals[id],leader.pin);
  assert.equal(duelResult(s,{type:'DUEL_WIN',payload}),s);
}
console.log('V20 · '+effects.length+' workout techniques, leader patterns and seal checks pass');
import {chorus,chapters,chorusAction,challenger,migrant} from '../src/data/chorus.js';
let story=start;
for(const [step,chapter] of chapters.entries()){
  const {host,leader,id}=chapter;
  const action=(key,data)=>story=chorusAction(story,{type:'STORY_'+key,payload:{id,...data}});
  const pre=story;
  if(step)assert.equal(action('READ'),pre);
  story={...story,meta:{...story.meta,travel:{town:host.id}}};
  const initial=story;
  assert.equal(action('WIN',{foe:leader.id}),initial);
  assert.equal(action('TRACK'),initial);
  assert.equal(migrant(story,'2026-12-01'),null);
  action('READ');
  const encounter=migrant(story,'2026-12-01');
  assert.ok(encounter.isCompanion && encounter.hp && encounter.from==='story');
  assert.equal(encounter.creatureId,chapter.visitor);
  action('TRACK');
  if(step)assert.equal(chorus(story).ready,false);
  if(step===6){
    const old=story;assert.equal(action('REPLY',{notes:'SSL'}),old);
    action('REPLY',{notes:'LSS'});
  }
  assert.ok(challenger(chapter).duel===id && getCreature(leader.id).sprite);
  story={...story,trails:{...story.trails,progress:{[host.trails[0]]:{pin:true}}},
    meta:{...story.meta,seals:{[host.id]:'seal'},districts:{[host.id]:{whistle:true,light:true}}}};
  assert.ok(chorus(story).ready);
  const ready=story;
  assert.equal(action('WIN',{foe:'wrong'}),ready);
  action('WIN',{foe:leader.id});
  const cleared=story;
  assert.equal(action('WIN',{foe:leader.id}),cleared);
  assert.equal(chorus(hydrateSave(story)).step,step+1);
}
assert.equal(chorusAction(story,{type:'STORY_HOME'}),story);
story=chorusAction({...story,meta:{...story.meta,travel:{town:'sunkist'}}},{type:'STORY_HOME'});
assert.ok(story.meta.chorus.home);
assert.notEqual(migrant(story,'2026-12-10').creatureId,migrant(story,'2026-12-11').creatureId);
console.log('V21 · Seven scenes, all challengers, wrong towns, gates, reloads, signal answer, homecoming and migrating visitors pass');
import {paintedTile,onCamera,pixelFinish,objectShadow} from '../src/data/artDirection.js';
for(const [width,height] of [[375,796],[844,390],[1366,768],[1920,1080],[3440,1440]]){
  for(const district of [false,true]){
    const tile=paintedTile({width,height},district);
    assert.ok(Number.isInteger(tile)&&tile*(district?35:25)>=Math.max(width,height));
    assert.ok(objectShadow(tile,tile,tile).top<tile);
  }
}
assert.equal(pixelFinish('web').imageRendering,'pixelated');
const clip={left:1,top:1,right:10,bottom:10};
assert.ok(!onCamera({x:50,y:8},clip)&&onCamera({x:10,y:8},clip)&&onCamera({x:80,y:8,id:'rowan'},clip));
console.log('V22 · Camera bounds, pixel sampling, prop grounding and resident visibility pass');
