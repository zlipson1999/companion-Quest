// Foot-anchored gestures. Preserve the source atlas and the walking pose.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import useReducedMotion from '../state/useReducedMotion';
import CroppedSprite from './CroppedSprite';
import {pivotFace} from '../data/streetWalk';
import { illustratedArtFor } from '../data/characterArt';

export function useTurning(facing, still){
  const prev=useRef(facing);
  const [pivot,setPivot]=useState(null);
  React.useLayoutEffect(()=>{
    const between=pivotFace(prev.current,facing);
    prev.current=facing;
    if(still || between===facing){setPivot(null);return;}
    setPivot(between);
    const id=setTimeout(()=>setPivot(null),58);
    return ()=>clearTimeout(id);
  },[facing,still]);
  return pivot || facing;
}

export function useExerciseCadence(active) {
  const [foot, setFoot] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setFoot((n) => (n + 1) % 4), 260);
    return () => clearInterval(timer);
  }, [active]);
  return active ? [1, 0, 2, 0][foot] : 0;
}

// The same few body beats are shared across a crowd. Percentages keep
// them foot-anchored at either zoom without starting a JS timer per NPC.
const sway = (height, turn, scale=1) => ({ animationKeyframes:{
  '0%':{transform:'translateY(0) rotate('+(-turn)+'deg) scaleY('+scale+')'},
  '100%':{transform:'translateY('+(-height)+'%) rotate('+turn+'deg) scaleY('+(scale-.018)+')'},
} });
const poses = Platform.OS === 'web' && StyleSheet.create({
  stretch:{animationKeyframes:{
    '0%':{transform:'rotate(0deg)'},'32%':{transform:'rotate(-9deg) translateY(-2%)'},
    '60%':{transform:'rotate(-9deg) translateY(-2%)'},'100%':{transform:'rotate(0deg)'}}},
  listen:sway(.5,1.8),
  rest:sway(2,0), sit:sway(2,0,.82), sleep:sway(2,0,.68), talk:sway(2,5),
  exercise:sway(5,-5), hop:sway(15,0), bounce:sway(20,0),
  accent:{animationKeyframes:{'0%':{transform:'translateY(0)'},'100%':{transform:'translateY(-18%)'}}},
  splash:{animationKeyframes:{'0%':{opacity:.92,transform:'scale(.45)'},'100%':{opacity:.15,transform:'scale(1.16)'}}},
  flutter:{animationKeyframes:{
    '0%':{transform:'translate(-70%,0) scaleX(1)'},'20%':{transform:'translate(-39%,-18%) scaleX(.5)'},
    '40%':{transform:'translate(-8%,-36%) scaleX(1)'}, '60%':{transform:'translate(23%,-54%) scaleX(.5)'},
    '80%':{transform:'translate(54%,-72%) scaleX(1)'}, '100%':{transform:'translate(85%,-90%) scaleX(.5)'},
  }},
});
const Motion = poses ? View : Animated.View;
const repeat = ms => ({ animationIterationCount:'infinite', animationDirection:'alternate',
  animationDuration:ms+'ms', animationTimingFunction:'ease-in-out' });

function Butterfly({ s, progress, reduce }) {
  return <Motion style={[{position:'absolute', bottom:s, left:s*.25},
    poses ? !reduce && [poses.flutter,repeat(260)] : { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -s * .48] }) },
      { translateX: progress.interpolate({ inputRange: [0, .5, 1], outputRange: [-.38*s, .04*s, .46*s] }) },
      { scaleX: progress.interpolate({ inputRange: [0, .18, .4, .6, .8, 1], outputRange: [1, .5, 1, .5, 1, .5] }) }] }]}>
    <Svg width={s*.54} height={s*.54} viewBox="0 0 16 16">
      <Path d="M1 2H5V4H7V7H9V4H11V2H15V8H13V10H14V13H10V11H6V13H2V10H3V8H1Z" fill="#ffd75b" stroke="#432319" strokeWidth={1.4}/>
      <Path d="M3 4H5V7H3ZM11 4H13V7H11ZM7 6H9V12H7Z" fill="#993414"/>
    </Svg>
  </Motion>;
}

// Fold a player's legs using the raised knees and soles from the same
// outfit's walk cycle. Keep the idle upper body and its wearable layers.
// All measurements below are in tiles, relative to a 1.6-tile character.
function SeatedTrainer({s,body,facing}){
  const {spriteKey,outfit,palette}=body.props;
  const kit=illustratedArtFor(spriteKey,{outfit,palette});
  if(!kit?.frames)return body;
  const piece=(index,x,w,offset,height)=>(
    <View style={{position:'absolute',bottom:0,left:x*s,width:w*s,height:height*s,overflow:'hidden'}}>
      <View style={{position:'absolute',bottom:0,left:-offset*s}}>
        <CroppedSprite art={{...kit,frame:kit.frames[index]}} size={1.6*s/kit.aspect}/>
      </View>
    </View>
  );
  return <View style={{width:1.6*s/kit.aspect,height:s*1.39}}>
    <View style={{height:1.19*s,overflow:'hidden'}}>{body}</View>
    {facing==='left'
      ? piece(1,.12,.50,.28,.41)
      : <>{piece(8,.19,.34,.26,.42)}{piece(4,.535,.34,.43,.42)}</>}
  </View>;
}

