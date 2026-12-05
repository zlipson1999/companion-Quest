// A compact location plaque with the current objective immediately below.
import React from 'react';
import { View } from 'react-native';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';
import PanelFinish from './PanelFinish';
import { tokens, scale } from '../theme';

export default function ObjectiveRibbon({ place, objective, tone = 'grove', style }) {
  const accent = tone === 'ember' ? tokens.resolve : tone === 'sky' ? tokens.info : tokens.growth;
  return (
    <View accessibilityRole="header" accessibilityLabel={objective ? `${place}. Next: ${objective}` : place}
      style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: tokens.surfaceRaised,
        borderColor: tokens.frame, borderWidth: 2, borderRadius: scale.radius.panel,
        paddingVertical: 10, paddingHorizontal: 12,
        shadowColor: tokens.shadow, shadowOpacity: 0.4, shadowRadius: 0, shadowOffset: { width: 0, height: 3 } }, style]}>
      <PanelFinish material="wood" />
      <View style={{ width: 32, height: 32, borderRadius: 1, backgroundColor: tokens.surfaceSunken, borderWidth: 1, borderColor: tokens.frameLight, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
        <InterfaceGlyph name="compass" size={23} color={accent} />
      </View>
      <View style={{ flex: 1 }}>
        <PixelText size="small" color={tokens.textOnDark} style={{ fontWeight: '800', letterSpacing: 0.25 }}>{place}</PixelText>
        {objective ? <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 2 }}>{objective}</PixelText> : null}
      </View>
    </View>
  );
}
