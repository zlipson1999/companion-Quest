import Expression from './Expression';
// Animated art renderer. Illustrated atlases supply every person and
// companion; the handheld vector registry supplies objects and UI emblems.
// A failed atlas retains its footprint with a quiet, newly drawn placeholder.
// Original indexed and painted masters stay in the repository for provenance
// and tooling, but no legacy artwork can enter this rendering path.
// Both current art paths share hit, lunge, faint and reduced-motion behavior.
// Drive the hit animation by incrementing `hitCount`.

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';
import { illustratedArtFor, silhouetteColorFor } from '../data/characterArt';
import { handheldIconFor } from '../data/handheldIcons';
import CroppedSprite from './CroppedSprite';
import GameIcon from './GameIcon';
import CharacterWearables from './CharacterWearables';

// One beat of the idle. Matches the translate's leg so the drawn squash and the
// movement are the same breath.
const IDLE_BEAT_MS = 700;

// On web the breathing transform can run in the compositor without involving
// React or advancing JS timers for each idle creature. Pin its feet to the floor.
const webBreath = Platform?.OS === 'web' && StyleSheet ? StyleSheet.create({
  breath: {
    transformOrigin: 'center bottom',
    animationKeyframes: {
      from: { transform: 'scale(1, 1)' },
      to: { transform: 'scale(1.006, 0.988)' },
    },
    animationDelay: IDLE_BEAT_MS + 'ms',
    animationDuration: IDLE_BEAT_MS + 'ms',
    animationDirection: 'alternate', animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  },
}).breath : null;

function idleLoop(value, range) {
  const leg = (toValue) => Animated.timing(value, {
    toValue, duration: IDLE_BEAT_MS, easing: Easing.inOut(Easing.ease),
    isInteraction: false, useNativeDriver: true,
  });
  const idle = Animated.loop(Animated.sequence([leg(range), leg(0)]));
  idle.start();
  return () => { idle.stop(); value.setValue(0); };
}

