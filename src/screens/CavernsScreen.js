import React, { useRef, useState, useMemo } from 'react';
import { CompanionStatus, DialogueBox, WorldScreen } from '../components';
import { useCompanion, useGame } from '../state';
import { interactionAt, isWalkable, tileAt } from '../data/maps';
import { CAVERNS, arrival, cavernEncounter, mossStep, vaultMap, shove, balanced, minePass, vaultGuardian } from '../data/glimmerdeep';
import { visitCounter } from '../data/neighbours';
import { surveyCount } from '../data/passage';
import { playSfx } from '../audio';
import { useNav } from './navContext';
import useWorldTransition from '../state/useWorldTransition';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';

function initialPosition(trip, vault) {
  if(trip?.chamber==='vault')return recallSpot('caverns',arrival(vault,true),p=>p.area==='vault' && isWalkable(vault,p.x,p.y) && p.y<24);
  const savedArea=trip?.chamber || (trip?.town==='alder' ? 'alder' : null);
  const start=Object.hasOwn(CAVERNS,savedArea) ? CAVERNS[savedArea] : CAVERNS.lantern;
  return recallSpot('caverns',arrival(start,start.visualId==='alder' || trip?.north!==false), ({area,x,y}) =>
    (!savedArea || savedArea===area) &&
    Object.hasOwn(CAVERNS,area) && isWalkable(CAVERNS[area],x,y) && tileAt(CAVERNS[area],x,y) !== 'X');
}

export default function CavernsScreen() {
  const {state,dispatch} = useGame();
  const companion = useCompanion();
  const {navigate,toBattle} = useNav();
  const passage=state.meta.lane?.passage;
  const book=passage || {};
  const vault=useMemo(()=>vaultMap(passage || {}),[passage]);
  const [player,setPlayer] = useState(()=>initialPosition(state.meta.travel,vault));
  const [lines,setLines] = useState(null);
  const current = useRef(player);
  const room = player.area==='vault'?vault:CAVERNS[player.area];
  const transition = useWorldTransition(room.visualId);
  function stand(point) {
    current.current = point;
    rememberSpot('caverns',point);
    setPlayer(point);
  }
  const record = id => dispatch({type:'LANE_PASSAGE',payload:{id}});
  function cross(up) {
    playSfx('confirm');
    transition.schedule(() => {
      if(player.area==='vault'){
        dispatch({type:'MINE_DOOR'});
        stand({...arrival(CAVERNS.lantern,true),x:12,y:16,facing:'down'});
        return;
      }
      const next = up ? room.after : room.before;
      if (!next) {
        record('leave');
        dispatch({type:'TRAVEL_STEP',payload:{id:'tunnel'}});
        forgetSpot('caverns');
        rememberSpot('tunnel',{x:4,y:2,facing:'down'});
        navigate('tunnel');
        return;
      }
      if (next === 'alder') record('cross');
      dispatch({type:'TRAVEL_STEP',payload:{id:next}});
      stand(arrival(CAVERNS[next],up));
    },140);
  }
  function encounter(key) {
    if (!companion) return;
    const battle = key==='keeper'?vaultGuardian:cavernEncounter(room,key);
    stand({...current.current,quiet:10,rustle:0,footsteps:0});
    playSfx('encounter');
    transition.schedule(()=>toBattle(battle),125);
  }
  function inspect(thing) {
    if (!thing) return;
    const {kind,label} = thing;
    const speak = text => setLines([{speaker:label,text}]);
    if(kind==='log')return speak('Shift 62. The pump crew hid their door in the blue vein just south of the cart. Knock there. The weights inside must point toward the falls.');
    if(kind==='history')return speak('Shift 63. The flood came at midnight. Rowan and his little hound led every miner up the east stairs. We left the Keeper on watch. The last car still waits for its driver.');
    if(kind==='seam'){
      playSfx('confirm');
      return transition.schedule(()=>{dispatch({type:'MINE_DOOR'});stand(arrival(vault,true));},140);
    }
    if(kind==='lift'){
      if(!minePass(book)) return speak('The brake is locked. Reach Alder Reach and earn the trust of the Amber Keeper. A ledger lies below the abandoned mine cart.');
      const west=player.area==='windrise';
      return transition.schedule(()=>{
        dispatch({type:'MINE_LIFT'});
        stand({...arrival(CAVERNS[west?'lantern':'windrise'],true),x:west?15:14,y:west?21:19});
      },180);
    }
    if(kind==='crank'){
      if(balanced(book))return speak('The two counterweights have locked into place.');
      dispatch({type:'MINE_RESET'});
      stand(arrival(vault,true));
      return speak('The winch pulls both rocks back onto the starting marks.');
    }
    if(kind==='altar'){
      if(book.guardian)return speak('The Keeper is resting beneath the stone. You hear three notes coming from far beyond the falls.');
      if(!balanced(book))return speak('Two brass sockets. Two weights. Push from below, toward the falls.');
      return encounter('keeper');
    }
    if(kind==='weight'){
      if(balanced(book))return speak('The weights are locked. The amber heart is glowing.');
      const {x,y}=thing;
      const payload={x,y,dx:x-current.current.x,dy:y-current.current.y};
      if(!shove(book,payload))return speak('The rock stops at the edge of its track. Use the west winch to reset both weights.');
      dispatch({type:'MINE_PUSH',payload});
      playSfx('confirm');stand({...current.current,x,y});return;
    }
    if (kind==='gate') return transition.schedule(()=>navigate('district'),120);
    if (kind==='bell') {
      if (!book.song) return speak('Three marks on the brass. “Play Kit’s tune.” Look inside Mill House on Sunkist Lane.');
      return encounter('whistlet');
    }
    const id = kind==='stone' ? room.visualId : kind;
    const visit = visitCounter(state,id);
    if (!visit) return;
    if (visit.changes) { record(id); playSfx('confirm'); }
    speak(visit.text);
  }
  function move(dir) {
    if (lines || transition.isBlocked()) return false;
    const from=current.current;
    const x=from.x+Number(dir==='right')-Number(dir==='left');
    const y=from.y+Number(dir==='down')-Number(dir==='up');
    const tile=tileAt(room,x,y);
    if (tile==='X') {
      cross(y===room.north.y);
      return false;
    }
    if (!isWalkable(room,x,y)) {
      stand({...from,facing:dir});
      inspect(interactionAt(room,x,y));
      return false;
    }
    const step=mossStep(from,tile,!room.pool || book.mint || !companion);
    stand({x,y,area:from.area,facing:dir,quiet:step.quiet,rustle:step.rustle,footsteps:step.footsteps});
    if (step.encounter) { encounter(); return false; }
    return true;
  }
  const objective=room.visualId==='alder' && book.letter ? 'Finch’s letter goes in the red postbox by the gate.'
    : player.rustle && tileAt(room,player.x,player.y)===',' ? 'The moss is rustling. Something is close.'
      : room.hint;
  const title=room.title + (room.after ? ' · '+surveyCount(book)+'/3' : '');
  return <WorldScreen key={room.visualId} map={room} place={title} player={player} onMove={move}
    menu={room.visualId==='alder' ? [{label:'Explore Alder Reach',value:'district'},{label:'Town stops',value:'station',sublabel:'coastal trails, roads and save point'}] : []}
    onSelect={item=>navigate(item.value)}
    objective={objective} stationGuide={room.stations} showControl={!lines}
    dialogue={lines ? <DialogueBox lines={lines} onComplete={()=>setLines(null)}/> : null}
    status={<CompanionStatus companion={companion} stats={state.stats}/>} />;
}
