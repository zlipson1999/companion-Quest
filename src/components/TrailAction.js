// Shared navigation and choice control. Colour, keyline and a diamond mark
// carry selection without requiring an animation or relying on colour alone.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';
import { tokens, scale } from '../theme';
import useReducedMotion from '../state/useReducedMotion';
import { pressWithSound } from '../audio';
import {packColors} from '../theme/packColors';
import TextSurfaceContext from '../theme/TextSurfaceContext';

const TONES = {
  primary: { fill: packColors.leather, text: tokens.textOnDark, edge: '#3D241C', sub: tokens.textOnDark, light: '#B68158' },
  accent: { fill: tokens.accent, text: tokens.textOnPaper, edge: tokens.accentDeep, sub: tokens.textOnPaperDim, light: tokens.sheetHighlight },
  quiet: { fill: tokens.surfaceRaised, text: tokens.textOnDark, edge: tokens.frame, sub: tokens.textOnDarkDim, light: tokens.frameLight },
  paper: { fill: tokens.sheet, text: tokens.textOnPaper, edge: tokens.sheetEdge, sub: tokens.textOnPaperDim, light: tokens.sheetHighlight },
};

export default function TrailAction({ label, sublabel, tone = 'quiet', selected = false, disabled = false, onPress, style, icon, sound }) {
  const [focused, setFocused] = useState(false);
  const reduce = useReducedMotion();
  const t = TONES[tone] || TONES.quiet;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={sublabel || undefined} accessibilityState={{ disabled, selected }}
      disabled={disabled} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={(event) => {
        if (!disabled && onPress) pressWithSound(sound === undefined ?
          (tone === 'primary' || tone === 'accent' ? 'confirm' : 'cursor') : sound, onPress, event);
      }} style={({ pressed, hovered }) => [
        { minHeight: scale.touchMin, backgroundColor: t.fill, borderColor: selected || focused ? tokens.focus : t.edge,
          borderWidth: 2, borderBottomWidth: 4, borderRadius: scale.radius.small,
          paddingHorizontal: 14, paddingVertical: sublabel ? 11 : 10,
          flexDirection: 'row', alignItems: 'center', opacity: disabled ? 0.45 : hovered ? 0.94 : 1,
          transform: [{ translateY: pressed && !reduce ? 1 : 0 }], }, style,
      ]}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 1, backgroundColor: t.light }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, bottom: 2, height: 1, backgroundColor: t.edge, opacity: 0.6 }} />
      {selected || tone === 'primary' ? <View pointerEvents="none" style={{ position:'absolute', left:4, right:4, top:4, bottom:4, borderWidth:1,
        borderColor:tone==='paper'||tone==='accent'?tokens.accentDeep:packColors.stitch, borderStyle:'dashed', opacity:selected?.85:.54 }} /> : null}
      <TextSurfaceContext.Provider value={tone === 'paper' || tone === 'accent' ? 'paper' : 'ink'}>
        {icon ? <InterfaceGlyph name={icon} size={23} color={t.text} style={{ marginRight: 12 }} /> : null}
        <View style={{ flex: 1 }}>
          <PixelText size="small" color={t.text} style={{ fontWeight: '800' }}>{label}</PixelText>
          {sublabel ? <PixelText size="tiny" color={t.sub} style={{ marginTop: 3, fontSize:13, lineHeight:18 }}>{sublabel}</PixelText> : null}
        </View>
        {selected ? <View style={{ marginLeft: 12, width: 8, height: 8, backgroundColor: tone === 'accent' ? tokens.accentDeep : tokens.accent, transform: [{ rotate: '45deg' }] }} /> : null}
      </TextSurfaceContext.Provider>
    </Pressable>
  );
}
