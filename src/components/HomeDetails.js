import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { plotState } from '../data/homestead';
import { getCreature } from '../data/creatures';
import { worldDepthIndex } from '../data/worldDepth';
import { IllustratedSprite } from './IllustratedWorld';
import PixelSprite from './PixelSprite';

export function Cup({ size, color = '#efba5a' }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill="#522f21" d="M4 1h16v3h4v7h-2v2h-5v2h-2v3h4v3h2v3H3v-3h2v-3h4v-3H7v-2H2v-2H0V4h4Z" />
    <Path fill={color} d="M5 2h14v2H5ZM6 5h12v7h-2v2h-2v1h-1v3h4v2H7v-2h4v-3h-1v-1H8v-2H6ZM1 5h4v2H3v3h2v2H3v-1H1ZM19 5h4v6h-2v1h-2v-2h2V7h-2Z" />
    <Path fill="#fff3b6" d="M6 2h7v1H6ZM7 5h3v6H8v-1H7ZM11 7h2V5h1v2h2v2h-2v2h-1V9h-2ZM6 21h12v1H6Z" />
    <Path fill="#8e4f27" opacity={0.55} d="M16 5h2v7h-2v2h-5v-1h3v-2h2ZM4 22h16v1H4Z" />
  </Svg>;
}
function Planter({ plot, s }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!plot?.readyAt) return undefined;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(1, Math.min(31000, plot.readyAt - Date.now() + 5)));
    return () => clearTimeout(timer);
  }, [plot]);
  const state = plotState(plot, now);
  const size = state.ready ? 1.15 : state.dry ? 0.38 : 0.68;
  return <>
    <View style={{ position: 'absolute', bottom: 0, height: s * 0.45, width: s, borderColor: '#543321', borderRadius: 3,
      borderWidth: 1.3, backgroundColor: '#ac5b34', borderTopWidth: 4 }}>
      <View style={{ height: 2, backgroundColor: '#ffc572' }} />
      <View style={{ height: 1, marginTop: 2, backgroundColor: '#814025' }} />
    </View>
    {state.crop ? <IllustratedSprite name={state.crop.art} width={s * size} height={s * size}
      style={{ position: 'absolute', bottom: s * .19, left: s * (.5 - size / 2) }} /> :
      <IllustratedSprite name="herbPots" width={s} height={s * .75} style={{ position: 'absolute', bottom: s * .24 }} />}
    {state.ready || state.dry ? <View style={{ position: 'absolute', top: -s * .45, left: s * .42, width: s * .21,
      height: s * .21, backgroundColor: state.ready ? '#ffdc59' : '#8ee7ff', borderWidth: 1,
      borderColor: '#45272c', transform: [{ rotate: '45deg' }] }} /> : null}
  </>;
}
function Arch({ s, built }) {
  if (!built) return <IllustratedSprite name="laneSign" width={s} height={1.3 * s} style={{ bottom: s * .3 }} />;
  return <View style={{ position: 'absolute', bottom: 0, width: s, height: s * 1.66 }}>
    <Svg width="100%" height="100%" viewBox="0 0 32 52">
      <Path d="M0 52V4H3V1H29V4H32V52Z" fill="#41211b" />
      <Path d="M2 50V5H6V3H26V5H30V50Z" fill="#ae592a" />
      <Path d="M5 45V8H27V45Z" fill="#275441" />
      <Path d="M7 28V10H25V28Z" fill="#8dc9ca" />
      <Path d="M7 25L22 10H25V14L12 28H7Z" fill="#f4e8ba" />
      <Path d="M6 19H26M16 9V29" stroke="#5b3721" strokeWidth={2} />
      <Path d="M4 7H28V9H4ZM4 29H28V31H4ZM3 46H29V48H3ZM7 33H11V37H7Z" fill="#f8c76e" />
    </Svg>
  </View>;
}
export default function HomeDetails({ map, s }) {
  return <>
    {map.housemates.filter((p) => p.habitat).map((p) => <View pointerEvents="none" key={p.id}
      style={{ position: 'absolute', left: (p.x - .2) * s, top: (p.y + .49) * s, width: 1.4 * s, height: .6 * s,
        backgroundColor: p.habitat.id === 'brook' ? '#429093' : p.habitat.id === 'grove' ? '#73913a' : '#9c5436',
        borderWidth: 1.5, borderColor: '#67412b', borderRadius: s, zIndex: worldDepthIndex(p.y + 1, -1) }}>
      <IllustratedSprite name={p.habitat.art} width={1.24 * s} height={s * .7} style={{ position: 'absolute', bottom: 0 }} />
    </View>)}
    {map.homeExtras.map((part) => <View pointerEvents="none" key={part.kind + part.x} style={{
      position: 'absolute', left: part.x * s, top: part.y * s, width: s, height: s,
      zIndex: worldDepthIndex(part.y + 1, 2),
    }}>
      {part.kind === 'plot' && <Planter plot={part.crop} s={s} />}
      {part.kind === 'arch' && <Arch s={s} built={part.built} />}
      {part.kind === 'mantel' && <View style={{ position: 'absolute', bottom: s * .12, width: s * 2, alignItems: 'center',
        justifyContent: 'space-around', flexDirection: 'row', borderBottomWidth: 3, borderBottomColor: '#713f25' }}>
        <Cup size={s * .72} color={part.trophy?.color} />
        {part.print ? <View style={{ backgroundColor: '#64aa9c', borderColor: '#f4c873', borderWidth: 2 }}>
          <PixelSprite growthPath={part.print.growthPath} spriteKey={getCreature(part.print.memberId)?.sprite} size={s * .69} />
        </View> : null}
      </View>}
    </View>)}
  </>;
}
