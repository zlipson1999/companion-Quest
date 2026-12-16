import React,{useEffect,useRef} from 'react';
import { Animated, Image, Platform, StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { clothingArtFor } from '../data/clothingArt';
import { packColors as p } from '../theme/packColors';

export function CarriedPack({ facing, width, height }) {
  const profile = facing === 'left' || facing === 'right';
  return <Svg testID="character-backpack" width={width} height={height} viewBox="0 0 32 48"
    style={{ position: 'absolute', left: 0, top: 0 }}>
    {facing === 'up' ? <G>
      <Path d="M13 23V21H19V23" fill="none" stroke={p.edge} strokeWidth="2" />
      <Path d="M8 25H10V37H8ZM22 25H24V37H22Z" fill={p.leatherDark} />
      <Path d="M11 23H21V24H23V37H21V39H10V37H9V25H11Z" fill={p.edge} />
      <Rect x="10" y="25" width="12" height="12" fill={p.leather} />
      <Rect x="11" y="24" width="10" height="6" fill={p.leatherLight} />
      <Path d="M11 29H21V31H11Z" fill={p.leatherDark} />
      <Path d="M13 32H20V36H12V33H13Z" fill={p.leatherDark} />
      <Rect x="13" y="32" width="6" height="3" fill={p.leatherLight} />
      <Rect x="15" y="27" width="3" height="5" fill={p.brassDark} />
      <Rect x="15" y="28" width="3" height="2" fill={p.brass} />
      <Path d="M11 26V28M21 32V35" stroke={p.stitch} strokeWidth="0.7" />
    </G> : profile ? <G transform={facing === 'right' ? 'translate(32 0) scale(-1 1)' : undefined}>
      <Path d="M20 24H25V26H27V36H25V38H21V36H20Z" fill={p.edge} />
      <Rect x="21" y="26" width="5" height="10" fill={p.leather} />
      <Rect x="21" y="25" width="4" height="5" fill={p.leatherLight} />
      <Rect x="24" y="31" width="2" height="4" fill={p.leatherDark} />
      <Path d="M18 25H20V33H18ZM17 33H20V35H17Z" fill={p.leatherDark} />
      <Rect x="18" y="28" width="2" height="2" fill={p.brass} />
    </G> : <G>
      <Path d="M9 24H11V32H12V35H10V33H9ZM21 24H23V33H22V35H20V32H21Z" fill={p.edge} />
      <Path d="M10 24H11V32H10ZM21 24H22V32H21Z" fill={p.leatherLight} />
      <Rect x="10" y="29" width="2" height="2" fill={p.brass} />
      <Rect x="20" y="29" width="2" height="2" fill={p.brass} />
    </G>}
  </Svg>;
}

export default function CharacterWearables({ art, size, outfit, backpack, still }) {
  if (art.kind !== 'person') return null;
  const [,, frameWidth, frameHeight] = art.frame;
  const extent = art.extent || [frameWidth, frameHeight];
  const targetHeight = size * art.aspect;
  const scale = Math.min(size / extent[0], targetHeight / extent[1]);
  const width = frameWidth * scale;
  const height = frameHeight * scale;
  const facing = art.direction || 'down';
  const garment = clothingArtFor(outfit, facing);
  const profile = facing === 'left' || facing === 'right';
  // These anchors belong to the cropped BODY, not the atlas cell. They follow
  // its actual standing/stride pose so clothes never float during a footstep.
  const top = height * (art.pose ? 0.485 : 0.49);
  const clothWidth = width * (profile ? 0.61 : 0.82);
  const clothHeight = height * 0.285;
  const clothLeft = width * (profile ? (facing === 'left' ? 0.22 : 0.17) : 0.09);
  return <View testID="character-wearables" pointerEvents="none" style={{ position: 'absolute',
    width, height, left: (size - width) / 2, top: targetHeight - height }}>
    {!still && !art.pose && facing==='down' && lids[art.person] && height>=32 ? <Eyelids art={art} width={width} height={height}/> : null}
    {garment ? <View testID="character-clothing" style={{ position: 'absolute', left: clothLeft, top,
      width: clothWidth, height: clothHeight, overflow: 'hidden' }}>
      <Image source={garment.source} fadeDuration={0} resizeMode="stretch" style={{ position: 'absolute',
        left: -garment.frame[0] * clothWidth / garment.frame[2], top: -garment.frame[1] * clothHeight / garment.frame[3],
        width: garment.sheet[0] * clothWidth / garment.frame[2], height: garment.sheet[1] * clothHeight / garment.frame[3],
        ...(Platform.OS === 'web' ? { imageRendering: 'pixelated' } : {}) }} />
    </View> : null}
    {backpack ? <CarriedPack facing={facing} width={width} height={height} /> : null}
  </View>;
}

// Standing eye bounds measured on each front-facing crop. Use the same
// registration as the outfit, so a change of zoom never offsets the lids.
const lids = {
  coach_maple:[.414,.625,.334,.061,'#ed9a53'],
  hero_rowan:[.384,.629,.379,.077,'#f5a266'],
  hero_man:[.399,.616,.372,.077,'#ffb876'],
  hero_woman:[.432,.644,.406,.075,'#ffbe84'],
  hero_nonbinary:[.406,.638,.353,.078,'#ffc284'],
};
const eyelidStyle=Platform.OS==='web' && StyleSheet.create({close:{
  animationKeyframes:{'0%, 95%, 100%':{opacity:0},'96%, 99%':{opacity:1}},
  animationIterationCount:'infinite',animationTimingFunction:'steps(1,end)'}});
function Eyelids({art,width,height}) {
  const phase=useRef(new Animated.Value(0)).current;
  const cycle=3480+(art.frame[0]*37)%1440;
  useEffect(()=>{
    if(eyelidStyle)return;
    const loop=Animated.loop(Animated.sequence([Animated.delay(cycle-125),
      Animated.timing(phase,{toValue:1,duration:36,isInteraction:false,useNativeDriver:true}),
      Animated.delay(60),Animated.timing(phase,{toValue:0,duration:29,isInteraction:false,useNativeDriver:true})]));
    loop.start();
    return ()=>loop.stop();
  },[cycle,phase]);
  const [a,b,y,h,skin]=lids[art.person];
  return <Animated.View pointerEvents="none" style={[{position:'absolute',top:(y-h*.57)*height,left:0,width,height:h*1.17*height},
    eyelidStyle?[eyelidStyle.close,{animationDuration:cycle+'ms',opacity:0}]:{opacity:phase}]}>
    {[a,b].map(x=><View key={x} style={{position:'absolute',left:(x-.042)*width,width:width*.084,height:'100%',backgroundColor:skin}}>
      <View style={{top:'52%',height:Math.max(1,height*.012),backgroundColor:'#4c241e'}}/>
    </View>)}
  </Animated.View>;
}
