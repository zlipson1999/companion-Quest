// Keep the route's scenery rectangle unchanged when its Keeper challenge opens.
import React, { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { trailBattleViewport } from '../data/trailBattleViewport';
import TextSurfaceContext from '../theme/TextSurfaceContext';
import { tokens } from '../theme';
import PixelText from './PixelText';
import { HudPanel } from './PixelHud';

export default function TrailBattlePane({ captured, top, bottom }) {
  const windowSize = useWindowDimensions();
  const [bounds, setBounds] = useState({ width: captured?.frameWidth || windowSize.width,
    height: captured?.frameHeight || windowSize.height });
  const layout = trailBattleViewport(bounds.width, bounds.height, captured);
  const wide = bounds.width >= 900 || layout.landscape;
  return <View testID="trail-battle-continuity-frame"
    style={{ flex: 1, minHeight: 0, flexDirection: layout.landscape ? 'row' : 'column', backgroundColor: tokens.surface }}
    onLayout={(event) => {
      const { width, height } = event.nativeEvent.layout;
      if (width > 0 && height > 0) setBounds((current) => current.width === width && current.height === height ? current : { width, height });
    }}>
    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <HudPanel testID="trail-battle-preserved-header" textured style={{ height: layout.headerHeight,
        justifyContent: 'center', paddingHorizontal: layout.landscape ? 8 : wide ? 16 : 8 }}>
        {!layout.landscape ? <PixelText size="tiny" color={tokens.accent}
          style={{ fontSize: 10, letterSpacing: 1.8, fontWeight: '700' }}>{captured?.region?.toUpperCase() || 'TRAIL CLEARING'}</PixelText> : null}
        <PixelText size="heading" color={tokens.textOnDark} numberOfLines={1}
          style={{ marginTop: layout.landscape ? 0 : 2, fontSize: layout.landscape ? 20 : wide ? 27 : 23 }}>{captured?.name || 'Trail clearing'}</PixelText>
        {!layout.landscape ? <PixelText size="tiny" color={tokens.textOnDarkDim}
          style={{ marginTop: 3 }}>{captured?.progressLabel || 'At the trail end'}</PixelText> : null}
      </HudPanel>
      <View testID="trail-battle-preserved-viewport" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>{top}</View>
    </View>
    <View testID="trail-battle-journal" style={{ width: layout.actionWidth,
      ...(layout.landscape ? { flexShrink: 0 } : { height: layout.actionHeight }),
      backgroundColor: tokens.sheet, borderTopWidth: layout.landscape ? 0 : 1,
      borderLeftWidth: layout.landscape ? 1 : 0, borderColor: tokens.frameLight, minHeight: 0 }}>
      <TextSurfaceContext.Provider value="paper">
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }}
          showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">{bottom}</ScrollView>
      </TextSurfaceContext.Provider>
    </View>
  </View>;
}
