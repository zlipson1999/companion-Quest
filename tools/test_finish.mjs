import assert from 'node:assert/strict';
import {villages,localShift,villageLife} from '../src/data/roadVillages.js';
import {venues} from '../src/data/districtRooms.js';
import {DISTRICTS} from '../src/data/districts.js';
import {LANE_MAP,BRIDGE_MAP,LANE_PLACES} from '../src/data/neighbours.js';
import {isWalkable,interactionAt,interactionFrom,tileAt} from '../src/data/maps.js';
import {pathToTile,tileForWorldPress,worldWalkTarget} from '../src/state/worldNavigation.js';
import {eyelines} from '../src/data/eyelines.js';
import { readCharacterArt } from './read-character-art.mjs';
const {illustratedArtFor:fieldArtFor}=readCharacterArt();
assert.equal(Object.keys(eyelines).length,177);
for(const [k,[color,y,r,...eyes]] of Object.entries(eyelines)){
  const special=['power','guard','swift'].includes(k);
  const {frame:[,,w,h]}=fieldArtFor(special?'monolithound':k,{growthPath:special?k:null});
  assert.ok(color.startsWith('#')&&r>0&&y<h&&eyes.every(x=>x>0&&x<w),k);
}
for(const [name,list] of Object.entries(venues)){
  assert.equal(Object.keys(list).length,4,name);
  for(const room of Object.values(list)){
    assert.ok(isWalkable(room,5,9)&&isWalkable(room,5,10));
    assert.ok(room.furnishings.some(f=>f.interaction.kind===room.venue));
    for(const f of room.furnishings.filter(f=>f.interaction.seat)){
      const {buddy}=f.interaction.seat;
      assert.ok(isWalkable(room,buddy.x,buddy.y),room.visualId);
      assert.ok(pathToTile(room,room.spawn,f.approach).length);
      assert.equal(interactionFrom(room,f.x+1,f.y+f.height-1,f.approach),f.interaction);
    }
    for(const {label,at,approach} of room.stations[0].stations.slice(0,-1)){
      const msg=room.label+' '+label;
      assert.ok(isWalkable(room,approach.x,approach.y),msg);
      assert.ok(interactionAt(room,at.x,at.y),msg);
      assert.ok(pathToTile(room,room.spawn,at).length,msg);
    }
  }
}
console.log('PASS 177 face rigs and station paths in 24 interiors');
// Check the artwork and the last step separately. A path that merely gets
// near a wall must never activate a door at the side of the wall.
const stepDelta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function checkLanding(map,start,f){
  const buddy=f.interaction.seat?.buddy;
  if(buddy){
    assert.ok(isWalkable(map,buddy.x,buddy.y),f.name+' needs a safe spot for the companion');
    assert.ok(buddy.x!==f.approach.x||buddy.y!==f.approach.y,f.name+' must leave room to stand');
  }
  const directions=pathToTile(map,start,{x:f.x,y:f.y});
  const bump=directions.pop();
  let {x,y}=start;
  for(const dir of directions){
    const [dx,dy]=stepDelta[dir];
    x+=dx;y+=dy;
    assert.ok(isWalkable(map,x,y));
  }
  assert.deepEqual({x,y},{x:f.approach.x,y:f.approach.y},f.name);
  const [dx,dy]=stepDelta[bump];
  assert.equal(interactionFrom(map,x+dx,y+dy,{x,y}),f.interaction);
  assert.equal(interactionFrom(map,x+dx,y+dy,{x:x+1,y}),null);
}
const targetsInArt={
  alder:[[626,669,'bench'],[230,625,'market'],[656,324,'inn'],[270,298,'gym'],[1075,285,'research'],[1054,660,'beacon']],
  pinecross:[[584,690,'bench'],[895,345,'lumber'],[1035,340,'mill'],[241,655,'market'],[962,650,'signal'],[226,298,'lodge']]
};
for(const [id,map] of Object.entries(DISTRICTS)){
  assert.deepEqual(Object.keys(venues[id]).sort(),map.furnishings.filter(f=>f.interaction.inside).map(f=>f.name).sort());
  for(const f of map.furnishings) {
    checkLanding(map,map.spawn,f);
    if(f.interaction.seat)assert.ok(!f.interaction.inside&&!f.interaction.screen);
  }
  for(const [x,y,kind] of targetsInArt[id]){
    for(const side of [630,1254,2016]){
      const hit=tileForWorldPress({nativeEvent:{locationX:x*side/1254,locationY:y*side/1254}},{...map,tileSize:side/map.panorama.cols});
      const target=worldWalkTarget(map,hit);
      assert.equal(interactionAt(map,target.x,target.y)?.kind,kind,id+' '+x+','+y);
    }
  }
}
for(const map of [LANE_MAP,BRIDGE_MAP]){
  const seats=map.furnishings.filter(f=>f.code==='+');
  assert.equal(seats.length,4);
  assert.equal(interactionAt(map,8,17).seat.facing,'left','Look over the pond');
  assert.equal(interactionAt(map,17,19).seat.facing,'up','Look toward the fountain');
  for(const f of seats){
    assert.ok(LANE_PLACES.some(group=>group.stations.some(s=>
      s.at.x>=f.x&&s.at.x<f.x+f.width&&s.at.y>=f.y&&s.at.y<f.y+f.height)));
    assert.ok(f.interaction.seat&&!f.interaction.screen);
    checkLanding(map,map.anchors.fromHouse,f);
    for(let x=f.x;x<f.x+f.width;x++){
      assert.equal(isWalkable(map,x,f.y),false);
      assert.deepEqual(worldWalkTarget(map,{x,y:f.y}),{x,y:f.y});
      assert.equal(interactionAt(map,x,f.y).kind,'bench');
    }
  }
  // Flood only the cobbles, not the grass. Both sides of the lane and every
  // front step should remain connected even before the pond bridge opens.
  const queue=[[5,10]],road=new Set(['5,10']);
  for(const [x,y] of queue)for(const [dx,dy] of Object.values(stepDelta)){
    const next=[x+dx,y+dy];
    if(tileAt(map,...next)!=='#'||road.has(next.join()))continue;
    road.add(next.join());queue.push(next);
  }
  for(const {door} of map.buildings)if(door)assert.ok(road.has([door.x,door.y+1].join()),JSON.stringify(door));
}
console.log('PASS six western outdoor seats, stall and lumber taps, door approaches, and paved routes from home');
import {scripts} from '../src/data/moveScripts.js';
import {choreography,motionPath,leaders,duelStats} from '../src/data/duels.js';
import {chapters} from '../src/data/chorus.js';
import {GYM_MOVES} from '../src/data/gymMoves.js';
import {TRAIL_MANUALS,learnedMovesFor} from '../src/data/battleMoves.js';
import {WILD_COMPANION_IDS} from '../src/data/creatures.js';
for(const id of WILD_COMPANION_IDS){
  for(const move of learnedMovesFor({id,level:55,taughtMoves:TRAIL_MANUALS.map(t=>t.move.id)}))assert.ok(scripts[move.id],move.id);
}
assert.ok(GYM_MOVES.every(m=>scripts[m.id]));
for(const id of Object.keys(scripts)){
  const fx=choreography({id});
  for(let i=0;i<3;i++)assert.deepEqual(motionPath(fx,i).at(-1),[1,0]);
}
for(const {level,hp,name} of [...Object.values(leaders),...chapters.map(c=>c.leader)]){
 const foe=duelStats(level,hp),hits=Math.ceil(foe.hp/(18+2*(level-1)));
 assert.ok(hits>=3&&hits<=5,name+' '+hits);
}
console.log('PASS '+Object.keys(scripts).length+' combat scripts and all 9 leader/rival curves');
import {ROUTE_ORDER} from '../src/data/routes.js';
import {underPlan,mechanism} from '../src/data/underways.js';
const layouts=new Set();
for(const id of ROUTE_ORDER)for(const type of ['cave','ruins']){
 const p=underPlan(id,type);layouts.add(p.grid.join(''));
 for(const goal of p.goals)assert.ok(pathToTile(p,p.spawn,goal).length);
 const seq=[[2,2],[...p.notes].reverse(),[0,2],[2,1,0]][p.kind];
 assert.ok(mechanism(p,seq).done);
 assert.equal(mechanism(p,seq.concat(1)),null);
}
assert.equal(layouts.size,52);
console.log('PASS 52 unique hidden galleries and four puzzle rules');
import {scoreFor,compositions} from '../src/audio/livingSound.js';
import {phraseAt,tunes} from '../src/audio/arrangements.js';
import {towns} from '../src/data/travel.js';
import {streetResidents,streetStep,yieldSpace,sameSpot} from '../src/data/streetLife.js';

