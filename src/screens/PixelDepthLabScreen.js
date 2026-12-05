// A review-only surface. It uses real renderers with an in-memory game context;
// there is no storage provider, reward dispatch, account sync or promotion action.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Asset } from 'expo-asset';
import PixelText from '../components/PixelText';
import TileMap from '../components/TileMap';
import TrailScene, { TrailDestination, TrailParty } from '../components/TrailScene';
import TrailClearingStage from '../components/TrailClearingStage';
import { GameContext, decorateMember } from '../state/GameContext';
import { FRESH } from '../state/hydrate';
import { createPracticeSave } from '../state/practice';
import { BEDROOM, DOWNSTAIRS, GARDEN_COTTAGE, GYM, HUB, isWalkable } from '../data/maps';
import { pathToTile } from '../state/worldNavigation';
import { getCreature } from '../data/creatures';
import { getWarden } from '../data/wardens';
import { ROUTES } from '../data/routes';
import { trailClearingBattleFrame } from '../data/trailClearingFrame';
import { GROUND_MATERIALS } from '../data/illustratedAssets';

const INK = '#E8E7CE';
const MUTED = '#A9BCAB';
const ACCENT = '#CFAD68';
const DELTAS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const SCENES = [
  { id: 'downstairs', label: 'Downstairs', map: DOWNSTAIRS, start: { x: 7, y: 4, facing: 'left' },
    tour: [{ x: 2, y: 3 }, { x: 2, y: 7 }, { x: 7, y: 7 }, { x: 7, y: 10 }, { x: 7, y: 14 }, { x: 9, y: 2 }],
    note: 'Compare the kitchen run, then walk around the dining group. The original grain, plants, rugs and stair position stay the same.' },
  { id: 'upstairs', label: 'Upstairs', map: BEDROOM, start: { x: 6, y: 8, facing: 'up' },
    tour: [{ x: 7, y: 6 }, { x: 6, y: 4 }, { x: 1, y: 4 }, { x: 5, y: 4 }, { x: 5, y: 8 }, { x: 5, y: 13 }],
    note: 'Watch the feet and front/behind transitions by the bed, wardrobe and study. The stairs still descend toward the right wall.' },
  { id: 'town', label: 'Town', map: HUB, start: { ...HUB.anchors.fromHouse },
    tour: [{ x: 16, y: 10 }, { x: 10, y: 13 }, HUB.anchors.fromCottage, { x: 10, y: 2 }],
    note: 'Keep the full leafy silhouettes and open paths. Contact shadows and drawing order should make the people belong to the ground.' },
  { id: 'gym', label: 'Gym', map: GYM, start: { ...GYM.spawn, facing: 'up' },
    tour: [{ x: 10, y: 13 }, { x: 10, y: 8 }, { x: 10, y: 5 }, { x: 3, y: 5 }, { x: 17, y: 5 }],
    note: 'Walk across the cardio row and training areas to compare how people and equipment overlap.' },
  { id: 'cottage', label: 'Garden Cottage', map: GARDEN_COTTAGE, start: GARDEN_COTTAGE.spawn,
    tour: [{ x: 5, y: 2 }, { x: 2, y: 2 }, { x: 8, y: 2 }, { x: 6, y: 7 }, { x: 5, y: 9 }],
    note: 'Follow the aisle from the field shelf and trail almanac to the seating nook.' },
  { id: 'maple', label: 'Forest trail', route: 'maple',
    note: 'Both panes follow the same painted road. Compare fine texture while moving: the experiment aligns the shared camera to device pixels.' },
  { id: 'frostpine', label: 'Ice trail', route: 'frostpine',
    note: 'Inspect the ice edges in motion, then the final clearing. The Keeper, companion, scenery and four battle contacts stay on the same ledge.' },
];

function LabButton({ children, onPress, selected = false, disabled = false, label, compact = false }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: compact ? 12 : 16, paddingVertical: 10,
      justifyContent: 'center', borderWidth: 1, borderColor: selected ? ACCENT : '#415B4E',
      backgroundColor: selected ? '#3B5141' : pressed ? '#31493D' : '#1D342A',
      opacity: disabled ? 0.42 : 1, borderRadius: 5 })}>
    <PixelText color={selected ? '#F2D69F' : INK} style={{ fontSize: 14, fontWeight: selected ? '700' : '500' }}>{children}</PixelText>
  </Pressable>;
}

function ClearingPreview({ width, height, route, renderOptions, sample, companion, keeper }) {
  const frame = useMemo(() => trailClearingBattleFrame({ width, height, routeId: route.id,
    trailMiles: route.miles, renderOptions }), [width, height, route.id, route.miles, renderOptions]);
  const motion = { frame: frame.trailFrame, walking: false, cycle: 0 };
  return <TrailClearingStage frame={frame}>
    <TrailDestination layout={frame.trailLayout} frame={frame.trailFrame} keeper={keeper} group={frame.group} />
    <TrailParty layout={frame.trailLayout} motion={motion} playerGender={sample.playerGender}
      playerOutfit={sample.playerOutfit} companion={companion} group={frame.group} />
  </TrailClearingStage>;
}

