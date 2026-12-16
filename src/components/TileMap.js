import {onCamera} from '../data/artDirection';
import PartnerMotion from '../components/PartnerMotion';
// The illustrated top-down world, camera, and grounded party movement.
// Authored maps and interaction coordinates remain the gameplay authority.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, Text, View } from 'react-native';
import { IllustratedTerrain, IllustratedObjects, IllustratedStructures } from './IllustratedWorld';
import PixelSprite from './PixelSprite';
import { illustratedArtFor } from '../data/characterArt';
import { tokens } from '../theme';
import { outfitPalette } from '../data/outfits';
import { playerSprite, coachSprite, rowanSprite, wardenSprite } from '../data/characters';
import { CARDIO_MACHINES } from '../data/cardioMachines';
import { EXERCISE_CYCLE_MS } from '../data/cardioExercise';
import { useCompanion, useGame } from '../state';
import { restingSpot } from '../data/follower';
import { isWalkable } from '../data/maps';
import { tileForWorldPress, WALK_STEP_MS } from '../state/worldNavigation';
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
const sunkistReview = typeof window !== 'undefined' && Platform.OS === 'web'
  && require('../state/sunkistReview').isSunkistReview();

// The browser can interpolate transforms on its compositor. In the Sunkist
// chapter, commit the two endpoints once, in the same frame as the camera.
// No JS animation listeners are needed to re-render the world on each frame.
// Native and the separate depth study retain the sampled-position renderer.
const WorldSprite = React.memo(PixelSprite);
const cameraPan = { transitionProperty: 'transform', transitionTimingFunction: 'linear',
  transitionDuration: WALK_STEP_MS + 'ms', willChange: 'transform' };
function useFloorTransition(enabled, identity, x, y, ms) {
  const previous = useRef(null);
  const last = previous.current;
  useLayoutEffect(() => { previous.current = { identity, x, y }; }, [identity, x, y]);
  // New rooms, changes of zoom and off-route arrivals are instantaneous.
  if (!enabled || !last || identity !== last.identity ||
      Math.abs(x - last.x) + Math.abs(y - last.y) > 1.55) return null;
  // Swap draw order once as the feet cross into the next row. Interpolating
  // every integer depth forces a paint on every frame of a vertical walk.
  return { transitionProperty: 'transform, opacity, z-index', transitionTimingFunction:'linear',
    transitionDuration: ms + 'ms, ' + ms + 'ms, 0ms', transitionDelay:'0ms, 0ms, ' + (ms / 2) + 'ms',
    willChange:'transform' };
}

const { WeatherFront, LaneGround, LanternSky, Footprints } = sunkistReview ? require('./LaneWeather') : {};
const { LifePose, useExerciseCadence, useTurning = face => face } = sunkistReview ? require('./LivingMotion')
  : { LifePose: ({ children }) => children, useExerciseCadence: () => 0 };
const { cue } = sunkistReview ? require('../audio/livingSound') : {};
const { worldClock } = sunkistReview ? require('../state/livingClock') : {};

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
      <WorldSprite spriteKey={spriteKey} size={widthForHeight(spriteKey, s * 1.6)} />
    </View>
  );
}

// The bed anchor is its lower left tile. Show only the head and shoulders
// above the existing folded sheet, keeping the player's outfit and hair.
function WakingPlayer({ bed, spriteKey, outfit, s, depthExperiment }) {
  const reduce = useReducedMotion();
  const lift = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (reduce) { lift.setValue(0); return undefined; }
    lift.setValue(0.13 * s);
    const motion = Animated.timing(lift, { toValue: 0, duration: 560,
      easing: Easing.out(Easing.quad), useNativeDriver: true, isInteraction: false });
    motion.start();
    return () => motion.stop();
  }, [lift, s, reduce]);
  return <View testID="sunkist-waking-in-bed" pointerEvents="none" style={{
    position: 'absolute', left: bed.x * s, top: (bed.y - 1.76) * s,
    width: 2 * s, height: 1.01 * s, overflow: 'hidden', alignItems: 'center',
    zIndex: worldDepthIndex(bed.y + 1, 5, depthExperiment),
  }}>
    <View style={{ position: 'absolute', top: 0.25 * s, width: 0.95 * s, height: 0.72 * s,
      backgroundColor: '#3a202341', borderRadius: s }} />
    <Animated.View style={{ transform: [{ translateY: lift }] }}>
      <WorldSprite spriteKey={spriteKey} outfit={outfit} size={widthForHeight(spriteKey, 1.6 * s)}
        accessibilityLabel="Waking up in your bed" />
    </Animated.View>
  </View>;
}