const neighbours=new Set();
for(const town of towns){
  const street=town.id==='sunkist'?LANE_MAP:DISTRICTS[town.id]||villages[town.id];
  for(const f of street.furnishings){
    if(!f.interaction||!f.approach)continue;
    checkLanding(street,street.spawn,f);
    if(f.name==='trailGate'){
      const {x,y}=worldWalkTarget(street,{x:f.x,y:f.y-2});
      assert.deepEqual({x,y},{x:f.approach.x,y:f.y});
      assert.equal(interactionAt(street,x,y).id,f.interaction.id);
    }
  }
  for(const map of [street]){
    const walkers=h=>streetResidents(town,town.id==='sunkist',h);
    for(const a of walkers(0)){
      neighbours.add(a.name);
      assert.ok(a.call && a.words && a.role);
      for(const p of a.path)assert.ok(isWalkable(map,p.x,p.y),a.name+' '+JSON.stringify(p));
    }
    for(let h=0;h<24;h++){
      let actors=walkers(h);
      for(let beat=0;beat<50;beat++){
        const next=streetStep(actors,map.spawn,beat<3?actors[0].id:null,beat);
        if(beat<3)assert.deepEqual(next[0],actors[0]);
        assert.equal(new Set(next.map(a=>a.x+','+a.y)).size,actors.length);
        next.forEach((a,i)=>{
          const b=actors[i];
          assert.ok(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<=1);
        });
        actors=next;
      }
    }
    const [a]=walkers(0);
    const from=a.path[a.step===0?1:a.step-1];
    let swapped=yieldSpace([a],from,a);
    assert.ok(sameSpot(swapped[0],from));
    for(let i=0;i<3;i++)swapped=streetStep(swapped,a,null,i);
    assert.ok(!sameSpot(swapped[0],a));
    assert.ok(sameSpot(streetStep(swapped,{x:-1,y:-1},null,4)[0],a));
  }
}
assert.equal(neighbours.size,57);
console.log('PASS 57 neighbours, 24 starting hours, 7 expanded towns, 26 direct trailheads, benches and return paths');
import {errand,errandAction} from '../src/data/errands.js';
import {FRESH,hydrateSave} from '../src/state/hydrate.js';
import {createPracticeSave} from '../src/state/practice.js';
import {episodeState} from '../src/state/sunkistReview.js';
import {acceptFix} from '../src/state/gpsFix.js';
import {receiveTrades} from '../src/state/receiveTrades.js';
for(const key of [...Object.keys(tunes),...Object.keys(compositions).map(id=>'trail-'+id),'battle']){
  for(const night of [true,false]){
    const score=scoreFor(key,night,false);
    const parts=new Set();
    for(let i=0;i<512;i++){
      const frame=phraseAt(score,i);
      parts.add(frame.name);
      assert.ok([frame.note,frame.chord,...frame.pad,frame.reply??0].every(Number.isFinite),key+i);
    }
    assert.equal(parts.size,8);
    assert.deepEqual(phraseAt(score,512),phraseAt(score,0));
  }
}
const start=episodeState(FRESH,createPracticeSave(FRESH,FRESH.meta.lastPlayedDate),'free');
for(const town of towns){
  const id=town.id;
  const original={...start,meta:{...start.meta,travel:{town:id}}};
  assert.equal(errand(original).id,id);
  assert.equal(errandAction(original,{type:'ERRAND_START',payload:{id:'nowhere'}}),original);
  const s=errandAction(original,{type:'ERRAND_START',payload:{id}});
  const ready={...s,trails:{...s.trails,progress:{maple:{miles:1}}},meta:{...s.meta,chorus:{home:true},
    wilderness:{routes:{[town.trails[0]]:{cave:true,photo:true,tent:true}}},
    districts:{pinecross:{gear:true},alder:{light:true,landings:1}}}};
  assert.ok(errand(ready).ready,id);
  for(const answer of [0,1]){
    const action={type:'ERRAND_END',payload:{id,answer}};
    const end=hydrateSave(JSON.parse(JSON.stringify(errandAction(ready,action))));
    assert.equal(end.credits,s.credits+8);
    assert.equal(errand(end).ending,errand(ready).options[answer][1]);
    assert.equal(errandAction(end,action),end);
  }
}
console.log('PASS music loops and 14 persistent town endings');
const fix=(x,t,accuracy=4)=>({timestamp:t,coords:{latitude:0,longitude:x/111194.9266,accuracy}});
let anchor=null,total=0;
for(let i=0;i<=200;i++){
  const step=acceptFix(anchor,fix(i*5,i*3000));
  anchor=step.anchor;total+=step.meters;
}
assert.ok(Math.abs(total-1000)<.01);
for(const sample of [fix(1001,602000),fix(1005,595000),fix(1400,602000),fix(1100,655000),
  fix(1020,605000,80),fix(NaN,605000),fix(1012,605000,null),null])assert.equal(acceptFix(anchor,sample).meters,0);
