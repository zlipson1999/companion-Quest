// Sky, then haze, then the ground's own colour. One painter for the trail,
// the challenge stage, and the slack above Sunkist Lane.
//
// The first version was a flat hex plus a 4px line. That is a seam. Bands
// that are equal-height also read as a gradient tool, so the sky steps are
// weighted toward the zenith and the haze is a handful of hard-edged mixes
// that sit ON the join — half in the air, half over the first ground pixels.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import { hazeBands, skyBands } from '../data/sceneSky';
import { useSceneTone } from '../state/useDaylight';

const HAZE_PX = 4;

export default function HorizonSky({
  tone = 'maple',
  horizon = 0.18,
  fillBelow = false,
}) {
  // The tone as it is at this hour — one painter for the sky means one place
  // the clock has to reach for every trail, the stage and the lane.
  const t = useSceneTone(tone);
  const sky = useMemo(() => skyBands(t), [t]);
  const haze = useMemo(() => hazeBands(t), [t]);
  const skyH = `${horizon * 100}%`;
  const hazeTop = haze.length * HAZE_PX;
  const overlap = Math.floor(haze.length / 2) * HAZE_PX;

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {fillBelow ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: skyH, bottom: 0, backgroundColor: t.ground }} />
      ) : null}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: skyH, overflow: 'hidden' }}>
        {sky.map((band, i) => (
          <View key={i} style={{ flex: band.weight, backgroundColor: band.color }} />
        ))}
        {/* Rounded native cloud shapes inherit the time-of-day palette. */}
        {[{ left: '8%', top: '22%', width: '23%' }, { left: '48%', top: '9%', width: '18%' }, { left: '76%', top: '39%', width: '29%' }].map((cloud, index) => (
          <View key={index} style={{ position: 'absolute', ...cloud, height: '24%', opacity: 0.48 }}>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%', borderRadius: 50, backgroundColor: t.haze }} />
            <View style={{ position: 'absolute', left: '17%', top: 0, width: '42%', height: '88%', borderRadius: 70, backgroundColor: t.haze }} />
            <View style={{ position: 'absolute', right: '12%', top: '18%', width: '36%', height: '75%', borderRadius: 70, backgroundColor: t.haze }} />
          </View>
        ))}
      </View>
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: skyH,
          marginTop: -overlap,
          height: hazeTop,
        }}
      >
        {haze.map((color, i) => (
          <View key={i} style={{ height: HAZE_PX, backgroundColor: color }} />
        ))}
      </View>
    </View>
  );
}
