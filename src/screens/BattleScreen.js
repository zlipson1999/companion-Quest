import {choreography,forecast,duelStats} from '../data/duels';
import {Technique,ArrivalBand,useImpactCamera} from '../components/DuelArt';
import {bondArts} from '../data/bondArts';
import { onJourney, townChallenge } from '../data/travel';
// Exercise challenge. Your active companion channels real exercises into
// Resolve. Trail companions may tie a Kinship Knot with you after trust is built;
// bad-habit obstacles are cleared. Rotate changes the Circle's lead.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, useWindowDimensions, View } from 'react-native';
import { useSessionAwake } from '../state/useSessionAwake';
import { Screen, DualPane, Menu, DialogueBox, BattleStage, Platform, StatusPlate, PixelText, PixelSprite, PixelButton, GrowthCeremony, FieldCard } from '../components';
import { palette, space, tokens, scale } from '../theme';
import { useGame, useCompanion, useParty } from '../state';
import { levelFromXp } from '../state/leveling';
import { useNav } from './navContext';
import { forgetSpot } from './placeMemory';
import { isSunkistReview } from '../state/sunkistReview';
import useReducedMotion from '../state/useReducedMotion';
import { playSfx } from '../audio';
import { PATHS as HALL_PATHS } from '../data/combatArts';
import { ENCOUNTERS } from '../data/obstacles';
import { familyOf, getCreature } from '../data/creatures';
import { FIELD_NOTES, PATH_NOTES } from '../data/fieldNotes';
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
import CombatBloom from '../components/CombatBloom';
import { cue } from '../audio/livingSound';
import { attackPlan, counterAfter, FRESH_TACTICS, ARTS, PACES, RANKS, stanceText } from '../data/combatArts';
import { sparDamage } from '../data/rowanSpar';
import { canEvolve } from '../state/evolution';
import { evolveChecklist } from '../state/companionLife';
import { movesLearnedBetween } from '../data/exercises';
import { battleMoveRound, battleMovesFor, nextBattleMoves, TRAIL_MANUALS, trailBattleDifficulty } from '../data/battleMoves';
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
  // A relay gets fresh opponent health, animation and dialogue state at each
  // hand-off. Companion Resolve and each saved rotation carry across bouts.
  const [bout, setBout] = useState(0);
  const current = params.lineup?.[bout];
  return <BattleRound key={bout} params={current ? { ...params, ...current, bout } : params}
    onRelay={() => setBout((i) => i + 1)} />;
}