const lost=acceptFix(anchor,fix(1005,605000,99));
assert.equal(acceptFix(lost.anchor,fix(1200,607000)).meters,0);
const base={...FRESH,started:true,party:[{id:'emberkit'},{id:'pebblepup'}],activeIndex:0};
const slip=[{rev:1,index:1,sent:'pebblepup',received:{id:'dewbble',xp:5}}];
const paid=receiveTrades(base,slip);
assert.equal(paid.party[1].id,'dewbble');
assert.equal(receiveTrades(paid,slip),paid);
assert.equal(receiveTrades({...base,activeIndex:1},slip).party,base.party);
assert.equal(receiveTrades(start,slip),start);
console.log('PASS synthetic kilometre, loss of signal, noise, skipped timestamps and delivery replay');
for(const [id,map] of Object.entries(villages)){
  for(const f of map.furnishings){
    checkLanding(map,map.spawn,f);
    assert.equal(!!venues[id][f.interaction.kind],!!f.interaction.inside);
    if(f.interaction.seat)assert.equal(tileAt(map,f.x,f.y),"+");
  }
  for(const {door} of map.buildings)assert.equal(tileAt(map,door.x,door.y+1),"#");
  for(const {at,approach,label} of map.stations[0].stations){
    assert.ok(isWalkable(map,approach.x,approach.y),label);
    assert.ok(pathToTile(map,map.spawn,at).length,label);
    assert.ok(interactionAt(map,at.x,at.y),label);
  }
  const state={...start,meta:{...start.meta,travel:{town:id}}};
  assert.equal(localShift(state,{payload:{id,input:[]}}),state);
  const action={payload:{id,input:villageLife[id].answer}};
  const shifted=localShift(state,action);
  assert.notEqual(shifted,state);
  assert.equal(localShift(shifted,action),shifted);
}
console.log('PASS four regional streets, daily tasks, service doors and exits');

