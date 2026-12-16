import { furnishingAt, interactionAt, isWalkable, tileAt, triggerForCode } from '../data/maps';

// Keep the Sunkist camera, walking poses, and repeat clock in step.
export const WALK_STEP_MS = 135;
export const WORLD_KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
};
const DIRECTIONS = [['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0]];

// Native presses carry coordinates local to the map. Browser presses may
// carry only client coordinates; subtract the hit target's CURRENT rectangle
// so the animated camera offset, page scrolling and CSS scaling are included.
// currentTarget is the full-map Pressable, never a child sprite or DOM node.
export function tileForWorldPress(event, { tileSize, cols, rows, guards, targets }) {
  if (!(tileSize > 0 && cols > 0 && rows > 0)) return null;
  const native = event && event.nativeEvent ? event.nativeEvent : {};
  const target = event && event.currentTarget;
  let x = native.locationX;
  let y = native.locationY;
  if (target && typeof target.getBoundingClientRect === 'function') {
    const point = [native, event, native.changedTouches && native.changedTouches[0], native.touches && native.touches[0]]
      .find((candidate) => candidate && Number.isFinite(candidate.clientX) && Number.isFinite(candidate.clientY));
    const bounds = target.getBoundingClientRect();
    if (point && bounds.width > 0 && bounds.height > 0) {
      x = (point.clientX - bounds.left) * cols * tileSize / bounds.width;
      y = (point.clientY - bounds.top) * rows * tileSize / bounds.height;
    }
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x >= cols * tileSize || y >= rows * tileSize) return null;
  const column = x / tileSize;
  const row = y / tileSize;
  if(targets){
    const at=paintedTarget(targets,column, row);
    if(at)return at;
  }
  // The 18 × 31 guard sprite stands on a 20 px tile. Its cap extends
  // over the arch or barrier behind it, which has its own interaction.
  const guard = guards?.find(g => Math.abs(column - g.x - 0.5) <= 0.45 && row >= g.y - 0.55 && row < g.y);
  if (guard) return { x: guard.x, y: guard.y };
  return { x: Math.floor(column), y: Math.floor(row) };
}

// A roof, counter or seat owns only its painted silhouette. Blank space
// between structures and paths alongside them must not turn into portals.
function paintedTarget(targets,column,row){
  const x=column*1254/35,y=row*1254/35;
  for(const {shape,at} of targets){
    let hit=false;
    for(let i=0,j=shape.length-2;i<shape.length;j=i,i+=2){
      const a=shape[i+1],b=shape[j+1];
      if((a>y)!==(b>y)&&x<shape[i]+(shape[j]-shape[i])*(y-a)/(b-a))hit=!hit;
    }
    if(hit)return at;
  }
  return null;
}

export function worldWalkTarget(map, target) {
  if (!map || !target || !Number.isInteger(target.x) || !Number.isInteger(target.y)) return target;
  // A tap on the lintel is a tap on the opening, including the portion
  // of the arch drawn above the base row.
  if(map.junction) {
    const fixture=map.furnishings.find(f=>target.x>=f.x && target.x<f.x+f.width &&
      target.y>=f.y-Math.round(f.visualHeight)+1 && target.y<=f.y);
    if(fixture)return {x:Math.max(fixture.x,Math.min(fixture.x+fixture.width-1,fixture.approach.x)),y:fixture.y};
  }
  if(map.regional) {
    const gate=map.furnishings.find(f=>f.name==='trailGate' && target.x>=f.x && target.x<f.x+f.width &&
      target.y>=f.y-2 && target.y<=f.y);
    if(gate)return {x:gate.approach.x,y:gate.y};
  }
  if(map.id==='district' && !isWalkable(map,target.x,target.y)){
    if(furnishingAt(map,target.x,target.y))return target;
    // The original press already resolved the exact painted outline.
    // Re-testing the tile center would capture empty space next to an awning.
    if(target.y===34 && Math.abs(target.x-17)<=1)return {x:17,y:34};
  }
  if (map.id === 'caverns') {
    if (target.y <= map.north.y && Math.abs(target.x - map.north.x) <= 2) return map.north;
    if (target.y === map.south.y && Math.abs(target.x - map.south.x) <= 2) return map.south;
  }
  if (map.id === 'hub' && !isWalkable(map, target.x, target.y)) {
    const building = map.buildings?.find(({ footprint }) => footprint
      && target.x >= footprint.x && target.x < footprint.x + footprint.width
      && target.y >= footprint.y && target.y < footprint.y + footprint.height);
    if (building?.door) return building.door;
  }
  const stair = map.id === 'home'
    && tileAt(map, target.x, target.y) === 's'
    && map.anchors?.stairs;
  // The shaft is one architectural fixture. Clicking any visible tread
  // approaches its open foot, rather than entering through a side cheek.
  return stair ? { x: stair.x, y: stair.y } : target;
}

// Paths obey the SAME collision map as a normal step. A clicked station is
// approached from a free adjacent cell, then the final bump uses its existing
// interaction. Doors and stairs are destinations, never shortcuts to a different
// target: walking through one would leave the room before that target is reached.
export function pathToTile(map, from, target) {
  // A tap on a distant doorway should take the dry path if one exists.
  // Tapping the moss itself or steering manually still invites encounters.
  if (map?.id === 'caverns' && target && tileAt(map,target.x,target.y) !== ',') {
    const dryPath = walkPath(map,from,target,true);
    if (dryPath.length) return dryPath;
  }
  return walkPath(map,from,target,false);
}

function walkPath(map, from, target, avoidMoss) {
  if (!map || !from || !target || target.x < 0 || target.y < 0 || target.x >= map.cols || target.y >= map.rows) return [];
  const key = (x, y) => `${x},${y}`;
  const destination = worldWalkTarget(map, target);
  const fixture = tileAt(map, destination.x, destination.y) === 's' ? null : furnishingAt(map, destination.x, destination.y);
  const approach = fixture?.approach;
  const bump = approach && DIRECTIONS.find(([, dx, dy]) =>
    furnishingAt(map, approach.x + dx, approach.y + dy) === fixture)?.[0];
  if (approach && (!bump || !isWalkable(map, approach.x, approach.y))) return [];
  const finish = (path) => bump ? [...path, bump] : path;
  const stop = approach || destination;
  const goals = new Set([key(stop.x, stop.y)]);
  // The visible furnishing is one target, even when its rear cells meet a
  // wall. Reach its nearest usable edge and let the ordinary bump handler
  // open it; never route through the furniture to the originally tapped cell.
  if (fixture && !approach && interactionAt(map, destination.x, destination.y)) {
    for (let y = fixture.y; y < fixture.y + fixture.height; y += 1) {
      for (let x = fixture.x; x < fixture.x + fixture.width; x += 1) goals.add(key(x, y));
    }
  }
  const queue = [{ x: from.x, y: from.y, path: [] }];
  const seen = new Set([key(from.x, from.y)]);
  for (let i = 0; i < queue.length; i += 1) {
    const at = queue[i];
    if (goals.has(key(at.x, at.y))) return finish(at.path);
    for (const [dir, dx, dy] of DIRECTIONS) {
      const x = at.x + dx;
      const y = at.y + dy;
      const next = key(x, y);
      if (goals.has(next)) return finish([...at.path, dir]);
      if (seen.has(next) || !isWalkable(map, x, y)) continue;
      const code = tileAt(map, x, y);
      if (avoidMoss && code === ',') continue;
      if (triggerForCode(code) || (map.id === 'home' && code === 's')) continue;
      seen.add(next);
      queue.push({ x, y, path: [...at.path, dir] });
    }
  }
  return [];
}

export function typingIn(target) {
  return !!target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}