// Rowan's seated cel uses the front-facing torso and both raised knees
// from his original walking sheet. All three crops share one pixel scale.
function SeatedRowan({ s, name }) {
  const kit = illustratedArtFor(rowanSprite('down', 0));
  const unit = s * 1.52 / kit.extent[1];
  const crop = (frame, dx, dy, width, height, x, y) => (
    <View style={{ position: 'absolute', overflow: 'hidden', left: x * unit, top: y * unit,
      width: width * unit, height: height * unit }}>
      <Image source={kit.source} fadeDuration={0} resizeMode="stretch" accessible={false}
        style={{ position: 'absolute', imageRendering: 'pixelated',
          left: -(frame[0] + dx) * unit, top: -(frame[1] + dy) * unit,
          width: kit.sheet[0] * unit, height: kit.sheet[1] * unit }} />
    </View>
  );
  return <View testID="sunkist-rowan-seated" accessible accessibilityRole="image"
    accessibilityLabel={name + ' sitting on the bench'} style={{ width: 168 * unit, height: 322 * unit }}>
    {crop(kit.frames[0], 0, 0, 168, 263, 0, 0)}
    {crop(kit.frames[8], 35, 242, 72, 88, 11, 234)}
    {crop(kit.frames[4], 71, 244, 71, 88, 85, 234)}
  </View>;
}

function PorchRowan({ seated, s, name, children }) {
  const reduce = useReducedMotion();
  const [onBench, setOnBench] = useState(seated);
  const rise = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (seated || reduce) {
      rise.setValue(0);
      setOnBench(seated);
      return undefined;
    }
    if (!onBench) return undefined;
    const motion = Animated.timing(rise, { toValue: 1, duration: 230, easing: Easing.out(Easing.quad),
      useNativeDriver: false, isInteraction: false });
    motion.start(({ finished }) => { if (finished) setOnBench(false); });
    return () => motion.stop();
  }, [seated, onBench, rise, reduce]);
  if (!onBench) return children;
  // Lift first, turn into the standing cel at the top of the step, then
  // settle back onto the same ground contact used by the walking cycle.
  return <Animated.View style={{ alignItems: 'center', justifyContent: 'flex-end',
    transform: [{ translateX: rise.interpolate({ inputRange: [0, 1], outputRange: [s * 0.15, 0] }) },
      { translateY: rise.interpolate({ inputRange: [0, 0.6, 1], outputRange: [-s * 0.04, -s * 0.14, 0] }) }] }}>
    <Animated.View style={{ opacity: rise.interpolate({ inputRange: [0, 0.48, 0.65, 1], outputRange: [1, 1, 0, 0] }) }}>
      <SeatedRowan s={s} name={name} />
    </Animated.View>
    {!seated ? <Animated.View style={{ position: 'absolute', bottom: 0,
      opacity: rise.interpolate({ inputRange: [0, 0.45, 0.61, 1], outputRange: [0, 0, 1, 1] }) }}>{children}</Animated.View> : null}
  </Animated.View>;
}

function TourMarker({ s, seated }) {
  const size = Math.max(13, Math.min(24, Math.round(s * 0.48)));
  const stroke = Math.max(1, Math.round(size / 10));
  return <View pointerEvents="none" style={{ position: 'absolute', bottom: s * 1.67,
    left: (seated ? 0.65 : 0.5) * s - size / 2, width: size, height: size * 1.09,
    borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center',
    borderWidth: stroke, borderColor: '#432710', backgroundColor: '#FFDE71' }}>
    <View style={{ width: stroke * 2, height: size * 0.41, backgroundColor: '#432710' }} />
    <View style={{ marginTop: stroke, width: stroke * 2, height: stroke * 2, backgroundColor: '#432710' }} />
  </View>;
}

