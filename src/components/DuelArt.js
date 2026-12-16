import React,{useEffect,useRef} from 'react';
import {Animated,Easing,View} from 'react-native';
import Svg,{Path,Circle} from 'react-native-svg';
import useReducedMotion from '../state/useReducedMotion';
import {motionPath,cameraCue} from '../data/duels';
import PixelText from './PixelText';
import PixelSprite from './PixelSprite';

const glyph={
  fissure:'M5 32L28 7L24 24L59 14L35 39L40 58L22 39L6 49L18 32Z',
  wave:'M2 39Q18 2 48 14L59 28Q40 15 36 32Q37 50 59 40Q24 66 2 39Z',
  arc:'M3 58Q26 7 61 4L33 29L57 24L12 51L27 33Z',
  ring:'M32 2L56 15V41L32 62L8 41V15ZM32 14L17 22V37L32 49L47 37V22Z',
  leaf:'M7 56Q2 8 58 5Q58 51 15 52L44 21Z',
  star:'M31 1L39 22L58 7L49 28L63 34L44 40L51 58L33 46L18 62L20 42L2 40L17 29L5 8L26 21Z',
  spiral:'M4 35Q-2 2 39 3Q72 10 56 44Q37 68 18 44Q9 19 39 17L47 34L34 28L29 36Q42 52 50 29Q34 1 15 24L11 54Z',
};
function useBeat(duration,reduce){
  const p=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(reduce)return undefined;
    const a=Animated.timing(p,{toValue:1,duration,easing:Easing.linear,useNativeDriver:true,isInteraction:false});
    a.start();return ()=>a.stop();
  },[duration,p,reduce]);
  return (inputRange,outputRange)=>p.interpolate({inputRange,outputRange,extrapolate:'clamp'});
}
const full={position:'absolute',left:0,top:0,right:0,bottom:0,zIndex:3,overflow:'hidden'};
export function Technique({fx,layout}){
  const reduce=useReducedMotion(), value=useBeat(990,reduce);
  if(reduce)return null;
  const {ally,enemy}=layout;
  const ax=ally.x,ay=ally.feet-ally.size*.47,bx=enemy.x,by=enemy.feet-enemy.size*.45;
  const d=Math.max(22,Math.min(75,enemy.size*.55));
  return <View pointerEvents="none" style={full} accessible={false}>
    {[2,1,0].map(i=>{
      const t=.006*fx.delay*i;
      const points=motionPath(fx,i);
      const times=points.map((_,j)=>t+j*.14/(points.length-1));
      return <Animated.View key={i} style={{position:'absolute',width:d,height:d,left:-d/2,top:-d/2,
        opacity:value([t,t+.03,t+.15,t+.34],[0,1-i*.31,1-i*.31,0]),
        transform:[{translateX:value(times,points.map(([u])=>ax+u*(bx-ax)))},{translateY:value(times,points.map(([u,v])=>ay+u*(by-ay)-v*Math.min(fx.height,enemy.size*.56)))},
          {rotate:value([t,t+.29],[fx.angle+'deg',(fx.angle+fx.spin)+'deg'])},{scale:value([t,t+.14,t+.34],[.3,1-i*.2,1.6])}]}}>
        <Svg width={d} height={d} viewBox="0 0 64 64"><Path d={glyph[fx.shape]} fillRule="evenodd" fill={fx.tint} stroke="#fff4cb" strokeWidth={2}/></Svg>
      </Animated.View>;
    })}
    {Array.from({length:fx.count},(_,i)=>{
      const a=i*6.283/fx.count,b=(.6+i%3*.3)*fx.spread*enemy.size;
      const y=enemy.feet-4;
      return <Animated.View key={'chips'+i} style={{position:'absolute',left:bx,top:y,opacity:value([.12,.17,.35,.59],[0,.96,.84,0]),
        transform:[{translateX:value([.14,.55],[0,b*Math.cos(a)])},{translateY:value([.14,.29,.57],[0,-b*(.6+.45*Math.sin(a)),3])},
          {rotate:value([.14,.58],['0deg',fx.spin*2+'deg'])}]}}>
        <Svg width={12} height={14} viewBox="0 0 12 14">
          <Path fill={fx.dust} stroke="#49344b" strokeWidth=".6" d={fx.field==='spray'?'M6 1Q17 14 6 13Q-4 14 6 1Z':fx.field==='grit'?'M1 6L6 2L11 4L10 12L3 11Z':'M1 13Q1 1 11 2Q10 12 1 13Z'}/>
        </Svg>
      </Animated.View>;
    })}
    {fx.answer && <Animated.View style={{position:'absolute',left:ax-d*.7,top:ay-d*.7,opacity:value([.59,.71,.84,.98],[0,.95,.94,0]),
      transform:[{translateX:value([.6,.78,.9],[fx.guard?0:bx-ax,0,-6])},{scale:value([.63,.82,.99],[.48,1,1.28])}]}}>
      <Svg width={d*1.4} height={d*1.4} viewBox="0 0 64 64">
        <Path fill={fx.guard?'#78e3cf80':'#ffaf6688'} stroke={fx.guard?'#befff1':'#ffe2ba'} strokeWidth="3" d={fx.guard?'M32 2L56 12V34Q55 52 32 61Q8 54 8 34V12Z':glyph.star}/>
      </Svg>
    </Animated.View>}
  </View>;
}
export function ArrivalBand({title,detail,kit}){
  const reduce=useReducedMotion(),v=useBeat(1420,reduce);
  if(reduce)return null;
  return <Animated.View pointerEvents="none" style={{position:'absolute',zIndex:5,left:'8%',right:'8%',top:'32%',alignItems:'center',
    opacity:v([0,.16,.76,1],[0,1,1,0]),transform:[{translateX:v([0,.2,.78,1],[-58,0,0,38])}]}}>
    <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:14,paddingVertical:7,backgroundColor:'#162b32f5',borderColor:'#eab76c',borderWidth:2,borderRadius:4,gap:10}}>
      {!!kit && <PixelSprite spriteKey={kit} size={42}/>}
      <View style={{flexShrink:1}}><PixelText size="tiny" color="#ffd58e">{title}</PixelText>
      <PixelText size="body" color="#fff5db">{detail}</PixelText></View>
    </View>
  </Animated.View>;
}
export function EvolutionHalo({tint}){
  const reduce=useReducedMotion(),v=useBeat(2500,reduce);
  if(reduce)return null;
  return <Animated.View pointerEvents="none" style={{position:'absolute',width:160,height:160,top:-32,left:-32,
    opacity:v([0,.38,.63,1],[0,.9,.85,0]),transform:[{rotate:v([0,1],['0deg','130deg'])},{scale:v([0,.45,.57,1],[.72,1,.38,1.15])}]}}>
    <Svg width={160} height={160} viewBox="0 0 160 160">
      <Circle cx="80" cy="80" r="63" fill="none" stroke={tint} strokeWidth="2" strokeDasharray="7 4"/>
      {Array.from({length:10},(_,i)=><Path key={i} d="M80 2L85 13L80 27L75 13Z" fill={i%2?tint:'#ffe8a8'} transform={'rotate('+i*36+' 80 80)'}/>)}
    </Svg>
  </Animated.View>;
}

