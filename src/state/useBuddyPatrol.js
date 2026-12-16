import {attraction, workoutMood} from '../data/bondArts';
import { useEffect, useRef, useState } from 'react';
import { fieldImpulse, buddyBehavior, disposition, distance, sniffOut, puddleAt, floorIsClear, wanderPath, KEEPSAKES, companionFind } from './buddyReducer';
import { worldClock } from './livingClock';
import { cue } from '../audio/livingSound';
import useReducedMotion from './useReducedMotion';

const LEASH = 130;
export function useBuddyPatrol({ enabled, member, map, player, state, dispatch, residents, at, tile }) {
  const reduce = useReducedMotion();
  const [event, setEvent] = useState(null);
  const latest = useRef(null);
  const identity = member?.id;
  const active = state.activeIndex;
  const floor = map.visualId || map.id;
  const available = !!(enabled && member && state.meta?.townTourDone);
  latest.current = { map, member, residents: residents || [], at, state, dispatch, player };
  const tick = useRef(0);
  const cardio=state.cardioSessions?.at(-1);
  const lastCardio=useRef(cardio?.id);
  useEffect(() => {
    setEvent(null);
    if (!available) return undefined;
    let timer;
    let disposed = false;
    const later = (fn, ms) => { timer = setTimeout(() => { if (!disposed) fn(); }, ms); };
    const observe = () => {
      const { map, member, residents, at, state, player, dispatch } = latest.current;
      const nearby = residents.find((npc) => npc.name && !npc.entering && distance(npc, at) <= 2);
      const clock = worldClock(state);
      const trait = disposition(member, active);
      const cycle = tick.current++;
      const readyToFind = member.buddy?.lastFind !== clock.dayKey && (member.buddy?.finds?.length || 0) < KEEPSAKES.length;
      const favoriteGate = (member.buddy?.favoriteTrail || 'maple') === (state.trails?.activeId || 'maple');
      let mood = buddyBehavior({ trait, map, clock, player, nearby, cycle, readyToFind, favoriteGate });
      const impulse = (map.id==='hub'||map.id==='district') && !nearby && mood!=='find'
        && fieldImpulse(member,trait,clock,cycle);
      if(impulse)mood=impulse.pose;
      const canRoam = !reduce && ['chase','find','run','watch','splash'].includes(mood);
      const pal=residents.find(n=>n.spriteKey && n.name && distance(n,at)<=trait.range+2);
      if(!impulse && !reduce && pal && cycle%3===1) mood='playmate';
      let path = canRoam ? wanderPath(map, at, player, residents, trait.range, cycle + player.x + player.y) : [];
      if(mood==='playmate'){
        path=distance(at,pal)===1?[]:sniffOut(map,at,player,residents,trait.range+1,p=>distance(p,pal)===1);
        if(!path.length && distance(at,pal)!==1)mood='watch';
      }
      if(mood==='splash' && canRoam){
        path=sniffOut(map,at,player,residents,trait.range+1,p=>puddleAt(map.grid[p.y][p.x],p.x,p.y));
        if(!path.length && !puddleAt(map.grid[at.y]?.[at.x],at.x,at.y))mood='watch';
      }
      const interest=!impulse && cycle%2===0 && !nearby && !['exercise','playmate','find'].includes(mood)
        && attraction(map,player,trait);
      if(interest){
        const home=interest.gap(at)===1;
        const around=home||reduce?[]:sniffOut(map,at,player,residents,trait.range+1,p=>interest.gap(p)===1);
        if(home||around.length){mood='inspect';path=around;}
      }
      const payload = { memberIndex: active, memberId: identity };
      const run = (i) => {
        const spot = path[i];
        if (spot && floorIsClear(latest.current.map, spot, [...latest.current.residents, player])) {
          setEvent({ spot, pose: mood === 'chase' ? 'chase' : 'run', pace: trait.pace });
          later(() => run(i + 1), trait.pace + 30);
          return;
        }
        let words=impulse?.words;
        if(mood==='inspect'&&interest.gap(path[i-1]||at)===1){
          setEvent({spot:path[i-1]||at,pose:interest.pose,words:interest.words,pace:trait.pace});
          later(()=>comeBack(i-2),interest.pose==='sleep'?4200:2300);
          return;
        }
        if (mood === 'meet' && nearby) {
          const familiar = member.buddy?.friends?.includes(nearby.name);
          words = (familiar ? 'Hi again, ' : 'Hello, ') + nearby.name + '!';
          if (!familiar) dispatch({ type: 'BUDDY_MEET', payload: { ...payload, friend: nearby.name } });
          cue('cry', member.id);
        }
        if (mood === 'playmate') {
          const peer=latest.current.residents.find(n=>n.id===pal.id);
          if(peer && distance(path[i-1] || at,peer)===1){
            cue('cry', member.id);
            words=(member.buddy?.friends?.includes(peer.name)?'Race again, ':'Play, ')+peer.name+'?';
            if(!member.buddy?.friends?.includes(peer.name))dispatch({type:'BUDDY_MEET',payload:{...payload,friend:peer.name}});
            const spot=path[i-1]||at;
            setEvent({spot,pose:'meet',words,pace:trait.pace});
            later(()=>{
              if(latest.current.residents.some(n=>n.id===peer.id&&distance(spot,n)===1)){
                cue('cry',peer.spriteKey);
                setEvent({spot,pose:'celebrate',words:peer.name+' chirps back!',pace:trait.pace});
              }
              later(()=>comeBack(i-2),1750);
            },1600);
            return;
          }
          mood='watch';
        }
        if (mood === 'splash') cue('water');
        if (!words && mood === 'celebrate') words = 'Trail time!';
        const collecting = mood === 'find';
        setEvent({ spot: path[i-1] || at, pose: mood, words, pace: trait.pace });
        function comeBack(j) {
          if (j >= 0 && floorIsClear(latest.current.map, path[j], latest.current.residents)) {
            setEvent({ spot: path[j], pose: 'run', pace: LEASH });
            later(() => comeBack(j-1), LEASH + 30);
            return;
          }
          if (mood==='find') {
            const keepsake = KEEPSAKES[companionFind(member, active, clock.dayKey)];
            dispatch({ type: 'BUDDY_FIND', payload });
            cue('cry', member.id);
            setEvent({ spot: at, pose: 'love', words: keepsake[0] + '!', pace: LEASH });
            later(() => { setEvent(null); later(observe, 3200); }, 3200);
          } else {
            setEvent(null);
            later(observe, 2700);
          }
        }
        later(() => comeBack(i-2), collecting ? 920 : mood === 'sleep' ? 5400 : 3200);
      };
      run(0);
    };
    if(cardio?.id && lastCardio.current!==cardio.id){
      lastCardio.current=cardio.id;
      const m=workoutMood(disposition(latest.current.member,active),cardio.station);
      setEvent({spot:latest.current.at,pose:m.pose,words:m.pose==='celebrate'?'Again!':'Together!',pace:300});
      later(()=>{setEvent(null);later(observe,2400);},2600);
    }else later(observe, 2950);
    return () => { disposed = true; clearTimeout(timer); };
  }, [active, identity, available, reduce, floor, player.x, player.y, cardio?.id, cardio?.station]);
  const valid = available && event && (!event.spot || !residents?.some((r) => distance(r, event.spot) === 0));
  const visual = valid ? event.spot : at;
  useEffect(() => {
    if (!available || !tile) return undefined;
    tile.current = visual;
    return () => { tile.current = null; };
  }, [available, visual, tile]);
  return { visual, pose: valid && event.pose || null, words: valid && event.words, pace: valid ? event.pace : null };
}

