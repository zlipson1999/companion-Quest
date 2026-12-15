import React, {memo, useEffect, useRef} from 'react';
import {Animated, View} from 'react-native';
import Svg, {Path, Rect} from 'react-native-svg';
import useReducedMotion from '../state/useReducedMotion';
import {LANE_MAP,BRIDGE_MAP} from '../data/neighbours';
import {recallSpot} from '../screens/placeMemory';

// The swatches are sewn with the same two diagonal strokes at every scale.
const patches={
  front:['#ffad77','0010100/0111110/1111111/1111111/0111110/0010100/0000000'],
  main:['#eac373','0011100/0100010/1111111/1000001/1011101/1010101/1111111'],
  journal:['#f9d8aa','1110111/1011101/1011101/1011101/1011101/1111111/0001000'],
  map:['#add9ad','0010011/0110101/1011001/1010101/1001101/1010110/1100100'],
  training:['#eda078','0000000/0100010/1100011/1111111/1100011/0100010/0000000'],
  album:['#f3b482','0010100/1010101/1000001/0001000/0011100/0111110/0110110'],
  keys:['#fbcf6c','0111000/1000100/1010100/1000100/0111101/0000110/0001011'],
  badges:['#94c3e6','0111110/1111111/1101011/1110111/0111110/0011100/0001000'],
  phone:['#a5deec','0111110/0100010/0100010/0100010/0111110/0101010/0111110'],
  wallet:['#b9de96','0011100/0111110/1110111/1100011/1110111/0111110/0011100'],
};
export const Stitch=memo(function Stitch({id,s}){
  const [thread,grid]=patches[id]||patches.main;
  const path=grid.split('/').map((r,y)=>[...r].map((n,x)=>n==='1'?'M'+(4+x*3)+' '+(4+y*3)+'l2 2m-2 0l2 -2':'').join('')).join('');
  return <Svg width={s} height={s} viewBox="0 0 28 28">
    <Rect x="1" y="1" width="26" height="26" rx="5" fill="#3b2722" stroke="#d1935b" strokeDasharray="2 2"/>
    <Path stroke="#20140f" strokeWidth="2" d={path}/>
    <Path stroke={thread} strokeWidth="1.35" strokeLinecap="round" d={path}/>
  </Svg>;
});
export const Foldout=memo(function Foldout({bridge}){
  const map=bridge?BRIDGE_MAP:LANE_MAP;
  const player=recallSpot('hub',map.spawn);
  const reduce=useReducedMotion();
  const fold=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(reduce)return undefined;
    const a=Animated.timing(fold,{toValue:1,duration:380,useNativeDriver:true});
    a.start();return ()=>a.stop();
  },[fold,reduce]);
  const fills={T:'#6d8752','~':'#599eab','#':'#b49160',':':'#bd9c70','-':'#815638','!':'#bd6939'};
  const cells={};
  map.grid.forEach((r,y)=>[...r].forEach((c,x)=>{
    if(fills[c])cells[c]=(cells[c]||'')+'M'+x+' '+y+'h1v1h-1Z';
  }));
  return <Animated.View style={[{alignItems:'center'},!reduce&&{transform:[{perspective:480},
    {rotateY:fold.interpolate({inputRange:[0,.55,1],outputRange:['-68deg','6deg','0deg']})},
    {scaleX:fold.interpolate({inputRange:[0,1],outputRange:[.38,1]})}]}]}>
    <View accessible accessibilityRole="image" accessibilityLabel="Sunkist Lane. The east road runs from the potting shed down to the League Hall. A red pin marks your position." style={{width:'100%',height:236}}>
      <Svg viewBox="-2 -1 39 40" width="100%" height={236}>
        <Rect x="-1" y="-1" width="37" height="40" rx=".7" fill="#edcf91" stroke="#744327" strokeWidth=".4"/>
        <Rect x="0" y="0" width="35" height="38" fill="#d2c686"/>
        {Object.keys(cells).map(c=><Path key={c} d={cells[c]} fill={fills[c]}/>)}
        {map.buildings.map(({name,door:{x,y}})=><React.Fragment key={name}>
          <Path d={'M'+(x-1.5)+' '+y+'v-2l2 -1.8 2 1.8v2Z'} fill={name==='leagueHall'?'#345472':'#ad593c'} stroke="#653e2a" strokeWidth=".28"/>
          <Rect x={x} y={y-1.5} width="1" height="1.5" fill="#ffe6ac"/>
        </React.Fragment>)}
        {[9,18,27].map((x,i)=><Path key={x} d={'M'+x+' 0v38'} stroke={i===1?'#613819':'#fff2ca'} opacity=".29" strokeWidth=".4"/>)}
        <Path d={'M'+(player.x+.5)+' '+(player.y+.7)+'l-1.4 -2a1.5 1.5 0 1 1 2.8 0Z'} fill="#bd3532" stroke="#fff0be" strokeWidth=".35"/>
      </Svg>
    </View>
  </Animated.View>;
});