export default function PixelSprite({
  spriteKey,
  growthPath,
  expression,
  palette,
  size = 96,
  bob = false,
  walking = false,
  // A travelling scene supplies its distance-derived phase so footsteps,
  // follower poses and ground motion share the same pause/visibility clock.
  gaitCycle,
  locomotion = false,
  facing = 'down',
  outfit,
  backpack = false,
  hitCount,
  // Increment to make the sprite lunge toward its opponent — the attack HAS a
  // body now instead of damage simply appearing on the other side.
  lungeCount,
  lungeDir = { x: 1, y: 0 },
  fainting,
  flip = false,
  silhouette,
  accessibilityLabel,
  style,
}) {
  // NPCs, field companions and HUD icons never take a hit. They do not
  // need combat transforms or a second white-tinted copy of the full atlas.
  const battle = useRef(null);
  if (battle.current === null && (hitCount != null || lungeCount != null || fainting != null)) {
    battle.current = {
      shakeX: new Animated.Value(0), flash: new Animated.Value(0), faint: new Animated.Value(0),
      lunge: new Animated.ValueXY({ x: 0, y: 0 }), hitDim: new Animated.Value(0),
    };
  }
  const { shakeX, flash, faint, lunge, hitDim } = battle.current || {};
  const [bobY] = useState(() => new Animated.Value(0));
  const [imageBreath] = useState(() => new Animated.Value(0));
  const [failedImage, setFailedImage] = useState(null);
  const [walkCycle, setWalkCycle] = useState(0);
  const reduce = useReducedMotion();
  const firstHit = useRef(true);
  const firstLunge = useRef(true);
  const sceneGait = gaitCycle !== undefined;
  const requestedArt = illustratedArtFor(spriteKey, { outfit, palette, walking: walking && !reduce, locomotion,
    cycle: gaitCycle ?? walkCycle, facing, reduceMotion: reduce, growthPath, expression });
  const illustratedArt = failedImage === spriteKey ? null : requestedArt;
  const icon = !illustratedArt && handheldIconFor(spriteKey);
  const tintColor = silhouetteColorFor(palette, silhouette);

  useEffect(() => {
    if (!walking || reduce || sceneGait) { setWalkCycle(0); return undefined; }
    const timer = setInterval(() => setWalkCycle((value) => (value + 1) % 4), 125);
    return () => clearInterval(timer);
  }, [walking, reduce, sceneGait]);

  // Objects can lift, but no person should be bobbed in place.
  useEffect(() => {
    if (!bob || walking || reduce) return undefined;
    if (requestedArt || !icon) return undefined;
    return idleLoop(bobY, -2);
  }, [bob, walking, reduce, requestedArt, icon, bobY]);

  const partner = illustratedArt?.kind === 'companion';
  useEffect(() => {
    if (!bob || walking || reduce) return undefined;
    if (!partner || webBreath) return undefined;
    return idleLoop(imageBreath, 1);
  }, [bob, walking, reduce, partner, imageBreath]);

  useEffect(() => {
    if (hitCount == null) return;
    if (firstHit.current) {
      firstHit.current = false;
      return;
    }
    if (reduce) {
      shakeX.stopAnimation();
      shakeX.setValue(0);
      flash.stopAnimation();
      flash.setValue(0);
      // A hit still has to be legible — the HP bar alone is easy to miss in the
      // middle of a turn — but a 60ms white overlay on a sprite being hit
      // repeatedly is a strobe, and the shake is the vestibular half. One slow
      // dip in opacity says "that landed" without flashing or moving anything.
      Animated.sequence([
        Animated.timing(hitDim, { toValue: 1, duration: 160, useNativeDriver: true }),
        Animated.timing(hitDim, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]).start();
      return;
    }
    Animated.sequence([
      Animated.timing(shakeX, { toValue: 6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -6, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 4, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
    Animated.sequence([
      Animated.timing(flash, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(flash, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]).start();
  }, [hitCount, shakeX, flash, hitDim, reduce]);

  useEffect(() => {
    if (lungeCount == null) return;
    if (firstLunge.current) {
      firstLunge.current = false;
      return;
    }
    // A lunge is the largest movement a sprite makes, so it is the first thing
    // to go: the attack still reads from the opponent's dip and the HP bar.
    if (reduce) {
      lunge.stopAnimation();
      lunge.setValue({ x: 0, y: 0 });
      return;
    }
    // Sharp out, soft back: the strike is fast and the recovery settles.
    Animated.sequence([
      Animated.timing(lunge, {
        toValue: { x: (lungeDir.x || 0) * 20, y: (lungeDir.y || 0) * 20 },
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(lunge, { toValue: { x: 0, y: 0 }, duration: 240, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lungeCount, reduce]);

  useEffect(() => {
    if (!faint) return;
    if (fainting) {
      Animated.timing(faint, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    } else {
      faint.setValue(0);
    }
  }, [fainting, faint]);

  const Frame = battle.current || (icon && bob && !reduce && !walking) ? Animated.View : View;
  const baseTransform = flip ? [{ scaleX: -1 }] : [];
  if (icon && bob && !reduce && !walking) baseTransform.push({ translateY: bobY });
  const motionStyle = [battle.current ? {
    // Fainting and a hit may overlap, so both affect the visible opacity.
    opacity: Animated.multiply(
      faint.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      hitDim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] }),
    ),
    transform: [
      { translateX: Animated.add(shakeX, lunge.x) },
      { translateY: Animated.add(lunge.y, faint.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : 14] })) },
      ...baseTransform,
    ],
  } : baseTransform.length ? { transform: baseTransform } : null, style];
  const a11y = {
    accessible: accessibilityLabel ? true : undefined,
    accessibilityRole: accessibilityLabel ? 'image' : undefined,
    accessibilityLabel,
  };

  if (illustratedArt) {
    const height = size * illustratedArt.aspect;
    const Body = partner && !webBreath ? Animated.View : View;
    const breathing = partner && bob && !walking && !reduce ? webBreath || {
      transform: [
        { translateY: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.006] }) },
        { scaleX: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.006] }) },
        { scaleY: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.988] }) },
      ],
    } : null;
    return (
      <Frame {...a11y} style={[{ width: size, height }, ...motionStyle]}>
        <Body style={[{ width: size, height }, breathing]}>
          <CroppedSprite art={illustratedArt} size={size} tintColor={tintColor} flash={!reduce ? flash : null} onError={() => setFailedImage(spriteKey)} />
          {partner && expression && !tintColor && !walking && illustratedArt.slot===0 &&
            <Expression art={illustratedArt} pose={expression} size={size} reduce={reduce}/>}
          {illustratedArt.kind === 'person' && !tintColor ? <CharacterWearables art={illustratedArt} still={reduce || walking || !backpack && size>112}
            size={size} outfit={outfit} backpack={backpack} /> : null}
        </Body>
      </Frame>
    );
  }

  if (icon) {
    return (
      <Frame {...a11y} style={[{ width: size, height: size }, ...motionStyle]}>
        <GameIcon iconKey={spriteKey} size={size} tintColor={tintColor} />
        {flash && !reduce ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, opacity: flash }}>
          <GameIcon iconKey={spriteKey} size={size} tintColor="#ffffff" />
        </Animated.View> : null}
      </Frame>
    );
  }

  // Missing art is a neutral UI state, never a substitute creature or an old
  // sprite. Keep the original footprint so a load failure cannot shift actors.
  const height = size * (requestedArt ? requestedArt.aspect : 1);
  return (
    <Frame {...a11y} style={[{ width: size, height }, ...motionStyle]}>
      <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.3 }}>
        <GameIcon iconKey="ui_art_pending" size={Math.min(size * 0.5, 40)} />
      </View>
    </Frame>
  );
}
