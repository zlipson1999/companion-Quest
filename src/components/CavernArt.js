import {pixelFinish,objectShadow} from '../data/artDirection';
import {MineLight,MineObject} from './MineLight';
import {plates} from '../data/glimmerdeep';
import React, { memo } from 'react';
import { Image, Platform, View } from 'react-native';
import Svg, { Path, Ellipse, Defs, RadialGradient, Stop } from 'react-native-svg';

const floors = {
  vault: require('../../assets/handheld-world/glimmerdeep/vault.png'),
  lantern: require('../../assets/handheld-world/glimmerdeep/lantern.png'),
  mirror: require('../../assets/handheld-world/glimmerdeep/mirror.png'),
  windrise: require('../../assets/handheld-world/glimmerdeep/windrise.png'),
  alder: require('../../assets/handheld-world/glimmerdeep/alder.png'),
};
const pos=(left,top,width,height)=>({position:'absolute',left,top,width,height});
const pixel=pixelFinish(Platform.OS);
const sheet=require('../../assets/handheld-world/glimmerdeep/objects.png');
// Trim transparent margins with the viewport. The open chest keeps its
// ground line and scale so the lid can lift without shifting the base.
const sprites={
  lantern:[43,17,323,346,1.34], mirror:[463,16,324,347,1.34], windrise:[884,16,322,347,1.34],
  cache:[58,502,293,253,1.36], empty:[479,428,283,327,1.32], bell:[857,443,381,319,1.77],
  postbox:[85,849,241,366,1.02], posted:[493,847,267,368,1.13], spent:[884,846,322,347,1.34],
};
function CaveObject({thing,s,area,book={}}) {
  const kind=thing.name;
  const key=kind==='stone' ? (book.stones?.[area] ? 'spent' : area)
    : kind==='cache' && book.cache ? 'empty'
    : kind==='postbox' && book.delivered && !book.letter ? 'posted' : kind;
  const [x,y,w,h,span]=sprites[key];
  const k=span*s/w, cx=(thing.x+.5)*s, base=(thing.y+1.04)*s;
  const glow=book.lens && key===area;
  return <View accessible accessibilityRole="image" accessibilityLabel={thing.interaction.label}
    style={pos(cx-s,base-2*s,2*s,2.2*s)}>
    <Svg width={2*s} height={2.2*s} viewBox="0 0 40 44" style={pos(0,0,2*s,2.2*s)}>
      {glow && <>
        <Defs><RadialGradient id={'lens-'+area}>
          <Stop offset="0" stopColor="#fff299" stopOpacity="1"/>
          <Stop offset=".62" stopColor="#ffc149" stopOpacity=".78"/>
          <Stop offset="1" stopColor="#ffac36" stopOpacity="0"/>
        </RadialGradient></Defs>
        <Ellipse cx="20" cy="24" rx="20" ry="20" fill={'url(#lens-'+area+')'}/>
      </>}

    </Svg>
    <View style={[objectShadow(w*k,2*s,s),{left:s-w*k*.44}]}/>
    <View style={[pos(s-w*k/2,2*s-h*k,w*k,h*k),{overflow:'hidden'}]}>
      <Image source={sheet} fadeDuration={0} resizeMode="stretch" accessible={false}
        style={[pos(-x*k,-y*k,1254*k,1254*k),pixel]}/>
    </View>
  </View>;
}
function Marker({thing,s,area,book}) {
  const kind=thing.name;
  if (kind==='altar') return null;
  if (thing.art) return <MineObject thing={thing} s={s}/>;
  if (kind==='gate') return <MineObject thing={{x:10,y:9,art:'lantern'}} s={s}/>;
  if (kind==='arch') {
    const up=thing.interaction.dir==='up';
    return <Svg width={s} height={s*.65} style={pos(12*s,(thing.y+.1)*s,s,s*.65)}
      viewBox="0 0 28 18">
      <Path d={up?'M2 12L14 3l12 9v4L14 9 2 16Z':'M2 2l12 7 12-7v5l-12 9L2 7Z'}
        fill="#ffde8b" stroke="#4b2b27" strokeWidth="1.5"/>
    </Svg>;
  }
  return <CaveObject thing={thing} s={s} area={area} book={book}/>;
}

// One stationary image and a handful of markers. Only the camera and actors
// move on a step. Repaint this layer on room changes and survey progress.
export default memo(function CavernArt({map,s,book,still}) {
  const area=map.visualId, side=map.cols*s;
  return <View pointerEvents="none" style={[pos(0,0,side,side),{backgroundColor:'#20182b'}]}>
    <Image source={floors[area]} fadeDuration={0} resizeMode="stretch" style={[pos(0,0,side,side),pixel]}/>
    {area==='vault' && plates.map(([x,y])=><MineObject key={x} thing={{x,y,art:'plate'}} s={s}/>)}
    <MineLight s={s} area={area} still={still}/>
    {map.furnishings.map(thing=><Marker key={thing.x+'-'+thing.y} thing={thing} s={s} area={area} book={book}/>)}
  </View>;
});
