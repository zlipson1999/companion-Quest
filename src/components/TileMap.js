// The illustrated top-down world, camera, and grounded party movement.
// Authored maps and interaction coordinates remain the gameplay authority.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, View } from 'react-native';
import { IllustratedTerrain, IllustratedObjects, IllustratedStructures } from './IllustratedWorld';
import PixelSprite from './PixelSprite';
import { illustratedArtFor } from '../data/characterArt';
import { tokens } from '../theme';
import { outfitPalette } from '../data/outfits';
import { playerSprite, coachSprite, rowanSprite } from '../data/characters';
import { CARDIO_MACHINES } from '../data/cardioMachines';
import { EXERCISE_CYCLE_MS } from '../data/cardioExercise';
import { useCompanion, useGame } from '../state';
import { restingSpot } from '../data/follower';
import { isWalkable } from '../data/maps';
import { tileForWorldPress } from '../state/worldNavigation';
import useReducedMotion from '../state/useReducedMotion';
import { worldCameraFor, worldFitLayout } from '../data/worldFrame';
import { renderedWorldPoint, worldContactShadow, worldDepthIndex } from '../data/worldDepth';

// Offsets and movement ranges are in tiles, relative to the machine mount.
const CARDIO_STANCE = {
  bike: { seated: true, height: 1.26, x: -0.06, y: -0.15, shift: 0.025, lift: 0.025, lean: -4 },
  elliptical: { height: 1.6, x: 0.43, y: -0.13, shift: -0.11, lift: 0.055, lean: -6 },
};
const CARDIO_POSE = Object.fromEntries(CARDIO_MACHINES.map(({ id, pose }) => [id, { ...pose, ...CARDIO_STANCE[id] }]));

const STEP_MS = 120;

// The animation's visual position, not its next grid destination, owns depth.
// Subscribe in rooms that enable depth based on the animated floor contact.
function useRenderedWorldPosition(position, target, tileSize, enabled, frameKey) {
  const targetRef = useRef(target);
  targetRef.current = target;
  const [sample, setSample] = useState(() => ({ frameKey, x: target.x, y: target.y }));
  useLayoutEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    setSample({ frameKey, x: targetRef.current.x, y: targetRef.current.y });
    const listener = position.addListener((point) => {
      if (!active) return;
      const next = renderedWorldPoint(point, tileSize, targetRef.current);
      setSample((previous) => previous.frameKey === frameKey && previous.x === next.x && previous.y === next.y
        ? previous : { frameKey, ...next });
    });
    return () => { active = false; position.removeListener(listener); };
  }, [position, tileSize, enabled, frameKey]);
  return enabled && sample.frameKey === frameKey ? sample : target;
}

function ContactShadow({ s, width }) {
  return <View testID="world-contact-shadow" pointerEvents="none" style={worldContactShadow(s, width)} />;
}

// Place actors by their grounded height. The compact illustrated kits have a
// wider stride than the indexed fallback, so use the art's actual footprint.
function widthForHeight(spriteKey, targetHeight) {
  const art = illustratedArtFor(spriteKey);
  if (art) return targetHeight / art.aspect;
  return targetHeight;
}

// A person standing in the room is drawn over the floor, not baked into a tile:
// she has to be able to move or change sprite without the map being regenerated.
function StandingSprite({ spriteKey, s, depthExperiment = false }) {
  return (
    <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'flex-end' }}>
      {depthExperiment ? <ContactShadow s={s} /> : null}
      <PixelSprite spriteKey={spriteKey} size={widthForHeight(spriteKey, s * 1.6)} />
    </View>
  );
}

