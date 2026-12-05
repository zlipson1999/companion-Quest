// Safe-area container. Worlds use the full canvas; journal screens can request
// a reading width without shrinking the world's coordinate system.
import React from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { palette, tokens } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';
import WorldSurface from './WorldSurface';

export default function Screen({ children, style, padTop = true, maxWidth }) {
  const androidPad = Platform.OS === 'android' && padTop ? StatusBar.currentHeight || 24 : 0;
  return (
    <TextSurfaceContext.Provider value="ink">
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.bg }}>
      <WorldSurface material="fabric" width="100%" height="100%" pitch={192} opacity={0.035} style={StyleSheet.absoluteFillObject} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '35%', backgroundColor: tokens.surfaceRaised, opacity: 0.22 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: tokens.frameLight, opacity: 0.4 }} />
      <View style={[{ flex: 1, width: '100%', paddingTop: androidPad },
        maxWidth ? { maxWidth, alignSelf: 'center' } : null, style]}>{children}</View>
    </SafeAreaView>
    </TextSurfaceContext.Provider>
  );
}
