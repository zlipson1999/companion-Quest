import React, { useEffect, useRef, useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { Arm, Leg, Torso, ExerciseHead, GEARS, SKIN, DEFAULT_GEAR } from './CardioExerciseSprite';
import { stationPose } from '../data/stationPose';
import { getMovement } from '../data/movements';
import { STATIONS } from '../data/clubLife';
import { gymMoveFor } from '../data/gymMoves';
import { formatSet, unitLabel, MAX_WEIGHT } from '../modules/forge/weight';
import { useGame, useCompanion } from '../state';
import { useNav } from '../screens/navContext';
import { cue } from '../audio/livingSound';
import useReducedMotion from '../state/useReducedMotion';
import { tokens, space } from '../theme';
import PixelSprite from './PixelSprite';
import FieldCard from './FieldCard';
import PixelText from './PixelText';
import PixelButton from './PixelButton';

function StudioPose({ exercise, code, state, active }) {
  const [frame, setFrame] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!active || reduce) return undefined;
    const timer = setInterval(() => setFrame((n) => (n + 1) % 20), 104);
    return () => clearInterval(timer);
  }, [active, reduce]);
  const p = stationPose(code, exercise.id, frame);
  const outfit = state.playerOutfit;
  const character = state.playerGender;
  const gear = GEARS[outfit] || GEARS[DEFAULT_GEAR[character]] || GEARS.grove;
  const skin = SKIN[character] || SKIN.man;
  const [x, y] = p.arms[1].end.map((n) => Math.round(n * 32));
  return <View style={{ width: 72, height: 77 }}>
    <Svg width={72} height={77} viewBox="0 0 72 77">
      <Rect x={6} y={68} width={60} height={3} fill={p.mat ? '#49ae99' : '#120d11'} />
      {p.bar ? <Path d="M6 67V17H65V67M6 20H65" stroke="#bfad87" strokeWidth="2" fill="none" /> : null}
      {p.cable ? <Path d={'M8 67V17H19L' + x + ' ' + y} stroke="#c8b181" strokeWidth="2" fill="none" /> : null}
      {p.bench ? <Path d="M12 67V53H47V67M9 52H49" stroke="#8ea7a1" strokeWidth="4" fill="none" /> : null}
      <Leg leg={p.legs[0]} shaded gear={gear} />
      <Arm arm={p.arms[0]} shaded gear={gear} skin={skin} />
      <Torso pose={p} gear={gear} />
      <Leg leg={p.legs[1]} gear={gear} />
      <Arm arm={p.arms[1]} gear={gear} skin={skin} />
    </Svg>
    <ExerciseHead pose={p} character={character} outfit={outfit} size={32} />
    {exercise.equipment !== 'bodyweight' ? <Svg width={72} height={77} style={StyleSheet.absoluteFill}>
      <Circle cx={x} cy={y} r={code === 'R' ? 6 : 4} stroke="#191014" strokeWidth={2} fill="#648486" />
      <Rect x={x - 1} y={y - 2} width={2} height={3} fill="#edcc76" />
    </Svg> : null}
  </View>;
}

function Action({ label, onPress, disabled, gold }) {
  return <PixelButton tone={gold ? 'gold' : 'plain'} size="small" label={label} disabled={disabled}
    style={{ flexGrow: 1, minWidth: 65, paddingHorizontal: 8 }} onPress={onPress} />;
}

function Field({ label, value, set, decimal, max }) {
  return <View style={{ flex: 1 }}>
    <PixelText size="tiny" align="center">{label}</PixelText>
    <TextInput accessibilityLabel={label} value={value} selectTextOnFocus
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      style={styles.number} onChangeText={(s) => {
        const txt = s.replace(',', '.');
        if ((decimal ? /^\d{0,4}(\.\d{0,2})?$/ : /^\d{0,3}$/).test(txt) && (txt === '' || Number(txt) <= max)) set(txt);
      }} />
  </View>;
}

