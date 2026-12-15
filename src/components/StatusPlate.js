// A compact, clearly outlined instrument for an exercise challenge. Resolve
// is current capacity and Growth is long-term progress.

import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import PixelText from './PixelText';
import BarFill from './BarFill';
import { HudPanel } from './PixelHud';
import { palette, tokens } from '../theme';

function Bar({ ratio, color, height, track, duration = 350 }) {
  const anim = useRef(new Animated.Value(ratio)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: ratio, duration, useNativeDriver: false }).start();
  }, [ratio, anim, duration]);
  return <BarFill ratioAnim={anim} color={color} height={height} trackColor={track} style={{ flex: 1 }} />;
}

export default function StatusPlate({
  name,
  level,
  hp,
  maxHp,
  resolveDuration,
  xpInto,
  xpNeeded,
  showNumbers = false,
  tag,
  tagColor,
  compact = false,
  onLayout,
  style,
}) {
  const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
  const hpColor = ratio > 0.5 ? palette.hpHigh : ratio > 0.2 ? palette.hpMid : palette.hpLow;
  const mine = xpNeeded != null;

  return (
    <HudPanel onLayout={onLayout} accessibilityLabel={`${name}${level != null ? `, level ${level}` : ''}${tag ? `, ${tag}` : ''}. Resolve ${Math.max(0, Math.round(hp))} of ${maxHp}${mine ? `. Growth ${xpInto} of ${xpNeeded}` : ''}.`}
      style={[{ paddingHorizontal: compact ? 8 : 10, paddingVertical: compact ? 6 : 8 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <PixelText size="small" color={tokens.textOnDark} numberOfLines={mine ? 1 : undefined} style={{ flex: 1, minWidth: 0, fontWeight: '800' }}>{name}</PixelText>
        {level != null ? <PixelText size="tiny" color={tokens.accent} style={{ lineHeight: 16, fontWeight: '700' }}>Lv{level}</PixelText> : null}
      </View>
      {/* Give species names the full row; measured card height handles wrapping. */}
      {tag && !compact ? <View style={{ alignSelf: 'flex-start', maxWidth: '100%', marginTop: 2, backgroundColor: tokens.surfaceSunken, paddingHorizontal: 4, borderRadius: 1 }}>
        <PixelText size="tiny" color={tagColor === palette.danger ? tokens.danger : tokens.growth} style={{ lineHeight: 16 }}>{tag}</PixelText>
      </View> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3, marginBottom: 3 }}>
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ lineHeight: 16 }}>Resolve</PixelText>
        {showNumbers ? <PixelText size="tiny" color={tokens.textOnDark} style={{ lineHeight: 16, fontWeight: '700' }}>{Math.max(0, Math.round(hp))}/{maxHp}</PixelText> : null}
      </View>
      <View style={{ flexDirection: 'row' }}><Bar ratio={ratio} duration={resolveDuration} color={hpColor} height={8} track={tokens.surfaceSunken} /></View>
      {mine ? <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 6 }}>
        {!compact ? <PixelText size="tiny" color={tokens.info} style={{ lineHeight: 16 }}>Growth</PixelText> : null}
        <Bar ratio={xpNeeded > 0 ? Math.max(0, Math.min(1, xpInto / xpNeeded)) : 0} color={palette.xp} height={5} track={tokens.surfaceSunken} />
      </View> : null}
    </HudPanel>
  );
}

