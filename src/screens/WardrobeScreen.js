import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Screen, PixelText, PixelSprite, PixelButton, TrailAction } from '../components';
import CroppedSprite from '../components/CroppedSprite';
import { useGame } from '../state';
import { useNav } from './navContext';
import { playerSprite } from '../data/characters';
import { OUTFITS } from '../data/outfits';
import { starterWardrobeGarments, WARDROBE_GARMENTS } from '../data/wardrobe';
import { clothingArtFor } from '../data/clothingArt';
import { tokens, space } from '../theme';
import { playSfx } from '../audio';

const DIRECTIONS = ['down', 'left', 'up', 'right'];
const TRAINING_ITEMS = OUTFITS.map((item) => ({ ...item, description: item.blurb }));
const COLLECTION = [...WARDROBE_GARMENTS, ...TRAINING_ITEMS];

export default function WardrobeScreen() {
  const { state, dispatch } = useGame();
  const { goBack, navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const worn = COLLECTION.find((entry) => entry.id === state.playerOutfit);
  const [selected, setSelected] = useState(worn?.id || 'grove');
  const [direction, setDirection] = useState(0);
  const [message, setMessage] = useState('Choose a piece and try it on.');
  const [showAll, setShowAll] = useState(false);
  const wide = width >= 760;
  const short = height < 550;
  const starterItems = [...starterWardrobeGarments(state.playerGender), ...TRAINING_ITEMS];
  if (worn && !starterItems.some(({ id }) => id === worn.id)) starterItems.push(worn);
  const visibleItems = showAll ? COLLECTION : starterItems;
  const canSwitch = starterItems.length < COLLECTION.length;
  const item = COLLECTION.find((entry) => entry.id === selected) || COLLECTION[0];
  const figureSize = wide ? (short ? 68 : 116) : 66;
  const toggleCollection = () => {
    if (showAll && !starterItems.some(({ id }) => id === selected)) {
      setSelected(worn?.id || starterItems[0].id);
      setMessage('Choose a piece and try it on.');
    }
    setShowAll(!showAll);
  };
  const wear = () => {
    dispatch({ type: 'SET_PLAYER_OUTFIT', payload: { outfitId: selected } });
    playSfx('confirm');
    setMessage(`${item.name} is on. Ready when you are.`);
  };
  const mirror = <View style={{ alignItems: 'center', justifyContent: 'flex-end', height: figureSize * 1.5 + 24,
    width: figureSize + (wide ? 48 : 22), backgroundColor: '#CED9D4', borderWidth: 4, borderColor: '#B0926B', marginVertical: wide ? 10 : 0 }}>
    <View pointerEvents="none" style={{ position: 'absolute', bottom: 7, width: figureSize * 0.68,
      height: 8, borderRadius: 30, backgroundColor: '#4D594532' }} />
    <PixelSprite spriteKey={playerSprite(state.playerGender, DIRECTIONS[direction])} outfit={selected}
      size={figureSize} backpack accessibilityLabel={`${item.name}, ${DIRECTIONS[direction]} view, wearing your backpack`} />
  </View>;
  const preview = <View style={{ flexDirection: wide ? 'column' : 'row', alignItems: 'center', gap: wide ? 0 : 12,
    padding: wide && !short ? 22 : 12, backgroundColor: '#EFE5CF',
    borderWidth: 3, borderColor: '#76513A', minWidth: 0 }}>
    {wide ? <PixelText size="tiny" color="#70543B" style={{ letterSpacing: 1 }}>DRESSING MIRROR</PixelText> : null}
    {mirror}
    <View style={{ width: wide ? '100%' : undefined, flex: wide ? undefined : 1, minWidth: 0 }}>
      <PixelText size="body" color="#38291F" align={wide ? 'center' : 'left'}
        style={{ marginTop: wide ? 4 : 0, marginBottom: 8, fontWeight: '700' }}>{item.name}</PixelText>
      <TrailAction label="Turn around" tone="paper" onPress={() => setDirection((value) => (value + 1) % 4)} style={{ width: '100%' }} />
      {wide ? <PixelText size="small" color="#685342" align="center" style={{ marginTop: 10 }}>{item.description}</PixelText> : null}
      <PixelButton label={state.playerOutfit === selected ? 'Wearing this' : 'Wear this outfit'}
        onPress={wear} disabled={state.playerOutfit === selected} tone="primary" style={{ marginTop: wide ? 14 : 8, width: '100%' }} />
      {wide ? <PixelText size="small" color="#685342" align="center" style={{ marginTop: 10 }}>{message}</PixelText> : null}
    </View>
  </View>;
  const rail = <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0,
          backgroundColor: '#543C2C', padding: 14, borderWidth: 3, borderColor: '#2E211A' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
            <PixelText size="small" color="#F2E3C7" style={{ flex: 1, fontWeight: '700' }}>
              {canSwitch && !showAll ? 'Starter outfits' : 'Clothing rail'}
            </PixelText>
            {canSwitch ? <PixelButton size="small" tone="quiet" label={showAll ? 'Starter outfits' : 'All outfits'}
              onPress={toggleCollection} /> : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {visibleItems.map((entry) => {
              const art = clothingArtFor(entry.id);
              const chosen = selected === entry.id;
              return <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={`Try on ${entry.name}`}
                accessibilityState={{ selected: chosen }} onPress={() => { setSelected(entry.id); setMessage('Turn around to see the fit and backpack.'); }}
                style={({ pressed }) => ({ width: wide ? '30.8%' : '47.5%', minHeight: wide ? 138 : 116, alignItems: 'center',
                  justifyContent: 'center', padding: 10, backgroundColor: chosen ? '#F1DFAD' : '#E1CEAB',
                  borderWidth: 3, borderColor: chosen ? '#D7AB57' : '#B39770', opacity: pressed ? 0.8 : 1 })}>
                <View pointerEvents="none" style={{ width: 64, height: wide ? 74 : 60, alignItems: 'center', justifyContent: 'center' }}>
                  {art ? <CroppedSprite art={art} size={wide ? 62 : 52} /> : <PixelSprite spriteKey={playerSprite(state.playerGender)} size={wide ? 43 : 35} outfit={entry.id} />}
                </View>
                <PixelText size="small" color="#34271E" align="center" style={{ marginTop: 7, fontWeight: '700' }}>{entry.name}</PixelText>
                {state.playerOutfit === entry.id ? <PixelText size="tiny" color="#3C6444" style={{ marginTop: 4 }}>Wearing</PixelText> : null}
              </Pressable>;
            })}
          </View>
          <View style={{ marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderColor: '#94744E' }}>
            <PixelText size="small" color="#F2E3C7">Your leather backpack travels with you.</PixelText>
            <TrailAction label="Open backpack" tone="paper" onPress={() => navigate('bag')} style={{ marginTop: 10 }} />
          </View>
        </View>;

  return <Screen maxWidth={1080} style={{ padding: short ? 10 : space.lg }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
      <View style={{ flex: 1 }}>
        <PixelText size="heading" color={tokens.textOnDark}>Your Closet</PixelText>
        {wide || height >= 650 ? <PixelText size="small" color={tokens.textOnDarkDim} style={{ marginTop: 4 }}>A fresh look for the next trail.</PixelText> : null}
      </View>
      <PixelButton label="Back to room" tone="quiet" onPress={goBack} />
    </View>
    {!wide ? <View style={{ marginBottom: 12 }}>{preview}</View> : null}
    <ScrollView style={{ flex: 1, minHeight: 0 }} contentContainerStyle={{ paddingBottom: 16 }}>
      {wide ? <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 18 }}>
        <View style={{ width: 300 }}>{preview}</View>
        {rail}
      </View> : rail}
    </ScrollView>
  </Screen>;
}