// Drive the field, both bodies and contact compression from the same
// advance. Keep all gauges outside so they never move with the camera.
export function useImpactCamera(fx,counter,width,reduce){
  const advance=useRef(new Animated.Value(0)).current;
  const answer=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(!fx||reduce)return;
    advance.setValue(0);
    const run=Animated.timing(advance,{toValue:1,duration:510,easing:Easing.linear,useNativeDriver:true,isInteraction:false});
    run.start();return ()=>run.stop();
  },[fx,advance,reduce]);
  useEffect(()=>{
    if(!counter||reduce)return;
    answer.setValue(0);
    const run=Animated.timing(answer,{toValue:1,duration:510,easing:Easing.linear,useNativeDriver:true,isInteraction:false});
    run.start();return ()=>run.stop();
  },[counter,answer,reduce]);
  if(reduce||(!fx&&!counter))return {camera:[],ally:[],enemy:[]};
  const a=cameraCue(fx,width),b=cameraCue(fx,width,true);
  const track=(p,outputRange)=>p.interpolate({inputRange:[0,.16,.275,.38,.63,1],outputRange});
  const zoom=(p,c)=>track(p,[1,1.012,c.zoom,c.zoom,1.012,1]);
  const pan=(p,c)=>track(p,[0,0,c.pan,c.pan*.65,0,0]);
  const body=(p,q,c)=>[
    {translateY:track(p,[0,-c.lift*.65,-c.lift,-c.lift*.41,0,0])},
    {rotate:track(q,['0deg','0deg','0deg',c.lean+'deg',(-c.lean*.23)+'deg','0deg'])},
    {scaleY:track(q,[1,1,1,.93,1.017,1])}];
  return {camera:[{translateX:Animated.add(pan(advance,a),pan(answer,b))},
    {scale:Animated.multiply(zoom(advance,a),zoom(answer,b))}],
    ally:body(advance,answer,b),enemy:body(answer,advance,a)};
}

export function GrowthOrbit({signature,shade}){
  const reduce=useReducedMotion(),v=useBeat(2480,reduce);
  if(reduce)return null;
  const count=signature.count;
  return <Animated.View pointerEvents="none" style={{position:'absolute',top:-32,left:-32,width:160,height:160,
    opacity:v([0,.15,.48,.61,.92,1],[0,.8,1,.93,.5,0]),transform:[
      {rotate:v([0,.5,1],['0deg',signature.turn*.6+'deg',signature.turn+'deg'])},
      {scale:v([0,.22,.5,.8,1],[.91,.83,.25,1,1.14])}]}}>
    <Svg width={160} height={160} viewBox="0 0 160 160">
      {Array.from({length:count},(_,i)=><Path key={i} fill={i%2?shade:'#fff1be'} d={glyph[signature.shape]}
        transform={'rotate('+(signature.tilt+360*i/count)+' 80 80) translate(71 6) scale(.28)'}/>)}
    </Svg>
  </Animated.View>;
}
