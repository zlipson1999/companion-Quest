import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Screen, WorldScreen, DialogueBox, CompanionStatus } from '../components';
import { palette, screen, space } from '../theme';
import { useGame, useCompanion } from '../state';
import { useNav } from './navContext';
import { BEDROOM, DOWNSTAIRS, HUB, isWalkable, interactionAt, tileAt } from '../data/maps';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';
import { playSfx } from '../audio';
import { HOME_TRAIL_MANUAL } from '../data/battleMoves';
import { canCollectHomeManual } from '../state/trailManuals';
import useWorldTransition from '../state/useWorldTransition';

// The rooms themselves live in data/maps.js — they were declared here AND in
// HomeIntroScreen, and the two copies had already drifted. This screen brings
// only what is its own: where you come in, and what you are here to do.
const BED_ACTION = { verb: 'Rest', label: 'Bed — turn in for the night' };
const MANUAL_FOUND_LINES = [
  { speaker: 'Home', text: `You tuck the ${HOME_TRAIL_MANUAL.name} into your backpack.` },
  { speaker: 'Home', text: 'Open Personal Items to teach its move to one companion. They’ll remember it for future battles.' },
];
const FLOORS = {
  downstairs: {
    ...DOWNSTAIRS,
    name: 'Home — Downstairs',
    spawn: DOWNSTAIRS.spawn,
    // The landing is beside the stair footprint, so descending cannot
    // immediately trigger an ascent again.
    fromStairs: DOWNSTAIRS.anchors.fromStairs,
    hint: 'Sleep is upstairs. The front door goes back to the lane.',
  },
  upstairs: {
    ...BEDROOM,
    name: 'Home — Bedroom',
    spawn: BEDROOM.spawn,
    hint: 'Walk to your bed and sleep. The stairs go back down.',
    interactions: { ...BEDROOM.interactions, e: BED_ACTION, E: BED_ACTION },
  },
};

// Same doorstep HomeIntro uses so walking out is the reverse of walking in.
const LANE_FROM_HOUSE = HUB.anchors.fromHouse;