function PassingRemark({ words, s }) {
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const motion = Animated.sequence([
      Animated.delay(550),
      Animated.timing(fade, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(1900),
      Animated.timing(fade, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]);
    motion.start();
    return () => motion.stop();
  }, [fade]);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: s * 1.7,
    opacity: fade, width: 116, alignItems: 'center' }}>
    <View style={{ paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7, backgroundColor: '#fff1ce',
      borderWidth: 2, borderColor: '#50331e' }}>
      <Text style={{ color: '#33281e', fontWeight: '700', fontSize: 12 }}>{words}</Text>
    </View>
    <View style={{ width: 8, height: 8, marginTop: -5, backgroundColor: '#fff1ce', borderRightWidth: 2,
      borderBottomWidth: 2, borderColor: '#50331e', transform: [{ rotate: '45deg' }] }} />
  </Animated.View>;
}

// Guided NPCs and town residents use the same floor contacts and gait as the party.
const Walker = React.memo(function Walker({ walker, s, grounded, depthExperiment, porch, leaderX, webMotion, speaking = true }) {
  const stepMs = walker.stepMs ?? STEP_MS;
  const rowan = porch && walker.id === 'rowan';
  const seated = Boolean(rowan && walker.seated && walker.x === porch.x + 1 && walker.y === porch.y);
  const byBench = porch && walker.spriteKey && walker.x === porch.x + 1 && walker.y === porch.y + 1;
  const stagger = porch && walker.spriteKey && !walker.entering && leaderX === walker.x;
  const x = walker.x + (byBench ? 0.32 : stagger ? 0.49 : 0);
  const pos = useRef(new Animated.ValueXY({ x: x * s, y: walker.y * s })).current;
  const frame = (walker.id || walker.kind || 'coach') + ':' + s;
  const rendered = useRenderedWorldPosition(pos, walker, s, grounded && !webMotion, frame);
  const slide = useFloorTransition(webMotion, frame, x, walker.y, stepMs);
  const spriteScale = useRef(s);
  const [wf, setWf] = useState(0);
  const nextFoot = useRef(0);
  const last = useRef(`${walker.x},${walker.y}`);
  const park = useRef(null);
  useLayoutEffect(() => {
    const target = { x: x * s, y: walker.y * s };
    if (webMotion) {
      spriteScale.current = s;
    } else if (spriteScale.current !== s) {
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
      park.current = setTimeout(() => setWf(0), Math.round(stepMs*.76));
    }
  }, [walker.x, walker.y, x, s, pos, stepMs, webMotion]);
  useEffect(() => () => { if (park.current) clearTimeout(park.current); }, []);
  const isCompanion = Boolean(walker.spriteKey);
  const reduce = useReducedMotion();
  const facing = useTurning(byBench ? 'left' : walker.facing || 'down',reduce||isCompanion||seated);
  const pose = !wf && !seated ? walker.pose || (walker.training ? 'exercise' : null) : null;
  const stride = useExerciseCadence(!reduce && pose === 'exercise');
  const key = walker.spriteKey || (walker.kind === 'resident'
    ? wardenSprite(walker.kit || 'hero_woman', facing, wf || stride)
    : (walker.kind === 'rowan' ? rowanSprite : coachSprite)(facing, wf || stride));
  const sprite = <LifePose pose={pose} s={s} walker={!isCompanion}><WorldSprite spriteKey={key} growthPath={walker.growthPath} expression={isCompanion ? pose : null} outfit={walker.outfit} size={widthForHeight(key, s * (isCompanion ? FOLLOW_HEIGHT : 1.6))}
    locomotion={isCompanion} walking={isCompanion && (wf !== 0 || pose === 'exercise')} facing={facing} bob={isCompanion && !pose}
    accessibilityLabel={walker.name} /></LifePose>;
  return (
    <Animated.View
      pointerEvents="none"
      testID={walker.id ? `town-resident-${walker.id}` : undefined}
      style={{
        position: 'absolute',
        width: s,
        height: s,
        zIndex: worldDepthIndex(rendered.y + 1, 4, depthExperiment),
        ...slide,
        opacity: webMotion ? (walker.entering ? 0 : 1) : walker.entering ? pos.y.interpolate({ inputRange: [walker.y * s, (walker.y + 1) * s],
          outputRange: [0, 1], extrapolate: 'clamp' }) : 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
        transform: webMotion ? [{ translateX: x * s }, { translateY: walker.y * s }]
          : [{ translateX: pos.x }, { translateY: pos.y }],
      }}
    >
      {grounded ? <ContactShadow s={s} width={isCompanion ? 0.68 : undefined} /> : null}
      {rowan ? <PorchRowan s={s} name={walker.name} seated={seated}>{sprite}</PorchRowan> : sprite}
      {speaking && walker.smallTalk ? <PassingRemark key={walker.smallTalk} words={walker.smallTalk} s={s} /> : null}
      {walker.guide && porch ? <TourMarker s={s} seated={seated} /> : walker.guide ? <View pointerEvents="none" style={{ position: 'absolute', top: -s * 0.84,
        width: Math.max(6, s * 0.26), height: Math.max(6, s * 0.26), borderWidth: 1,
        borderColor: tokens.accentDark, backgroundColor: tokens.accent, transform: [{ rotate: '45deg' }] }} /> : null}
    </Animated.View>
  );
});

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

