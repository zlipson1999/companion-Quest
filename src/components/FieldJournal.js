import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, TextInput, View } from 'react-native';
import { useGame } from '../state';
import { useNav } from '../screens/navContext';
import PixelButton from './PixelButton';
import PixelText from './PixelText';
import TrailAction from './TrailAction';
import FieldCard from './FieldCard';
import { Foldout } from './Needlework';
import PocketGuide from './PocketGuide';
import { tokens, fonts } from '../theme';
import { cue } from '../audio/livingSound';
import useReducedMotion from '../state/useReducedMotion';
import { worldClock, clockLabel } from '../state/livingClock';
import { getRoute } from '../data/routes';
import { REGIONS, regionBadgeEarned } from '../data/regions';

export const FIELD_POCKETS = [
  ['front', 'Front Pocket', 'Quick use', 'Frequently used items', 'bag'],
  ['main', 'Main Compartment', 'Supplies', 'Food, charms and keepsakes', 'grid'],
  ['journal', 'Leather Journal', 'Journal', 'Stories, quests and notes', 'book'],
  ['map', 'Folded Map', 'Map', 'Trails and camp', 'compass'],
  ['training', 'Training Notebook', 'Training', 'Records, routines and moves', 'move'],
  ['album', 'Companion Album', 'Album', 'Meet your team', 'party'],
  ['keys', 'Key Ring', 'Keys', 'Homes and access', 'knot'],
  ['badges', 'Badge Case', 'Badges', 'Keeper and region wins', 'spark'],
  ['phone', 'Phone', 'Phone', 'Call a taxi or check your records', 'grid'],
  ['wallet', 'Wallet', 'Wallet', 'Credits and receipts', 'bag'],
].map(([id,label,shortLabel,sub,icon]) => ({ id, label, shortLabel, railLabel: shortLabel, sub, icon }));

export function PageTurn({ children, name }) {
  const progress = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    cue(name === 'journal' ? 'bag' : 'page');
    if (reduce) return undefined;
    progress.setValue(0);
    const turn = Animated.timing(progress, { toValue: 1, duration: 195, useNativeDriver: true });
    turn.start();
    return () => turn.stop();
  }, [progress, name, reduce]);
  return <Animated.View style={reduce ? undefined : {
    opacity: progress.interpolate({ inputRange: [0,1], outputRange: [0.72,1] }),
    transform: [{ perspective: 640 }, { rotateY: progress.interpolate({ inputRange: [0,1], outputRange: ['-19deg','0deg'] }) }],
  }}>{children}</Animated.View>;
}

function Line({ children }) {
  return <View style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: tokens.sheetEdge }}>
    <PixelText size="small" style={{ fontStyle: 'italic', lineHeight: 20, ...(Platform.OS === 'web' ? { fontFamily:'"Bradley Hand", "Segoe Print", Georgia, serif', fontSize:16 } : {}) }}>{children}</PixelText>
  </View>;
}
function Notebook({ state, dispatch }) {
  const [note,setNote] = useState('');
  const pins = Object.values(state.trails.progress).filter(p => p.pin).length;
  const tally = state.meta.rowanWins || 0;
  const lane = state.meta.lane || {};
  return <FieldCard tone="paper" pad={13} title="Field notes">
    <Line>{pins} trail pins · {tally} wins against Rowan</Line>
    {lane.bridge && <Line>Beck rebuilt the crossing over the pond.</Line>}
    {lane.rescue === 'home' && <Line>Button found the way back to Nia.</Line>}
    {(state.meta.milestones || []).slice(0,8).map((entry,i) => <Line key={i}>{entry.day}   {entry.text}</Line>)}
    <TextInput accessibilityLabel="Write a journal note" value={note} onChangeText={setNote} multiline maxLength={180}
      placeholder="What happened today?" placeholderTextColor={tokens.textOnPaperDim}
      style={{ ...fonts.body, marginVertical: 10, borderColor: tokens.sheetEdge, borderWidth: 1, padding: 10, color: tokens.textOnPaper, minHeight: 60 }} />
    <PixelButton tone="dark" size="small" label="Keep note" disabled={!note.trim()}
      onPress={() => { dispatch({ type: 'JOURNAL_NOTE', payload: { text: note } }); setNote(''); cue('page'); }} />
    {(state.meta.journal || []).map((entry,i) => <Line key={i}>{entry.day}   {entry.text}</Line>)}
  </FieldCard>;
}

