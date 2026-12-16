// Quest Fitness — the gym interior.
//
// The gym door used to jump straight to the exercise list, so the building the
// whole onboarding walks you toward had no inside. Here the equipment IS the
// menu: walk into a rack, a machine, the treadmill or the mirror and it opens
// the system that piece stands for. That replaces a screen of buttons
// explaining the systems with a room that demonstrates them.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { WorldScreen, CompanionStatus, CardioConsole, CardioSummary, DialogueBox } from '../components';
import {
  useGame, useCompanion, loadCardioDraft, saveCardioDraft, clearCardioDraft,
  normalizeCardioDraft, cardioDraftPayload,
} from '../state';
import {
  newSession, tickSession, pauseSession, resumeSession, backgroundSession, tapSession,
  setManual, sessionMetrics, sessionKcal, completeSession,
  newActivityConfirmation, confirmActivityInterval, confirmSessionActivity,
} from '../state/cardioSession';
import { getCardioMachine } from '../data/cardioMachines';
import { cardioGymId } from '../data/gymMoves';
import { learnGymMoves, pendingGymMoves, savedCardioIds } from '../state/gymLearning';
import { cardioCredits } from '../state/economy';
import { CARDIO_LOGGABLE_SEC } from '../state/cardioHistory';
import { useNav } from './navContext';
import { SPAR_PARAMS } from './SparIntroScreen';
import { SUNKIST_PARTNER } from '../data/rowanSpar';
import { playSfx } from '../audio';
import { GYM, GYM_STATIONS, HUB, furnishingAt, mapWithout, isWalkable, tileAt, triggerForCode, interactionForCode } from '../data/maps';
import { recallSpot, rememberSpot } from './placeMemory';
import { useSessionAwake } from '../state/useSessionAwake';
import useCardio, {
  confirmationGapMs, STROKE_CONFIRM_GAP_MS, STROKE_MOVING_MS,
} from './useCardio';
import { DEFAULT_BODY_WEIGHT_LB } from '../state/cardioMaths';
import { breakdownSince, formatBreakdown } from '../data/exercises';
import { getWorkout } from '../data/workouts';
import { isPracticeMode } from '../state/practice';
import PracticeCardioControls from '../components/PracticeCardioControls';
import useRowanRounds from '../state/useRowanRounds';
import useWorldTransition from '../state/useWorldTransition';
import { cue } from '../audio/livingSound';
import { worldClock } from '../state/livingClock';
import { FLOOR_INTERACTIONS, STATIONS, GYM_GUIDE } from '../data/clubLife';
import useGymFloor from '../state/useGymFloor';
import StationPanel from '../components/StationPanel';

// Scoped to the session by being a component: expo's hook cannot be called
// conditionally, and a phone that sleeps halfway through a run on the deck is
// a phone that stops counting.
function KeepAwakeOnDeck() {
  useSessionAwake();
  return null;
}

const MENU = [
  { label: 'Back to Sunkist Lane', value: 'hub', sublabel: 'the lane outside' },
  { label: 'Shelf sessions', value: 'workout', sublabel: 'take a session off the shelf' },
  { label: 'Trails', value: 'route', sublabel: 'real miles, Wardens' },
  { label: 'Team', value: 'party', sublabel: 'companions' },
  { label: 'Options', value: 'options', sublabel: 'settings' },
];
const SUNKIST_MENU = [
  ...MENU.slice(0, 2),
  { label: 'Move Learner', value: 'moveLearner', sublabel: 'battle moves from gym training' },
  ...MENU.slice(2),
];

const CLUB_MENU = [
  { label: 'Clubhouse', value: 'clubhouse', sublabel: 'Maple challenges, weekly plan, rooms and monthly Cup' },
  ...SUNKIST_MENU,
];

