import { useLayoutEffect, useRef, useState } from 'react';
import { sameLaneTile, laneFacing, laneDistance, besideLaneActor } from '../data/laneRoutine';
import { community, stroll, streetPath, streetExchange, streetFrame, frontStep } from '../data/neighbours';
import { isWalkable, triggerForCode, tileAt } from '../data/maps';
import { neighbourTalk, festivalRoute, FESTIVALS } from './laneReducer';
import { worldClock } from './livingClock';

// Short-lived positions let the almanac close without resetting the street.
let recent;
const standing = point => point.aside || point.walk || stroll(point.route,point.step);
export default function useNeighbours({ enabled, state, dispatch, playerRef, map, rounds, place = 'hub', paused, navigate, toBattle }) {
  const clock = worldClock(state);
  const lane = state.meta.lane || {};
  const stamp=state.meta.rowanStartedAt;
  const keep=place==='hub' && enabled && stamp;
  const resume=keep && recent?.stamp===stamp && Date.now()-recent.time<90000;
  const visits = useRef(resume ? recent.positions : {});
  const lastHour=useRef(resume ? recent.hour : clock.hour);
  const beat=useRef(0);
  const selected = useRef(null);
  const [message, say] = useState(null);
  const [, redraw] = useState(0);
  const me = playerRef.current;
  const routes = enabled ? community(lane, clock.hour, place) : [];
  const actors = [];
  const positions = visits.current;
  const switching=!!keep && lastHour.current!==clock.hour;
  if(keep)recent={stamp,positions,hour:clock.hour,time:Date.now()};
  lastHour.current=clock.hour;
  for(const [id,p] of Object.entries(positions)){
    if(routes.some(r=>r.id===id)) continue;
    if(!keep || (id==='button' && lane.rescue==='found')){ delete positions[id];continue; }
    if(!p.leaving){
      const start=standing(p);
      const goal=frontStep(id);
      if(sameLaneTile(start,goal)){delete positions[id];continue;}
      positions[id]={...p,walk:start,goal,leaving:true,path:streetPath(map,start,goal)};
    }
  }
  const activeRoutes=routes.concat(Object.values(positions).filter(p=>p.leaving&&!routes.some(r=>r.id===p.route.id)).map(p=>p.route));
  const taken = p => sameLaneTile(p, me) || rounds?.actors?.some(a => sameLaneTile(a, p)) || actors.some(a => sameLaneTile(a, p));
  activeRoutes.forEach(route => {
    let current = positions[route.id];
    if (!current || current.route !== route || (current.leaving && routes.includes(route))) {
      const start=current && keep ? standing(current) : switching ? frontStep(route.id) : null;
      let step = 0;
      while (step < 9 + route.track.length && taken(stroll(route, step))) step++;
      current = { route, step };
      const goal=stroll(route,step);
      if(start && !sameLaneTile(start,goal)){
        current.walk=streetFrame(route,start,start);
        current.path=streetPath(map,start,goal);
        current.goal=goal;
      }
      positions[route.id] = current;
    }
    const actor = standing(current);
    if (taken(actor)) return;
    actors.push(message?.id === actor.id ? { ...actor, smallTalk: null, pose: 'talk', facing: laneFacing(actor, me) } : actor);
  });
  const exchange=!message && streetExchange(actors,beat.current);
  if(exchange){
    const {speaker,target,words}=exchange;
    actors[actors.indexOf(speaker)]={...speaker, smallTalk:words, facing:laneFacing(speaker,target),pose:speaker.pose==='sit'?'sit':'talk'};
    actors[actors.indexOf(target)]={...target, smallTalk:null, pose:target.pose==='sit'?'sit':'listen', facing:laneFacing(target,speaker)};
  }
  const frozen = !!(message || paused || rounds?.lines);
  const live = useRef();
  live.current = { routes:activeRoutes, actors, others: rounds?.actors || [] };
  const commuting=activeRoutes.some(r=>positions[r.id]?.walk);
  useLayoutEffect(() => {
    if (!enabled || frozen) return undefined;
    let active = true;
    const timer = setInterval(() => {
      if (!active) return;
      const { actors: walkers, routes: paths, others } = live.current;
      const occupied = [playerRef.current, ...others, ...walkers];
      beat.current++;
      let changed = walkers.length>1 && [0,6,12].includes(beat.current%28);
      const chat=streetExchange(walkers,beat.current);
      for (const r of paths) {
        if (selected.current?.id === r.id && selected.current.until > Date.now()) continue;
        const point = positions[r.id];
        if (!point || (chat && [chat.target.id,chat.speaker.id].includes(r.id) && !point.walk))continue;
        if(point.walk){
          const start=standing(point);
          const blockers=occupied.filter(o=>o.id!==r.id);
          if(sameLaneTile(start,point.goal)){
            if(point.leaving)delete positions[r.id];
            else {point.walk=null;point.aside=null;}
            changed=true;continue;
          }
          if(!point.path?.length||blockers.some(o=>sameLaneTile(o,point.path[0]))){
            point.path=streetPath(map,start,point.goal,blockers);
          }
          if(!point.path.length)continue;
          point.walk=streetFrame(r,start,point.path.shift());
          point.aside=null;
          occupied.push(point.walk);
          changed=true;continue;
        }
        const next = stroll(r, point.step + (point.aside ? 0 : 1));
        if (occupied.some(o => o.id !== r.id && sameLaneTile(o, next))) continue;
        // Keep the original timing but avoid a full world update when
        // every resident is paused on the same frame or blocked.
        if (point.aside || next !== stroll(r, point.step)) changed = true;
        if (point.aside) point.aside = null;
        else point.step++;
        occupied.push(next);
      }
      if (changed) redraw(n => n + 1);
    }, commuting ? 360 : 540);
    return () => { active = false; clearInterval(timer); };
  }, [enabled, frozen, positions, playerRef, commuting, map]);

  const talk = actor => {
    if (frozen || !besideLaneActor(actor, playerRef.current)) return;
    selected.current = null;
    const id = actor.id;
    say({ id, lines: neighbourTalk(state, id) });
    dispatch({ type: 'LANE_TALK', payload: { id } });
  };
  const nearby = actors.filter(a => besideLaneActor(a, me));
  const front = nearby.find(a => laneFacing(me, a) === me.facing) || nearby[0];
  const action = front && { x: front.x, y: front.y, label: front.name, priority: true,
    verb: (front.spriteKey ? 'Greet ' : 'Talk to ') + front.name, onPress: () => talk(front) };
  const festival = lane.festival?.day === clock.dayKey && !lane.festival.done && lane.festival;
  const pending = festival && festivalRoute(festival).filter(l => !festival.lamps.includes(l.name));
  return {
    actors, lines: message?.lines, action, clock,
    objective: pending?.length ? FESTIVALS[festival.season] + ' · ' + pending[0].clue
      : lane.boards && !lane.bridge ? 'Bring the planks back to Beck' : lane.rescue === 'found' ? 'Take Button back to Nia' : null,
    finishTalk() {
      say(null);
      if (message.id === 'finch' && place==='hub') navigate('laneLife', { tab: 'Market' });
      if (message.id === 'glim') toBattle({ targetId: 'lanternbud', hp: 42, xp: 26, bond: 6, catchRate: 0.65, isCompanion: true, stageTone: 'grass', from: 'hub' });
    },
    passLamp(p) {
      const lamp = pending && pending.find(l => sameLaneTile(p, l));
      if (!lamp) return;
      dispatch({ type: 'LANE_LIGHT', payload: { id: lamp.name } });
      say({ lines: [{ speaker: lamp.name, text: pending.length === 1
        ? 'All three lamps glow. A fiddle plays, and the neighbors cheer. You take home a festival seal and a Bramble Blend.'
        : 'A wick catches! ' + (pending.length === 2 ? 'One lantern left.' : 'Two lanterns left.') }] });
    },
    approach(x, y) {
      const actor = actors.find(a => a.x === x && a.y === y);
      selected.current = actor ? { id: actor.id, until: Date.now() + 9500 } : null;
    },
    makeRoom(next) {
      const hit = actors.find(a => sameLaneTile(a, next));
      if (!hit) return true;
      if (selected.current?.id === hit.id && selected.current.until > Date.now()) {
        talk(hit);
        return false;
      }
      const point = positions[hit.id];
      const normal = point.walk || stroll(point.route, point.step);
      const side = [[1,0],[-1,0],[0,1],[0,-1]].map(([x,y]) => ({ x: next.x+x, y: next.y+y }))
        .find(p => !taken(p) && laneDistance(p, normal) <= 1 && isWalkable(map,p.x,p.y) && !triggerForCode(tileAt(map,p.x,p.y)));
      if (!side) { talk(hit); return false; }
      if(point.walk)point.path=[];
      point.aside = { ...hit, ...side, smallTalk: null, pose: null, facing: laneFacing(hit, side) };
      return true;
    },
  };
}
