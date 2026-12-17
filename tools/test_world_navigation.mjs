import assert from 'node:assert/strict';
import sharp from 'sharp';
import { pathToTile, tileForWorldPress, worldWalkTarget, WORLD_KEYS, typingIn } from '../src/state/worldNavigation.js';
import { HUB, GYM, GYM_STATIONS, TOWN_PLACES, BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, furnishingAt, interactionAt, interactionFrom, isWalkable, tileAt, triggerForCode } from '../src/data/maps.js';
import { villages } from '../src/data/roadVillages.js';
import { villageFacades } from '../src/data/villageFacades.js';
import { worldBuildingLayouts } from '../src/data/worldFrame.js';
const delta = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
for (const map of [HUB, GYM, BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE]) {
  let from;
  for(let y=0;y<map.rows&&!from;y++) for(let x=0;x<map.cols&&!from;x++) if(isWalkable(map,x,y)) from={x,y};
  for(let y=0;y<map.rows;y++) for(let x=0;x<map.cols;x++) {
    const steps=pathToTile(map,from,{x,y}); let at={...from};
    for(let i=0;i<steps.length;i++) {
      const [dx,dy]=delta[steps[i]]; at={x:at.x+dx,y:at.y+dy};
      assert.ok(i===steps.length-1 || isWalkable(map,at.x,at.y),'path traversed blocked tile');
      const code = tileAt(map, at.x, at.y);
      assert.ok(i===steps.length-1 || (!triggerForCode(code) && !(map.id === 'home' && code === 's')),
        'path left the room through a different doorway or stair target');
    }
    if (steps.length) {
      const destination = worldWalkTarget(map, { x, y });
      const fixture = tileAt(map, destination.x, destination.y) === 's' ? null : furnishingAt(map, destination.x, destination.y);
      if (fixture && interactionAt(map, destination.x, destination.y)) {
        assert.equal(furnishingAt(map, at.x, at.y), fixture, 'Every part of a fixture approaches the same whole object');
        assert.ok(interactionAt(map, at.x, at.y), 'The final bump remains a usable fixture cell');
      } else assert.deepEqual(at, destination);
    }
  }
}
// The wardrobe rear is now against the partition. Every drawn cell must work
// from both the landing and reading corner, without requiring a floating gap.
const wardrobe = BEDROOM.furnishings.find((item) => item.code === 'P');
for (const from of [BEDROOM.spawn, { x: 3, y: 12 }]) {
  for (let y = wardrobe.y; y < wardrobe.y + wardrobe.height; y += 1) {
    for (let x = wardrobe.x; x < wardrobe.x + wardrobe.width; x += 1) {
      const path = pathToTile(BEDROOM, from, { x, y });
      assert.ok(path.length, 'A tap on every wardrobe panel reaches its usable front or side');
      let at = { ...from };
      for (const [index, direction] of path.entries()) {
        const [dx, dy] = delta[direction];
        at = { x: at.x + dx, y: at.y + dy };
        if (index < path.length - 1) assert.ok(isWalkable(BEDROOM, at.x, at.y), 'Wardrobe approach stays on real floor');
      }
      assert.equal(furnishingAt(BEDROOM, at.x, at.y), wardrobe);
    }
  }
}
assert.deepEqual(pathToTile(HUB,HUB.spawn,{x:-1,y:2}),[]);
for (const { label, at, approach } of GYM_STATIONS.flatMap(({ stations }) => stations)) {
  assert.equal(Math.abs(at.x - approach.x) + Math.abs(at.y - approach.y), 1, label);
  assert.ok(interactionAt(GYM, at.x, at.y), `${label} must point to working equipment`);
  assert.equal(isWalkable(GYM, at.x, at.y), false, `${label} activates by a separate interaction`);
  const path = pathToTile(GYM, GYM.spawn, approach);
  assert.ok(path.length, `${label} must have a reachable floor approach`);
  const landing = path.reduce(({ x, y }, dir) => {
    const [dx, dy] = delta[dir];
    assert.ok(isWalkable(GYM, x + dx, y + dy) && !triggerForCode(tileAt(GYM, x + dx, y + dy)),
      `${label} walk must stay off equipment and exits`);
    return { x: x + dx, y: y + dy };
  }, GYM.spawn);
  assert.deepEqual(landing, approach);
}
for (const { label, at, approach } of TOWN_PLACES.flatMap(({ stations }) => stations)) {
  assert.equal(Math.abs(at.x - approach.x) + Math.abs(at.y - approach.y), 1, label);
  assert.ok(interactionFrom(HUB, at.x, at.y, approach) || triggerForCode(tileAt(HUB, at.x, at.y)),
    `${label} must have a working interaction or entrance`);
  const path = pathToTile(HUB, HUB.spawn, approach);
  assert.ok(path.length, `${label} must have a reachable approach`);
  const landing = path.reduce(({ x, y }, dir) => {
    const [dx, dy] = delta[dir];
    assert.ok(isWalkable(HUB, x + dx, y + dy) && !triggerForCode(tileAt(HUB, x + dx, y + dy)),
      `${label} must stop short of entering a building or a trail`);
    return { x: x + dx, y: y + dy };
  }, HUB.spawn);
  assert.deepEqual(landing, { x: approach.x, y: approach.y });
}
for (const { door, footprint } of HUB.buildings) {
  assert.deepEqual(worldWalkTarget(HUB, { x: footprint.x, y: footprint.y }), door,
    'A tap on the building walks to the actual door');
}
for (const [x,y] of [[8,17],[17,19],[18,19]]) {
  const bench=interactionAt(HUB,x,y);
  assert.equal(bench.screen,undefined,'Sit in town first');
  assert.equal(bench.seat.meditate,true,'Meditation remains available from the seat');
  assert.ok(pathToTile(HUB,HUB.spawn,{x,y}).length);
}
for (const [x, y, route] of [[8, 14, 'townWellness'], [7, 20, 'habit'], [6, 22, 'workout'], [7, 22, 'workout']]) {
  assert.equal(interactionAt(HUB, x, y)?.screen, route);
  assert.ok(pathToTile(HUB, HUB.spawn, { x, y }).length, `Town station ${x},${y} must be reachable`);
}
for (const { x, y, width, height, approach, name } of HUB.furnishings.filter(item => item.approach)) {
  assert.ok(isWalkable(HUB, approach.x, approach.y), `${name} needs an open front`);
  const path = pathToTile(HUB, HUB.spawn, { x, y });
  assert.ok(path.length > 0, `${name} needs a route to its front`);
  const finalStep = delta[path.at(-1)];
  const landed = path.slice(0, -1).reduce((at, dir) => ({ x: at.x + delta[dir][0], y: at.y + delta[dir][1] }), HUB.spawn);
  assert.deepEqual(landed, approach, `${name} must approach the drawn open side`);
  const next = { x: landed.x + finalStep[0], y: landed.y + finalStep[1] };
  assert.ok(next.x >= x && next.x < x + width && next.y >= y && next.y < y + height);
  assert.ok(interactionFrom(HUB, next.x, next.y, landed), `${name} must work at its front`);
  assert.equal(interactionFrom(HUB, next.x, next.y, { x: next.x + finalStep[0], y: next.y + finalStep[1] }), null,
    `${name} cannot be used from behind`);
}
assert.equal(WORLD_KEYS.w,'up'); assert.equal(WORLD_KEYS.ArrowLeft,'left');
assert.equal(typingIn({tagName:'INPUT'}),true); assert.equal(typingIn({tagName:'DIV',isContentEditable:true}),true);
assert.equal(typingIn({tagName:'DIV'}),false);

