// Tiny screen router. Holds the current route, exposes navigate() + a special
// toBattle() that plays the flash/wipe transition before swapping in the Battle
// screen. Picks the initial screen once the save has hydrated.

import React, { useEffect, useMemo, useState } from 'react';
import { Animated, View, Platform } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';
import { EAST } from '../data/eastLane';
import { NavContext, PLACE_LABELS } from './navContext';
import { useGame } from '../state';
import { playBgm, setMuted, setBgmMuted } from '../audio';
import BattleTransition from '../components/BattleTransition';
import { PixelText } from '../components';
import { palette, space } from '../theme';

import { ScoutedHour } from '../state/useDaylight';
import { worldClock } from '../state/livingClock';
import { getRoute } from '../data/routes';
import { previewScene, isSunkistReview } from '../state/sunkistReview';
import { conduct, listenForSound } from '../audio/livingSound';
import LaneLifeScreen from './LaneLifeScreen';
import BuddyScreen from './BuddyScreen';
import HomesteadScreen from './HomesteadScreen';
import LegacyScreen from './LegacyScreen';
import ClubhouseScreen from './ClubhouseScreen';
import TrailCampScreen from './TrailCampScreen';
import PostOfficeScreen from './PostOfficeScreen';
import AlmanacScreen from './AlmanacScreen';
import TitleScreen from './TitleScreen';
import IntroScreen from './IntroScreen';
import OutfitSelectScreen from './OutfitSelectScreen';
import WardrobeScreen from './WardrobeScreen';
import HomeIntroScreen from './HomeIntroScreen';
import GoalSelectScreen from './GoalSelectScreen';
import PairingScreen from './PairingScreen';
import HubScreen from './HubScreen';
import TownWellnessScreen from './TownWellnessScreen';
import GymScreen from './GymScreen';
import SparIntroScreen from './SparIntroScreen';
import MapleSessionScreen from './MapleSessionScreen';
import CookbookScreen from './CookbookScreen';
import SmoothieBarScreen from './SmoothieBarScreen';
import RouteScreen from './RouteScreen';
import BattleScreen from './BattleScreen';
import MoveLearnerScreen from './MoveLearnerScreen';
import GymLessonNotice from '../components/GymLessonNotice';
import { rowanSparFor } from '../data/rowanSpar';
import WorkoutScreen from './WorkoutScreen';
import HomeRestScreen from './HomeRestScreen';
import TrailJunctionScreen from './TrailJunctionScreen';
import DistrictScreen from './DistrictScreen';
import StoryScreen from './StoryScreen';
import TravelScreen from './TravelScreen';
import { reachableScreen } from '../data/travel';
import CavernsScreen from './CavernsScreen';
import SouthTunnelScreen from './SouthTunnelScreen';
import GardenCottageScreen from './GardenCottageScreen';
import ReceptionScreen from './ReceptionScreen';
import IndexScreen from './IndexScreen';
import BagScreen from './BagScreen';
import PartyScreen from './PartyScreen';
import HabitsScreen from './HabitsScreen';
import HabitLogScreen from './HabitLogScreen';
import ForgeScreen from './ForgeScreen';
import ForgeEditScreen from './ForgeEditScreen';
// Importing expo-camera starts a QR worker on the web. A player walking
// through town should never need a camera worker or its external script.
function FormCheckScreen(props) {
  const Mirror = require('./FormCheckScreen').default;
  return <Mirror {...props}/>;
}
import WeekScreen from './WeekScreen';
import CoachChatScreen from './CoachChatScreen';
import FriendsScreen from './FriendsScreen';
import BoardScreen from './BoardScreen';
import OptionsScreen from './OptionsScreen';
import WorldMapScreen from './WorldMapScreen';
import LoadingScreen from './LoadingScreen';

// Only paper pages settle into place. Never put a permanently composited
// animated wrapper around the world, its camera or its navigation controls.
const pages = new Set(['story','post','legacy','almanac','buddy','party','habits','habit','index',
  'moveLearner','wardrobe','station','taxi','friends','board','week','options','cookbook','trailCamp']);
function OpenPage({children}){
  const still=useReducedMotion();
  const [amount]=useState(()=>new Animated.Value(still?1:0));
  useEffect(()=>{
    if(still){amount.setValue(1);return;}
    const fx=Animated.timing(amount,{toValue:1,duration:145,useNativeDriver:Platform.OS!=='web',isInteraction:false});
    fx.start();
    return ()=>fx.stop();
  },[amount,still]);
  return <Animated.View style={{flex:1,opacity:amount.interpolate({inputRange:[0,1],outputRange:[.83,1]}),
    transform:[{translateY:amount.interpolate({inputRange:[0,1],outputRange:[5,0]})}]}}>{children}</Animated.View>;
}

