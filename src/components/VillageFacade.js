import React,{memo} from 'react';
import {Image,Platform,View} from 'react-native';
import {pixelFinish} from '../data/artDirection';
import {villageFacades} from '../data/villageFacades';

const atlases={
  fenlight:require('../../assets/handheld-world/town-facades-v28/fenlight.png'),
  coppervale:require('../../assets/handheld-world/town-facades-v28/coppervale.png'),
  amberwick:require('../../assets/handheld-world/town-facades-v28/amberwick.png'),
  ringhaven:require('../../assets/handheld-world/town-facades-v28/ringhaven.png'),
};
const pixel=pixelFinish(Platform.OS);

// The original transparent atlas stays intact. Each measured cell is clipped
// at runtime; the same crop and step anchor place the doorway on the street.
export default memo(function VillageFacade({id,width,height}){
  const spec=villageFacades[id];
  if(!spec)return null;
  const [x,y,w,h]=spec.crop,sx=width/w,sy=height/h;
  return <View pointerEvents="none" style={{width,height,overflow:'hidden'}}>
    <Image accessible={false} source={atlases[spec.town]} fadeDuration={0} resizeMode="stretch"
      style={[{position:'absolute',left:-x*sx,top:-y*sy,width:1254*sx,height:1254*sy},pixel]}/>
  </View>;
});