// Maple's tour of her own floor. She WALKS to each station and explains it
// standing in front of the thing, because a room demonstrates better than a
// lecture: each stop is a stand tile, the way she faces, and what she says.
// The route between stops is found at runtime over the real grid, so a future
// floor re-plan cannot silently walk her through a rack.
const TOUR_STOPS = [
  { at: GYM.tourStops.reception, face: 'down', covers: ['N', 'C', 'A', 'X'], lines: [
    { speaker: 'Coach Maple', text: 'Welcome to Quest Fitness. Walk into equipment to use it and walk up to a person to talk. After the tour, come back to me for coaching; Rowan will explain his challenge when you approach him.' },
    { speaker: 'Coach Maple', text: 'Reception first. Walk into this desk when you arrive and it records today’s date and your first check-in time — attendance only, once a day, no reward attached. Your check-in streak, total days and visit history live in the Phone’s Personal section.' },
    { speaker: 'Coach Maple', text: 'The desk also holds the Quest Ledger: optional healthy-habit quests bought with Quest Credits — five to fifteen, priced by effort and reward, three at a time at most. Live one out for real, watch its progress in the Phone’s Quest Log, then walk back to this desk to turn it in for its Token and reward.' },
    { speaker: 'Coach Maple', text: 'Tokens are proof of completion and are not currency. They cannot be spent or sold — the case on your Phone is where they live, and the habit itself is the real prize.' },
    { speaker: 'Coach Maple', text: 'The front door behind you works the same way as every doorway: walk through it to return to Sunkist Lane. It never logs a check-in by itself—you must come to this desk.' },
  ] },
  { at: GYM.tourStops.board, face: 'down', covers: ['r'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into the cork noticeboard to open its five tabs. Sign in, share your trail code with someone you actually train near, and once you BOTH accept, their checked results can appear beside yours.' },
    { speaker: 'Coach Maple', text: 'Miles, Bike, Days and Sessions show this week and reset every Monday; Bests keeps each person’s strongest set until it is beaten. The local card still works signed out, and only accepted friends appear.' },
  ] },
  { at: GYM.tourStops.smoothies, face: 'down', covers: ['J', 'I'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into any part of the smoothie counter to open the shelves. Pick an item, read its exact Quest Credits price and effect, then buy it; if your balance is short, nothing is taken. Purchases go straight into your bag.' },
    { speaker: 'Coach Maple', text: 'Blends heal, deepen bond or fuel a session and log the meal choice they really represent. Water and apples are trail supplies; Kinship Knots let you bond with wild companions. The bar spends Quest Credits—it does not track mileage.' },
  ] },
  { at: GYM.tourStops.lockers, face: 'down', covers: ['L'], lines: [
    { speaker: 'Coach Maple', text: 'Lockers - your bag. Everything you buy or find on the trail lives here. Walk in to use an item: an apple heals a little, a blend heals more, a charm deepens bond. Same bag whether you open it here, at home, or mid-battle.' },
  ] },
  { at: GYM.tourStops.mirror, face: 'left', covers: ['M'], lines: [
    { speaker: 'Coach Maple', text: 'The mirror. Walk into it and your camera becomes a form check: you watch yourself while the movement cues tick past - knees out, back flat, whatever that lift needs. Nothing is recorded or sent anywhere. It is a mirror that talks.' },
  ] },
  { at: GYM.tourStops.kettlebells, face: 'up', covers: ['j'], lines: [
    { speaker: 'Coach Maple', text: 'Kettlebells. Swings, carries, get-ups. Walking into ANY iron in this room opens the Forge - the one place you write a session - so pick the piece you mean to use and it is waiting inside.' },
  ] },
  { at: GYM.tourStops.dumbbells, face: 'up', covers: ['b'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into the dumbbell run to open the Forge. Build a plan, pick movements, set your sets, reps and weight, then run it and check off what you really did. Finishing saves the work and pays the normal session rewards.' },
  ] },
  { at: GYM.tourStops.bench, face: 'right', covers: ['B'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into a flat bench to open the Forge with bench work in mind. Build or run the plan, record the weight and completed reps, and your strongest single set becomes that movement’s personal record. Records do not reset.' },
  ] },
  { at: GYM.tourStops.ezbar, face: 'up', covers: ['z'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into the EZ-bar cradle to open the same Forge for curls, skull-crushers or your own plan. Choose the movement, enter the sets, reps and weight you actually complete, then finish the session to save it.' },
  ] },
  { at: GYM.tourStops.racks, face: 'up', covers: ['R'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into any power rack to open the Forge for squats, presses, pulls or a custom plan. Enter what you really complete; finishing saves the sets, reps and weight so the Phone and Coach can show what you train or neglect.' },
  ] },
  { at: GYM.tourStops.pullups, face: 'up', covers: ['U'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into the pull-up bar to open the Forge, choose pull-ups or another bodyweight movement, and log each set you actually finish. Your strongest set becomes a personal record just like a weighted lift.' },
  ] },
  { at: GYM.tourStops.whiteboard, face: 'up', covers: ['Z'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into my whiteboard to open your Week view. It shows this week against the same days last week—distance, Bike Rides, sessions and work—then gives you an honest verdict sentence, not merely a flattering one.' },
  ] },
  { at: GYM.tourStops.machines, face: 'up', covers: ['K'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into any guided machine to open the Forge. Choose the movement that matches the machine, enter the real sets, reps and weight, and finish to save it. These are useful when you want to work hard without a spotter.' },
  ] },
  { at: GYM.tourStops.water, face: 'up', covers: ['w'], lines: [
    { speaker: 'Coach Maple', text: 'Walk into the water station to open Daily Habits. Choose water, food, sleep, stillness or recovery, then log only what happened; each module shows today’s count and goal, and a completed goal pays its reward once.' },
  ] },
  // ONE stop for the whole cardio wall. Five machines each getting their own
  // stop turned the middle of the tour into a stationary lecture; the wall is
  // one place, so Maple stands in the middle of it and explains the rules
  // that apply to all five, then what each one measures. The coverage test
  // accepts a grouped stop for every machine it names.
  { at: GYM.tourStops.cardio, face: 'up', covers: ['t', 'c', 'q', 'x', 'm'], lines: [
    { speaker: 'Coach Maple', text: 'The cardio wall — five machines, one rule. Walk into any of them to get on, and the console opens over the room so you can still see yourself working. Your person moves while you move and stops when you stop.' },
    { speaker: 'Coach Maple', text: 'The treadmill tracks real walking or running from your phone steps. The bikes connect a real bicycle to that in-game one: start parked, secure the phone, and GPS measures the ride while your person pedals here.' },
    { speaker: 'Coach Maple', text: 'The rower tracks your time, plus strokes you log and the distance the machine itself shows. The stair climber tracks time and real steps, plus floors and level. The elliptical tracks time and strides, plus its own distance and resistance.' },
    { speaker: 'Coach Maple', text: 'Anything your phone cannot feel — strokes, floors, machine distance — you enter by hand AFTER you finish, off the machine, reading its display. Never type while something is moving under you.' },
    { speaker: 'Coach Maple', text: 'All five pay Quest Credits the same way: by detected active time, at one shared rate, five minutes minimum. Stop moving, pause the console or background the app and the paid clock stops. Every session lands in your Phone cardio history and can push an accepted gym or cardio quest toward its Stride Token.' },
    { speaker: 'Coach Maple', text: 'And none of it touches a trail. No trail quota, no milestone, no encounter, no Warden, no pin, no charm, no trail Token — not even the bike, GPS or not. Trail work starts when you choose a trail outside. That is the line, and it does not move.' },
  ] },
  { at: GYM.tourStops.mats, face: 'right', covers: ['Q'], lines: [
    { speaker: 'Coach Maple', text: 'The mat floor. Walk on and a guided circuit runs - dead bugs, push-ups, holds, rest, repeat. You do the reps for real and confirm when they are done. Your word is the equipment here, and your companion grows exactly as much as your word is good.' },
  ] },
  // The tour ENDS on the turf, on purpose: warming up is where a session
  // starts, so it is the last thing she teaches and the first thing you do -
  // and it is where Rowan finds you afterwards.
  { at: GYM.tourStops.turf, face: 'left', covers: ['S'], lines: [
    { speaker: 'Coach Maple', text: 'Last stop, and the most important: the turf. Every session STARTS here, with dynamic stretches - leg swings, walking lunges, arm circles, high knees. Movement that warms you, not holds that put you to sleep.' },
    { speaker: 'Coach Maple', text: 'Warm muscles move better and get hurt less. Walk onto the turf before the iron, every time - it runs the warm-up routine and guides you through each stretch.' },
    { speaker: 'Coach Maple', text: 'So - the real question, right here on the grass. What are you here to become? Answer honestly, because a companion is about to recognize you by it.' },
  ] },
];

