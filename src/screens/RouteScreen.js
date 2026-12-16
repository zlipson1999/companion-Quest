import { localTrail, onJourney, trailTown, whereabouts } from '../data/travel';
// Route 1. Real distance moves you: steps become miles (or GPS on a run), your
// character advances, milestones drop items, and the party discovers
// encounters — companions to meet and bad habits to work through.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isPracticeMode } from '../state/practice';
import { AppState, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSessionAwake } from '../state/useSessionAwake';
import { Screen, ProgressBar, PixelText, PixelButton, TrailAction, CardioConsole, TOP_INSET, FieldCard, CompanionStatus } from '../components';
import { HudButton, HudPanel } from '../components/PixelHud';
import TrailScene from '../components/TrailScene';
import { palette, space, tokens } from '../theme';
import { useGame, useCompanion } from '../state';
import { useNav, PLACE_LABELS } from './navContext';
import { playSfx } from '../audio';
import { pacingForGoal, formatMiles, STEPS_PER_MILE } from '../data/route';
import { TRAIL_WORLD_PIXELS_PER_MILE } from '../data/trailSections';
import { trailTravelDuration } from '../data/trailMotion';
import { isGrownForm, rollWildEncounter } from '../data/wild';
import { encounterContext, encounterMeterScale } from '../state/companionLife';
import { encourageLine } from '../data/personality';
import {
  ROUTES,
  getRoute,
  isRegionalWarden,
  trailOf,
  trailReady,
  wardenBattle,
} from '../data/routes';
import { getCreature } from '../data/creatures';
import { getWarden } from '../data/wardens';
import { breakdownSince, formatBreakdown } from '../data/exercises';
import { getWorkout } from '../data/workouts';
import { routeCheer, pickupLine } from '../coach';
import useCardio from './useCardio';
import { forgetSpot, recallSpot, rememberSpot } from './placeMemory';
import { DEFAULT_BODY_WEIGHT_LB, formatClock } from '../state/cardioMaths';
import { saveGame } from '../state/storage';
import { trailEndpointState, trailEncounterLandmark } from '../state/trailJourney';
import BagScreen from './BagScreen';
import TrailCampScreen from './TrailCampScreen';
import { SkyTint } from '../components/WildernessArt';
import { WeatherFront } from '../components/LaneWeather';
import { survey, weatherHour, trailGuideAt } from '../state/wildernessReducer';
import { cue } from '../audio/livingSound';

const campTip = 'Open Camp to revisit the places you’ve reached.';

