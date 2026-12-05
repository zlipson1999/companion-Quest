// Tactile controls with a clear face, keyline and keyboard focus state.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';
import { palette, scale, tokens } from '../theme';
import { playSfx } from '../audio';
import useReducedMotion from '../state/useReducedMotion';
import TextSurfaceContext from '../theme/TextSurfaceContext';

const TONES = {
  primary: { fill: palette.primary, edge: palette.primaryDark, text: palette.white, light: '#B68158' },
  gold: { fill: palette.secondary, edge: tokens.accentDeep, text: palette.ink, light: tokens.sheetHighlight },
  danger: { fill: palette.danger, edge: '#54231D', text: palette.white, light: '#BC7460' },
  plain: { fill: tokens.sheet, edge: tokens.sheetEdge, text: tokens.textOnPaper, light: tokens.sheetHighlight },
  dark: { fill: tokens.surfaceRaised, edge: tokens.frame, text: tokens.textOnDark, light: tokens.frameLight },
};

export default function PixelButton({ label, onPress, tone = 'primary', disabled = false, sound = 'confirm', size = 'body', style, children, icon }) {
  const [focused, setFocused] = useState(false);
  const reduce = useReducedMotion();
  const t = TONES[tone] || TONES.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} accessibilityLabel={label}
      disabled={disabled} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={() => {
        if (disabled) return;
        if (sound) playSfx(sound);
        onPress && onPress();
      }} style={({ pressed, hovered }) => [
        { backgroundColor: t.fill, borderColor: focused ? tokens.focus : t.edge, borderWidth: 2,
          borderBottomWidth: 4, borderRadius: scale.radius.small,
          minHeight: scale.touchMin, paddingVertical: 9, paddingHorizontal: 15,
          alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : hovered ? 0.94 : 1,
          transform: [{ translateY: pressed && !reduce ? 1 : 0 }], }, style,
      ]}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 1, backgroundColor: t.light }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, bottom: 2, height: 1, backgroundColor: t.edge, opacity: 0.6 }} />
      <TextSurfaceContext.Provider value={tone === 'plain' || tone === 'gold' ? 'paper' : 'ink'}>
        {children || <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {icon ? <InterfaceGlyph name={icon} size={18} color={t.text} /> : null}
          <PixelText size={size === 'tiny' ? 'small' : size} color={t.text} align="center" style={{ flexShrink: 1, fontWeight: '800' }}>{label}</PixelText>
        </View>}
      </TextSurfaceContext.Provider>
    </Pressable>
  );
}
