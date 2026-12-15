import {LifePose} from '../components/LivingMotion';
import {workoutMood} from '../data/bondArts';
import {disposition} from '../state/buddyReducer';
import PartnerMotion from '../components/PartnerMotion';
// Workouts module: pick a real routine, do it, and log it for XP + bond.

import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen, DialogueBox, PixelText, PixelButton, PixelSprite, FieldCard, TrailAction } from '../components';
import { palette, space } from '../theme';
import { useGame, useCompanion } from '../state';
import { levelFromXp } from '../state/leveling';
import { useNav } from './navContext';
import { playSfx } from '../audio';
import { movesLearnedBetween } from '../data/exercises';
import { WORKOUTS } from '../data/workouts';
import { workoutGymIds } from '../data/gymMoves';
import { learnGymMoves, pendingGymMoves } from '../state/gymLearning';
import { pacingForGoal } from '../data/route';
import { workoutComplete, levelUpLine } from '../coach';

export default function WorkoutScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const { navigate, goBack, back } = useNav();

  // A station can name the routine it IS. Walking onto the turf lane is
  // already a choice, so the turf opens the warm-up rather than the list of
  // every routine with the warm-up somewhere in it. Backing out of one of
  // those goes back to the room, not to a list you never asked for.
  const pinned = params.workoutId && WORKOUTS.some((w) => w.id === params.workoutId)
    ? params.workoutId
    : null;

  const [phase, setPhase] = useState(pinned ? 'detail' : 'list');
  const [selected, setSelected] = useState(pinned);
  const [resultLines, setResultLines] = useState([]);
  const [stepsDone, setStepsDone] = useState([]);
  const completionStarted = useRef(false);

  const mood=companion && state.meta.sunkistChapter ? workoutMood(disposition(companion,state.activeIndex),selected) : null;
  const workout = selected ? WORKOUTS.find((w) => w.id === selected) : null;
  const checklist = workout && (workout.checklist || state.meta.sunkistChapter);
  const readyToLog = workout && workout.steps.length > 0 && (!checklist || stepsDone.length === workout.steps.length);

  const sessionXp = (routine) => Math.round((routine.reward.xp || 0) * (pacingForGoal(state.goalId).workoutXpMult || 1));

  const complete = () => {
    if (!readyToLog || completionStarted.current) return;
    completionStarted.current = true;
    const gainedXp = sessionXp(workout);
    // The iron is reachable before pairing. The session still happened —
    // COMPLETE_WORKOUT already no-ops companion XP on an empty party —
    // but the dialogue used to read companion.creature and throw.
    dispatch({
      type: 'COMPLETE_WORKOUT',
      // Each line of the routine is a set you did, so a six-part circuit
      // counts as six rather than as one.
      payload: { workoutId: workout.id, reward: workout.reward, sets: workout.steps.length },
    });
    // Maple runs independently and credits only her completed stages.
    if (!workout.guided) learnGymMoves(state, dispatch, workoutGymIds(workout.id));
    playSfx('heal');
    const lines = companion
      ? [
          { speaker: companion.creature.name, text: mood?.line || workoutComplete() },
          { speaker: 'Narration', text: `+${gainedXp} XP   +${workout.reward.bond} bond` },
        ]
      : [
          { speaker: 'Narration', text: 'You did the work.' },
          { speaker: 'Narration', text: 'Meet Coach Maple in the gym — then this session has someone to grow.' },
        ];
    if (companion) {
      const afterLevel = levelFromXp(companion.xp + gainedXp);
      if (afterLevel > companion.level) {
        playSfx('levelup');
        lines.push({ speaker: 'Narration', text: levelUpLine(companion.creature.name, afterLevel) });
        if (state.meta.sunkistChapter) {
          for (const move of movesLearnedBetween(companion.level, afterLevel)) {
            lines.push({ speaker: 'Coach Maple', text: companion.creature.name + ' learned ' + move.name + '! It’s in your rotation now.' });
          }
        }
      }
    }
    setResultLines(lines);
    setPhase('result');
  };

  if (phase === 'result') {
    return (
      <Screen style={{ padding: space.md, justifyContent: 'flex-end' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {companion ? (
            <PartnerMotion member={companion} s={98} pose={mood?.pose}><LifePose s={98} pose={mood?.pose}>
              <PixelSprite growthPath={companion.growthPath} spriteKey={companion.creature.sprite} palette={companion.creature.palette} size={110} expression={mood?.pose}/>
            </LifePose></PartnerMotion>
          ) : (
            <PixelText
              size="tiny"
              color={palette.windowFill}
              align="center"
              style={{ lineHeight: 14 }}
              accessibilityRole="text"
              accessibilityLabel="Meet Coach Maple in the gym."
            >
              Meet Coach Maple in the gym.
            </PixelText>
          )}
        </View>
        <DialogueBox lines={resultLines} onComplete={pinned || (state.meta.sunkistChapter && back.to === 'gym') ? goBack : () => navigate('hub')} />
      </Screen>
    );
  }

  if (phase === 'detail' && workout) {
    const lessons = workout.guided ? [] : pendingGymMoves(state, workoutGymIds(workout.id));
    return (
      <Screen style={{ padding: space.md }}>
        <PixelText size="heading" color={palette.secondary} align="center" style={{ marginVertical: space.sm }}>
          {workout.name}
        </PixelText>
        <ScrollView showsVerticalScrollIndicator={false}>
          <FieldCard tone="paper" pad={14}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.sm }}>
              <PixelText size="tiny" color={palette.accentDark}>
                {workout.intensity}
              </PixelText>
              <PixelText size="tiny" color={palette.windowTextDim}>
                ~{workout.minutes} min
              </PixelText>
            </View>
            {lessons.length ? <View style={{ marginBottom: 12 }}>
              <PixelText size="small" color={palette.primaryDark}>
                {companion.creature.name} can learn {lessons.length} {lessons.length === 1 ? 'move' : 'moves'}
              </PixelText>
              <PixelText size="tiny" color={palette.accentDark} style={{ marginTop: 4, lineHeight: 15 }}>
                {lessons.map((move) => move.name).join(' · ')}
              </PixelText>
            </View> : null}
            {checklist ? <PixelText size="tiny" color={palette.windowTextDim} style={{ marginBottom: 10 }}>
              {state.meta.sunkistChapter
                ? `Check off each step, then log your session. ${stepsDone.length}/${workout.steps.length}`
                : 'Do each movement, then check it off.'}
            </PixelText> : null}
            {workout.steps.map((s, i) => checklist ? (
              <TrailAction key={i} label={s} tone="paper" selected={stepsDone.includes(i)}
                sublabel={stepsDone.includes(i) ? 'Done' : undefined} style={{ marginBottom: 7 }}
                onPress={() => setStepsDone((done) => done.includes(i) ? done.filter((step) => step !== i) : [...done, i])} />
            ) : (
              <View key={i} style={{ flexDirection: 'row', marginBottom: 8 }}>
                <PixelText size="small" color={palette.accent}>
                  {i + 1}.{' '}
                </PixelText>
                <PixelText size="small" color={palette.windowText} style={{ flex: 1, lineHeight: 16 }}>
                  {s}
                </PixelText>
              </View>
            ))}
          </FieldCard>
          <FieldCard tone="ink" pad={12} style={{ marginTop: space.sm }}>
            <PixelText size="tiny" color={palette.secondary}>
              +{sessionXp(workout)} XP · +{workout.reward.bond} bond
            </PixelText>
          </FieldCard>
        </ScrollView>
        <View style={{ flexDirection: 'row', marginTop: space.sm }}>
          <PixelButton
            label={pinned ? back.label : 'Back'}
            tone="plain"
            sound="cancel"
            style={{ flex: 1, marginRight: 6 }}
            onPress={() => (pinned ? goBack() : setPhase('list'))}
          />
          <PixelButton label={workout.checklist ? 'Log Warm-Up' : checklist ? 'Log Session' : 'I Did It!'}
            disabled={!readyToLog} tone="gold" style={{ flex: 1, marginLeft: 6 }} onPress={complete} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen style={{ padding: space.md }}>
      <PixelText size="heading" color={palette.secondary} align="center" style={{ marginVertical: space.sm }}>
        Off the Shelf
      </PixelText>
      <PixelText size="tiny" color={palette.windowTextDim} align="center" style={{ marginBottom: space.md }}>
        Sessions already written. Real work, so {companion ? companion.creature.name : 'your companion'} grows from it.
      </PixelText>
      <ScrollView showsVerticalScrollIndicator={false}>
        {WORKOUTS.filter((w) => !w.guided).map((w) => {
          const count = pendingGymMoves(state, workoutGymIds(w.id)).length;
          return (
            <View key={w.id} style={{ marginBottom: space.sm }}>
              <FieldCard tone="paper" pad={12}>
                <Pressable accessibilityRole="button" onPress={() => { playSfx('confirm'); setSelected(w.id); setStepsDone([]); setPhase('detail'); }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <PixelText size="body" color={palette.windowText} style={{ flex: 1, marginRight: space.sm }}>
                      {w.name}
                    </PixelText>
                    <PixelText size="tiny" color={palette.accentDark}>
                      {w.intensity}
                    </PixelText>
                  </View>
                  <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: 8, lineHeight: 14 }}>
                    {w.description}  ·  +{sessionXp(w)} XP
                  </PixelText>
                  {count ? <PixelText size="tiny" color={palette.primaryDark} style={{ marginTop: 8 }}>
                    {count} new {count === 1 ? 'move' : 'moves'} for {companion.creature.name}
                  </PixelText> : null}
                </Pressable>
              </FieldCard>
            </View>
          );
        })}
      </ScrollView>
      {/* The weights offer both: take one off the shelf, or write your own.
          Sending the player back to the hub to find the Forge made the rack a
          dead end for half of what it is meant to stand for. */}
      <PixelButton
        label="Build Your Own (Forge)"
        tone="dark"
        sound="confirm"
        style={{ marginBottom: space.sm }}
        onPress={() => navigate('forge')}
      />

      <PixelButton label={back.label} tone="plain" sound="cancel" onPress={goBack} style={{ marginTop: space.sm }} />
    </Screen>
  );
}