// RN web onPress can omit locationX/Y entirely. Its currentTarget rectangle
// already includes the animated map camera; descendant/page coordinates must
// not replace that origin. The same conversion also handles a scaled world.
const geometry = { tileSize: 32, cols: GYM.cols, rows: GYM.rows };
const treadmillFixture = GYM.furnishings.find((item) => item.code === 't');
const rect = (left, top, width = GYM.cols * 32, height = GYM.rows * 32) => ({
  getBoundingClientRect: () => ({ left, top, width, height }),
});
const treadmill = tileForWorldPress({
  nativeEvent: { clientX: -160 + (treadmillFixture.x + 0.5) * 32, clientY: 96 + (treadmillFixture.y + 0.5) * 32 },
  currentTarget: rect(-160, 96),
  target: rect(300, 250, 32, 32),
}, geometry);
assert.deepEqual(treadmill, { x: treadmillFixture.x, y: treadmillFixture.y }, 'web click without native local coordinates reaches the scrolled treadmill');
assert.equal(tileAt(GYM, treadmill.x, treadmill.y), 't');
assert.ok(pathToTile(GYM, GYM.spawn, treadmill).length > 0, 'converted treadmill click produces an approach path');
assert.deepEqual(tileForWorldPress({
  nativeEvent: { clientX: 224, clientY: 152, locationX: 1, locationY: 1 },
  currentTarget: rect(104, 80, GYM.cols * 16, GYM.rows * 16),
}, geometry), { x: 7, y: 4 }, 'DOM bounds handle scene scaling and take priority over browser-local event fields');
assert.deepEqual(tileForWorldPress({
  clientX: 144, clientY: 176,
  currentTarget: rect(0, 0),
}, geometry), { x: 4, y: 5 }, 'client coordinates on the synthetic event are supported');
assert.deepEqual(tileForWorldPress({
  nativeEvent: { changedTouches: [{ clientX: 404, clientY: 380 }] },
  currentTarget: rect(4, 12),
}, geometry), { x: 12, y: 11 }, 'web touch coordinates use the same map origin');
assert.deepEqual(tileForWorldPress({ nativeEvent: { locationX: GYM.cols * 32 - 1, locationY: GYM.rows * 32 - 1 } }, geometry), { x: GYM.cols - 1, y: GYM.rows - 1 }, 'native presses retain local coordinates');
assert.deepEqual(tileForWorldPress({ nativeEvent: { locationX: 0, locationY: 0 } }, geometry), { x: 0, y: 0 }, 'the first tile is a valid native target');
for (const nativeEvent of [{}, { locationX: -1, locationY: 0 }, { locationX: GYM.cols * 32, locationY: 0 }, { locationX: 0, locationY: GYM.rows * 32 }, { locationX: Infinity, locationY: 1 }]) {
  assert.equal(tileForWorldPress({ nativeEvent }, geometry), null, 'missing, nonfinite and out-of-bounds inputs cannot move the player');
}
assert.equal(tileForWorldPress({ nativeEvent: { clientX: 3, clientY: 20 }, currentTarget: rect(4, 12) }, geometry), null, 'a web click outside the map is rejected');
assert.equal(tileForWorldPress({ nativeEvent: { locationX: 1, locationY: 1 } }, { ...geometry, tileSize: 0 }), null, 'a world without a measured tile size cannot be clicked');
console.log('PASS click paths respect all five collision maps; keyboard and editable controls');
console.log('PASS web/native press coordinates, camera offsets, scaling, touch events and invalid bounds');

