import React, {memo} from 'react';
import {Image, Platform} from 'react-native';
import {pixelFinish} from '../data/artDirection';

// One texture per square. All people, walking targets, weather and the
// time-of-day wash are live layers shared with the rest of the town.
const paintings={
  sunkist:require('../../assets/handheld-world/junctions/sunkist.jpg'),
  pinecross:require('../../assets/handheld-world/junctions/pinecross.jpg'),
  alder:require('../../assets/handheld-world/junctions/alder.jpg'),
  fenlight:require('../../assets/handheld-world/junctions/fenlight.jpg'),
  coppervale:require('../../assets/handheld-world/junctions/coppervale.jpg'),
  amberwick:require('../../assets/handheld-world/junctions/amberwick.jpg'),
  ringhaven:require('../../assets/handheld-world/junctions/ringhaven.jpg'),
};
const pixel=pixelFinish(Platform.OS);
export default memo(function JunctionArt({map,s}){
  return <Image accessible={false} pointerEvents="none" source={paintings[map.junction]}
    fadeDuration={0} resizeMode="stretch"
    style={[{position:'absolute',width:s*map.cols,height:s*map.rows},pixel]}/>;
});
