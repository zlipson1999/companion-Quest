import React, { useRef, useState } from 'react';
import { CompanionStatus, DialogueBox, WorldScreen } from '../components';
import { useCompanion, useGame } from '../state';
import { interactionAt, isWalkable, tileAt } from '../data/maps';
import { CAVERNS, arrival, caveBattle, mossStep } from '../data/glimmerdeep';
import { visitCounter } from '../data/neighbours';
import { surveyCount } from '../data/passage';
import { playSfx } from '../audio';
import { useNav } from './navContext';
import useWorldTransition from '../state/useWorldTransition';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';

function initialPosition(trip) {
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
  const [player,setPlayer] = useState(()=>initialPosition(state.meta.travel));
  const [lines,setLines] = useState(null);
  const current = useRef(player);
  const room = CAVERNS[player.area];
  const transition = useWorldTransition(room.visualId);
  const book = state.meta.lane?.passage || {};
  function stand(point) {
    current.current = point;
    rememberSpot('caverns',point);
    setPlayer(point);
  }
  const record = id => dispatch({type:'LANE_PASSAGE',payload:{id}});
  function cross(up) {
    playSfx('confirm');
    transition.schedule(() => {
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
    const battle = caveBattle(room,key);
    stand({...current.current,quiet:10,rustle:0,footsteps:0});
    playSfx('encounter');
    transition.schedule(()=>toBattle(battle),125);
  }
  function inspect(thing) {
    if (!thing) return;
    const {kind,label} = thing;
    const speak = text => setLines([{speaker:label,text}]);
    if (kind==='gate') return speak('NOT OPEN YET. The first houses are up. Choose Town stops for the coastal trails and the road east. The caves lie south.');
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
    menu={room.visualId==='alder' ? [{label:'Town stops',value:'station',sublabel:'coastal trails, roads and save point'}] : []}
    onSelect={item=>navigate(item.value)}
    objective={objective} stationGuide={room.stations} showControl={!lines}
    dialogue={lines ? <DialogueBox lines={lines} onComplete={()=>setLines(null)}/> : null}
    status={<CompanionStatus companion={companion} stats={state.stats}/>} />;
}