// A tall facade extends over walkable cells behind its collision footprint.
// Use the original atlas alpha as independent evidence for roof and empty-gap
// taps, rather than testing a polygon against a copy of the same polygon.
let facadeCount=0,roofCount=0,gapCount=0;
for(const [town,map] of Object.entries(villages)){
  const source=new URL('../assets/handheld-world/town-facades-v28/'+town+'.png',import.meta.url);
  const {data,info}=await sharp(source.pathname).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[1254,1254,4],town+' keeps its original RGBA atlas');
  const hit=(x,y,expected,label)=>{
    const geometry={tileSize:32,cols:map.cols,rows:map.rows,targets:map.targets};
    assert.deepEqual(tileForWorldPress({nativeEvent:{locationX:x*32,locationY:y*32}},geometry),expected,label+' native');
    assert.deepEqual(tileForWorldPress({nativeEvent:{clientX:-193+x*24,clientY:61+y*24},
      currentTarget:{getBoundingClientRect:()=>({left:-193,top:61,width:map.cols*24,height:map.rows*24})}},geometry),
    expected,label+' scaled web camera');
  };
  for(const building of worldBuildingLayouts(map)){
    const {facade,door,entryArt,footprint}=building,spec=villageFacades[facade];
    const [cropX,cropY,width,height]=spec.crop;
    const alpha=(x,y)=>data[((cropY+y)*info.width+cropX+x)*info.channels+3];
    const scale=building.width/width;
    assert.ok(Math.abs(scale-building.height/height)<1e-9,facade+' preserves the source proportions');
    assert.ok(Math.abs(building.x+entryArt.footX*scale-door.x-.5)<1e-9,facade+' steps align horizontally with the door');
    assert.ok(Math.abs(building.y+entryArt.footY*scale-door.y-1)<1e-9,facade+' steps meet the street threshold');
    assert.ok(alpha(Math.floor(entryArt.footX),Math.floor(entryArt.footY)-2)>200,facade+' anchor sits on the actual painted steps');
    let roofs=0,gaps=0,walkableRoofs=0;
    for(let y=12;y<height-12;y+=16)for(let x=12;x<width-12;x+=16){
      const patch=[[-8,0],[8,0],[0,-8],[0,8],[0,0],[-6,-6],[6,6],[-6,6],[6,-6]]
        .map(([dx,dy])=>alpha(x+dx,y+dy));
      const column=building.x+(x+.5)*scale,row=building.y+(y+.5)*scale;
      const raw={x:Math.floor(column),y:Math.floor(row)};
      const label=facade+' source '+x+','+y;
      if(patch.every(value=>value>=240)&&row<footprint.y){
        hit(column,row,door,label+' roof');
        roofs++;
        if(isWalkable(map,raw.x,raw.y))walkableRoofs++;
      }
      if(patch.every(value=>value<=1)&&isWalkable(map,raw.x,raw.y)){
        hit(column,row,raw,label+' clear gap');
        gaps++;
      }
    }
    assert.ok(roofs>0&&walkableRoofs>0,facade+' includes real roof taps above walkable ground');
    assert.ok(gaps>0,facade+' leaves transparent street gaps available');
    const path=pathToTile(map,map.spawn,door),fixture=furnishingAt(map,door.x,door.y);
    assert.ok(path.length,facade+' reaches its entrance');
    const approach=path.slice(0,-1).reduce((at,direction)=>{
      const [dx,dy]=delta[direction],next={x:at.x+dx,y:at.y+dy};
      assert.ok(isWalkable(map,next.x,next.y),facade+' approach stays on the street');
      return next;
    },{x:map.spawn.x,y:map.spawn.y});
    assert.deepEqual(approach,fixture.approach,facade+' stops at its measured step');
    const [dx,dy]=delta[path.at(-1)];
    assert.equal(interactionFrom(map,approach.x+dx,approach.y+dy,approach),fixture.interaction,
      facade+' roof click uses the actual door interaction');
    facadeCount++;roofCount+=roofs;gapCount+=gaps;
  }
}
assert.equal(facadeCount,16);
console.log('PASS '+facadeCount+' measured facades: '+roofCount+' roof taps, '+gapCount+' transparent gaps, native/web coordinates and real doorstep paths');
