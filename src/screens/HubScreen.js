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
import useLaneResidents from '../state/useLaneResidents';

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
  const { navigate } = useNav();
  const transition = useWorldTransition(HUB.visualId);

  const arrivingFromTrail = params.entry === 'trail';
  const tourReady = state.meta.sparDone && state.meta.homeTourDone;
  const townTourDone = state.meta.townTourDone;
  const spawn = tourReady && !townTourDone ? HUB.anchors.fromHouse : { ...HUB.spawn, facing: 'down' };
  const [player, setPlayer] = useState(() => arrivingFromTrail
    ? TRAIL_ARRIVAL_STEPS[0]
    : recallSpot('hub', spawn, (s) => isWalkable(HUB, s.x, s.y))
  );
  const [arrivalLocked, setArrivalLocked] = useState(arrivingFromTrail);
  const [facingThing, setFacingThing] = useState(null);
  const playerRef = useRef(player);
  const residents = useLaneResidents({
    available: tourReady && !arrivalLocked, toured: townTourDone, player, playerRef,
  });
  const tourFinished = residents.finished;
  useLayoutEffect(() => {
    if (tourFinished && !townTourDone) dispatch({ type: 'MARK_META', payload: { townTourDone: true } });
  }, [dispatch, tourFinished, townTourDone]);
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
    if (arrivalLocked || residents.lines || transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    if (!isWalkable(HUB, nx, ny)) {
      apply({ x, y, facing: dir });
      // The lane has things on it now, and the same rule applies outdoors as
      // in: what you walk into is what you use. Some of them only have
      // something to SAY — a signpost that opened a menu would be a menu — so
      // the label goes to the ribbon and nothing is navigated.
      const thing = interactionFrom(HUB, nx, ny, { x, y });
      setFacingThing(thing || (interactionAt(HUB, nx, ny) ? { label: 'Walk around to the open side to use it.' } : null));
      if (thing && thing.screen) {
        playSfx('confirm');
        transition.schedule(() => navigate(thing.screen, thing.params || {}), 140);
      }
      return false;
    }
    if (!residents.makeRoom({ x: nx, y: ny })) return false;
    apply({ x: nx, y: ny, facing: dir });
    setFacingThing(null);
    const trigger = triggerForCode(tileAt(HUB, nx, ny));
    if (trigger) {
      playSfx('confirm');
      transition.schedule(() => navigate(trigger), 130);
      return false;
    }
  };

  const objective = arrivalLocked ? 'Leaving the trail — partial progress saved'
    : facingThing ? facingThing.label : residents.objective || (!companion
    ? 'Walk with the stick. Meet Coach Maple inside Quest Fitness'
    : state.meta.homeTourDone && !state.meta.mapleSessionDone
      ? 'Maple called — she is waiting at Quest Fitness with your first session'
      : isPracticeMode()
        ? 'Try the pond stations, check the Wellness Board, or sample a walk through the north gate'
        : state.stats.distanceMi < 0.1
        ? 'The stick is for the lane. Through the north gate, only real walking moves you'
        : 'The Wellness Board marks places to drink water, warm up, and take a quiet break');

  return (
    <WorldScreen
      map={HUB}
      player={player}
      onMove={move}
      place="Sunkist Lane"
      objective={objective}
      status={<CompanionStatus companion={companion} stats={state.stats} />}
      menu={arrivalLocked || residents.lines ? [] : MENU}
      stationGuide={TOWN_PLACES}
      showControl={!arrivalLocked && !residents.lines}
      townResidents={residents.actors}
      residentAction={residents.action}
      prominentObjective={Boolean(residents.objective)}
      dialogue={residents.lines ? <DialogueBox lines={residents.lines} onComplete={residents.finishTalk} /> : null}
      onSelect={(item) => navigate(item.value)}
    />
  );
}
