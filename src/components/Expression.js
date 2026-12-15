import React,{useEffect,useRef} from 'react';
import {Animated} from 'react-native';
import Svg,{G,Path,Ellipse,Circle} from 'react-native-svg';
import {eyelines} from '../data/eyelines';

// Geometry is authored per face, in the atlas's own pixel space. The gesture
// clock never requests a game tick or advances the walking animation.
export default function Expression({art,size,pose,reduce}){
  const beat=useRef(new Animated.Value(0)).current;
  const points=eyelines[art.fieldKey];
  const sleep=pose==='sleep',happy=['love','pet','play','meet','rest','sit','celebrate'].includes(pose);
  const speed=sleep?1590:happy?640:910;
  useEffect(()=>{
    if(reduce||!points)return undefined;
    const a=Animated.loop(Animated.sequence([1,0].map(toValue=>Animated.timing(beat,{toValue,duration:speed,isInteraction:false,useNativeDriver:true}))));
    a.start();return ()=>a.stop();
  },[beat,speed,reduce,points]);
  if(!points||art.slot!==0||art.sleepDrawing)return null;
  const [tint,y,r,...eyes]=points;
  const [,,w,h]=art.frame,k=size/Math.max(w,h);
  const mirror=art.mirror?-1:1;
  return <Animated.View pointerEvents="none" style={{position:'absolute',left:(size-w*k)/2,bottom:0,width:w*k,height:h*k,
    transform:[{scaleX:mirror}],opacity:reduce?1:beat.interpolate({inputRange:[0,1],outputRange:[sleep?.92:happy?.87:.47,1]})}}>
    <Svg width={w*k} height={h*k} viewBox={'0 0 '+w+' '+h}>
      {eyes.map((x,i)=><G key={i} transform={'translate('+x+' '+y+') scale('+r/10+')'}>
        {sleep||happy&&!(i&&pose==='meet')?<G>
          <Ellipse rx="11.2" ry="12.1" fill={tint}/>
          <Path d={sleep?'M-10 -2 Q0 7 10 -2':'M-9 2 Q0 -9 9 2'} stroke="#352332" strokeWidth="3.4" strokeLinecap="round" fill="none"/>
          {sleep?<Path d="M-8 0l-3 2m17-1 3 2" stroke="#352332" strokeWidth="1.4"/>:<Ellipse cy="8" rx="6" ry="2.8" fill="#f68667" opacity=".6"/>}
        </G>:<G>
          <Circle cx="-2" cy="-2" r="3.3" fill="#fff9d8"/>
          <Path d="M-4 -4L0 -16L3 -5L14 -2L3 0L0 10L-3 0L-13 -2Z" fill="#fff0a6"/>
        </G>}
      </G>)}
    </Svg>
  </Animated.View>;
}
