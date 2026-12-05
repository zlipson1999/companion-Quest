import React from 'react';
import { ScrollView } from 'react-native';
import { FieldCard, ObjectiveRibbon, PixelText, Screen, TrailAction } from '../components';
import { moduleStateFor, todayKey } from '../modules';
import { useGame } from '../state';
import { dayIn } from '../state/history';
import { space, tokens } from '../theme';
import { useNav } from './navContext';

export default function TownWellnessScreen() {
  const { state } = useGame();
  const { back, goBack } = useNav();
  const today = todayKey();
  const glasses = moduleStateFor(state.modules, 'hydration', today).count;
  const quiet = moduleStateFor(state.modules, 'meditation', today).count;
  const warmedUp = dayIn(state.history, today).laneWarmup;
  const stations = [
    { name: 'Pond Tap', directions: 'South along the pond path',
      status: glasses ? `${glasses} ${glasses === 1 ? 'glass' : 'glasses'} logged today` : 'Water to log', done: glasses > 0 },
    { name: 'Stretch Green', directions: 'Below the pond, at the wooden rail',
      status: warmedUp ? 'Warm-up logged today' : 'Three-minute warm-up available', done: warmedUp },
    { name: 'Quiet Benches', directions: 'Beside the pond and in the flower garden',
      status: quiet ? `${quiet} ${quiet === 1 ? 'minute' : 'minutes'} logged today` : 'Take a quiet break', done: quiet > 0 },
  ];
  const completed = stations.filter((station) => station.done).length;

  return (
    <Screen style={{ padding: space.md }}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 620, alignSelf: 'center', paddingBottom: space.md }}>
        <ObjectiveRibbon place="Wellness Board" objective={`${completed} of 3 activities logged today`} />
        {stations.map(({ name, directions, status, done }) => (
          <FieldCard key={name} tone="paper" title={name} caption={directions}
            accent={done ? '#487052' : undefined} style={{ marginTop: space.sm }} pad={13}>
            <PixelText size="tiny" color={tokens.textOnPaper}>{status}</PixelText>
          </FieldCard>
        ))}
      </ScrollView>
      <TrailAction label={back.label} onPress={goBack} style={{ width: '100%', maxWidth: 620, alignSelf: 'center' }} />
    </Screen>
  );
}
