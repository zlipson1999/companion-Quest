import React, {memo} from 'react';
import {Image, Platform} from 'react-native';
import {pixelFinish} from '../data/artDirection';

// Each place has its own terrain painting and measured navigation plan.
// The gates, board, bench and road signs are live, depth-sorted objects.
const paintings={
  sunkist:require('../../assets/handheld-world/junctions-v27/sunkist.png'),
  pinecross:require('../../assets/handheld-world/junctions-v27/pinecross.png'),
  alder:require('../../assets/handheld-world/junctions-v27/alder.png'),
  fenlight:require('../../assets/handheld-world/junctions-v27/fenlight.png'),
  coppervale:require('../../assets/handheld-world/junctions-v27/coppervale.png'),
  amberwick:require('../../assets/handheld-world/junctions-v27/amberwick.png'),
  ringhaven:require('../../assets/handheld-world/junctions-v27/ringhaven.png'),
};
const pixel=pixelFinish(Platform.OS);
export default memo(function JunctionArt({map,s}){
  return <Image accessible={false} pointerEvents="none" source={paintings[map.junction]}
    fadeDuration={0} resizeMode="stretch"
    style={[{position:'absolute',width:s*map.cols,height:s*map.rows},pixel]}/>;
});
