import React, { useRef, useState } from 'react';
import { CompanionStatus, WorldScreen, DialogueBox } from '../components';
import { GARDEN_COTTAGE, HUB, interactionAt, isWalkable, tileAt } from '../data/maps';
import { playSfx } from '../audio';
import useNeighbours from '../state/useNeighbours';
import { visitCounter, cottageGuide, EAST, errandHint, LANE_MAP, MILL_HOUSE, VACANT_MILL } from '../data/neighbours';
import useRowanRounds from '../state/useRowanRounds';
import { useCompanion, useGame } from '../state';
import useWorldTransition from '../state/useWorldTransition';
import { useNav } from './navContext';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';

export default function GardenCottageScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const lane = state.meta.lane || {};
  const mill = !!(params.mill && state.meta.sunkistChapter);
  const east = state.meta.townTourDone && Object.hasOwn(EAST,params.east) && EAST[params.east];
  const room = east ? (lane.planter===4 ? east.planted : east.room) : mill ? (lane.moved ? MILL_HOUSE : VACANT_MILL) : GARDEN_COTTAGE;
  const address = east ? room.visualId : mill ? 'mill' : 'cottage';
  const [lines, setLines] = useState(null);
  const companion = useCompanion();
  const { navigate } = useNav();
  const transition = useWorldTransition(room.visualId);
  const [player, setPlayer] = useState(() => recallSpot(address, room.spawn,
    ({ x, y }) => isWalkable(room, x, y)));
  const [inspected, setInspected] = useState(null);
  const playerRef = useRef(player);

  const rounds = useRowanRounds({ place: address, meta: state.meta, state, dispatch, map: room, playerRef, paused: !!lines });
  const neighbors = useNeighbours({ enabled: mill || !!east, place: address, state, dispatch, map: room, playerRef, paused: !!lines, navigate });
  const move = (dir) => {
    if (rounds?.lines || neighbors.lines || lines || transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    const walkable = isWalkable(room, nx, ny);

    if (walkable && ((rounds && !rounds.makeRoom({ x: nx, y: ny })) || !neighbors.makeRoom({ x: nx, y: ny }))) return false;
    const next = walkable ? { x: nx, y: ny, facing: dir } : { x, y, facing: dir };
    playerRef.current = next;
    setPlayer(next);
    rememberSpot(address, next);

    if (walkable && tileAt(room, nx, ny) === 'X') {
      playSfx('confirm');
      transition.schedule(() => {
        forgetSpot(address);
        rememberSpot('hub', east ? east.approach : mill ? LANE_MAP.anchors.fromMill : HUB.anchors.fromCottage);
        navigate('hub');
      }, 130);
      return false;
    }

    const station = walkable ? null : interactionAt(room, nx, ny);
    setInspected(station);
    if (!mill && !east && nx === 1 && ny === 7 && lane.met?.beck && !lane.boards) {
      dispatch({ type: 'LANE_BOARDS' });
      setLines([{ speaker: 'Behind the fern', text: 'There’s a stack of planks wrapped in twine, marked “For Beck.” You carry it outside to help with the pond bridge.' }]);
      return false;
    }
    if (station?.passage && state.meta.sunkistChapter && state.meta.townTourDone) {
      const id = station.passage;
      const result = visitCounter(state, id);
      if (result.changes) dispatch({ type:'LANE_PASSAGE', payload:{id} });
      playSfx('confirm');
      setLines([{ speaker:station.label, text:result.text }]);
      return false;
    }
    if (east && station?.errand != null) {
      const next = lane.planter || 0;
      if (next === station.errand) dispatch({ type:'LANE_PLANTER', payload:{id:next} });
      setLines([{ speaker:east.label, text:next===station.errand ? station.words : errandHint(lane) }]);
      return false;
    }
    if (station?.words) setLines([{ speaker: station.label, text: station.words }]);
    if (station?.screen) {
      playSfx('confirm');
      transition.schedule(() => navigate(station.screen, station.params || {}), 140);
    }
    return walkable;
  };

  const guide = east ? east.guide : !state.meta.townTourDone || !state.meta.sunkistChapter ? []
    : !mill ? cottageGuide('cottage',7,5) : lane.moved ? cottageGuide('mill',3,5) : cottageGuide('mill',8,1);
  return (
    <WorldScreen map={room} prominentObjective={!!east} stationGuide={guide} showControl={!lines && !rounds?.lines && !neighbors.lines}
      dialogue={rounds?.lines ? <DialogueBox lines={rounds.lines} onComplete={rounds.finishTalk} />
        : neighbors.lines ? <DialogueBox lines={neighbors.lines} onComplete={neighbors.finishTalk} />
        : lines ? <DialogueBox lines={lines} onComplete={() => setLines(null)} /> : null}
      townResidents={mill || east ? neighbors.actors : rounds?.actors} residentAction={mill || east ? neighbors.action : rounds?.action}
      onResidentApproach={mill || east ? neighbors.approach : rounds?.approach}
      player={player} onMove={move}
      menu={east && params.east==='leagueHall' ? [{label:'Town Hall · Travel desk',value:'station',sublabel:'save a stop or plan a journey'}] : []}
      onSelect={item=>navigate(item.value)}
      place={east ? east.label : mill ? "Mill House" : "Garden Cottage"}
      objective={east ? (east.guide[0].stations[1].label + ' on the left · ' + (lane.planter===4 ? east.guide[0].stations[2].label + ' on the right' : errandHint(lane))) : inspected?.label || (mill ? lane.moved ? 'Learn Kit’s echo call at the workbench. Oren and Kit return at dusk.' : 'Open Kit’s chest for a cave melody. Meet Oren on the south road.'
        : lane.met?.beck && !lane.boards ? 'Check the potted fern on the lower left wall.' : 'Browse the field shelf, open the trail almanac, or sit with your companion.')}
      status={<CompanionStatus companion={companion} stats={state.stats} />} />
  );
}
