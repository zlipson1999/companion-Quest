// Rowan’s gym challenge — kept as a registered screen so an old stack
// entry still works, but the live path is GymScreen bumping `A`.
//
// He challenges WITH his companion. A person as the HP bar taught the
// wrong loop, and putting Rowan in the creature table would have put
// him in the Index. This spar uses the partner from the current chapter.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Screen, PixelText } from '../components';
import { palette, space } from '../theme';
import { useNav } from './navContext';
import { rowanSprite } from '../data/characters';
import { rowanSparFor } from '../data/rowanSpar';
import { isSunkistReview } from '../state/sunkistReview';

// No palette here. Rowan's sprite carries its own, and naming one would
// override it — the same override that was rendering people as flat colour.
export const SPAR_PARTNER = {
  name: 'Rowan',
  sprite: rowanSprite('down', 0),
};

export const SPAR_PARAMS = rowanSparFor(isSunkistReview());

export default function SparIntroScreen() {
  const { toBattle } = useNav();
  useEffect(() => {
    toBattle({ ...SPAR_PARAMS });
  }, [toBattle]);

  return (
    <Screen style={{ padding: space.md, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center' }}>
        <PixelText size="tiny" color={palette.windowFill}>
          Rowan calls his companion out.
        </PixelText>
      </View>
    </Screen>
  );
}
