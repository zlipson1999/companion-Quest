// Sunkist Lane. The world fills the phone and scrolls under you; the objective
// ribbon, the menu button and the stick sit on top of it.
//
// This used to be a map in the top half with fourteen destinations listed
// underneath, which made the gym decoration — everything the room
// stands for was one tap away down there. What is left in the menu is places
// you go and the two lines that are not places at all.

import React, { useLayoutEffect, useRef, useState } from 'react';
import { WorldScreen, CompanionStatus, DialogueBox } from '../components';
import { useGame, useCompanion } from '../state';
import { isPracticeMode } from '../state/practice';
import { useNav } from './navContext';
import { playSfx } from '../audio';
import { HUB, TOWN_PLACES, isWalkable, tileAt, triggerForCode, interactionAt, interactionFrom } from '../data/maps';
import { recallSpot, rememberSpot } from './placeMemory';
import useWorldTransition from '../state/useWorldTransition';
import useRowanRounds from '../state/useRowanRounds';
import useLaneResidents from '../state/useLaneResidents';
import useNeighbours from '../state/useNeighbours';
import { LANE_MAP, BRIDGE_MAP, LANE_PLACES } from '../data/neighbours';

const MENU = [
  { label: 'Trails', value: 'world', sublabel: 'regions, pins, Wardens' },
  { label: 'Quest Fitness', value: 'gym', sublabel: 'train, cardio, coach' },
  { label: 'Go Home', value: 'rest', sublabel: 'sleep upstairs' },
  { label: 'Team', value: 'party', sublabel: 'companions' },
  { label: 'Options', value: 'options', sublabel: 'settings' },
  { label: 'Title', value: 'title', sublabel: 'main menu' },
];

export const TRAIL_ARRIVAL_STEPS = HUB.trailArrival;
export const TRAIL_ARRIVAL_STEP_MS = 180;

