import React from 'react';
import { Image, View } from 'react-native';
import { TRAIL_MAP_GROUPS } from '../data/trailMapGeometry';

const scenes = require('../../assets/handheld-world/waysides/pools.jpg');
const column = { tent: 0, fish: 1, market: 2, ruins: 3 };
const climate = { snow: 1, alpine: 1, 'ice-cavern': 1, arid: 2, volcanic: 2, geothermal: 2,
  petrified: 2, coast: 3, mangrove: 3, wetland: 3 };

export const hasLandscape=site=>column[site]!=null;

// Stay inside the painted frame at fractional pixel densities.
export default function DiscoveryLandscape({ route, site, phase = 0, thumbnail = false, children }) {
  if (column[site] == null) return null;
  const row = climate[TRAIL_MAP_GROUPS[route.id]] || 0;
  const rings = phase === 3 ? [42, 28, 12] : phase === 2 ? [34, 20] : phase === 1 ? [16] : [];
  return <View pointerEvents="none" testID={'landscape-' + site}
    style={{ width: thumbnail ? 64 : '100%', maxWidth: 430, alignSelf: 'center', aspectRatio: 1.56,
      overflow: 'hidden', borderRadius: 6, backgroundColor: '#273f36' }}>
    <Image source={scenes} resizeMode="stretch" fadeDuration={0} style={{ position: 'absolute',
      width: '414%', height: '430%', left: (-1.75 - column[site] * 103.5) + '%', top: (-3.75 - row * 107.5) + '%' }}/>
    {children}
    {site === 'fish' && <View style={{position:'absolute',left:'57%',top:'62%'}}>
      {rings.map(w=><View key={w} style={{position:'absolute',width:w,height:w/3,left:-w/2,top:-w/6,
        borderRadius:w,borderWidth:1.25,borderColor:'#e9fffb',opacity:0.83}}/>)}
    </View>}
  </View>;
}
