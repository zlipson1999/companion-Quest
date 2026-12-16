import {paintedTile} from '../data/artDirection';
// A responsive, playable world. Maps and collision rules are shared across
// touch, keyboard and click-to-walk; presentation never invents progression.
import React, { memo, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StatusBar, useWindowDimensions, View } from 'react-native';
import TileMap from './TileMap';
import MoveControl from './MoveControl';
import ObjectiveRibbon from './ObjectiveRibbon';
import TrailAction from './TrailAction';
import PixelText from './PixelText';
import Screen from './Screen';
import AdventureMark from './AdventureMark';
import { HudButton, HudPanel } from './PixelHud';
import { screen, tokens } from '../theme';
import { veilFor } from '../data/daylight';
import useDaylight from '../state/useDaylight';
import useWorldNavigation from '../state/useWorldNavigation';
import { tileAt, isWalkable, interactionAt, interactionFrom, triggerForCode, TRIGGER_LABELS } from '../data/maps';
import { useNav } from '../screens/navContext';
import { isSunkistReview } from '../state/sunkistReview';
import SunkistHUD from './SunkistHUD';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ENTRANCE_VERBS = { D: 'Enter home', d: 'Enter gym', G: 'Go to trails', $: 'Enter cottage' };

function entranceAction(map, x, y) {
  const code = tileAt(map, x, y);
  if (code === 's' && map.id === 'home') {
    const verb = map.visualId === 'home-upstairs' ? 'Go downstairs' : 'Go upstairs';
    return { verb, label: 'Stairs — ' + verb.toLowerCase() };
  }
  if (code === 'D' && map.id === 'home') return { verb: 'Leave home', label: 'Front door — Sunkist Lane' };
  if (code === 'X' && map.venue) return {verb:'Go outside',label:'Return to the street'};
  if (code === 'X' && map.id==='caverns') return interactionAt(map,x,y);
  if (code === 'X' && map.id==='fieldRoom') return {verb:'Return to camp',label:'Camp entrance'};
  if (code === 'X') return { verb: 'Go outside', label: 'Exit — Sunkist Lane' };
  const destination = triggerForCode(code);
  return destination ? { verb: ENTRANCE_VERBS[code], label: TRIGGER_LABELS[destination] } : null;
}

function reachableThing(map, player, guidedStation) {
  if (!player) return null;
  if (guidedStation && player.x === guidedStation.approach.x && player.y === guidedStation.approach.y) {
    const { x, y } = guidedStation.at;
    const dir = Object.keys(DIRS).find((key) => DIRS[key][0] === x - player.x && DIRS[key][1] === y - player.y);
    const thing = isWalkable(map, x, y) ? entranceAction(map, x, y) : interactionFrom(map, x, y, player);
    if (dir && thing) return { dir, thing };
  }
  for (const dir of [player.facing, 'up', 'left', 'right', 'down']) {
    if (!DIRS[dir]) continue;
    const x = player.x + DIRS[dir][0];
    const y = player.y + DIRS[dir][1];
    const thing = isWalkable(map, x, y) ? entranceAction(map, x, y) : interactionFrom(map, x, y, player);
    if (thing) return { dir, thing };
  }
  return null;
}

const WORLD_MAX_SHARE = 0.66;
export function worldTileFor(map) {
  return Math.max(20, Math.floor(Math.min(screen.width / map.cols, (screen.height * WORLD_MAX_SHARE) / map.rows)));
}
export const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 12;
export function MenuButton({ onPress }) {
  return <HudButton label="Open menu" icon="menu" onPress={onPress} />;
}

// The desktop journal stays visible during a walk. Advancing a resident or the
// camera should not rebuild every textured button and its accessibility tree.
// Only cache the displayed values. Presses use the latest item and handlers.
const CurrentObjective = memo(ObjectiveRibbon);
const Destinations = memo(function Destinations({ menu, compact, actions }) {
  return menu.map((item, index) => <TrailAction key={item.value} label={item.label}
    sublabel={compact ? undefined : item.sublabel} tone="quiet"
    style={compact ? { width: '48%', paddingHorizontal: 8 } : { marginBottom: 7 }}
    onPress={() => actions.current.select(actions.current.menu[index])} />);
}, (old, next) => old.compact === next.compact && old.actions === next.actions &&
  old.menu.length === next.menu.length && old.menu.every((item, index) => {
    const current = next.menu[index];
    return item.value === current.value && item.label === current.label && item.sublabel === current.sublabel;
  }));

