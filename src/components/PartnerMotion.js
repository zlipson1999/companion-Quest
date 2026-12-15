import React,{memo,useRef,useEffect,useMemo} from 'react';
import {Animated,Platform,View} from 'react-native';
import {gaitOf} from '../data/bondArts';
import useReducedMotion from '../state/useReducedMotion';

// Feet stay anchored to the same collision cell. The gait rides on top of
// the illustrated walk frames and stops when the game loses focus.
export default memo(function PartnerMotion({member,s,walking,pose,children}){
  const reduce=useReducedMotion(), phase=useRef(new Animated.Value(0)).current;
  const {rise,turn,pace,key}=gaitOf(member);
  const active=pose==='celebrate'||pose==='chase';
  const sleep=pose==='sleep'||pose==='sit';
  const span=walking?pace*.56:sleep?1570:active?pace*.82:pace*2.3;
  const lift=sleep?.6:walking?rise*.48:active?rise*1.35:key==='glide'?rise*.78:rise*.22;
  const angle=sleep?turn*.45:active?turn:turn*.35;
  const css=useMemo(()=>({transformOrigin:'bottom center',animationDuration:Math.round(span)+'ms',animationDirection:'alternate',
    animationTimingFunction:'ease-in-out',animationIterationCount:'infinite',animationKeyframes:{
      '0%':{transform:'rotate('+(-angle)+'deg)'},
      '100%':{transform:'translateY(-'+lift+'%) rotate('+angle+'deg)'},
    }}),[span,lift,angle]);
  useEffect(()=>{
    if(Platform.OS==='web'||reduce)return undefined;
    const loop=Animated.loop(Animated.sequence([1,0].map(toValue=>Animated.timing(phase,{toValue,duration:span,isInteraction:false,useNativeDriver:true}))));
    loop.start();return ()=>loop.stop();
  },[reduce,phase,span]);
  const style=reduce?{}:Platform.OS==='web'?css:{transform:[{translateY:phase.interpolate({inputRange:[0,1],outputRange:[0,-lift*s/100]})},
    {rotate:phase.interpolate({inputRange:[0,1],outputRange:[-angle+'deg',angle+'deg']})}]};
  return <Animated.View style={style}>{children}
    {member.gem && <View pointerEvents="none" style={{position:'absolute',top:0,right:0,width:s*.17,height:s*.17,backgroundColor:member.gem,borderWidth:1,borderColor:'#fff5c9',transform:[{rotate:'45deg'}]}}/>}
  </Animated.View>;
});
