// The first-bond ceremony. Reveals the companion whose temperament fits the
// flourish while Coach introduces them, then returns you to the gym.

import React, { useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { DialogueBox, PixelText, PixelSprite, Screen } from '../components';
import StoryScene from '../components/StoryScene';
import { palette, space, tokens } from '../theme';
import { sceneArtFor } from '../data/sceneArt';
import { useNav } from './navContext';
import { getGoal } from '../data/goals';
import { getCreature } from '../data/creatures';
import { pairingLines } from '../coach';
import { rememberSpot } from './placeMemory';

export default function PairingScreen({ params }) {
  const { navigate } = useNav();
  const goal = getGoal(params.goalId);
  const companion = getCreature(params.starterId);
  const { height } = useWindowDimensions();
  const creatureSize = Math.min(148, Math.max(88, height * 0.23));

  const lines = useMemo(() => pairingLines(companion.name, goal.name), [companion.name, goal.name]);

  const top = (
    <View style={{ alignItems: 'center' }}>
      <View style={{ backgroundColor: tokens.surface, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: tokens.accent }}>
        <PixelText size="small" color={palette.secondary}>First Bond</PixelText>
      </View>
      <View style={{ marginTop: space.lg, alignItems: 'center' }}>
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, width: creatureSize * 0.75, height: 12, borderRadius: 40, backgroundColor: '#17364B44' }} />
        <PixelSprite spriteKey={companion.sprite} palette={companion.palette} size={creatureSize} bob />
      </View>
      <View style={{ marginTop: 12, alignItems: 'center', backgroundColor: tokens.sheet, borderWidth: 2, borderColor: tokens.frame, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 10 }}>
        <PixelText size="label" color={tokens.textOnPaper}>{companion.name}</PixelText>
        <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ marginTop: 3 }}>{companion.species}</PixelText>
      </View>
    </View>
  );

  const bottom = (
    <View>
      {/* Back into the gym, facing Coach and Rowan. The first challenge
            starts when you walk up to Rowan — he brings his companion. */}
      <DialogueBox lines={lines} onComplete={() => {
        rememberSpot('gym', { x: 8, y: 16, facing: 'up' });
        navigate('gym');
      }} />
    </View>
  );

  return (
    <Screen padTop={false}>
      <StoryScene art={sceneArtFor('hall')} dialogue={bottom}>{top}</StoryScene>
    </Screen>
  );
}

