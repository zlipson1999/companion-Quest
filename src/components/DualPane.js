// A scene and its journal controls. Wide screens give the artwork its own
// canvas and keep actions within reach; phones retain the familiar vertical
// order. The action pane scrolls independently so long move/item lists never
// push their confirmation or Back button off screen.

import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { palette, tokens, scale } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';

export default function DualPane({ top, bottom, topFlex = 1, bottomFlex = 1, topStyle, bottomStyle, bottomContentStyle, style }) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 840 || (width >= 620 && width > height * 1.45);
  const panelWidth = Math.min(420, Math.max(320, width * 0.3));
  return (
    <View style={[{
      flex: 1, minHeight: 0, backgroundColor: palette.bg,
      flexDirection: wide ? 'row' : 'column',
      padding: wide ? 18 : 0, gap: wide ? 16 : 0,
    }, style]}>
      <View style={[{
        flex: wide ? 1 : topFlex, minWidth: 0,
        minHeight: wide ? 0 : Math.min(300, height * 0.4),
        overflow: 'hidden', borderRadius: wide ? scale.radius.panel : 0,
        borderWidth: wide ? 2 : 0, borderColor: tokens.frameLight,
      }, topStyle]}>{top}</View>
      <View style={[{
        ...(wide ? { width: panelWidth } : { flex: bottomFlex, minHeight: 160 }),
        minWidth: 0, overflow: 'hidden', backgroundColor: palette.windowFill,
        borderRadius: wide ? scale.radius.panel : 0, borderTopLeftRadius: scale.radius.panel, borderTopRightRadius: scale.radius.panel,
        borderWidth: 2, borderColor: tokens.frame, marginTop: wide ? 0 : -2,
      }, bottomStyle]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 3, height: 2, backgroundColor: tokens.sheetHighlight, zIndex: 2 }} />
        <TextSurfaceContext.Provider value="paper">
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[{ flexGrow: 1, paddingBottom: wide ? 0 : 10 }, bottomContentStyle]}
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
          >
            {bottom}
          </ScrollView>
        </TextSurfaceContext.Provider>
      </View>
    </View>
  );
}
