import HomeDetails from './HomeDetails';
// Practice-only finish pass. The grid still owns all routes, doors, and props.
// All drawings use the same tile-relative space as the room they decorate.
import React, { memo, useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { IllustratedSprite } from './IllustratedWorld';
import { worldDepthIndex } from '../data/worldDepth';

const at = (x, y) => ({ position: 'absolute', left: x, top: y });
const U = 32;

function Lantern({ x, y, light }) {
  return <G transform={`translate(${x} ${y})`}>
    <Ellipse cx={0} cy={4} rx={29} ry={32} fill={light} />
    <Path d="M-3 -11H3V-7H5V-5H7V-3H6V6H4V9H2V11H-2V9H-4V6H-6V-3H-7V-5H-5V-7H-3Z" fill="#41261c" />
    <Path d="M-1 -10H1V-7H-1ZM-4 -6H4V-5H6V-4H-6V-5H-4ZM-3 6H3V8H-3Z" fill="#dea54f" />
    <Path d="M-4 -3H4V5H-4Z" fill="#f6952a" />
    <Path d="M-3 -3H2V4H-3ZM-1 -4H1V-3H-1Z" fill="#fff2a5" />
    <Path d="M-3 -3H-2V3H-3Z" fill="#fffef3" />
  </G>;
}

// Inlaid pine and a continuous shaded skirting board frame the plaster.
// The opening at each doorway is deliberately left uninterrupted.
function Joinery({ map, light }) {
  const w = map.cols * U;
  const h = map.rows * U;
  const gym = map.id === 'gym';
  const door = map.grid[map.rows - 1].search(/[DX]/);
  const rails = [{ x: 0, y: 0, width: map.cols }, ...(map.partitions || [])];
  return <>
    {rails.map((r) => {
      const length = r.width * U;
      return <G key={r.x + '/' + r.y} transform={`translate(${r.x * U} ${r.y * U})`}>
        <Rect x={r.y ? 0 : U} y={32} width={length - (r.y ? 0 : U * 2)} height={9} fill="#311529" opacity={0.12} />
        <Rect x={r.y ? 0 : U} y={32} width={length - (r.y ? 0 : U * 2)} height={3} fill="#2b1321" opacity={0.26} />
        <Rect width={length} height={4} fill="#472318" />
        <Rect x={1} y={1} width={length - 2} height={1} fill="#d7974f" />
        <Path d={`M0 4H${length}V6H0Z`} fill="#72401f" />
        {Array.from({ length: Math.floor(r.width / 2) }, (_, i) => <Path key={i}
          d={`M${i * 64 + 4} 3h29v1h-29ZM${i * 64 + 36} 1h2v3h-2Z`} fill="#281523" opacity={0.6} />)}
        {r.y ? [5, length - 6].map((x) => <G key={x}>
          <Rect x={x - 4} y={3} width={9} height={29} fill="#49251b" />
          <Rect x={x - 3} y={4} width={6} height={26} fill="#92542d" />
          <Rect x={x - 3} y={5} width={1.5} height={22} fill="#d69a53" />
          <Rect x={x - 4} y={23} width={9} height={3} fill="#e6ad5d" />
        </G>) : null}
      </G>;
    })}
    {[0, 1].map((right) => <G key={right} transform={`translate(${right ? w : 0} 0) scale(${right ? -1 : 1} 1)`}>
      <Rect x={32} y={32} width={8} height={h - 64} fill="#22152a" opacity={0.13} />
      <Rect x={32} y={32} width={3} height={h - 64} fill="#281625" opacity={0.19} />
      <Rect x={0} y={1} width={5} height={h - 3} fill="#41251b" />
      <Rect x={1} y={1} width={2} height={h - 5} fill="#ae6637" />
      {gym && !right ? null : <G>
        <Rect x={5} y={32} width={22} height={h - 64} fill={gym ? '#125952' : '#215543'} opacity={gym ? 0.49 : 0.82} />
        <Rect x={6} y={32} width={2} height={h - 64} fill="#0c2a2c" opacity={0.7} />
        <Rect x={25} y={32} width={1} height={h - 64} fill="#bfbb7c" opacity={0.85} />
        {Array.from({ length: map.rows - 2 }, (_, i) => <G key={i} transform={`translate(5 ${(i + 1) * U})`}>
          <Path d="M2 0H21V2H2ZM5 5H17V6H5V25H4V5Z" fill="#132f2d" opacity={0.68} />
          <Path d="M4 26H17V5H18V27H4Z" fill="#bdc687" opacity={0.36} />
          {i % 4 === 0 ? <Path d="M10 9H12V12H14V14H16V17H14V19H12V22H10V19H8V17H6V14H8V12H10Z" fill="#e5bb6a" opacity={0.6} /> : null}
        </G>)}
      </G>}
      <Path d={`M0 1H28V26H0ZM0 ${h - 29}H28V${h}H0Z`} fill="#42271a" />
      {[2, h - 27].map((y) => <G key={y}>
        <Rect x={2} y={y} width={23} height={22} fill="#97582f" />
        <Path d={`M2 ${y}h23v2H4v18H2ZM11 ${y + 8}h5v5h-5Z`} fill="#e3ae63" />
        <Rect x={6} y={y + 4} width={14} height={13} fill="none" stroke="#592e1b" strokeWidth={2} />
      </G>)}
    </G>)}
    {door >= 0 ? <G transform={`translate(${door * U + 16} ${h - 33})`}>
      <Path d="M-41 -19H41V16H-41Z" fill="#352014" opacity={0.48} />
      <Rect x={-39} y={-20} width={78} height={34} fill={gym ? '#1d4a47' : '#88402a'} />
      <Rect x={-36} y={-17} width={72} height={28} stroke="#e9b463" strokeWidth={2} fill="#215347" />
      <Path d="M-28 -4H-12V-2H-28ZM12 -4H28V-2H12ZM-2 -11H2V-8H5V-5H8V-1H5V2H2V5H-2V2H-5V-1H-8V-5H-5V-8H-2Z" fill="#f2cd80" />
      <Rect x={-2} y={-5} width={4} height={4} fill="#366456" />
    </G> : null}
    {!gym ? (map.partitions || []).map((r, index) => <Lantern key={index} x={(r.x + (index === 0 ? r.width - 0.54 : 0.54)) * U} y={r.y * U + 16} light={light} />) : null}
  </>;
}

function SunPanes({ map, light }) {
  return <>
    {Array.from(map.grid[0].matchAll(/H+/g), (hit) => <G key={hit.index} transform={`translate(${hit.index * U + 12} 0)`}>
      <Ellipse cx={41} cy={106} rx={76} ry={83} fill={light} opacity={0.5} />
      {[0, 1].map((i) => <Path key={i} transform={`translate(${i * 25} 0)`}
        d="M10 65H32L39 91H16ZM17 95H40L48 126H24Z" fill="#ffed9c" opacity={0.21} />)}
      <Path d="M29 101h2v2h-2ZM24 124h2v2h-2ZM52 95h2v2h-2ZM40 85h2v2h-2ZM70 119h2v2h-2Z" fill="#fffadd" opacity={0.84} />
    </G>)}
    {map.furnishings.filter((p) => p.name === 'floorLamp' || p.name === 'nightstand').map((p) =>
      <Ellipse key={p.name + p.x + '-' + p.y} cx={(p.x + 0.48) * U} cy={(p.y + 0.48) * U} rx={U * 2.25} ry={U * 2} fill={light} />)}
  </>;
}

// Gilt edging and a woven runner follow each original step individually.
// This small overlay shares the stair's draw order, never the actor's.
function StairTrim({ stair, s }) {
  const down = stair.stairsDirection === 'down';
  const count = stair.width * 2;
  const w = stair.width * U;
  const h = stair.height * U;
  const start = down ? 0.62 : 0.05;
  const tread = (stair.width - start - (down ? 0.08 : 0.62)) * U / count;
  const depth = (stair.height - (down ? 1.2 : 1.14)) * U;
  return <View pointerEvents="none" style={{ ...at(stair.x * s, stair.y * s), width: stair.width * s, height: stair.height * s,
    zIndex: worldDepthIndex(stair.y + stair.height, 1, false) }}>
    <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`}>
      {Array.from({ length: count }, (_, i) => {
        const x = start * U + i * tread;
        const y = (down ? 0.3 + (i + 1) * 0.68 / count : 1.02 - (i + 1) * 0.94 / count) * U;
        return <G key={i} transform={`translate(${x} ${y})`}>
          <Rect x={0} y={12} width={tread} height={depth - 24} fill={i % 2 ? '#1b534a' : '#28634f'} />
          <Path d={`M0 14H${tread}V16H0ZM0 ${depth - 16}h${tread}v2H0Z`} fill="#e5bb71" />
          <Path d={`M0 12H2V${depth - 12}H0Z`} fill="#699571" />
          <Path d={`M${tread - 3} 12h3v${depth - 24}h-3Z`} fill="#132e30" />
          <Path d={`M3 5h${tread - 8}v1H3ZM5 ${depth - 6}h${tread - 8}v1H5Z`} fill="#855739" opacity={0.72} />
          {down ? <Rect x={0} y={12} width={tread} height={depth - 24} fill="#102420" opacity={i / count * 0.55} /> : null}
        </G>;
      })}
    </Svg>
  </View>;
}

function TrainingMarks({ map }) {
  const gymWidth = (map.cols - 2) * U;
  return <G transform={`translate(${U} ${U})`}>
    <Path d={`M3 4H${gymWidth - 3}V129H3Z`} fill="#0f504a" opacity={0.18} />
    <Path d={`M4 124H${gymWidth - 4}V127H4Z`} fill="#e6be73" opacity={0.86} />
    {[2.4, 5.5, 9.5, 13.5, 17].map((x) => <G key={x} transform={`translate(${x * U} 120)`}>
      <Path d="M-11 0L0 -7L11 0H6L0 -3L-6 0Z" fill="#e9c677" opacity={0.7} />
    </G>)}
    {[2, 6, 13, 17].map((x) => <G key={x} transform={`translate(${x * U - 16} -25)`}>
      <Path d="M-13 0H13V19L0 26L-13 19Z" fill="#352521" />
      <Path d="M-11 1H11V17L0 23L-11 17Z" fill="#21675b" />
      <Path d="M-9 14L-3 5L0 10L3 7L9 14H6L3 11L0 14L-3 10L-6 14Z" fill="#f3c979" />
      <Path d="M-14 0H14V3H-14Z" fill="#dfab59" />
    </G>)}
  </G>;
}

export default memo(function SunkistInterior({ map, tileSize: s, layer }) {
  const id = 'room-sun-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (map.id !== 'home' && map.id !== 'gym') return null;
  if (layer === 'foreground') {
    const stair = map.furnishings.find((p) => p.stairsDirection);
    return <>
      {stair ? <StairTrim stair={stair} s={s} /> : null}
      {map.homeExtras ? <HomeDetails map={map} s={s} /> : null}
    </>;
  }
  const light = 'url(#' + id + ')';
  const width = map.cols * s;
  const height = map.rows * s;
  return <View pointerEvents="none" style={{ ...at(0, 0), width, height }}>
    <Svg width={width} height={height} viewBox={`0 0 ${map.cols * U} ${map.rows * U}`}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#ffdb69" stopOpacity={0.49} />
          <Stop offset="1" stopColor="#ffc449" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Joinery map={map} light={light} />
      {map.furnishings.filter(f=>f.name==='floorLamp').map(f=>
        <Ellipse key={f.x+'-'+f.y} cx={(f.x+.5)*U} cy={(f.y+.78)*U} rx={U*1.36} ry={U*.86} fill={light} />)}
      {map.id === 'home' ? <SunPanes map={map} light={light} /> : <TrainingMarks map={map} />}
    </Svg>
    {map.visualId === 'home-downstairs' ? <>
      <IllustratedSprite name="wallShelf" width={1.45 * s} height={0.92 * s} style={at(1.6 * s, 8 * s)} />
      <IllustratedSprite name="herbPots" width={0.95 * s} height={0.76 * s} style={at(0.98 * s, 0.08 * s)} />
    </> : null}
  </View>;
});
