// Animated art renderer. Illustrated atlases supply every person and
// companion; the handheld vector registry supplies objects and UI emblems.
// A failed atlas retains its footprint with a quiet, newly drawn placeholder.
// Original indexed and painted masters stay in the repository for provenance
// and tooling, but no legacy artwork can enter this rendering path.
// Both current art paths share hit, lunge, faint and reduced-motion behavior.
// Drive the hit animation by incrementing `hitCount`.

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';
import { illustratedArtFor, silhouetteColorFor } from '../data/characterArt';
import { handheldIconFor } from '../data/handheldIcons';
import CroppedSprite from './CroppedSprite';
import GameIcon from './GameIcon';
import CharacterWearables from './CharacterWearables';

// One beat of the idle. Matches the translate's leg so the drawn squash and the
// movement are the same breath.
const IDLE_BEAT_MS = 700;

export default function PixelSprite({
  spriteKey,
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
  hitCount = 0,
  // Increment to make the sprite lunge toward its opponent — the attack HAS a
  // body now instead of damage simply appearing on the other side.
  lungeCount = 0,
  lungeDir = { x: 1, y: 0 },
  fainting = false,
  flip = false,
  silhouette,
  accessibilityLabel,
  style,
}) {
  const bobY = useRef(new Animated.Value(0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const faint = useRef(new Animated.Value(0)).current;
  const lunge = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  // Used instead of the white flash when motion is reduced.
  const hitDim = useRef(new Animated.Value(0)).current;
  const imageBreath = useRef(new Animated.Value(0)).current;
  const [squashed, setSquashed] = useState(false);
  const [failedImage, setFailedImage] = useState(null);
  const [walkCycle, setWalkCycle] = useState(0);
  const reduce = useReducedMotion();
  const firstHit = useRef(true);
  const firstLunge = useRef(true);
  const sceneGait = gaitCycle !== undefined;
  const requestedArt = illustratedArtFor(spriteKey, { outfit, palette, walking: walking && !reduce, locomotion, cycle: gaitCycle ?? walkCycle, facing, reduceMotion: reduce });
  const illustratedArt = failedImage === spriteKey ? null : requestedArt;
  const icon = handheldIconFor(spriteKey);
  const tintColor = silhouetteColorFor(palette, silhouette);

  useEffect(() => {
    if (!walking || reduce || sceneGait) { setWalkCycle(0); return undefined; }
    const timer = setInterval(() => setWalkCycle((value) => (value + 1) % 4), 125);
    return () => clearInterval(timer);
  }, [walking, reduce, sceneGait]);

  // One timer owns the idle beat; authored walking poses have their own gait.
  useEffect(() => {
    // A breath is small and continuous, but it is on every companion on every
    // screen at once — which is the definition of the thing this setting turns
    // off. It holds still instead.
    if (!bob || walking || reduce) {
      setSquashed(false);
      return undefined;
    }
    const timer = setInterval(() => setSquashed((v) => !v), IDLE_BEAT_MS);
    return () => clearInterval(timer);
  }, [bob, walking, reduce]);

  // The illustrated breath is a subtle, foot-anchored change in scale.
  // Objects may lift slightly on a completed habit, but never deform.
  useEffect(() => {
    if (!bob || walking || reduce) {
      Animated.timing(bobY, { toValue: 0, duration: 200, useNativeDriver: true }).start();
      imageBreath.stopAnimation();
      imageBreath.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(bobY, {
        toValue: squashed ? 0 : -2,
        duration: IDLE_BEAT_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(imageBreath, {
        toValue: squashed ? 1 : 0,
        duration: IDLE_BEAT_MS,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [bob, walking, squashed, bobY, imageBreath, reduce]);

  useEffect(() => {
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
    if (fainting) {
      Animated.timing(faint, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    } else {
      faint.setValue(0);
    }
  }, [fainting, faint]);

  const faintTranslate = faint.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : 14] });
  const faintOpacity = faint.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  // Fainting and being hit can overlap, so the two opacities multiply rather
  // than one winning.
  const hitOpacity = hitDim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] });
  const motionStyle = [
    {
      opacity: Animated.multiply(faintOpacity, hitOpacity),
      transform: [
        { translateX: Animated.add(shakeX, lunge.x) },
        { translateY: Animated.add(lunge.y, Animated.add(requestedArt ? 0 : bobY, faintTranslate)) },
        { scaleX: flip ? -1 : 1 },
      ],
    },
    style,
  ];
  const a11y = {
    accessible: accessibilityLabel ? true : undefined,
    accessibilityRole: accessibilityLabel ? 'image' : undefined,
    accessibilityLabel,
  };

  if (illustratedArt) {
    const height = size * illustratedArt.aspect;
    const breathing = illustratedArt.kind === 'companion' && bob && !walking && !reduce ? {
      transform: [
        { translateY: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.006] }) },
        { scaleX: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.006] }) },
        { scaleY: imageBreath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.988] }) },
      ],
    } : null;
    return (
      <Animated.View {...a11y} style={[{ width: size, height }, ...motionStyle]}>
        <Animated.View style={[{ width: size, height }, breathing]}>
          <CroppedSprite art={illustratedArt} size={size} tintColor={tintColor} flash={!reduce ? flash : null} onError={() => setFailedImage(spriteKey)} />
          {illustratedArt.kind === 'person' && !tintColor ? <CharacterWearables art={illustratedArt}
            size={size} outfit={outfit} backpack={backpack} /> : null}
        </Animated.View>
      </Animated.View>
    );
  }

  if (icon) {
    return (
      <Animated.View {...a11y} style={[{ width: size, height: size }, ...motionStyle]}>
        <GameIcon iconKey={spriteKey} size={size} tintColor={tintColor} />
        {!reduce ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, opacity: flash }}>
          <GameIcon iconKey={spriteKey} size={size} tintColor="#ffffff" />
        </Animated.View> : null}
      </Animated.View>
    );
  }

  // Missing art is a neutral UI state, never a substitute creature or an old
  // sprite. Keep the original footprint so a load failure cannot shift actors.
  const height = size * (requestedArt ? requestedArt.aspect : 1);
  return (
    <Animated.View {...a11y} style={[{ width: size, height }, ...motionStyle]}>
      <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.3 }}>
        <GameIcon iconKey="ui_art_pending" size={Math.min(size * 0.5, 40)} />
      </View>
    </Animated.View>
  );
}
