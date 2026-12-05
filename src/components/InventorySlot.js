// A physical bag slot: the picture, quantity and selection are readable before
// opening its details. Choosing a slot never consumes or equips its contents.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import PixelSprite from './PixelSprite';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';
import { tokens, scale } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';

export default function InventorySlot({ label, sublabel, spriteKey, spritePalette, icon, quantity, status, selected = false, compact = false, faded = false, onPress }) {
  const [focused, setFocused] = useState(false);
  const active = selected || focused;
  return <Pressable onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    accessibilityRole="button" accessibilityState={{ selected }}
    accessibilityLabel={[label, quantity != null ? `${quantity} carried` : null, status, sublabel].filter(Boolean).join('. ')}
    style={({ pressed, hovered }) => [{ minHeight: scale.touchMin, padding: compact ? 5 : 8, borderWidth: 2, borderRadius: 2,
      borderColor: active ? tokens.accent : tokens.frame, backgroundColor: active ? tokens.surfaceTop : tokens.surfaceSunken,
      borderBottomWidth: compact ? 3 : 4, ...(compact ? { aspectRatio: 1 } : {}), opacity: pressed ? 0.88 : hovered ? 0.96 : 1 }]}>
    <TextSurfaceContext.Provider value="ink">
      <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1,
        borderColor: active ? tokens.frameLight : tokens.lineStrong }} />
      <View style={[{ height: 68, alignItems: 'center', justifyContent: 'center' }, compact ? { height: '100%', paddingBottom: 2 } : null]}>
        {spriteKey ? <PixelSprite spriteKey={spriteKey} palette={spritePalette} size={compact ? 54 : 52} style={faded ? { opacity: 0.2 } : null} />
          : <InterfaceGlyph name={icon || 'bag'} size={34} color={tokens.accent} />}
        {quantity != null ? <View style={{ position: 'absolute', right: compact ? -2 : 0, bottom: compact ? -2 : 0, minWidth: 22,
          paddingHorizontal: 4, paddingVertical: 1, backgroundColor: tokens.surfaceRaised, borderWidth: 1, borderColor: tokens.frameLight }}>
          <PixelText size="tiny" color={tokens.textOnDark} align="center" style={{ fontWeight: '800' }}>{quantity}</PixelText>
        </View> : null}
      </View>
      {!compact ? <PixelText size="small" color={tokens.textOnDark} align="center" style={{ marginTop: 6, fontWeight: '700', minHeight: 36 }}>{label}</PixelText> : null}
      {sublabel && !compact ? <PixelText size="tiny" color={tokens.textOnDarkDim} align="center" style={{ marginTop: 3 }}>{sublabel}</PixelText> : null}
      {status ? <View style={compact ? { position: 'absolute', top: 2, left: 2, right: 2, alignItems: 'center' } : null}>
        <PixelText size="tiny" color={tokens.accent} align="center" style={{ marginTop: compact ? 0 : 3, fontSize: compact ? 9 : 12, lineHeight: compact ? 12 : 17, fontWeight: '800', backgroundColor: compact ? tokens.surfaceRaised : undefined }}>{status}</PixelText>
      </View> : null}
      {selected ? <View style={{ position: 'absolute', left: compact ? 3 : 8, top: compact ? 3 : 8, width: 4, height: 4, backgroundColor: tokens.accent }} /> : null}
    </TextSurfaceContext.Provider>
  </Pressable>;
}
