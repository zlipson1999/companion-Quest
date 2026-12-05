// A final challenge retains the exact ground and camera used for arrival.
import React from 'react';
import { View } from 'react-native';
import { TrailGround } from './TrailTerrain';

export default function TrailClearingStage({ frame, children, style }) {
  return <View testID="trail-clearing-battle-stage"
    style={[{ flex: 1, overflow: 'hidden', backgroundColor: '#233d3b' }, style]}>
    {frame ? <TrailGround layout={frame.trailLayout} frame={frame.trailFrame} /> : null}
    <View style={{ flex: 1 }}>{children}</View>
  </View>;
}
