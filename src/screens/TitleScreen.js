// The adventure's front door. Every action retains the existing save/router contract.
import React from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { Screen, PixelText, PixelSprite, TrailAction, FieldCard } from '../components';
import AdventureMark from '../components/AdventureMark';
import AdventureScene from '../components/AdventureScene';
import { palette, tokens } from '../theme';
import { useGame } from '../state';
import { configured } from '../net/api';
import { getCreature } from '../data/creatures';
import { useNav } from './navContext';
import { isPracticeMode, practiceUrl } from '../state/practice';

const FIRST_COMPANIONS = ['emberkit', 'sproutle', 'dewbble'].map(getCreature);

export default function TitleScreen() {
  const { state } = useGame();
  const { navigate } = useNav();
  const { width, height } = useWindowDimensions();
  const narrow = width < 620;
  const short = height < 620;
  const landscape = width > height * 1.45 && width >= 720;
  const trioWidth = landscape ? Math.min(980, width - 64) - 356 : width - 56;
  const creatureSize = Math.min(narrow ? 106 : short ? 108 : 152, (trioWidth - (narrow ? 0 : 36)) / 3);
  const practice = isPracticeMode();
  const hasSave = state.started && state.party && state.party.length > 0;

  return (
    <Screen padTop={false}>
      <AdventureScene style={{ flex: 1 }} dim={0.08}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{
          flexGrow: 1, alignItems: 'center', justifyContent: 'center',
          paddingHorizontal: narrow ? 16 : 32, paddingVertical: short ? 16 : 28,
        }}>
          <View style={{ width: '100%', maxWidth: 980, flexDirection: landscape ? 'row' : 'column', alignItems: 'center', gap: landscape ? 36 : 0 }}>
            <View style={{ flex: landscape ? 1 : undefined, width: landscape ? undefined : '100%', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <AdventureMark size={short ? 36 : 48} />
                <View style={{ backgroundColor: tokens.surface, borderWidth: 1, borderColor: tokens.frameLight, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6 }}>
                  <PixelText size="tiny" color={tokens.textOnDark} style={{ letterSpacing: 2 }}>YOUR NEXT ADVENTURE</PixelText>
                </View>
              </View>

              <PixelText size="hero" color={palette.windowFillHi} align="center" shadow
                style={{ fontSize: narrow ? 40 : short ? 38 : 55, lineHeight: narrow ? 48 : short ? 44 : 62, letterSpacing: -1.5 }}>
                Companion
              </PixelText>
              <PixelText size="hero" color={palette.secondary} align="center" shadow
                style={{ fontSize: narrow ? 67 : short ? 60 : 82, lineHeight: narrow ? 72 : short ? 64 : 88, letterSpacing: -2.5, marginTop: -7 }}>
                Quest
              </PixelText>
              <PixelText size="small" color={palette.windowFillHi} align="center" shadow style={{ marginTop: 7 }}>
                Find your trail. Grow together.
              </PixelText>

              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginTop: short ? 12 : 22, marginBottom: landscape ? 0 : 20 }}>
                {FIRST_COMPANIONS.map((buddy, index) => (
                  <View key={buddy.id} style={{ alignItems: 'center', marginHorizontal: narrow ? 0 : 6, paddingBottom: index === 1 ? 5 : 0 }}>
                    <View style={{ alignItems: 'center', justifyContent: 'flex-end', height: creatureSize + 10 }}>
                      <View pointerEvents="none" style={{ position: 'absolute', bottom: 1, width: creatureSize * 0.72, height: creatureSize * 0.12, borderRadius: 80, backgroundColor: '#193C4666' }} />
                      <PixelSprite spriteKey={buddy.id} size={creatureSize} bob accessibilityLabel={buddy.name} />
                    </View>
                    <View style={{ marginTop: 5, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: tokens.surface, borderWidth: 1, borderColor: tokens.frameLight }}>
                      <PixelText size="tiny" color={tokens.textOnDark}>{buddy.name}</PixelText>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={{ width: landscape ? 320 : '100%', maxWidth: 380 }}>
              <FieldCard tone="paper" pad={12} title={practice ? 'Practice adventure' : hasSave ? 'Your journey continues' : 'A new journey'}>
                <TrailAction
                  label={practice ? 'Continue practice' : hasSave ? 'Continue your journey' : 'Enter the World'}
                  tone="primary" sublabel={short ? undefined : 'Your companion is waiting.'}
                  onPress={() => navigate(hasSave ? 'hub' : 'intro')} />
                {Platform.OS === 'web' && !practice ? <TrailAction
                  label="Try a practice adventure" tone="paper" style={{ marginTop: 8 }}
                  onPress={() => window.location.assign(practiceUrl(true))} /> : null}
                {configured() && !hasSave ? <TrailAction label="Sign in to continue a journey" tone="paper" style={{ marginTop: 8 }} onPress={() => navigate('friends')} /> : null}
                <TrailAction label="Options" tone="paper" style={{ marginTop: 8 }} onPress={() => navigate('options')} />
              </FieldCard>
              <View style={{ marginTop: 10, backgroundColor: tokens.surface, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
                <PixelText size="tiny" color={tokens.textOnDarkDim} align="center">
                  {practice ? 'Practice progress stays separate from your real journey.' : 'Real effort shapes your shared journey.'}{'\n'}Progress saves automatically on this device.
                </PixelText>
              </View>
            </View>
          </View>
        </ScrollView>
      </AdventureScene>
    </Screen>
  );
}
