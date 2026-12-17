import VillageFacade from './VillageFacade';
import {pixelFinish} from '../data/artDirection';
// The authored grid is still the world. This layer paints it with continuous
// surfaces and full-resolution objects; navigation, collisions and triggers
// remain in maps.js and the screen that owns the player.

import TrailManualMark from './TrailManualMark';
import CardioMachineParts from './CardioMachineParts';
import {VenueFeatureProp} from './VenueFeature';
import React, { memo, useEffect, useId, useMemo, useRef } from 'react';
import { Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import WorldMaterial, { MaterialPattern } from './WorldSurface';
export { default as WorldMaterial } from './WorldSurface';
import {
  ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES, illustratedObjects,
} from '../data/illustratedAssets';
import { TRAIL_SCENE_GROUPS } from '../data/sceneArt';
import { trailTheme } from '../data/trailWorld';
import { WORLD_WALL_BOARDS, worldBuildingLayouts, worldObjectFootprint, worldObjectHash, worldObjectRect, worldWallRuns } from '../data/worldFrame';
import { worldDepthIndex, worldFurnishingSegments, worldOcclusionOpacity as occlusionOpacity, worldSpriteInkBounds, worldSpritePlacement } from '../data/worldDepth';
import useReducedMotion from '../state/useReducedMotion';

const fill = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 };
const PATH_CODES = new Set(['#', 'D', 'd', 'G', 'X', '$']);
const pixelArtStyle = pixelFinish(Platform.OS);
const LANE_SPRITES = {
  flowers: 'laneWildflowers', tallGrass: 'laneReeds', signpost: 'laneSign', lantern: 'laneLantern',
  mailbox: 'laneMailbox', fence: 'laneFence', trailGate: 'laneTrailGate', wellnessBoard: 'laneWellnessBoard',
  pondTapEast: 'laneTap', stretchRail: 'laneStretchRail', pondBenchWest: 'lanePondBench',
  gardenBenchNorth: 'laneGardenBench', fountain: 'laneFountain', rocks: 'laneRocks',
  gardenHerbs: 'laneHerbBed', gardenFlowers: 'laneFlowerBed', gardenTrellis: 'laneTrellis',
};

// World-space positions around the pond banks, garden fence and building fronts.
// Low plantings sit below the walkable layer and do not occupy grid cells.
const LANE_PLANTINGS = [
  ['laneFernClump', 7.3, 3.1, 1.6], ['laneGroundcover', 13.3, 3.4, 1.65],
  ['laneFernClump', 1.65, 8.6, 1.65], ['laneBlossoms', 2.05, 10.35, 1.3],
  ['laneGroundcover', 8.5, 10.7, .84], ['laneMarigolds', 8.6, 10.67, 0.65],
  ['laneFernClump', 13.25, 10.65, 1.55], ['laneGroundcover', 19.4, 10.65, 1.76],
  ['laneMarigolds', 19.55, 10.86, 1.06], ['laneFernClump', 21.55, 10.99, 1.42],
  ['laneCattails', 3.35, 15.55, 1.37], ['laneCattails', 2.45, 17.2, 1.34],
  ['laneLilies', 4.35, 17.04, 1.06], ['laneLilies', 5.45, 19.35, 0.78],
  ['laneCattails', 2.85, 19.7, 1.35], ['laneCattails', 4.25, 20.8, 1.23],
  ['laneGroundcover', 2.5, 20.7, 1.68], ['laneBlossoms', 6.5, 15.85, 1.12],
  ['laneFernClump', 13.55, 14.95, 1.72], ['laneMarigolds', 15.65, 14.9, 1.18],
  ['laneGroundcover', 20.35, 14.85, 1.86], ['laneBlossoms', 20.1, 15.55, 1.37],
  ['laneFernClump', 13.7, 18.45, 1.56], ['laneMarigolds', 14.6, 19.6, 1.13],
  ['laneGroundcover', 20.24, 19.95, 1.58], ['laneBlossoms', 21.45, 20.9, 1.24],
  ['laneFernClump', 6.15, 26.25, 1.8], ['laneGroundcover', 6.93, 26.63, 1.55],
  ['laneMarigolds', 12.45, 26.8, 1.03], ['laneGroundcover', 21.2, 26.78, 1.69],
  ['laneBlossoms', 21.92, 26.84, .93],
];

// A narrow herb border outside the greenhouse, a work yard around the
// mill and low flowers at the public hall. No planting crosses a sill.
const EAST_BORDERS=[
  ['laneGroundcover',25.47,6.97,1.38],['laneMarigolds',26.22,7.03,1.08],
  ['laneFernClump',31.7,7.56,1.29],['laneBlossoms',30.93,7.21,1.08],
  ['laneGroundcover',25.63,14.6,1.22],['laneFernClump',31.76,14.82,1.32],
  ['laneGroundcover',25.62,23.8,1.06],['laneMarigolds',31.81,24.49,1.04],
  ['laneFernClump',25.25,31.88,1.47],['laneBlossoms',31.73,32.27,1.4],
  ['laneMarigolds',27.45,34.64,1.32],['laneBlossoms',26.43,34.35,1.08],
  ['laneGroundcover',4.68,30.87,1.19],['laneFernClump',1.17,30.67,1.14],
  ['laneGroundcover',6.56,33.99,1.3],['laneFernClump',14.35,33.93,1.1],
];
const OPEN_LANE_PLANTINGS=[...LANE_PLANTINGS,...EAST_BORDERS];

const LANE_FOOTPATHS = [
  [[9.25, 20.55], [8.46, 20.55], [7.59, 19.63], [7.55, 17.05], [7.67, 16.05], [8.21, 15.62], [9.28, 15.62]],
  // Worn ground follows the walk to the seats. Use the same loam as the
  // main paths instead of an isolated rectangle of street cobbles.
  [[7.58,17.55],[8.37,17.53]],
  [[16.57,19.25],[17.46,19.28],[18.54,19.32]],
  [[17.98, 12.40], [17.98, 14.68], [17.55, 15.58], [17.48, 16.22]],
  [[11.67, 16.93], [12.77, 16.91], [13.82, 16.55], [15.52, 16.58], [16.82, 16.7]],
  [[11.73, 23.55], [13.12, 23.49], [14.17, 22.42], [15.64, 21.54], [16.82, 20.76], [16.56, 19.58], [16.58, 18.72], [17.48, 17.79], [17.48, 16.84]],
];

const hash = worldObjectHash;
const codeAt = (map, x, y) => ((map.grid[y] || '')[x] || '');

// One crop of one shared texture. Most sheets use equal cells; explicit authored
// crop windows preserve complete silhouettes where a sheet's rows differ.
export const IllustratedSprite = memo(function IllustratedSprite({ name, width, height = width, style, opacity = 1, align = 'center' }) {
  const frame = ILLUSTRATED_SPRITES[name];
  if (!frame) return null;
  const atlas = ILLUSTRATED_ATLASES[frame.atlas];
  const info = typeof Image.resolveAssetSource === 'function' ? Image.resolveAssetSource(atlas.source) : null;
  const sourceWidth = (info && info.width) || atlas.width || 1024;
  const sourceHeight = (info && info.height) || atlas.height || 1024;
  const placement = worldSpritePlacement(frame, { ...atlas, width: sourceWidth, height: sourceHeight }, width, height, align);
  if (!placement) return null;
  // A cell is small compared with its full atlas. Paint only this rectangle
  // on the web, keeping the same scale and offsets as the native image crop.
  // Both the exported game and the self-contained blob build use these URIs.
  const uri = typeof atlas.source === 'string' ? atlas.source : atlas.source?.uri || info?.uri;
  const { cell, image } = placement;
  return (
    <View pointerEvents="none" style={[{ width, height, overflow: 'hidden', opacity }, style]}>
      {Platform.OS === 'web' && typeof uri === 'string' && uri ? (
        <div aria-hidden="true" style={{ ...cell, ...pixelArtStyle, pointerEvents:'none',
          backgroundImage:'url(' + JSON.stringify(uri) + ')', backgroundRepeat:'no-repeat',
          backgroundSize:image.width + 'px ' + image.height + 'px',
          backgroundPosition:image.left + 'px ' + image.top + 'px' }} />
      ) : (
        <View style={cell}>
          <Image source={atlas.source} resizeMode="stretch" fadeDuration={0} accessible={false} style={[image, pixelArtStyle]} />
        </View>
      )}
    </View>
  );
});

