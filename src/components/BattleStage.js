// Broad pixel-art clearings give every companion a continuous solid floor.
// The battle layout and actor APIs remain independent of the scenery.
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { shade } from '../theme';
import { veilFor } from '../data/daylight';
import useDaylight, { useSceneTone } from '../state/useDaylight';
import SceneBackdrop from './SceneBackdrop';
import { battleSceneArtFor } from '../data/battleSceneArt';
import { battleSceneCrop } from '../data/battleSceneFrame';

const fill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };

export function Platform({ width = 96, tone = 'grass' }) {
  const t = useSceneTone(tone);
  const rowHeight = Math.max(1, Math.round(width * 0.018));
  const height = rowHeight * 6;
  const rows = [0.46, 0.76, 0.94, 1, 0.84, 0.54];
  return (
    <View pointerEvents="none" style={{ width, height, alignItems: 'center', justifyContent: 'center', marginTop: -rowHeight }}>
      {rows.map((fraction, index) => <View key={index} style={{
        width: Math.max(1, Math.round(width * fraction)), height: rowHeight,
        backgroundColor: `${shade(t.disc, -0.65)}${index === 2 || index === 3 ? '70' : '48'}`,
      }} />)}
    </View>
  );
}

export default function BattleStage({ tone = 'grass', groundAt, children, style }) {
  const t = useSceneTone(tone);
  const phase = useDaylight();
  const veil = veilFor(phase);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const art = battleSceneArtFor(tone);
  const battleArt = useMemo(() => battleSceneCrop(art, bounds, groundAt), [art, bounds, groundAt]);
  return (
    <View onLayout={({ nativeEvent: { layout } }) => {
      setBounds((value) => value.width === layout.width && value.height === layout.height
        ? value : { width: layout.width, height: layout.height });
    }} style={[{ flex: 1, overflow: 'hidden', backgroundColor: t.ground }, style]}>
      <SceneBackdrop art={battleArt} groundY={1} />
      {!art.indoor && veil.opacity > 0 ? <View pointerEvents="none" style={[fill, { backgroundColor: veil.color, opacity: veil.opacity }]} /> : null}
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