export default function HomeRestScreen() {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const { navigate } = useNav();
  // Which floor you were on is part of where you were standing: opening your
  // habits from the bedroom desk and coming back downstairs is the same bug as
  // coming back to the gym door.
  const [floorId, setFloorId] = useState(() => recallSpot('home:floor', 'downstairs'));
  const [sleeping, setSleeping] = useState(false);
  const [manualFound, setManualFound] = useState(false);
  const transition = useWorldTransition(`home:${floorId}:${sleeping ? 'sleep' : 'walk'}`);

  // Maple's homework: after her tour and Rowan's contest, the first visit home
  // walks you through the other half of the game — the kitchen logs what you
  // eat, the desk keeps your habits, the bed is real rest. You DO each one
  // rather than being told about it; the step advances when the thing is used.
  const tourStep = state.meta.homeTourStep || 0;
  const homeTour = !!(companion && state.meta.coachIntroDone && state.meta.sparDone && !state.meta.homeTourDone);
  const TOUR_HINTS = [
    'Maple’s tip: the kitchen logs what you actually eat — walk to the fridge or worktop',
    'Upstairs — the desk keeps your daily habits. Go log one honestly',
    'Last one: walk into your bed. Real rest restores Resolve — never feel guilty about it',
  ];
  // Her voice follows you home once, to say what the house actually does
  // before the hints take over. Local state on purpose: interrupting again on
  // every re-entry would turn a welcome into a nag.
  const [briefed, setBriefed] = useState(!homeTour || tourStep > 0);
  const BRIEFING = [
    { speaker: 'Coach Maple', text: 'One more lesson, and it lives in your own house: home is training too. Three things here feed the same journey the iron does.' },
    { speaker: 'Coach Maple', text: 'The kitchen logs what you actually ate — no calorie maths, just honesty. The desk upstairs keeps your daily habits. And the bed is real rest: Resolve comes back while you sleep.' },
    { speaker: 'Coach Maple', text: 'Try the kitchen first. Log something true, then the desk, then get some sleep. That is a whole day done right.' },
  ];
  const manualWaiting = canCollectHomeManual(state);
  const floor = useMemo(() => {
    const base = FLOORS[floorId];
    if (floorId !== 'upstairs' || !manualWaiting) return base;
    return {
      ...base,
      deskManual: true,
      interactions: { ...base.interactions, k: { verb: 'Take manual', label: 'A Trail Manual on the desk', manual: true } },
    };
  }, [floorId, manualWaiting]);
  const [player, setPlayer] = useState(() =>
    recallSpot(`home:${floorId}`, { ...floor.spawn, facing: 'up' }, ({ x, y }) =>
      isWalkable(floor, x, y) && !['D', 's'].includes(tileAt(floor, x, y)))
  );
  const [facing, setFacing] = useState(null);
  const playerRef = useRef(player);
  // Built at render, not only when you sleep — so a missing companion used
  // to redbox the moment "Go Home" or the bed opened, before any line played.
  const companionName = companion && companion.creature && companion.creature.name;
  // The first sleep after the home lesson does not just end the day — the
  // phone rings the morning after. Maple calls you back for your first guided
  // session, and keeps calling each morning until you have actually come.
  const mapleCalls = !!(companionName && state.meta.homeTourDone && !state.meta.mapleSessionDone);
  const lines = useMemo(() => {
    const out = [{ speaker: 'Home', text: 'The lights soften. The day can end here.' }];
    if (companionName) {
      out.push({ speaker: companionName, text: 'We did enough for today. Let’s sleep, then meet tomorrow together.' });
      out.push({ speaker: 'Home', text: `${companionName}'s Resolve is fully restored.` });
    } else {
      out.push({ speaker: 'Home', text: 'Meet Coach Maple in the gym when you are ready. Sleep first if you need it.' });
    }
    if (mapleCalls) {
      out.push({ speaker: 'Home', text: 'Morning. Your phone buzzes on the nightstand.' });
      out.push({ speaker: 'Coach Maple', text: '“Good morning! Maple here. You have seen my whole floor and taken your first loss — now come do your first real session. Nothing heavy: five easy movements, I lead, you follow. Find me at Quest Fitness.”' });
      out.push({ speaker: companionName, text: 'A first session, together. Let’s go!' });
    }
    if (manualWaiting) {
      out.push({ speaker: 'Home', text: 'Morning. A green Trail Manual is waiting on your desk. Take it with you.' });
    }
    return out;
  }, [companionName, mapleCalls, manualWaiting]);

  const changeFloor = (nextId) => {
    playSfx('confirm');
    const next = FLOORS[nextId];
    const spot = nextId === 'upstairs'
      ? { ...next.spawn, facing: 'left' }
      : { ...next.fromStairs };
    setFloorId(nextId);
    setFacing(null);
    rememberSpot('home:floor', nextId);
    playerRef.current = spot;
    setPlayer(spot);
    rememberSpot(`home:${nextId}`, spot);
  };

  const leaveHouse = () => {
    playSfx('confirm');
    rememberSpot('hub', LANE_FROM_HOUSE);
    navigate('hub');
  };
  const sleep = () => {
    // Claim the home lesson as the sleep scene commits, before waking resumes walking.
    if (homeTour && tourStep >= 2) dispatch({ type: 'MARK_META', payload: { homeTourDone: true } });
    dispatch({ type: 'HEAL_FULL' });
    playSfx('heal');
    setSleeping(true);
    // Sleeping ends the day. Coming home after it should start at the front
    // door, not beside the bed you just got out of.
    forgetSpot('home:floor');
    forgetSpot('home:downstairs');
    forgetSpot('home:upstairs');
  };
  const wakeUp = () => {
    if (!manualWaiting) {
      leaveHouse();
      return;
    }
    const bedside = { x: 4, y: 3, facing: 'down' };
    playerRef.current = bedside;
    setPlayer(bedside);
    setFacing(null);
    rememberSpot('home:floor', 'upstairs');
    rememberSpot('home:upstairs', bedside);
    setSleeping(false);
  };
  const move = (dir) => {
    if (sleeping || manualFound || !briefed || transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    const blocked = !isWalkable(floor, nx, ny);
    const next = blocked ? { x, y, facing: dir } : { x: nx, y: ny, facing: dir };
    playerRef.current = next; setPlayer(next);
    rememberSpot('home:floor', floorId);
    rememberSpot(`home:${floorId}`, next);
    if (tileAt(floor, next.x, next.y) === 's') {
      transition.schedule(() => changeFloor(floorId === 'downstairs' ? 'upstairs' : 'downstairs'), 120);
      return false;
    }
    if (floorId === 'downstairs' && tileAt(floor, next.x, next.y) === 'D') {
      transition.schedule(leaveHouse, 120);
      return false;
    }

    // The bed is a solid prop, so you cannot stand on it — walking into it is
    // what puts you to sleep. Coming home to rest, the bed means sleep rather
    // than the sleep LOG, so it is handled before the furniture table.
    if (floorId === 'upstairs' && ['e', 'E'].includes(tileAt(floor, nx, ny))) {
      setFacing(null);
      transition.schedule(sleep, 120);
      return false;
    }

    if (blocked) {
      const station = interactionAt(floor, nx, ny);
      setFacing(station);
      if (station?.manual) {
        playSfx('confirm');
        dispatch({ type: 'COLLECT_HOME_MANUAL' });
        setManualFound(true);
        setFacing(null);
        return false;
      }
      if (station && station.screen) {
        playSfx('confirm');
        // Tour steps advance by DOING: using the kitchen moves you to the
        // desk, using the desk sends you to bed. Any diet log counts as the
        // kitchen; the desk or any habit log counts as habits.
        if (homeTour) {
          const moduleId = station.params && station.params.moduleId;
          if (tourStep === 0 && moduleId === 'diet') {
            dispatch({ type: 'MARK_META', payload: { homeTourStep: 1 } });
          } else if (tourStep === 1 && (station.screen === 'habits' || moduleId)) {
            dispatch({ type: 'MARK_META', payload: { homeTourStep: 2 } });
          }
        }
        rememberSpot('home:floor', floorId);
        rememberSpot(`home:${floorId}`, playerRef.current);
        transition.schedule(() => navigate(station.screen, station.params || {}), 140);
      }
      return false;
    }
    setFacing(null);
  };
  // Sleeping takes the screen over entirely — the dialogue is the scene at
  // that point, so the world and its controls step out of the way.
  if (sleeping) {
    return (
      <Screen style={{ padding: space.md, justifyContent: 'flex-end' }}>
        <DialogueBox lines={lines} onComplete={wakeUp} />
      </Screen>
    );
  }

  return (
    <WorldScreen
      map={floor}
      player={player}
      onMove={move}
      place={floor.name}
      objective={homeTour ? TOUR_HINTS[Math.min(tourStep, 2)]
        : manualWaiting && floorId === 'upstairs' ? 'Take the Trail Manual from your desk.'
          : facing ? facing.label : floor.hint}
      showControl={briefed && !manualFound}
      dialogue={!briefed ? <DialogueBox lines={BRIEFING} onComplete={() => setBriefed(true)} />
        : manualFound ? <DialogueBox lines={MANUAL_FOUND_LINES} onComplete={() => setManualFound(false)} /> : null}
      status={<CompanionStatus companion={companion} stats={state.stats} />}
    />
  );
}