function terrainFor(map) {
  if (map.streetSurface) return map.streetSurface;
  if (map.id === 'home') return { indoor: true, base: '#936236', line: '#503920' };
  if (map.id === 'gym') return { indoor: true, base: '#55514C', line: '#292B29' };
  if (map.id === 'hub') return { base: '#6B7951', material: 'laneGrass', path: '#A69A87', water: '#476A65' };
  const group = TRAIL_SCENE_GROUPS[map.id.replace(/^route_/, '')] || 'forest';
  const theme = trailTheme(group);
  return { base: theme.ground, material: theme.groundTexture, path: theme.path,
    water: '#238A91', shore: '#8A9468' };
}

// Merge floor cells into one path per material. Only exposed sides receive an
// outline, so neither paths nor water show a seam around every navigation tile.
function surfaceShape(map, codes, s) {
  const cells = [];
  const edges = [];
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    if (!codes.has(code)) return;
    const l = x * s; const t = y * s; const r = (x + 1) * s; const b = (y + 1) * s;
    cells.push(`M${l},${t}H${r}V${b}H${l}Z`);
    if (!codes.has(codeAt(map, x, y - 1))) edges.push(`M${l},${t}H${r}`);
    if (!codes.has(codeAt(map, x, y + 1))) edges.push(`M${l},${b}H${r}`);
    if (!codes.has(codeAt(map, x - 1, y))) edges.push(`M${l},${t}V${b}`);
    if (!codes.has(codeAt(map, x + 1, y))) edges.push(`M${r},${t}V${b}`);
  }));
  return { fill: cells.join(''), edge: edges.join('') };
}

// The entire lane can have dozens of swaying plants. Give the browser two
// reusable compositor animations instead of one JS frame loop per plant.
const windFrames = Platform.OS === 'web' && StyleSheet?.create({
  tree: { animationKeyframes:{ '0%':{transform:'rotate(0deg)'}, '100%':{transform:'rotate(1.7deg)'} } },
  plant: { animationKeyframes:{ '0%':{transform:'rotate(0deg)'}, '100%':{transform:'rotate(3deg)'} } },
  ripple: { animationKeyframes:{ '0%':{opacity:0,transform:'scale(.45)'},
    '36%':{opacity:.55}, '100%':{opacity:0,transform:'scale(1.04)'} } },
});
const repeat = { animationIterationCount:'infinite', animationTimingFunction:'ease-in-out' };

// Slow wind moves the crown around a fixed root without deforming the
// original texture. Neighbouring plants catch the breeze at offset times.
let windObserver;
function useVisibleBreeze(enabled) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof IntersectionObserver === 'undefined') return undefined;
    // Observe the clipped map viewport, independent of zoom or camera offset.
    // Only the decoration pauses. Routes and story timing keep running.
    if (!windObserver) windObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
      }
    });
    windObserver.observe(el);
    return () => { windObserver.unobserve(el); el.style.animationPlayState = ''; };
  }, [enabled]);
  return ref;
}

const Breeze = memo(function Breeze({ name, width, height, style, delay = 0 }) {
  const phase = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const visibility = useVisibleBreeze(!!windFrames && !reduced);
  useEffect(() => {
    if (reduced || windFrames) return undefined;
    const sway = (v) => Animated.timing(phase, { toValue:v, duration:1900+delay, useNativeDriver:Platform.OS !== 'web', isInteraction:false });
    const breeze = Animated.loop(Animated.sequence([sway(1),sway(0)]));
    breeze.start();
    return () => { breeze.stop(); phase.setValue(0); };
  }, [phase, reduced, delay]);
  if (windFrames) return <View ref={visibility} pointerEvents="none" style={[style, { width, height, transformOrigin:'bottom center' },
    !reduced && (name==='laneBroadleaf' || name==='lanePine' ? windFrames.tree : windFrames.plant),
    !reduced && { ...repeat, animationDuration:(1900 + delay)+'ms', animationDirection:'alternate' }]}>
    <IllustratedSprite name={name} width={width} height={height}/>
  </View>;
  return <Animated.View pointerEvents="none" style={[style,{width,height, transformOrigin:'bottom center',
    transform:[{ rotate:phase.interpolate({inputRange:[0,1],outputRange:['0deg',name==='laneBroadleaf' || name==='lanePine' ? '1.7deg':'3deg']}) }] }]}>
    <IllustratedSprite name={name} width={width} height={height}/>
  </Animated.View>;
});

function LanePlantings({ s, wind, extended, plantings }) {
  return (plantings || (extended?OPEN_LANE_PLANTINGS:LANE_PLANTINGS)).map(([name, x, y, span]) => {
    const [, , inkWidth, inkHeight] = ILLUSTRATED_SPRITES[name].contentBounds;
    const width = span * s;
    const height = width * inkHeight / inkWidth;
    if (wind && !name.includes('Lilies') && x % 1 < .62) return <Breeze key={x+'-'+y} name={name} width={width} height={height}
      delay={Math.round((x + y) * 29) % 470} style={{ position:'absolute', left:x*s-width/2, top:y*s-height }} />;
    return <IllustratedSprite key={`${x}:${y}`} name={name} width={width} height={height}
      style={{ position: 'absolute', left: x * s - width / 2, top: y * s - height }} />;
  });
}

