// The pack is a real interface: stitched leather surrounds the pockets and a
// recessed inventory. These code-native fittings use the game's own materials.
import React, { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';
import PixelText from './PixelText';
import PixelSprite from './PixelSprite';
import InterfaceGlyph from './InterfaceGlyph';
import WorldSurface from './WorldSurface';
import TextSurfaceContext from '../theme/TextSurfaceContext';
import { tokens } from '../theme';
import { packColors } from '../theme/packColors';

export { packColors } from '../theme/packColors';

function OpenBuckle({ side, top }) {
  const reduce = useReducedMotion();
  const value = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (reduce) { value.setValue(1); return undefined; }
    const unlock = Animated.spring(value,{toValue:1,friction:6,tension:85,useNativeDriver:true});
    unlock.start();
    return () => unlock.stop();
  }, [value, reduce]);
  return <Animated.View pointerEvents="none" style={{position:'absolute',[side]:0,top,zIndex:4,
    transform:[{translateY:value.interpolate({inputRange:[0,1],outputRange:[-16,0]})},
      {rotate:value.interpolate({inputRange:[0,1],outputRange:[side === 'left' ? '-16deg' : '16deg','0deg']})}]}}>
    <Buckle side={side} top={0} />
  </Animated.View>;
}

function Buckle({ side, top }) {
  return <View pointerEvents="none" style={{ position: 'absolute', [side]: -5, top, width: 20, height: 32,
    backgroundColor: packColors.leatherDark, borderColor: packColors.edge, borderWidth: 2 }}>
    <View style={{ position: 'absolute', left: 2, right: 2, top: 4, bottom: 4,
      borderWidth: 3, borderTopColor: '#EFCA82', borderLeftColor: packColors.brass,
      borderRightColor: packColors.brassDark, borderBottomColor: packColors.brassDark }} />
    <View style={{ position: 'absolute', left: 4, right: 4, top: 14, height: 3, backgroundColor: packColors.brass }} />
  </View>;
}

export default function BackpackFrame({ children, header, footer, navigation, wide = false, compact = false, railWidth = 196, living = false, style }) {
  return <View style={[{ flex: 1, minHeight: 0, paddingTop: compact ? 6 : 11 }, style]}>
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, alignSelf: 'center', width: 88, height: 27,
      borderWidth: 6, borderBottomWidth: 0, borderColor: packColors.leatherLight, borderRadius: 3,
      backgroundColor: packColors.leatherDark }} />
    <View style={{ flex: 1, minHeight: 0, borderWidth: 3, borderBottomWidth: 5, borderRadius: 4,
      borderColor: packColors.edge, backgroundColor: packColors.leather, paddingHorizontal: compact ? 16 : wide ? 22 : 12, paddingVertical: compact ? 6 : 10 }}>
      <WorldSurface material="fabric" width="100%" height="100%" pitch={128} opacity={0.16} style={StyleSheet.absoluteFillObject} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: 4, bottom: 5,
        borderWidth: 1, borderStyle: 'dashed', borderColor: packColors.stitch, borderRadius: 2 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 3, backgroundColor: packColors.leatherLight }} />
      {['left', 'right'].map((side) => <React.Fragment key={side}>
        <View pointerEvents="none" style={{ position: 'absolute', [side]: -3, top: 60, bottom: 40, width: 13,
          backgroundColor: packColors.leatherDark, borderWidth: 2, borderColor: packColors.edge }} />
        {living ? <OpenBuckle side={side} top={100} /> : <Buckle side={side} top={100} />}
        <Buckle side={side} top="72%" />
      </React.Fragment>)}
      {header}
      <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: compact ? 10 : wide ? 14 : 8 }}>
        {wide ? <ScrollView style={{ width: railWidth, flexGrow: 0, flexShrink: 0 }} showsVerticalScrollIndicator>{navigation}</ScrollView> : navigation}
        <View style={{ flex: 1, minWidth: 0, minHeight: 0, backgroundColor: packColors.lining,
          borderWidth: 2, borderTopColor: packColors.edge, borderLeftColor: packColors.edge,
          borderRightColor: packColors.leatherLight, borderBottomColor: packColors.leatherLight }}>
          {children}
        </View>
      </View>
      {footer}
    </View>
  </View>;
}

