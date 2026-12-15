import React,{memo,useEffect,useRef} from 'react';
import {Animated,Platform,Image,View} from 'react-native';
import Svg,{Path,Circle} from 'react-native-svg';
import {MineObject} from './MineLight';
import {lightWash,pixelFinish} from '../data/artDirection';

const maps={alder:require('../../assets/handheld-world/glimmerdeep/alder-port.png'),pinecross:require('../../assets/handheld-world/glimmerdeep/pinecross.png')};
const pixel=pixelFinish(Platform.OS);
const rect=(x,y,w,h)=>({position:'absolute',left:x,top:y,width:w,height:h});
const tide=[[1,31],[10,29],[23,27],[26,31],[30,29],[32,34]];
const stream=[[33,1],[32.5,12],[32.4,20.5],[31,24],[29,29],[29.5,32]];
// One shared clock, small transparent highlights over the actual surf.
// Web uses compositor animation so the walk loop never drives water.
const swell={animationKeyframes:{'0%':{opacity:.18,transform:'translateY(-7%)'},'100%':{opacity:.89,transform:'translateY(9%)'}},
  animationDirection:'alternate',animationTimingFunction:'ease-in-out',animationIterationCount:'infinite'};
const Ripple=memo(function Ripple({port,s,still,night,signal}){
  const time=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(still||Platform.OS==='web')return undefined;
    const a=Animated.loop(Animated.sequence([1,0].map(toValue=>Animated.timing(time,{toValue,duration:1540,isInteraction:false,useNativeDriver:true}))));
    a.start();return ()=>a.stop();
  },[still,time]);
  const pulse=i=>still?{opacity:.57}:Platform.OS==='web'?{...swell,animationDuration:(1320+(i%3)*245)+'ms',animationDelay:(-357*i)+'ms'}:
    {transform:[{translateY:time.interpolate({inputRange:[0,1],outputRange:[-.11*s,.14*s]})}],opacity:time.interpolate({inputRange:[0,1],outputRange:[.23,.87]})};
  const lights=port?[[7.2,6.5],[18.2,7],[29.4,6.2],[6.2,17.6],[17,18]]:[[6.3,7.7],[17.4,7],[28.5,7],[6,18],[16,18]];
  const w=port?2.65:1.4,h=port?1.42:2.2;
  return <>
    {!still&&(port?tide:stream).map(([x,y],i)=><Animated.View key={i} style={[rect(x*s,y*s,w*s,h*s),pulse(i)]}>
      <Svg width={w*s} height={h*s} viewBox="0 0 54 28" preserveAspectRatio="none">
        <Path fill="none" stroke="#deffff" strokeWidth="1.45" d={port?'M2 8l8 1 4-2 6 1m4-1 6-1 10 2 7-1M10 15l10-1 5 2 4-1m6 0 6-2M23 21h6':'M9 3l3 8M16 1l3 5M26 9l4 8M38 5l2 5M7 24l15-4 7 2 12-1 8 3'}/>
      </Svg>
    </Animated.View>)}
    {[...(night?lights:[]),...(signal?[port?[29.46,12.9]:[26.2,16.7]]:[])].map(([x,y],i)=>
      <Animated.View key={'glow'+i} style={[rect((x-1)*s,(y-1)*s,2*s,2*s),pulse(i)]}>
        <Svg width={s*2} height={s*2} viewBox="0 0 40 40">{[19,13,8,4].map(r=><Circle key={r} cx="20" cy="20" r={r} fill="#ffde74" opacity={r===4?1:2/r}/>)}</Svg>
      </Animated.View>)}
  </>;
});
export default memo(function DistrictArt({map,s,still,period,signal}){
  const side=s*map.cols;
  return <View pointerEvents="none" style={{position:'absolute',width:side,height:side,overflow:'hidden'}}>
    <Image accessible={false} source={maps[map.visualId]} fadeDuration={0} resizeMode="stretch" style={[{width:side,height:side},pixel]}/>
    <MineObject s={s} thing={{art:'lantern',x:17,y:34}}/>
    <View style={[rect(0,0,side,side),{backgroundColor:lightWash[period]||'transparent'}]}/>
    <Ripple port={map.visualId==='alder'} s={s} still={still} night={period==='night'||period==='dusk'} signal={signal}/>
  </View>;
});