function OutdoorGround({ map, s, terrain, sunkist }) {
  const id = 'town-ground-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const town = map.id === 'hub';
  // The guards occupy blocked tiles on a continuous paved approach.
  const paving = town && (map.guards || map.regional) ? { ...map, grid: map.grid.slice() } : map;
  if (paving !== map) for (const { x, y } of map.guards || []) {
    const row = paving.grid[y];
    paving.grid[y] = row.slice(0, x) + '#' + row.slice(x + 1);
  }
  if(paving !== map){
    for(const item of map.furnishings)if(item.name==='parkBench'){
      const {x,y,width}=item;
      paving.grid[y]=paving.grid[y].slice(0,x)+'#'.repeat(width)+paving.grid[y].slice(x+width);
    }
  }
  // Continuous thresholds at solid doors. A bench owns only its own pad.
  if (paving !== map) for(const {door} of map.buildings){
    const row=paving.grid[door.y];
    paving.grid[door.y]=row.slice(0,door.x)+'#'+row.slice(door.x+1);
  }
  const path = surfaceShape(paving, PATH_CODES, s);
  const water = surfaceShape(map, new Set(['~']), s);
  // The scalloped outline follows the same blocked pond cells. A stone
  // lip and a wet inner edge mark the bank without adding any obstacles.
  const bank = town && sunkist && !map.regional;
  if (bank) water.edge = water.fill = 'M3.06 15.72 Q3.2 14.99 4.17 15.02 L5.52 15.06 Q6.03 15.09 6.12 15.69 L6.75 16.08 Q7.1 16.48 6.95 17.11 L6.96 18.54 Q6.85 19.04 6.26 19.12 Q5.94 19.36 5.94 19.94 Q5.29 20.94 4.57 20.98 L3.75 20.94 Q3.11 20.89 2.93 20.11 Q2 20.02 2.01 19.15 L2.09 16.85 Q2.01 16.09 2.68 16.03 Z'.replace(/[0-9.]+/g, n => String(+n * s));
  if (map.regional && !map.authoredShoreline && ['fenlight','ringhaven'].includes(map.visualId)) {
    // Trace the stepped collision shoreline through the centres of bank
    // edges. Smooth the corners without covering a walkable cell centre.
    const delta=map.visualId==='ringhaven'?2:0;
    water.fill=water.edge=[false,true].map(right=>{
      const x=n=>(right?25-Math.min(n,10):Math.min(n+1,10))*s;
      const [a,b,c,d]=[3,5,6,8].map(n=>x(n+delta));
      return 'M'+x(0)+' '+20*s+' H'+x(2+delta)+' Q'+a+' '+20*s+' '+a+' '+20.5*s+
        ' T'+b+' '+21.5*s+' Q'+c+' '+22*s+' '+c+' '+22.5*s+' T'+d+' '+23.5*s+' V'+24*s+' H'+x(0)+' Z';
    }).join(' ');
  }
  const pad = map.trainingPad;
  const [pondWalk, ...gardenWalks] = town ? LANE_FOOTPATHS.map((route) => route.map(([x, y], i) =>
    `${i === 0 ? 'M' : 'L'}${x * s},${y * s}`).join('')) : [];
  const groveShade = town ? map.grid.flatMap((row, y) => [...row].flatMap((code, x) =>
    code === 'T' ? [<Ellipse key={x + ':' + y} cx={(x + 0.5) * s} cy={(y + 0.68) * s}
      rx={s * 1.35} ry={s * 0.88} fill={'url(#' + id + '-grove)'} />] : [])) : null;
  return <Svg width={map.cols * s} height={map.rows * s}>
    <Defs>
      <MaterialPattern id={id + '-grass'} material={terrain.material || 'grass'} pitch={s * (town ? 5.1 : 3.4)} />
      <MaterialPattern id={id + '-path'} material={terrain.pathMaterial || (town ? 'lanePaving' : 'earth')} pitch={s * (town ? 4.5 : 4)} />
      <MaterialPattern id={id + '-water'} material={town ? 'laneWater' : 'water'} pitch={s * 4.2} />
      {town ? <>
        <MaterialPattern id={id + '-garden'} material="laneLoam" pitch={s * 3.8} />
        <RadialGradient id={id + '-grove'}>
          <Stop offset="0" stopColor="#2e5227" stopOpacity={0.56} />
          <Stop offset="0.65" stopColor="#3b602c" stopOpacity={0.25} />
          <Stop offset="1" stopColor="#466138" stopOpacity={0} />
        </RadialGradient>
      </> : null}
    </Defs>
    <Rect width="100%" height="100%" fill={terrain.base} />
    <Rect width="100%" height="100%" fill={'url(#' + id + '-grass)'} opacity={town ? 0.83 : 1} />
    {groveShade}
    {!town ? <Rect width="100%" height="100%" fill="#32492A" opacity={0.13} /> : null}
    {town && !map.regional ? [pondWalk, gardenWalks.join('')].map((d, index) => {
      const width = s * (index === 0 ? 0.76 : 1.06);
      return <React.Fragment key={index}>
        <Path d={d} fill="none" stroke="#4e532d" strokeWidth={width + s * 0.19} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={d} fill="none" stroke="#af956b" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={d} fill="none" stroke={'url(#' + id + '-garden)'} strokeWidth={width - s * 0.04}
          strokeLinecap="round" strokeLinejoin="round" opacity={0.64} />
      </React.Fragment>;
    }) : null}
    <Path d={path.fill} fill={terrain.path} />
    <Path d={path.fill} fill={'url(#' + id + '-path)'} opacity={town ? 0.89 : 1} />
    <Path d={path.edge} fill="none" stroke={town ? '#564C3F' : '#5B5939'} strokeWidth={Math.max(1, s * (town ? 0.07 : 0.13))} />
    {!town ? <Path d={path.edge} fill="none" stroke="#BAB38C" strokeWidth={Math.max(0.7, s * 0.035)} /> : null}
    {pad ? <>
      <Rect x={(pad.x + 0.19) * s} y={(pad.y + 0.29) * s} width={(pad.width - 0.17) * s}
        height={(pad.height - 0.13) * s} rx={s * 0.24} fill="#2A3826" opacity={0.38} />
      <Rect x={(pad.x + 0.09) * s} y={(pad.y + 0.2) * s} width={(pad.width - 0.18) * s}
        height={(pad.height - 0.19) * s} rx={s * 0.2} fill="#65554B" stroke="#51463D" strokeWidth={s * 0.07} />
      <Rect x={(pad.x + 0.09) * s} y={(pad.y + 0.05) * s} width={(pad.width - 0.18) * s}
        height={(pad.height - 0.19) * s} rx={s * 0.2} fill="#9F8C75" stroke="#B4A189" strokeWidth={s * 0.11} />
      <Rect x={(pad.x + 0.28) * s} y={(pad.y + 0.25) * s} width={(pad.width - 0.55) * s}
        height={(pad.height - 0.58) * s} rx={s * 0.14} fill={'url(#' + id + '-garden)'} opacity={0.67}
        stroke="#6F5E50" strokeWidth={s * 0.07} />
      <Rect x={(pad.x + pad.width - 0.57) * s} y={(pad.y + 1.04) * s}
        width={s * 0.58} height={s * 0.88} fill={'url(#' + id + '-path)'}
        stroke="#CABB98" strokeWidth={s * 0.05} />
    </> : null}
    {town ? (map.buildings || []).map(({ name, door, apron = 2.44 }) => door ?
      <Rect key={name} x={(door.x + 0.5 - apron / 2) * s} y={(door.y + 0.81) * s} width={s * apron} height={s * 1.03}
        fill={'url(#' + id + '-path)'} stroke="#746557" strokeWidth={s * 0.038} />
      : null) : null}
    {bank ? <>
      <Path d={water.edge} stroke="#33472e" strokeWidth={s * 0.44} fill="none" strokeLinejoin="round" />
      <Path d={water.edge} stroke="#94764e" strokeWidth={s * 0.32} fill="none" strokeLinejoin="round" />
      <Path d={water.edge} stroke="#ceb785" strokeWidth={s * 0.23} strokeDasharray={[s*.23,s*.09,s*.31,s*.075]} fill="none" />
    </> : null}
    <Path d={water.fill} fill={bank ? '#19958e' : terrain.water} />
    <Path d={water.fill} fill={'url(#' + id + '-water)'} opacity={bank ? 0.62 : town ? 0.77 : 0.86} />
    {bank ? <Path d={water.edge} stroke="#a5dfb8" fill="none" strokeWidth={s * 0.046} strokeDasharray={[s*.41,s*.11,s*.16,s*.29]} /> : null}
    {town && !bank ? <Path d={water.edge} fill="none" stroke="#668758" strokeWidth={s * 0.29} opacity={0.73} strokeLinecap="round" /> : null}
    <Path d={water.edge} fill="none" stroke={town ? '#4e7353' : '#4D6244'} strokeWidth={s * (bank ? 0.012 : town ? 0.1 : 0.2)} />
    {!town ? <Path d={water.edge} fill="none" stroke="#9EA57C" strokeWidth={s * 0.1} /> : null}
  </Svg>;
}

