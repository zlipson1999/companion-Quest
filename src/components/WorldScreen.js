// A responsive, playable world. Maps and collision rules are shared across
// touch, keyboard and click-to-walk; presentation never invents progression.
import React, { useEffect, useRef, useState } from 'react';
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
import { tileAt, isWalkable, interactionFrom, triggerForCode, TRIGGER_LABELS } from '../data/maps';
import { useNav } from '../screens/navContext';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ENTRANCE_VERBS = { D: 'Enter home', d: 'Enter gym', G: 'Go to trails', $: 'Enter cottage' };

function entranceAction(map, x, y) {
  const code = tileAt(map, x, y);
  if (code === 's' && map.id === 'home') {
    const verb = map.visualId === 'home-upstairs' ? 'Go downstairs' : 'Go upstairs';
    return { verb, label: 'Stairs — ' + verb.toLowerCase() };
  }
  if (code === 'D' && map.id === 'home') return { verb: 'Leave home', label: 'Front door — Sunkist Lane' };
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

export default function WorldScreen({ map, player, onMove, place, objective, menu = [], onSelect, status, dialogue,
  showControl = true, walker, playerActivity, worldOverlay, stationGuide = [], townResidents, residentAction, prominentObjective = false }) {
  const { navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const landscape = width >= 620 && width > height * 1.45;
  const wide = width >= 900 || landscape;
  const shortLandscape = landscape && height < 360;
  const indoor = map.id === 'home' || map.id === 'gym';
  const outdoor = map.id === 'hub';
  const townConversation = outdoor && Boolean(dialogue);
  const stackedExercise = map.id === 'gym' && Boolean(worldOverlay) && !wide;
  const compactTown = outdoor && !wide && height < 740;
  const [panel, setPanel] = useState(null);
  const [guidedStation, setGuidedStation] = useState(null);
  const pendingApproach = useRef(null);
  const [viewMode, setViewMode] = useState('default');
  const [avail, setAvail] = useState(null);
  useEffect(() => { setViewMode('default'); }, [map.id, map.cols, map.rows, place]);
  const neighbor = showControl && residentAction ? { thing: residentAction } : null;
  const facingNeighbor = neighbor && DIRS[player.facing]
    && residentAction.x === player.x + DIRS[player.facing][0] && residentAction.y === player.y + DIRS[player.facing][1];
  const reach = showControl ? (residentAction?.priority || facingNeighbor ? neighbor : reachableThing(map, player, guidedStation) || neighbor) : null;
  const navigation = useWorldNavigation({ map, player, onMove, enabled: showControl && !panel,
    onInteract: reach ? reach.thing.onPress || (() => onMove(reach.dir)) : null });
  const { walkTo } = navigation;
  const interact = () => {
    if (!reach.thing.onPress) return navigation.move(reach.dir);
    navigation.cancel();
    reach.thing.onPress();
  };
  const pressTile = (x, y) => {
    if (!neighbor || x !== residentAction.x || y !== residentAction.y) return walkTo(x, y);
    navigation.cancel();
    residentAction.onPress();
  };
  useEffect(() => {
    if (!showControl) {
      pendingApproach.current = null;
      setPanel(null);
      return;
    }
    if (!panel && pendingApproach.current) {
      const { x, y } = pendingApproach.current;
      pendingApproach.current = null;
      walkTo(x, y);
    }
  }, [panel, showControl, walkTo]);
  const viewport = { width: avail?.w || width, height: avail?.h || height * 0.48 };
  const fitTile = avail ? Math.floor(Math.min(avail.w / map.cols, avail.h / map.rows)) : worldTileFor(map);
  const townView = outdoor && viewMode === 'default';
  // Keep both sides of the central lane in view on a tall screen. A shorter
  // viewport can show a little less north to south as the camera follows.
  const townRows = viewport.height < viewport.width * 1.15 ? map.rows - 7 : map.rows - 2;
  const tile = townView
    ? Math.min(viewport.width / (map.cols - 2), viewport.height / townRows)
    : Math.round(Math.max(landscape ? 26 : 30, fitTile) * (outdoor ? 1.25 : 1.45));
  const fit = viewMode === 'map' || (!outdoor && viewMode === 'default' && !stackedExercise);
  const viewLabel = townView ? 'Zoom into town' : outdoor ? 'Return to town view'
    : fit ? 'Zoom into world' : (indoor ? 'Show complete room' : 'Show complete town');
  const zoomIn = outdoor ? townView : fit;
  const toggleView = () => setViewMode(stackedExercise ? (fit ? 'close' : 'map') : (viewMode === 'default' ? 'close' : 'default'));
  const phase = useDaylight();
  const veil = outdoor ? veilFor(phase) : null;
  const select = (item) => { navigation.cancel(); setPanel(null); if (onSelect) onSelect(item); };
  const chooseStation = (station) => {
    pendingApproach.current = station.approach;
    setGuidedStation(station);
    if (viewMode === 'map') setViewMode('default');
    setPanel(null);
  };
  const openBackpack = () => { navigation.cancel(); navigate('bag'); };
  const [placeTitle, placeDetail] = place.split(' — ');

  const destinations = menu.map((item) => (
    <TrailAction key={item.value} label={item.label} sublabel={item.sublabel} tone="quiet"
      style={{ marginBottom: 7 }} onPress={() => select(item)} />
  ));

  const journal = (
    <View style={{ paddingHorizontal: wide && !landscape ? 20 : 12,
      paddingVertical: landscape || compactTown ? 3 : wide ? 16 : 8 }}>
      {townConversation ? null : wide && !landscape ? <ObjectiveRibbon place={place} objective={objective} /> :
        <PixelText size={shortLandscape ? 'tiny' : 'small'} color={tokens.textOnDarkDim} numberOfLines={shortLandscape ? 1 : 2}>
          {reach && !prominentObjective ? reach.thing.label : objective}
        </PixelText>}
      {wide && !landscape && reach ? <PixelText size="small" color={tokens.textOnDark}
        style={{ marginTop: 10 }}>{reach.thing.label}</PixelText> : null}
      {dialogue ? <View style={{ marginTop: townConversation ? 0 : 12 }}>{dialogue}</View> : null}
      {wide && (!landscape || !showControl) && status ? <View style={{ marginTop: 12 }}>{status}</View> : null}
      {wide && !landscape && menu.length ? <View style={{ marginTop: 22 }}>
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginBottom: 9, letterSpacing: 2 }}>YOUR JOURNEY</PixelText>
        {destinations}
      </View> : null}
    </View>
  );

  const controls = showControl ? (
    <HudPanel testID="world-control-hud" style={{ flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', paddingHorizontal: landscape ? 6 : 10,
      paddingVertical: landscape || compactTown ? 3 : 6, margin: 5, gap: 8 }}>
      <MoveControl onMove={navigation.move} compact={compactTown} />
      <View style={{ flex: 1, maxWidth: 180 }}>
        {!wide && status ? <View style={{ marginBottom: compactTown ? 3 : 6 }}>{status}</View> : null}
        <TrailAction label={reach ? (reach.thing.verb || 'Interact') : outdoor ? 'Places' : 'Explore'}
          tone={reach || outdoor ? 'primary' : 'quiet'}
          style={landscape ? { paddingHorizontal: 6 } : undefined}
          disabled={!reach && !outdoor} onPress={reach ? interact : outdoor ? () => setPanel('stations') : undefined} />
        {!landscape && !compactTown && Platform.OS === 'web' ? <PixelText size="tiny" color={tokens.textOnDarkDim} align="center"
          numberOfLines={1} style={{ marginTop: 4, fontSize: 11 }}>
          Arrows · E to interact
        </PixelText> : null}
      </View>
    </HudPanel>
  ) : null;

  return (
    <Screen padTop={false} style={{ flexDirection: wide ? 'row' : 'column', backgroundColor: tokens.surface }}>
      <View style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden',
        backgroundColor: outdoor ? '#303925' : indoor ? '#193D50' : tokens.surfaceRaised }}>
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
          {showControl && stationGuide.length ? <HudButton label={outdoor ? 'Find a place in town' : 'Find a station'} icon="compass"
            caption={width >= 390 && !landscape ? (outdoor ? 'Places' : 'Stations') : undefined} onPress={() => setPanel('stations')} /> : null}
          <HudButton label={viewLabel}
            icon={zoomIn ? 'zoomIn' : 'zoomOut'} onPress={toggleView} />
          {menu.length && (!wide || landscape) ? <MenuButton onPress={() => setPanel('menu')} /> : null}
        </HudPanel>
        <View onLayout={(e) => {
          const { width: w, height: h } = e.nativeEvent.layout;
          if (w && h && (!avail || avail.w !== w || avail.h !== h)) setAvail({ w, h });
        }} style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          <TileMap map={map} player={player} tileSize={tile} fit={fit}
            viewport={viewport} cameraEdgeShare={townView ? 0.19 : 0.5}
            walker={walker} townResidents={townResidents} groundedActors={outdoor}
            playerActivity={playerActivity} onTilePress={showControl ? pressTile : undefined} highlightTile={navigation.target} />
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
      <View style={{ width: landscape ? 260 : wide ? 320 : '100%', flexShrink: 0, backgroundColor: tokens.surface,
        borderLeftWidth: wide ? 1 : 0, borderTopWidth: wide ? 0 : 1, borderColor: tokens.frameLight }}>
        {landscape && status && showControl ? <View style={{ marginHorizontal: 5, marginTop: 5 }}>{status}</View> : null}
        <ScrollView style={wide ? { flex: 1, minHeight: 0 } : {
          maxHeight: townConversation ? Math.min(244, height * 0.36) : dialogue ? Math.min(180, height * 0.27) : 70,
          flexGrow: 0,
        }} showsVerticalScrollIndicator={!!dialogue}>{journal}</ScrollView>
        {controls}
      </View>
      <Modal visible={!!panel} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <Pressable onPress={() => setPanel(null)} style={{ flex: 1, backgroundColor: '#081C2BDD', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} accessibilityViewIsModal style={{ backgroundColor: tokens.surface, padding: 20, maxHeight: '85%',
            borderTopLeftRadius: 12, borderTopRightRadius: 12, borderTopWidth: 2, borderColor: tokens.frameLight }}>
            <PixelText size="heading" color={tokens.textOnDark} style={{ marginBottom: 12 }}>
              {panel === 'stations' ? (outdoor ? 'Places in town' : 'Find a station') : 'Your journey'}
            </PixelText>
            {panel === 'stations' ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginBottom: 10 }}>
              {outdoor ? 'Pick a place to walk up to it.' : 'Pick a station to walk up to it.'}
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
            <TrailAction label={panel === 'stations' ? (outdoor ? 'Back to Sunkist Lane' : 'Back to the gym floor') : 'Return to the world'}
              tone="primary" onPress={() => setPanel(null)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
