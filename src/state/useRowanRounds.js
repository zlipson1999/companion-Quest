// One pair and one clock across the lane, cottage and gym. The persistent
// start time survives reload. A conversation or a blocked path pauses this
// visit without writing a new save every time somebody takes a step.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { rowanMemory } from './laneReducer';
import { ROWAN_ROUNDS, FREE_ROUND_INDEX, streetPath, walkAroundPlayer, rowanPath } from '../data/rowanRounds';
import { sameLaneTile, besideLaneActor, laneFacing, laneYield } from '../data/laneRoutine';
import { tileAt, triggerForCode } from '../data/maps';


let current;

// Short ambient exchanges never open a dialogue window or stop the player.
const greetings = {
  'Pond Run': 'Last lap!',
  'Opening Bell': 'Morning, Maple!',
  Picnic: 'Save a roll!',
  'Mint Bed': 'Right here?',
  'Sparring Club': 'Your round!',
  'Lights Out': 'One more page.',
  'Pond Bench': 'Look, Shale!',
  'Wellness Board': 'Walk at noon?',
  'Trail Gate': 'Happy trails!',
  'Home': 'Morning!',
  'Free Weights': 'One more!',
  'Cardio Deck': 'Nice pace!',
  'Water Station': 'Thirsty, pal?',
  'Smoothie Bar': 'Two, please!',
  'Garden Fountain': 'Hear that?',
  'Garden Bench': 'Nice work today.',
};
function commute(map, old, next) {
  if(!old || !next || old.place!=='hub' && next.place!=='hub') return [];
  const step = f=>f.place==='hub' ? f.actors[0] : f.place==='gym' ? map.anchors.fromGym : map.anchors.fromCottage;
  let prev = step(old);
  const path=streetPath(map,prev,step(next));
  if(!path.length) return [];
  const frames=[];
  const following=next.actors[1] || old.actors[1];
  if(!following)return [];
  const add=(at,tail,dir)=>frames.push({...next,place:'hub',pause:330,
    text:'We’re heading to '+next.label+'. Come along if you like!',
    actors:[{...next.actors[0],...at,facing:dir,entering:false,pose:null},
      {...following,x:tail.x,y:tail.y,facing:dir,entering:false,pose:null}]});
  if(old.place==='hub' && old.actors[1]) add(prev,old.actors[1],laneFacing(prev,path[0]));
  for(const p of path){add(p,prev,laneFacing(prev,p));prev=p;}
  return frames;
}
function clockFor(start, free, path, map, place) {
  const cycle = path.reduce((ms, f) => ms + f.pause, 0);
  const now = Date.now();
  if (!current || current.start !== start || current.free !== free || current.path !== path) {
    const index = free && path === ROWAN_ROUNDS ? FREE_ROUND_INDEX : 0;
    const elapsed = Math.max(0, now - (start || now)) % cycle;
    const from = current?.start===start && start && current.path!==path && place==='hub'
      ? current.trip?.[0] || current.path[current.index] : null;
    const trip=commute(map,from,path[index]);
    current = { start, free, path, index, trip, due:trip.length ? now+330 : now - elapsed + path[index].pause };
  }
  while(current.trip?.length && current.due<=now) {
    current.trip.shift();
    current.due+=current.trip.length?330:path[current.index].pause;
  }
  // Catch up on a visit to another part of the game, such as a trail.
  if (now > current.due + cycle) current.due += Math.floor((now - current.due) / cycle) * cycle;
  while (current.due <= now) {
    current.index = (current.index + 1) % path.length;
    current.due += path[current.index].pause;
  }
  return current;
}

