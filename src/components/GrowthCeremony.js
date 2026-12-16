import {growthSignature} from '../data/duels';
import {EvolutionHalo,GrowthOrbit} from './DuelArt';
// Growth ceremony — a companion's new form, held long enough to see.
//
// Battle used a 120ms white strobe. That is a flash, not a ceremony.
// This one uses the shared `motion.ceremony` token (620ms) once, then
// settles. Reduced motion skips the fade and names both forms in text.

import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import CombatBloom from './CombatBloom';
import PixelSprite from './PixelSprite';
import PixelText from './PixelText';
import { motion, tokens, scale } from '../theme';
import useReducedMotion from '../state/useReducedMotion';

export default function GrowthCeremony({ fromCreature, toCreature, checks, onDone, tint }) {
  const fade = useRef(new Animated.Value(1)).current;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const reduce = useReducedMotion();
  const [shown, setShown] = useState('from');

  useEffect(() => {
    if (!fromCreature || !toCreature) return undefined;
    if (reduce) {
      setShown('to');
      const t = setTimeout(() => doneRef.current && doneRef.current(), 80);
      return () => clearTimeout(t);
    }
    fade.setValue(1);
    setShown('from');
    const hold = tint ? 1280 : Math.max(1250,motion.ceremony);
    const anim = Animated.sequence([
      Animated.timing(fade, { toValue: 0.12, duration: hold, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: hold, useNativeDriver: true }),
    ]);
    const swap = setTimeout(() => setShown('to'), hold);
    anim.start(({ finished }) => {
      if (finished && doneRef.current) doneRef.current();
    });
    return () => {
      clearTimeout(swap);
      anim.stop();
    };
  }, [reduce, fromCreature, toCreature, fade, tint]);

  if (!fromCreature || !toCreature) return null;
  const signature=growthSignature(toCreature);
  const color=tint||signature.color;
  const creature = shown === 'to' ? toCreature : fromCreature;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', minHeight: 140, padding: 16, borderWidth: 2, borderColor: tokens.frameLight, borderRadius: scale.radius.panel, backgroundColor: tint && shown === 'to' ? '#183733' : tokens.surfaceRaised }} accessibilityRole="summary">
      {checks && checks.length ? (
        <View style={{ marginBottom: scale.gap.sm, alignItems: 'center' }}>
          {checks.map((row) => (
            <PixelText key={row.key} size="tiny" color={tokens.textOnDark} style={{ marginTop: 2 }}>
              {row.label} {row.ok ? '✓' : `${row.have} / ${row.need}`}
            </PixelText>
          ))}
        </View>
      ) : null}
      <View style={{width:96,height:96,marginVertical:16}}>
      <GrowthOrbit signature={signature} shade={color}/>
      <EvolutionHalo tint={color}/>
      <Animated.View style={{ opacity: fade, transform: !reduce ? [
        {translateY:fade.interpolate({inputRange:[.12,.72,1],outputRange:[-signature.rise,shown==='to'?-4:-signature.rise*.65,0]})},
        {scale:fade.interpolate({inputRange:[.12,.86,1],outputRange:[.72,shown==='to'?1.055:.96,1]})}] : undefined }}>
        {tint && shown === 'to' ? <CombatBloom tint={tint} size={120} finish /> : null}

        <PixelSprite growthPath={creature.growthPath} spriteKey={creature.sprite} palette={creature.palette} size={96} />
      </Animated.View>
      </View>
      <PixelText size="tiny" color={tokens.textOnDark} style={{ marginTop: scale.gap.sm }} align="center">
        {reduce
          ? `${fromCreature.name} becomes ${toCreature.name}.`
          : shown === 'to'
            ? toCreature.name
            : fromCreature.name}
      </PixelText>
    </View>
  );
}
