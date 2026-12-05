// Exercise challenge. Your active companion channels real exercises into
// Resolve. Trail companions may tie a Kinship Knot with you after trust is built;
// bad-habit obstacles are cleared. Rotate changes the Circle's lead.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { Screen, DualPane, Menu, DialogueBox, BattleStage, Platform, StatusPlate, PixelText, PixelSprite, PixelButton, GrowthCeremony, FieldCard } from '../components';
import { palette, space, tokens, scale } from '../theme';
import { useGame, useCompanion, useParty } from '../state';
import { levelFromXp } from '../state/leveling';
import { useNav } from './navContext';
import useReducedMotion from '../state/useReducedMotion';
import { playSfx } from '../audio';
import { ENCOUNTERS } from '../data/obstacles';
import { getCreature } from '../data/creatures';
import { getItem } from '../data/items';
import { playerSprite, wardenSprite } from '../data/characters';
import { outfitPalette } from '../data/outfits';
import { trailBiome } from '../data/trailBiomes';
import { HUMAN_WORLD_ASPECT, illustratedArtFor } from '../data/characterArt';
import { battleLayout, BATTLE_STATUS_HEIGHTS } from '../data/battleLayout';
import { trailClearingBattleFrame } from '../data/trailClearingFrame';
import TrailClearingStage from '../components/TrailClearingStage';
import TrailBattlePane from '../components/TrailBattlePane';
import { HudPanel } from '../components/PixelHud';
import { isGrownForm } from '../data/wild';
import { canEvolve } from '../state/evolution';
import { evolveChecklist } from '../state/companionLife';
import { movesLearnedBetween } from '../data/exercises';
import { battleMoveRound, battleMovesFor, TRAIL_MANUALS, trailBattleDifficulty } from '../data/battleMoves';
import { CHARM_BY_ID } from '../data/charms';
import {
  charmArrivalHeal, charmOutgoingMult, charmIncoming,
  charmAfterMoveHeal, charmVictoryHeal, charmSurvivesLethal, charmShrugsKnotBacklash,
} from '../state/charmBattle';
import {
  wildIntro,
  sparIntro, trainerSparLines, wardenTrainerLines, movePrompt, moveLanded, victoryLines, defeatLines, levelUpLine, evolveLines,
  catchSuccessLines, catchFailLine, catchFullLine, noKnotLine, companionFledLines, swapLine,
  pinLines,
} from '../coach';

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function resolveTarget(params) {
  const id = params.targetId || params.creatureId;
  if (id) {
    const trainer = !!(params.opponent || params.trainerBattle);
    return {
      targetId: id,
      isCompanion: !trainer && !!params.isCompanion,
      hp: params.hp || 40,
      xp: params.xp || 20,
      bond: params.bond || 6,
      catchRate: trainer ? 0 : params.catchRate || 0,
    };
  }
  const e = ENCOUNTERS[params.encounterId] || ENCOUNTERS.sludgewad;
  return { targetId: e.creatureId, isCompanion: false, hp: e.hp, xp: e.xp, bond: e.bond, catchRate: 0 };
}

function GroundShadow({ width, color }) {
  const height = Math.max(3, width * 0.22);
  return <View pointerEvents="none" style={{ position: 'absolute', left: '50%', marginLeft: -width / 2,
    bottom: 2 - height, width, height, borderRadius: 100, backgroundColor: color, opacity: 0.29 }} />;
}

function DamagePop({ pop, color }) {
  const anim = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!pop.id) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 750, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [pop.id, anim]);
  if (!pop.id) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -6,
        alignSelf: 'center',
        paddingHorizontal: 9, paddingVertical: 5, borderRadius: scale.radius.small,
        backgroundColor: tokens.surface, borderWidth: 2, borderColor: tokens.accent, zIndex: 3,
        opacity: anim.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : -26] }) }],
      }}
    >
      <PixelText size="small" color={color}>-{pop.amount}</PixelText>
    </Animated.View>
  );
}