export default function useRowanRounds({ place, meta, state, dispatch, playerRef, map, paused = false }) {
  const enabled = !!(meta.sunkistChapter && meta.townTourDone);
  const start = meta.rowanStartedAt;
  const free = meta.sunkistChapter === 'free';
  const path = rowanPath(state || { meta }, Date.now());
  const clock = useMemo(() => enabled ? clockFor(start, free, path, map, place) : null, [enabled, start, free, path, map, place]);
  const talkingTo = useRef(null);
  const detour = useRef([]);
  const [alternate, setAlternate] = useState(null);
  const [yielded, setYielded] = useState(null);
  const [tick, render] = useState(0);
  const [lines, setLines] = useState(null);
  const mapRef = useRef(map);
  mapRef.current = map;
  useLayoutEffect(() => {
    detour.current = [];
    setAlternate(null);
    setYielded(null);
  }, [path]);
  const frame = clock?.trip?.[0] || alternate || (clock && path[clock.index]);
  const here = frame?.place === place;
  const player = playerRef.current;
  const grown=meta.rowanWins===2;
  const group = yielded || frame?.actors;
  const visible = here && !group.some(actor => sameLaneTile(actor, player));
  const actors = useMemo(()=>visible ? grown ? group.map(a=>a.id==='cairnhound'
    ? {...a,name:'Cairn',spriteKey:'monolithound'} : a) : group : null,[visible,group,grown]);
  useLayoutEffect(() => {
    if (!clock || lines || paused) return undefined;
    let active = true;
    let timer;
    const advance = () => {
      if (!active) return;
      const now = Date.now();
      if (clock.due > now + 12) {
        timer = setTimeout(advance, clock.due - now);
        return;
      }
      const index = (clock.index + 1) % path.length;
      const me = playerRef.current;
      if(clock.trip?.length){
        const step=clock.trip[1] || path[clock.index];
        if(step.place===place && step.actors.some(p=>sameLaneTile(p,me))){
          clock.due=now+330;timer=setTimeout(advance,330);return;
        }
        clock.trip.shift();
        setYielded(null);
        clock.due=now+step.pause;
        render(n=>n+1);
        return;
      }
      const planned = path[index];
      // Keep the shared schedule accurate without rendering a whole other
      // room for every invisible footstep. Still render the arrival/departure
      // frame and any hourly route change.
      if (path[clock.index].place !== place && planned.place !== place &&
          !detour.current.length && rowanPath({ meta }, now) === path) {
        clock.index = index;
        clock.due = now + planned.pause;
        timer = setTimeout(advance, planned.pause);
        return;
      }
      if (!detour.current.length && planned.place === place && planned.actors.some(a => sameLaneTile(a, me))) {
        detour.current = walkAroundPlayer(mapRef.current, clock.index, me, path);
      }
      const next = detour.current[0] || planned;
      if (next.place === place && next.actors.some(a => sameLaneTile(a, me))) {
        clock.due = now + 340;
        timer = setTimeout(advance, 340);
        return;
      }
      talkingTo.current = null;
      setYielded(null);
      if (detour.current.length) {
        detour.current.shift();
        setAlternate(next);
        if (next.resume != null) clock.index = next.resume;
      } else {
        setAlternate(null);
        clock.index = index;
      }
      clock.due = now + next.pause;
      render(n => n + 1);
    };
    timer = setTimeout(advance, Math.max(20, clock.due - Date.now()));
    return () => { active = false; clearTimeout(timer); };
  }, [clock, tick, place, lines, paused, path, playerRef, meta]);
  const atStop = frame?.pause > 2000;
  const lookAt = (atStop || lines) && actors?.some(a => besideLaneActor(a, player)) ? player : null;
  const rendered = useMemo(() => actors?.map(a => {
    if (lookAt && besideLaneActor(a, lookAt)) return { ...a, facing: laneFacing(a, lookAt) };
    if (a.id === 'rowan' && atStop && !lines) return { ...a, smallTalk: grown ? greetings[frame.label]?.replaceAll('Shale','Cairn') : greetings[frame.label] };
    if (a.id === 'cairnhound' && atStop && actors[0].id === 'rowan') return { ...a, facing: laneFacing(a, actors[0]) };
    return a;
  }), [actors, atStop, frame, lines, lookAt, grown]);
  if (!clock) return null;

  const doorway = p => !!triggerForCode(tileAt(map, p.x, p.y));
  const greet = actor => {
    if (!actor || lines || !besideLaneActor(actor, playerRef.current)) return;
    const followup = actor.id === 'rowan' && state?.meta.practice ? rowanMemory(state) : null;
    if (actor.id === 'rowan' && state?.meta.practice) dispatch?.({ type: 'LANE_TALK', payload: { id: actor.id } });
    const finalName=t=>grown?t?.replaceAll('Shale','Cairn'):t;
    const story=meta.hallWins===4&&frame.label==='Pond Bench'
      ? 'Someone sat here this morning. First day, first loss. I saved them a seat just like I promised you.' : frame.text;
    setLines([{ speaker: actor.name, text: finalName(actor.id === 'rowan' ? story
      : place === 'gym' ? 'Shale plants all four paws on the gym floor. He’s ready for another round!'
        : place === 'cottage' ? 'Shale drops a smooth stone at your feet and nudges it toward the door.'
          : 'Shale trots over for a scratch, then turns to see where Rowan is going.') }, ...(followup ? [{ speaker: actor.name, text: finalName(followup) }] : [])]);
  };
  const nearby = actors?.filter(a => !doorway(a) && besideLaneActor(a, player)) || [];
  const actor = nearby.find(a => laneFacing(player, a) === player.facing) || nearby[0];
  const action = actor ? { x: actor.x, y: actor.y, label: actor.name,
    verb: actor.id === 'rowan' ? 'Talk to Rowan' : 'Greet '+actor.name,
    priority: true, onPress: () => greet(actor) } : null;
  return {
    actors: rendered || null,
    action, lines, finishTalk: () => { clock.due = Math.max(clock.due, Date.now() + 1000); setLines(null); },
    // Only pause for an intentional tap on a visible resident. A route to
    // another station should pass them without opening a conversation.
    approach: (x, y) => {
      const selected = actors?.find(a => a.x === x && a.y === y && !doorway(a));
      talkingTo.current = selected?.id;
      if (selected) clock.due = Math.max(clock.due, Date.now() + 9500);
    },
    makeRoom: next => {
      const hit = actors?.find(a => sameLaneTile(a, next));
      if (!hit || doorway(hit)) return true;
      if (talkingTo.current === hit.id) {
        talkingTo.current = null;
        greet(hit);
        return false;
      }
      const moved = laneYield(map, actors, playerRef.current, next, frame.actors);
      if (!moved) return false;
      setYielded(moved);
      return true;
    },
  };
}