export function LifePose({ pose, s, children, walker = false, seatFacing }) {
  const reduce = useReducedMotion();
  const phase = useRef(new Animated.Value(0)).current;
  const fast = ['exercise','run','celebrate','splash','chase'].includes(pose);
  const beat = pose==='stretch' ? 1550 : pose==='listen'?950 : fast ? 260 : pose === 'sleep' || pose === 'sit' ? 1400 : 620;
  useEffect(() => {
    if (poses) return undefined;
    phase.setValue(0);
    if (!pose || reduce) return undefined;
    const tween = (toValue) => Animated.timing(phase, { toValue, duration: beat, easing: Easing.inOut(Easing.quad),
      useNativeDriver: Platform.OS !== 'web', isInteraction: false });
    const loop = Animated.loop(Animated.sequence([tween(1), tween(0)]));
    loop.start();
    return () => loop.stop();
  }, [pose, beat, phase, reduce]);
  if (!pose) return children;
  const custom=['sproutle','emberkit','dewbble'].includes(children?.props?.spriteKey || children?.props?.children?.props?.spriteKey);
  const seated=walker && pose==='sit';
  const sitting = pose === 'sit' || pose === 'sleep';
  const offset = custom||seated ? 0 : pose === 'sleep' ? .32 : sitting ? .18 : 0;
  const height = pose==='stretch'?0:pose === 'exercise' ? .085 : fast ? .24 : .025;
  const turn = pose==='stretch'?8:pose==='listen'?1.8:pose === 'watch' || pose === 'talk' ? 5 : pose === 'exercise' ? -5 : 0;
  const body = pose==='stretch'||pose==='listen'?pose:(custom || seated) && sitting ? 'rest' : pose === 'exercise' ? 'exercise' : sitting ? pose : turn ? 'talk' : fast ? walker ? 'hop' : 'bounce' : 'rest';
  const interpolate = (a,b) => phase.interpolate({ inputRange: [0,1], outputRange: [a,b] });
  const accent = pose === 'sleep' ? 'zZ' : pose === 'watch' ? '?' : pose === 'celebrate' ? '!' : pose === 'meet' || pose === 'love' ? '♥' : pose === 'find' ? '✦' : '';
  return <View pointerEvents="none" style={{ alignItems:'center', justifyContent:'flex-end' }}>
    <Motion style={[{ transformOrigin:'bottom center' }, poses
      ? reduce ? { transform:[{scaleY:1-offset}] } : [poses[body],repeat(beat)]
      : { transform:[
      { translateY: interpolate(0, -height * s) }, { rotate: interpolate(-turn + 'deg', turn + 'deg') },
      { scaleY: interpolate(1 - offset, 1 - offset + (pose==="stretch"?.027:-.018)) },
    ] }]}>{seated && seatFacing ? <SeatedTrainer s={s} body={children} facing={seatFacing}/> : seated ? <View style={{alignItems:'center'}}>
        <View style={{height:1.08*s,overflow:'hidden'}}>{children}</View>
        <Svg width={s*.93} height={s*.38} viewBox="0 0 24 10" style={{marginTop:-s*.08}}>
          <Path fill="#2c202b" d="M1 1H23V8H20V10H4V8H1Z"/>
          <Path fill="#526070" d="M3 2H10V6H5V5H3ZM14 2H21V5H19V6H14Z"/>
          <Path fill="#ad7249" d="M7 5H11V9H5V7H7ZM13 5H17V7H19V9H13Z"/>
          <Path fill="#ebbb75" d="M6 7H9V8H6ZM15 7H18V8H15Z"/>
        </Svg>
      </View>:children}</Motion>
    {walker && pose==='talk'?<Motion style={[{position:'absolute',right:-.1*s,bottom:.52*s},poses&&!reduce?[poses.accent,repeat(510)]:null]}>
      <Svg width={.43*s} height={.43*s} viewBox="0 0 12 12"><Path fill="#43202a" d="M1 3H4V1H7V3H10V8H8V11H3V8H1Z"/><Path fill="#efb57c" d="M2 4H5V2H6V5H8V4H9V7H7V9H4V7H2Z"/></Svg>
    </Motion>:null}
    {accent ? <Motion style={[{ position:'absolute', bottom:s * (walker ? 1.62 : 1.18), minWidth:16, aspectRatio:1,
      justifyContent:'center', alignItems:'center', borderRadius:10, backgroundColor:'#ffedc1', borderWidth:1, borderColor:'#553118' },
      poses ? !reduce && [poses.accent,repeat(beat)] : { transform:[{ translateY:interpolate(0,-s*.12) }] }]}>
      <Text style={{ fontWeight:'900', fontSize:Math.max(11, Math.min(18, s * .38)), color:accent === '♥' ? '#ae263e' : '#4a3529' }}>{accent}</Text>
    </Motion> : null}
    {pose === 'chase' ? <Butterfly progress={phase} s={s} reduce={reduce} /> : null}
    {pose === 'splash' ? <Motion style={[{ position: 'absolute', bottom:0, width:s*1.2, height:s*.32,
      borderColor:'#b7ecfc', borderWidth:2, borderRadius:s }, poses ? !reduce && [poses.splash,repeat(beat)] :
        {opacity:interpolate(.92,.15), transform:[{ scale:interpolate(.45,1.16) }]}]} /> : null}
  </View>;
}

