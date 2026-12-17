import React,{memo,useEffect,useRef} from 'react';
import {Animated,Platform,Image,View} from 'react-native';
import Svg,{Path,Defs,RadialGradient,Stop,Ellipse,Image as Source,Rect,ClipPath} from 'react-native-svg';
import {lightWash,pixelFinish} from '../data/artDirection';
import {PassageObject} from './CavernArt';

const maps={alder:require('../../assets/handheld-world/glimmerdeep/alder-port.png'),pinecross:require('../../assets/handheld-world/glimmerdeep/pinecross.png')};
const extensions={alder:require('../../assets/handheld-world/town-edges-v28/alder.png'),pinecross:require('../../assets/handheld-world/town-edges-v28/pinecross.png')};
const pixel=pixelFinish(Platform.OS);
const rect=(x,y,w,h)=>({position:'absolute',left:x,top:y,width:w,height:h});
const tide=[[.7,32],[10,31],[22,27],[26,31],[29,29],[31,33]];
const stream=[[33.2,1.6],[33.55,12],[33.4,15],[31.6,24],[29.2,29],[29.8,32]];
// The lens is at the top of the lighthouse, the semaphore is just east of
// the blue roof. Each porch light uses the actual wick as its origin.
const harborLights=[[211,294],[305,294],[609,309],[705,309],[1009,301],[1111,301],[228,649],[636,617],[1019,656],[1098,656]];
const millLights=[[52,291],[193,315],[281,315],[557,319],[676,319],[996,322],[1074,322],[51,657],[519,663],[647,663],[897,673],[987,673],[493,1058],[711,1058]];
const lightsAt=(port,signal)=>[...(port?harborLights:millLights),...(signal?[port?[1056,462,84]:[1116,603,30]]:[])];
// Only the canopy tips above the far curb occlude walkers. Project from the
// same texture at the same scale, so the edge cannot drift as the camera pans.
const edges={
  alder:'M1013 441 Q1018 421 1048 410 L1051 407 1049 399 1054 395 1057 387 1061 395 1066 399 1064 408 Q1098 423 1100 440 L1090 445 1091 478 1113 487 1115 523 998 523 998 488 1020 478 1021 445 Z',
  pinecross:'M0 449 L12 384 19 424 49 450 76 469 103 417 109 430 127 456 147 473 164 445 174 455 192 477 228 458 247 423 251 437 275 465 311 470 324 449 351 478 373 475 405 446 429 457 450 412 458 437 492 470 533 457 563 481 606 470 626 499 656 480 681 519 0 519 Z M960 455 L982 444 992 421 1004 444 1021 455 999 451 999 480 986 480 986 451 Z',
};
export const DistrictEdge=memo(function DistrictEdge({map,s,period}){
  const key=map.visualId;
  const clip='far-curb-'+key;
  const side=s*35;
  // A narrow strip is sufficient, even on high-density phone screens.
  return <Svg pointerEvents="none" width={side} height={side*150/1254} viewBox="0 380 1254 150"
    preserveAspectRatio="none" style={{position:'absolute',left:0,top:side*380/1254,zIndex:13900}}>
    <Defs><ClipPath id={clip}><Path d={edges[key]}/></ClipPath></Defs>
    <Source href={maps[key]} width={1254} height={1254} x={0} y={0} preserveAspectRatio="none"
      clipPath={'url(#'+clip+')'}/>
    <Rect width="1254" height="1254" fill={lightWash[period]||'transparent'} clipPath={'url(#'+clip+')'}/>
  </Svg>;
});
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
  const lightId=port?'harbor-lamp':'mill-lamp';
  const w=port?2.65:1.4,h=port?1.42:2.2;
  return <>
    {!still&&(port?tide:stream).map(([x,y],i)=><Animated.View key={i} style={[rect(x*s,y*s,w*s,h*s),pulse(i)]}>
      <Svg width={w*s} height={h*s} viewBox="0 0 54 28" preserveAspectRatio="none">
        <Path fill="none" stroke="#deffff" strokeWidth="1.45" d={port?'M2 8l8 1 4-2 6 1m4-1 6-1 10 2 7-1M10 15l10-1 5 2 4-1m6 0 6-2M23 21h6':'M9 3l3 8M16 1l3 5M26 9l4 8M38 5l2 5M7 24l15-4 7 2 12-1 8 3'}/>
      </Svg>
    </Animated.View>)}
    {night||signal?<Svg pointerEvents="none" width={s*35} height={s*35} viewBox="0 0 1254 1254" style={{position:'absolute'}}>
      <Defs><RadialGradient id={lightId} cx=".5" cy=".5" r=".5">
        <Stop offset="0" stopColor="#fff7b1" stopOpacity=".76"/>
        <Stop offset=".28" stopColor="#ffcb63" stopOpacity=".32"/>
        <Stop offset="1" stopColor="#ffac41" stopOpacity="0"/>
      </RadialGradient></Defs>
      {lightsAt(port,signal).filter(p=>night||p.length===3).map(([x,y,r=39])=>
        <Ellipse key={x+'-'+y} cx={x} cy={y} rx={r} ry={r*.94} fill={'url(#'+lightId+')'}/>)}
    </Svg>:null}
  </>;
});
export default memo(function DistrictArt({map,s,still,period,signal,book}){
  const width=s*map.cols,height=s*map.rows,panorama=map.panorama||{cols:35,rows:35};
  return <View pointerEvents="none" style={{position:'absolute',width,height,overflow:'hidden'}}>
    {map.extensionArt&&<Image accessible={false} source={extensions[map.extensionArt]} fadeDuration={0}
      resizeMode="stretch" style={[rect(0,0,width,height),pixel]}/>}
    <Image accessible={false} source={maps[map.visualId]} fadeDuration={0} resizeMode="stretch"
      style={[rect(0,0,panorama.cols*s,panorama.rows*s),pixel]}/>
    <View style={[rect(0,0,width,height),{backgroundColor:lightWash[period]||'transparent'}]}/>
    <Ripple port={map.visualId==='alder'} s={s} still={still} night={period==='night'||period==='dusk'} signal={signal}/>
    {map.furnishings.filter(thing=>thing.name==='postbox').map(thing=>
      <PassageObject key="postbox" thing={thing} s={s} area={map.visualId} book={book}/>)}
  </View>;
});
