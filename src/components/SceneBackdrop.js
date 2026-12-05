// Shared scene framing for title, world, and encounters. Atlas crops keep each
// place independent without loading a separate full-size panorama for it.
import React, { useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { sceneCoverFrame } from '../data/sceneFrame';

export default function SceneBackdrop({ art, groundY = 0.73, focusX = 0.5 }) {
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const frame = sceneCoverFrame(art, bounds, groundY, focusX);
  return (
    <View pointerEvents="none" onLayout={({ nativeEvent: { layout } }) => {
      setBounds((value) => value.width === layout.width && value.height === layout.height ? value : { width: layout.width, height: layout.height });
    }} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' }}>
      {frame ? <Image source={art.source} resizeMode="stretch" fadeDuration={0} accessible={false}
        style={[frame, Platform.OS === 'web' ? { imageRendering: 'pixelated' } : null]} /> : null}
    </View>
  );
}
