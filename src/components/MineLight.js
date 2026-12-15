import {pixelFinish,objectShadow} from '../data/artDirection';
import React,{memo,useEffect,useRef} from 'react';
import {Animated,View,Image,Platform} from 'react-native';
import Svg,{Ellipse,Defs,RadialGradient,Stop,Path} from 'react-native-svg';
import useReducedMotion from '../state/useReducedMotion';
const kit=require('../../assets/handheld-world/glimmerdeep/mine-kit.png');
const box=(left,top,width,height)=>({position:'absolute',left,top,width,height});
const cells={
  rock:[44,14,330,336,1.14], plate:[442,80,367,262,1.20], lit:[866,14,348,336,1.14],
  geode:[53,461,289,258,1.05],car:[425,390,390,373,1.51],winch:[855,406,387,346,1.42],
  ledger:[43,780,365,452,1.21], crystal:[472,799,288,430,1.04], lantern:[877,770,290,469,1.02],
};
export function MineObject({thing,s}) {
  const {x,y,art,interaction}=thing;
  const [left,top,w,h,width]=cells[art], k=s*width/w;
  return <View accessible={!!interaction} accessibilityRole="image" accessibilityLabel={interaction?.label} style={box((x+.5)*s-w*k/2,(y+1.04)*s-h*k,w*k,h*k)}>
    <View style={objectShadow(w*k,h*k,s)}/>
    <View style={[box(0,0,w*k,h*k),{overflow:'hidden'}]}>
      <Image source={kit} fadeDuration={0} resizeMode="stretch" accessible={false} style={[box(-left*k,-top*k,1254*k,1254*k),pixelFinish(Platform.OS)]}/>
    </View>
  </View>;
}
export const MineLight=memo(function MineLight({s,area,still}) {
  const reduce=useReducedMotion();
  const clock=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(reduce||still)return undefined;
    const pulse=Animated.loop(Animated.sequence([1,0].map(toValue=>Animated.timing(clock,{toValue,duration:1680,useNativeDriver:true,isInteraction:false}))));
    pulse.start();return ()=>pulse.stop();
  },[clock,reduce,still]);
  const vault=area==='vault';
  const anchors={vault:[[12.5,3.8,6],[5,5,3],[21,5,3]],lantern:[[10,2,3],[15,2,3],[12,15,2]],mirror:[[6,11,3],[18,11,3]],windrise:[[12,4,5],[18,15,2]]}[area]||[];
  return <Animated.View pointerEvents="none" style={[box(0,0,s*25,s*25),{opacity:clock.interpolate({inputRange:[0,1],outputRange:[.28,.77]})}]}>
    {anchors.map(([x,y,r],i)=><Svg key={i} style={box((x-r)*s,(y-r)*s,2*r*s,2*r*s)} width={2*r*s} height={2*r*s} viewBox="0 0 100 100">
      <Defs><RadialGradient id={'glow'+i}><Stop offset="0" stopColor={(vault?i===0:area!=='mirror'&&i!==2)?'#ffd15f':'#6ffbff'} stopOpacity=".7"/><Stop offset="1" stopColor="#fcdf9a" stopOpacity="0"/></RadialGradient></Defs>
      <Ellipse cx="50" cy="50" rx="50" ry="50" fill={'url(#glow'+i+')'}/>
    </Svg>)}
    {vault && [5.05,21.3].map(x=><Animated.View key={x} style={[box((x-1)*s,.8*s,s*2,s*5),{transform:[{translateY:clock.interpolate({inputRange:[0,1],outputRange:[-s*.22,s*.25]})}]}]}>
      <Svg width={s*2} height={s*5} viewBox="0 0 40 100"><Path d="M14 5v41M20 40v27M24 21v26M15 64v16M7 86q12-4 26 0M13 91q9 3 16 0" fill="none" stroke="#dcffff" strokeWidth="1.8"/></Svg>
    </Animated.View>)}
  </Animated.View>;
});
