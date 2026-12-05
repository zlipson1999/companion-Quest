import React from 'react';
import { View } from 'react-native';

// The same green cloth cover and brass clasp appear on the desk and in the bag.
export default function TrailManualMark({ size }) {
  const width = Math.round(size * 0.72);
  const unit = Math.max(1, Math.round(size / 16));
  return <View pointerEvents="none" style={{ width, height: size, backgroundColor: '#244532',
    borderColor: '#192A20', borderWidth: unit }}>
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: unit, height: unit * 2, backgroundColor: '#D8C89D' }} />
    <View style={{ position: 'absolute', top: unit, bottom: unit * 3, left: unit, width: unit, backgroundColor: '#679563' }} />
    <View style={{ position: 'absolute', right: 0, top: unit * 3, width: unit * 3, height: unit * 2, backgroundColor: '#D4A553' }} />
  </View>;
}