// Guided NPCs and town residents use the same floor contacts and gait as the party.
function Walker({ walker, s, grounded, depthExperiment }) {
  const stepMs = walker.stepMs ?? STEP_MS;
  const pos = useRef(new Animated.ValueXY({ x: walker.x * s, y: walker.y * s })).current;
  const rendered = useRenderedWorldPosition(pos, walker, s, grounded, (walker.id || walker.kind || 'coach') + ':' + s);
  const spriteScale = useRef(s);
  const [wf, setWf] = useState(0);
  const nextFoot = useRef(0);
  const last = useRef(`${walker.x},${walker.y}`);
  const park = useRef(null);
  useLayoutEffect(() => {
    const target = { x: walker.x * s, y: walker.y * s };
    if (spriteScale.current !== s) {
      pos.stopAnimation();
      pos.setValue(target);
      spriteScale.current = s;
    } else {
      Animated.timing(pos, { toValue: target, duration: stepMs, useNativeDriver: true }).start();
    }
    const key = `${walker.x},${walker.y}`;
    if (key !== last.current) {
      last.current = key;
      nextFoot.current = nextFoot.current === 1 ? 2 : 1;
      setWf(nextFoot.current);
      if (park.current) clearTimeout(park.current);
      park.current = setTimeout(() => setWf(0), stepMs);
    }
  }, [walker.x, walker.y, s, pos, stepMs]);
  useEffect(() => () => { if (park.current) clearTimeout(park.current); }, []);
  const isCompanion = Boolean(walker.spriteKey);
  const facing = walker.facing || 'down';
  const key = walker.spriteKey || (walker.kind === 'rowan' ? rowanSprite : coachSprite)(facing, wf);
  return (
    <Animated.View
      pointerEvents="none"
      testID={walker.id ? `town-resident-${walker.id}` : undefined}
      style={{
        position: 'absolute',
        width: s,
        height: s,
        zIndex: worldDepthIndex(rendered.y + 1, 4, depthExperiment),
        opacity: walker.entering ? pos.y.interpolate({ inputRange: [walker.y * s, (walker.y + 1) * s],
          outputRange: [0, 1], extrapolate: 'clamp' }) : 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
        transform: [{ translateX: pos.x }, { translateY: pos.y }],
      }}
    >
      {grounded ? <ContactShadow s={s} width={isCompanion ? 0.68 : undefined} /> : null}
      <PixelSprite spriteKey={key} size={widthForHeight(key, s * (isCompanion ? FOLLOW_HEIGHT : 1.6))}
        locomotion={isCompanion} walking={isCompanion && wf !== 0} facing={facing} bob={isCompanion}
        accessibilityLabel={walker.name} />
      {walker.guide ? <View pointerEvents="none" style={{ position: 'absolute', top: -s * 0.84,
        width: Math.max(6, s * 0.26), height: Math.max(6, s * 0.26), borderWidth: 1,
        borderColor: tokens.accentDark, backgroundColor: tokens.accent, transform: [{ rotate: '45deg' }] }} /> : null}
    </Animated.View>
  );
}

// The companion, walking in the player's footprints.
//
// It existed in menus and in battles and nowhere in the world you actually walk
// through, which is a strange thing for the creature the game is named after.
//
// It occupies the tile the player has just LEFT rather than computing a path of
// its own: no pathfinding to get stuck, no chance of it standing somewhere it
// could not have walked, and a following creature that is always exactly one
// step behind is what reads as following. When the map changes it teleports
// rather than walking, because the tile it was standing on is in another
// building.
//
// Companion walk sheets have three distinct articulated poses. Their shared
// three-quarter view mirrors left/right; people have four drawn directions.
// Compact world scale keeps companions smaller than the player and leaves
// the authored paths and room aisles visible around both silhouettes.
const FOLLOW_HEIGHT = 1.15;