function LabPane({ experiment, scene, width, height, player, onTilePress, remount,
  progress, sample, companion, battle, onArrival }) {
  const renderOptions = useMemo(() => experiment ? { snapCamera: true, dpr: PixelRatio.get() } : undefined, [experiment]);
  const route = scene.route ? ROUTES.find((item) => item.id === scene.route) : null;
  const keeper = route ? { ...getWarden(route.id), creature: getCreature(route.warden) } : null;
  return <View style={{ width, borderWidth: 1, borderColor: experiment ? '#B99E62' : '#486051', backgroundColor: '#14271F', borderRadius: 7, overflow: 'hidden' }}>
    <View style={{ paddingHorizontal: 15, paddingVertical: 12, backgroundColor: experiment ? '#2F4434' : '#20372C', gap: 4 }}>
      <PixelText color={experiment ? '#F0D498' : '#D6DDCC'} style={{ fontSize: 17, fontWeight: '700' }}>
        {experiment ? 'B · Placement experiment' : 'A · Checkpoint rendering'}
      </PixelText>
      <PixelText color={MUTED} style={{ fontSize: 13 }}>
        {experiment ? (route ? 'Shared pixel-aligned camera' : 'Ground contact + physical overlap') : 'Current scene with default rendering'}
      </PixelText>
    </View>
    <View testID={experiment ? 'pixel-depth-after' : 'pixel-depth-before'} style={{ width: width - 2, height, overflow: 'hidden', backgroundColor: '#1A3841' }}>
      {scene.map ? <TileMap key={scene.id + ':' + remount} map={scene.map} player={player}
        tileSize={32} viewport={{ width: width - 2, height }} fit depthExperiment={experiment} onTilePress={onTilePress} />
        : battle ? <ClearingPreview width={width - 2} height={height} route={route} renderOptions={renderOptions}
          sample={sample} companion={companion} keeper={keeper} />
          : <TrailScene key={scene.id + ':' + remount} width={width - 2} height={height}
            routeId={route.id} tone={route.stageTone || route.id} trailMiles={route.miles}
            progressMiles={progress} moving playerGender={sample.playerGender} playerOutfit={sample.playerOutfit}
            companion={companion} keeper={keeper} renderOptions={renderOptions} onArrivalChange={onArrival} />}
    </View>
  </View>;
}

