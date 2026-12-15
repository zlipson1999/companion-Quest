import {pixelFinish} from '../data/artDirection';
// Pixel material crops repeat at a world-space pitch. Their detail does not
// stretch when the room or viewport gets larger.
import React, { memo, useId } from 'react';
import { Platform, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Pattern, Rect } from 'react-native-svg';
import { GROUND_MATERIALS } from '../data/illustratedAssets';

const pixelStyle = pixelFinish(Platform.OS);

export function MaterialPattern({ id, material, pitch }) {
  const art = typeof material === 'string' ? GROUND_MATERIALS[material] : material;
  if (!art) return null;
  const [x, y, width, height] = art.frame;
  return <Pattern id={id} patternUnits="userSpaceOnUse" width={pitch} height={pitch}>
    <ClipPath id={id + '-crop'}><Rect width={pitch} height={pitch} /></ClipPath>
    <G clipPath={'url(#' + id + '-crop)'}>
      <SvgImage href={art.source} x={-x / width * pitch} y={-y / height * pitch}
        width={art.sheet[0] / width * pitch} height={art.sheet[1] / height * pitch}
        preserveAspectRatio="none" style={pixelStyle} />
    </G>
  </Pattern>;
}

const WorldSurface = memo(function WorldSurface({ material = 'grass', width, height = width, pitch = 96, opacity = 1, style }) {
  const id = 'surface-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!GROUND_MATERIALS[material] && typeof material === 'string') return null;
  if (typeof width === 'number' && width <= 0) return null;
  if (typeof height === 'number' && height <= 0) return null;
  return <View pointerEvents="none" style={[{ width, height, opacity, overflow: 'hidden' }, style]}>
    <Svg width="100%" height="100%">
      <Defs><MaterialPattern id={id} material={material} pitch={Math.max(1, pitch)} /></Defs>
      <Rect width="100%" height="100%" fill={'url(#' + id + ')'} />
    </Svg>
  </View>;
});

export default WorldSurface;