export function BackpackPocket({ stitch, label, shortLabel, sublabel, spriteKey, icon, selected, compact, stacked = false, onPress }) {
  const [focused, setFocused] = useState(false);
  const Stitch=stitch ? require('./Needlework').Stitch : null;
  const active = selected || focused;
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${label}. ${sublabel}`}
    onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed, hovered }) => [{ minHeight: compact ? 50 : 66, padding: stacked ? 4 : compact ? 5 : 9,
      borderWidth: 2, borderBottomWidth: 3, borderRadius: 2,
      borderColor: active ? packColors.brass : packColors.edge,
      backgroundColor: selected ? '#825535' : packColors.leatherDark,
      opacity: pressed ? 0.84 : hovered ? 0.95 : 1,
      flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: stacked ? 3 : compact ? 5 : 9 }]}>
    <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 2, height: 1, backgroundColor: active ? packColors.brass : packColors.leatherLight }} />
    <View style={{ width: compact ? 22 : 34, height: stacked ? 20 : compact ? 28 : 38, alignItems: 'center', justifyContent: 'center' }}>
      {Stitch ? <Stitch id={stitch} s={stacked?22:compact?24:32}/> : spriteKey ? <PixelSprite spriteKey={spriteKey} size={stacked ? 22 : compact ? 26 : 34} />
        : <InterfaceGlyph name={icon} color={active ? tokens.accent : tokens.textOnDarkDim} size={stacked ? 19 : compact ? 21 : 26} />}
    </View>
    <View style={{ flex: stacked ? undefined : 1, minWidth: 0 }}>
      <PixelText color={tokens.textOnDark} size="tiny" align={stacked ? 'center' : 'left'} style={{ fontSize: compact ? 11 : 14, lineHeight: compact ? 14 : 18, fontWeight: '800' }}>
        {compact ? shortLabel || label : label}
      </PixelText>
      {!compact ? <PixelText color={tokens.textOnDarkDim} size="tiny" style={{ marginTop: 3, fontSize: 11 }}>{sublabel}</PixelText> : null}
    </View>
    {selected && <View pointerEvents="none" style={{ position:'absolute', left:2, right:2, top:3, bottom:2, borderWidth:1, borderStyle:'dashed', borderColor:packColors.stitch, opacity:0.8 }}/>}
    {selected && !compact ? <View style={{ width: 4, height: 20, backgroundColor: tokens.accent }} /> : null}
  </Pressable>;
}

export function BackpackSectionTitle({ title, subtitle, count, compact = false }) {
  return <View style={{ marginBottom: compact ? 8 : 12, borderBottomWidth: 1, borderBottomColor: packColors.brassDark, paddingBottom: compact ? 6 : 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <PixelText size="heading" color={tokens.accent} style={{ fontSize: compact ? 19 : 23, lineHeight: compact ? 24 : 29, flex: 1 }}>{title}</PixelText>
      {count ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ textAlign: 'right' }}>{count}</PixelText> : null}
    </View>
    {subtitle && !compact ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 3 }}>{subtitle}</PixelText> : null}
  </View>;
}

export function BackpackWell({ title, note, children, style }) {
  return <TextSurfaceContext.Provider value="ink">
    <View style={[{ backgroundColor: packColors.well, borderWidth: 2, borderColor: packColors.edge,
      borderTopColor: packColors.brassDark, padding: 8 }, style]}>
      {title ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, gap: 6 }}>
        <PixelText size="tiny" color={tokens.accent} style={{ fontWeight: '800', letterSpacing: 0.5 }}>{title}</PixelText>
        {note ? <PixelText size="tiny" color={tokens.textOnDarkDim}>{note}</PixelText> : null}
      </View> : null}
      {children}
    </View>
  </TextSurfaceContext.Provider>;
}

export function EmptyInventorySlot() {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ aspectRatio: 1, borderWidth: 2, borderTopColor: '#0F0C0A', borderLeftColor: '#0F0C0A',
      borderRightColor: '#63472C', borderBottomColor: '#63472C', backgroundColor: '#201B16' }}>
    <View style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1, borderColor: '#382A1D' }} />
  </View>;
}