function arrivalSpot(map, x, y, facing) {
  const porch = sunkistReview && map.id === 'hub' && map.anchors.fromHouse;
  const bed = sunkistReview && map.visualId === 'home-upstairs' && map.anchors?.bed;
  if (bed && x === bed.x && y === bed.y && isWalkable(map, x + 2, y + 1)) {
    // Keep the stepping-out tile free. The companion waits on the rug.
    return { x: x + 2, y: y + 1 };
  }
  // Leave the doorstep clear and the whole party visible when coming out
  // of the house. Once moving, the companion follows the usual footprints.
  if (porch && x === porch.x && y === porch.y && isWalkable(map, porch.x - 1, porch.y)) {
    return { x: porch.x - 1, y: porch.y };
  }
  if (sunkistReview && ['home', 'gym'].includes(map.id)) {
    // Arrivals should use a clear floor tile beside the player. Never
    // place the companion on the doormat, in a cabinet or in the stairwell.
    for (const dx of [-1, 1]) {
      if (map.grid[y]?.[x + dx] === '.' && isWalkable(map, x + dx, y)) return { x: x + dx, y };
    }
  }
  return restingSpot(map, x, y, facing);
}

const Follower = React.memo(function Follower({ player, map, s, grounded, depthExperiment, waiting, residents, tile, enabled, onSpeaking, webMotion }) {
  const { state, dispatch } = useGame();
  const { useBuddyPatrol } = require('../state/useBuddyPatrol');
  const companion = useCompanion();
  const spriteKey = companion && companion.creature ? companion.creature.sprite : null;
  // Where the player was one step ago.
  const [at, setAt] = useState(() => waiting || arrivalSpot(map, player.x, player.y, player.facing));
  const patrol = useBuddyPatrol({ enabled: enabled && !waiting, member: companion, map, player, state, dispatch, residents, at, tile });
  const speaking = !!patrol.words;
  useLayoutEffect(() => { onSpeaking(speaking); }, [speaking, onSpeaking]);
  const foot = patrol.visual;
  const pace = patrol.pace || (webMotion ? WALK_STEP_MS : STEP_MS);
  const prev = useRef({ x: player.x, y: player.y });
  const mapId = useRef(map.visualId || map.id);
  const start = useRef(at).current;
  const pos = useRef(new Animated.ValueXY({ x: start.x * s, y: start.y * s })).current;
  const frame = (map.visualId || map.id) + ':' + s;
  const rendered = useRenderedWorldPosition(pos, foot, s, grounded && !webMotion, frame);
  const slide = useFloorTransition(webMotion, frame, foot.x, foot.y, pace);
  const spriteScale = useRef(s);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState(player.facing || 'down');
  const followerAt = useRef(start);
  const stopWalking = useRef(null);
  const side = useRef(new Animated.Value(-s * 0.24)).current;
  const sideScale = useRef(s);

  useLayoutEffect(() => {
    if (mapId.current !== (map.visualId || map.id)) {
      // A new room. The footprint it was standing in is in another building, so
      // it arrives with the player instead of walking there.
      mapId.current = map.visualId || map.id;
      prev.current = { x: player.x, y: player.y };
      const spot = waiting || arrivalSpot(map, player.x, player.y, player.facing);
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
    if (before.x !== foot.x || before.y !== foot.y) {
      setFacing(foot.x > before.x ? 'right' : foot.x < before.x ? 'left' : foot.y > before.y ? 'down' : 'up');
      followerAt.current = { x: foot.x, y: foot.y };
      setWalking(true);
      if (stopWalking.current) clearTimeout(stopWalking.current);
      stopWalking.current = setTimeout(() => setWalking(false), pace + 100);
    }
    if (webMotion) return;
    const target = { x: foot.x * s, y: foot.y * s };
    if (spriteScale.current !== s || Math.abs(foot.x - before.x) + Math.abs(foot.y - before.y) > 1) {
      pos.stopAnimation();
      pos.setValue(target);
      spriteScale.current = s;
    } else {
      Animated.timing(pos, { toValue: target, duration: pace, useNativeDriver: true }).start();
    }
  }, [foot.x, foot.y, s, pos, pace, webMotion]);
  useEffect(() => () => { if (stopWalking.current) clearTimeout(stopWalking.current); }, []);
  const stagger = !waiting && !patrol.pose && (facing === 'up' || facing === 'down') ? -s * (sunkistReview ? 0.52 : 0.24) : 0;
  useLayoutEffect(() => {
    if (webMotion) return;
    // A small stagger keeps a following head from reading as the player's hat
    // on vertical paths. This stays within the adjacent walkable footprint.
    const target = stagger;
    if (sideScale.current !== s) {
      side.stopAnimation();
      side.setValue(target);
      sideScale.current = s;
    } else {
      Animated.timing(side, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
  }, [webMotion, stagger, s, side]);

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
        ...slide,
        transform: webMotion ? [{ translateX: foot.x * s + stagger }, { translateY: foot.y * s }]
          : [{ translateX: Animated.add(pos.x, side) }, { translateY: pos.y }],
      }}
    >
      {grounded ? <ContactShadow s={s} width={0.68} /> : <View style={{ position: 'absolute', bottom: -2, width: s * 0.68, height: s * 0.14, borderRadius: s, backgroundColor: '#1b302c35' }} />}
      <PartnerMotion s={s} member={companion} walking={walking} pose={patrol.pose}>
      <LifePose s={s} pose={patrol.pose}>
      <View style={waiting && !walking ? { transformOrigin: 'bottom center', transform: [{ scaleY: 0.86 }] } : null}>
        <WorldSprite
          spriteKey={spriteKey}
          growthPath={companion.growthPath} expression={!walking ? patrol.pose : null}
          palette={companion.creature.palette}
          size={widthForHeight(spriteKey, s * FOLLOW_HEIGHT)}
          walking={walking || patrol.pose === 'exercise'}
          bob={false}
          locomotion
          facing={walking ? facing : waiting?.facing || facing}
          accessibilityLabel={`${companion.creature.name}, ${player.seat?'sitting beside you':waiting ? 'resting beside the machine' : 'following you'}`}
        />
      </View>
      </LifePose>
      </PartnerMotion>
      {patrol.words ? <PassingRemark key={patrol.words} words={patrol.words} s={s} /> : null}
    </Animated.View>
  );
});

