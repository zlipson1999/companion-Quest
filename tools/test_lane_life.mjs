import assert from 'node:assert/strict';
import { isWalkable, triggerForCode, tileAt, interactionFrom, GYM, GARDEN_COTTAGE } from '../src/data/maps.js';
import { laneDistance, sameLaneTile } from '../src/data/laneRoutine.js';
import { LANE_MAP, BRIDGE_MAP, LANE_PLACES, SOUTH_TUNNEL, millDoor, community, stroll, MILL_HOUSE, VACANT_MILL } from '../src/data/neighbours.js';
import { festivalRoute, rowanMemory, laneReducer, neighbourTalk } from '../src/state/laneReducer.js';
import { rowanPath, ROWAN_DAY, ROWAN_ROUNDS } from '../src/data/rowanRounds.js';
import { pathToTile, worldWalkTarget, tileForWorldPress } from '../src/state/worldNavigation.js';
const at = hour => ({ credits: 20, bag: {}, meta: { practice: true, sunkistChapter:'free', townTourDone:true, almanac: { hour } } });
const dispatch = (state, type, id) => laneReducer(state, { type: 'LANE_' + type, payload: { id } });
const talk = (state, id) => dispatch(state, 'TALK', id);
assert.ok(isWalkable(LANE_MAP,4,22) && isWalkable(BRIDGE_MAP,4,22), 'Both versions of the picnic have a clear south approach');
const maps = { hub: LANE_MAP, gym: GYM, cottage: GARDEN_COTTAGE };
for (const [hour, key] of [[6,'dawn'],[9,'opening'],[12,'lunch'],[15,'garden'],[18,'evening'],[21,'home'],[0,'home']]) {
  assert.equal(rowanPath(at(hour)), ROWAN_DAY[key]);
}
for (const frames of Object.values(ROWAN_DAY)) {
  for (const [i, f] of frames.entries()) {
    const map = maps[f.place];
    assert.equal(f.actors.length, 2);
    const [a,b] = f.actors;
    assert.equal(laneDistance(a,b),1);
    const following = frames[(i+1)%frames.length].actors[0];
    assert.equal(laneDistance(a,following),1);
    assert.notEqual(laneDistance(b,following),0);
    assert.ok(isWalkable(map,a.x,a.y));
    assert.equal(triggerForCode(tileAt(map,a.x,a.y)),null);
  }
}
const fresh = at(6);
fresh.meta.sunkistChapter='morning';
fresh.meta.almanac={};
fresh.meta.rowanStartedAt=2000;
assert.equal(rowanPath(fresh, 2001),ROWAN_ROUNDS);
for (let hour=0;hour<24;hour++) {
  const rowan = rowanPath(at(hour)).filter(f => f.place === 'hub').map(f => f.actors[0]);
  for (const lane of [{},{ moved:true, rescue:'home' },{ moved:true }]) {
    const occupied = new Map();
    const residents = community(lane,hour);
    for(const r of residents) {
      const n = r.track.length+9;
      for(let i=0;i<n;i++){
        const a = stroll(r,i);
        const b = stroll(r,i+1);
        const key = a.x + ',' + a.y;
        assert.ok(laneDistance(a,b)<=1);
        assert.ok(isWalkable(LANE_MAP,a.x,a.y),r.id+key);
        assert.ok(!triggerForCode(tileAt(LANE_MAP,a.x,a.y)));
        assert.ok(!occupied.has(key)||occupied.get(key)===r.id,r.id+key+' at '+hour);
        assert.ok(!rowan.some(p=>!laneDistance(a,p)), r.id+key+' overlaps Rowan at '+hour);
        occupied.set(key,r.id);
      }
    }
    const indoors = community(lane,hour,'mill');
    for(const r of indoors) {
      assert.ok(!residents.some(a=>a.id===r.id));
      r.track.forEach(p=>assert.ok(isWalkable(MILL_HOUSE,p.x,p.y)));
    }
  }
}
console.log('PASS hourly village routes, Rowan appointments, no overlapping patrols, 24 hours and both Mill House states');
for(const room of [MILL_HOUSE,VACANT_MILL]) {
  assert.equal(room.grid.length,room.rows);
  for(const row of room.grid) assert.equal(row.length,room.cols);
  for(const p of room.furnishings) {
    assert.equal(tileAt(room,p.x,p.y),p.code);
    assert.ok(pathToTile(room,room.spawn,p).length);
  }
}
// A click on a roof must walk around the building to its front door. A
// blocked target may return a final bump, so check the landing independently.
for (const map of [LANE_MAP, BRIDGE_MAP, SOUTH_TUNNEL]) {
  assert.equal(map.grid.length, map.rows);
  for (const row of map.grid) assert.equal(row.length, map.cols);
  const passage = map.anchors.tunnelDoor || map.anchors.cave;
  assert.equal(map.guards.length, 2);
  assert.ok(map.guards.some(g => g.x < passage.x) && map.guards.some(g => g.x > passage.x),
    'Each end has a guard on either side of the open aisle');
  for (const guard of map.guards) {
    assert.ok(!isWalkable(map, guard.x, guard.y));
    const { x, y } = guard;
    const hit = offset => tileForWorldPress({
      nativeEvent: { locationX: (x + 0.5) * 40, locationY: (y + offset) * 40 },
    }, { ...map, tileSize: 40 });
    assert.deepEqual(hit(-0.48), { x, y }, 'The cap selects its guard');
    assert.deepEqual(hit(0.55), { x, y }, 'The uniform selects its guard');
    assert.deepEqual(hit(-0.72), { x, y: y - 1 }, 'The arch above the cap stays interactive');
    if (map.id === 'tunnel') assert.deepEqual(worldWalkTarget(map, hit(-1.22)), hit(-1.22));
    assert.ok(pathToTile(map, map.spawn, guard).length, 'Both guards can be approached');
  }
}
for (const map of [LANE_MAP, BRIDGE_MAP]) {
  const { millDoor: mill, fromMill, tunnelDoor, fromTunnel } = map.anchors;
  assert.ok(millDoor(mill) && !millDoor(tunnelDoor), 'Guest visits still distinguish the mill from the tunnel');
  assert.equal(interactionFrom(map, mill.x, mill.y, fromMill).params.mill, true);
  assert.equal(interactionFrom(map, tunnelDoor.x, tunnelDoor.y, fromTunnel).screen, 'tunnel');
  assert.ok(isWalkable(map, 10, 28), 'The former Mill House sign no longer ends the road');
  for (const [door, approach] of [[mill, fromMill], [tunnelDoor, fromTunnel]]) {
    const station = LANE_PLACES.flatMap(group => group.stations).find(s => sameLaneTile(s.at, door));
    assert.ok(station && sameLaneTile(station.approach, approach), 'Places leads to the correct doorstep');
    assert.ok(isWalkable(map, approach.x, approach.y) && laneDistance(door, approach) === 1);
    const facade = { x: door.x, y: door.y - 2 };
    assert.ok(sameLaneTile(worldWalkTarget(map, facade), door));
    const steps = pathToTile(map, map.spawn, approach);
    assert.ok(steps.length);
    assert.deepEqual(pathToTile(map, map.spawn, facade), [...steps, 'up']);
    assert.ok(pathToTile(map, approach, map.anchors.trailGate).length, 'A return from the south can reach the original north gate');
  }
}
// The whole far end is closed, including the outer edges beyond the guards.
// Reject any second exit elsewhere that could lead out of the play area.
const tunnel = SOUTH_TUNNEL;
const exits = [];
tunnel.grid.forEach((row, y) => [...row].forEach((code, x) => {
  if (y <= 3) assert.equal(isWalkable(tunnel,x,y), y>0 && x>=3 && x<=5, 'Walkable crystal path at ' + x + ',' + y);
  if (triggerForCode(code)) exits.push({ x, y, code });
}));
assert.deepEqual(exits, [3, 4, 5].map(x => ({ x, y: 12, code: 'X' })));
for (const exit of exits) assert.ok(pathToTile(tunnel, tunnel.spawn, exit).length);
for (let x = 3; x <= 5; x++) {
  assert.equal(interactionFrom(tunnel,x,0,{x,y:1}).screen,'caverns');
  assert.ok(pathToTile(tunnel, tunnel.spawn, { x, y: tunnel.anchors.cave.y }).length,
    'Every open bay leads to Lantern Hollow');
}
console.log('PASS both south-road facades and Places routes, four guard posts and the north cave entrance');
assert.ok(pathToTile(LANE_MAP,{x:1,y:17},{x:7,y:17}).length>6);
assert.equal(pathToTile(BRIDGE_MAP,{x:1,y:17},{x:7,y:17}).length,6);
let state=at(9);
assert.equal(dispatch(state,'BOARDS'),state);
state=dispatch(talk(state,'beck'),'BOARDS');
state=talk(state,'beck');
assert.equal(state.meta.lane.bridge,true);
state=talk(state,'oren');
assert.equal(state.meta.lane.moved,true);
state=talk(talk(state,'button'),'nia');
assert.equal(state.meta.lane.rescue,'home');
assert.equal(talk(talk(state,'button'),'nia').bag.charm,1);
assert.equal(dispatch(state,'TRADE','apple'),state);
state=dispatch(talk(state,'finch'),'TRADE','apple');
assert.equal(state.credits,18);
assert.equal(state.bag.apple,1);
assert.equal(dispatch(state,'TRADE','apple'),state);
state.meta.almanac.hour=18;
assert.equal(dispatch(state,'TRADE','water'),state);
state=dispatch(state,'FESTIVAL');
for(const l of festivalRoute(state.meta.lane.festival)) {
  assert.ok(isWalkable(LANE_MAP,l.x,l.y));
  state=dispatch(state,'LIGHT',l.name);
  assert.equal(dispatch(state,'LIGHT',l.name),state);
}
assert.equal(state.meta.lane.festival.done,true);
assert.equal(state.bag.berryblend,1);
assert.equal(dispatch(state,'FESTIVAL'),state);
assert.ok(rowanMemory(state).includes('camp'));
state=talk(state,'rowan');
assert.equal(state.meta.lane.hike,'invited');
state=dispatch(state,'HIKE_DONE');
assert.ok(rowanMemory(state).includes('camp'));
state.meta.lastGrowth={to:'Sweetpea'};
assert.ok(rowanMemory(state).includes('Sweetpea'));
state=talk(state,'rowan');
state.trails={progress:{maple:{pin:true}}};
assert.ok(rowanMemory(state).includes('Keeper'));
assert.ok(neighbourTalk(state, 'nia').some(line=>line.text.includes('Sweetpea')));
state=talk(state,'nia');
assert.ok(!neighbourTalk(state,'nia').some(line=>line.text.includes('Sweetpea')));
assert.ok(neighbourTalk(state,'nia').some(line=>line.text.includes('Keeper')));
state=talk(state,'nia');
assert.ok(!neighbourTalk(state,'nia').some(line=>line.text.includes('Keeper')));
assert.ok(neighbourTalk(state, 'beck').some(line=>line.text.includes('Sweetpea')));
state.meta.practice=false;
assert.equal(talk(state,'rowan'),state);
console.log('PASS south road and mill, bridge shortcut, rescue, market, lanterns, Rowan history and practice isolation');
