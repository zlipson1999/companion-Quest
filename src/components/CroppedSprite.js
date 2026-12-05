// Tight alpha-aware crops and one scale across animation frames keep the feet
// planted. Source PNGs remain intact; the renderer clips each frame at runtime.
import React from 'react';
import { Animated, Image, Platform, View } from 'react-native';

// Keep the authored square clusters crisp when the full-room view scales an
// actor down. Native images retain their normal platform sampling behavior.
const pixelSampling = Platform.OS === 'web' ? { imageRendering: 'pixelated' } : null;

export default function CroppedSprite({ art, size, flash, onError, tintColor }) {
  const [x, y, width, height] = art.frame;
  const targetHeight = size * art.aspect;
  const extent = art.extent || [width, height];
  const scale = Math.min(size / extent[0], targetHeight / extent[1]);
  const cropWidth = width * scale;
  const cropHeight = height * scale;
  const imageStyle = {
    position: 'absolute', width: art.sheet[0] * scale, height: art.sheet[1] * scale,
    left: -x * scale, top: -y * scale,
  };
  return (
    <View pointerEvents="none" style={{ width: size, height: targetHeight, alignItems: 'center', justifyContent: art.anchor === 'center' ? 'center' : 'flex-end', transform: [{ scaleX: art.mirror ? -1 : 1 }] }}>
      <View style={{ width: cropWidth, height: cropHeight, overflow: 'hidden' }}>
        <Image source={art.source} resizeMode="stretch" fadeDuration={0} onError={onError} style={[imageStyle, pixelSampling, tintColor ? { tintColor } : null]} />
        {flash ? <Animated.Image source={art.source} resizeMode="stretch" fadeDuration={0} tintColor="#fff" style={[imageStyle, pixelSampling, { opacity: flash }]} /> : null}
      </View>
    </View>
  );
}
