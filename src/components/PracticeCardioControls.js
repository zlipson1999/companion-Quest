import React from 'react';
import { View } from 'react-native';
import PixelText from './PixelText';
import PixelButton from './PixelButton';
import { palette, tokens, scale } from '../theme';

export default function PracticeCardioControls({ machine, active, disabled, onToggle }) {
  return (
    <View style={{ backgroundColor: tokens.surfaceRaised, padding: 10, borderRadius: scale.radius.small, borderWidth: 2, borderColor: tokens.frameLight, marginTop: 6 }}>
      <PixelText size="tiny" color={palette.windowFill} style={{ lineHeight: 17 }}>
        {`Sample ${machine.tracking === 'timer' ? 'strokes' : 'movement'} · this practice save only. Start, pause, then finish to try the session summary.`}
      </PixelText>
      <PixelButton
        label={active ? 'Stop sample activity' : 'Start sample activity'}
        tone={active ? 'dark' : 'primary'}
        disabled={disabled}
        style={{ marginTop: 6 }}
        onPress={onToggle}
      />
    </View>
  );
}