import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {getCreature,familyChain} from '../src/data/creatures.js';
const exchange=JSON.parse(readFileSync(new URL('../server/tradeSpecies.json',import.meta.url),'utf8'));
assert.deepEqual(exchange,Object.fromEntries(WILD_COMPANION_IDS.flatMap(id=>familyChain(id).map(k=>[k,[id,getCreature(k).baseHp]]))));
console.log('PASS every transferable form matches the game catalog');

// One continuous, simulated save, with no pre-granted towns, pins or story wins.
// Simulate the results of workouts and duels, then exercise their real gates.
import dispatch from './campaign-reducer.mjs';
import {resumeChapter} from '../src/state/sunkistReview.js';
import {morningWalk} from '../src/state/homeWalk.js';
import {SUNKIST_TOUR} from '../src/data/laneRoutine.js';
import {rowanSparFor,sparDamage} from '../src/data/rowanSpar.js';
import {rowanRematch,hallChallenge,completedTrails} from '../src/state/combatReducer.js';
import {survey} from '../src/state/wildernessReducer.js';
import {getRoute,wardenBattle,isTrailUnlocked,trailReady} from '../src/data/routes.js';
import {crossing,whereabouts,localTrail,reachableScreen} from '../src/data/travel.js';
import {chorus} from '../src/data/chorus.js';
let journey=hydrateSave(episodeState(FRESH,createPracticeSave(FRESH,FRESH.meta.lastPlayedDate),'gym'));
// The optional browser run branches off a real first morning. It uses
// fresh, isolated browser contexts. Nothing is exported by default.
const fixtures=process.env.CQ_PRACTICE_FIXTURES;
function sample(name,data=journey) {
  if(fixtures)writeFileSync(join(fixtures,name+'.json'),JSON.stringify(data),{flag:'wx'});
}
const manifest=towns.map(t=>({
  id:t.id, tier:t.tier, name:t.name,
  rooms:Object.values(venues[t.id] || {}).map(r=>r.label),
  routes:t.trails.map(id=>({id,name:getRoute(id).name})),
}));
let activeChapter='gym';
let checkpoints=0;
function doAction(type,payload){
  const next=dispatch(journey,{type,payload});
  assert.notEqual(next,journey,type+' '+JSON.stringify(payload));
  journey=hydrateSave(JSON.parse(JSON.stringify(next)));
  checkpoints++;
  assert.equal(journey.meta.practice,true);
  assert.equal(journey.meta.sunkistChapter,activeChapter);
}
assert.equal(resumeChapter(journey),'gym');
assert.equal(completedTrails(journey),0);
const spar=rowanSparFor(true);
assert.equal(spar.targetId,'cairnhound');
let resolve=spar.hp;
for(let turn=0;turn<3;turn++)resolve-=sparDamage(18,resolve,spar.stoneGuard);
assert.equal(resolve,spar.hp-18);
doAction('LOSE_BATTLE',{targetId:spar.targetId});
doAction('MARK_META',{sparDone:true});
doAction('HEAL_FULL');
assert.equal(resumeChapter(journey),'rest');
const morning=morningWalk('Sproutle',false);
assert.equal(morning[0].player.inBed,true);
for (const [i,stop] of morning.entries())if(stop.lines){
  doAction('MARK_META',{sunkistHomeStop:i});
  assert.equal(resumeChapter(journey),'rest');
  assert.deepEqual(morningWalk('Sproutle',false)[journey.meta.sunkistHomeStop],stop);
}
assert.equal(morning.at(-1).floor,'downstairs');
doAction('MARK_META',{homeTourDone:true,sunkistHomeStop:null,sunkistAtDoor:true});
assert.equal(resumeChapter(journey),'rest');
doAction('MARK_META',{sunkistAtDoor:false});
assert.equal(resumeChapter(journey),'hub');
assert.equal(SUNKIST_TOUR[0].actors[1].id,spar.targetId);
assert.ok(SUNKIST_TOUR.some(f=>f.label==='Garden Cottage'));
assert.equal(SUNKIST_TOUR.at(-1).actors.length,0);
doAction('MARK_META',{townTourDone:true,rowanStartedAt:Date.now()});
if(fixtures) {
  const outside=hydrateSave(JSON.parse(readFileSync(join(fixtures,'outside.json'),'utf8')));
  assert.ok(outside.meta.practice && outside.meta.townTourDone && outside.meta.homeTourDone);
  assert.equal(outside.meta.sunkistChapter,'start');
  assert.equal(outside.stats.battlesLost,1);
  assert.equal(completedTrails(outside),0);
  assert.equal(resumeChapter(outside),'hub');
  activeChapter='start';
  journey=outside;
}
doAction('LEARN_GYM_MOVES',{gymIds:['squat','pushup']});
assert.ok(journey.party[0].gymMoves.includes('gym-squat'));
doAction('CLAIM_STARTER_PACK');
assert.equal(dispatch(journey,{type:'CLAIM_STARTER_PACK'}),journey);
assert.equal(rowanRematch(journey),null);
assert.equal(hallChallenge(journey),null);
assert.equal(dispatch(journey,{type:'TRAVEL_TAXI',payload:{id:'ringhaven'}}),journey);
const win=(battle)=>doAction('WIN_BATTLE',{...battle,targetId:battle.targetId||battle.creatureId,spar:!battle.warden});
function beatRowan(stage){
  assert.equal(whereabouts(journey).town.id,'sunkist');
  const bout=rowanRematch(journey);
  assert.equal(bout.rowanStage,stage);
  assert.equal(bout.lineup.length,stage==='mid'?1:3);
  sample('rematch-'+stage);
  win(bout);
  doAction('COMBAT_ROWAN',{stage});
  doAction('LANE_ROWAN_RESULT',{stage,result:'win'});
  assert.equal(dispatch(journey,{type:'COMBAT_ROWAN',payload:{stage}}),journey);
}
const travel=(kind,id)=>doAction('TRAVEL_'+kind,{id});
const cross=back=>{
  const stops=back?[...crossing].reverse():crossing;
  for(const id of stops.slice(1)){
    travel('STEP',id);
    if(whereabouts(journey).chamber)assert.notEqual(reachableScreen(journey,'district'),'district');
  }
};
for(const town of towns){
  const id=town.id;
  if(id==='alder'){travel('ROAD','sunkist');cross(false);}
  else if(town.tier)travel('ROAD',id);
  assert.equal(whereabouts(journey).town.id,id);
  assert.equal(reachableScreen(journey,'district'),town.tier?'district':'hub');
  sample('town-'+id);
  doAction('ERRAND_START',{id});
  const story=chapters[town.tier];
  doAction('STORY_READ',{id:story.id});
  doAction('STORY_TRACK',{id:story.id});
  if(id==='pinecross'||id==='alder'){
    for(const task of id==='alder'?['CATCH','RESEARCH','SIGNAL']:['TIMBER','REPAIR','SIGNAL'])doAction('TOWN_'+task);
    doAction('DUEL_WIN',{id,foe:leaders[id].id});
  }
  if(villages[id])doAction('VILLAGE_SHIFT',{id,input:villageLife[id].answer});
  for(const routeId of town.trails){
    const r=getRoute(routeId);
    assert.ok(localTrail(journey,routeId),routeId);
    if(journey.trails.activeId!==routeId)doAction('SET_TRAIL',{routeId});
    assert.ok(isTrailUnlocked(routeId,journey.trails));
    sample('start-'+routeId);
    doAction('ADD_DISTANCE',{routeId,miles:r.miles,activity:'walk'});
    doAction('LOG_EXERCISE',{routeId,id:'squat',kind:'reps',target:r.reps});
    assert.ok(trailReady(r,journey.trails.progress[routeId]));
    const visit=(job,value)=>doAction('WILD_LIFE_DO',{job,routeId,value});
    visit('mend');visit('photograph');
    visit('search',survey(journey).tunnel);visit('decipher',survey(journey).runes.join('/'));
    for(const type of ['cave','ruins']){
      const p=underPlan(routeId,type);
      visit(type+'Deep',[[2,2],[...p.notes].reverse(),[0,2],[2,1,0]][p.kind]);
    }
    if(fixtures)doAction('HEAL_FULL');
    sample('challenge-'+routeId);
    win(wardenBattle(r));
    assert.ok(journey.trails.progress[routeId].pin);
    const pins=completedTrails(journey);
    if(pins===1)beatRowan('mid');
    if(pins===4){
      travel('TAXI','sunkist');
      beatRowan('final');
      assert.equal(rowanRematch(journey),null);
      travel('TAXI','pinecross');
    }
    if(pins<4)assert.equal(hallChallenge(journey),null);
  }
  if(id==='ringhaven')doAction('STORY_REPLY',{id:story.id,notes:'LSS'});
  assert.ok(chorus(journey).ready,id);
  sample('story-'+id);
  doAction('STORY_WIN',{id:story.id,foe:story.leader.id});
  if(id!=='ringhaven')doAction('ERRAND_END',{id,answer:town.tier%2});
}
doAction('TRAVEL_SAVE');
sample('return');
travel('TAXI','sunkist');assert.equal(whereabouts(journey).town.id,'alder');
cross(true);doAction('STORY_HOME');
sample('league');
sample('manifest',manifest);
doAction('TRAVEL_TAXI',{resume:true});
assert.equal(whereabouts(journey).town.id,'sunkist');
cross(false);doAction('TRAVEL_TAXI',{resume:true});
assert.equal(whereabouts(journey).town.id,'ringhaven');
doAction('ERRAND_END',{id:'ringhaven',answer:1});
assert.ok(journey.meta.chorus.home);
assert.ok(ROUTE_ORDER.every(id=>journey.trails.progress[id].pin&&journey.meta.wilderness.routes[id].ruinsDeep&&journey.meta.wilderness.routes[id].caveDeep));
assert.ok(towns.every(({id})=>Number.isInteger(journey.meta.errands[id].answer)));
travel('TAXI','sunkist');
cross(true);
assert.equal(resumeChapter(journey),'hub');
for (const [index,trainer] of ['Beck','Nia','Finch','Rowan'].entries()){
  const bout=hallChallenge(journey);
  assert.equal(bout.trainer,trainer);
  assert.equal(bout.hall,index+1);
  assert.equal(dispatch(journey,{type:'COMBAT_HALL',payload:{hall:index+2}}),journey);
  win(bout);
  doAction('COMBAT_HALL',{hall:bout.hall});
  assert.equal(journey.meta.hallWins,index+1);
  assert.equal(dispatch(journey,{type:'COMBAT_HALL',payload:{hall:bout.hall}}),journey);
}
assert.equal(hallChallenge(journey),null);
assert.equal(journey.meta.rowanWins,2);
assert.equal(journey.meta.hallWins,4);
assert.ok(journey.meta.milestones.some(m=>m.text.includes('4 of 4')));
console.log('PASS simulated opening loss, wake, tours, gym lesson, 26 trail clears, 104 puzzles, seven calls and errands, saved stop, two rematches, League and '+checkpoints+' save reloads');