function Follower({ player, map, s, grounded, depthExperiment, waiting }) {
  const companion = useCompanion();
  const spriteKey = companion && companion.creature ? companion.creature.sprite : null;
  // Where the player was one step ago.
  const [at, setAt] = useState(() => waiting || restingSpot(map, player.x, player.y, player.facing));
  const prev = useRef({ x: player.x, y: player.y });
  const mapId = useRef(map.visualId || map.id);
  const start = useRef(at).current;
  const pos = useRef(new Animated.ValueXY({ x: start.x * s, y: start.y * s })).current;
  const rendered = useRenderedWorldPosition(pos, at, s, grounded, (map.visualId || map.id) + ':' + s);
  const spriteScale = useRef(s);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState(player.facing || 'down');
  const followerAt = useRef(start);
  const stopWalking = useRef(null);
  const side = useRef(new Animated.Value(-s * 0.24)).current;
  const sideScale = useRef(s);

  useEffect(() => {
    if (mapId.current !== (map.visualId || map.id)) {
      // A new room. The footprint it was standing in is in another building, so
      // it arrives with the player instead of walking there.
      mapId.current = map.visualId || map.id;
      prev.current = { x: player.x, y: player.y };
      const spot = waiting || restingSpot(map, player.x, player.y, player.facing);
      followerAt.current = spot;
      setWalking(false);
      if (stopWalking.current) clearTimeout(stopWalking.current);
      setAt(spot);
      pos.setValue({ x: spot.x * s, y: spot.y * s });
      return;
    }
    const before = prev.current;
    if (waiting) {
      setAt(waiting);
      prev.current = { x: player.x, y: player.y };
      return;
    }
    if (before.x !== player.x || before.y !== player.y) {
      if (isWalkable(map, before.x, before.y)) setAt(before);
      prev.current = { x: player.x, y: player.y };
    }
  }, [player.x, player.y, player.facing, map, s, pos, waiting]);

  useLayoutEffect(() => {
    const before = followerAt.current;
    if (before.x !== at.x || before.y !== at.y) {
      setFacing(at.x > before.x ? 'right' : at.x < before.x ? 'left' : at.y > before.y ? 'down' : 'up');
      followerAt.current = { x: at.x, y: at.y };
      setWalking(true);
      if (stopWalking.current) clearTimeout(stopWalking.current);
      stopWalking.current = setTimeout(() => setWalking(false), STEP_MS + 100);
    }
    const target = { x: at.x * s, y: at.y * s };
    if (spriteScale.current !== s) {
      pos.stopAnimation();
      pos.setValue(target);
      spriteScale.current = s;
    } else {
      Animated.timing(pos, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
  }, [at.x, at.y, s, pos]);
  useEffect(() => () => { if (stopWalking.current) clearTimeout(stopWalking.current); }, []);
  useLayoutEffect(() => {
    // A small stagger keeps a following head from reading as the player's hat
    // on vertical paths. This stays within the adjacent walkable footprint.
    const target = !waiting && (facing === 'up' || facing === 'down') ? -s * 0.24 : 0;
    if (sideScale.current !== s) {
      side.stopAnimation();
      side.setValue(target);
      sideScale.current = s;
    } else {
      Animated.timing(side, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
  }, [facing, s, side, waiting]);

  if (!spriteKey || !illustratedArtFor(spriteKey)) return null;
  return (
    <Animated.View
      pointerEvents="none"
      testID={waiting ? 'cardio-training-companion' : undefined}
      style={{
        position: 'absolute',
        width: s,
        height: s,
        zIndex: worldDepthIndex(rendered.y + 1, 3, depthExperiment),
        alignItems: 'center',
        justifyContent: 'flex-end',
        transform: [{ translateX: Animated.add(pos.x, side) }, { translateY: pos.y }],
      }}
    >
      {grounded ? <ContactShadow s={s} width={0.68} /> : <View style={{ position: 'absolute', bottom: -2, width: s * 0.68, height: s * 0.14, borderRadius: s, backgroundColor: '#1b302c35' }} />}
      <View style={waiting && !walking ? { transformOrigin: 'bottom center', transform: [{ scaleY: 0.86 }] } : null}>
        <PixelSprite
          spriteKey={spriteKey}
          palette={companion.creature.palette}
          size={widthForHeight(spriteKey, s * FOLLOW_HEIGHT)}
          walking={walking}
          locomotion
          facing={walking ? facing : waiting?.facing || facing}
          accessibilityLabel={`${companion.creature.name}, ${waiting ? 'resting beside the machine' : 'following you'}`}
        />
      </View>
    </Animated.View>
  );
}

export default function TileMap({ map, player, tileSize, style, viewport, fit = false, walker, townResidents,
  playerActivity, onTilePress, highlightTile, depthExperiment = false, groundedActors = false, cameraEdgeShare = 0.5 }) {
  const { state } = useGame();
  const viewportWidth = viewport ? viewport.width : 0;
  const viewportHeight = viewport ? viewport.height : 0;
  const layout = useMemo(() => worldFitLayout(map, { width: viewportWidth, height: viewportHeight }), [map, viewportWidth, viewportHeight]);
  const s = fit && layout.tile > 0 ? layout.tile : tileSize;
  const pos = useRef(new Animated.ValueXY({ x: player.x * s, y: player.y * s })).current;
  const worldW = map.cols * s;
  const worldH = map.rows * s;

  // Full-map framing includes the art above and beside the grid. Closer view
  // follows the player but keeps the same complete bounds at camera limits.
  const cameraFor = (px, py) => fit && layout.tile > 0 ? layout.camera
    : worldCameraFor(layout.bounds, viewport, s, { x: px, y: py }, undefined, cameraEdgeShare);
  const cam = useRef(new Animated.ValueXY(cameraFor(player.x, player.y))).current;
  const frameKey = [map.visualId || map.id, map.cols, map.rows, s, fit, viewportWidth, viewportHeight, cameraEdgeShare].join(':');
  const grounded = groundedActors || depthExperiment;
  const renderedPlayer = useRenderedWorldPosition(pos, player, s, grounded, frameKey);
  const actorFrame = useRef(frameKey);
  const cameraFrame = useRef(frameKey);
  const [walkFrame, setWalkFrame] = useState(0);
  const nextFoot = useRef(0);
  const [activityFrame, setActivityFrame] = useState(0);
  const activityCycle = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  const lastPos = useRef(`${player.x},${player.y}`);
  const parkTimer = useRef(null);
  const activityType = playerActivity?.type;
  const pose = CARDIO_POSE[activityType];
  const exerciseMs = EXERCISE_CYCLE_MS[activityType];
  const legacyPose = exerciseMs ? null : pose;
  const activityActive = Boolean(playerActivity?.active) && !reducedMotion;

  useEffect(() => {
    if (!activityActive || !pose) {
      setActivityFrame(0);
      return undefined;
    }
    // Share one phase between the player and the equipment. Web must loop on
    // JS because its native-driver fallback only plays the first iteration.
    const motion = Animated.loop(Animated.timing(activityCycle, { toValue: 1, duration: exerciseMs || pose.ms * 2,
      easing: Easing.linear, useNativeDriver: Platform.OS !== 'web', isInteraction: false }));
    motion.start();
    const timer = legacyPose ? setInterval(() => setActivityFrame((f) => (f === 1 ? 2 : 1)), pose.ms) : null;
    if (legacyPose) setActivityFrame(1);
    return () => {
      if (timer !== null) clearInterval(timer);
      motion.stop();
      activityCycle.setValue(0);
    };
  }, [pose, activityActive, activityCycle, exerciseMs, legacyPose]);

  const drive = useMemo(() => legacyPose && activityCycle.interpolate({
    inputRange: [0, 0.125, 0.375, 0.5, 0.625, 0.875, 1], outputRange: [0, 0.15, 0.85, 1, 0.85, 0.15, 0],
  }), [activityCycle, legacyPose]);
  const machineStance = useMemo(() => legacyPose ? { transform: [
    { translateX: drive.interpolate({ inputRange: [0, 1], outputRange: [pose.x * s, (pose.x + pose.shift) * s] }) },
    { translateY: drive.interpolate({ inputRange: [0, 1], outputRange: [pose.y * s, (pose.y - pose.lift) * s] }) },
    { rotate: drive.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${pose.lean}deg`] }) },
  ] } : null, [drive, legacyPose, pose, s]);
  const { playerGender, playerOutfit } = state;
  const machineMotion = useMemo(() => pose && {
    type: activityType, phase: activityCycle,
    exercise: exerciseMs ? { active: activityActive, character: playerGender, outfit: playerOutfit } : null,
  }, [activityType, activityCycle, pose, exerciseMs, activityActive, playerGender, playerOutfit]);

  useEffect(() => () => {
    if (parkTimer.current) clearTimeout(parkTimer.current);
  }, []);

  useLayoutEffect(() => {
    const target = { x: player.x * s, y: player.y * s };
    if (actorFrame.current !== frameKey) {
      pos.stopAnimation();
      pos.setValue(target);
      actorFrame.current = frameKey;
    } else {
      Animated.timing(pos, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
    // Advance the walk cycle only on an actual move, so bumping a wall does not
    // make the hero jog on the spot. Once the tween finishes they are parked
    // and the stand pose (frame 0) comes back.
    const key = `${player.x},${player.y}`;
    if (key !== lastPos.current) {
      lastPos.current = key;
      nextFoot.current = nextFoot.current === 1 ? 2 : 1;
      setWalkFrame(nextFoot.current);
      if (parkTimer.current) clearTimeout(parkTimer.current);
      parkTimer.current = setTimeout(() => setWalkFrame(0), STEP_MS);
    }
  }, [player.x, player.y, s, pos, frameKey]);

  useLayoutEffect(() => {
    if (!viewportWidth || !viewportHeight) return;
    const target = fit && layout.tile > 0 ? layout.camera
      : worldCameraFor(layout.bounds, { width: viewportWidth, height: viewportHeight }, s, { x: player.x, y: player.y }, undefined, cameraEdgeShare);
    if (fit || cameraFrame.current !== frameKey) {
      cam.stopAnimation();
      cam.setValue(target);
      cameraFrame.current = frameKey;
    } else {
      Animated.timing(cam, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
  }, [player.x, player.y, s, fit, frameKey, viewportWidth, viewportHeight, layout, cam, cameraEdgeShare]);

  // Keep the authored people separate from the terrain. They share the props'
  // depth ordering so a character can stand behind a rack or in front of it.
  const people = useMemo(() => map.grid.flatMap((row, y) => [...row].flatMap((code, x) => (
    code === 'C' || code === 'A' ? [
      <View key={`${x}-${y}`} pointerEvents="none" style={{ position: 'absolute', left: x * s, top: y * s, width: s, height: s, zIndex: worldDepthIndex(y + 1, 4, depthExperiment) }}>
        <StandingSprite spriteKey={code === 'A' ? rowanSprite('down', 0) : coachSprite('down', 0)} s={s} depthExperiment={depthExperiment} />
      </View>,
    ] : []
  ))), [map, s, depthExperiment]);

  // The mounted character faces the equipment's visible working direction.
  const facing = pose ? pose.facing : (player.facing || 'down');
  const spriteKey = playerSprite(
    state.playerGender,
    facing,
    legacyPose ? activityFrame : walkFrame
  );

  const world = (
    <Animated.View
      style={[
        { width: worldW, height: worldH, overflow: 'visible' },
        viewport ? { position: 'absolute', transform: [{ translateX: cam.x }, { translateY: cam.y }] } : null,
        viewport ? null : style,
      ]}
    >
      <IllustratedTerrain map={map} tileSize={s} showProps={false} showBuildings={false} />
      <IllustratedStructures map={map} tileSize={s} player={renderedPlayer} depthExperiment={depthExperiment} />
      <IllustratedObjects map={map} tileSize={s} player={renderedPlayer} depthExperiment={depthExperiment}
        machineMotion={machineMotion} />
      {people}
      {/* Interior cutaway walls already frame their floor. */}
      {map.id !== 'home' && map.id !== 'gym' ? <View pointerEvents="none" style={{
        position: 'absolute', left: 0, top: 0, width: worldW, height: worldH,
        borderWidth: Math.max(1, Math.round(s * 0.08)), borderColor: '#3F402626',
      }} /> : null}
      {walker ? <Walker walker={walker} s={s} grounded={grounded} depthExperiment={depthExperiment} /> : null}
      {townResidents?.map((resident) => <Walker key={resident.id} walker={resident} s={s} grounded={grounded} depthExperiment={depthExperiment} />)}
      {/* Drawn before the player, so when they end up on adjacent tiles the
          player reads as the one in front. */}
      <Follower player={player} map={map} s={s} grounded={grounded} depthExperiment={depthExperiment}
        waiting={playerActivity?.companionSpot} />
      {exerciseMs ? null : <Animated.View
        style={{
          position: 'absolute',
          width: s,
          height: s,
          zIndex: worldDepthIndex(renderedPlayer.y + 1, 5, depthExperiment),
          alignItems: 'center',
          justifyContent: 'flex-end',
          transform: [{ translateX: pos.x }, { translateY: pos.y }],
        }}
      >
        {grounded && !pose ? <ContactShadow s={s} /> : null}
        <Animated.View testID={pose ? 'cardio-training-player' : undefined} style={machineStance}>
          <PixelSprite
            spriteKey={spriteKey}
            palette={outfitPalette(state.playerOutfit, state.playerGender, spriteKey)}
            outfit={state.playerOutfit}
            backpack={!pose?.seated}
            size={widthForHeight(spriteKey, s * (pose?.height || 1.6))}
          />
        </Animated.View>
      </Animated.View>}
      {highlightTile ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', left: (highlightTile.x + 0.12) * s, top: (highlightTile.y + 0.12) * s,
            width: s * 0.76, height: s * 0.76, borderRadius: s * 0.32,
            borderWidth: Math.max(2, s * 0.045), borderColor: tokens.accent,
            backgroundColor: `${tokens.accent}24`, zIndex: 99999,
          }}
        />
      ) : null}
      {onTilePress ? (
        <Pressable
          testID={'walk-map-' + (map.visualId || map.id)}
          accessibilityRole="button"
          accessibilityLabel="Choose a place to walk in the world"
          onPress={(event) => {
            const tile = tileForWorldPress(event, { tileSize: s, cols: map.cols, rows: map.rows });
            if (tile) onTilePress(tile.x, tile.y);
          }}
          style={{ position: 'absolute', left: 0, top: 0, width: worldW, height: worldH, zIndex: 100000 }}
        />
      ) : null}
    </Animated.View>
  );

  if (!viewport) return world;
  return (
    <View style={[{ width: viewport.width, height: viewport.height, overflow: 'hidden' }, style]}>
      {world}
    </View>
  );
}