export default function HubScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const { navigate, toBattle } = useNav();
  const transition = useWorldTransition(HUB.visualId);

  const arrivingFromTrail = params.entry === 'trail';
  const escort = Boolean(isPracticeMode() && state.meta.sunkistChapter);
  const tourReady = state.meta.sparDone && state.meta.homeTourDone;
  const townTourDone = state.meta.townTourDone;
  const alive = !!(escort && state.meta.practice && townTourDone);
  const map = alive ? (state.meta.lane?.bridge ? BRIDGE_MAP : LANE_MAP) : HUB;
  const spawn = tourReady && !townTourDone ? HUB.anchors.fromHouse : { ...HUB.spawn, facing: 'down' };
  const [player, setPlayer] = useState(() => arrivingFromTrail
    ? TRAIL_ARRIVAL_STEPS[0]
    : escort && tourReady && !townTourDone ? spawn : recallSpot('hub', spawn, (s) => isWalkable(map, s.x, s.y))
  );
  const [arrivalLocked, setArrivalLocked] = useState(arrivingFromTrail);
  const [notice, setNotice] = useState(null);
  const [facingThing, setFacingThing] = useState(null);
  const playerRef = useRef(player);
  const rounds = useRowanRounds({ place: 'hub', meta: state.meta, map, state, dispatch, playerRef, paused: arrivalLocked || !!notice });
  const guidedResidents = useLaneResidents({
    available: tourReady && !arrivalLocked && !rounds, toured: townTourDone, player, playerRef, escort, onWalk: (position) => apply(position),
  });
  const residents = rounds || guidedResidents;
  const neighbors = useNeighbours({ enabled: alive && !arrivalLocked, paused: !!notice, state, dispatch, playerRef, map, rounds, navigate, toBattle });
  const talking = notice || residents.lines || neighbors.lines;
  const faces = neighbors.actors.length ? [...(residents.actors || []), ...neighbors.actors] : residents.actors;
  const choices = alive ? [{ label:'Trail junction', value:'junction', sublabel:'Orchard Common · three local paths' }, { label:'Town stops', value:'station', sublabel:'local trails, roads and save point' }, { label:'The Missing Chorus', value:'story', sublabel:'Rowan’s signal book' }, { label: 'Around town', value: 'laneLife', sublabel: 'neighbors, news and events' }, ...MENU] : MENU;
  const tourFinished = guidedResidents.finished;
  useLayoutEffect(() => {
    if (tourFinished && !townTourDone) dispatch({ type: 'MARK_META', payload: escort ? { townTourDone: true, rowanStartedAt: Date.now() } : { townTourDone: true } });
  }, [dispatch, escort, tourFinished, townTourDone]);
  const apply = (np) => {
    playerRef.current = np;
    setPlayer(np);
    rememberSpot('hub', np);
  };

  useLayoutEffect(() => {
    if (!arrivingFromTrail) return undefined;
    let active = true;
    const timers = TRAIL_ARRIVAL_STEPS.slice(1).map((step, index) => setTimeout(() => {
      if (!active) return;
      playerRef.current = step;
      setPlayer(step);
      rememberSpot('hub', step);
      if (index === TRAIL_ARRIVAL_STEPS.length - 2) setArrivalLocked(false);
    }, TRAIL_ARRIVAL_STEP_MS * (index + 1)));
    return () => { active = false; timers.forEach(clearTimeout); };
  }, [arrivingFromTrail]);

  const move = (dir) => {
    if (residents.guiding || arrivalLocked || talking || transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    if (!isWalkable(map, nx, ny)) {
      apply({ x, y, facing: dir });
      // The lane has things on it now, and the same rule applies outdoors as
      // in: what you walk into is what you use. Some of them only have
      // something to SAY — a signpost that opened a menu would be a menu — so
      // the label goes to the ribbon and nothing is navigated.
      const thing = interactionFrom(map, nx, ny, { x, y });
      setFacingThing(thing || (interactionAt(map, nx, ny) ? { label: 'Walk around to the open side to use it.' } : null));
      if (thing?.words) {
        setNotice([{ speaker:thing.label, text:thing.words }]);
        return false;
      }
      if (thing && thing.screen) {
        playSfx('confirm');
        transition.schedule(() => {
          if (thing.screen==='tunnel') dispatch({type:'TRAVEL_STEP',payload:{id:'tunnel'}});
          navigate(thing.screen, thing.params || {});
        }, 140);
      }
      return false;
    }
    if (!residents.makeRoom({ x: nx, y: ny }) || !neighbors.makeRoom({ x: nx, y: ny })) return false;
    apply({ x: nx, y: ny, facing: dir });
    setFacingThing(null);
    if (alive) neighbors.passLamp({ x: nx, y: ny });
    const trigger = triggerForCode(tileAt(map, nx, ny));
    if (alive && trigger==='route') {
      rememberSpot('hub',{x,y,facing:'down'});
      playSfx('confirm');
      transition.schedule(()=>navigate('junction'),130);
      return false;
    }
    if (trigger) {
      playSfx('confirm');
      transition.schedule(() => navigate(trigger), 130);
      return false;
    }
  };

  const objective = arrivalLocked ? 'Leaving the trail — partial progress saved'
    : facingThing ? facingThing.label : residents.objective || (alive && neighbors.objective) || (!companion
    ? 'Walk with the stick. Meet Coach Maple inside Quest Fitness'
    : escort && townTourDone ? 'Meet the neighbors or follow the north gate to the trails'
    : escort && state.meta.sparDone && !state.meta.homeTourDone ? 'Rest in your bed upstairs, then meet Rowan outside'
    : state.meta.homeTourDone && !state.meta.mapleSessionDone
      ? 'Maple called — she is waiting at Quest Fitness with your first session'
      : isPracticeMode()
        ? 'Try the pond stations, check the Wellness Board, or sample a walk through the north gate'
        : state.stats.distanceMi < 0.1
        ? 'The stick is for the lane. Through the north gate, only real walking moves you'
        : 'The Wellness Board marks places to drink water, warm up, and take a quiet break');

  return (
    <WorldScreen
      map={map}
      player={player}
      onMove={move}
      place="Sunkist Lane"
      objective={objective}
      status={<CompanionStatus companion={companion} stats={state.stats} />}
      menu={residents.guiding || arrivalLocked || talking ? [] : choices}
      stationGuide={residents.guiding ? [] : alive ? LANE_PLACES : TOWN_PLACES}
      showControl={!residents.guiding && !arrivalLocked && !talking}
      townResidents={faces}
      residentAction={residents.action || neighbors.action} onResidentApproach={(x, y) => {
        rounds?.approach(x, y);
        neighbors.approach(x, y);
      }}
      prominentObjective={Boolean(residents.objective)}
      dialogue={talking ? <DialogueBox lines={talking} onComplete={notice ? () => setNotice(null) : residents.lines ? residents.finishTalk : neighbors.finishTalk} /> : null}
      onSelect={(item) => navigate(item.value)}
    />
  );
}
