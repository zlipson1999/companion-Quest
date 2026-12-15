// The south crossing is a place in its own right. Walk north past the lamps to reach Lantern Hollow.
import React, { useRef, useState } from 'react';
import { CompanionStatus, DialogueBox, WorldScreen } from '../components';
import { useCompanion, useGame } from '../state';
import { interactionAt, isWalkable, tileAt } from '../data/maps';
import { LANE_MAP, SOUTH_TUNNEL as room } from '../data/neighbours';
import { playSfx } from '../audio';
import { useNav } from './navContext';
import useWorldTransition from '../state/useWorldTransition';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';

const stations = [{ heading:'South Tunnel', stations:[
  { label:'Glimmerdeep Caves', at:room.anchors.cave, approach:{ x:4, y:1 } },
  { label:'Sunkist Lane', at:room.anchors.return, approach:{ x:4, y:11 } },
] }];

export default function SouthTunnelScreen() {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const { navigate } = useNav();
  const transition = useWorldTransition(room.visualId);
  const [lines, setLines] = useState(null);
  const [player, setPlayer] = useState(() => recallSpot(room.id, state.meta.travel?.north===false ? {x:4,y:2,facing:'down'} : room.spawn,
    p => isWalkable(room, p.x, p.y) && tileAt(room, p.x, p.y) !== 'X'));
  const current = useRef(player);
  const move = dir => {
    if (lines || transition.isBlocked()) return false;
    const from = current.current;
    const x = from.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0);
    const y = from.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0);
    const open = isWalkable(room,x,y);
    const next = open ? { x, y, facing:dir } : { ...from, facing:dir };
    current.current = next;
    setPlayer(next);
    if (!open) {
      const thing = interactionAt(room,x,y);
      if (thing?.screen === 'caverns') {
        playSfx('confirm');
        transition.schedule(() => {
          forgetSpot('caverns');
          rememberSpot(room.id, {x:4,y:2,facing:'down'});
          dispatch({type:'TRAVEL_STEP',payload:{id:'lantern'}});
          navigate('caverns');
        }, 140);
      }
      if (thing?.words) setLines([{ speaker:thing.label, text:thing.words }]);
      return false;
    }
    if (tileAt(room,x,y) === 'X') {
      playSfx('confirm');
      transition.schedule(() => {
        forgetSpot(room.id);
        rememberSpot('hub', LANE_MAP.anchors.fromTunnel);
        dispatch({type:'TRAVEL_STEP',payload:{id:'sunkist'}});
        navigate('hub');
      }, 135);
      return false;
    }
    rememberSpot(room.id,next);
    return true;
  };
  return <WorldScreen map={room} player={player} onMove={move} place="South Tunnel"
    objective={player.y <= 5 ? 'Follow the blue crystals north into Glimmerdeep. South to Sunkist Lane.'
      : 'Follow the lamps north into Glimmerdeep Caves.'}
    showControl={!lines} stationGuide={stations}
    dialogue={lines ? <DialogueBox lines={lines} onComplete={() => setLines(null)} /> : null}
    status={<CompanionStatus companion={companion} stats={state.stats} />} />;
}
