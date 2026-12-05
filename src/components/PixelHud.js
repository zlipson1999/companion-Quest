import React from 'react';
import { View } from 'react-native';
import InterfaceGlyph from './InterfaceGlyph';
import PanelFinish from './PanelFinish';
import PixelButton from './PixelButton';
import PixelText from './PixelText';
import TextSurfaceContext from '../theme/TextSurfaceContext';
import { packColors } from '../theme/packColors';
import { scale, tokens } from '../theme';

export function HudPanel({ children, style, textured = false, ...props }) {
  return <TextSurfaceContext.Provider value="ink">
    <View {...props} style={[{
      backgroundColor: tokens.surface, borderColor: packColors.brassDark,
      borderWidth: 2, borderRadius: scale.radius.panel, overflow: 'hidden',
    }, style]}>
      <PanelFinish material="wood" texture={textured} />
      {children}
    </View>
  </TextSurfaceContext.Provider>;
}

export function HudButton({ label, caption, icon, onPress, disabled, style }) {
  return <PixelButton label={label} tone="dark" size="small" onPress={onPress} disabled={disabled}
    style={[{ minWidth: scale.touchMin, height: scale.touchMin, paddingHorizontal: caption ? 9 : 8,
      paddingVertical: 0, backgroundColor: packColors.leatherDark }, style]}>
    <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {icon ? <InterfaceGlyph name={icon} size={19} color={tokens.accent} /> : null}
      {caption ? <PixelText size="tiny" color={tokens.textOnDark} style={{ fontWeight: '800' }}>{caption}</PixelText> : null}
    </View>
  </PixelButton>;
}