export default function TileMap({ map, player, tileSize, style, viewport, fit = false, walker, townResidents,
  playerActivity, onTilePress, onBuddyPress, tourTarget, highlightTile: destination, depthExperiment: experimentalDepth = false, groundedActors = false, cameraEdgeShare = 0.5 }) {
  const { state } = useGame();
  const buddyTile = useRef(null);
  // One passing remark at a time. The companion gets priority, then the
  // nearest neighbor. Dialogue and guided scenes keep the map quiet.
  const [buddySpeaking, setBuddySpeaking] = useState(false);
  const distance = (npc) => Math.abs(npc.x - player.x) + Math.abs(npc.y - player.y);
  const speaker = onTilePress && !buddySpeaking && !tourTarget && townResidents?.reduce((best, npc) =>
    npc.smallTalk && !npc.entering && (!best || distance(npc) < distance(best)) ? npc : best, null);
  const living = !!(sunkistReview && state.meta?.sunkistChapter);
  const clock = living && worldClock(state);
  const outside = living && map.id === 'hub';
  const openAir = outside || (living && map.id==='district');
  const reducedMotion = useReducedMotion();
  const light = living && (!!state.settings?.lightTown || reducedMotion);
  const bridge = outside && !!state.meta.lane?.bridge;
  const surface = map.id === 'district' ? (map.visualId==='alder' && player.y>24 && player.x<10?'wood':'stone') : map.visualId === 'alder' ? 'grass' : map.id === 'tunnel' || map.id === 'fieldRoom' || map.id === 'caverns' ? 'tunnel' : !outside && !map.regional ? 'wood' : bridge && player.y === 17 && player.x >= 2 && player.x <= 6
    ? 'wood' : clock?.weather === 'snow' ? 'snow' : map.grid[player.y]?.[player.x] === '.' ? 'grass'
      : map.grid[player.y]?.[player.x] === ':' ? 'sand' : 'stone';
  const highlightTile = tourTarget || destination;
  const porch = sunkistReview && map.id === 'hub' && map.anchors.fromHouse;
  const bed = sunkistReview && player.inBed && map.visualId === 'home-upstairs' && map.anchors?.bed;
  const depthExperiment = experimentalDepth || Boolean(porch);
  const viewportWidth = viewport ? viewport.width : 0;
  const viewportHeight = viewport ? viewport.height : 0;
  const layout = useMemo(() => worldFitLayout(map, { width: viewportWidth, height: viewportHeight }), [map, viewportWidth, viewportHeight]);
  const s = fit && layout.tile > 0 ? layout.tile : tileSize;
  const [pos] = useState(()=>new Animated.ValueXY({ x: player.x * s, y: player.y * s }));
  const worldW = map.cols * s;
  const worldH = map.rows * s;

  // Full-map framing includes the art above and beside the grid. Closer view
  // follows the player but keeps the same complete bounds at camera limits.
  const cameraFor = (px, py) => fit && layout.tile > 0 ? layout.camera
    : worldCameraFor(layout.bounds, viewport, s, { x: px, y: py }, undefined, cameraEdgeShare);
  const [cam] = useState(()=>new Animated.ValueXY(cameraFor(player.x, player.y)));
  // Getting out of bed changes pose and footing, never walk across the quilt.
  const frameKey = [map.visualId || map.id, map.cols, map.rows, s, fit, viewportWidth, viewportHeight, cameraEdgeShare, Boolean(bed)].join(':');
  const grounded = map.id === 'tunnel' || groundedActors || depthExperiment || (sunkistReview && (map.id === 'home' || map.id === 'gym'));
  const webMotion = living && !experimentalDepth;
  const slide = useFloorTransition(webMotion, frameKey, player.x, player.y, WALK_STEP_MS);
  const camera = webMotion && viewport ? cameraFor(player.x, player.y) : null;
  // Retain a padded band around the camera. Move the band only as a chunk
  // boundary is crossed, so faraway wind, trees and facades stay unmounted.
  const clipX=(outside || map.id==='district') && camera && !fit ? Math.floor(-camera.x/s/4)*4 : null;
  const clipY=(outside || map.id==='district') && camera && !fit ? Math.floor(-camera.y/s/4)*4 : null;
  const paintArea=useMemo(()=>clipX==null?null:{left:clipX-3,top:clipY-3,
    right:clipX+7+viewportWidth/s,bottom:clipY+7+viewportHeight/s},
  [clipX,clipY,viewportWidth,viewportHeight,s]);
  const renderedPlayer = useRenderedWorldPosition(pos, player, s, grounded && !webMotion, frameKey);
  const actorFrame = useRef(frameKey);
  const cameraFrame = useRef(frameKey);
  const [walkFrame, setWalkFrame] = useState(0);
  const nextFoot = useRef(0);
  const [activityFrame, setActivityFrame] = useState(0);
  const activityCycle = useRef(new Animated.Value(0)).current;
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

  const seat=player.seat;
  // One stretch between activities. A movement or interaction cancels it.
  const [stretch,stretchTo]=useState(false);
  useEffect(()=>{
    stretchTo(false);
    if(!living||pose||seat||player.pose||reducedMotion||walkFrame)return;
    const start=setTimeout(()=>stretchTo(true),10800);
    const finish=setTimeout(()=>stretchTo(false),13900);
    return ()=>{clearTimeout(start);clearTimeout(finish);};
  },[living,pose,seat,player.pose,player.x,player.y,player.facing,reducedMotion,walkFrame,map]);
  const gesture = seat ? 'sit' : living && !pose && !walkFrame ? player.pose || (stretch?'stretch':null) : null;
  const exerciseFoot = useExerciseCadence(!reducedMotion && gesture === 'exercise');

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
    if (webMotion) {
      actorFrame.current = frameKey;
    } else if (actorFrame.current !== frameKey) {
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
      if (living) cue('step', surface);
      nextFoot.current = nextFoot.current === 1 ? 2 : 1;
      setWalkFrame(nextFoot.current);
      if (parkTimer.current) clearTimeout(parkTimer.current);
      parkTimer.current = setTimeout(() => setWalkFrame(0), Math.round((webMotion ? WALK_STEP_MS : STEP_MS)*.81));
    }
  }, [player.x, player.y, s, pos, frameKey, living, surface, webMotion]);

  useLayoutEffect(() => {
    if (webMotion || !viewportWidth || !viewportHeight) return;
    const target = fit && layout.tile > 0 ? layout.camera
      : worldCameraFor(layout.bounds, { width: viewportWidth, height: viewportHeight }, s, { x: player.x, y: player.y }, undefined, cameraEdgeShare);
    if (fit || cameraFrame.current !== frameKey) {
      cam.stopAnimation();
      cam.setValue(target);
      cameraFrame.current = frameKey;
    } else {
      Animated.timing(cam, { toValue: target, duration: STEP_MS, useNativeDriver: true }).start();
    }
  }, [player.x, player.y, s, fit, frameKey, viewportWidth, viewportHeight, layout, cam, cameraEdgeShare, webMotion]);

  // Keep the authored people separate from the terrain. They share the props'
  // depth ordering so a character can stand behind a rack or in front of it.
  const people = useMemo(() => map.grid.flatMap((row, y) => [...row].flatMap((code, x) => (
    code === 'C' || code === 'A' ? [
      <View key={`${x}-${y}`} pointerEvents="none" style={{ position: 'absolute', left: x * s, top: y * s, width: s, height: s, zIndex: worldDepthIndex(y + 1, 4, depthExperiment) }}>
        <StandingSprite spriteKey={code === 'A' ? rowanSprite('down', 0) : coachSprite('down', 0)} s={s} depthExperiment={grounded} />
      </View>,
    ] : []
  ))), [map, s, grounded, depthExperiment]);

  // The mounted character faces the equipment's visible working direction.
  const facing = useTurning(seat?(seat.facing||'down'):pose ? pose.facing : (player.facing || 'down'), reducedMotion||!!seat||!!pose);
  const spriteKey = playerSprite(
    state.playerGender,
    facing,
    seat ? 0 : legacyPose ? activityFrame : walkFrame || exerciseFoot
  );

  const costume = useMemo(() => outfitPalette(playerOutfit, playerGender, spriteKey), [playerOutfit, playerGender, spriteKey]);
  const Understory = map.junction ? require('./JunctionArt').default : map.id==='district' ? require('./DistrictArt').default : map.id==='caverns' ? require('./CavernArt').default : map.id==='fieldRoom' ? require('./FieldRoom').Understory : null;
  const Edge=map.id==='district'?require('./DistrictArt').DistrictEdge:null;
  const tunnel = map.id === 'tunnel' || !!Understory;
  const TunnelArt = map.guards ? require('./TunnelArt').default : null;
  const Finish = sunkistReview && !depthExperiment && (map.id === 'home' || map.id === 'gym')
    ? require('./SunkistInterior').default : null;
  const world = (
    <Animated.View
      style={[
        { width: worldW, height: worldH, overflow: 'visible' },
        camera ? { position:'absolute', ...(slide && !fit ? cameraPan : null),
          transform:[{ translateX:camera.x }, { translateY:camera.y }] }
          : viewport ? { position: 'absolute', transform: [{ translateX: cam.x }, { translateY: cam.y }] } : null,
        viewport ? null : style,
      ]}
    >
      {Understory ? <Understory map={map} s={s} book={map.id==='district'?undefined:state.meta.lane?.passage} still={light||reducedMotion}
        period={map.id==='district'?clock?.period:undefined} signal={map.id==='district' && !!(state.meta.districts?.[map.visualId]?.light || state.meta.districts?.[map.visualId]?.whistle)} /> : null}
      {tunnel ? null : <IllustratedTerrain map={map} tileSize={s} sunkist={sunkistReview} still={light} showProps={false} showBuildings={false} />}
      {TunnelArt ? <TunnelArt map={map} s={s} depth={depthExperiment} /> : null}
      {outside && !map.junction ? <LaneGround light={light} hour={clock.hour} map={map} s={s} bridge={bridge} weather={clock.weather} period={clock.period} season={clock.season} /> : null}
      {outside && !light ? <Footprints x={player.x} y={player.y} s={s} surface={surface}/> : null}
      {Finish ? <Finish map={map} tileSize={s} layer="floor" /> : null}
      {Understory ? null : <><IllustratedStructures paintArea={paintArea} map={map} tileSize={s} player={renderedPlayer} depthExperiment={depthExperiment} porchSeat={Boolean(porch&&!map.guards&&townResidents?.some(r=>r.id==='rowan'))} />
      <IllustratedObjects paintArea={paintArea} map={map} tileSize={s} player={renderedPlayer} depthExperiment={depthExperiment}
        machineMotion={machineMotion} wind={outside && !light} still={light} /></>}
      {map.junction ? <IllustratedObjects paintArea={paintArea} map={map} tileSize={s}
        player={renderedPlayer} depthExperiment={depthExperiment} still={light} contacts /> : null}
      {Finish ? <Finish map={map} tileSize={s} layer="foreground" /> : null}
      {people}
      {/* Interior cutaway walls already frame their floor. */}
      {!tunnel && map.id !== 'home' && map.id !== 'gym' ? <View pointerEvents="none" style={{
        position: 'absolute', left: 0, top: 0, width: worldW, height: worldH,
        borderWidth: Math.max(1, Math.round(s * 0.08)), borderColor: '#3F402626',
      }} /> : null}
      {walker ? <Walker webMotion={webMotion} walker={walker} s={s} grounded={grounded} depthExperiment={depthExperiment} /> : null}
      {townResidents?.filter(person=>onCamera(person,paintArea)).map((resident) => <Walker key={resident.id} walker={resident} speaking={resident === speaker} webMotion={webMotion} leaderX={resident.spriteKey && townResidents[0]?.id === 'rowan' ? townResidents[0].x : undefined} s={s} porch={porch} grounded={grounded} depthExperiment={depthExperiment} />)}
      {/* Drawn before the player, so when they end up on adjacent tiles the
          player reads as the one in front. */}
      <Follower webMotion={webMotion} player={player} map={map} s={s} grounded={grounded} depthExperiment={depthExperiment}
        residents={townResidents} onSpeaking={setBuddySpeaking} enabled={living && !!onTilePress && !playerActivity && !tourTarget} tile={buddyTile}
        waiting={seat?.buddy || playerActivity?.companionSpot} />
      {bed ? <WakingPlayer bed={bed} spriteKey={spriteKey} outfit={playerOutfit} s={s} depthExperiment={depthExperiment} />
        : exerciseMs ? null : <Animated.View testID={webMotion ? 'sunkist-trainer' : undefined}
        style={{
          position: 'absolute',
          width: s,
          height: s,
          zIndex: worldDepthIndex(renderedPlayer.y + 1, 5, depthExperiment),
          alignItems: 'center',
          justifyContent: 'flex-end',
          ...slide,
          transform: webMotion ? [{ translateX: player.x * s }, { translateY: player.y * s }]
            : [{ translateX: pos.x }, { translateY: pos.y }],
        }}
      >
        {grounded && !pose && !seat ? <ContactShadow s={s} /> : null}
        <Animated.View testID={pose ? 'cardio-training-player' : undefined} style={seat?{left:(seat.center-player.x-.5)*s,top:(seat.foot-player.y-1)*s}:machineStance}>
          <LifePose s={s} walker={seat?.facing!=='up'} seatFacing={seat?facing:undefined} pose={gesture}>
          <WorldSprite
            spriteKey={spriteKey}
            palette={costume}
            outfit={state.playerOutfit}
            backpack={!pose?.seated&&!seat}
            size={widthForHeight(spriteKey, s * (pose?.height || 1.6))}
          />
          </LifePose>
        </Animated.View>
      </Animated.View>}
      {Edge?<Edge map={map} s={s} period={clock?.period}/>:null}
      {outside ? <LanternSky light={light} map={map} s={s} weather={clock.weather} period={clock.period}
        festival={!map.regional && state.meta.lane?.festival?.day === clock.dayKey ? state.meta.lane.festival : null} /> : null}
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
            const tile = tileForWorldPress(event, { tileSize: s, cols: map.cols, rows: map.rows, guards: map.guards, targets:map.targets });
            if (tile && onBuddyPress && buddyTile.current?.x === tile.x && buddyTile.current?.y === tile.y &&
                !townResidents?.some((r) => r.x === tile.x && r.y === tile.y) && !'DsGd$X'.includes(map.grid[tile.y]?.[tile.x])) {
              onBuddyPress();
            } else if (tile) onTilePress(tile.x, tile.y);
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
      {openAir ? <WeatherFront light={light} width={viewport.width} height={viewport.height} night={clock.night} season={clock.season} weather={clock.weather}/> : null}
    </View>
  );
}