function MovePractice() {
  const spar = rowanSparFor(true);
  return <BattleScreen params={{ ...spar, sparIntro: false, stoneGuard: false, movePractice: true }} />;
}

const SCREENS = {
  laneLife: LaneLifeScreen,
  buddy: BuddyScreen,
  homestead: HomesteadScreen,
  legacy: LegacyScreen,
  clubhouse: ClubhouseScreen,
  trailCamp: TrailCampScreen,
  post: PostOfficeScreen,
  almanac: AlmanacScreen,

  movePractice: MovePractice,
  moveLearner: MoveLearnerScreen,
  title: TitleScreen,
  intro: IntroScreen,
  outfit: OutfitSelectScreen,
  wardrobe: WardrobeScreen,
  homeIntro: HomeIntroScreen,
  goal: GoalSelectScreen,
  pairing: PairingScreen,
  hub: HubScreen,
  townWellness: TownWellnessScreen,
  gym: GymScreen,
  sparIntro: SparIntroScreen,
  mapleSession: MapleSessionScreen,
  cookbook: CookbookScreen,
  smoothiebar: SmoothieBarScreen,
  route: RouteScreen,
  battle: BattleScreen,
  workout: WorkoutScreen,
  rest: HomeRestScreen,
  cottage: GardenCottageScreen,
  tunnel: SouthTunnelScreen,
  caverns: CavernsScreen,
  district: DistrictScreen,
  junction: TrailJunctionScreen,
  story: StoryScreen,
  station: TravelScreen,
  taxi: TravelScreen,
  reception: ReceptionScreen,
  index: IndexScreen,
  bag: BagScreen,
  party: PartyScreen,
  habits: HabitsScreen,
  habit: HabitLogScreen,
  forge: ForgeScreen,
  forgeEdit: ForgeEditScreen,
  formcheck: FormCheckScreen,
  week: WeekScreen,
  coach: CoachChatScreen,
  friends: FriendsScreen,
  board: BoardScreen,
  options: OptionsScreen,
  world: WorldMapScreen,
};

// Every non-battle screen plays the town loop. 'route' matters especially:
// fleeing a battle returns there, and without an entry here the battle music
// just kept playing over the walk.
const TOWN_BGM = new Set([
  'title', 'intro', 'outfit', 'homeIntro', 'goal', 'pairing', 'sparIntro', 'mapleSession', 'cookbook', 'smoothiebar', 'hub', 'gym', 'route', 'rest', 'workout', 'reception', 'index', 'bag', 'friends', 'board',
  'party', 'moveLearner', 'coach', 'options', 'habits', 'habit', 'forge', 'forgeEdit', 'formcheck', 'week', 'world', 'wardrobe', 'cottage', 'tunnel', 'caverns', 'station', 'district', 'junction', 'story', 'taxi', 'townWellness',
]);

// Somewhere you can WALK AROUND. Arriving at one is a fresh context rather than
// a step deeper, so it clears the trail behind it: what matters from inside the
// Forge is that you came from the gym, not everywhere you had been before that.
const PLACES = new Set(['hub', 'gym', 'rest', 'route', 'title', 'homeIntro', 'cottage', 'tunnel', 'caverns', 'station', 'district', 'junction', 'story']);

