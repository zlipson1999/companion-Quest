import React from 'react';
import { Image, Platform, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { clothingArtFor } from '../data/clothingArt';
import { packColors as p } from '../theme/packColors';

export function CarriedPack({ facing, width, height }) {
  const profile = facing === 'left' || facing === 'right';
  return <Svg testID="character-backpack" width={width} height={height} viewBox="0 0 32 48"
    style={{ position: 'absolute', left: 0, top: 0 }}>
    {facing === 'up' ? <G>
      <Path d="M13 23V21H19V23" fill="none" stroke={p.edge} strokeWidth="2" />
      <Path d="M8 25H10V37H8ZM22 25H24V37H22Z" fill={p.leatherDark} />
      <Path d="M11 23H21V24H23V37H21V39H10V37H9V25H11Z" fill={p.edge} />
      <Rect x="10" y="25" width="12" height="12" fill={p.leather} />
      <Rect x="11" y="24" width="10" height="6" fill={p.leatherLight} />
      <Path d="M11 29H21V31H11Z" fill={p.leatherDark} />
      <Path d="M13 32H20V36H12V33H13Z" fill={p.leatherDark} />
      <Rect x="13" y="32" width="6" height="3" fill={p.leatherLight} />
      <Rect x="15" y="27" width="3" height="5" fill={p.brassDark} />
      <Rect x="15" y="28" width="3" height="2" fill={p.brass} />
      <Path d="M11 26V28M21 32V35" stroke={p.stitch} strokeWidth="0.7" />
    </G> : profile ? <G transform={facing === 'right' ? 'translate(32 0) scale(-1 1)' : undefined}>
      <Path d="M20 24H25V26H27V36H25V38H21V36H20Z" fill={p.edge} />
      <Rect x="21" y="26" width="5" height="10" fill={p.leather} />
      <Rect x="21" y="25" width="4" height="5" fill={p.leatherLight} />
      <Rect x="24" y="31" width="2" height="4" fill={p.leatherDark} />
      <Path d="M18 25H20V33H18ZM17 33H20V35H17Z" fill={p.leatherDark} />
      <Rect x="18" y="28" width="2" height="2" fill={p.brass} />
    </G> : <G>
      <Path d="M9 24H11V32H12V35H10V33H9ZM21 24H23V33H22V35H20V32H21Z" fill={p.edge} />
      <Path d="M10 24H11V32H10ZM21 24H22V32H21Z" fill={p.leatherLight} />
      <Rect x="10" y="29" width="2" height="2" fill={p.brass} />
      <Rect x="20" y="29" width="2" height="2" fill={p.brass} />
    </G>}
  </Svg>;
}

export default function CharacterWearables({ art, size, outfit, backpack }) {
  if (art.kind !== 'person') return null;
  const [,, frameWidth, frameHeight] = art.frame;
  const extent = art.extent || [frameWidth, frameHeight];
  const targetHeight = size * art.aspect;
  const scale = Math.min(size / extent[0], targetHeight / extent[1]);
  const width = frameWidth * scale;
  const height = frameHeight * scale;
  const facing = art.direction || 'down';
  const garment = clothingArtFor(outfit, facing);
  const profile = facing === 'left' || facing === 'right';
  // These anchors belong to the cropped BODY, not the atlas cell. They follow
  // its actual standing/stride pose so clothes never float during a footstep.
  const top = height * (art.pose ? 0.485 : 0.49);
  const clothWidth = width * (profile ? 0.61 : 0.82);
  const clothHeight = height * 0.285;
  const clothLeft = width * (profile ? (facing === 'left' ? 0.22 : 0.17) : 0.09);
  return <View testID="character-wearables" pointerEvents="none" style={{ position: 'absolute',
    width, height, left: (size - width) / 2, top: targetHeight - height }}>
    {garment ? <View testID="character-clothing" style={{ position: 'absolute', left: clothLeft, top,
      width: clothWidth, height: clothHeight, overflow: 'hidden' }}>
      <Image source={garment.source} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute',
        left: -garment.frame[0] * clothWidth / garment.frame[2], top: -garment.frame[1] * clothHeight / garment.frame[3],
        width: garment.sheet[0] * clothWidth / garment.frame[2], height: garment.sheet[1] * clothHeight / garment.frame[3],
        ...(Platform.OS === 'web' ? { imageRendering: 'pixelated' } : {}) }} />
    </View> : null}
    {backpack ? <CarriedPack facing={facing} width={width} height={height} /> : null}
  </View>;
}