// Shortest path over the walkable grid. The gym is 21x19; breadth-first is
// instant and cannot be fooled by furniture the way a hand-authored path can.
function pathBetween(map, from, to) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!isWalkable(map, nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return [];
  const path = [];
  for (let cur = to; cur && !(cur.x === from.x && cur.y === from.y); cur = prev.get(key(cur.x, cur.y))) {
    path.unshift(cur);
  }
  return path;
}

// Walk beside Rowan where the aisle is open. On a turn, his last step is
// always a safe fallback. Keep the landing and the player's own tile clear.
function gymPartner(at, player, previous) {
  const dx = at.facing === 'up' || at.facing === 'down' ? 1 : 0;
  const dy = 1 - dx;
  const adjacent = [
    { x: at.x + dx, y: at.y + dy },
    { x: at.x - dx, y: at.y - dy },
  ];
  const free = adjacent.find(({ x, y }) => (x !== player.x || y !== player.y) && tileAt(GYM, x, y) === '.');
  const spot = free || previous;
  return spot && { x: spot.x, y: spot.y, facing: at.facing, stepMs: 200,
    id: SUNKIST_PARTNER.id, name: SUNKIST_PARTNER.name, spriteKey: SUNKIST_PARTNER.sprite };
}

const ROWAN_CHALLENGE = [
  { speaker: 'Rowan', text: SPAR_PARAMS.stoneGuard
    ? `Meet ${SUNKIST_PARTNER.name}! When we started training, he was a Pebblepup. You should’ve seen the day he evolved.`
    : 'Hold up — nobody bonds on my turf without a contest. Pebblepup has been working with me all morning.' },
  { speaker: 'Rowan', text: 'Push-up contest. Right here, right now. Show me what you two are made of!' },
];

