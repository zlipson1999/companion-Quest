import {pixelFinish} from '../data/artDirection';
// The floor and the sprites share a tile grid. The gate, tape and posts
// are independent from the scenery so the far crossing can open later.
import React, { memo } from 'react';
import { Image, Platform, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { worldDepthIndex } from '../data/worldDepth';
import TunnelGuard from './TunnelGuard';

const floor = require('../../assets/handheld-world/cohesive-v3/tunnel-inside.png');
const ink = '#251924';
const sampling = pixelFinish(Platform.OS);
const cautionBand = Array.from({ length:22 }, (_,i) => 'M' + (i * 20 - 6) + ' 24l13 -22h10l-13 22Z').join('');
const placard = { borderColor:ink, backgroundColor:'#ffdc52', alignItems:'center', justifyContent:'center' };

export function GateTape({ s }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Yellow and black caution tape. Not open yet."
      testID="alder-gate-tape" pointerEvents="none"
      style={{ position:'absolute', left:s*10.3, top:s*8.91, width:s*4.4, height:s*1.08 }}>
      <Svg width={s*4.4} height={s*1.08} viewBox="0 0 440 108">
        {[0,400].map(x=><React.Fragment key={x}>
          <Path fill="#16101c" opacity=".51" d={'M'+x+' 97h40v9h-40z'}/>
          <Path fill="#291925" d={'M'+(x+9)+' 6h22v78h7v17h-36v-17h7z'} />
          <Path fill="#915134" d={'M'+(x+12)+' 13h15v78h-15z'}/>
          <Path fill="#d98a3f" d={'M'+(x+12)+' 13h5v78h-5z'}/>
          <Path fill="#f8b84e" d={'M'+(x+10)+' 7h20v10h-20zm-3 79h26v8h-26z'}/>
          <Path fill="#fff192" d={'M'+(x+11)+' 7h12v4h-12z'}/>
        </React.Fragment>)}
        <Path d="M6 30h428v32H6z" fill={ink}/>
        <Path d="M8 33h424v25H8Z" fill="#ffcc35"/>
        <Path d={cautionBand} transform="translate(10 32)" fill={ink}/>
        <Path d="M9 33h422v3H9Z" fill="#fff" opacity=".37"/>
        <Path d="M14 41h8v8h-8zM418 41h8v8h-8z" fill="#ffedab" stroke={ink} strokeWidth="2"/>
      </Svg>
      <View style={[placard, {position:'absolute', left:.82*s, right:.82*s, top:.207*s,
        height:.519*s, borderWidth:Math.max(1,s*.043), borderBottomWidth:Math.max(2,s*.077),
        borderRadius:s*.055 }]}>
        <Text numberOfLines={1} allowFontScaling={false} style={{ fontSize:s*.292, lineHeight:s*.37, fontWeight:'900',
          fontFamily:Platform.OS === 'web' ? 'Arial, sans-serif' : undefined, color:'#221821', letterSpacing:s*.006 }}>NOT OPEN YET</Text>
      </View>
    </View>
  );
}

function Crossing({ s }) {
  return <>
    <Image source={floor} resizeMode="stretch" accessible={false} fadeDuration={0}
      style={[{ width:s*9, height:s*13, position:'absolute' }, sampling]} />
    <View pointerEvents="none" style={{ position:'absolute', left:3.58*s, top:12.10*s, opacity:.9 }}>
      <Svg width={s*1.84} height={s*.8} viewBox="0 0 92 40">
        <Path d="M24 5l22 12L68 5v10L46 28 24 15zM24 20l22 12 22-12v6L46 39 24 26z" fill="#281c25" opacity=".76" />
        <Path d="M24 1l22 12L68 1v10L46 24 24 11zM24 16l22 12 22-12v6L46 35 24 22z" fill="#ffe196" />
      </Svg>
    </View>
  </>;
}

export default memo(function TunnelArt({ map, s, depth }) {
  return <>
    {map.id === 'tunnel' ? <Crossing s={s}/> : null}
    {map.guards.map(({x,y,variant,side,interaction}) =>
      <View key={variant} pointerEvents="none" testID={'south-guard-'+variant} accessible
        accessibilityRole="image" accessibilityLabel={interaction.label}
        style={{ position:'absolute', left:x*s, top:y*s, width:s, height:s,
          zIndex:worldDepthIndex(y+1,4,depth) }}>
        <TunnelGuard s={s} side={side} variant={variant}/>
      </View>
    )}
  </>;
});
