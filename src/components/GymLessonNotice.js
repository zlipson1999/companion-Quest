import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { GYM_MOVES } from '../data/gymMoves';
import { getCreature } from '../data/creatures';
import { tokens, space } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';

export default function GymLessonNotice({ lesson }) {
  // Hydrating a previous lesson is silent. Keep new rewards visible even
  // when a completed session immediately returns the player to the gym.
  const previous = useRef(lesson);
  const [notice, setNotice] = useState(null);
  useEffect(() => {
    if (lesson === previous.current) return;
    previous.current = lesson;
    setNotice(lesson);
    const timeout = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(timeout);
  }, [lesson]);
  const creature = getCreature(notice?.memberId);
  const first = GYM_MOVES.find((m) => m.id === notice?.moveIds?.[0]);
  if (!first || !creature) return null;
  const count = notice.moveIds.length - 1;
  return <TextSurfaceContext.Provider value="ink"><View pointerEvents="none" accessibilityLiveRegion="polite" style={{
    position: 'absolute', top: 25, alignSelf: 'center', maxWidth: '93%', zIndex: 50, borderRadius: 10,
    padding: space.md, backgroundColor: tokens.surface, borderWidth: 2, borderColor: tokens.accent,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  }}>
    <InterfaceGlyph name="book" size={26} color={tokens.accent} />
    <View style={{ flexShrink: 1 }}>
      <PixelText size="label" color={tokens.accent}>{creature.name} learned {first.name}{count ? ' and ' + count + ' more' : ''}!</PixelText>
      <PixelText size="small" color={tokens.textOnDark}>Ready in the Move Learner</PixelText>
    </View>
  </View></TextSurfaceContext.Provider>;
}