export default function RouteScreen({ params = {} }) {
  useSessionAwake();
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const { navigate, toBattle } = useNav();
  const { width, height } = useWindowDimensions();
  const landscape = width >= 620 && width > height * 1.45;
  const wide = width >= 900 || landscape;
  const [sceneSize, setSceneSize] = useState({ width, height });
  // The HUD switches between a bottom panel and a side rail. On web a
  // delayed layout event from the previous arrangement can otherwise leave
  // the scenery narrower or shorter than the viewport until another resize.
  const viewport = useRef(null);
  const measureScene = useCallback((event) => {
    const bounds = viewport.current?.getBoundingClientRect?.() || event?.nativeEvent?.layout;
    if (!(bounds?.width > 0 && bounds.height > 0)) return;
    const { width: w, height: h } = bounds;
    setSceneSize(last => last.width === w && last.height === h ? last : {width:w, height:h});
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || !viewport.current) return undefined;
    measureScene();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => measureScene());
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [measureScene, landscape, wide]);
  const [frameHeight, setFrameHeight] = useState(height);
  const [headerHeight, setHeaderHeight] = useState(0);
  const narrowHeader = !landscape && width < 510;
  const pacing = pacingForGoal(state.goalId);
  const { route, progress } = trailOf(state.trails);
  const keeper = useMemo(() => {
    const trainer = getWarden(route.id);
    const creature = getCreature(route.warden);
    return trainer && creature ? { ...trainer, creature } : null;
  }, [route.id, route.warden]);
  const ready = trailReady(route, progress);
  const regionalWarden = isRegionalWarden(route);
  const gateTitle = regionalWarden ? 'Warden' : 'Keeper';
  const endpointState = trailEndpointState(route, progress);
  const atTrailEnd = endpointState !== 'walking';
  const [visuallyArrived, setVisuallyArrived] = useState(atTrailEnd);
  const nextTrail = ROUTES[ROUTES.findIndex((item) => item.id === route.id) + 1];
  const localTown = onJourney(state) ? whereabouts(state).town : null;
  const nextTrailUnlocked = nextTrail && localTrail(state,nextTrail.id);
  const nextStop = localTown && nextTrail && trailTown(nextTrail.id)!==localTown ? trailTown(nextTrail.id) : null;

  const onWeb = Platform.OS === 'web';
  const practice = isPracticeMode();
  const exploring = !!(state.meta?.sunkistChapter && practice && companion);
  const wild = exploring ? survey(state) : null;
  const [campPage, setCampPage] = useState('Camp');
  // Only update the guide when the displayed hundredth of a mile or the
  // available action changes. Keep continuous motion local to the scene.
  const [guide, setGuide] = useState(() => wild && ({
    routeId:route.id, ...trailGuideAt(wild.stops, progress.miles),
  }));
  const currentGuide = guide?.routeId === route.id ? guide : wild && trailGuideAt(wild.stops, progress.miles);
  const here = wild?.stops.find(s => s.reached && s.id === currentGuide?.site);
  const ahead = wild?.stops.find(s => s.id === currentGuide?.next);
  const invitation = exploring && state.meta.lane?.hike === 'invited';
  const stepSound = useRef(0);
  const climateContext = wild ? {
    hour: weatherHour(wild.clock),
    unusual: !!wild.notes.cave || ['rain', 'storm'].includes(wild.clock.weather),
  } : {};
  const [message, setMessage] = useState(
    exploring ? invitation ? 'Rowan is waiting with his partner at camp.' : campTip
      : practice
      ? 'Follow the path into the woods. The trail ends at a clearing.'
      : Platform.OS === 'web'
      ? 'A browser can show the trail. It cannot walk it. Open this on a phone — real steps are the only input.'
      : 'The trail opens up ahead. Every real step carries you forward!'
  );
  const [encMeter, setEncMeter] = useState(0);
  const [sheet, setSheet] = useState(null);
  const sheetOpen = sheet !== null;
  const [endingSession, setEndingSession] = useState(false);
  const [practiceWalking, setPracticeWalking] = useState(false);
  const [practiceBurst, setPracticeBurst] = useState(false);
  const burstTimer = useRef(null);
  const session = useRef(
    recallSpot('route:session', null) || {
      miles: state.stats.distanceMi,
      steps: state.stats.totalSteps,
      sets: state.stats.sets,
      exercises: state.stats.exercises,
      reps: state.stats.reps,
      holdSec: state.stats.holdSec,
      startedAt: Date.now(),
    }
  );
  useEffect(() => { rememberSpot('route:session', session.current); }, []);

  const [seconds, setSeconds] = useState(Math.floor((Date.now() - session.current.startedAt) / 1000));
  useEffect(() => {
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - session.current.startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const encMiRef = useRef(0);
  const encThreshRef = useRef(pacing.encMin + Math.random() * (pacing.encMax - pacing.encMin));
  const encounterStartRef = useRef({ routeId: route.id, miles: progress.miles });
  const busyRef = useRef(false);
  const encTimer = useRef(null);
  const pendingEncounter = useRef(null);
  const displayedTravel = useRef(null);
  const [approachingEncounter, setApproachingEncounter] = useState(false);
  const trailRef = useRef(route);
  trailRef.current = route;

  // Announce a stop once the visible party reaches it.
  const wildRef = useRef(null);
  wildRef.current = wild;
  const onTravelFrame = useCallback((frame) => {
    const land = wildRef.current;
    if (land && frame.active && land.route.id === frame.routeId) {
      const {site,next,remaining} = trailGuideAt(land.stops, frame.miles);
      setGuide(last => last?.routeId === frame.routeId && last.site === site && last.next === next && last.remaining === remaining
        ? last : {routeId:frame.routeId, site, next, remaining});
      if (!sheetOpen && !endingSession && Math.abs(frame.miles - stepSound.current) > 0.0026) {
        stepSound.current = frame.miles;
        const ground = land.clock.weather === 'snow' ? 'snow' : ['arid','coast'].includes(land.route.edge) ? 'sand'
          : ['stone','alpine'].includes(land.route.edge) ? 'stone' : 'grass';
        cue('step', ground);
      }
    }
    displayedTravel.current = frame;
    const pending = pendingEncounter.current;
    if (!pending) return;
    const visible = frame.active && AppState.currentState !== 'background' && AppState.currentState !== 'inactive'
      && (typeof document === 'undefined' || !document.hidden);
    if (!visible || sheetOpen || endingSession || frame.routeId !== pending.routeId || frame.miles + 1e-7 < pending.miles) {
      if (encTimer.current) { clearTimeout(encTimer.current); encTimer.current = null; }
      return;
    }
    // The roll already happened when accepted distance crossed its threshold.
    // Wait here until the feet finish that batch, then allow time to read the
    // encounter line. No timer guesses how long the terrain animation takes.
    if (approachingEncounter) setApproachingEncounter(false);
    if (encTimer.current) return;
    const timer = setTimeout(() => {
      if (encTimer.current !== timer) return;
      encTimer.current = null;
      if (pendingEncounter.current !== pending || !displayedTravel.current?.active
        || displayedTravel.current.routeId !== pending.routeId || sheetOpen || endingSession
        || AppState.currentState === 'background' || AppState.currentState === 'inactive'
        || (typeof document !== 'undefined' && document.hidden)) return;
      pendingEncounter.current = null;
      toBattle(pending.battle);
    }, 550);
    encTimer.current = timer;
  }, [approachingEncounter, sheetOpen, endingSession, toBattle]);

  const { dist, moving } = useCardio({
    routeId: route.id,
    onDelta: (dM) => {
      if (dM <= 0 || busyRef.current || !companion) return;
      encMiRef.current += dM;
      const current = trailRef.current;
      const ctx = encounterContext(state, {
        ...climateContext,
        sessionMiles: encMiRef.current,
        trailId: current.id,
        bond: companion.bond,
      });
      const thresh = encThreshRef.current * encounterMeterScale(companion.creature, ctx);
      setEncMeter(Math.min(1, encMiRef.current / thresh));
      if (encMiRef.current < thresh) return;
      busyRef.current = true;
      setPracticeWalking(false);
      setPracticeBurst(false);
      const enc = rollWildEncounter(
        state.stats.milestonesReached + 1,
        current.companions,
        current.warden,
        ctx,
        companion.creature
      );
      const c = getCreature(enc.creatureId);
      dispatch({ type: 'SEE_CREATURE', payload: { id: enc.creatureId } });
      playSfx('encounter');
      const voice = encourageLine(companion.creature);
      setMessage(
        enc.isCompanion
          ? `${c.name} steps onto the trail and watches you.${voice ? ` ${voice}` : ''}`
          : isGrownForm(enc.creatureId)
            ? `${c.name} is a grown form you already know. This meeting is a challenge, not an invitation.`
            : `${c.name} gathers across the path.`
      );
      pendingEncounter.current = { routeId: current.id,
        miles: Math.min(current.miles, encounterStartRef.current.miles + encMiRef.current), battle: {
        ...enc,
        from: 'route',
        routeId: current.id,
        stageTone: current.stageTone,
        horizon: current.horizon,
      } };
      setApproachingEncounter(true);
    },
    onMilestone: (item) => setMessage(`Milestone! ${pickupLine(item.name)} ${routeCheer()}`),
  });

  const practiceAdvance = useRef(dist.advancePractice);
  practiceAdvance.current = dist.advancePractice;
  useEffect(() => {
    if (!practice || !practiceWalking || atTrailEnd || sheetOpen || endingSession) return undefined;
    const advance = () => {
      if (busyRef.current || (typeof document !== 'undefined' && document.hidden)) {
        setPracticeWalking(false);
        return;
      }
      practiceAdvance.current(8);
    };
    advance();
    const timer = setInterval(advance, 500);
    const stop = () => { setPracticeWalking(false); setPracticeBurst(false); };
    const sub = AppState.addEventListener('change', (value) => { if (value !== 'active') stop(); });
    const visibility = () => { if (document.hidden) stop(); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility);
    return () => {
      clearInterval(timer);
      sub.remove();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility);
    };
  }, [practice, practiceWalking, atTrailEnd, sheetOpen, endingSession, route.id]);
  useEffect(() => {
    if (!atTrailEnd) return;
    setPracticeWalking(false);
    setPracticeBurst(false);
    if (burstTimer.current) clearTimeout(burstTimer.current);
  }, [atTrailEnd]);
  useEffect(() => () => { if (burstTimer.current) clearTimeout(burstTimer.current); }, []);
  const trailMoving = !atTrailEnd && !sheetOpen && !endingSession
    && (approachingEncounter || !busyRef.current && (practice ? practiceWalking || practiceBurst : moving));
  // Continue recording real activity while waiting, but hold the pictured
  // encounter at the batch that found it rather than moving its destination.
  const sceneProgressMiles = pendingEncounter.current?.routeId === route.id
    ? Math.min(progress.miles, pendingEncounter.current.miles) : progress.miles;
  const exploreFarther = () => {
    if (busyRef.current || endingSession) return;
    setPracticeBurst(!atTrailEnd);
    if (burstTimer.current) clearTimeout(burstTimer.current);
    const steps = 100;
    burstTimer.current = setTimeout(() => setPracticeBurst(false),
      trailTravelDuration(steps / STEPS_PER_MILE * TRAIL_WORLD_PIXELS_PER_MILE) + 500);
    dist.advancePractice(steps);
  };

  const running = practice ? trailMoving : moving || dist.running;
  const sceneEncounterContext = companion ? encounterContext(state, {
    ...climateContext,
    sessionMiles: encMiRef.current,
    trailId: route.id,
    bond: companion.bond,
  }) : null;
  const encounterAtMiles = companion ? trailEncounterLandmark(
    route.miles,
    encounterStartRef.current.routeId === route.id ? encounterStartRef.current.miles : progress.miles,
    encThreshRef.current * encounterMeterScale(companion.creature, sceneEncounterContext)
  ) : null;
  const endpointMessage = endpointState === 'cleared'
    ? nextTrailUnlocked ? `Trail cleared. ${nextTrail.name} is ready when you are.` : nextStop ? 'Trail cleared. Visit '+nextStop.name+' for '+nextTrail.name+'.' : 'Trail cleared. You have reached the final clearing.'
    : ready ? `You have reached the trail's end. The ${gateTitle} is waiting in the clearing.`
      : `You have reached the trail's end. Explore the clearing for challenges: ${Math.max(0, route.reps - progress.reps)} more reps to meet the ${gateTitle}.`;
  const visibleMessage = atTrailEnd && !busyRef.current
    ? visuallyArrived ? endpointMessage : 'Following the last bend into the clearing.' : message;
  const sessionMiles = Math.max(0, state.stats.distanceMi - session.current.miles);
  const sessionSteps = Math.max(0, state.stats.totalSteps - session.current.steps);
  const breakdown = useMemo(
    () => formatBreakdown(breakdownSince(state.stats.exercises, session.current.exercises, (id) => {
      const w = getWorkout(id);
      return w ? w.name : id;
    })),
    [state.stats.exercises]
  );
  const sessionWorkouts = Math.max(0, state.stats.sets - session.current.sets);

  useEffect(() => () => {
    pendingEncounter.current = null;
    if (encTimer.current) clearTimeout(encTimer.current);
  }, []);

  const toggleRun = async () => {
    if (dist.running) {
      dist.stopRun();
      setMessage('Run ended. Nice work out there!');
    } else {
      const ok = await dist.startRun();
      if (ok) setMessage('Run started — GPS is tracking your real miles. Go!');
    }
  };

  const endTrailSession = async () => {
    if (endingSession) return;
    setEndingSession(true);
    setSheet(null);
    pendingEncounter.current = null;
    setApproachingEncounter(false);
    if (encTimer.current) {
      clearTimeout(encTimer.current);
      encTimer.current = null;
    }
    busyRef.current = true;
    if (dist.running) dist.stopRun();

    // Distance, challenge reps, pickups and credits enter the main state as
    // they happen. Flush that latest state before leaving so ending halfway
    // through a trail is an explicit save point, not merely a navigation.
    const saved = await saveGame(state);
    if (!saved) {
      busyRef.current = false;
      setEndingSession(false);
      setMessage('Progress is still on this screen, but the save failed. Please try End Trail Session again.');
      return;
    }

    forgetSpot('route:session');
    if (localTown && params.from==='junction') navigate('junction');
    else if (localTown && localTown.id!=='sunkist') navigate('station');
    else navigate('hub', { entry: 'trail' });
  };

  const pickTrail = (id) => {
    if (!localTrail(state,id)) return;
    pendingEncounter.current = null;
    setApproachingEncounter(false);
    if (encTimer.current) { clearTimeout(encTimer.current); encTimer.current = null; }
    busyRef.current = false;
    const nextProgress = trailOf({ ...state.trails, activeId: id }).progress;
    encounterStartRef.current = { routeId: id, miles: nextProgress.miles };
    setPracticeWalking(false);
    setPracticeBurst(false);
    setVisuallyArrived(false);
    if (burstTimer.current) clearTimeout(burstTimer.current);
    dispatch({ type: 'SET_TRAIL', payload: { routeId: id } });
    encMiRef.current = 0;
    setEncMeter(0);
    const next = getRoute(id);
    setMessage(`${next.name} stretches out ahead.`);
  };

  const challengeWarden = () => {
    if (!ready || !visuallyArrived || busyRef.current) return;
    if (!companion) {
      setMessage(`Meet Coach Maple in the gym — then the ${gateTitle} has someone to meet.`);
      return;
    }
    busyRef.current = true;
    const battle = { ...wardenBattle(route), trailViewport: {
      width: sceneSize.width, height: sceneSize.height,
      frameWidth: sceneSize.width + (landscape ? 252 : 0), frameHeight, headerHeight, landscape,
      trailMiles: route.miles, name: route.name, region: route.region,
      progressLabel: `${formatMiles(progress.miles)} / ${route.miles} mi · ${progress.reps} / ${route.reps} challenge reps`,
    } };
    const c = getCreature(battle.creatureId);
    dispatch({ type: 'SEE_CREATURE', payload: { id: battle.creatureId } });
    playSfx('encounter');
    setMessage(
      keeper
        ? `${keeper.name} and ${c.name} are ready. ${battle.regionalWarden ? `The Warden of ${route.region} guards the way forward.` : `Clear this Keeper challenge to open the next trail.`}`
        : `${c.name} takes the path.`
    );
    encTimer.current = setTimeout(() => toBattle(battle), 550);
  };

  const makeCamp = (page = 'Camp') => {
    if (!exploring || endingSession || busyRef.current) return;
    setPracticeWalking(false);
    setPracticeBurst(false);
    if (burstTimer.current) clearTimeout(burstTimer.current);
    setCampPage(page);
    setSheet('camp');
    cue('page');
  };
  // Show one named stop in the controls. A fishing float or a tiny tent
  // placed at a fixed offset from a bend can land on rocks, grass or trees.
  const stopTitle = here?.title || (invitation ? 'Tea with Rowan' : ahead?.title);
  const visit = !!(here || invitation);
  const distanceLabel = ahead ? formatMiles(currentGuide.remaining) + ' ahead' : '';
  const guideButton = exploring && !atTrailEnd && stopTitle && !busyRef.current && !endingSession ? (
    <PixelButton size="small" tone={visit ? 'gold' : 'dark'}
      label={visit ? stopTitle : stopTitle + ', ' + distanceLabel + '. View discoveries'}
      onPress={() => makeCamp(here?.id || (invitation ? 'Camp' : 'Discoveries'))}
      style={{paddingHorizontal:9,paddingVertical:6,flex:wide && !landscape ? 1 : undefined}}>
      <View style={{width:'100%',flexDirection:landscape?'column':'row',alignItems:landscape?'flex-start':'center',
        justifyContent:'space-between',gap:landscape?2:6}}>
        <PixelText size="small" numberOfLines={1} style={{flexShrink:1,fontWeight:'800'}}
          color={visit?tokens.textOnPaper:tokens.textOnDark}>{stopTitle}</PixelText>
        <PixelText size="tiny" color={visit?tokens.textOnPaper:tokens.accent} style={{fontWeight:'700'}}>
          {visit ? 'Visit now  ›' : distanceLabel + '  ›'}
        </PixelText>
      </View>
    </PixelButton>
  ) : null;
  const sideBattle = (battle) => {
    if (endingSession || busyRef.current) return;
    busyRef.current = true;
    setSheet(null);
    playSfx('encounter');
    toBattle(battle);
  };
  const trailPanel = (
    <CardioConsole
      // The trail is not a machine. Left unset this defaulted to 'treadmill',
      // so a footpath printed the deck's stat line and told you to stay on the
      // deck while it moves.
      station={null}
      title={route.name.toUpperCase()}
      seconds={seconds}
      miles={sessionMiles}
      steps={sessionSteps}
      workouts={sessionWorkouts}
      breakdown={breakdown}
      bodyWeightLb={state.settings.bodyWeightLb || DEFAULT_BODY_WEIGHT_LB}
      moving={running}
      onInject={dist.showInjector ? dist.injectSteps : null}
    >
      {dist.running ? <PixelText size="tiny" color={palette.hpHigh} style={{ marginTop: space.sm }}>● GPS RUN</PixelText> : null}
      <ProgressBar value={progress.miles} max={route.miles} color={palette.hpHigh} height={12} label={`${route.miles} mi for the ${gateTitle}`} showText={false} style={{ marginTop: space.sm }} />
      <ProgressBar value={progress.reps} max={route.reps} color={palette.accent} height={8} label={`${route.reps} reps in challenges`} showText={false} style={{ marginTop: 6 }} />
      <ProgressBar value={encMeter} max={1} color={palette.secondary} height={6} label="Trail signs" showText={false} style={{ marginTop: 6 }} />
      <PixelText size="tiny" color={palette.windowFill} style={{ marginTop: 6 }}>
        {formatMiles(progress.miles)} / {route.miles} mi · {progress.reps}/{route.reps} reps
        {progress.pin ? ` · ${regionalWarden ? route.pinName : 'trail cleared'}` : ''}
      </PixelText>
    </CardioConsole>
  );

  const stepPanel = practice ? (
    <FieldCard tone="ink" pad={10} style={{ marginBottom: space.sm }}>
      <PixelText size="small" color={palette.secondary}>Your practice journey</PixelText>
      <PixelText size="tiny" color={palette.windowFill} style={{ marginTop: 6, lineHeight: 17 }}>
        Close this menu and use the practice walking controls to explore. Distance, exercise logs, rewards, and companions stay in this separate save. No account or fitness history is shared.
      </PixelText>
    </FieldCard>
  ) : dist.showInjector ? (
    <FieldCard tone="ink" pad={10} style={{ marginBottom: space.sm }}>
      <PixelText size="tiny" color={palette.danger}>No step counter available</PixelText>
      {dist.pedDiag ? (
        <PixelText size="tiny" color={palette.windowFill} style={{ marginTop: 5, lineHeight: 13 }}>
          {dist.pedDiag.host} · {dist.pedDiag.platform}{'\n'}permission: {dist.pedDiag.permission || 'unknown'}
          {dist.pedDiag.error ? `\nerror: ${dist.pedDiag.error}` : ''}
        </PixelText>
      ) : null}
      <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 6, lineHeight: 12 }}>
        Until it works, these buttons stand in for real steps.
      </PixelText>
      <View style={{ flexDirection: 'row', marginTop: space.sm }}>
        {[[100, '+0.05mi'], [500, '+0.25mi'], [2000, '+1mi']].map(([n, label], i) => (
          <PixelButton key={n} label={label} tone="primary" size="small" style={{ flex: 1, marginRight: i < 2 ? 6 : 0, paddingVertical: 8 }} sound="cursor" onPress={() => dist.injectSteps(n)} />
        ))}
      </View>
    </FieldCard>
  ) : (
    <FieldCard tone="ink" pad={10} style={{ marginBottom: space.sm }}>
      <PixelText size="tiny" color={palette.hpHigh}>
        {dist.source === 'pedometer'
          ? 'Step counter connected — walk to advance!'
          : dist.source === 'probing'
          ? 'Looking for a step counter...'
          : 'Counting your steps — keep the app open and walk!'}
      </PixelText>
      {dist.source === 'motion' ? <PixelText size="small" color={palette.secondary} style={{ marginTop: 6 }}>{dist.motionSteps} steps detected</PixelText> : null}
      {dist.motionSlow ? (
        <PixelText size="tiny" color={palette.hpMid} style={{ marginTop: 5, lineHeight: 12 }}>
          This phone reports motion at {dist.motionHz} Hz, which is too slow to catch every footfall — your real step count is higher than this. A development build fixes it properly; see docs/STEP_COUNTING.md.
        </PixelText>
      ) : null}
      <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 4, lineHeight: 12 }}>
        {dist.source === 'pedometer'
          ? 'Your phone counts steps even with the screen off. Tap Start Run for GPS distance.'
          : 'No step counter on this build, so the app is reading motion itself — that only works while this screen is open. Start Run uses GPS instead and works better outdoors.'}
      </PixelText>
    </FieldCard>
  );

  return (
    <Screen padTop={false} style={{ padding: 0, backgroundColor: tokens.surface }}>
      <View testID="trail-screen-frame" style={{ flex: 1, flexDirection: landscape ? 'row' : 'column' }} onLayout={(e) => {
        const nextHeight = e.nativeEvent.layout.height;
        if (nextHeight && nextHeight !== frameHeight) setFrameHeight(nextHeight);
      }}>
        <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
        <HudPanel testID="trail-scene-header" textured onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
          style={{ paddingTop: landscape ? 4 : TOP_INSET, paddingBottom: landscape ? 4 : 8,
            paddingHorizontal: landscape ? 8 : wide ? 16 : 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            {!landscape ? <PixelText size="tiny" color={tokens.accent} style={{ fontSize: 10, letterSpacing: 1.8, fontWeight: '700' }}>
              {route.region.toUpperCase()}
            </PixelText> : null}
            <PixelText size="heading" color={tokens.textOnDark} numberOfLines={landscape ? 1 : 2}
              style={{ marginTop: landscape ? 0 : 2, fontSize: landscape ? 20 : wide ? 27 : narrowHeader && route.name.length > 13 ? 19 : 23,
                ...(narrowHeader ? { lineHeight: 24 } : {}) }}>
              {route.name}
            </PixelText>
            {!landscape ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 3 }}>
              {narrowHeader
                ? `${formatMiles(progress.miles)}/${route.miles} mi · ${progress.reps}/${route.reps} reps`
                : `${formatMiles(progress.miles)} / ${route.miles} mi · ${progress.reps} / ${route.reps} challenge reps`}
            </PixelText> : null}
          </View>
          {wide && !landscape ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginRight: 10 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: trailMoving ? tokens.growth : tokens.disabledInk }} />
            <PixelText size="small" color={tokens.textOnDarkDim}>{trailMoving ? 'Walking together' : dist.running ? 'GPS connected' : 'At your own pace'}</PixelText>
          </View> : null}
          {exploring ? <HudButton label="Trail camp" icon="compass" caption={width >= 420 || (width >= 340 && route.name.length <= 13) ? 'Camp' : undefined}
            disabled={endingSession || busyRef.current} onPress={() => makeCamp()} /> : null}
          <HudButton label="Open backpack" icon="bag" caption={wide ? 'Bag' : undefined}
            disabled={endingSession || busyRef.current}
            onPress={() => { if (!endingSession && !busyRef.current) setSheet('backpack'); }} />
          <HudButton label="Journal" icon="book" caption={width >= (exploring ? 480 : 390) ? 'Journal' : undefined}
            onPress={() => setSheet('journal')} />
        </HudPanel>

        <View testID="trail-scene-viewport" ref={viewport} onLayout={measureScene}
          style={{ flex: 1, minHeight:0, minWidth:0, overflow: 'hidden', backgroundColor: tokens.surfaceRaised }}>
          <TrailScene width={sceneSize.width} height={sceneSize.height} moving={trailMoving}
            finishSteps={exploring && !sheetOpen && !endingSession}
            playerGender={state.playerGender} playerOutfit={state.playerOutfit} companion={companion} keeper={keeper} tone={route.stageTone || route.id}
            routeId={route.id} progressMiles={sceneProgressMiles} trailMiles={route.miles}
            encounterAtMiles={encounterAtMiles} encounterProgress={encMeter} endpointState={endpointState}
            onArrivalChange={setVisuallyArrived} onTravelFrame={onTravelFrame} />
          {wild ? <>
            <SkyTint clock={wild.clock} />
            <WeatherFront {...wild.clock} width={sceneSize.width} height={sceneSize.height} />
          </> : null}
          {companion ? <View pointerEvents="none" style={{ position: 'absolute', left: 8, top: 8, width: landscape ? 144 : 164 }}>
            <CompanionStatus companion={companion} compact />
          </View> : null}
        </View>
        </View>

        <View style={{ width: landscape ? 252 : '100%', backgroundColor: tokens.surface, paddingHorizontal: landscape ? 12 : wide ? 24 : 16,
          borderTopWidth: landscape ? 0 : 1, borderLeftWidth: landscape ? 1 : 0, borderColor: tokens.frameLight }}>
          <ScrollView showsVerticalScrollIndicator={false} style={landscape ? { flex: 1, minHeight: 0 } : { maxHeight: Math.max(72, frameHeight * 0.26), flexGrow: 0 }}
            contentContainerStyle={{ paddingTop: 12, paddingBottom: 12 }}>
            <View style={{ width: '100%', maxWidth: 1060, alignSelf: 'center' }}>
              <View style={{ flexDirection: wide && !landscape ? 'row' : 'column', gap: wide && !landscape ? 32 : 12, alignItems: wide && !landscape ? 'center' : 'stretch' }}>
                {(!guideButton || wide || visibleMessage !== campTip) ? <PixelText size="small" color={tokens.textOnDark} style={{ flex: wide && !landscape ? 1 : undefined, lineHeight: 20 }}>
                  {visibleMessage}
                </PixelText> : null}
                <View style={{ flexDirection: 'row', flexWrap: landscape ? 'wrap' : 'nowrap', alignItems: 'center', gap: landscape ? 12 : wide ? 24 : 18, width: wide && !landscape ? 390 : '100%' }}>
                  <View>
                    <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ fontSize: 10, letterSpacing: 0.7 }}>THIS WALK</PixelText>
                    <PixelText size="body" color={tokens.textOnDark} style={{ fontSize: 20, fontWeight: '700', marginTop: 2 }}>
                      {sessionMiles.toFixed(2)} <PixelText size="tiny" color={tokens.textOnDarkDim}>mi</PixelText>
                    </PixelText>
                  </View>
                  <View>
                    <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ fontSize: 10, letterSpacing: 0.7 }}>TIME</PixelText>
                    <PixelText size="body" color={tokens.textOnDark} style={{ fontSize: 20, fontWeight: '700', marginTop: 2 }}>
                      {formatClock(seconds)}
                    </PixelText>
                  </View>
                  <HudPanel style={{ flex: 1, minWidth: 94, padding: 6, flexBasis: landscape ? '100%' : undefined }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7, gap: 5 }}>
                      <PixelText size="tiny" color={tokens.textOnDarkDim}>Trail signs</PixelText>
                      <PixelText size="tiny" color={tokens.accent}>{Math.round(encMeter * 100)}%</PixelText>
                    </View>
                    <ProgressBar value={Math.round(encMeter * 100)} max={100} color={tokens.accent}
                      height={7} showText={false} accessibilityLabel="Progress toward the next discovery" />
                  </HudPanel>
                </View>
              </View>
              {onWeb && !practice && dist.source === 'none' && !dist.running && !dist.showInjector ? (
                <PixelText size="tiny" color={palette.secondary} style={{ marginTop: 10 }}>
                  For real distance, play on your phone. To explore on a desktop, return to the title and choose the separate practice adventure.
                </PixelText>
              ) : null}
              {dist.gpsError ? <PixelText size="tiny" color={palette.danger} style={{ marginTop: 8 }}>{dist.gpsError}</PixelText> : null}
            </View>
          </ScrollView>

          <View style={{ width: '100%', maxWidth: 1060, alignSelf: 'center', paddingBottom: 12,
            flexDirection: wide && !landscape ? 'row' : 'column', gap: 8 }}>
            {guideButton}
            {practice ? (
              <View style={{ flex: wide && !landscape ? 1 : undefined, flexDirection: landscape ? 'column' : 'row', gap: 8 }}>
                {!atTrailEnd ? <PixelButton label={practiceWalking ? 'Stop walking' : 'Start walking'} tone={practiceWalking ? 'dark' : 'primary'} size="small"
                  disabled={endingSession || busyRef.current || (atTrailEnd && !visuallyArrived)} style={{ flex: 1, paddingVertical: 10 }}
                  onPress={() => { if (!busyRef.current && !endingSession) { setPracticeBurst(false); setPracticeWalking((value) => !value); } }} /> : null}
                <PixelButton label={atTrailEnd ? 'Explore clearing' : 'Explore farther'} tone="gold" size="small"
                  disabled={endingSession || busyRef.current || (atTrailEnd && !visuallyArrived)} style={{ flex: 1, paddingVertical: 10 }}
                  onPress={exploreFarther} />
              </View>
            ) : (
              <PixelButton label={dist.running ? 'Stop Run' : 'Start Run (GPS)'}
                tone={dist.running ? 'danger' : 'primary'} sound="confirm" size="small"
                style={{ flex: wide && !landscape ? 1 : undefined }} onPress={toggleRun} />
            )}
            {ready ? (
              <PixelButton label={`Challenge the ${gateTitle}`} tone="gold" size="small"
                disabled={!visuallyArrived} style={{ flex: wide && !landscape ? 1 : undefined }} onPress={challengeWarden} />
            ) : progress.pin && nextTrailUnlocked ? (
              <PixelButton label={`Continue to ${nextTrail.name}`} tone="primary" size="small"
                style={{ flex: wide && !landscape ? 1 : undefined }}
                onPress={() => { pickTrail(nextTrail.id); setSheet(null); }} />
            ) : progress.pin ? (
              <View style={{ justifyContent: 'center', paddingVertical: 4, paddingHorizontal: wide ? 14 : 0 }}>
                <PixelText size="tiny" color={palette.secondary} align="center">
                  {nextStop ? 'Next stop · '+nextStop.name : regionalWarden ? `${route.pinName} earned · next region open` : 'Trail cleared · next trail open'}
                </PixelText>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {sheet === 'camp' ? <Modal visible animationType="fade" onRequestClose={() => setSheet(null)}>
        <TrailCampScreen params={{ site: campPage }} onClose={() => setSheet(null)} onChallenge={sideBattle} />
      </Modal> : null}
      {sheet === 'backpack' ? <Modal visible animationType="fade" onRequestClose={() => setSheet(null)}>
        <BagScreen onClose={() => setSheet(null)} />
      </Modal> : null}
      <Modal visible={sheet === 'journal'} transparent animationType="fade" onRequestClose={() => setSheet(null)}>
        <Pressable style={{ flex: 1, backgroundColor: '#081C2BEE', padding: wide ? 28 : 12,
          alignItems: 'center', justifyContent: 'center' }} onPress={() => setSheet(null)}>
          <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 760, maxHeight: '92%',
            backgroundColor: tokens.surface, borderColor: tokens.frameLight, borderWidth: 1,
            borderRadius: 3, padding: wide ? 24 : 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <View>
                <PixelText size="tiny" color="#c9cc9f" style={{ letterSpacing: 1.7 }}>YOUR JOURNEY</PixelText>
                <PixelText size="heading" color={tokens.textOnDark} style={{ marginTop: 3 }}>Trail journal</PixelText>
              </View>
              <PixelButton label="Close" tone="dark" size="small" onPress={() => setSheet(null)} />
            </View>
            <ScrollView showsVerticalScrollIndicator contentContainerStyle={{ paddingBottom: 16 }}>
              <PixelText size="small" color="#dce4ca" style={{ marginBottom: 14 }}>{visibleMessage}</PixelText>
              {trailPanel}
              <View style={{ marginTop: 16 }}>{stepPanel}</View>
              <PixelText size="small" color={palette.secondary} style={{ marginTop: 5, marginBottom: 10, fontWeight: '700' }}>Choose a trail</PixelText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                {ROUTES.filter(r=>!localTown || localTown.trails.includes(r.id)).map((r) => {
                  const unlocked = localTrail(state,r.id);
                  const active = r.id === route.id;
                  return (
                    <PixelButton key={r.id} label={r.name} tone={active ? 'gold' : 'dark'} size="small"
                      disabled={!unlocked} sound="cursor" style={{ paddingVertical: 8, paddingHorizontal: 12 }}
                      onPress={() => pickTrail(r.id)} />
                  );
                })}
              </View>
            </ScrollView>
            <TrailAction
              label={endingSession ? 'Saving trail progress...' : 'End Trail Session & Save'}
              sublabel={`Keep partial miles and challenge progress · return to ${localTown?.name || PLACE_LABELS.hub}`}
              tone="primary"
              disabled={endingSession}
              onPress={endTrailSession}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