// Demonstration frames are purely visual. Only the player-confirmed quantity
// passes through the save action. Closing or changing a station logs nothing.
export default function StationPanel({ code, close, onActive }) {
  const { state, dispatch } = useGame();
  const { navigate } = useNav();
  const companion = useCompanion();
  const site = STATIONS[code];
  const [id, select] = useState(null);
  const [serial] = useState(state.meta.club?.serial || 0);
  const [sets, setSets] = useState('1');
  const [amount, setAmount] = useState('');
  const [weight, setWeight] = useState('');
  const submitted = useRef(false);
  const done = (state.meta.club?.serial || 0) !== serial;
  const move = gymMoveFor(id);
  const exercise = getMovement(id);
  const units = unitLabel(state.settings);
  const prior = state.modules?.forge?.records?.[id];
  const ready = Number(amount) >= 1 && Number(sets) >= 1;
  const gear = companion?.trainingGear;
  const clear = () => {
    select(null); setSets('1'); setAmount(''); setWeight(''); onActive(false);
  };
  const save = () => {
    if (submitted.current || !ready) return;
    submitted.current = true;
    dispatch({ type: 'CLUB_SET', payload: {
      serial, memberId: companion.id, code, movementId: id, sets: +sets, amount: +amount, weight: +weight,
    } });
    cue('equipment', id);
    onActive(false);
  };
  if (done) {
    const record = state.meta.club.last;
    return <FieldCard tone="paper" title={record.pr ? 'New personal best!' : 'Set logged'}>
      <PixelText size="label">{exercise.name} · {formatSet(record, exercise, units)}</PixelText>
      <PixelText size="small" style={{ marginVertical: 8 }}>
        {record.xp ? '+' + record.xp + ' XP' : 'Daily Forge XP collected'}{record.bonus ? ' · +2 scarf bond' : ''} · Saved to Forge records
      </PixelText>
      <View style={styles.row}>
        <Action label="Back to floor" onPress={close} />
        <Action label="Move Learner" gold onPress={() => { close(); navigate('moveLearner'); }} />
      </View>
    </FieldCard>;
  }
  return <FieldCard pad={12} title={site.label}>
    {id ? <>
      <View style={styles.row}>
        <StudioPose code={code} exercise={exercise} state={state} active />
        <View style={{ flex: 1 }}>
          <PixelText size="label">{exercise.name}</PixelText>
          <PixelText size="small" color={tokens.accent}>{companion.gymMoves?.includes(move.id) ? 'Learned' : 'Teaches'} · {move.name}</PixelText>
          <PixelText size="tiny">{prior ? 'Best · ' + formatSet(prior, exercise, units) : 'Enter your completed set.'}</PixelText>
        </View>
        <PixelSprite growthPath={companion.growthPath} spriteKey={companion.creature.sprite} size={52} bob palette={companion.creature.palette} accessibilityLabel={companion.creature.name} />
      </View>
      <View style={styles.row}>
        <Field label="Sets" value={sets} set={setSets} max={30} />
        <Field label={exercise.unit === 'seconds' ? 'Sec per set' : 'Reps per set'} value={amount} set={setAmount} max={999} />
        {exercise.equipment !== 'bodyweight' ? <Field label={'Load (' + units + ')'} value={weight} set={setWeight} max={MAX_WEIGHT} decimal /> : null}
      </View>
      <PixelText size="tiny" style={{ marginVertical: 7 }}>{companion.creature.name} {amount ? 'counts ' + amount + (exercise.unit === 'seconds' ? ' seconds.' : ' reps.') : 'is watching your set.'} Only what you save counts.</PixelText>
      <View style={styles.row}>
        <Action label="Back" onPress={clear} />
        <Action label="+1" onPress={() => {
          setAmount(String(Math.min(999, Number(amount) + 1)));
          if (gear === 'bell') cue('equipment', 'bell');
        }} />
        <Action label="Log set" gold disabled={!ready} onPress={save} />
      </View>
    </> : <>
      <PixelText size="small" style={{ marginBottom: 8 }}>Choose an exercise to preview it and log a set.</PixelText>
      <View style={styles.row}>
        {site.ids.map((k) => <PixelButton key={k} label={getMovement(k).name} size="small" tone="plain"
          style={{ flexBasis: '46%', flexGrow: 1, paddingHorizontal: 5 }} onPress={() => {
            cue('equipment', k); select(k); onActive(true);
          }} />)}
      </View>
      <View style={[styles.row, { marginTop: space.sm }]}>
        <Action label="Leave" onPress={close} />
        <Action label="Forge" gold onPress={() => { close(); navigate('forge'); }} />
        {site.workout ? <Action label="Full circuit" onPress={() => { close(); navigate('workout', { workoutId: site.workout }); }} /> : null}
      </View>
    </>}
  </FieldCard>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 7, flexWrap: 'wrap', alignItems: 'center' },
  number: { minHeight: 43, backgroundColor: tokens.sheet, color: tokens.textOnPaper, textAlign: 'center',
    fontSize: 18, fontWeight: '700', marginTop: 4, borderRadius: 6, borderWidth: 2, borderColor: tokens.sheetEdge },
});