function IndoorGround({ map, s }) {
  const gym = map.id === 'gym';
  return <>
    <View style={[fill, { backgroundColor: gym ? '#55514C' : '#978569' }]} />
    <WorldMaterial material={gym ? 'rubber' : 'wood'} width={map.cols * s} height={map.rows * s}
      pitch={s * (gym ? 4.8 : 6)} opacity={gym ? 1 : 0.54} style={fill} />
    {gym ? <View style={[fill, { backgroundColor: '#1D252512' }]} /> : null}
    {(map.zones || []).map((zone, index) => {
      const field = zone.field;
      const rug = !zone.runner && (field.includes('rug') || zone.rug);
      const turf = field.includes('turf');
      const mats = field.includes('mats');
      const platform = field.includes('platform');
      const entry = field.includes('entry');
      const kitchen = field.includes('kitchen');
      const cardio = field.includes('cardio');
      // Dining and study zones organize furniture; they share the continuous
      // wooden floor instead of becoming unrelated coloured rectangles.
      if (!zone.runner && !rug && !turf && !mats && !platform && !entry && !kitchen && !cardio) return null;
      // An entry is a circulation space, not a second patch of misaligned
      // floorboards. Keep the house's grain continuous through its doorway.
      if (entry && !gym) return null;
      const inset = s * (rug ? 0.18 : kitchen ? 0 : 0.07);
      const width = (zone.x1 - zone.x0 + 1) * s - inset * 2;
      const height = (zone.y1 - zone.y0 + 1) * s - inset * 2;
      const style = { position: 'absolute', left: zone.x0 * s + inset, top: zone.y0 * s + inset, width, height };
      if (zone.runner) return <View key={field} style={[style, { backgroundColor: zone.color || '#365849',
        borderWidth: Math.max(1, s * 0.08), borderColor: '#BA9361', overflow: 'hidden' }]}>
        <WorldMaterial material="fabric" width={width} height={height} pitch={s * 1.4} opacity={0.46} />
        <View style={{ position: 'absolute', left: s * 0.17, right: s * 0.17, top: s * 0.13, bottom: s * 0.13,
          borderWidth: Math.max(1, s * 0.035), borderColor: '#C9B282' }} />
      </View>;
      if (rug) return <IllustratedSprite key={field + index} name={zone.sprite || 'wovenRug'} width={width} height={height} style={style} />;
      if (kitchen) {
        const pitch = s;
        return <View key={field + index} style={[style, { backgroundColor: '#8A998D', overflow: 'hidden' }]}>
          <Svg width={width} height={height} style={fill}>
            {Array.from({ length: Math.ceil(height / pitch) }, (_, y) => Array.from({ length: Math.ceil(width / pitch) }, (_, x) =>
              <Rect key={x + ':' + y} x={Math.round(x * pitch)} y={Math.round(y * pitch)}
                width={Math.ceil(pitch)} height={Math.ceil(pitch)} fill={(x + y) % 2 ? '#BBC6B5' : '#92A99A'}
                stroke="#7B8D80" strokeWidth={Math.max(0.7, s * 0.025)} />))}
          </Svg>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(1, s * 0.06), backgroundColor: '#746E58' }} />
        </View>;
      }
      const material = turf || mats ? 'fabric' : platform || entry ? 'wood' : 'rubber';
      const backgroundColor = cardio ? '#657772' : turf ? '#527058' : '#6D6758';
      const opacity = cardio ? 0.68 : turf ? 0.36 : platform || entry ? 0.67 : 1;
      const borderColor = cardio ? '#A39D7D' : turf ? '#354D40' : '#57432D';
      return <View key={field + index} style={[style, { backgroundColor, borderWidth: Math.max(1, s * 0.05), borderColor, overflow: 'hidden' }]}>
        <WorldMaterial material={material} width={width} height={height} pitch={s * (turf ? 2 : 4)} opacity={opacity} />
        {cardio ? <View style={{ position: 'absolute', left: s * 0.13, right: s * 0.13, bottom: s * 0.14,
          height: Math.max(1, s * 0.045), backgroundColor: '#D2B980A3' }} /> : null}
        {turf || mats ? <View style={{ position: 'absolute', left: s * 0.18, right: s * 0.18, top: s * 0.18, bottom: s * 0.18, borderWidth: Math.max(1, s * 0.04), borderColor: '#D5D1A68A' }} /> : null}
        {turf ? [0.25, 0.5, 0.75].map((fraction) => <View key={fraction} style={{ position: 'absolute', left: s * 0.18, right: s * 0.18, top: height * fraction, height: Math.max(1, s * 0.035), backgroundColor: '#D5D1A66C' }} />) : null}
        {mats ? [0.25, 0.5, 0.75].map((fraction) => <View key={fraction} style={{ position: 'absolute', top: s * 0.18, bottom: s * 0.18, left: width * fraction, width: Math.max(1, s * 0.045), backgroundColor: '#203B3855' }} />) : null}
      </View>;
    })}
    {!gym ? <>
      {(map.doorways || []).map((doorway) => <View key={doorway.x + ':' + doorway.y} testID="home-doorway-threshold"
        style={{ position: 'absolute', left: doorway.x * s, top: (doorway.y + 0.72) * s,
          width: doorway.width * s, height: s * 0.28, backgroundColor: '#9C7D53',
          borderTopWidth: Math.max(1, s * 0.04), borderBottomWidth: Math.max(1, s * 0.04),
          borderTopColor: '#6E5436', borderBottomColor: '#CEB180' }} />)}
      <HomeWindowLight map={map} s={s} />
    </> : null}
  </>;
}

function HomeWindowLight({ map, s }) {
  const windows = [];
  const row = map.grid[0] || '';
  for (let x = 0; x < row.length; x += 1) {
    if (row[x] !== 'H') continue;
    const start = x;
    while (row[x + 1] === 'H') x += 1;
    const left = (start + 0.2) * s;
    const right = (x + 0.8) * s;
    windows.push(<Path key={start} d={`M${left},${s}H${right}L${right + s * 0.95},${s * 4.6}H${left + s * 0.45}Z`}
      fill="#F8E9B7" opacity={0.12} />);
  }
  return <Svg pointerEvents="none" width={map.cols * s} height={map.rows * s} style={fill}>{windows}</Svg>;
}

function WallDetail({ code, s, gym, front }) {
  if (code === 'H') return <IllustratedSprite name="curtainedWindow" width={s * 1.05} height={s * 0.92} style={{ position: 'absolute', left: -s * 0.025, top: s * 0.04 }} />;
  if (code === 'O') return <IllustratedSprite name="wallClock" width={s * 0.7} height={s * 0.7} style={{ position: 'absolute', left: s * 0.15, top: s * 0.11 }} />;
  const board = WORLD_WALL_BOARDS[code];
  if (board) return (
    <View pointerEvents="none" testID={board.sprite} style={{ position: 'absolute', left: s * (1 - board.width) / 2,
      top: s * board.top, width: s * board.width, height: s * board.height, alignItems: 'center', justifyContent: 'center' }}>
      <IllustratedSprite name={board.sprite} width={s * board.width} height={s * board.height} style={fill} />
      {board.title ? <Text numberOfLines={1} allowFontScaling={false} style={{
        fontSize: s * 0.25, color: '#F1DCB0', fontWeight: '800', letterSpacing: s * 0.025,
        includeFontPadding: false,
      }}>{board.title}</Text> : null}
    </View>
  );
  if (code === 'D' || code === 'd' || code === 'X') {
    if (front) return <View style={{ position: 'absolute', left: s * 0.1, top: s * 0.54, width: s * 0.8, height: s * 0.43,
      backgroundColor: '#9C8863', borderWidth: 1, borderColor: '#62523D' }}>
      <View style={{ position: 'absolute', left: 1, right: 1, top: 2, height: 1, backgroundColor: '#CEC097' }} />
    </View>;
    return <View style={{ position: 'absolute', left: s * 0.14, top: s * 0.04, width: s * 0.72, height: s * 0.92,
      backgroundColor: gym ? '#667158' : '#866746', borderWidth: 1, borderColor: '#5D513C' }}>
      <View style={{ position: 'absolute', left: '48%', top: 1, bottom: 1, width: 1, backgroundColor: '#4F493A55' }} />
      <View style={{ position: 'absolute', right: '14%', top: '54%', width: Math.max(1, Math.round(s * 0.07)), height: Math.max(1, Math.round(s * 0.07)), backgroundColor: '#C5AC6C' }} />
    </View>;
  }
  return null;
}

