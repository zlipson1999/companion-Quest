import { useEffect, useMemo, useRef, useState } from 'react';
import { streetResidents, streetStep, sameSpot, yieldSpace } from '../data/streetLife';
import useReducedMotion from './useReducedMotion';

// All walkers in the same space share one timer. A tapped neighbour waits
// for the player. Crossing their route must never cancel a guided walk.
export default function useStreetLife(town, garden, playerRef, hour, paused, talk, light) {
  const reduced=useReducedMotion();
  const focus=useRef(null);
  const [,draw]=useState(0);
  const crowd=useMemo(()=>{
    const people=streetResidents(town,garden,hour);
    return {actors:people.map(a=>{
      if(!sameSpot(a,playerRef.current))return a;
      const step=(a.step+1)%a.path.length;
      return {...a,step,...a.path[step]};
    }),beat:0};
  },[town,garden,hour,playerRef]);
  useEffect(()=>{
    if(paused){focus.current=null;return undefined;}
    const timer=setInterval(()=>{
      if(focus.current && Date.now()>focus.current.until)focus.current=null;
      crowd.actors=streetStep(crowd.actors,playerRef.current,focus.current?.id,++crowd.beat);
      draw(v=>v+1);
    },light||reduced?1350:730);
    return ()=>clearInterval(timer);
  },[crowd,playerRef,paused,reduced,light]);

  const me=playerRef.current;
  const near=crowd.actors.filter(a=>Math.abs(me.x-a.x)+Math.abs(me.y-a.y)===1);
  const speaker=near.find(a=>focus.current?.id===a.id) || near.find(a=>
    (a.x>me.x?'right':a.x<me.x?'left':a.y>me.y?'down':'up')===me.facing) || near[0];
  function greet(person){
    focus.current=null;
    crowd.actors=crowd.actors.map(a=>a.id===person.id?{...a,smallTalk:null,wait:2,
      facing:a.x>me.x?'left':a.x<me.x?'right':a.y>me.y?'up':'down'}:a);
    talk(person);
  }
  return {
    actors:crowd.actors,
    action:speaker&&{x:speaker.x,y:speaker.y,label:speaker.role,verb:'Talk to '+speaker.name,
      priority:focus.current?.id===speaker.id,onPress:()=>greet(speaker)},
    approach(x,y){
      const a=crowd.actors.find(person=>person.x===x&&person.y===y);
      focus.current=a?{id:a.id,until:Date.now()+8500}:null;
    },
    pass(from,to){
      const a=crowd.actors.find(person=>sameSpot(person,to));
      if(a && a.id===focus.current?.id){greet(a);return false;}
      crowd.actors=yieldSpace(crowd.actors,from,to);
      return true;
    },
  };
}