export default function FieldJournal({ page, open }) {
  const { state, dispatch } = useGame();
  const { navigate } = useNav();
  const clock = worldClock(state);
  const complete = state.meta.townTourDone;
  const local = !state.meta.travel?.chamber && (!state.meta.travel?.town || state.meta.travel.town==='sunkist');
  const lane = state.meta.lane || {};
  const link = (label, sublabel, target, icon = 'book', params) => (
    <TrailAction label={label} sublabel={sublabel} icon={icon} tone="paper" onPress={() => {
      cue('page');
      if (target.startsWith('#')) open(target.slice(1));
      else navigate(target, params);
    }} />
  );
  const route = getRoute(state.trails.activeId);
  const pins = Object.entries(state.trails.progress).filter(([,prog]) => prog.pin);
  return <View style={{ gap: 9 }}>
    {page === 'journal' && <>
      {complete && local && link('Around town', 'Meet your neighbors and follow their stories', 'laneLife','party')}
      {complete && link('Almanac', clockLabel(clock) + ' · ' + clock.season + ' · ' + clock.weather, 'almanac', 'compass')}
      {complete && <PocketGuide state={state} />}
      {complete && link('Post office', 'Club cards, trading and cooperative journeys', 'post','knot')}
      {complete && link('Quest log', 'Your goals and earned tokens', '#phone','spark')}
      {!complete && <FieldCard tone="paper" title="The first morning" caption="Finish the home tour, then meet Rowan on the bench to open the town journal." />}
      <Notebook state={state} dispatch={dispatch} />
    </>}
    {page === 'main' && <>
      {link('Trail gear', 'Wear a charm or inspect your collection', '#gear','spark')}
      {link('Smoothies & snacks', 'Food and recovery', '#food','bag')}
      {link('Kinship knots', (state.bag.knot || 0) + ' in the pack', '#knots','knot')}
      {link('Personal items', 'Manuals and keepsakes', '#personal')}
    </>}
    {page === 'map' && <>
      {complete?<Foldout bridge={lane.bridge}/>:null}
      <FieldCard tone="paper" title={route.name} caption={route.region + ' · ' + pins.length + ' trails cleared'} />
      {complete && !state.meta.travel?.chamber && link('Town stops','Local trails, roads and your save point','station','compass')}
      {complete && link('Unfold world map','All regions, pins and trail gates','world','compass')}
      {complete && !state.meta.travel?.chamber && link('Trail camp','Discoveries, cooking and your next walk','trailCamp','move')}
      {complete && link('Almanac', 'Time, seasons and weather', 'almanac','compass')}
      {pins.map(([id]) => <FieldCard key={id} tone="paper" title={getRoute(id).name} caption={getRoute(id).pinName} />)}
    </>}
    {page === 'training' && <>
      {state.party.length > 0 && link('Move Learner','Gym library and rotating attacks','moveLearner','move')}
      {state.party.length > 0 && link('Mastery & evolution','Move ranks, training pace and Rowan','legacy','spark')}
      {complete && local && link('Quest Fitness','Plan your week and enter the monthly cup','clubhouse','grid')}
      {link('Training records','Phone, workouts and personal bests','#phone','book')}
      {complete && link('This week','Training history','week','grid')}
    </>}
    {page === 'album' && <>
      {state.party.length > 0 && link('Your companion','Play, personality and memories','buddy','party')}
      {link('Team', state.party.length + ' companions','party','party')}
      {link('Species index','Discoveries and evolution families','index')}
      {complete && local && link('Souvenir wall','Photos and trophies','homestead','spark',{tab:'wall'})}
    </>}
    {page === 'keys' && <>
      <FieldCard tone="paper" title="Brass keys" pad={12}>
        <Line>Quest Fitness · {state.started ? 'Member' : 'Meet Coach Maple'}</Line>
        <Line>Garden Cottage · {complete ? 'Welcome inside' : 'Follow Rowan'}</Line>
        <Line>Mill House · {lane.moved ? 'Occupied' : 'South road, west fork'}</Line>
        <Line>Sunroom · {state.meta.homestead?.expanded ? 'Built' : 'Available at home'}</Line>
      </FieldCard>
      {complete && local && link('Home & garden','Furnish the house and host a visitor','homestead','bag')}
      {complete && <Line>East lane · Potting Shed, Beck’s Workshop, Finch’s Wagon and League Hall</Line>}
      {complete && link('Gym rooms','Check your training passes','clubhouse','grid',{tab:'Rooms'})}
    </>}
    {page === 'badges' && <FieldCard tone="paper" title="Trail pins" pad={12}>
      <Line>{pins.length} Keeper wins · {REGIONS.filter(r => regionBadgeEarned(state.trails,r.id)).length} regional badges</Line>
      {pins.map(([id]) => <Line key={id}>{getRoute(id).name} · {getRoute(id).pinName}</Line>)}
    </FieldCard>}
    {page === 'wallet' && <FieldCard tone="paper" title={state.credits + ' Quest Credits'} pad={12}>
      {state.meta.receipts?.length ? state.meta.receipts.map((r,i) => <Line key={i}>
        {r.day} · {r.name}{'\n'}{r.amount > 0 ? '+' : ''}{r.amount} · Balance {r.balance}
      </Line>) : <Line>Receipts from new purchases and rewards will appear here.</Line>}
    </FieldCard>}
  </View>;
}
