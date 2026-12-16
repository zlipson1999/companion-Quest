import {pixelFinish} from '../data/artDirection';
// Vegetation and paths are authored together in nearby native-size terrain
// planes. Only the ground at their shared edges blends; no encounter threshold
// places a second grass picture over the trail or changes its scenery.
import React, { memo, useId, useMemo } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Defs, Image as SvgImage, LinearGradient, Mask, Rect, Stop } from 'react-native-svg';
import { trailMapArtFor } from '../data/trailMaps';
import { trailSectionArtFor } from '../data/trailSectionArt';
import { visibleTrailSections } from '../data/trailSections';

const pixelStyle = pixelFinish(Platform.OS);

function TrailLandscapeSection({ section, layout, frame }) {
  const id = 'trail-join-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const routeId=layout.routeId;
  // The mask and image never change with the camera. Only their shared
  // viewport advances each frame.
  const painting=useMemo(()=>{
    const art = section.kind === 'terminal' ? trailMapArtFor(section.group) : trailSectionArtFor(section.group, routeId, section.id);
    return <>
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
    {Platform.OS === 'web' && (section.id.startsWith('entry-') || (routeId === 'maple' && section.group === 'forest' && section.id === 'middle-2')) ?
      <g transform={section.mirror ? 'translate(1024 0) scale(-1 1)' : undefined}><PoolSurface/></g> : null}
    </>;
  },[routeId,id,section]);
  return <Svg testID={'trail-landscape-section-' + section.id}
    width={section.width * layout.scaleX} height={section.height * layout.scaleY}
    viewBox={`0 0 ${section.width} ${section.height}`} pointerEvents="none"
    style={{ position: 'absolute', left: frame.translateX + (layout.worldWidth - section.width) * layout.scaleX / 2,
      top: (section.top - frame.cameraY) * layout.scaleY }}>
    {painting}
  </Svg>;
}

export const TrailGround = memo(function TrailGround({ layout, frame }) {
  return <View testID="trail-traversable-ground" pointerEvents="none"
    style={{ position: 'absolute', left: 0, top: 0, width: layout.width, height: layout.height, overflow: 'hidden' }}>
    {visibleTrailSections(layout, frame).map((section) =>
      <TrailLandscapeSection key={section.id} section={section} layout={layout} frame={frame} />)}
  </View>;
});

// These coordinates are on the water surface in the Maple painting. The
// movement happens entirely inside its SVG, independent of travel frames.
const poolMotion = `
@media (prefers-reduced-motion:no-preference) {
 @keyframes cq-falls {from{stroke-dashoffset:22}to{stroke-dashoffset:0}}
 @keyframes cq-pool {0%,100%{opacity:.15}50%{opacity:.72;transform:translateX(3px)}}
 @keyframes cq-dace {0%,75%,81%,100%{opacity:0}76%{opacity:.9;transform:translate(0,0) rotate(-24deg)}
  78%{opacity:.95;transform:translate(9px,-10px) rotate(0deg)}80%{opacity:.8;transform:translate(19px,0) rotate(34deg)}}
 @keyframes cq-rings {0%,79%,100%{opacity:0;transform:scale(.28)}81%{opacity:.8;transform:scale(.36)}
  95%{opacity:0;transform:scale(1.12)}}
 .cq-falls {animation:cq-falls .78s linear infinite}
 .cq-glint {animation:cq-pool 3.6s ease-in-out infinite}
 .cq-dace {animation:cq-dace 9s linear infinite;transform-origin:578px 650px}
 .cq-rings {animation:cq-rings 9s ease-out infinite;transform-origin:597px 650px}
}`;
const PoolSurface=memo(function PoolSurface(){
  return <g pointerEvents="none" aria-hidden="true">
    <style>{poolMotion}</style>
    <path className="cq-falls" d="M649 536l-3 14 -3 11M657 536l-5 19M624 571l-5 14 -3 22M638 572l-6 15 -3 21M644 575l-6 30"
      stroke="#d8ffff" strokeWidth="2" strokeDasharray="5 17" opacity=".59" fill="none"/>
    <path className="cq-glint" d="M568 620h13m3 2h9m8 3h21m-69 28h12m85-20h12m-60 28h9m-43 15h16M574 635h13"
      fill="none" stroke="#ddffff" opacity=".2" strokeWidth="1.7"/>
    <g className="cq-dace" opacity="0"><path fill="#214844" d="M569 646l5 2q8-5 13 2q-4 5-13 1l-5 3z"/>
      <path fill="#b2e3d8" d="M575 650q6 3 11 0q-5 5-11 0"/></g>
    <g className="cq-rings" stroke="#c6fdfa" strokeWidth="1.3" fill="none" opacity="0">
      <ellipse cx="597" cy="650" rx="20" ry="6"/><ellipse cx="597" cy="650" rx="12" ry="3"/>
    </g>
  </g>;
});