function IndoorWalls({ map, s }) {
  const gym = map.id === 'gym';
  const outline = '#35291F';
  const timber = gym ? '#66513D' : '#654025';
  const wallFace = gym ? '#ACA38A' : '#B2BBA5';
  const details = [];
  const mirrors = [];
  map.grid.forEach((row, y) => [...row].forEach((code, x) => {
    if (code === 'H' && codeAt(map, x - 1, y) !== 'H') {
      let span = 1;
      while (codeAt(map, x + span, y) === 'H') span += 1;
      const windowWidth = Math.min(span * s, s * 1.7);
      details.push(<View key={'window-' + x + ':' + y} testID="home-window-opening" style={{
        position: 'absolute', left: x * s, top: y * s, width: span * s, height: s * 1.24,
      }}>
        <IllustratedSprite name="curtainedWindow" width={windowWidth} height={s * 1.24}
          style={{ position: 'absolute', left: (span * s - windowWidth) / 2, top: 0 }} />
      </View>);
    }
    if (WORLD_WALL_BOARDS[code] || ['O', 'D', 'd', 'X'].includes(code)) {
      details.push(<View key={x + ':' + y} style={{ position: 'absolute', left: x * s, top: y * s, width: s, height: s }}>
        <WallDetail code={code} s={s} gym={gym} front={y === map.rows - 1} />
      </View>);
    }
    if (code !== 'M' || codeAt(map, x, y - 1) === 'M') return;
    let rows = 1;
    while (codeAt(map, x, y + rows) === 'M') rows += 1;
    mirrors.push(<View key={'mirror-' + x + '-' + y} style={{
      position: 'absolute', left: x * s + Math.max(2, Math.round(s * 0.18)), top: y * s + 1,
      width: s * 0.72, height: rows * s - 2, backgroundColor: '#829B91', borderWidth: 1, borderColor: '#4E6157', overflow: 'hidden',
    }}>
      <View style={{ position: 'absolute', left: '18%', top: 0, bottom: 0, width: Math.max(1, Math.round(s * 0.1)), backgroundColor: '#B7C5AD75' }} />
      {Array.from({ length: Math.floor(rows / 4) }, (_, index) => <View key={index} style={{ position: 'absolute', left: 0, right: 0, top: (index + 1) * s * 4, height: 1, backgroundColor: '#556D604A' }} />)}
    </View>);
  }));
  return <>
    {worldWallRuns(map).map((run) => {
      const front = run.edge === 'front';
      const side = run.edge === 'left' || run.edge === 'right';
      const partition = (map.partitions || []).some((part) => run.x === part.x && run.y === part.y
        && run.width === part.width && run.height === part.height);
      const x = Math.round(run.x * s);
      const y = Math.round((run.y + (front ? 0.56 : 0)) * s);
      const width = Math.round((run.x + run.width) * s) - x;
      const height = Math.round((run.y + run.height) * s) - y;
      const cap = Math.max(2, Math.round(s * (partition ? 0.28 : 0.17)));
      return <View key={run.x + ':' + run.y} style={{ position: 'absolute', left: x, top: y, width, height,
        backgroundColor: front ? timber : partition ? '#C3C2AA' : wallFace, borderWidth: 1, borderColor: outline, overflow: 'hidden' }}>
        <WorldMaterial material={front || (side && gym) ? 'wood' : gym ? 'masonry' : 'plaster'}
          width={width} height={height} pitch={s * (gym ? 3.4 : 6)}
          opacity={gym ? (front || side ? 0.65 : 0.8) : front ? 0.45 : 0.16} style={fill} />
        <View style={side ? { position: 'absolute', top: 0, bottom: 0, width: cap,
          left: run.edge === 'left' ? 0 : undefined, right: run.edge === 'right' ? 0 : undefined, backgroundColor: timber }
          : { position: 'absolute', left: 0, right: 0, top: 0, height: cap, backgroundColor: timber }} />
        {!side && !front ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
          height: Math.max(2, Math.round(s * (gym ? 0.2 : 0.36))), backgroundColor: gym ? '#8B785B' : '#8C7251',
          borderTopWidth: 1, borderTopColor: gym ? '#8B785B' : '#C3A472',
          borderBottomWidth: gym ? 0 : 1, borderBottomColor: '#5B4430', overflow: 'hidden' }}>
          {!gym ? <>
            <WorldMaterial material="wood" width={width} height={s * 0.36} pitch={s * 5} opacity={0.18} />
            {Array.from({ length: Math.floor(run.width / 2) }, (_, index) => <View key={index} style={{
              position: 'absolute', left: (index + 1) * s * 2, top: 0, bottom: 0,
              width: Math.max(1, s * 0.035), backgroundColor: '#69523888',
            }} />)}
          </> : null}
        </View> : null}
        {side && !gym ? <View style={{ position: 'absolute', top: 0, bottom: 0,
          left: run.edge === 'right' ? 0 : undefined, right: run.edge === 'left' ? 0 : undefined,
          width: Math.max(2, Math.round(s * 0.13)), backgroundColor: '#8C7251',
          borderLeftWidth: 1, borderLeftColor: '#C3A472', borderRightWidth: 1, borderRightColor: '#5B4430' }} /> : null}
        {partition ? <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0,
          width: Math.max(1, s * 0.1), backgroundColor: '#846341', borderLeftWidth: 1, borderLeftColor: '#B39564' }} /> : null}
        <View style={side ? { position: 'absolute', top: 0, bottom: 0, width: 1,
          left: run.edge === 'left' ? cap : undefined, right: run.edge === 'right' ? cap : undefined, backgroundColor: '#D1C09B80' }
          : { position: 'absolute', left: 0, right: 0, top: cap, height: 1, backgroundColor: '#D1C09B80' }} />
      </View>;
    })}
    {mirrors}
    {details}
    {(map.wallDecor || []).map((decoration, index) => <IllustratedSprite key={'wall-decor-' + index}
      name={decoration.name} width={decoration.width * s} height={decoration.height * s}
      style={{ position: 'absolute', left: decoration.x * s, top: decoration.y * s }} />)}
  </>;
}

function beyond(area,x,y,width,height) {
  return area && (x+width<area.left||y+height<area.top||x>area.right||y>area.bottom);
}
function Buildings({ map, s, player, depthExperiment = false, paintArea }) {
  return <>{worldBuildingLayouts(map).map(({ name, facade, x, y, width: unitsW, height: unitsH }) => {
    if(beyond(paintArea,x,y,unitsW,unitsH)) return null;
    const width = unitsW * s;
    const height = unitsH * s;
    return <View key={name} pointerEvents="none" style={{ position: 'absolute', left: x * s, top: y * s, width, height,
      zIndex: worldDepthIndex(y + unitsH, 0, depthExperiment),
      opacity: occlusionOpacity({ x, y, width: unitsW, height: unitsH }, y + unitsH, player, 0.48, depthExperiment) }}>
      {facade?<VillageFacade id={facade} width={width} height={height}/>:<IllustratedSprite name={name} width={width} height={height}/>}
    </View>;
  })}</>;
}

function objectPresentation(object, map) {
  const { code, name, x, y } = object;
  const footprint = worldObjectFootprint(object, map);
  if (map.id === 'home' || map.id === 'gym') return { ...footprint, name };
  if (map.id === 'hub') {
    const sprite = code === 'T' ? (map.treeSprite || (hash(x, y) % (map.visualId==='coppervale'?2:map.visualId==='amberwick'?91:7) === 0 ? 'lanePine' : 'laneBroadleaf')) : LANE_SPRITES[name];
    return { ...footprint, name: sprite || name };
  }
  const biome = map.id.startsWith('route_') ? trailTheme(TRAIL_SCENE_GROUPS[map.id.slice(6)]) : null;
  const stone = biome && biome.small.filter((item) => /rock|crag|spire|crystal|vent/i.test(item));
  const plants = biome && biome.small.filter((item) => !/rock|crag|spire|crystal|vent/i.test(item));
  const choice = (items, fallback) => items && items.length ? items[hash(x, y) % items.length] : fallback;
  if (code === 'T') return { ...footprint, name: choice(biome && biome.trees, hash(x, y) % 7 === 0 ? 'pine' : 'broadleaf') };
  if (code === ',' || code === '^') return { ...footprint, name: choice(plants, name) };
  if (code === '*') return { ...footprint, name: choice(stone, name) };
  return { ...footprint, name };
}