export default function PixelDepthLabScreen() {
  const { width, height } = useWindowDimensions();
  const [sceneId, setSceneId] = useState('downstairs');
  const [view, setView] = useState('compare');
  const [player, setPlayer] = useState(SCENES[0].start);
  const [walkingRoom, setWalkingRoom] = useState(false);
  const [remount, setRemount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [battle, setBattle] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [materialsReady, setMaterialsReady] = useState(false);
  const [phoneView, setPhoneView] = useState(false);
  const queue = useRef([]);
  const current = useRef(player);
  const scene = SCENES.find((item) => item.id === sceneId);
  const route = scene.route ? ROUTES.find((item) => item.id === scene.route) : null;
  const sample = useMemo(() => ({ ...createPracticeSave(FRESH, '2026-12-03'), playerOutfit: 'field-vest' }), []);
  const companion = useMemo(() => decorateMember(sample.party[0]), [sample]);
  const context = useMemo(() => ({ state: sample, dispatch: () => {}, hydrated: true, practice: true }), [sample]);
  const reviewWidth = phoneView ? Math.min(width, 410) : width;
  const wide = reviewWidth >= 1000;
  const pair = wide && view === 'compare';
  const available = Math.min(1500, reviewWidth - (reviewWidth < 600 ? 20 : 48));
  const paneWidth = pair ? Math.floor((available - 16) / 2) : available;
  const paneHeight = phoneView ? 540 : Math.max(width < 600 ? 400 : 430, Math.min(620, height - (width < 600 ? 285 : 320)));
  const modes = pair ? [false, true] : [view !== 'before'];

  useEffect(() => {
    let mounted = true;
    const prepare = async () => {
      const asset = Asset.fromModule(GROUND_MATERIALS.wood.source);
      await Asset.loadAsync(GROUND_MATERIALS.wood.source);
      // Wait for the shared atlas to decode before creating two SVG pattern
      // trees. This avoids a partial first paint in the comparison surface.
      if (typeof window !== 'undefined' && window.Image) {
        const image = new window.Image();
        image.src = asset.uri;
        if (image.decode) await image.decode();
      }
    };
    prepare().catch(() => {}).finally(() => { if (mounted) setMaterialsReady(true); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!walkingRoom || !scene.map) return undefined;
    const timer = setInterval(() => {
      const direction = queue.current.shift();
      if (!direction) { setWalkingRoom(false); return; }
      const [dx, dy] = DELTAS[direction];
      const next = { x: current.current.x + dx, y: current.current.y + dy, facing: direction };
      if (isWalkable(scene.map, next.x, next.y)) { current.current = next; setPlayer(next); }
    }, 170);
    return () => clearInterval(timer);
  }, [walkingRoom, scene]);

  const changeScene = useCallback((nextId) => {
    const next = SCENES.find((item) => item.id === nextId);
    queue.current = []; setWalkingRoom(false); setBattle(false); setArrived(false);
    setSceneId(nextId); setRemount((value) => value + 1);
    const start = next.start || { x: 0, y: 0, facing: 'up' };
    current.current = start; setPlayer(start);
    if (next.route) {
      const trail = ROUTES.find((item) => item.id === next.route);
      setProgress(Math.max(0, trail.miles - 0.15));
    }
  }, []);

  const walkTo = useCallback((x, y) => {
    if (!scene.map || !isWalkable(scene.map, x, y)) return;
    queue.current = pathToTile(scene.map, current.current, { x, y });
    setWalkingRoom(queue.current.length > 0);
  }, [scene]);

  const tourRoom = () => {
    if (walkingRoom) { queue.current = []; setWalkingRoom(false); return; }
    let from = current.current;
    const steps = [];
    for (const target of scene.tour || []) {
      if (!isWalkable(scene.map, target.x, target.y)) continue;
      const path = pathToTile(scene.map, from, target);
      if (path.length) { steps.push(...path); from = target; }
    }
    queue.current = steps; setWalkingRoom(steps.length > 0);
  };

  const goTrail = (miles) => {
    setBattle(false); setArrived(miles >= route.miles); setProgress(miles);
    setRemount((value) => value + 1);
  };

  return <GameContext.Provider value={context}>
    <ScrollView style={{ flex: 1, backgroundColor: '#10241C' }} contentContainerStyle={{ paddingHorizontal: width < 600 ? 10 : 24, paddingTop: 18, paddingBottom: 28, alignItems: 'center' }}>
      <View style={{ width: available, gap: 13 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ gap: 4 }}>
            <PixelText color={ACCENT} style={{ fontSize: 12, letterSpacing: 2 }}>COMPANION QUEST · VISUAL STUDY</PixelText>
            <PixelText color={INK} style={{ fontSize: reviewWidth < 600 ? 24 : 30, fontWeight: '700' }}>Pixel depth, with the richness intact</PixelText>
          </View>
          <View style={{ borderColor: '#536F50', borderWidth: 1, padding: 9, borderRadius: 4 }}>
            <PixelText color='#CFDABF' style={{ fontSize: 13 }}>Checkpoint 7 saved · not published</PixelText>
          </View>
        </View>
        <PixelText color={MUTED} style={{ fontSize: 15 }}>Compare both rendering modes with the same artwork and layout.</PixelText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {SCENES.map((item) => <LabButton key={item.id} compact selected={scene.id === item.id} onPress={() => changeScene(item.id)}>{item.label}</LabButton>)}
          <View style={{ flex: 1, minWidth: 8 }} />
          <LabButton compact selected={phoneView} onPress={() => setPhoneView((value) => !value)}>{phoneView ? 'Desktop view' : 'Phone view'}</LabButton>
          {wide ? <LabButton compact selected={view === 'compare'} onPress={() => setView('compare')}>Side by side</LabButton> : null}
          <LabButton compact selected={view === 'before'} onPress={() => setView('before')}>Checkpoint</LabButton>
          <LabButton compact selected={view === 'after' || (!wide && view === 'compare')} onPress={() => setView('after')}>Experiment</LabButton>
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {materialsReady ? modes.map((experiment) => <LabPane key={String(experiment)} experiment={experiment} scene={scene}
            width={paneWidth} height={paneHeight} player={player} onTilePress={walkTo} remount={remount}
            progress={progress} sample={sample} companion={companion} battle={battle} onArrival={setArrived} />)
            : <View style={{ width: available, height: paneHeight, justifyContent: 'center', alignItems: 'center' }}>
              <PixelText color={INK}>Preparing the original textures…</PixelText>
            </View>}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {scene.map ? <>
            <LabButton onPress={tourRoom}>{walkingRoom ? 'Pause room walk' : 'Walk the room'}</LabButton>
            <LabButton onPress={() => changeScene(scene.id)}>Reset position</LabButton>
            <PixelText color={MUTED} style={{ fontSize: 14 }}>Or click an open floor tile in either view.</PixelText>
          </> : <>
            <LabButton disabled={battle || progress >= route.miles} onPress={() => setProgress((value) => Math.min(route.miles, value + 0.05))}>Walk sample segment</LabButton>
            <LabButton onPress={() => goTrail(Math.max(0, route.miles - 0.06))}>End approach</LabButton>
            <LabButton onPress={() => goTrail(route.miles)}>Final clearing</LabButton>
            <LabButton disabled={!arrived} selected={battle} onPress={() => setBattle((value) => !value)}>{battle ? 'Show arrival framing' : 'Show battle framing'}</LabButton>
          </>}
        </View>
        <PixelText color={INK} style={{ fontSize: 15, lineHeight: 22 }}>{scene.note}</PixelText>
        <PixelText color={MUTED} style={{ fontSize: 13, lineHeight: 19 }}>Review only. Movement here is a visual sample and never changes fitness records, progress, rewards, or your saved game. Full-color textures are preserved; no palette reduction or blur has been added.</PixelText>
      </View>
    </ScrollView>
  </GameContext.Provider>;
}
