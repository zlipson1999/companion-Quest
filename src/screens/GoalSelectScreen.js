// The companion choice keeps the existing goal and starting-game contract.
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Screen, PixelText, PixelButton, PixelSprite, FieldCard } from '../components';
import SelectionTile from '../components/SelectionTile';
import { space, tokens } from '../theme';
import { useGame } from '../state';
import { useNav } from './navContext';
import { playSfx } from '../audio';
import { GOALS } from '../data/goals';
import { STARTER_IDS, getCreature } from '../data/creatures';

export default function GoalSelectScreen() {
  const { dispatch } = useGame();
  const { navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const short = height < 640;
  const scroll = useRef(null);
  const starters = STARTER_IDS.map((id) => {
    const companion = getCreature(id);
    const goal = GOALS.find((g) => g.companionId === companion.id);
    return { companion, goal };
  });
  const [selected, setSelected] = useState(STARTER_IDS[0]);
  const current = starters.find((row) => row.companion.id === selected);
  const creatureSize = Math.max(52, Math.min(short ? 92 : 120, (Math.min(width, 760) - 104) / 3));

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [width, height]);

  const confirm = () => {
    dispatch({
      type: 'START_GAME',
      payload: { goalId: current.goal.id, starterId: current.companion.id },
    });
    navigate('pairing', { goalId: current.goal.id, starterId: current.companion.id });
  };

  const heading = (
    <View style={{ flexShrink: 0 }}>
      <PixelText size="tiny" color={tokens.accent} align="center" style={{ letterSpacing: 2 }}>YOUR FIRST BOND</PixelText>
      <PixelText size="heading" color={tokens.textOnDark} align="center" style={{ marginTop: 4, ...(short ? { fontSize: 22, lineHeight: 28 } : {}) }}>Choose your companion</PixelText>
      <PixelText size="small" color={tokens.textOnDarkDim} align="center" style={{ marginTop: 6 }}>
        Three different spirits. One shared adventure.
      </PixelText>
    </View>
  );
  const action = <PixelButton label="This Is My Companion" tone="gold" icon="knot" onPress={confirm} style={{ marginTop: space.sm, flexShrink: 0 }} />;

  return (
    <Screen maxWidth={760} style={{ padding: short ? space.md : space.lg }}>
      {!short ? heading : null}
      {/* On short screens every part of the choice remains scrollable,
          including the confirmation, instead of reducing the art to a strip. */}
      <ScrollView key={short ? 'whole-screen' : 'choices'} ref={scroll} style={{ flex: 1, minHeight: 0 }}
        showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: space.md }}>
        {short ? heading : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: short ? 12 : 20 }}>
          {starters.map(({ companion }) => (
            <SelectionTile key={companion.id} label={companion.name} selected={selected === companion.id}
              onPress={() => { playSfx('cursor'); setSelected(companion.id); }}>
              <View style={{ height: creatureSize + 8, alignItems: 'center', justifyContent: 'flex-end' }}>
                <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, width: creatureSize * 0.76, height: 9, borderRadius: 30, backgroundColor: '#17364B22' }} />
                <PixelSprite spriteKey={companion.sprite} palette={companion.palette} size={creatureSize} bob={selected === companion.id} />
              </View>
            </SelectionTile>
          ))}
        </View>

        <FieldCard tone="paper" title={current.companion.name} caption={current.goal.name} style={{ marginTop: 18 }}>
          <PixelText size="body" color={tokens.textOnPaper}>{current.goal.tagline}</PixelText>
          <PixelText size="small" color={tokens.textOnPaperDim} style={{ marginTop: 12 }}>{current.companion.flavor}</PixelText>
          <View style={{ height: 1, backgroundColor: tokens.sheetEdge, marginVertical: 14 }} />
          <PixelText size="small" color={tokens.textOnPaper}>{current.goal.description}</PixelText>
        </FieldCard>

        <FieldCard tone="ink" title="Coach Maple" style={{ marginTop: 12 }}>
          <PixelText size="small" color={tokens.textOnDark}>
            {current.companion.name} recognized that season in you.
          </PixelText>
        </FieldCard>
        {short ? action : null}
      </ScrollView>

      {!short ? action : null}
    </Screen>
  );
}