export default function BattleScreen({ params }) {
  useKeepAwake();
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const party = useParty();
  const { navigate } = useNav();
  const windowSize = useWindowDimensions();
  const compactActions = windowSize.width < 620 || windowSize.height < 500;
  const [sceneSize, setSceneSize] = useState({
    width: params.trailViewport?.width || (windowSize.width >= 840 ? windowSize.width * 0.66 : windowSize.width),
    height: params.trailViewport?.height || windowSize.height * 0.5,
  });
  const [statusHeights, setStatusHeights] = useState(BATTLE_STATUS_HEIGHTS);
  const finaleAtTrailEnd = Boolean(params.from === 'route' && params.warden && params.routeId);
  const clearingFrame = useMemo(() => finaleAtTrailEnd ? trailClearingBattleFrame({
    ...sceneSize, routeId: params.routeId, group: params.stageTone, trailMiles: params.trailViewport?.trailMiles,
  }) : null, [finaleAtTrailEnd, sceneSize, params.routeId, params.stageTone, params.trailViewport?.trailMiles]);

  const [difficulty] = useState(() =>
    trailBattleDifficulty(params.routeId, state.trails.progress[params.routeId]?.miles));
  const baseTarget = resolveTarget(params);
  const target = { ...baseTarget, hp: Math.round(baseTarget.hp * difficulty.resolveMult) };
  const wild = params.opponent || getCreature(target.targetId);
  const returnTo = params.from === 'route' ? 'route' : params.from === 'gym' ? 'gym' : 'hub';
  const knots = state.bag.knot || 0;
  const teamFull = party.members.length >= 6;

  // The active companion's worn Trail Charm (Backpack → Trail Gear). The
  // scripted push-up contest ignores charms entirely — losing IS the lesson.
  const charmId = !params.sparIntro && companion ? companion.charm : null;
  const charmName = charmId && CHARM_BY_ID[charmId] ? CHARM_BY_ID[charmId].name : null;
  // Battle-scoped charm memory: confirmed moves (Momentum Feather's streak,
  // Steady Cord / Trail Spark's "first"), hits taken (Morning Dew's "first"),
  // and the once-per-battle triggers.
  const charmRef = useRef({ moves: 0, hits: 0, secondWind: false, balanceRoot: false });

  // Fuelseed / Restleaf arrive already part-recovered; the intro says so.
  const arrival = companion
    ? charmArrivalHeal(charmId, Math.max(1, Math.round(companion.hp || 1)), companion.maxHp, charmName)
    : { hp: 1, note: null };

  const [wildHp, setWildHp] = useState(target.hp);
  const [companionHp, setCompanionHp] = useState(() => arrival.hp);
  const [phase, setPhase] = useState('message');
  const [lines, setLines] = useState(() => {
    if (!companion) {
      return [{ speaker: 'Narration', text: 'Meet Coach Maple in the gym — then the trail has someone to stand with you.' }];
    }
    const arrivalNote = arrival.note ? [{ speaker: 'Narration', text: arrival.note }] : [];
    const intro = params.regionalWarden && params.trainerBattle
      ? wardenTrainerLines(companion.creature.name, params.trainer || 'Warden', wild.name, params.trainerLine)
      : params.trainerBattle || params.trainer
      ? trainerSparLines(companion.creature.name, params.trainer || 'Keeper', wild.name)
      : params.opponent
        ? sparIntro(companion.creature.name, wild.name)
        : wildIntro(companion.creature.name, wild.name, target.isCompanion, isGrownForm(wild.id));
    return [...intro, ...arrivalNote];
  });
  const thenRef = useRef(() => setPhase('menu'));
  const [selectedMove, setSelectedMove] = useState(null);
  const [hold, setHold] = useState(0);
  const [round] = useState(() => battleMoveRound(state.meta.battleMoveRound));
  const [partyMoves] = useState(() => party.members.map((member) => battleMovesFor(member, round, {
    sparIntro: params.sparIntro,
    extraReps: difficulty.extraReps,
  })));
  const battleMoves = partyMoves[party.activeIndex] || [];
  useEffect(() => {
    if (partyMoves.length && !params.sparIntro) dispatch({ type: 'ADVANCE_BATTLE_MOVES', payload: { round } });
  }, [dispatch, params.sparIntro, partyMoves, round]);
  const getMove = (id) => battleMoves.find((m) => m.id === id) || null;
  const selected = getMove(selectedMove);
  const [wildHit, setWildHit] = useState(0);
  const [companionHit, setCompanionHit] = useState(0);
  const [wildLunge, setWildLunge] = useState(0);
  const [companionLunge, setCompanionLunge] = useState(0);
  const [wildPop, setWildPop] = useState({ id: 0, amount: 0 });
  const [compPop, setCompPop] = useState({ id: 0, amount: 0 });
  const timersRef = useRef([]);
  const later = (ms, fn) => timersRef.current.push(setTimeout(fn, ms));
  // How many rounds of Rowan's contest you have survived (spar only).
  const sparTurns = useRef(0);
  useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

  const wildEnter = useRef(new Animated.Value(finaleAtTrailEnd ? 0 : 90)).current;
  const compEnter = useRef(new Animated.Value(finaleAtTrailEnd ? 0 : -110)).current;
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    // Both combatants slide in from off-screen, which is a lot of travel at
    // once. Reduced motion puts them where they belong and lets the scene
    // simply be there.
    // The final party is already at this clearing. Keep its feet on the
    // plateau when the battle camera opens, without sliding through its rails.
    if (reduceMotion || finaleAtTrailEnd) {
      wildEnter.setValue(0);
      compEnter.setValue(0);
      return;
    }
    Animated.stagger(160, [
      Animated.timing(wildEnter, { toValue: 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(compEnter, { toValue: 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [wildEnter, compEnter, reduceMotion, finaleAtTrailEnd]);
  const [wildFaint, setWildFaint] = useState(false);
  const [companionFaint, setCompanionFaint] = useState(false);
  const [ceremony, setCeremony] = useState(null);

  const say = (ls, then) => {
    setLines(ls);
    thenRef.current = then || (() => setPhase('menu'));
    setPhase('message');
  };
  const handleSayComplete = () => {
    const t = thenRef.current;
    thenRef.current = () => setPhase('menu');
    if (t) t();
  };

  useEffect(() => {
    if (phase !== 'doing' || !selectedMove) return undefined;
    if (selected?.kind !== 'hold' || hold <= 0) return undefined;
    const id = setTimeout(() => setHold((h) => h - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, selectedMove, selected, hold]);

  if (!companion) {
    return (
      <Screen style={{ padding: space.md, justifyContent: 'flex-end' }}>
        <DialogueBox lines={lines} onComplete={() => navigate(returnTo)} />
      </Screen>
    );
  }

  const finish = () => navigate(returnTo);

  const maybeEvolve = (level, done) => {
    const creature = getCreature(companion.id);
    if (canEvolve(companion, creature, level)) {
      const evolved = getCreature(creature.evolvesTo);
      const evo = evolveLines(creature.name, evolved.name);
      say([evo[0], evo[1]], () => {
        playSfx('evolve');
        setCeremony({ from: creature, to: evolved, lines: evo, after: done, checks: evolveChecklist(companion, creature, level) });
        setPhase('morph');
      });
    } else {
      done();
    }
  };

  const runLevelEvolveThen = (beforeLevel, afterXp, done) => {
    const afterLevel = levelFromXp(afterXp);
    if (afterLevel > beforeLevel) {
      playSfx('levelup');
      const learned = movesLearnedBetween(beforeLevel, afterLevel).map(
        (m) => ({ speaker: 'Narration', text: `${companion.creature.name} learned ${m.name}!` })
      );
      say([{ speaker: 'Narration', text: levelUpLine(companion.creature.name, afterLevel) }, ...learned], () => maybeEvolve(afterLevel, done));
    } else {
      done();
    }
  };

  const wildCounter = () => 4 + Math.floor(target.hp / 15) + Math.floor(Math.random() * 4) + difficulty.counterBonus;

  const startMove = (moveId) => {
    const move = getMove(moveId);
    setSelectedMove(moveId);
    setHold(move.kind === 'hold' ? move.target : 0);
    setPhase('doing');
  };

  const confirmMove = () => {
    const move = getMove(selectedMove);
    dispatch({ type: 'LOG_EXERCISE', payload: { id: move.movementId || move.id, kind: move.kind, target: move.target, routeId: params.routeId } });
    // The worn charm shapes the confirmed move: Trail Spark / Steady Cord on
    // the first, Momentum Feather per streak, Breath Bell on holds, Focus
    // Stone / Form Ribbon / Kinship Thread on all of them. One charm worn,
    // so nothing stacks.
    const base = move.power + Math.floor((companion.level - 1) * 2);
    const outMult = charmOutgoingMult(charmId, {
      hold: move.kind === 'hold',
      moveIndex: charmRef.current.moves,
      bond: companion.bond,
    });
    const dmg = Math.max(1, Math.round(base * outMult));
    charmRef.current.moves += 1;
    // Rowan's push-up contest is a LESSON, not a fight you can win: Pebblepup
    // has months on a first-morning companion, so it never quite goes down,
    // and after a few honest turns it puts you down instead. Losing is the
    // point - it is what sends you home to learn the other half of the game.
    const scripted = !!params.sparIntro;
    const newWildHp = scripted ? Math.max(1, wildHp - dmg) : Math.max(0, wildHp - dmg);
    // Hydration Bead pays its sip the moment the movement is done — before
    // any counter lands, and before a victory is banked.
    const sipped = clamp(companionHp + charmAfterMoveHeal(charmId), 0, companion.maxHp);
    if (sipped !== companionHp) later(300, () => setCompanionHp(sipped));
    setCompanionLunge((n) => n + 1);
    later(140, () => {
      setWildHp(newWildHp);
      setWildHit((h) => h + 1);
      setWildPop((p) => ({ id: p.id + 1, amount: dmg }));
      playSfx('hit');
    });

    if (newWildHp <= 0) {
      later(430, () => setWildFaint(true));
      const beforeLevel = companion.level;
      // Recovery Shell breathes some Resolve back the moment the opponent
      // goes down; the healed value is what the save keeps.
      const shellHeal = charmVictoryHeal(charmId, companion.maxHp);
      const standingHp = clamp(sipped + shellHeal, 1, companion.maxHp);
      if (standingHp !== sipped) later(600, () => setCompanionHp(standingHp));
      const shellNote = shellHeal && standingHp > sipped
        ? [{ speaker: 'Narration', text: `${charmName} hums — ${companion.creature.name} recovers ${standingHp - sipped} Resolve.` }]
        : [];
      if (target.isCompanion) {
        const half = Math.max(6, Math.floor(target.xp / 2));
        const afterXp = companion.xp + half;
        dispatch({ type: 'WIN_BATTLE', payload: { xp: half, bond: 0, targetId: target.targetId, companionHp: standingHp } });
        say([{ speaker: companion.creature.name, text: moveLanded(companion.creature.name, move) }, ...companionFledLines(wild.name), ...shellNote], () =>
          runLevelEvolveThen(beforeLevel, afterXp, finish)
        );
      } else {
        const afterXp = companion.xp + target.xp;
        const alreadyPinned = !!(
          params.routeId
          && state.trails
          && state.trails.progress
          && state.trails.progress[params.routeId]
          && state.trails.progress[params.routeId].pin
        );
        const firstPin = !!params.regionalWarden && !alreadyPinned;
        const manual = params.warden && !alreadyPinned && TRAIL_MANUALS.find((entry) => entry.keeperTrail === params.routeId);
        const manualLine = manual ? [{ speaker: 'Narration', text: `The Keeper gives you the ${manual.name}. It’s in your backpack.` }] : [];
        dispatch({
          type: 'WIN_BATTLE',
          payload: {
            xp: target.xp,
            bond: target.bond,
            targetId: target.targetId,
            companionHp: standingHp,
            spar: !!(params.opponent || params.sparIntro || (params.trainerBattle && !params.warden)),
            warden: !!params.warden,
            regionalWarden: !!params.regionalWarden,
            routeId: params.routeId,
          },
        });
        playSfx('victory');
        if (firstPin) {
          say(
            [...pinLines(params.trainer || wild.name, params.pinName || 'Quest Pin', params.nextTrail), ...manualLine, ...shellNote],
            () => runLevelEvolveThen(beforeLevel, afterXp, finish)
          );
        } else {
          say([...victoryLines(companion.creature.name, wild.name, target.xp), ...manualLine, ...shellNote], () => runLevelEvolveThen(beforeLevel, afterXp, finish));
        }
      }
      return;
    }

    // In the contest his counters GROW - round one stings, round two hurts,
    // round three ends it whatever your Resolve was.
    const sparRound = sparTurns.current + 1;
    if (scripted) sparTurns.current = sparRound;
    // Pace Token thins every counter, Morning Dew halves the first; the
    // scripted contest takes neither excuse.
    let counter = scripted
      ? (sparRound >= 3 ? companionHp : Math.max(10, Math.ceil(companion.maxHp * 0.35)))
      : wildCounter();
    let charmNotes = [];
    if (!scripted) {
      const inc = charmIncoming(charmId, counter, charmRef.current.hits, charmName);
      counter = inc.dmg;
      charmRef.current.hits += 1;
      if (inc.note) charmNotes.push({ speaker: 'Narration', text: inc.note });
    }
    let newCompHp = Math.max(0, sipped - counter);
    // Second Wind Band: once per battle, a hit that would drop you leaves
    // exactly 1 Resolve instead.
    if (!scripted && newCompHp <= 0 && charmSurvivesLethal(charmId) && !charmRef.current.secondWind) {
      charmRef.current.secondWind = true;
      newCompHp = 1;
      charmNotes.push({ speaker: 'Narration', text: `${charmName} holds! ${companion.creature.name} stands at 1 Resolve.` });
    }
    later(650, () => setWildLunge((n) => n + 1));
    later(790, () => {
      setCompanionHp(newCompHp);
      setCompanionHit((h) => h + 1);
      setCompPop((p) => ({ id: p.id + 1, amount: counter }));
      playSfx('hit');
    });
    say(
      [
        { speaker: companion.creature.name, text: moveLanded(companion.creature.name, move) },
        scripted
          ? { speaker: 'Rowan', text: sparRound >= 3
              ? 'And... down! Pebblepup barely broke a sweat.'
              : `Not bad! But Pebblepup has months on you two. (-${counter})` }
          : { speaker: 'Narration', text: `${wild.name} pushes back! Your resolve dips. (-${counter})` },
        ...charmNotes,
      ],
      () => {
        if (newCompHp <= 0) {
          setCompanionFaint(true);
          setTimeout(doDefeat, 500);
        } else {
          setPhase('menu');
        }
      }
    );
  };

  const attemptCatch = () => {
    if (knots <= 0) {
      say([{ speaker: 'Narration', text: noKnotLine() }], () => setPhase('menu'));
      return;
    }
    if (teamFull) {
      say([{ speaker: 'Narration', text: catchFullLine(wild.name) }], () => setPhase('menu'));
      return;
    }
    dispatch({ type: 'CONSUME_ITEM', payload: { itemId: 'knot' } });
    const shared = 1 - wildHp / target.hp;
    const standing = companionHp / companion.maxHp;
    const chance = clamp(
      target.catchRate * (0.25 + 0.45 * shared + 0.3 * standing) + Math.min(0.15, companion.bond / 300),
      0.05,
      0.95
    );
    if (Math.random() < chance) {
      const beforeLevel = companion.level;
      const afterXp = companion.xp + target.xp;
      dispatch({ type: 'SET_HP', payload: { hp: companionHp } });
      dispatch({ type: 'GAIN_XP', payload: { amount: target.xp } });
      dispatch({ type: 'CATCH', payload: { creatureId: target.targetId, xp: 60, bond: 5 } });
      playSfx('catch');
      say(catchSuccessLines(wild.name), () => runLevelEvolveThen(beforeLevel, afterXp, finish));
    } else {
      // Balance Root's promise: once per battle, a refused Knot draws no
      // backlash at all — the moment stays calm.
      if (charmShrugsKnotBacklash(charmId) && !charmRef.current.balanceRoot) {
        charmRef.current.balanceRoot = true;
        say([
          { speaker: 'Narration', text: catchFailLine(wild.name) },
          { speaker: 'Narration', text: `${charmName} steadies the moment — no backlash comes.` },
        ], () => setPhase('menu'));
        return;
      }
      let counter = wildCounter();
      const inc = charmIncoming(charmId, counter, charmRef.current.hits, charmName);
      counter = inc.dmg;
      charmRef.current.hits += 1;
      let newCompHp = Math.max(0, companionHp - counter);
      const notes = inc.note ? [{ speaker: 'Narration', text: inc.note }] : [];
      if (newCompHp <= 0 && charmSurvivesLethal(charmId) && !charmRef.current.secondWind) {
        charmRef.current.secondWind = true;
        newCompHp = 1;
        notes.push({ speaker: 'Narration', text: `${charmName} holds! ${companion.creature.name} stands at 1 Resolve.` });
      }
      setWildLunge((n) => n + 1);
      later(140, () => {
        setCompanionHp(newCompHp);
        setCompanionHit((h) => h + 1);
        setCompPop((p) => ({ id: p.id + 1, amount: counter }));
        playSfx('hit');
      });
      say([{ speaker: 'Narration', text: catchFailLine(wild.name) + ` (-${counter})` }, ...notes], () => {
        if (newCompHp <= 0) {
          setCompanionFaint(true);
          setTimeout(doDefeat, 500);
        } else {
          setPhase('menu');
        }
      });
    }
  };

  // The bag mid-battle, exactly as Maple's tour promises: any item with an
  // effect can be shared, its heal lands on the battle's own Resolve, a
  // smoothie still logs as your real meal (USE_ITEM does all of that), and
  // taking the moment costs the turn — the wild answers, charms and all.
  const usableItems = Object.keys(state.bag)
    .filter((id) => (state.bag[id] || 0) > 0)
    .map((id) => getItem(id))
    .filter((item) => item && item.effect);

  // consumeBattleItem, not useBattleItem — see BagScreen: a `use`-prefixed
  // plain function is indistinguishable from a hook to tooling and readers.
  const consumeBattleItem = (itemId) => {
    const item = getItem(itemId);
    if (!item || !item.effect) return;
    dispatch({ type: 'USE_ITEM', payload: { itemId } });
    const heal = item.effect.heal || 0;
    const healed = clamp(companionHp + heal, 1, companion.maxHp);
    playSfx('heal');
    setCompanionHp(healed);
    const gains = [
      heal ? `+${healed - companionHp} Resolve` : null,
      item.effect.xp ? `+${item.effect.xp} XP` : null,
      item.effect.bond ? `+${item.effect.bond} bond` : null,
    ].filter(Boolean).join('  ');
    let counter = wildCounter();
    const notes = [];
    if (!params.sparIntro) {
      const inc = charmIncoming(charmId, counter, charmRef.current.hits, charmName);
      counter = inc.dmg;
      charmRef.current.hits += 1;
      if (inc.note) notes.push({ speaker: 'Narration', text: inc.note });
    }
    let newCompHp = Math.max(0, healed - counter);
    if (!params.sparIntro && newCompHp <= 0 && charmSurvivesLethal(charmId) && !charmRef.current.secondWind) {
      charmRef.current.secondWind = true;
      newCompHp = 1;
      notes.push({ speaker: 'Narration', text: `${charmName} holds! ${companion.creature.name} stands at 1 Resolve.` });
    }
    later(650, () => setWildLunge((n) => n + 1));
    later(790, () => {
      setCompanionHp(newCompHp);
      setCompanionHit((h) => h + 1);
      setCompPop((p) => ({ id: p.id + 1, amount: counter }));
      playSfx('hit');
    });
    say(
      [
        { speaker: 'Narration', text: `You share ${item.name} with ${companion.creature.name}.${gains ? `  ${gains}` : ''}` },
        { speaker: 'Narration', text: `${wild.name} presses the opening! (-${counter})` },
        ...notes,
      ],
      () => {
        if (newCompHp <= 0) {
          setCompanionFaint(true);
          setTimeout(doDefeat, 500);
        } else {
          setPhase('menu');
        }
      }
    );
  };

  const doSwap = (index) => {
    dispatch({ type: 'SET_HP', payload: { hp: companionHp } });
    dispatch({ type: 'SWAP_ACTIVE', payload: { index } });
    const incoming = party.members[index];
    setCompanionHp(Math.round(incoming.hp));
    setCompanionHit((h) => h + 1);
    say([{ speaker: 'Narration', text: swapLine(incoming.creature.name) }], () => setPhase('menu'));
  };

  const doDefeat = () => {
    playSfx('lowhp');
    dispatch({ type: 'LOSE_BATTLE', payload: { targetId: target.targetId } });
    // Losing the push-up contest IS the intro's ending: Rowan sends you home,
    // the contest is marked done (he got what he wanted), and the house tour
    // picks up the story - rest and food are the half of training the gym
    // cannot teach.
    if (params.sparIntro) {
      dispatch({ type: 'MARK_META', payload: { sparDone: true } });
      say(
        [
          { speaker: 'Rowan', text: 'Good contest! Nobody beats Pebblepup on day one - that is months of showing up, not talent.' },
          { speaker: 'Coach Maple', text: 'And that is the last lesson of your first morning: losing to yesterday’s work is how you find tomorrow’s. Go home - eat something real, and sleep. I will show you how.' },
        ],
        () => navigate('rest')
      );
      return;
    }
    say(defeatLines(companion.creature.name), () => navigate(returnTo));
  };

  const flee = () => {
    if (params.sparIntro || params.warden) return;
    playSfx('cancel');
    navigate(returnTo);
  };

  const move = selected;
  const holdReady = move && move.kind === 'hold' ? hold <= 0 : true;
  const companionMax = companion.maxHp;
  const stageTone = params.stageTone
    || ((params.opponent || params.trainerBattle) ? 'hall' : (params.from === 'route' ? 'grass' : 'trail'));
  const stageHorizon = params.horizon != null ? params.horizon : 0.16;

  const spacious = sceneSize.width >= 540;
  const compactStatus = finaleAtTrailEnd || sceneSize.height < 240 || sceneSize.width < 300;
  const layout = clearingFrame || battleLayout(sceneSize.width, sceneSize.height, {
    allyCardHeight: statusHeights.ally,
    enemyCardHeight: statusHeights.enemy,
  });
  const creatureSize = layout.ally.size;
  const enemySize = layout.enemy.size;
  const keeperSize = clearingFrame?.keeper.size ?? Math.max(18, Math.min(spacious ? 48 : 30, sceneSize.height * 0.11));
  const keeperSprite = wardenSprite(params.trainerKit || 'hero_man', 'down', 0);
  const keeperHeight = clearingFrame?.keeper.height ?? keeperSize * (illustratedArtFor(keeperSprite)?.aspect || HUMAN_WORLD_ASPECT);
  const leftCenter = layout.ally.x;
  const rightCenter = layout.enemy.x;
  const encounterLabel = params.warden ? (params.regionalWarden ? 'Warden challenge' : 'Keeper challenge')
    : params.opponent || params.trainerBattle ? 'Training together'
      : target.isCompanion ? 'A new companion' : 'Trail challenge';
  const cardStyle = (position) => ({
    position: 'absolute', ...position, zIndex: 3,
    shadowColor: tokens.shadow, shadowOpacity: 0.45, shadowRadius: 0,
    shadowOffset: { width: 0, height: 3 },
  });
  const measureStatus = (side, event) => {
    const height = event.nativeEvent.layout.height;
    if (height > 0) setStatusHeights((current) => Math.abs(current[side] - height) < 0.5 ? current : { ...current, [side]: height });
  };

  const statusPlates = (<>
        <StatusPlate
          name={companion.creature.name}
          level={companion.level}
          hp={companionHp}
          maxHp={companionMax}
          xpInto={companion.xpInto}
          xpNeeded={companion.xpNeeded}
          showNumbers
          compact={compactStatus}
          onLayout={(event) => measureStatus('ally', event)}
          style={clearingFrame ? { flex: 1, minWidth: 148 } : cardStyle(layout.allyCard)}
        />
        <StatusPlate
          name={wild.name}
          hp={wildHp}
          maxHp={target.hp}
          tag={params.trainer ? (spacious ? `${params.trainer}'s` : 'rival') : params.opponent ? 'sparring' : target.isCompanion ? 'wild' : isGrownForm(wild.id) ? 'grown' : 'obstacle'}
          tagColor={target.isCompanion ? palette.hpHigh : palette.danger}
          showNumbers
          compact={compactStatus}
          onLayout={(event) => measureStatus('enemy', event)}
          style={clearingFrame ? { flex: 1, minWidth: 148 } : cardStyle(layout.enemyCard)}
        />

  </>);
  const shadowColor = trailBiome(clearingFrame?.group || 'forest').shadow;
  const playerKey = clearingFrame ? playerSprite(state.playerGender, clearingFrame.player.facing, 0) : null;

  const Stage = clearingFrame ? TrailClearingStage : BattleStage;
  const top = (
    <Stage frame={clearingFrame} tone={stageTone} horizon={stageHorizon} groundAt={layout.enemy.feet / Math.max(1, sceneSize.height)}>
      <View
        style={{ flex: 1 }}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSceneSize((current) => current.width === width && current.height === height ? current : { width, height });
        }}
      >
        {!clearingFrame && sceneSize.height >= 470 ? (
          <HudPanel style={{ position: 'absolute', alignSelf: 'center', top: 22, paddingHorizontal: 16, paddingVertical: 8 }}>
            <PixelText size="small" color={tokens.textOnDark} style={{ fontWeight: '700' }}>{encounterLabel}</PixelText>
          </HudPanel>
        ) : null}

        {!clearingFrame ? statusPlates : null}

        {params.warden && params.trainer ? (
          <View style={{ position: 'absolute',
            left: clearingFrame ? clearingFrame.keeper.x - keeperSize / 2 : Math.min(sceneSize.width - keeperSize - 12, rightCenter + enemySize * 0.4),
            top: clearingFrame ? clearingFrame.keeper.feet - keeperHeight : Math.max(6, layout.enemy.feet - keeperHeight - 14),
            width: keeperSize, height: keeperHeight, opacity: clearingFrame ? 1 : 0.9 }}>
            {clearingFrame ? <GroundShadow width={clearingFrame.keeper.shadowWidth} color={shadowColor} /> : null}
            <PixelSprite
              spriteKey={keeperSprite}
              size={keeperSize} bob={false} walking={false} facing="down"
              accessibilityLabel={params.trainer}
            />
          </View>
        ) : null}

        {clearingFrame ? <View testID="trail-battle-player" pointerEvents="none" style={{ position: 'absolute',
          left: clearingFrame.player.x - clearingFrame.player.size / 2,
          top: clearingFrame.player.feet - clearingFrame.player.height,
          width: clearingFrame.player.size, height: clearingFrame.player.height }}>
          <GroundShadow width={clearingFrame.player.shadowWidth} color={shadowColor} />
          <PixelSprite spriteKey={playerKey} palette={outfitPalette(state.playerOutfit, state.playerGender, playerKey)}
            outfit={state.playerOutfit} backpack size={clearingFrame.player.size} bob={false} walking={false}
            facing={clearingFrame.player.facing} accessibilityLabel="Waiting beside your companion on the trail ledge" />
        </View> : null}

        <Animated.View testID={clearingFrame ? 'trail-battle-companion' : undefined} style={{
          position: 'absolute', left: leftCenter - creatureSize / 2,
          top: layout.ally.feet - creatureSize, width: creatureSize, height: creatureSize,
          alignItems: 'center', justifyContent: 'flex-end',
          transform: [{ translateX: compEnter }], zIndex: 2,
        }}>
          {clearingFrame ? <GroundShadow width={layout.ally.shadowWidth} color={shadowColor} /> :
            <View pointerEvents="none" style={{ position: 'absolute', bottom: -creatureSize * 0.06 }}>
              <Platform width={creatureSize * 0.96} tone={stageTone} />
            </View>}
          <PixelSprite
            spriteKey={companion.creature.sprite}
            palette={companion.creature.palette}
            size={creatureSize}
            locomotion
            facing={clearingFrame ? clearingFrame.player.facing : 'up'}
            flip={false}
            bob={!clearingFrame && !companionFaint}
            hitCount={companionHit}
            lungeCount={companionLunge}
            lungeDir={{ x: layout.ally.lunge.x / 20, y: layout.ally.lunge.y / 20 }}
            fainting={companionFaint}
            accessibilityLabel={`${companion.creature.name}, your companion`}
          />
          <DamagePop pop={compPop} color={palette.danger} />
        </Animated.View>

        <Animated.View testID={clearingFrame ? 'trail-battle-opponent' : undefined} style={{
          position: 'absolute', left: rightCenter - enemySize / 2,
          top: layout.enemy.feet - enemySize, width: enemySize, height: enemySize,
          alignItems: 'center', justifyContent: 'flex-end',
          transform: [{ translateX: wildEnter }], zIndex: 2,
        }}>
          {clearingFrame ? <GroundShadow width={layout.enemy.shadowWidth} color={shadowColor} /> :
            <View pointerEvents="none" style={{ position: 'absolute', bottom: -enemySize * 0.06 }}>
              <Platform width={enemySize * 0.96} tone={stageTone} />
            </View>}
          <PixelSprite
            spriteKey={wild.sprite}
            palette={wild.palette}
            size={enemySize}
            bob={!clearingFrame && !wildFaint}
            hitCount={wildHit}
            lungeCount={wildLunge}
            lungeDir={{ x: layout.enemy.lunge.x / 20, y: layout.enemy.lunge.y / 20 }}
            fainting={wildFaint}
            accessibilityLabel={wild.name}
            flip={!clearingFrame}
            facing="down"
          />
          <DamagePop pop={wildPop} color={palette.secondary} />
        </Animated.View>
      </View>
    </Stage>
  );

  let bottom;
  if (phase === 'menu') {
    const bondDisabled = knots <= 0;
    bottom = (
      <View style={{ padding: space.md }}>
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginBottom: 6 }}>
          Choose a move — then do it for real!
        </PixelText>
        <Menu
          tone="cream"
          columns={2}
          options={battleMoves.map((m) => ({
            label: m.name,
            value: m.id,
            sublabel: m.kind === 'hold' ? `${m.target}s ${m.exercise}` : `${m.target} ${m.exercise}`,
          }))}
          onSelect={(opt) => startMove(opt.value)}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: space.sm }}>
          {params.sparIntro || params.warden ? null : (
            <PixelButton label="Flee" tone="plain" sound="cancel" style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={flee} />
          )}
          {params.sparIntro ? null : (
            <PixelButton label="Backpack" icon="bag" tone="dark" sound="cursor"
              style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={() => setPhase('items')} />
          )}
          {party.members.length > 1 ? (
            <PixelButton label="Rotate" icon="party" tone="dark" sound="cursor" style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={() => setPhase('swap')} />
          ) : null}
          {target.isCompanion ? (
            <PixelButton label={`Tie a Knot (${knots})`} icon="knot" tone="gold" disabled={bondDisabled} style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={attemptCatch} />
          ) : null}
        </View>
      </View>
    );
  } else if (phase === 'items') {
    bottom = (
      <HudPanel style={{ margin: space.sm, padding: space.md }}>
        <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginBottom: 6 }}>
          {usableItems.length ? 'Using an item takes a turn.' : 'There are no usable items for this battle.'}
        </PixelText>
        {usableItems.length ? <Menu
          tone="dark"
          framed={false}
          columns={2}
          options={usableItems.map((item) => ({
            label: `${item.name} x${state.bag[item.id]}`,
            value: item.id,
            sublabel: [
              item.effect.heal ? `+${item.effect.heal} Resolve` : null,
              item.effect.xp ? `+${item.effect.xp} XP` : null,
              item.effect.bond ? `+${item.effect.bond} bond` : null,
            ].filter(Boolean).join(' '),
          }))}
          onSelect={(opt) => consumeBattleItem(opt.value)}
        /> : null}
        <PixelButton label="Back" tone="dark" sound="cancel" style={{ marginTop: space.sm }} onPress={() => setPhase('menu')} />
      </HudPanel>
    );
  } else if (phase === 'swap') {
    bottom = (
      <View style={{ padding: space.md }}>
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginBottom: 6 }}>
          Who takes the lead?
        </PixelText>
        <Menu
          tone="cream"
          options={party.members.map((m, i) => ({
            label: `${m.creature.name}  Lv.${m.level}`,
            value: i,
            sublabel: i === party.activeIndex ? 'active' : `HP ${Math.round(m.hp)}/${m.maxHp}`,
            disabled: i === party.activeIndex || m.hp <= 0,
          }))}
          onSelect={(opt) => doSwap(opt.value)}
        />
        <PixelButton label="Back" tone="plain" sound="cancel" style={{ marginTop: space.sm }} onPress={() => setPhase('menu')} />
      </View>
    );
  } else if (phase === 'doing') {
    bottom = (
      <View style={{ padding: space.md }}>
        <FieldCard tone="paper" pad={14} style={{ marginBottom: space.sm }}>
          <PixelText size="body" color={palette.windowText} style={{ lineHeight: 22 }}>
            {movePrompt(move)}
          </PixelText>
          {move.kind === 'hold' ? (
            <PixelText size="title" color={hold > 0 ? palette.accentDark : palette.success} align="center" style={{ marginTop: 14, fontSize: 52, lineHeight: 60 }}>
              {hold > 0 ? `${hold}` : 'GO!'}
            </PixelText>
          ) : null}
        </FieldCard>
        <View style={{ flexDirection: 'row' }}>
          <PixelButton label="Cancel" tone="plain" sound="cancel" style={{ flex: 1, marginRight: 6 }} onPress={() => setPhase('menu')} />
          <PixelButton label={holdReady ? 'Confirm' : 'Hold...'} icon={holdReady ? 'check' : undefined} tone="gold" disabled={!holdReady} style={{ flex: 1, marginLeft: 6 }} onPress={confirmMove} />
        </View>
      </View>
    );
  } else if (phase === 'morph') {
    bottom = (
      <View style={{ padding: space.md, alignItems: 'center' }}>
        {ceremony ? (
          <GrowthCeremony
            fromCreature={ceremony.from}
            toCreature={ceremony.to}
            checks={ceremony.checks}
            onDone={() => {
              dispatch({ type: 'EVOLVE', payload: { newId: ceremony.from.evolvesTo } });
              const after = ceremony.after;
              const evo = ceremony.lines;
              setCeremony(null);
              say([evo[2], evo[3]], after);
            }}
          />
        ) : (
          <PixelText size="label" color={palette.secondary}>. . .</PixelText>
        )}
      </View>
    );
  } else {
    bottom = (
      <View style={{ padding: space.md }}>
        <DialogueBox lines={lines} onComplete={handleSayComplete} />
      </View>
    );
  }

  const journal = (
    <View>
      {clearingFrame ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8 }}>{statusPlates}</View> : null}
          <View>
            <HudPanel textured style={{ paddingHorizontal: space.md, paddingVertical: compactActions ? 8 : 12 }}>
              <PixelText size={compactActions ? 'heading' : 'title'} color={tokens.textOnDark}>
                {phase === 'menu' ? 'Your next move' : phase === 'doing' && move ? move.name : phase === 'items' ? 'From your bag' : phase === 'swap' ? 'Your Circle' : phase === 'morph' ? 'Growing together' : encounterLabel}
              </PixelText>
            </HudPanel>
            {bottom}
          </View>
    </View>
  );
  return (
    <Screen padTop={false} style={clearingFrame ? { padding: 0, backgroundColor: tokens.surface } : undefined}>
      {clearingFrame ? <TrailBattlePane captured={params.trailViewport} top={top} bottom={journal} /> :
        <DualPane top={top} bottom={journal} bottomContentStyle={{ flexGrow: 0 }} topFlex={1.12} bottomFlex={1} />}
    </Screen>
  );
}
