import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Screen, PixelText, PixelSprite, PixelButton, FieldCard, TrailAction } from '../components';
import SelectionTile from '../components/SelectionTile';
import { palette, space, tokens } from '../theme';
import { useGame } from '../state';
import { useNav } from './navContext';
import { forgetSpot } from './placeMemory';
import { OUTFITS, outfitPalette } from '../data/outfits';
import { CHARACTERS, playerSprite } from '../data/characters';

const FACINGS = ['down', 'left', 'up', 'right'];

export default function OutfitSelectScreen() {
  const { dispatch } = useGame();
  const { navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const short = height < 640;
  const scroll = useRef(null);
  const [selected, setSelected] = useState(OUTFITS[0].id);
  const [gender, setGender] = useState(CHARACTERS[0].id);
  const [facing, setFacing] = useState(0);
  const outfit = OUTFITS.find((item) => item.id === selected);
  const character = CHARACTERS.find((item) => item.id === gender);
  const figureSize = Math.max(52, Math.min(short ? 72 : 94, (Math.min(width, 760) - 104) / 3));

  // An orientation change should reopen the choices at their full silhouettes,
  // while the selection itself remains in this screen's state.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [width, height]);

  const confirm = () => {
    dispatch({ type: 'SET_PLAYER_CHARACTER', payload: { outfitId: selected, gender } });
    forgetSpot('intro:area');
    forgetSpot('intro:bedroom');
    forgetSpot('intro:downstairs');
    navigate('homeIntro');
  };

  const heading = (
    <View style={{ flexShrink: 0 }}>
      <PixelText size="tiny" color={tokens.accent} align="center" style={{ letterSpacing: 2 }}>A NEW ADVENTURE</PixelText>
      <PixelText size="heading" color={tokens.textOnDark} align="center" style={{ marginTop: 4, ...(short ? { fontSize: 22, lineHeight: 28 } : {}) }}>Your Trailkeeper</PixelText>
      <PixelText size="small" color={tokens.textOnDarkDim} align="center" style={{ marginTop: 6 }}>
        Choose your character and the gear they will travel in.
      </PixelText>
    </View>
  );
  const action = <PixelButton label="This Is My Character" tone="primary" icon="check" onPress={confirm} style={{ marginTop: space.sm, flexShrink: 0 }} />;

  return (
    <Screen maxWidth={760} style={{ padding: short ? space.md : space.lg }}>
      {!short ? heading : null}
      {/* Small phones and landscape screens scroll the whole composition so
          a fixed heading and action cannot squeeze the character viewport. */}
      <ScrollView key={short ? 'whole-screen' : 'choices'} ref={scroll} style={{ flex: 1, minHeight: 0 }}
        showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: space.md }}>
        {short ? heading : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: short ? 12 : 20 }}>
          {CHARACTERS.map((item) => {
            const key = playerSprite(item.id, FACINGS[facing]);
            return (
              <SelectionTile key={item.id} label={item.name} selected={gender === item.id} onPress={() => setGender(item.id)}>
                <View style={{ height: figureSize * 1.5, alignItems: 'center', justifyContent: 'flex-end' }}>
                  <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, width: figureSize * 0.8, height: 9, borderRadius: 30, backgroundColor: '#17364B22' }} />
                  <PixelSprite spriteKey={key} outfit={selected} palette={outfitPalette(selected, item.id, key)} size={figureSize} />
                </View>
              </SelectionTile>
            );
          })}
        </View>
        <View style={{ alignSelf: 'center', marginTop: 12, minWidth: 170 }}>
          <TrailAction label="Turn preview" tone="quiet" onPress={() => setFacing((value) => (value + 1) % FACINGS.length)} />
        </View>

        <FieldCard tone="paper" title="Choose your outfit" caption="Your identity, your colors." style={{ marginTop: 18 }}>
          {OUTFITS.map((item, index) => (
            <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: index ? 8 : 0 }}>
              <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: item.dark, backgroundColor: item.light }} />
              <TrailAction label={item.name} sublabel={item.blurb}
                tone={selected === item.id ? 'primary' : 'paper'} selected={selected === item.id}
                onPress={() => setSelected(item.id)} style={{ flex: 1 }} />
            </View>
          ))}
        </FieldCard>

        <PixelText size="small" color={palette.secondary} align="center" style={{ marginTop: 16 }}>
          {character ? character.name : ''} · {outfit.name}
        </PixelText>
        {short ? action : null}
      </ScrollView>
      {!short ? action : null}
    </Screen>
  );
}
