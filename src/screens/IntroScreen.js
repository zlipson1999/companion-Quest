// A brief product introduction before the player enters the world at home.
// Companion discovery belongs to Coach Maple's in-world lesson at the gym.

import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { DialogueBox, PixelText, PixelSprite, Screen } from '../components';
import StoryScene from '../components/StoryScene';
import { palette, space, tokens } from '../theme';
import { useNav } from './navContext';
import { introLines } from '../coach';
import { useGame } from '../state';
import { COACH_PORTRAIT } from '../data/characters';

export default function IntroScreen() {
  const { navigate } = useNav();
  const { state } = useGame();
  const { height } = useWindowDimensions();
  const mentorSize = Math.min(220, Math.max(80, height * 0.21));

  const top = (
    <View style={{ alignItems: 'center' }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 6, backgroundColor: tokens.surface, borderRadius: 8, borderWidth: 1, borderColor: tokens.frameLight }}>
        <PixelText size="small" color={palette.secondary}>Welcome, Trailkeeper</PixelText>
      </View>
      <PixelSprite
        spriteKey={COACH_PORTRAIT}
        size={mentorSize}
        accessibilityLabel="Coach Maple, your trail mentor"
        style={{ marginVertical: space.xs }}
      />
      <View style={{ backgroundColor: tokens.surface, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 }}>
        <PixelText size="tiny" color={palette.windowFill} align="center">Your real effort shapes this world.</PixelText>
      </View>
    </View>
  );

  const bottom = (
    <View>
      <DialogueBox
        lines={introLines}
        onComplete={() => navigate(state.playerOutfit && state.playerGender ? 'homeIntro' : 'outfit')}
      />
    </View>
  );

  return (
    <Screen padTop={false}>
      <StoryScene dialogue={bottom}>{top}</StoryScene>
    </Screen>
  );
}

