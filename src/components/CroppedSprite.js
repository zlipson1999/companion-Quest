import {pixelFinish} from '../data/artDirection';
// Tight alpha-aware crops and one scale across animation frames keep the feet
// planted. Source PNGs remain intact; the renderer clips each frame at runtime.
import React, { useId } from 'react';
import Svg, { ClipPath, Defs, Image as Atlas, Polygon } from 'react-native-svg';
import { Animated, Image, Platform, View } from 'react-native';

// Keep the authored square clusters crisp when the full-room view scales an
// actor down. Native images retain their normal platform sampling behavior.
const density=Platform.OS==='web'&&typeof window!=='undefined'?Math.max(1,window.devicePixelRatio||1):1;
const snap=point=>Math.round(point*density)/density;
const pixelSampling = pixelFinish(Platform.OS);

export default function CroppedSprite({ art, size, flash, onError, tintColor }) {
  const uid = 'crop' + useId().replace(/[^a-zA-Z0-9]/g, '');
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
  // During a walk only the crop changes. Keep a single image mounted and
  // constrain repaints to the visible frame instead of the full atlas.
  if (Platform.OS === 'web' && !flash && !tintColor && (art.kind === 'person' || art.kind === 'companion')) {
    const uri = typeof art.source === 'string' ? art.source : art.source?.uri;
    if (typeof uri === 'string' && uri) {
      return (
        <div aria-hidden="true" style={{
          position: 'relative', width: size, height: targetHeight, flexShrink: 0, pointerEvents: 'none',
        }}>
          <div style={{
            position: 'absolute', overflow: 'hidden', contain: 'layout paint',
            clipPath: art.clipPath, width: cropWidth, height: cropHeight, left: snap((size - cropWidth) / 2),
            top: snap((targetHeight - cropHeight) * (art.anchor === 'center' ? 0.5 : 1)),
            transform: art.mirror ? 'scaleX(-1)' : undefined,
          }}>
            <img src={uri} alt="" draggable={false} onError={onError}
              style={{ ...imageStyle, ...pixelSampling, display: 'block', maxWidth: 'none', maxHeight: 'none' }} />
          </div>
        </div>
      );
    }
  }
  if (Platform.OS !== 'web' && art.outline && !tintColor) {
    return <View pointerEvents="none" style={{width:size,height:targetHeight,alignItems:'center',justifyContent:'flex-end',transform:[{scaleX:art.mirror?-1:1}]}}>
      <Svg width={cropWidth} height={cropHeight} viewBox={'0 0 '+width+' '+height}>
        <Defs><ClipPath id={uid}><Polygon points={art.outline.map(p=>p.join(',')).join(' ')} clipRule="evenodd"/></ClipPath></Defs>
        <Atlas href={art.source} x={-x} y={-y} width={art.sheet[0]} height={art.sheet[1]} clipPath={'url(#'+uid+')'}/>
      </Svg>
    </View>;
  }
  return (
    <View pointerEvents="none" style={{ width: size, height: targetHeight, alignItems: 'center', justifyContent: art.anchor === 'center' ? 'center' : 'flex-end', transform: [{ scaleX: art.mirror ? -1 : 1 }] }}>
      <View style={{ width: cropWidth, height: cropHeight, overflow: 'hidden', ...(Platform.OS === 'web' && art.clipPath ? {clipPath: art.clipPath} : {}) }}>
        <Image source={art.source} resizeMode="stretch" fadeDuration={0} onError={onError} style={[imageStyle, pixelSampling, tintColor ? { tintColor } : null]} />
        {flash ? <Animated.Image source={art.source} resizeMode="stretch" fadeDuration={0} tintColor="#fff" style={[imageStyle, pixelSampling, { opacity: flash }]} /> : null}
      </View>
    </View>
  );
}