// Ground shadows belong to the floor. Painting them below all actors and
// objects prevents a shadow from being drawn on somebody walking past a prop.
function GroundContacts({ map, s, indoor }) {
  const shadows = useMemo(() => {
    const objects = illustratedObjects(map).flatMap((object) => {
      const look = objectPresentation(object, map);
      const rect = worldObjectRect(object, map);
      const sprite = ILLUSTRATED_SPRITES[look?.name];
      if (!look?.shadow || !rect || !sprite || object.stairsDirection) return [];
      const ink = worldSpriteInkBounds(sprite, ILLUSTRATED_ATLASES[sprite.atlas], rect.width, rect.height);
      const gardenFixture = map.id === 'hub' && ['1', '2', '3', ';'].includes(object.code);
      return [{ x: rect.x + ink.x + ink.width / 2, y: object.y + object.height,
        width: Math.min(ink.width * 0.88, object.width + 0.12),
        depth: gardenFixture ? 0.33 : Math.min(0.45, 0.16 + (object.height - 1) * 0.19) }];
    });
    return objects;
  }, [map]);
  const color = indoor ? '#241A12' : '#25321B';
  return <Svg pointerEvents="none" width={map.cols * s} height={map.rows * s} style={fill}>
    {worldBuildingLayouts(map).map(({ name, x, y, width, height }) => {
      const front = (y + height) * s;
      const left = (x + 0.20) * s;
      const right = (x + width - 0.08) * s;
      const corner = right - width * s * 0.19;
      return <Path key={name} fill="#211B18" opacity={0.42}
        d={`M${left},${front - s * 0.60} H${corner} L${right},${front - height * s * 0.26}
          L${right},${front - height * s * 0.17} L${corner + s * 0.11},${front + s * 0.045}
          H${left + s * 0.31} L${left},${front - s * 0.16} Z`} />;
    })}
    {shadows.map(({ x, y, width, depth }, index) => (
      <React.Fragment key={index}>
        <Ellipse cx={(x + depth * 0.4) * s} cy={(y - depth * 0.36) * s}
          rx={(width * 0.54 + depth * 0.3) * s} ry={depth * 0.74 * s} fill={color} opacity={0.19} />
        <Ellipse cx={(x + depth * 0.04) * s} cy={(y - depth * 0.13) * s}
          rx={width * 0.48 * s} ry={depth * 0.32 * s} fill={color} opacity={0.38} />
      </React.Fragment>
    ))}
  </Svg>;
}

// The small porch seat stays against the facade after the neighbours head
// out. Keep it behind anyone walking across the front path or the doorstep.
function PorchSeat({ map, s, depthExperiment }) {
  const door = map.anchors.houseDoor;
  const left = door.x + 1.1;
  const foot = door.y + 1.94;
  const width = s * 1.5;
  return <View pointerEvents="none" testID="sunkist-porch-bench" style={{
    position: 'absolute', left: left * s, top: (foot - 1.25) * s, width, height: s * 1.25,
    zIndex: worldDepthIndex(foot, 0, depthExperiment),
  }}>
    <View style={{ position: 'absolute', left: -s * 0.02, bottom: -s * 0.06,
      width: width + s * 0.12, height: s * 0.25, borderRadius: s, backgroundColor: '#25321B45' }} />
    <IllustratedSprite name="parkBench" width={width} height={s * 1.25} />
  </View>;
}

// Facades and furnishings share the actors' depth context. Tall silhouettes
// naturally hide actors behind them, then fade only across the player's body.
export const IllustratedStructures = memo(function IllustratedStructures({ paintArea, map, tileSize: s, player, depthExperiment = false, porchSeat = false }) {
  if (map.id !== 'hub') return null;
  return <>
    <Buildings paintArea={paintArea} map={map} s={s} player={player} depthExperiment={depthExperiment} />
    {porchSeat ? <PorchSeat map={map} s={s} depthExperiment={depthExperiment} /> : null}
  </>;
});

// The structural stairwell runs west to east and ends at the right wall.
// Downstairs keeps its rising flight. Upstairs has a separate view from the
// high entrance, with the steps descending away into the same corner opening.
function HouseStairwell({ width, height, tileSize: s, direction, depth, length }) {
  const down = direction === 'down';
  if (down) return <UpperStairwell width={width} height={height} s={s} depth={depth} length={length} />;
  const steps = length * 2;
  const footLeft = s * 0.05;
  const landingLeft = width - s * 0.62;
  const tread = (landingLeft - footLeft) / steps;
  const totalRise = s * 0.94;
  const floorTop = height - depth * s;
  const northAtFoot = floorTop + s * 1.02;
  const southAtFoot = height - s * 0.12;
  const landingTop = northAtFoot - totalRise;
  const landingBottom = southAtFoot - totalRise;
  const edge = Math.max(1, s * 0.045);
  const sideTop = Array.from({ length: steps }, (_, index) => {
    const x = footLeft + index * tread;
    const y = southAtFoot - (index + 1) * totalRise / steps;
    return `${index ? 'L' : 'M'}${x},${y}H${x + tread}`;
  }).join('');
  return <View testID="stair-flight-right" style={{ width, height }}>
    <Svg width={width} height={height}>
      {/* A dark cut-out upstairs and a visible stepped cheek downstairs make
          the same structural flight read as a descent and an ascent. */}
      {down ? <Path d={`M0,${floorTop}H${width}V${height}H0Z`} fill="#39313A" />
        : <Path d={sideTop + `H${width}V${height}H0V${southAtFoot}Z`} fill="#8B674E" stroke="#594231" strokeWidth={edge} />}
      {Array.from({ length: steps }, (_, index) => {
        const rise = (index + 1) * totalRise / steps;
        const x = footLeft + index * tread;
        const y = northAtFoot - rise;
        const south = southAtFoot - rise;
        const light = index % 2 ? '#BE9870' : '#C9A57B';
        return <React.Fragment key={index}>
          {/* The exposed vertical side increases in height toward the wall.
              These are individual solid steps, not bars on a flat box. */}
          {!down ? <Rect x={x} y={south} width={tread + 0.5} height={height - south}
            fill={index % 2 ? '#8E684A' : '#977151'} stroke="#694B36" strokeWidth={edge * 0.65} /> : null}
          <Rect x={x} y={y} width={tread + 0.5} height={south - y}
            fill={down ? (index % 2 ? '#9C8581' : '#AB9390') : light}
            stroke={down ? '#564450' : '#6F5037'} strokeWidth={edge} />
          <Path d={`M${x + edge},${y + edge}V${south - edge}H${x + tread - edge}`}
            fill="none" stroke={down ? '#D0BAB0' : '#E9CCA0'} strokeWidth={edge} />
          <Path d={`M${x + tread - edge},${y + edge}V${south}`}
            fill="none" stroke={down ? '#54414B' : '#765236'} strokeWidth={Math.max(1, s * 0.07)} />
          {down ? <Rect x={x} y={y} width={tread} height={south - y}
            fill="#1E2028" opacity={(1 - index / steps) * 0.5} /> : null}
        </React.Fragment>;
      })}
      <Rect testID="stair-high-landing" x={landingLeft} y={landingTop}
        width={width - landingLeft} height={landingBottom - landingTop}
        fill={down ? '#BBA4A0' : '#D0AD80'} stroke="#70543E" strokeWidth={edge} />
      <Path d={`M${landingLeft + edge},${landingTop + edge}V${landingBottom - edge}H${width - edge}`}
        fill="none" stroke={down ? '#DDD0C1' : '#ECD1A7'} strokeWidth={edge} />
      <Path testID="stair-north-wall-joint" d={`M0,${floorTop}H${width}`}
        fill="none" stroke={down ? '#8D7781' : '#98785B'} strokeWidth={s * 0.12} />
      <Path testID="stair-east-wall-joint" d={`M${width - edge},${floorTop}V${height}`}
        fill="none" stroke={down ? '#69535B' : '#74533C'} strokeWidth={s * 0.13} />
      {/* A single diagonal handrail follows the rise. No surrounding grid of
          balusters competes with the tread direction or closes the foot. */}
      <Path d={`M${s * 0.2},${southAtFoot - s * 0.23}L${width - s * 0.15},${landingBottom - s * 0.23}`}
        fill="none" stroke={down ? '#54434E' : '#6B4934'} strokeWidth={s * 0.11} />
      <Path d={`M${s * 0.2},${southAtFoot - s * 0.26}L${width - s * 0.15},${landingBottom - s * 0.26}`}
        fill="none" stroke={down ? '#C6AEAD' : '#D8B78A'} strokeWidth={s * 0.04} />
      <Path testID="stair-west-entrance" d={`M${footLeft},${northAtFoot}V${southAtFoot}`}
        fill="none" stroke={down ? '#69545E' : '#D7BA8F'} strokeWidth={Math.max(1, s * 0.06)} />
    </Svg>
  </View>;
}