function BattleRound({ params, onRelay }) {
  useSessionAwake();
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const party = useParty();
  const { navigate, goBack } = useNav();
  const drill = !!params.movePractice;
  const rotating = !!state.meta.sunkistChapter && !params.sparIntro;
  const [postures, setPostures] = useState({});
  const stance = postures[party.activeIndex] || FRESH_TACTICS;
  const [fx,setFx]=useState(null);
  const [sparks, setSparks] = useState(null);
  const pace = PACES.find(([id]) => id === companion?.movePace) || PACES[0];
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

  const [difficulty] = useState(() => {
    const miles=state.trails.progress[params.routeId]?.miles;
    const local=onJourney(state) && params.from==='route' && townChallenge(params.routeId,miles);
    return local || trailBattleDifficulty(params.routeId,miles);
  });
  const baseTarget = resolveTarget(params);
  const matchStats=params.duel?duelStats(params.level,baseTarget.hp):null;
  const target = { ...baseTarget, hp: matchStats?.hp || Math.round(baseTarget.hp * difficulty.resolveMult) };
  const foe = params.opponent || getCreature(target.targetId);
  const wild = params.alias ? {...foe,name:params.alias} : params.hall ? {...foe,name:HALL_PATHS[params.path]?.hound || 'Cairn'}
    : params.trainer === 'Rowan' || params.sparIntro || drill || params.rowanStage
      ? { ...foe, name: ({ cairnhound: 'Shale', monolithound: 'Cairn' })[foe.id] || foe.name }
      : foe;
  const returnTo = params.from==='story' ? 'story' : params.from==='district' ? 'district' : params.from === 'caverns' ? 'caverns' : params.from === 'route' ? 'route' : params.from === 'gym' ? 'gym' : 'hub';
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
  const turn=forecast(params,charmRef.current.moves);
  const match=choice=>!!turn && turn.art===choice.art;

  // Fuelseed / Restleaf arrive already part-recovered; the intro says so.
  const arrival = companion
    ? charmArrivalHeal(charmId, Math.max(1, Math.round(companion.hp || 1)), companion.maxHp, charmName)
    : { hp: 1, note: null };

  const [wildHp, setWildHp] = useState(target.hp);
  const [companionHp, setCompanionHp] = useState(() => drill && companion ? companion.maxHp : arrival.hp);
  const [phase, setPhase] = useState('message');
  const [lines, setLines] = useState(() => {
    if (!companion) {
      return [{ speaker: 'Narration', text: 'Meet Coach Maple in the gym — then the trail has someone to stand with you.' }];
    }
    if(params.duel)return [{speaker:params.trainer,text:params.opening}];
    if (params.guardian) return [{speaker:'Amber Vault',text:params.opening}];
    if (params.hall) return [{speaker:params.trainer,text:params.opening}];
    if (params.rowanStage) return [{ speaker: 'Rowan', text: params.rowanStage === 'mid'
      ? 'Same floor. Same two friends. Shale and I have been waiting for this rematch.'
      : [
        'Three partners, one match. My first team broke up here after a loss. Shale was the only one who stayed.',
        'We learned to trust each other again on the trails. Bower, your turn!',
        'You know that stance. Shale grew into Cairn. One last round, right where we started.',
      ][params.bout] }];
    if (drill) return [{ speaker: 'Rowan', text: 'Try your new techniques on Shale. Your moves rotate here. XP, mastery, health and workout logs stay as they were.' }];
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
  const battleMoves = rotating ? nextBattleMoves(companion, difficulty) : partyMoves[party.activeIndex] || [];
  const confirmed = useRef(false);
  // Fast text skipping should never open a second turn before the first
  // counter and its Resolve changes have finished.
  const settledAt = useRef(0);
  const currentMember = useRef(companion);
  currentMember.current = companion;
  useEffect(() => {
    if (!rotating && partyMoves.length && !params.sparIntro) dispatch({ type: 'ADVANCE_BATTLE_MOVES', payload: { round } });
  }, [dispatch, params.sparIntro, partyMoves, rotating, round]);
  const getMove = (id) => battleMoves.find((m) => m.id === id) || null;
  const selected = getMove(selectedMove);
  const [wildHit, setWildHit] = useState(0);
  const [companionHit, setCompanionHit] = useState(0);
  const [wildLunge, setWildLunge] = useState(0);
  const [pushing, setPushing] = useState(false);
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
  const shot=useImpactCamera(fx,wildLunge,sceneSize.width,reduceMotion);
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
    if (!t) return;
    const remaining = settledAt.current - Date.now();
    if (remaining > 0) later(remaining, t);
    else t();
  };

  useEffect(() => {
    if (phase !== 'doing' || !selectedMove) return undefined;
    if (selected?.kind !== 'hold' || hold <= 0) return undefined;
    const id = setTimeout(() => setHold((h) => h - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, selectedMove, selected?.kind, hold]);

  const close = rotating && (companionHp <= (companion?.maxHp || 0) * 0.3 || wildHp <= target.hp * 0.25);
  useEffect(() => {
    if (!rotating) return undefined;
    cue(close ? 'low' : 'normal');
    return () => cue('normal');
  }, [close, rotating]);
  useEffect(() => {
    if (rotating) cue('cry', wild.id);
  }, [rotating, wild.id]);

  if (!companion) {
    return (
      <Screen style={{ padding: space.md, justifyContent: 'flex-end' }}>
        <DialogueBox lines={lines} onComplete={() => navigate(returnTo)} />
      </Screen>
    );
  }

  const finish = () => drill || params.hall ? goBack() : navigate(returnTo);

  const maybeEvolve = (level, done) => {
    const creature = getCreature(companion.id);
    if (rotating && canEvolve(currentMember.current, creature, level)) {
      say([{ speaker: 'Coach Maple', text: creature.name + ' is ready to grow! Choose Growth under Mastery in the Move Learner when you’re ready.' }], done);
    } else if (!rotating && canEvolve(companion, creature, level)) {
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
    } else if (rotating && !canEvolve(companion, companion.creature, beforeLevel)) {
      maybeEvolve(afterLevel, done);
    } else {
      done();
    }
  };

  const gifts=bondArts(companion,rotating && !drill);
  const wildCounter = () => Math.max(1,(params.hall && params.path==='power' ? 8 : 4) + (matchStats?.counter??Math.floor(target.hp / 15)) + Math.floor(Math.random() * 4) + difficulty.counterBonus + (turn?.force||0) - (charmRef.current.hits===0?gifts.shield:0));

  const startMove = (moveId) => {
    const move = getMove(moveId);
    if (!move) return;
    confirmed.current = false;
    setSelectedMove(moveId);
    setHold(!drill && move.kind === 'hold' ? move.target : 0);
    setPhase('doing');
  };

  // Previews and hits share the same charm calculation. The new catalog
  // already includes level damage. Classic moves still add it at impact.
  const powerFor = (move, plan = rotating ? attackPlan(move, companion, stance) : null) => {
    const base = rotating ? move.power + plan.bonus : move.power + (companion.level - 1) * 2;
    const mult = charmOutgoingMult(charmId, {
      hold: (move.fullKind || move.kind) === 'hold',
      moveIndex: charmRef.current.moves,
      bond: companion.bond,
    });
    const hit = Math.round(base * mult)+(charmRef.current.moves===0?gifts.strike:0)+(match(move)?8:0);
    if (params.hall && params.path==='guard') return Math.max(1,hit-3);
    if (params.hall && params.path==='swift' && charmRef.current.moves%3===2) return Math.max(1,Math.ceil(hit/2));
    return Math.max(1, hit);
  };

  const confirmMove = () => {
    const move = getMove(selectedMove);
    if (!move || confirmed.current || hold > 0 || phase !== 'doing') return;
    confirmed.current = true;
    const plan = rotating ? attackPlan(move, companion, stance, Math.random()) : null;
    if (plan) {
      setPostures((prev) => ({ ...prev, [party.activeIndex]: plan.next }));
      if (!drill) dispatch({ type: 'COMBAT_USE', payload: {
        memberIndex: party.activeIndex, memberId: companion.id, moveId: move.id, turn: companion.moveTurn || 0,
        routeId: params.routeId, extraReps: difficulty.extraReps,
      } });
    }
    if (rotating) dispatch({ type: 'ADVANCE_MOVE_HAND', payload: {
      memberIndex: party.activeIndex, memberId: companion.id, offered: battleMoves.map((m) => m.id),
    } });
    if (!drill) dispatch({ type: 'LOG_EXERCISE', payload: { id: move.movementId || move.id, kind: move.kind, target: move.target, routeId: rotating ? null : params.routeId } });
    const power = powerFor(move, plan);
    charmRef.current.moves += 1;
    // Only the opening contest has a guard. The pop and the meter must
    // agree even when the scripted minimum Resolve limits a hit.
    const scripted = !!params.sparIntro;
    const dmg = scripted ? sparDamage(power, wildHp, params.stoneGuard) : power;
    const newWildHp = Math.max(0, wildHp - dmg);
    setFx({...choreography(move,params.stageTone),key:charmRef.current.moves,answer:newWildHp>0,guard:match(move)||['Core','Agility'].includes(move.art)});
    // Fast taps and instant text must still wait for the 790 ms counter.
    // Otherwise the next exchange reads the previous turn’s Resolve.
    settledAt.current = Date.now() + (newWildHp ? 810 : rotating && move.skill.rank >= 4 ? 1200 : 440);
    // Hydration Bead pays its sip the moment the movement is done — before
    // any counter lands, and before a victory is banked.
    const sipped = clamp(companionHp + charmAfterMoveHeal(charmId) + (plan?.heal || 0), 0, companion.maxHp);
    const promotion = plan && !drill && move.skill.next === move.skill.count + 1
      ? [{ speaker: 'Coach Maple', text: move.name + ' reached ' + RANKS[move.skill.rank + 1][0] + '!' }] : [];
    const field = (companion.id === 'monolithound' && PATH_NOTES[companion.growthPath])
      || FIELD_NOTES[familyOf(companion.id)[0]];
    const hitText = plan ? [
      move.name + (plan.critical ? ' crit!' : '!') + ' −' + dmg + ' Resolve.',
      sipped > companionHp ? '+' + (sipped - companionHp) + ' recovered.' : '',
      match(move)?turn.name+' read! +8 power and up to 4 blocked.':'',
      stanceText(plan.next),
      move.source === 'signature' && field ? field[1] : '',
    ].filter(Boolean).join(' ') : '';
    if (plan && (move.skill.rank >= 3 || plan.critical)) {
      setSparks({ key: charmRef.current.moves, tint: ARTS[move.art][2], finish: !newWildHp && move.skill.rank >= 4 });
    }
    if (sipped !== companionHp) later(300, () => setCompanionHp(sipped));
    setCompanionLunge((n) => n + 1);
    setPushing(true);
    later(290, () => setPushing(false));
    later(140, () => {
      setWildHp(newWildHp);
      setWildHit((h) => h + 1);
      setWildPop((p) => ({ id: p.id + 1, amount: dmg }));
      playSfx('hit');
    });

    if (drill) {
      const counter = newWildHp ? Math.min(counterAfter(plan, wildCounter()), sipped) : 0;
      if (counter) {
        later(650, () => setWildLunge((n) => n + 1));
        later(790, () => {
          setCompanionHp(sipped - counter);
          setCompanionHit((h) => h + 1);
          setCompPop((p) => ({ id: p.id + 1, amount: counter }));
        });
      }
      const done = !newWildHp || counter >= sipped;
      const feedback = !newWildHp ? 'That’s the round! Let’s see what comes up next.'
        : done ? 'Good round. Let’s regroup at the Move Learner.' : (counter ? 'Shale counters for ' + counter + '.' : 'A clean block!');
      say([{ speaker: 'Rowan', text: hitText + ' ' + feedback }], done ? finish : () => setPhase('menu'));
      return;
    }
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
      const extras = [...promotion, ...shellNote];
      if (params.rowanStage && params.lineup[params.bout + 1]) {
        dispatch({ type: 'SET_HP', payload: { hp: standingHp } });
        say([{ speaker: 'Rowan', text: wild.name + ' is out. Keep your rhythm for the next round!' }, ...extras], onRelay);
        return;
      }
      if (target.isCompanion) {
        const half = Math.max(6, Math.floor(target.xp / 2));
        const afterXp = companion.xp + half;
        dispatch({ type: 'WIN_BATTLE', payload: { xp: half, bond: 0, targetId: target.targetId, companionHp: standingHp } });
        say([{ speaker: companion.creature.name, text: moveLanded(companion.creature.name, move) }, ...companionFledLines(wild.name), ...extras], () =>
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
            spar: !!(params.opponent || params.sparIntro || (params.trainerBattle && !params.warden && !params.duel)),
            warden: !!params.warden,
            regionalWarden: !!params.regionalWarden,
            routeId: params.routeId,
          },
        });
        playSfx('victory');
        if (params.rowanStage) {
          dispatch({ type: 'COMBAT_ROWAN', payload: { stage: params.rowanStage } });
          dispatch({ type: 'LANE_ROWAN_RESULT', payload: { stage: params.rowanStage, result: 'win' } });
          const words = params.rowanStage === 'final'
            ? ['Remember that first morning? You couldn’t even get Shale to take a step back.', 'Look at you now.']
            : ['I felt the floor move. You two beat Shale!', 'When you clear four trails, meet my whole team here.'];
          say([...words.map((text) => ({ speaker: 'Rowan', text })), ...extras], () => runLevelEvolveThen(beforeLevel, afterXp, finish));
        } else if(params.duel){
          dispatch({type:params.from==='story'?'STORY_WIN':'DUEL_WIN',payload:{id:params.duel,foe:target.targetId}});
          say([{speaker:params.trainer,text:params.after},...extras],()=>runLevelEvolveThen(beforeLevel,afterXp,finish));
        } else if (params.guardian) {
          dispatch({type:'MINE_CLEAR',payload:{id:target.targetId}});
          say([{speaker:'Amber Vault',text:params.after},...extras],()=>runLevelEvolveThen(beforeLevel,afterXp,finish));
        } else if (params.hall) {
          dispatch({type:'COMBAT_HALL',payload:{hall:params.hall}});
          say([{speaker:params.trainer,text:params.after},...extras],()=>runLevelEvolveThen(beforeLevel,afterXp,finish));
        } else if (firstPin) {
          say(
            [...pinLines(params.trainer || wild.name, params.pinName || 'Quest Pin', params.nextTrail), ...manualLine, ...extras],
            () => runLevelEvolveThen(beforeLevel, afterXp, finish)
          );
        } else {
          say([...victoryLines(companion.creature.name, wild.name, target.xp), ...manualLine, ...extras], () => runLevelEvolveThen(beforeLevel, afterXp, finish));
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
      counter = Math.max(0,counterAfter(plan, inc.dmg)-(match(move)?4:0));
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
        params.stoneGuard
          ? { speaker: 'Coach Maple', text: [
              `${wild.name} plants his paws. Your first push takes ${dmg} Resolve off his guard.`,
              `You made him shift his weight! That cost him ${dmg} more Resolve.`,
              `One last push! ${wild.name} slides back a step and loses ${dmg} Resolve.`,
            ][sparRound - 1] }
          : { speaker: companion.creature.name, text: hitText || moveLanded(companion.creature.name, move) },
        scripted
          ? { speaker: 'Rowan', text: sparRound >= 3
              ? `And time! ${wild.name} takes this one.`
              : params.stoneGuard
                ? (sparRound === 1
                  ? `Watch his feet. Here comes the counter! (−${counter})`
                  : `He’s still steady. Can you hang on for one more? (−${counter})`)
                : `Not bad! But ${wild.name} has months on you two. (-${counter})` }
          : { speaker: 'Narration', text: !counter ? (plan?.dodge ? 'You dodged the counter!' : 'Your guard blocked the counter!') : `${wild.name} pushes back! Your resolve dips. (-${counter})` },
        ...promotion, ...charmNotes,
      ],
      () => {
        if (newCompHp <= 0) {
          setCompanionFaint(true);
          later(500,doDefeat);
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
      target.catchRate * (0.25 + 0.45 * shared + 0.3 * standing) + Math.min(0.15, companion.bond / 300)+gifts.friend,
      0.05,
      0.95
    );
    if (Math.random() < chance) {
      const beforeLevel = companion.level;
      const afterXp = companion.xp + target.xp;
      dispatch({ type: 'SET_HP', payload: { hp: companionHp } });
      dispatch({ type: 'GAIN_XP', payload: { amount: target.xp } });
      dispatch({ type: 'CATCH', payload: { creatureId: target.targetId, xp: 60, bond: 5, strain:params.strain, gem:params.gem, homeChamber:params.homeChamber } });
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
      settledAt.current=Date.now()+160;
      later(140, () => {
        setCompanionHp(newCompHp);
        setCompanionHit((h) => h + 1);
        setCompPop((p) => ({ id: p.id + 1, amount: counter }));
        playSfx('hit');
      });
      say([{ speaker: 'Narration', text: catchFailLine(wild.name) + ` (-${counter})` }, ...notes], () => {
        if (newCompHp <= 0) {
          setCompanionFaint(true);
          later(500,doDefeat);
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
    settledAt.current = Date.now() + 810;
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
          later(500,doDefeat);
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
    if (params.rowanStage) dispatch({ type: 'LANE_ROWAN_RESULT', payload: { result: 'loss', stage: params.rowanStage } });
    dispatch({ type: 'LOSE_BATTLE', payload: { targetId: target.targetId } });
    // Losing the push-up contest IS the intro's ending: Rowan sends you home,
    // the contest is marked done (he got what he wanted), and the house tour
    // picks up the story - rest and food are the half of training the gym
    // cannot teach.
    if (params.sparIntro) {
      const firstNight = isSunkistReview() && !state.meta.homeTourDone;
      dispatch({ type: 'MARK_META', payload: { sparDone: true } });
      if (firstNight) dispatch({ type: 'HEAL_FULL' });
      say(
        [
          { speaker: 'Rowan', text: params.stoneGuard
            ? `That last push got him moving! It took ${wild.name} and me months to learn how to hold our ground.`
            : `Good contest! Nobody beats ${wild.name} on day one - that is months of showing up, not talent.` },
          { speaker: 'Coach Maple', text: firstNight
            ? 'You two gave it everything. Let’s get you home to bed. Rowan will be by in the morning.'
            : 'And that is the last lesson of your first morning: losing to yesterday’s work is how you find tomorrow’s. Go home - eat something real, and sleep. I will show you how.' },
        ],
        () => {
          if (firstNight) {
            // The first morning starts in bed, even if the player visited
            // a different room before the contest.
            forgetSpot('home:floor');
            forgetSpot('home:downstairs');
            forgetSpot('home:upstairs');
          }
          navigate('rest');
        }
      );
      return;
    }
    say(defeatLines(companion.creature.name), finish);
  };

  const flee = () => {
    if (params.sparIntro || params.warden) return;
    playSfx('cancel');
    finish();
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
  const encounterLabel = params.duel ? params.trainer : params.hall ? 'Cedar shield · '+params.hall+'/4' : params.rowanStage ? (params.rowanStage === 'mid' ? 'Rowan’s rematch' : 'League final · ' + (params.bout + 1) + '/3') : params.warden ? (params.regionalWarden ? 'Warden challenge' : 'Keeper challenge')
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
          level={params.hall || params.duel || params.guardian || params.stoneGuard || drill || params.rowanStage ? params.level : difficulty.level}
          resolveDuration={params.stoneGuard && !reduceMotion ? 560 : undefined}
          hp={wildHp}
          maxHp={target.hp}
          tag={params.guardian?'guardian':params.strain?'rare':params.rowanStage ? 'Rowan · ' + (params.bout + 1) + '/' + params.lineup.length : params.stoneGuard || drill ? 'Rowan’s partner' : params.trainer ? (spacious ? `${params.trainer}'s` : 'rival') : params.opponent ? 'sparring' : target.isCompanion ? 'wild' : isGrownForm(wild.id) ? 'grown' : 'obstacle'}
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
    <View style={{flex:1,overflow:'hidden'}}>
    <Animated.View style={{flex:1,transform:shot.camera}}>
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

        {fx && <Technique key={fx.key} fx={fx} layout={layout}/>}
        {!clearingFrame && !fx && <ArrivalBand title={params.trainer||encounterLabel} detail={wild.name} kit={params.trainer ? keeperSprite : null}/>}


        {(params.warden || params.duel) && params.trainer ? (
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
          transform: [{ translateX: compEnter },...shot.ally], zIndex: 2,
        }}>
          {clearingFrame ? <GroundShadow width={layout.ally.shadowWidth} color={shadowColor} /> :
            <View pointerEvents="none" style={{ position: 'absolute', bottom: -creatureSize * 0.06 }}>
              <Platform width={creatureSize * 0.96} tone={stageTone} />
            </View>}
          <PixelSprite
            growthPath={companion.growthPath} spriteKey={companion.creature.sprite}
            palette={companion.creature.palette}
            size={creatureSize}
            walking={pushing} gaitCycle={0} locomotion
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
          transform: [{ translateX: wildEnter },...shot.enemy], zIndex: 2,
        }}>
          {clearingFrame ? <GroundShadow width={layout.enemy.shadowWidth} color={shadowColor} /> :
            <View pointerEvents="none" style={{ position: 'absolute', bottom: -enemySize * 0.06 }}>
              <Platform width={enemySize * 0.96} tone={stageTone} />
            </View>}
          <PixelSprite
            growthPath={params.hall ? params.path : undefined} spriteKey={wild.sprite}
            palette={wild.palette}
            size={enemySize}
            bob={!clearingFrame && !wildFaint}
            hitCount={wildHit}
            lungeCount={wildLunge}
            lungeDir={{ x: layout.enemy.lunge.x / 20, y: layout.enemy.lunge.y / 20 }}
            fainting={wildFaint}
            accessibilityLabel={wild.name}
            flip={!clearingFrame}
            facing={clearingFrame ? 'left' : 'down'}
          />
          {sparks ? <CombatBloom key={sparks.key} tint={sparks.tint} size={enemySize} finish={sparks.finish} /> : null}
          <DamagePop pop={wildPop} color={palette.secondary} />
        </Animated.View>
      </View>
    </Stage>
    </Animated.View>
    {!clearingFrame ? statusPlates : null}
    </View>
  );

  let bottom;
  if (phase === 'menu') {
    const bondDisabled = knots <= 0;
    bottom = (
      <View style={{ padding: space.md }}>
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginBottom: 6 }}>
          {turn ? turn.hint : rotating ? stanceText(stance) || 'Pick a technique. All four rotate after a hit.' : isSunkistReview() ? 'Choose a move to practice with your companion.' : 'Choose a move — then do it for real!'}
        </PixelText>
        <Menu
          tone="cream"
          columns={2}
          options={battleMoves.map((m) => ({
            label: m.name,
            value: m.id,
            sublabel: rotating
              ? m.exercise + '\n' + m.target + (m.kind === 'hold' ? 's' : ' reps') + ' · ' + powerFor(m) + ' dmg\n' + ARTS[m.art][0] + ' · ' + m.skill.name
              : m.kind === 'hold' ? `${m.target}s ${m.exercise}` : `${m.target} ${m.exercise}`,
          }))}
          onSelect={(opt) => startMove(opt.value)}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: space.sm }}>
          {rotating && !drill ? <PixelButton label={'Pace · ' + pace[1]} tone="plain" size="small"
            style={{ flexGrow: 1, flexBasis: '42%' }} onPress={() => setPhase('pace')} /> : null}
          {drill ? (
            <PixelButton label="End practice" tone="plain" sound="cancel" style={{ flex: 1 }} onPress={goBack} />
          ) : params.sparIntro || params.warden ? null : (
            <PixelButton label="Flee" tone="plain" sound="cancel" style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={flee} />
          )}
          {params.sparIntro || drill ? null : (
            <PixelButton label="Backpack" icon="bag" tone="dark" sound="cursor"
              style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={() => setPhase('items')} />
          )}
          {!drill && party.members.length > 1 ? (
            <PixelButton label="Rotate" icon="party" tone="dark" sound="cursor" style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={() => setPhase('swap')} />
          ) : null}
          {target.isCompanion ? (
            <PixelButton label={`Tie a Knot (${knots})`} icon="knot" tone="gold" disabled={bondDisabled} style={{ flexGrow: 1, flexBasis: '42%', minWidth: 110 }} onPress={attemptCatch} />
          ) : null}
        </View>
      </View>
    );
  } else if (phase === 'pace') {
    bottom = <View style={{ padding: space.md, gap: 8 }}>
      <PixelText size="small">Damage, mastery and trail progress stay the same.</PixelText>
      <Menu options={PACES.map(([value, label, sublabel]) => ({ value, label, sublabel }))}
        onSelect={(option) => {
          dispatch({ type: 'COMBAT_PACE', payload: { pace: option.value } });
          setPhase('menu');
        }} />
      <PixelButton label="Back" tone="plain" onPress={() => setPhase('menu')} />
    </View>;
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
            {rotating
              ? move.exercise + ' · ' + move.target + (move.kind === 'hold' ? ' seconds' : ' reps') + ' · ' + powerFor(move) + ' damage'
              : isSunkistReview() ? 'Try this move in practice. No workout will be recorded in your main journey.' : movePrompt(move)}
          </PixelText>
          {rotating ? <PixelText size="small" color={tokens.successOnPaper} style={{ marginTop: 6 }}>
            {move.art} · {attackPlan(move, companion, stance).description}
          </PixelText> : null}
          {rotating ? <PixelText size="small" color={palette.windowTextDim} style={{ marginTop: 8 }}>
            {drill ? 'Preview this attack without doing or logging the exercise.' : move.blurb}
          </PixelText> : null}
          {!drill && move.kind === 'hold' ? (
            <PixelText size="title" color={hold > 0 ? palette.accentDark : palette.success} align="center" style={{ marginTop: 14, fontSize: 52, lineHeight: 60 }}>
              {hold > 0 ? `${hold}` : 'GO!'}
            </PixelText>
          ) : null}
        </FieldCard>
        <View style={{ flexDirection: 'row' }}>
          <PixelButton label="Cancel" tone="plain" sound="cancel" style={{ flex: 1, marginRight: 6 }} onPress={() => setPhase('menu')} />
          <PixelButton label={holdReady ? (drill ? 'Try move' : rotating ? 'Done' : isSunkistReview() ? 'Try move' : 'Confirm') : 'Hold...'} icon={holdReady ? 'check' : undefined} tone="gold" disabled={!holdReady} style={{ flex: 1, marginLeft: 6 }} onPress={confirmMove} />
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
                {phase === 'menu' ? 'Your next move' : phase === 'doing' && move ? move.name : phase === 'pace' ? 'Workout pace' : phase === 'items' ? 'From your bag' : phase === 'swap' ? 'Your Circle' : phase === 'morph' ? 'Growing together' : encounterLabel}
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