// Only places get named on a back button. Anywhere else it is just "Back",
// because "Back to the movement picker" is worse than saying nothing.
export default function Router() {
  const { state, hydrated, saveError } = useGame();
  const [route, setRoute] = useState(null);
  const [stack, setStack] = useState([]);
  const [pendingBattle, setPendingBattle] = useState(null);

  useEffect(() => {
    if (hydrated && route === null) {
      setMuted(!!state.settings.muted);
      setBgmMuted(!!state.settings.bgmMuted);
      setRoute({ name: previewScene() || 'title', params: {} });
    }
  }, [hydrated, route, state.settings]);

  const chapter = isSunkistReview();
  const [, pulse] = useState(0);
  useEffect(() => {
    if (!chapter) return undefined;
    const off = listenForSound();
    const timer = setInterval(() => pulse((n) => n + 1), 30000);
    return () => { clearInterval(timer); off?.(); };
  }, [chapter]);
  const clock = worldClock(state);
  const regionTown=state.meta.travel?.town||'sunkist';
  const region = getRoute(state.trails.activeId).regionId;
  useEffect(() => {
    if (!route) return;
    if (chapter) {
      const name = route.name;
      const scene = ['battle', 'movePractice'].includes(name) ? 'battle-' + (route.params?.trainer || (name === 'movePractice' ? 'Rowan' : region))
        : ['route','trailCamp','world'].includes(name) ? 'trail-' + region
          : ['gym','clubhouse','forge','workout','mapleSession'].includes(name) ? 'gym'
            : ['rest','homestead','homeIntro','wardrobe'].includes(name) ? 'home'
              : name==='story'?'story':['station','district','junction'].includes(name)&&regionTown!=='sunkist'?'town-'+regionTown
              : name === 'cottage' ? 'garden' : ['tunnel','caverns'].includes(name) ? 'tunnel' : 'lane';
      conduct(scene, { night: clock.night, weather: clock.weather }, state.settings);
      return;
    }
    if (route.name === 'battle' || route.name === 'movePractice') playBgm('battle');
    else if (TOWN_BGM.has(route.name)) playBgm('town');
  }, [route, chapter, clock.night, clock.weather, region, regionTown, state.settings]);

  // Every screen used to hardcode where its Back button went, which is why the
  // Forge sent you to Town whether you had walked in from the gym or opened it
  // from Habits — and why it had grown its own one-off `from` param to paper
  // over the worst case. The router knows the answer; the screens should not
  // have to guess it.
  const nav = useMemo(() => {
    const previous = stack[stack.length - 1];
    const backTo = previous?.name || 'hub';
    const returnLabel = backTo === 'cottage'
      ? (previous.params?.mill ? 'Mill House' : EAST[previous.params?.east]?.label || PLACE_LABELS.cottage)
      : PLACE_LABELS[backTo];
    return {
      route,
      navigate: (name, params = {}) => {
        setStack((s) => {
          if (!route || route.name === name) return s;
          if (PLACES.has(name)) return [];
          // Going back to where you just were is a step BACK, not another step
          // deeper — otherwise the Forge/mirror round trip leaves the mirror on
          // the stack and the Forge's own Back button returns to it.
          if (s.length && s[s.length - 1].name === name) return s.slice(0, -1);
          return [...s, route].slice(-8);
        });
        setRoute({ name, params });
      },
      goBack: () => {
        const prev = stack[stack.length - 1];
        setStack((s) => s.slice(0, -1));
        setRoute(prev || { name: 'hub', params: {} });
      },
      back: {
        to: backTo,
        label: returnLabel ? `Back to ${returnLabel}` : 'Back',
      },
      toBattle: (params = {}) => {
        // A League bout starts at the shield. Preserve the room underneath
        // it so Back still reaches the same counter after the results.
        if (params.hall && route.name === 'legacy') {
          setStack(s=>[...s,{name:'legacy',params:{...route.params,tab:'Rowan'}}].slice(-8));
        }
        // The Keeper is already standing with us on this ledge. Preserve that
        // view while the controls change; an encounter wipe implies travel.
        if (params.from === 'route' && params.warden && params.trailViewport) {
          setRoute({ name: 'battle', params });
        } else setPendingBattle(params);
      },
    };
  }, [route, stack]);

  if (!hydrated || !route) {
    return <LoadingScreen />;
  }

  const screenName = reachableScreen(state,route.name);
  const Active = SCREENS[screenName] || TitleScreen;
  const page = <Active key={screenName} params={screenName===route.name ? route.params || {} : {}} />;

  return (
    <NavContext.Provider value={nav}>
      <View style={{ flex: 1 }}>
        {saveError ? (
          <View style={{ backgroundColor: palette.danger, paddingVertical: 8, paddingHorizontal: space.md, zIndex: 40 }}>
            <PixelText size="tiny" color={palette.white} align="center">
              {saveError}
            </PixelText>
          </View>
        ) : null}
        <ScoutedHour.Provider value={chapter ? state.meta.almanac?.hour : null}>
          {pages.has(screenName) ? <OpenPage key={screenName}>{page}</OpenPage> : page}
        </ScoutedHour.Provider>
        {state.meta.sunkistChapter ? <GymLessonNotice lesson={state.meta.lastGymLesson} /> : null}
        {pendingBattle ? (
          <BattleTransition
            onDone={() => {
              setRoute({ name: 'battle', params: pendingBattle });
              setPendingBattle(null);
            }}
          />
        ) : null}
      </View>
    </NavContext.Provider>
  );
}