function UpperStairwell({ width, height, s, depth, length }) {
  const edge = Math.max(1, s * 0.045);
  const floorTop = height - depth * s;
  const landingWidth = s * 0.62;
  const north = floorTop + s * 0.3;
  const south = height - s * 0.9;
  const count = length * 2;
  const tread = (width - landingWidth - s * 0.08) / count;
  return <View testID="stair-flight-right" style={{ width, height }}>
    <Svg width={width} height={height}>
      <Rect x={landingWidth} y={floorTop} width={width - landingWidth} height={height - floorTop}
        fill="#25352C" stroke="#6D5940" strokeWidth={edge} />
      {Array.from({ length: count }, (_, index) => {
        const drop = (index + 1) / count * s * 0.68;
        const x = landingWidth + index * tread;
        return <React.Fragment key={index}>
          <Rect x={x} y={north + drop} width={tread + 0.5} height={south - north}
            fill={index % 2 ? '#AA875A' : '#B99B6C'} stroke="#6F5037" strokeWidth={edge} />
          <Path d={`M${x + edge},${north + drop}V${south + drop}H${x + tread}`}
            fill="none" stroke="#D8BD8E" strokeWidth={edge} />
          <Rect x={x} y={north + drop} width={tread} height={south - north}
            fill="#192D23" opacity={index / count * 0.58} />
        </React.Fragment>;
      })}
      <Rect testID="stair-high-landing" x={0} y={north} width={landingWidth}
        height={south - north} fill="#B29567" stroke="#745B3B" strokeWidth={edge} />
      <Path testID="stair-west-entrance" d={`M0,${north}V${south}`}
        fill="none" stroke="#D1B47E" strokeWidth={edge} />
      <Path testID="stair-north-wall-joint" d={`M0,${floorTop}H${width}`}
        fill="none" stroke="#8D9C86" strokeWidth={s * 0.1} />
      <Path testID="stair-east-wall-joint" d={`M${width - edge},${floorTop}V${height}`}
        fill="none" stroke="#795D3E" strokeWidth={s * 0.11} />
    </Svg>
  </View>;
}

function GardenFence({ map, object, name, width, height, tileSize: s }) {
  const north = codeAt(map, object.x, object.y - 1) === '-';
  const south = codeAt(map, object.x, object.y + 1) === '-';
  const horizontal = codeAt(map, object.x - 1, object.y) === '-'
    || codeAt(map, object.x + 1, object.y) === '-' || (!north && !south);
  const centre = width / 2;
  const joint = height - s * 0.5;
  const start = north ? height - s : joint;
  const end = south ? height : joint;
  const beam = Math.max(1, s * 0.09);
  return <View style={{ width, height }}>
    {north || south ? <View testID="fence-side" style={{ position: 'absolute', left: centre - s * 0.19,
      top: start, width: s * 0.38, height: end - start, backgroundColor: '#785640',
      borderLeftWidth: beam, borderLeftColor: '#BC986C', borderRightWidth: beam, borderRightColor: '#49322A' }}>
      <WorldMaterial material="wood" width={s * 0.36} height={end - start} pitch={s} opacity={0.36} />
    </View> : null}
    {horizontal ? <IllustratedSprite name={name} width={width} height={height} /> : null}
    {north || south ? <View style={{ position: 'absolute', left: centre - s * 0.23, top: joint - s * 0.24,
      width: s * 0.46, height: s * 0.45, backgroundColor: '#96724F', borderWidth: 1, borderColor: '#49322A',
      borderTopWidth: beam, borderTopColor: '#C29C6F', borderRightWidth: beam, borderRightColor: '#5B3D30' }} /> : null}
  </View>;
}

function FountainRipple({ width, height }) {
  const phase = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (reduceMotion || windFrames) return undefined;
    phase.setValue(0);
    const ripple = Animated.loop(Animated.timing(phase, { toValue: 1, duration: 2350, useNativeDriver: true, isInteraction: false }));
    ripple.start();
    return () => ripple.stop();
  }, [phase, reduceMotion]);
  if (reduceMotion) return null;
  const bounds = { position: 'absolute', left: width * 0.27, bottom: height * 0.26,
    width: width * 0.46, height: height * 0.10, borderRadius: width, borderWidth: 1, borderColor: '#C1F2DA' };
  if (windFrames) return <View pointerEvents="none" style={[bounds, windFrames.ripple, repeat, {animationDuration:'2350ms'}]}/>;
  return <Animated.View pointerEvents="none" style={{
    ...bounds,
    opacity: phase.interpolate({ inputRange: [0, 0.36, 1], outputRange: [0, 0.55, 0] }),
    transform: [{ scale: phase.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1.04] }) }],
  }} />;
}

// Two complete source cabinets occupy the existing three-cell counter run.
// Only presentation is composed; it remains one authored interactive fixture.
function KitchenSegments({ object, name, width, height, s }) {
  const sprite = ILLUSTRATED_SPRITES[name];
  const atlas = ILLUSTRATED_ATLASES[sprite.atlas];
  return <>{worldFurnishingSegments(object, width, height, true).map((segment, index) => {
    const ink = worldSpriteInkBounds(sprite, atlas, segment.width, segment.height, segment.align);
    return <View key={index} testID="kitchen-source-unit" style={{ position: 'absolute',
      left: segment.left, top: 0, width: segment.width, height: segment.height }}>
      <View style={{ position: 'absolute', left: ink.x + ink.width * 0.12,
        bottom: -s * 0.025, width: ink.width * 0.76, height: s * 0.1,
        borderRadius: s, backgroundColor: '#18241B30' }} />
      <IllustratedSprite name={name} width={segment.width} height={segment.height} align={segment.align} />
    </View>;
  })}</>;
}

