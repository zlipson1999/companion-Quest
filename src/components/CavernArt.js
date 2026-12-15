import React, { memo } from 'react';
import { Image, Platform, View } from 'react-native';
import Svg, { Path, Ellipse } from 'react-native-svg';
import { IllustratedSprite } from './IllustratedWorld';
import PixelSprite from './PixelSprite';
import { GateTape } from './TunnelArt';

const floors = {
  lantern: require('../../assets/handheld-world/glimmerdeep/lantern.png'),
  mirror: require('../../assets/handheld-world/glimmerdeep/mirror.png'),
  windrise: require('../../assets/handheld-world/glimmerdeep/windrise.png'),
  alder: require('../../assets/handheld-world/glimmerdeep/alder.png'),
};
const pos=(left,top,width,height)=>({position:'absolute',left,top,width,height});
const pixel=Platform.OS==='web'?{imageRendering:'pixelated'}:null;
function SurveyStone({s,done,lens,tint}) {
  return <Svg width={s*1.6} height={s*1.6} viewBox="0 0 32 32">
    {!done && lens && <Ellipse cx="16" cy="16" rx="15" ry="15" stroke="#ffdf78" strokeWidth="1.4" fill="#ffce42" fillOpacity=".36"/>}
    <Ellipse cx="16" cy="27" rx="11" ry="3" fill="#211629" opacity=".65"/>
    <Path d="M5 25l3-6V10l4-5h8l4 5v9l3 6-2 3H7Z" fill="#211728"/>
    <Path d="M7 25l3-5V11l3-4h6l3 4v9l3 5z" fill="#564456"/>
    <Path d="M10 19v-8l3-4h6l2 3h-7l-2 3v6zm-2 5 3-3h10l2 2h-9l-2 1z" fill="#c8aa83"/>
    <Path d="M11 15l5-6 5 6-5 6z" fill="#2b1c32"/>
    <Path d={done?'M12 15l3 3 5-6':'M16 11l3 4-3 4-3-4z'} stroke={done?'#a8e8ac':'#fffab2'} strokeWidth="1.3" fill={done?'none':tint}/>
    {!done && <Path d="M23 0l1 5 4 1-4 1-1 5-1-5-4-1 4-1z" fill="#fff4bc"/>}
  </Svg>;
}
function BrassBell({s}) {
  return <Svg width={s*1.6} height={s*1.6} viewBox="0 0 32 32">
    <Ellipse cx="16" cy="28" rx="13" ry="3" fill="#2d162f" opacity=".6"/>
    <Path d="M6 28V6h20v22M2 5h28M16 6v5" stroke="#281420" strokeWidth="5" fill="none"/>
    <Path d="M6 28V6h20v22M2 5h28" stroke="#ac633b" strokeWidth="2.5" fill="none"/>
    <Path d="M9 22l3-5v-4l4-3 4 3v4l3 5h-5l-2 3-2-3Z" fill="#f39f29" stroke="#482326" strokeWidth="1.6"/>
    <Path d="M13 18v-5l4-1-2 6zm-2 2h9v1h-9z" fill="#fffdb1"/>
  </Svg>;
}
function Marker({thing,s,area,book}) {
  const kind=thing.name;
  if (kind==='gate') return <GateTape s={s}/>;
  if (kind==='arch') {
    const up=thing.interaction.dir==='up';
    return <Svg width={s} height={s*.65} style={pos(12*s,(thing.y+.1)*s,s,s*.65)}
      viewBox="0 0 28 18">
      <Path d={up?'M2 12L14 3l12 9v4L14 9 2 16Z':'M2 2l12 7 12-7v5l-12 9L2 7Z'}
        fill="#ffde8b" stroke="#4b2b27" strokeWidth="1.5"/>
    </Svg>;
  }
  const box=pos((thing.x-.3)*s,(thing.y-.49)*s,1.6*s,1.6*s);
  const tint={lantern:'#ffb34f',mirror:'#6ff4ff',windrise:'#efa2ff'}[area];
  return <View accessible accessibilityRole="image" accessibilityLabel={thing.interaction.label}
    style={[box,{alignItems:'center',justifyContent:'flex-end'}]}>
    {kind==='stone' ? <SurveyStone s={s} done={book?.stones?.[area]} lens={book?.lens} tint={tint}/> :
      kind==='wild' ? <PixelSprite spriteKey={thing.interaction.key} size={s*1.34} bob/> :
        kind==='bell' ? <BrassBell s={s}/> :
          <IllustratedSprite name={kind==='cache'?'storageChest':'mailbox'} width={s*1.35} height={s*1.45}
            style={{opacity:kind==='cache' && book?.cache ? .64 : 1}}/>}
  </View>;
}

// One stationary image and a handful of markers. Only the camera and actors
// move on a step. Repaint this layer on room changes and survey progress.
export default memo(function CavernArt({map,s,book}) {
  const area=map.visualId, side=map.cols*s;
  return <View pointerEvents="none" style={[pos(0,0,side,side),{backgroundColor:'#20182b'}]}>
    <Image source={floors[area]} fadeDuration={0} resizeMode="stretch" style={[pos(0,0,side,side),pixel]}/>
    {map.furnishings.map(thing=><Marker key={thing.x+'-'+thing.y} thing={thing} s={s} area={area} book={book}/>)}
  </View>;
});