export default function GymScreen() {
  const { state, dispatch } = useGame();
  const practice = isPracticeMode();
  // After the spar, remove his fixed tile. Rowan can return on his rounds.
  const clubOpen = !!(state.meta.sunkistChapter && state.meta.sparDone && state.meta.townTourDone && state.party?.length);
  const [setCode, setStation] = useState(null);
  const [training, setTraining] = useState(false);
  const closeSet = () => { setTraining(false); setStation(null); };
  const map = useMemo(() => {
    const floor = state.meta.sparDone ? mapWithout(GYM, ['A']) : GYM;
    if (!clubOpen) return floor;
    return { ...floor, interactions: { ...floor.interactions, ...FLOOR_INTERACTIONS,
      L: { screen: 'clubhouse', label: 'Lockers · bag, clothing and companion gear', verb: 'Open lockers', params: { tab: 'Gear' } },
      Z: { screen: 'clubhouse', label: 'Training schedule and records', verb: 'Plan week', params: { tab: 'Week' } },
    } };
  }, [clubOpen, state.meta.sparDone]);
  const companion = useCompanion();
  const { navigate, toBattle } = useNav();
  const transition = useWorldTransition(GYM.visualId);

  // Walk into a rack, write a session, come back — and you were at the door
  // again, halfway across the room from the thing you had just used.
  const [player, setPlayer] = useState(() =>
    recallSpot('gym', { ...GYM.spawn, facing: 'up' }, ({ x, y }) =>
      isWalkable(map, x, y) && tileAt(map, x, y) !== 'X')
  );
  const [facingStation, setFacingStation] = useState(null);
  // Standing on a machine. Cardio used to be a whole separate screen that took
  // over the phone; it is a thing you do in the room, standing on the thing.
  const [cardio, setCardio] = useState(null);
  // The finished-but-unsaved session: the summary is showing, nothing has
  // been written yet, and Save/Discard decide which.
  const [done, setDone] = useState(null);
  // Where the player was standing before they got on, so finishing puts them
  // back beside the machine rather than teleporting them to the door.
  const [from, setFrom] = useState(null);
  const [note, setNote] = useState(null);
  const [practiceActive, setPracticeActive] = useState(false);
  const practicePulseRef = useRef(null);
  const playerRef = useRef(player);
  const recoveryMap = useRef(map);
  const [draftReady, setDraftReady] = useState(false);
  const draftWriteTimer = useRef(null);

  // Recover a live console or unsaved summary after a reload. A live session
  // always comes back paused, with GPS stopped and no movement confirmation
  // carried across the gap; reopening the app is never evidence of exercise.
  useEffect(() => {
    let mounted = true;
    loadCardioDraft().then((raw) => {
      if (!mounted) return;
      const draft = normalizeCardioDraft(raw);
      if (draft) {
        setCardio(draft.cardio);
        setDone(draft.done);
        const restoreMap = recoveryMap.current;
        const safeFrom = draft.from && isWalkable(restoreMap, draft.from.x, draft.from.y)
          ? draft.from : { ...restoreMap.spawn, facing: 'up' };
        const machineId = (draft.cardio || draft.done || {}).machineId;
        const fixture = (restoreMap.furnishings || []).find((item) => {
          const station = interactionForCode(item.code, restoreMap);
          return station && station.cardio === machineId;
        });
        // A saved console can survive a floor redesign. Keep its session, but
        // place the person on the current machine rather than an old wall.
        const recoveredMachine = getCardioMachine(machineId);
        const safePlayer = fixture && fixture.mount
          ? { ...fixture.mount, facing: recoveredMachine.pose.facing === 'left' ? 'left' : 'up' }
          : safeFrom;
        setFrom(safeFrom);
        if (safePlayer) {
          playerRef.current = safePlayer;
          setPlayer(safePlayer);
        }
        setNote(draft.cardio ? 'Session recovered and paused — resume when you are safely back on the machine.' : null);
      }
      setDraftReady(true);
    });
    return () => { mounted = false; };
  }, []);

  // The draft is separate from completed history and never awards anything.
  // Saving the summary still goes through COMPLETE_CARDIO, whose stable id
  // makes a crash between completion and draft cleanup harmless to retry.
  useEffect(() => {
    if (!draftReady) return undefined;
    if (draftWriteTimer.current) clearTimeout(draftWriteTimer.current);
    const payload = cardioDraftPayload({ cardio, done, from, player: playerRef.current });
    draftWriteTimer.current = setTimeout(() => {
      if (payload) saveCardioDraft(payload);
      else clearCardioDraft();
    }, 200);
    return () => {
      if (draftWriteTimer.current) clearTimeout(draftWriteTimer.current);
    };
  }, [draftReady, cardio, done, from]);

  // Maple's walking tour: { stop, coach:{x,y,facing}, path:[tiles], talking }.
  // While it runs, her static C tile comes off the map so she is not standing
  // in two places, and the player's controls step aside — this is her floor.
  const [tour, setTour] = useState(null);
  const tourMap = useMemo(() => mapWithout(map, ['C']), [map]);

  const beginStop = (index, from) => {
    const stop = TOUR_STOPS[index];
    const path = pathBetween(tourMap, from, stop.at);
    setTour({ stop: index, coach: { ...from, facing: path.length ? 'down' : stop.face }, path, hist: [], follow: null, talking: path.length === 0 });
  };

  useEffect(() => {
    if (!tour || tour.talking || !tour.path.length) return undefined;
    const t = setTimeout(() => {
      setTour((cur) => {
        if (!cur || cur.talking || !cur.path.length) return cur;
        const [next, ...rest] = cur.path;
        const dirTo = next.x > cur.coach.x ? 'right' : next.x < cur.coach.x ? 'left' : next.y > cur.coach.y ? 'down' : 'up';
        const arrived = rest.length === 0;
        // You follow her, two steps behind, along the exact tiles she walked —
        // so the follower can never clip a rack she went around.
        const hist = [...cur.hist, { x: cur.coach.x, y: cur.coach.y }];
        const follow = hist.length > 1 ? hist.shift() : null;
        return {
          ...cur,
          coach: { x: next.x, y: next.y, facing: arrived ? TOUR_STOPS[cur.stop].face : dirTo },
          path: rest,
          hist,
          follow,
          talking: arrived,
        };
      });
    }, 230);
    return () => clearTimeout(t);
  }, [tour]);

  // The follower's step is applied outside the tour reducer, from the tile it
  // hands over: your sprite walks her trail while she talks ahead of you.
  useEffect(() => {
    if (!tour || !tour.follow) return;
    const me = playerRef.current;
    const f = tour.follow;
    if (f.x === me.x && f.y === me.y) return;
    const facing = f.x > me.x ? 'right' : f.x < me.x ? 'left' : f.y > me.y ? 'down' : 'up';
    apply({ x: f.x, y: f.y, facing });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour && tour.follow]);

  const advanceTour = () => {
    if (!tour) return;
    const next = tour.stop + 1;
    if (next >= TOUR_STOPS.length) {
      dispatch({ type: 'MARK_META', payload: { coachIntroDone: true } });
      setTour(null);
      playSfx('confirm');
      // You followed her to the turf, so the first bond returns you exactly
      // where you stand now — which is where Rowan comes to find you.
      rememberSpot('gym', { ...playerRef.current });
      navigate('goal');
      return;
    }
    beginStop(next, { x: tour.coach.x, y: tour.coach.y });
  };

  const apply = (np) => {
    playerRef.current = np;
    setPlayer(np);
    rememberSpot('gym', np);
  };

  // Rowan does not wait to be found. The moment you are on the floor with a
  // companion of your own — first bond just made on the turf, or a returning
  // save that never had the contest — he WALKS OVER, calls his challenge to
  // your face, and only then does the contest start. Read at mount: listing
  // live deps here re-armed the cleanup every render and it never fired.
  const [rush, setRush] = useState(null);   // { at:{x,y,facing}, path, talking }
  useEffect(() => {
    if (!companion || state.meta.sparDone) return undefined;
    const t = setTimeout(() => {
      const from = GYM.anchors.rowan;
      const target = playerRef.current;
      // Coach stays on her tile while Rowan approaches. His path must use
      // the same NPC collision mask as the room that is actually rendered.
      const route = pathBetween(mapWithout(GYM, ['A']), from, { x: target.x, y: target.y });
      const path = route.slice(0, -1);      // stop beside you, not on you
      const last = path.length ? path[path.length - 1] : from;
      const face = target.x > last.x ? 'right' : target.x < last.x ? 'left' : target.y > last.y ? 'down' : 'up';
      const at = { ...from, facing: path.length ? 'down' : face };
      setRush({ at, path, face, talking: path.length === 0, partner: SPAR_PARAMS.stoneGuard && gymPartner(at, target) });
    }, 900);
    return () => clearTimeout(t);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!rush || rush.talking || !rush.path.length) return undefined;
    const t = setTimeout(() => {
      setRush((cur) => {
        if (!cur || cur.talking || !cur.path.length) return cur;
        const [next, ...rest] = cur.path;
        const dirTo = next.x > cur.at.x ? 'right' : next.x < cur.at.x ? 'left' : next.y > cur.at.y ? 'down' : 'up';
        const arrived = rest.length === 0;
        const at = { x: next.x, y: next.y, facing: arrived ? cur.face : dirTo };
        return { ...cur, at, path: rest, talking: arrived,
          partner: SPAR_PARAMS.stoneGuard && gymPartner(at, playerRef.current, cur.at) };
      });
    }, 200);
    return () => clearTimeout(t);
  }, [rush]);

  const cardioOpen = !!cardio;
  // Leaving the app mid-session pauses it. The phone keeps counting steps with
  // the screen off, but it cannot tell whether you are still on the machine,
  // so banking paid active time through a backgrounded app would be the one
  // thing this game does not do: pay for movement nobody verified.
  useEffect(() => {
    if (!cardioOpen) return undefined;
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') setCardio((cur) => backgroundSession(cur));
    });
    return () => sub.remove();
  }, [cardioOpen]);

  const machine = cardio ? getCardioMachine(cardio.machineId) : null;
  const sessionKey = cardio ? `${cardio.machineId}:${cardio.startedAt}` : null;
  const sessionPhase = cardio ? cardio.phase : null;
  const activityClock = useRef(newActivityConfirmation());
  const confirmDetectedActivity = useCallback((maxGapMs, at = Date.now()) => {
    const result = confirmActivityInterval(activityClock.current, at, maxGapMs);
    activityClock.current = result.clock;
    if (result.seconds > 0) {
      setCardio((cur) => confirmSessionActivity(cur, result.seconds));
    }
  }, []);
  const sensorGapMs = confirmationGapMs(!!(machine && machine.tracking === 'gps'));
  const confirmSensorDelta = useCallback(() => {
    confirmDetectedActivity(sensorGapMs);
  }, [confirmDetectedActivity, sensorGapMs]);
  const { dist, moving } = useCardio({
    // The sensor only feeds machines that can honestly use it, and only while
    // the session is actually running: a paused console counts nothing.
    active: !!(cardio && cardio.phase === 'running' && machine && machine.tracking !== 'timer'),
    gpsOnly: !!(machine && machine.tracking === 'gps'),
    activity: machine && machine.tracking === 'gps' ? 'ride' : 'gym-cardio',
    onDelta: confirmSensorDelta,
  });

  // A rower has no sensor to pulse, so its animation comes from the strokes
  // the player logs; everything else animates on real measured movement.
  const [tapPulse, setTapPulse] = useState(false);
  const tapTimer = useRef(null);
  const clearTapLease = useCallback(() => {
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = null;
    setTapPulse(false);
  }, []);
  const pulseTap = () => {
    setTapPulse(true);
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => setTapPulse(false), STROKE_MOVING_MS);
  };
  // Neither the animation pulse nor the in-arrears confirmation clock may
  // cross pause, background, finish, leave or a new session. Keying on session
  // identity AND phase clears both on every transition and on unmount.
  useEffect(() => {
    clearTapLease();
    activityClock.current = newActivityConfirmation();
    return clearTapLease;
  }, [sessionKey, sessionPhase, clearTapLease]);
  const machineMoving = machine && machine.tracking === 'timer' ? tapPulse : moving;
  const sessionLive = !!(cardio && cardio.phase === 'running' && machineMoving);

  // Wall time starts as inactive. A later real movement signal can reclassify
  // only the already-elapsed interval before it as active. Nothing predicts
  // movement into the future, so the tail after stopping is always unpaid.
  useEffect(() => {
    if (!cardioOpen) return undefined;
    const t = setInterval(() => {
      setCardio((s) => tickSession(s, false));
    }, 1000);
    return () => clearInterval(t);
  }, [cardioOpen]);

  const metrics = cardio ? sessionMetrics(cardio, state.stats) : { miles: 0, steps: 0 };
  const bodyWeight = state.settings.bodyWeightLb || DEFAULT_BODY_WEIGHT_LB;
  const liveKcal = cardio ? sessionKcal(cardio, metrics, bodyWeight) : 0;
  const liveCredits = cardio ? cardioCredits(cardio.activeSeconds) : 0;
  const [cardioLesson] = cardio ? pendingGymMoves(state, [cardioGymId(cardio.machineId)]) : [];

  const stepOn = (code, at, kind) => {
    const m = getCardioMachine(kind);
    if (!m) return;
    playSfx('confirm');
    setNote(
      practice
        ? 'Sample activity stays in your practice journey. Use the sample controls to try this machine.'
        : m.tracking === 'gps'
        ? 'The in-game bike starts a Bike Ride. GPS begins only when you press Start.'
        : m.tracking === 'timer'
        ? 'Log strokes as you pull — tapped strokes are what the paid clock runs on. Row without tapping and the session still saves, from the metres you enter after; it just pays nothing.'
        : Platform.OS === 'web'
        ? 'A browser cannot count steps on this machine. Use a phone — there are no walk buttons.'
        : null
    );
    const session = newSession(kind, {
      miles: state.stats.distanceMi,
      steps: state.stats.totalSteps,
      sets: state.stats.sets,
      exercises: state.stats.exercises,
      reps: state.stats.reps,
      holdSec: state.stats.holdSec,
    });
    setCardio(practice && m.tracking === 'gps'
      ? { ...session, phase: 'running', gpsStarted: true }
      : session);
    // Where they were standing, captured BEFORE the step onto the machine:
    // apply() moves playerRef synchronously, so reading it afterwards would
    // record the equipment tile itself — a tile nobody can stand on — and
    // rememberSpot would persist that as their place in the room.
    setFrom({ ...playerRef.current });
    // Walking onto the machine IS the animation: the same tween every other
    // step in this room uses, so the character steps up rather than cutting to
    // a screen where they are already running.
    const fixture = furnishingAt(map, at.x, at.y);
    const mount = fixture && fixture.mount ? fixture.mount : at;
    apply({ ...mount, facing: m.pose.facing === 'left' ? 'left' : 'up' });
  };


  const startBikeRide = async () => {
    if (!cardio || !machine || machine.tracking !== 'gps' || cardio.gpsStarted) return;
    if (practice) {
      setCardio((cur) => cur ? { ...cur, phase: 'running', gpsStarted: true } : cur);
      setNote('Sample ride ready. Use Start sample activity to test the bike.');
      return;
    }
    setNote('Requesting GPS — stay parked until the ride says LIVE.');
    const ok = await dist.startRun();
    if (!ok) {
      // Permission denied or no GPS: the session stays honest and stays
      // 'ready', banking paused seconds that will never be paid.
      setNote('GPS is unavailable, so a Bike Ride cannot be measured. Nothing has been recorded.');
      return;
    }
    setCardio((cur) => (cur ? { ...cur, gpsStarted: true, phase: 'running', activeSeconds: 0 } : cur));
    setNote('GPS is live. Secure the phone and ride — the character pedals only when real distance arrives.');
  };

  const togglePause = () => {
    playSfx('cursor');
    setCardio((cur) => (cur && cur.phase === 'paused' ? resumeSession(cur) : pauseSession(cur)));
  };

  const logStroke = () => {
    playSfx('cursor');
    pulseTap();
    confirmDetectedActivity(STROKE_CONFIRM_GAP_MS);
    setCardio((cur) => tapSession(cur));
  };

  // Practice supplies explicit sample signals, not direct rewards. The same
  // session clock, pause rules, summary, and single-save pipeline still run.
  // A phase change disarms simulation, and a native/real journey never sets
  // this interval. Sample distance reaches only useCardio's isolated input.
  practicePulseRef.current = () => {
    if (!practice || !cardio || cardio.phase !== 'running' || !machine) return;
    if (machine.tracking === 'timer') logStroke();
    else dist.advancePractice(machine.tracking === 'gps' ? 8 : 2);
  };
  useEffect(() => { setPracticeActive(false); }, [sessionKey, sessionPhase]);
  useEffect(() => {
    if (!practice || !practiceActive || sessionPhase !== 'running') return undefined;
    const timer = setInterval(() => practicePulseRef.current && practicePulseRef.current(), 800);
    return () => clearInterval(timer);
  }, [practice, practiceActive, sessionKey, sessionPhase]);

  // Finish: stop the sensors, hold the completed session in `done`, and show
  // the summary. NOTHING is written yet — Save is what writes it.
  const finishSession = () => {
    if (!cardio) return;
    // Under five detected active seconds nothing was measured — but a real
    // workout the phone could not see looks exactly the same from here: a
    // rower nobody tapped through, a treadmill walked with the phone in a
    // locker. So a console that ran for a real minute still opens its
    // summary, because the summary is where the machine's own display gets
    // typed in. Step on and straight off again and there is nothing to show.
    const elapsed = cardio.activeSeconds + (cardio.inactiveSeconds || 0) + cardio.pausedSeconds;
    if (cardio.activeSeconds < 5 && elapsed < CARDIO_LOGGABLE_SEC) { abandonUnstarted(); return; }
    playSfx('confirm');
    if (machine && machine.tracking === 'gps' && dist.running) dist.stopRun();
    setDone({ ...cardio, phase: 'summary', endedAt: new Date().toISOString(), metrics });
    setCardio(null);
    setNote(null);
  };

  const leaveMachine = () => {
    if (from) apply({ ...from });
    setFrom(null);
    setDone(null);
    setCardio(null);
    setNote(null);
  };

  // Stepping off a bike that never started (GPS refused, or the player
  // changed their mind before pressing Start) records nothing, because
  // nothing was measured. There is no discard button once a session is
  // running: finishing always offers the summary, and saving is the only
  // way off it.
  const abandonUnstarted = () => {
    playSfx('cancel');
    if (machine && machine.tracking === 'gps' && dist.running) dist.stopRun();
    leaveMachine();
  };

  // Save exactly once. The record was built by the shared pipeline, and the
  // reducer refuses an id it already holds — so a double tap, a re-render or
  // a reload cannot write a second row or pay a second time.
  const saveSession = () => {
    if (!done) return;
    const record = completeSession(done, {
      stats: state.stats,
      bodyWeightLb: bodyWeight,
      endedAt: done.endedAt,
    });
    // No record means the phone measured nothing AND nothing was entered from
    // the machine's display. There is no honest row to write, so this is the
    // way off the summary rather than a save — the button says as much.
    if (record) {
      dispatch({ type: 'COMPLETE_CARDIO', payload: record });
      learnGymMoves(state, dispatch, savedCardioIds(state, record));
      playSfx(record.creditsAwarded > 0 ? 'victory' : 'confirm');
    } else {
      playSfx('cancel');
    }
    leaveMachine();
  };

  const rounds = useRowanRounds({ place: 'gym', meta: state.meta, map, state, dispatch, playerRef, paused: !!(tour || rush || !draftReady || setCode) });
  const floor = useGymFloor({ state, player, rounds, enabled: clubOpen && !tour && !rush && draftReady, paused: !!(rounds?.lines || setCode),
    meet: (trainer) => transition.schedule(() => navigate('clubhouse', { tab: 'Arena', trainer }), 80) });
  const greetings = worldClock(state).hour === 9
    ? 'Maple just opened the gym. Check the Clubhouse for her challenges.'
    : 'Use a station or meet a trainer on the gym floor.';
  const move = (dir) => {
    // On the deck you are on the deck. Getting off is the button, the way it is
    // the bar on a real one. While Maple is showing you her floor, the floor
    // is hers — and when Rowan is marching over, you hold your ground.
    if (setCode || rounds?.lines || !draftReady || cardio || done || tour || rush || transition.isBlocked()) return false;
    const { x, y } = playerRef.current;
    const nx = dir === 'left' ? x - 1 : dir === 'right' ? x + 1 : x;
    const ny = dir === 'up' ? y - 1 : dir === 'down' ? y + 1 : y;
    const code = tileAt(map, nx, ny);

    if (!isWalkable(map, nx, ny)) {
      apply({ x, y, facing: dir });
      // Bumping a station is how you use it, so a blocked tile still has to
      // answer. Anything else in the room is just a wall.
      const station = interactionForCode(code, map);
      setFacingStation(station);
      if (clubOpen && station) {
        cue('equipment', station.cardio || code);
        if (STATIONS[code]) { setStation(code); return false; }
      }
      if (station && station.cardio) {
        stepOn(code, { x: nx, y: ny }, station.cardio);
        return false;
      }
      if (station && station.screen) {
        if (code === 'A' && !companion) return false;
        playSfx('confirm');
        // Rowan challenges in the room, with his companion — not a lecture
        // screen that fires the fight by itself.
        if (code === 'A') {
          transition.schedule(() => toBattle({ ...SPAR_PARAMS }), 140);
          return false;
        }
        // Coach is the walking tour until you have a companion — she leads
        // you around her own floor, station by station, then straight into
        // the goal talk where the starter is chosen. After that she is the
        // chat. Re-running the goal screen on a live save would dispatch
        // START_GAME and replace the party, so the guard is the party itself.
        if (code === 'C' && !companion) {
          playSfx('confirm');
          beginStop(0, GYM.anchors.coach);
          return false;
        }
        // The morning after the home lesson she is not the chat yet: she
        // called you back for your first guided session, so walking up to
        // her IS that session until it is in the book.
        if (code === 'C' && state.meta.homeTourDone && !state.meta.mapleSessionDone) {
          transition.schedule(() => navigate('mapleSession'), 140);
          return false;
        }
        const target = station.screen;
        transition.schedule(() => navigate(target, station.params || {}), 140);
      }
      return false;
    }

    if (floor && !floor.canPass({ x: nx, y: ny })) return false;
    if (rounds && !rounds.makeRoom({ x: nx, y: ny })) return false;
    apply({ x: nx, y: ny, facing: dir });
    setFacingStation(null);
    const trigger = triggerForCode(code);
    if (trigger) {
      if (trigger === 'hub') rememberSpot('hub', HUB.anchors.fromGym);
      playSfx('confirm');
      transition.schedule(() => navigate(trigger), 130);
      return false;
    }
  };

  const sessionMiles = metrics.miles;
  const sessionSteps = metrics.steps;
  const breakdown = useMemo(
    () => formatBreakdown(breakdownSince(state.stats.exercises, ((cardio && cardio.base.exercises) || state.stats.exercises), (id) => {
      const w = getWorkout(id);
      return w ? w.name : id;
    })),
    [state.stats.exercises, cardio]
  );

  return (
    <WorldScreen
      map={tour ? tourMap : rush ? mapWithout(GYM, ['A']) : map}
      player={training ? { ...player, pose: 'exercise' } : player}
      walker={tour ? tour.coach : rush ? { ...rush.at, kind: 'rowan' } : null}
      townResidents={!tour && rush?.partner ? [rush.partner] : floor ? [...(rounds?.actors || []), ...floor.actors] : rounds?.actors}
      residentAction={rounds?.action || floor?.action} onResidentApproach={(x, y) => {
        rounds?.approach?.(x, y);
        floor?.approach(x, y);
      }}
      onMove={move}
      place="Quest Fitness"
      objective={
        !draftReady
          ? 'Restoring the cardio console'
          : tour
          ? 'Coach Maple is showing you her floor'
          : rush
            ? 'Rowan is coming over'
            : cardio
            ? cardioLesson
              ? `${machine.name} practice — save a session to teach ${cardioLesson.name}`
              : practice
              ? `${machine.name} practice — sample activity is saved separately`
              : cardio.phase === 'paused'
              ? `${machine.name} paused — paused time earns nothing`
              : machine.tracking === 'gps'
                ? (cardio.gpsStarted ? 'Bike Ride live — GPS movement turns the pedals' : 'Bike ready — start GPS while your real bicycle is parked')
                : machine.tracking === 'timer'
                  ? `On the ${machine.name} — the clock is the workout`
                  : `On the ${machine.name} — only real movement counts`
            : facingStation
              ? facingStation.label
              : !companion
                ? 'Walk up to Coach Maple — she is waiting on the floor'
                : !state.meta.sparDone
                  ? 'Rowan wants a challenge — walk up to him'
                  : state.meta.coachIntroDone && !state.meta.homeTourDone
                    ? 'Head home — how you eat, sleep and live counts too'
                    : state.meta.homeTourDone && !state.meta.mapleSessionDone
                      ? 'Maple called you in — walk up to her for your first guided session'
                      : clubOpen ? greetings : 'Find a station in the guide, or walk up to equipment to use it'
      }
      menu={!draftReady || cardio || done || tour || rush || setCode ? [] : clubOpen ? CLUB_MENU : state.meta.sunkistChapter ? SUNKIST_MENU : MENU}
      stationGuide={clubOpen ? GYM_GUIDE : GYM_STATIONS}
      onSelect={(item) => {
        if (item.value === 'hub') rememberSpot('hub', HUB.anchors.fromGym);
        navigate(item.value);
      }}
      showControl={draftReady && !setCode && !cardio && !done && !tour && !rush}
      dialogue={
        rounds?.lines ? <DialogueBox lines={rounds.lines} onComplete={rounds.finishTalk} />
        : tour && tour.talking ? (
          <DialogueBox key={tour.stop} lines={TOUR_STOPS[tour.stop].lines} onComplete={advanceTour} />
        ) : rush && rush.talking ? (
          <DialogueBox
            lines={ROWAN_CHALLENGE}
            onComplete={() => { setRush(null); playSfx('confirm'); toBattle({ ...SPAR_PARAMS }); }}
          />
        ) : null
      }
      playerActivity={cardio ? {
        type: cardio.machineId,
        companionSpot: furnishingAt(GYM, player.x, player.y)?.companionSpot,
        // Real measured movement is the ONLY thing that animates the
        // character: GPS deltas for the bike, sensor steps for the deck,
        // climber and elliptical, logged strokes for the rower. A paused
        // console never animates, and an open console alone never does.
        active: machine.tracking === 'gps'
          ? !!(cardio.gpsStarted && cardio.phase === 'running' && moving)
          : sessionLive,
      } : done ? { type: done.machineId, active: false,
        companionSpot: furnishingAt(GYM, player.x, player.y)?.companionSpot } : null}
      worldOverlay={cardio ? (
        <>
          <KeepAwakeOnDeck />
          <CardioConsole
            compact
            sample={practice}
            station={cardio.machineId}
            phase={cardio.phase}
            seconds={cardio.activeSeconds}
            miles={sessionMiles}
            steps={sessionSteps}
            kcal={liveKcal}
            credits={liveCredits}
            manual={cardio.manual}
            taps={cardio.taps}
            breakdown={breakdown}
            bodyWeightLb={bodyWeight}
            moving={machineMoving}
            gpsActive={!!(cardio.gpsStarted && (dist.running || practice))}
            gpsError={machine.tracking === 'gps' ? dist.gpsError : null}
            note={note}
            onStartGps={machine.tracking === 'gps' ? startBikeRide : null}
            onTap={machine.tapMetric ? logStroke : null}
            onPause={togglePause}
            onResume={togglePause}
            onInject={machine.tracking === 'steps' && dist.showInjector ? dist.injectSteps : null}
            onStop={cardio.phase === 'ready' ? abandonUnstarted : finishSession}
          />
          {practice ? (
            <PracticeCardioControls
              machine={machine}
              active={practiceActive}
              disabled={cardio.phase !== 'running'}
              onToggle={() => setPracticeActive((value) => !value)}
            />
          ) : null}
        </>
      ) : done ? (
        <CardioSummary
          station={done.machineId}
          activeSeconds={done.activeSeconds}
          inactiveSeconds={done.inactiveSeconds || 0}
          pausedSeconds={done.pausedSeconds}
          miles={done.metrics.miles}
          steps={done.metrics.steps}
          taps={done.taps}
          kcal={sessionKcal(done, done.metrics, bodyWeight)}
          credits={cardioCredits(done.activeSeconds)}
          manual={done.manual}
          onManual={(key, value) => setDone((cur) => setManual(cur, key, value))}
          onSave={saveSession}
        />
      ) : setCode ? <StationPanel code={setCode} close={closeSet} onActive={setTraining} /> : null}
      status={
        tour || rush ? (
          <CompanionStatus companion={companion} stats={state.stats} />
        ) : cardio ? null : (
          <CompanionStatus companion={companion} stats={state.stats} />
        )
      }
    />
  );
}