// The working surface is part of its fixture so its shadows, depth and
// collision stay together when the camera scrolls behind a visitor.
function Worktop({town,width,height,s}){
  const w=Math.min(width*.76,s*1.74);
  return <Svg pointerEvents="none" width={w} height={w*2/3} viewBox="0 0 48 32"
    style={{position:'absolute',left:(width-w)/2,bottom:height*(town==='amberwick'?.51:.4)}}>
    <Ellipse cx={24} cy={26} rx={19} ry={4} fill="#432018" opacity={.42}/>
    {town==='fenlight'?<>
      <Path d="M13 22L3 12L10 15L8 4L14 9L14 16L19 9L18 22M35 20L35 8L40 1L39 14L46 9L39 21" stroke="#364329" strokeWidth={1.5} fill="#849739"/>
      <Ellipse cx={24} cy={21} rx={16} ry={7} fill="#B57538" stroke="#42281B" strokeWidth={2}/>
      <Ellipse cx={24} cy={19} rx={12} ry={4} fill="#583622"/>
      {[18,25,30].map((x,i)=><Ellipse key={x} cx={x} cy={i===1?15:18} rx={4} ry={5} fill={i===1?'#C8E1C4':'#91C7B5'} stroke="#453728" strokeWidth={1.5}/>)}
      <Path d="M7 19L18 23L31 21L40 18M12 25L20 24M24 26L38 22" stroke="#EDB55E" strokeWidth={2}/>
    </>:town==='coppervale'?<>
      <Path d="M18 8V2H25V7M22 3C40 1 46 20 34 24L27 24" fill="none" stroke="#673E1E" strokeWidth={4}/>
      <Path d="M22 3C40 1 46 20 34 24L27 24" stroke="#E0A330" strokeWidth={2} fill="none"/>
      <Ellipse cx={21} cy={17} rx={12} ry={12} fill="#D98123" stroke="#46281B" strokeWidth={2}/>
      <Ellipse cx={21} cy={17} rx={9} ry={9} fill="#FFF2B6" stroke="#F4BD42" strokeWidth={2}/>
      <Path d="M15 14L21 17L25 11" fill="none" stroke="#492529" strokeWidth={2}/>
      <Path d="M18 9L20 12L18 14L24 23" stroke="#946857" fill="none"/>
    </>:town==='amberwick'?<>
      <Path d="M9 15Q25 -8 38 15" fill="none" stroke="#653C24" strokeWidth={4}/>
      {[13,19,26,34,29,17,23].map((x,i)=><Ellipse key={x} cx={x} cy={i<4?16:i===4?10:12} rx={5} ry={5} fill={i%3?'#CF3922':'#F6A234'} stroke="#632619" strokeWidth={1.5}/>)}
      <Path d="M8 17L40 17L37 26L32 28H16L11 26Z" fill="#B7632D" stroke="#4A251A" strokeWidth={2}/>
      <Path d="M9 19H39M13 24H35M17 19V26M25 19V26M32 19V26" stroke="#F8BC5D" strokeWidth={1.6}/>
      <Path d="M17 9L11 4L17 5ZM26 7L30 2L35 3L31 7Z" fill="#88AD36" stroke="#564023"/>
    </>:<>
      <Path d="M6 9L17 5L30 8L41 5L43 24L30 28L17 25L5 28Z" stroke="#482A25" strokeWidth={2} fill="#F5D593"/>
      <Path d="M8 15L17 11L22 14L32 12L40 9L39 18L32 17L22 20L17 17L8 22Z" fill="#569EA6"/>
      <Path d="M17 6V24M30 9V27" stroke="#9E6C38"/>
      <Path d="M34 19L39 23M39 19L34 23" stroke="#A6381B" strokeWidth={2}/>
    </>}
  </Svg>;
}

export const IllustratedObjects = memo(function IllustratedObjects({ paintArea, map, tileSize: s, player, depthExperiment = false, machineMotion, wind, still, contacts = false }) {
  // Keep a stable React tree for each prop. Walking only swaps the handful
  // whose opacity changes as the player's feet cross a prop's back edge.
  const geometry = useMemo(() => illustratedObjects(map).map(object=>({
    object,rect:worldObjectRect(object,map)
  })).filter(layer=>layer.rect),[map]);
  // Build React elements only for the padded neighbourhood. The cache has
  // the lifetime of this camera band, never the lifetime of a whole journey.
  const visible = useMemo(() => geometry.map(({object,rect}) => {
    if (paintArea && beyond(paintArea,rect.x,rect.y,rect.width,rect.height)) return null;
    const look = objectPresentation(object, map);
    if (!look) return null;
    const width = rect.width * s;
    const height = rect.height * s;
    const bottom = object.y + object.height;
    const key = `${object.x}-${object.y}-${object.code}`;
    const canopy = map.id === 'hub' && object.code === 'T';
    const base = { position:'absolute', left:rect.x*s, top:rect.y*s, width, height,
      zIndex:worldDepthIndex(bottom, 0, depthExperiment),
      ...(wind && Platform.OS === 'web' ? { transitionProperty:'opacity', transitionDuration:'100ms' } : null) };
    const art = <>
      {object.stairsDirection ? <HouseStairwell width={width} height={height} tileSize={s}
        direction={object.stairsDirection} depth={object.height} length={object.width} />
        : object.code === '-' ? <GardenFence map={map} object={object} name={look.name} width={width} height={height} tileSize={s} />
        : depthExperiment && map.id === 'home' && ((object.name === 'kitchenCounter' && object.width === 3)
          || (object.name === 'sink' && object.width === 2))
          ? <KitchenSegments object={object} name={look.name} width={width} height={height} s={s} /> : <>
        {map.id === 'gym' && object.mount && object.name === machineMotion?.type
          ? <CardioMachineParts motion={machineMotion} rect={rect} tileSize={s}>
            <IllustratedSprite name={look.name} width={width} height={height} />
          </CardioMachineParts> : wind && object.code === 'T' && object.x % 2 === 0
            ? <Breeze name={look.name} width={width} height={height} delay={object.y * 19} />
            : <IllustratedSprite name={look.name} width={width} height={height} />}
        {object.worktop ? <Worktop town={object.worktop} width={width} height={height} s={s}/> : null}
        {object.venueFeature ? <VenueFeatureProp id={object.venueFeature} width={width} height={height}/> : null}
        {object.display ? <IllustratedSprite name={object.display} width={width*.55} height={s*1.01}
          style={{position:'absolute',left:width*.225, bottom:height*.52}} /> : null}
        {object.code === ';' && !still ? <FountainRipple width={width} height={height} /> : null}
        {map.deskManual && look.name === 'desk'
          ? <View testID="desk-trail-manual" style={{ position: 'absolute', left: width * 0.55, top: height * 0.35 }}>
            <TrailManualMark size={Math.max(9, Math.round(s * 0.62))} />
          </View>
          : null}
      </>}
    </>;
    const layer = opacity => <View key={key} pointerEvents="none" style={{ ...base, opacity }}>{art}</View>;
    return { rect, bottom, canopy, bench:object.code==='+', x:object.x, normal:layer(1), faded:layer(.5), clear:canopy ? layer(.10) : null };
  }).filter(Boolean), [map, s, depthExperiment, machineMotion, wind, still,geometry,paintArea]);
  let visibility = '';
  for (const layer of visible) {
    // Short slats sit in front of the player's legs at the fountain.
    // Leave them opaque even with the camera's normal cutaway effect.
    const behind = !layer.bench && occlusionOpacity(layer.rect, layer.bottom, player, .5, depthExperiment) < 1;
    visibility += !behind ? '0' : layer.canopy && Math.abs(layer.x - player.x) < .72 ? '2' : '1';
  }
  return useMemo(() => <>
    {contacts ? <GroundContacts map={map} s={s} indoor={false} /> : null}
    {visible.map((layer,i) => visibility[i] === '0'
      ? layer.normal : visibility[i] === '1' ? layer.faded : layer.clear)}
  </>, [visible, visibility, contacts, map, s]);
});

export const IllustratedTerrain = memo(function IllustratedTerrain({ map, tileSize, style, sunkist = false, still = false, showProps = true, showStructures = true, showBuildings = true, player }) {
  const s = tileSize;
  const terrain = terrainFor(map);
  return <View pointerEvents="none" style={[{ width: map.cols * s, height: map.rows * s, backgroundColor: terrain.base }, style]}>
    {terrain.indoor ? <IndoorGround map={map} s={s} /> : <OutdoorGround map={map} s={s} terrain={terrain} sunkist={sunkist} />}
    {map.id === 'hub' ? <LanePlantings plantings={map.plantings} s={s} extended={!!map.guards} wind={sunkist && !still} /> : null}
    <GroundContacts map={map} s={s} indoor={terrain.indoor} />
    {showStructures && terrain.indoor ? <IndoorWalls map={map} s={s} /> : null}
    {showStructures && showBuildings ? <IllustratedStructures map={map} tileSize={s} player={player} /> : null}
    {showProps ? <IllustratedObjects map={map} tileSize={s} player={player} /> : null}
  </View>;
});

export default IllustratedTerrain;