const FieldAction = memo(function FieldAction({ label, accent, narrow, actions }) {
  return <TrailAction label={label} tone={accent ? 'accent' : 'primary'}
    onPress={() => actions.current.press()} style={{ paddingHorizontal: narrow ? 6 : 12 }} />;
});

export default function WorldScreen({ map, player, onMove:advance, place, objective:goal, menu = [], onSelect, status, dialogue,
  showControl = true, walker, playerActivity, worldOverlay, stationGuide = [], townResidents, residentAction, onResidentApproach, tourTarget, prominentObjective = false }) {
  const { navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const review = isSunkistReview();
  const canExplore = showControl && (!review || !dialogue);
  const landscape = width >= (review ? 560 : 620) && width > height * 1.45;
  const wide = width >= 900 || landscape;
  const shortLandscape = landscape && height < 360;
  const fullJournal = wide && (!landscape || (review && height >= 570));
  const sideWidth = landscape ? (review && width >= 900 ? 306 : 260) : wide ? 320 : 0;
  const indoor = map.id === 'home' || map.id === 'gym';
  const outdoor = map.id === 'hub';
  const townGuide = outdoor || map.id === 'district';
  const townConversation = outdoor && Boolean(dialogue);
  const stackedExercise = map.id === 'gym' && Boolean(worldOverlay) && !wide;
  const compactTown = outdoor && !wide && height < 740;
  const [panel, setPanel] = useState(null);
  const [guidedStation, setGuidedStation] = useState(null);
  const pendingApproach = useRef(null);
  const [viewMode, setViewMode] = useState('default');
  const [avail, setAvail] = useState(null);
  useEffect(() => { setViewMode('default'); }, [map.id, map.cols, map.rows, place]);
  // A bench is a rest pose in this world. Keep the pathfinder on its
  // landing, never put the seat or a temporary pose in a saved return spot.
  const [rest,sit]=useState(null);
  const seat=rest?.map===map&&rest.x===player.x&&rest.y===player.y?rest.seat:null;
  const objective=seat?seat.message:goal;
  const onMove=dir=>{
    if(!townGuide&&!map.venue)return advance(dir);
    const [dx,dy]=DIRS[dir];
    const thing=interactionFrom(map,player.x+dx,player.y+dy,player);
    if(seat)sit(null);
    if(thing?.seat){
      if(!seat)sit({map,x:player.x,y:player.y,seat:thing.seat});
      return false;
    }
    return advance(dir);
  };
  const neighbor = canExplore && residentAction ? { thing: residentAction } : null;
  const facingNeighbor = neighbor && DIRS[player.facing]
    && residentAction.x === player.x + DIRS[player.facing][0] && residentAction.y === player.y + DIRS[player.facing][1];
  const reach = canExplore && seat ? {thing:{verb:'Stand up',label:seat.message,onPress:()=>sit(null)}} : canExplore ? (residentAction?.priority || facingNeighbor ? neighbor : reachableThing(map, player, guidedStation) || neighbor) : null;
  const navigation = useWorldNavigation({ map, player, onMove, smoothWalk: review, enabled: canExplore && !panel,
    onInteract: reach ? reach.thing.onPress || (() => onMove(reach.dir)) : null });
  const { walkTo } = navigation;
  const interact = () => {
    if (!reach.thing.onPress) return navigation.move(reach.dir);
    navigation.cancel();
    reach.thing.onPress();
  };
  const pressTile = (x, y) => {
    onResidentApproach?.(x, y);
    if (!neighbor || x !== residentAction.x || y !== residentAction.y) return walkTo(x, y);
    navigation.cancel();
    residentAction.onPress();
  };
  useEffect(() => {
    if (!canExplore) {
      pendingApproach.current = null;
      setPanel(null);
      return;
    }
    if (!panel && pendingApproach.current) {
      const { x, y } = pendingApproach.current;
      pendingApproach.current = null;
      walkTo(x, y);
    }
  }, [panel, canExplore, walkTo]);
  const viewport = { width: avail?.w || width, height: avail?.h || height * 0.48 };
  const fitTile = avail ? Math.floor(Math.min(avail.w / map.cols, avail.h / map.rows)) : worldTileFor(map);
  const townView = outdoor && viewMode === 'default';
  // Keep both sides of the central lane in view on a tall screen. A shorter
  // viewport can show a little less north to south as the camera follows.
  const townRows = viewport.height < viewport.width * 1.15 ? map.rows - 7 : map.rows - 2;
  const originalTile = townView
    ? Math.min(viewport.width / (map.cols - 2), viewport.height / townRows)
    : Math.round(Math.max(landscape ? 26 : 30, fitTile) * (outdoor ? 1.25 : 1.45));
  // A portrait phone needs enough pixels to see a walking pose and the
  // companion. Keep the whole room as the default for large screens and
  // guided indoor tours. Overview and tracking share identical hit geometry.
  const followRoom = review && indoor && !wide && width < 620 && (!walker || walker.kind === 'rowan');
  const cavern = map.id === 'caverns' || map.id==='district';
  const fit = viewMode === 'map' || (!cavern && !outdoor && viewMode === 'default' && !stackedExercise && !followRoom);
  const tile = cavern && !fit
    ? paintedTile(viewport,map.id==='district')
    : review && outdoor && !fit
    ? Math.round(Math.max(24, viewport.width / (map.cols - 1),
      Math.min(viewport.width / 13, viewport.height / 11)))
    : originalTile;
  const viewLabel = review
    ? fit ? (cavern ? 'Follow player' : outdoor ? 'Zoom into town' : 'Zoom into room') : (cavern ? 'Show complete map' : outdoor ? 'Show complete town map' : 'Show complete room')
    : townView ? 'Zoom into town' : outdoor ? 'Return to town view'
      : fit ? 'Zoom into world' : (indoor ? 'Show complete room' : 'Show complete town');
  const zoomIn = review ? fit : outdoor ? townView : fit;
  const toggleView = () => setViewMode(review || stackedExercise ? (fit ? 'close' : 'map') : (viewMode === 'default' ? 'close' : 'default'));
  const phase = useDaylight();
  const veil = outdoor && !review ? veilFor(phase) : null;
  const select = (item) => { navigation.cancel(); setPanel(null); if (onSelect) onSelect(item); };
  const chooseStation = (station) => {
    if(seat)sit(null);
    pendingApproach.current = station.approach;
    setGuidedStation(station);
    if (viewMode === 'map') setViewMode('default');
    setPanel(null);
  };
  const openBackpack = () => { navigation.cancel(); navigate('bag'); };
  const [placeTitle, placeDetail] = place.split(' — ');

  const actions = useRef(null);
  const destinations = <Destinations menu={menu} actions={actions} />;

  const journal = (
    <View style={{ paddingHorizontal: fullJournal ? 20 : 12,
      paddingVertical: fullJournal ? 16 : landscape || compactTown ? 3 : 8 }}>
      {townConversation || (review && dialogue) ? null : fullJournal ? <CurrentObjective place={place} objective={objective} /> :
        <PixelText size={shortLandscape ? 'tiny' : 'small'} color={tokens.textOnDarkDim} numberOfLines={shortLandscape ? 1 : 2}>
          {reach && !prominentObjective ? reach.thing.label : objective}
        </PixelText>}
      {fullJournal && reach && !seat ? <PixelText size="small" color={tokens.textOnDark}
        style={{ marginTop: 10 }}>{reach.thing.label}</PixelText> : null}
      {dialogue ? <View style={{ marginTop: townConversation ? 0 : 12 }}>{dialogue}</View> : null}
      {wide && (fullJournal || !canExplore) && status ? <View style={{ marginTop: 12 }}>{status}</View> : null}
      {fullJournal && menu.length && (!review || canExplore) ? <View style={{ marginTop: 22 }}>
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginBottom: 9, letterSpacing: 2 }}>YOUR JOURNEY</PixelText>
        {review ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Destinations menu={menu} compact actions={actions} />
        </View> : destinations}
      </View> : null}
    </View>
  );

  const guideLabel = townGuide ? 'Places' : 'Stations';
  const routeButton = navigation.target ? { label: 'Stop walking', onPress: navigation.cancel }
    : reach ? { label: reach.thing.verb || 'Interact', onPress: interact }
      : stationGuide.length ? { label: guideLabel, onPress: () => setPanel('stations') }
        : { label: fit ? 'Look closer' : 'Full room', onPress: toggleView };

  actions.current = { select, menu, press: routeButton.onPress };
  const controls = canExplore ? (
    <HudPanel testID="world-control-hud" textured={review} style={{ flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', paddingHorizontal: landscape ? 6 : 10,
      paddingVertical: landscape || compactTown ? 3 : 6, margin: 5, gap: 8,
      ...(review ? { backgroundColor: '#243b31' } : {}) }}>
      <MoveControl onMove={navigation.move} compact={review ? shortLandscape || (!wide && height < 740) : compactTown} />
      <View style={{ flex: 1, maxWidth: 180 }}>
        {!wide && status && !seat?.meditate ? <View style={{ marginBottom: compactTown ? 3 : 6 }}>{status}</View> : null}
        {review ? <FieldAction label={routeButton.label} accent={!!reach && !navigation.target}
          actions={actions} narrow={landscape || width < 355} /> :
        <TrailAction label={reach ? (reach.thing.verb || 'Interact') : townGuide ? 'Places' : 'Explore'}
          tone={reach || townGuide ? 'primary' : 'quiet'}
          style={landscape ? { paddingHorizontal: 6 } : undefined}
          disabled={!reach && !townGuide} onPress={reach ? interact : townGuide ? () => setPanel('stations') : undefined} />}
        {seat?.meditate ? <TrailAction label="Meditate" tone="quiet" style={{marginTop:4}}
          onPress={()=>{navigation.cancel();navigate('habit',{moduleId:'meditation'});}}/> : null}
        {(review ? fullJournal : !landscape && !compactTown) && Platform.OS === 'web' ? <PixelText size="tiny" color={tokens.textOnDarkDim} align="center"
          numberOfLines={1} style={{ marginTop: 4, fontSize: 11 }}>
          Arrows · E to interact
        </PixelText> : null}
      </View>
    </HudPanel>
  ) : null;

  return (
    <Screen padTop={false} style={{ flexDirection: wide ? 'row' : 'column', backgroundColor: tokens.surface }}>
      <View style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden',
        backgroundColor: review ? (outdoor ? '#21392A' : '#191812') : outdoor ? '#303925' : indoor ? '#193D50' : tokens.surfaceRaised }}>
        {review ? <SunkistHUD title={placeTitle} detail={placeDetail} width={avail?.w || width - sideWidth}
          inset={landscape ? 4 : TOP_INSET - 4} enabled={canExplore} panel={panel}
          onBag={openBackpack} outdoor={townGuide} zoomIn={zoomIn} toggleView={toggleView} viewLabel={viewLabel}
          onGuide={stationGuide.length ? () => setPanel('stations') : null}
          onMenu={menu.length ? () => setPanel('menu') : null} /> :
        <HudPanel testID="world-location-hud" textured style={{ flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: wide ? 14 : 8, paddingTop: landscape ? 4 : Math.max(5, TOP_INSET - 4),
          paddingBottom: 5, gap: width < 360 ? 4 : 7 }}>
          {!landscape && width >= (stationGuide.length ? 410 : 355) ? <AdventureMark size={22} /> : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <PixelText size="heading" color={tokens.textOnDark} numberOfLines={1} style={{ fontSize: wide ? 22 : 18, lineHeight: wide ? 28 : 24 }}>{placeTitle}</PixelText>
            {placeDetail ? <PixelText size="tiny" color={tokens.textOnDarkDim} numberOfLines={1}>{placeDetail}</PixelText> : null}
          </View>
          {showControl ? <HudButton label="Open backpack" icon="bag" caption={width >= 390 && !stationGuide.length ? 'Bag' : undefined}
            onPress={openBackpack} /> : null}
          {showControl && stationGuide.length ? <HudButton label={townGuide ? 'Find a place in town' : 'Find a station'} icon="compass"
            caption={width >= 390 && !landscape ? (townGuide ? 'Places' : 'Stations') : undefined} onPress={() => setPanel('stations')} /> : null}
          <HudButton label={viewLabel}
            icon={zoomIn ? 'zoomIn' : 'zoomOut'} onPress={toggleView} />
          {menu.length && (!wide || landscape) ? <MenuButton onPress={() => setPanel('menu')} /> : null}
        </HudPanel>}
        <View onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          if (w && h && (!avail || avail.w !== w || avail.h !== h)) setAvail({ w, h });
        }} style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          <TileMap map={map} player={seat?{...player,seat}:player} tileSize={tile} fit={fit}
            viewport={viewport} cameraEdgeShare={review && outdoor ? 0.42 : townView ? 0.19 : 0.5}
            walker={walker} townResidents={townResidents} groundedActors={outdoor || cavern}
            onBuddyPress={review && canExplore && !seat ? () => { navigation.cancel(); navigate('buddy'); } : undefined}
            playerActivity={playerActivity} onTilePress={canExplore && (!review || !panel) ? pressTile : undefined} tourTarget={tourTarget} highlightTile={navigation.target} />
          {veil && veil.opacity > 0 ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: veil.color, opacity: Math.min(veil.opacity, 0.2) }} /> : null}
          {worldOverlay && !stackedExercise ? <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, bottom: 12, width: '80%', maxWidth: 400, maxHeight: '90%' }}>
            <ScrollView showsVerticalScrollIndicator>{worldOverlay}</ScrollView>
          </View> : null}
        </View>
        {stackedExercise ? <ScrollView testID="gym-cardio-console" style={{ flexGrow: 0, flexShrink: 0,
          maxHeight: Math.min(height * 0.48, 422), backgroundColor: tokens.surface }}
          contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 5 }} showsVerticalScrollIndicator>
          {worldOverlay}
        </ScrollView> : null}
      </View>
      <View style={{ width: sideWidth || '100%', flexShrink: 0, backgroundColor: tokens.surface,
        borderLeftWidth: wide ? 1 : 0, borderTopWidth: wide ? 0 : 1, borderColor: tokens.frameLight }}>
        {landscape && !fullJournal && status && canExplore ? <View style={{ marginHorizontal: 5, marginTop: 5 }}>{status}</View> : null}
        <ScrollView style={wide ? { flex: 1, minHeight: 0 } : {
          maxHeight: review && dialogue ? Math.min(298, height * .40) : townConversation ? Math.min(244, height * 0.36) : dialogue ? Math.min(180, height * 0.27) : 70,
          flexGrow: 0,
        }} showsVerticalScrollIndicator={!!dialogue}>{journal}</ScrollView>
        {controls}
      </View>
      <Modal visible={!!panel && (!review || canExplore)} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <Pressable onPress={() => setPanel(null)} style={{ flex: 1, backgroundColor: review ? '#10221cba' : '#081C2BDD', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} accessibilityViewIsModal style={{ backgroundColor: tokens.surface, padding: 20, maxHeight: '85%',
            borderTopLeftRadius: 12, borderTopRightRadius: 12, borderTopWidth: 2, borderColor: tokens.frameLight,
            ...(review ? { width: '100%', maxWidth: 560, alignSelf: 'center' } : {}) }}>
            <PixelText size="heading" color={tokens.textOnDark} style={{ marginBottom: 12 }}>
              {panel === 'stations' ? (townGuide ? 'Places in town' : 'Find a station') : 'Your journey'}
            </PixelText>
            {panel === 'stations' ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginBottom: 10 }}>
              {townGuide ? 'Pick a place to walk up to it.' : 'Pick a station to walk up to it.'}
            </PixelText> : null}
            <ScrollView>
              {outdoor && panel === 'stations' ? <TrailAction label="Show complete town map" icon="compass"
                style={{ marginBottom: 12 }} onPress={() => { setViewMode('map'); setPanel(null); }} /> : null}
              {panel === 'stations' ? stationGuide.map(({ heading, stations }) => (
                <View key={heading} style={{ marginTop: 5, marginBottom: 9 }}>
                  <PixelText size="small" color={tokens.accent} style={{ marginBottom: 6 }}>{heading}</PixelText>
                  {stations.map((station) => <TrailAction key={station.label} label={station.label} sublabel={station.detail}
                    style={{ marginBottom: 6 }} onPress={() => chooseStation(station)} />)}
                </View>
              )) : <>
                {status ? <View style={{ paddingBottom: 16, marginBottom: 14, borderBottomWidth: 1, borderBottomColor: tokens.line }}>{status}</View> : null}
                {destinations}
              </>}
            </ScrollView>
            <TrailAction label={panel === 'stations' ? (outdoor ? 'Back to '+(map.regional?placeTitle:'Sunkist Lane') : map.id==='gym' ? 'Back to the gym floor' : 'Back to '+placeTitle) : 'Return to the world'}
              tone="primary" onPress={() => setPanel(null)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
