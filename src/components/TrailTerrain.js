import {pixelFinish} from '../data/artDirection';
// Vegetation and paths are authored together in nearby native-size terrain
// planes. Only the ground at their shared edges blends; no encounter threshold
// places a second grass picture over the trail or changes its scenery.
import React, { memo, useId } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Defs, Image as SvgImage, LinearGradient, Mask, Rect, Stop } from 'react-native-svg';
import { trailMapArtFor } from '../data/trailMaps';
import { trailSectionArtFor } from '../data/trailSectionArt';
import { visibleTrailSections } from '../data/trailSections';

const pixelStyle = pixelFinish(Platform.OS);

function TrailLandscapeSection({ section, layout, frame }) {
  const id = 'trail-join-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const art = section.kind === 'terminal' ? trailMapArtFor(section.group) : trailSectionArtFor(section.group, layout.routeId, section.id);
  return <Svg testID={'trail-landscape-section-' + section.id}
    width={section.width * layout.scaleX} height={section.height * layout.scaleY}
    viewBox={`0 0 ${section.width} ${section.height}`} pointerEvents="none"
    style={{ position: 'absolute', left: frame.translateX,
      top: (section.top - frame.cameraY) * layout.scaleY }}>
    {section.blendSouth > 0 ? <Defs>
      <LinearGradient id={id + '-fade'} gradientUnits="userSpaceOnUse"
        x1={0} x2={0} y1={section.height - section.blendSouth} y2={section.height}>
        <Stop offset={0} stopColor="#fff" stopOpacity={1} />
        <Stop offset={1} stopColor="#fff" stopOpacity={0} />
      </LinearGradient>
      <Mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={section.width} height={section.height}>
        <Rect x={0} y={0} width={section.width} height={section.height} fill={'url(#' + id + '-fade)'} />
      </Mask>
    </Defs> : null}
    <SvgImage testID="trail-connected-landscape" href={art.source}
      x={0} y={0} width={section.width} height={section.height} preserveAspectRatio="none"
      transform={section.mirror ? `translate(${section.width} 0) scale(-1 1)` : undefined}
      mask={section.blendSouth > 0 ? 'url(#' + id + ')' : undefined} style={pixelStyle} />
  </Svg>;
}

export const TrailGround = memo(function TrailGround({ layout, frame }) {
  return <View testID="trail-traversable-ground" pointerEvents="none"
    style={{ position: 'absolute', left: 0, top: 0, width: layout.width, height: layout.height, overflow: 'hidden' }}>
    {visibleTrailSections(layout, frame).map((section) =>
      <TrailLandscapeSection key={section.id} section={section} layout={layout} frame={frame} />)}
  </View>;
});
