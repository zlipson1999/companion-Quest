import { isWalkable, triggerForCode, tileAt } from './maps';

const steps = [[0,-1],[1,0],[0,1],[-1,0]];
export const same = (a,b) => a && b && a.x===b.x && a.y===b.y;
// Search only on departure or a blockage, never on a camera render.
// Door triggers, water, furnishings and people are impassable.
export function streetPath(map, start, finish, avoid=[]) {
  if (!start || !finish || same(start,finish)) return [];
  const key = p => p.y*map.cols+p.x;
  const seen = new Set([key(start),...avoid.filter(Boolean).map(key)]);
  const queue=[{x:start.x,y:start.y,from:null}];
  for(let i=0;i<queue.length;i++){
    const from=queue[i];
    for(const [dx,dy] of steps){
      const x=from.x+dx,y=from.y+dy;
      if(x<0||y<0||x>=map.cols||y>=map.rows||seen.has(y*map.cols+x))continue;
      seen.add(y*map.cols+x);
      if(!isWalkable(map,x,y)||triggerForCode(tileAt(map,x,y)))continue;
      const node={x,y,from};
      if(same(node,finish)){
        const path=[];
        for(let p=node;p.from;p=p.from)path.push({x:p.x,y:p.y});
        return path.reverse();
      }
      queue.push(node);
    }
  }
  return [];
}

const doors={ nia:[28,7],beck:[28,15],finch:[28,24],oren:[3,31],kit:[3,31],
  drip:[7,18],button:[16,27],glim:[7,16] };
export function frontStep(id) {
  const [x,y]=doors[id]||[10,3];
  return {x,y};
}
export function streetFrame(route,from,to) {
  return {...route.actor,x:to.x,y:to.y,stepMs:320,
    facing:to.x===from.x ? to.y<from.y?'up':'down' : to.x<from.x?'left':'right'};
}

const talk = [
  ['nia','beck','Roll for a sprig?','Make it two!'],
  ['beck','finch','Any mail today?','From Kit!'],
  ['nia','button','Stay near me.','Bup!'],
  ['oren','kit','From the top?','One, two…'],
  ['drip','button','Pip?','Brrup!'],
  ['nia','finch','Save me an apple.','Red or green?'],
  ['beck','oren','How’s the cedar?','Sings like a bird.'],
];
export function streetExchange(actors,beat) {
  const slice=beat%28;
  if(slice>11) return null;
  const cycle=Math.floor(beat/28);
  for(let n=0;n<talk.length;n++){
    const [first,last,line,answer]=talk[(n+cycle)%talk.length];
    const a=actors.find(p=>p.id===first), b=actors.find(p=>p.id===last);
    if(!a||!b||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>3) continue;
    const pair=cycle%2 ? {
      nia:['The mint took root!','Save me a cutting.'],
      beck:['Did Kit get my note?','Just this morning.'],
      oren:['A little slower?','I’ll count you in.'],
    }[first] : null;
    const [ask,reply]=pair&&!b.spriteKey&&last!=='oren'?pair:[line,answer];
    return slice<6 ? {speaker:a,target:b,words:ask} : {speaker:b,target:a,words:reply};
  }
  return null;
}

// A half-turn goes via a profile while feet change support. Never change
// the facing used for interactions or insert a simulated travel step.
export function pivotFace(from,to){
  if ((from==='left' && to==='right') || (from==='right' && to==='left')) return 'down';
  if ((from==='down' && to==='up') || (from==='up' && to==='down')) return 'right';
  return to;
}
