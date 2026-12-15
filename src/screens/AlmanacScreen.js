import React from 'react';
import { ScrollView, View } from 'react-native';
import { FieldCard, PixelText, PixelButton, Screen, TrailAction } from '../components';
import { tokens, space } from '../theme';
import SceneBackdrop from '../components/SceneBackdrop';
import { sceneArtFor } from '../data/sceneArt';
import { clockLabel, worldClock } from '../state/livingClock';
import { FESTIVALS } from '../state/laneReducer';
import { useGame } from '../state';
import { cue } from '../audio/livingSound';
import { useNav } from './navContext';

const HOURS = [['6 am',6],['9 am',9],['Noon',12],['3 pm',15],['6 pm',18],['9 pm',21],['Midnight',0],['Local',null]];
const SEASONS = [['Spring','spring'],['Summer','summer'],['Autumn','autumn'],['Winter','winter']];
const SKIES = [['Clear','clear'],['Rain','rain'],['Storm','storm'],['Snow','snow']];
function Strip({ options, value, onPick, width = '32%' }) {
  return <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 9 }}>
    {options.map(([label, key]) => <PixelButton key={label} size="small" label={label}
      tone={value === key ? 'gold' : 'dark'} style={{ flexGrow: 1, flexBasis: width, paddingHorizontal: 5 }}
      onPress={() => onPick(key)} />)}
  </View>;
}
export default function AlmanacScreen() {
  const { state, dispatch } = useGame();
  const { goBack, navigate } = useNav();
  const settings = state.meta.almanac || {};
  const clock = worldClock(state);
  const change = (values) => {
    cue('page');
    dispatch({ type: 'SET_ALMANAC', payload: values ? { ...settings, ...values } : {} });
  };
  const h = clock.hour;
  const hint = h < 5 || h >= 21 ? 'Listen at the pond. Night visitors leave very small tracks.'
    : h < 8 ? 'The early walkers are out. Watch for fresh ripples by the pond.'
      : h < 12 ? 'The trading wagon is open. The first morning sets are underway at Quest Fitness.'
        : h < 14 ? 'People bring lunch to the west bank. Talk to the neighbors near the water.'
          : h < 17 ? 'Stop by the garden before supper. The trader packs up at six.'
            : 'The ' + FESTIVALS[clock.season] + ' is here. Catch the lantern walk before nine.';
  return <Screen maxWidth={600} style={{ padding: 12, gap: 10 }}>
    <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 12 }}>
      <View style={{ height: 136, borderRadius: 7, overflow: 'hidden', borderWidth: 2, borderColor: tokens.accent }}>
        <SceneBackdrop art={sceneArtFor('maple')} groundY={0.74} />
        <View style={{ flex: 1, backgroundColor: clock.night ? '#12264caa' : '#16291c45', justifyContent: 'flex-end' }}>
          <View style={{ padding: 10, backgroundColor: '#152e29eb' }}>
            <PixelText size="tiny" color={tokens.textOnDark} style={{ letterSpacing: 1.4 }}>SUNKIST LANE   /   ALMANAC</PixelText>
            <PixelText size="heading" color={tokens.sheetHighlight}>{clockLabel(clock)} · {clock.season} · {clock.weather}</PixelText>
          </View>
        </View>
      </View>
      <FieldCard tone="paper" pad={12} title="Around this hour">
        <PixelText size="small">{hint}</PixelText>
        <Strip options={HOURS} width="22%" value={settings.hour ?? null} onPick={(hour) => change({ hour })} />
      </FieldCard>
      <FieldCard title="Season & weather" pad={12}>
        <PixelText size="small" color={tokens.textOnDark}>Try a different hour or season. Your real calendar, daily rewards and training log stay on local time.</PixelText>
        <Strip options={SEASONS} width="44%" value={clock.season} onPick={(season) => change({ season })} />
        <Strip options={SKIES} width="22%" value={clock.weather} onPick={(weather) => change({ weather })} />
        <PixelButton size="small" label="Use local time and seasonal weather" tone="plain" style={{ marginTop: space.sm }} onPress={() => change(null)} />
      </FieldCard>
      <TrailAction label="Around town" sublabel="Neighbors and local stories" icon="book" tone="paper" onPress={() => navigate('laneLife')} />
      <TrailAction label="Sound & controls" sublabel="Turn on the area music or adjust movement" icon="settings" tone="quiet" onPress={() => navigate('options')} />
    </ScrollView>
    <PixelButton label="Done" tone="gold" onPress={goBack} />
  </Screen>;
}
