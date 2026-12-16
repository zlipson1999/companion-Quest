// node --import ./tools/register-esm.mjs tools/test_buddy_life.mjs
import assert from 'node:assert/strict';
import { BUDDY_ACTIONS, KEEPSAKES, TEMPERAMENTS, buddyReducer, buddyBehavior,
  distance, disposition, floorIsClear, wanderPath } from '../src/state/buddyReducer.js';
import { HUB, BEDROOM, GYM, GARDEN_COTTAGE, DOWNSTAIRS } from '../src/data/maps.js';
import { hydrateSave, FRESH } from '../src/state/hydrate.js';
import { createPracticeSave } from '../src/state/practice.js';
import { episodeState } from '../src/state/sunkistReview.js';
import { worldClock } from '../src/state/livingClock.js';

const start = hydrateSave(episodeState(FRESH, createPracticeSave(FRESH, FRESH.meta.createdAt), 'free'));
const player = { x:10, y:15 };
const member = start.party[0];
const act = (state,type,fields = {}) => buddyReducer(state,{type,payload:{memberId:member.id,...fields}});
const bare = { ...start, meta:{} };
const names = new Set(TEMPERAMENTS.map(t=>t.name));
assert.equal(names.size,8);
assert.notEqual(disposition(member,0),disposition(member,1));
assert.equal(act(bare,'BUDDY_CARE',{action:'play'}),bare);
assert.equal(act(start,'BUDDY_CARE',{action:'toString'}),start);
assert.equal(act(start,'BUDDY_FIND',{memberId:'wrong'}),start);
let state = start;
for (const action of Object.keys(BUDDY_ACTIONS)) {
  state = act(state,'BUDDY_CARE',{action});
  assert.equal(act(state,'BUDDY_CARE',{action}),state);
}
assert.equal(state.party[0].bond,member.bond+5);
assert.equal(state.party[0].xp,member.xp);
assert.deepEqual(state.party[1],start.party[1]);
assert.equal(state.stats,start.stats);
state = act(state,'BUDDY_MEET',{friend:'Nia'});
assert.equal(act(state,'BUDDY_MEET',{friend:'Nia'}),state);
assert.equal(act(state,'BUDDY_MEET',{friend:'Rowan',memberId:start.party[1].id,memberIndex:1}),state);
for (let i=0;i<KEEPSAKES.length;i++) {
  state = act(state,'BUDDY_FIND');
  assert.equal(act(state,'BUDDY_FIND'),state);
  assert.equal(new Set(state.party[0].buddy.finds).size,i+1);
  state = structuredClone(state);
  state.party[0].buddy.lastFind = 'previous-day';
}
assert.equal(act(state,'BUDDY_FIND'),state);
state = act({...state, trails:{...state.trails,activeId:'cairn'}},'BUDDY_TRAIL');
assert.equal(state.party[0].buddy.favoriteTrail,'cairn');
assert.deepEqual(hydrateSave(JSON.parse(JSON.stringify(state))).party[0].buddy,state.party[0].buddy);
console.log('PASS eight dispositions, friendship, four daily bond rewards, favorite trail, unique finds, saved memories and isolated progress');

const clock = { ...worldClock(start), weather:'clear', night:false };
const trait = TEMPERAMENTS[0];
const action = overrides => buddyBehavior({ map:HUB, trait, player, cycle:1, clock, ...overrides });
assert.equal(action({}),'chase');
assert.equal(action({ map:BEDROOM, player:BEDROOM.anchors.bed }),'sleep');
assert.equal(action({ clock:{...clock,weather:'rain'} }),'splash');
assert.equal(action({ nearby:{name:'Rowan'},cycle:0 }),'meet');
assert.equal(action({ map:GYM,cycle:0 }),'exercise');
assert.equal(action({ player:{x:10,y:3} }),'celebrate');
assert.equal(action({ player:{x:10,y:3},favoriteGate:false }),'chase');
assert.equal(action({ cycle:0,readyToFind:true }),'find');
assert.equal(action({map:GYM}),'sit');
let walks = 0;
for (const map of [HUB,BEDROOM,DOWNSTAIRS,GARDEN_COTTAGE,GYM]) {
  for (let x=0;x<map.cols;x++) for(let y=0;y<map.rows;y++) {
    const me = {x,y}, start = {x:x+1,y};
    const others = [{x:x+2,y}];
    if (!floorIsClear(map,me,[]) || !floorIsClear(map,start,[])) continue;
    for (const t of TEMPERAMENTS) {
      let previous = start;
      const route = wanderPath(map,start,me,others,t.range,x+y);
      const occupied = [me,start,...others];
      assert.ok(route.length<=t.range);
      for (const point of route) {
        assert.ok(floorIsClear(map,point,occupied));
        assert.equal(distance(previous,point),1);
        assert.ok(distance(me,point)<=t.range+1);
        previous=point;
        occupied.push(point);
      }
      walks++;
    }
  }
}
console.log('PASS',walks,'leashed walks across five spaces, no blocked cells, player overlap or reserved tiles');


import { learnedHabit, fieldImpulse } from '../src/state/buddyReducer.js';
let shared=act(start,'BUDDY_CARE',{action:'play'});
shared=act(shared,'BUDDY_CARE',{action:'pet'});
assert.equal(learnedHabit(shared.party[0]),null);
const yesterday=structuredClone(shared);
yesterday.party[0].buddy.ritualDay='earlier';
yesterday.party[0].buddy.cared={};
const after=hydrateSave(JSON.parse(JSON.stringify(act(yesterday,'BUDDY_CARE',{action:'play'}))));
assert.equal(learnedHabit(after.party[0]).id,'play');
assert.equal(learnedHabit(after.party[1]),null);
assert.equal(fieldImpulse(after.party[0],TEMPERAMENTS[0],{weather:'clear'},1).pose,'run');
assert.equal(fieldImpulse(after.party[0],TEMPERAMENTS[0],{weather:'storm'},1).pose,'sit');
assert.equal(fieldImpulse(after.party[0],TEMPERAMENTS[2],{weather:'snow'},1).pose,'love');
