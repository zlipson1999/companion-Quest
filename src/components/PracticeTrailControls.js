import React from 'react';
import { View } from 'react-native';
import FieldCard from './FieldCard';
import PixelText from './PixelText';
import PixelButton from './PixelButton';
import { palette, space } from '../theme';

export default function PracticeTrailControls({ onAdvance, disabled }) {
  return (
    <FieldCard tone="ink" pad={10} style={{ marginTop: space.sm }}>
      <PixelText size="small" color={palette.secondary}>Explore the practice trail</PixelText>
      <PixelText size="tiny" color={palette.windowFill} style={{ marginTop: 4, lineHeight: 17 }}>
        Simulate a short walk to discover companions and exercise challenges. Only this practice save earns progress.
      </PixelText>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
        <PixelButton label="Walk a little" tone="primary" disabled={disabled} style={{ flex: 1 }} onPress={() => onAdvance(100)} />
        <PixelButton label="Explore farther" tone="gold" disabled={disabled} style={{ flex: 1 }} onPress={() => onAdvance(500)} />
      </View>
    </FieldCard>
  );
}
