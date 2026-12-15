// Backpack — the player's actual bag. The top level is intentionally physical:
// phone, badge case, Trail Gear, food, Kinship Knots, and personal keepsakes.
// Existing game state remains the source of truth; this screen does not invent
// a second set of wellness or progression counters.

import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Screen, PixelText, PixelButton, PixelSprite, CardioHistoryList, GymCheckInList, FieldCard } from '../components';
import { palette, space, tokens } from '../theme';
import InventorySlot from '../components/InventorySlot';
import TrailManualMark from '../components/TrailManualMark';
import InterfaceGlyph from '../components/InterfaceGlyph';
import BackpackFrame, { BackpackPocket, BackpackSectionTitle, BackpackWell, EmptyInventorySlot, packColors } from '../components/BackpackFrame';
import FieldJournal, { FIELD_POCKETS, PageTurn } from '../components/FieldJournal';
import { backpackLayout } from '../components/backpackLayout';
import { gymCheckInStats, useGame, useCompanion, useParty } from '../state';
import { useNav } from './navContext';
import { playSfx } from '../audio';
import { ITEMS, getItem } from '../data/items';
import { exerciseName } from '../data/exercises';
import { TRAIL_MANUALS } from '../data/battleMoves';
import { TRAIL_CHARMS } from '../data/charms';
import { REGIONAL_BADGES } from '../data/badges';
import { getGoal } from '../data/goals';
import { DEFAULT_BODY_WEIGHT_LB, displayWeight } from '../state/cardioMaths';
import { TOKENS, getQuest, questProgress } from '../data/quests';
import TokenSprite from '../components/TokenSprite';
import { todayKey } from '../modules';

const POCKETS = [
  { id: 'phone', label: 'Phone', shortLabel: 'Phone', railLabel: 'Phone', sub: 'Personal Tracker', icon: 'grid' },
  { id: 'badges', label: 'Badge Case', shortLabel: 'Badge\nCase', railLabel: 'Badges', sub: 'Regional Badges', icon: 'spark' },
  { id: 'gear', label: 'Trail Gear', shortLabel: 'Trail\nGear', railLabel: 'Gear', sub: 'Guardian Charms', sprite: 'second-wind-band' },
  { id: 'food', label: 'Smoothies & Snacks', shortLabel: 'Smoothies\n& Snacks', railLabel: 'Food', sub: 'Food + recovery', sprite: 'item_smoothie_berry' },
  { id: 'knots', label: 'Kinship Knots', shortLabel: 'Kinship\nKnots', railLabel: 'Knots', sub: 'Bonding resource', sprite: 'item_knot' },
  { id: 'personal', label: 'Personal Items', shortLabel: 'Personal\nItems', railLabel: 'Personal', sub: 'Keepsakes', icon: 'book' },
];

const REGION_NAMES = {
  grove: 'The Grove',
  tideglass: 'Tideglass Coast',
  redmesa: 'Red Mesa',
  moonfen: 'Moonfen',
  frostpine: 'Frostpine Reach',
  copper: 'Copper Canyon',
  starfall: 'Starfall Prairie',
  amber: 'Amber Orchard',
  thunderstep: 'Thunderstep Highlands',
  mangrove: 'Mangrove Maze',
  deephorizon: 'Deep Horizon',
};

function localDayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function statRow(label, value) {
  return (
    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
      <PixelText size="tiny" color={palette.windowTextDim}>{label}</PixelText>
      <PixelText size="tiny" color={palette.windowText}>{String(value)}</PixelText>
    </View>
  );
}

function exerciseSummary(value) {
  if (typeof value === 'number') return `${value}`;
  if (!value || typeof value !== 'object') return 'Logged';
  const bits = [];
  if (value.sets) bits.push(`${value.sets} sets`);
  if (value.reps) bits.push(`${value.reps} reps`);
  if (value.holdSec) bits.push(`${value.holdSec}s`);
  if (value.count) bits.push(`${value.count}x`);
  if (value.max) bits.push(`PR ${value.max}`);
  return bits.length ? bits.join(' · ') : 'Logged';
}

function ItemDetail({ title, kind, spriteKey, spritePalette, art, quantity, status, description, wide, faded, children }) {
  return <FieldCard tone="paper" pad={wide ? 16 : 12} style={{ minWidth: 0 }}>
    <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ letterSpacing: 0.8, fontWeight: '800', marginBottom: 10 }}>{kind}</PixelText>
    <View style={{ flexDirection: wide ? 'column' : 'row', alignItems: 'center', gap: wide ? 10 : 12 }}>
      <View style={{ width: wide ? 132 : 74, height: wide ? 132 : 74, alignItems: 'center', justifyContent: 'center',
        backgroundColor: tokens.sheetAlt, borderWidth: 1, borderColor: tokens.sheetEdge }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1, borderColor: tokens.sheetHighlight }} />
        {art || <PixelSprite spriteKey={spriteKey} palette={spritePalette} size={wide ? 106 : 64} accessibilityLabel={title} style={faded ? { opacity: 0.2 } : null} />}
      </View>
      <View style={{ flex: wide ? undefined : 1, minWidth: 0, width: wide ? '100%' : undefined }}>
        <PixelText size="heading" color={tokens.textOnPaper} align={wide ? 'center' : 'left'} style={{ fontSize: 21, lineHeight: 26 }}>{title}</PixelText>
        <PixelText size="tiny" color={status === 'Equipped' ? tokens.successOnPaper : tokens.textOnPaperDim}
          align={wide ? 'center' : 'left'} style={{ marginTop: 4, fontWeight: '800' }}>
          {status || (quantity != null ? `${quantity} in the pack` : '')}
        </PixelText>
      </View>
    </View>
    {description ? <PixelText size="small" color={tokens.textOnPaper} style={{ marginTop: 12 }}>{description}</PixelText> : null}
    {children}
  </FieldCard>;
}

export default function BagScreen({ onClose } = {}) {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const party = useParty();
  const { navigate, goBack, back } = useNav();
  const field = !!state.meta?.sunkistChapter && !onClose;
  const [pocket, setPocket] = useState(() => field ? 'journal' : Object.keys(state.discoveredCharms || {}).length ? 'gear' : 'food');
  const [toast, setToast] = useState(field ? 'Your journal opens to the latest page.' : 'Select an item to take a closer look.');
  const [selectedFoodId, setSelectedFoodId] = useState(null);
  const [selectedCharmId, setSelectedCharmId] = useState(null);
  const [selectedBadgeId, setSelectedBadgeId] = useState(null);
  const [selectedManualId, setSelectedManualId] = useState(null);
  const [manualRecipient, setManualRecipient] = useState(null);
  const { width, height } = useWindowDimensions();
  const { shortLandscape, wide, splitInventory, itemColumns, pocketColumns, railWidth } = backpackLayout(width, height);
  const scrollRef = useRef(null);

  const today = (state.history && state.history[localDayKey()]) || {};
  const goal = getGoal(state.goalId);
  const units = state.settings.units || 'lb';
  const bodyWeight = state.settings.bodyWeightLb || DEFAULT_BODY_WEIGHT_LB;
  const weightWasExplicitlyChanged = bodyWeight !== DEFAULT_BODY_WEIGHT_LB;

  const charmIds = useMemo(() => new Set(TRAIL_CHARMS.map((c) => c.id)), []);
  const ownedFood = Object.keys(ITEMS).filter((id) => {
    if ((state.bag[id] || 0) <= 0) return false;
    if (id === 'knot' || charmIds.has(id)) return false;
    return true;
  });
  const ownedCharms = TRAIL_CHARMS.filter((c) => (state.bag[c.id] || 0) > 0 || state.discoveredCharms[c.id]);
  const chosenFoodId = ownedFood.includes(selectedFoodId) ? selectedFoodId : ownedFood[0];
  const chosenCharm = ownedCharms.find((c) => c.id === selectedCharmId) || ownedCharms.find((c) => companion && c.id === companion.charm) || ownedCharms[0];
  const exerciseEntries = Object.entries(state.stats.exercises || {}).filter(([id]) => !id.startsWith('workout:'));
  const routineEntries = Object.entries(state.stats.exercises || {}).filter(([id]) => id.startsWith('workout:'));
  const checkIns = gymCheckInStats(state.gymCheckIns);
  // Every figure in Cardio Totals is a LIFETIME counter. It used to mix these
  // with rollups of state.cardioSessions, which keeps only the last 120 rows,
  // so one line could report more distance than the sessions beside it could
  // account for. The bounded log still feeds Recent Cardio below, where
  // "recent" is the whole point of it.
  const machineSessions = (id) => (state.stats.machineSessions || {})[id] || 0;

  // Named consumeItem, not useItem: a plain function whose name starts with
  // `use` reads as a React hook to both a reviewer and the hooks lint rule,
  // and this is a tap handler that eats an apple.
  const consumeItem = (id) => {
    const item = getItem(id);
    if (!item || !item.effect) {
      setToast(`${item ? item.name : 'That item'} is not used from this pocket.`);
      return;
    }
    if (!companion) {
      setToast('Meet Coach Maple in the gym — food and recovery items are for the two of you.');
      return;
    }
    dispatch({ type: 'USE_ITEM', payload: { itemId: id } });
    playSfx(item.effect.heal ? 'heal' : 'item');
    setToast(`Used ${item.name}.`);
  };

  const renderPhone = () => (
    <>
      {field && state.meta.townTourDone && <FieldCard tone="paper" title="Lane Taxi"
        caption={state.meta.travel?.chamber ? 'No pickup underground. Walk out to Sunkist Lane or Alder Reach.' : 'Call from a town. Drivers can reach any stop you have visited on this side of the caves.'}
        style={{marginBottom:space.sm}}>
        <PixelButton label="Call a taxi" tone="gold" disabled={!!state.meta.travel?.chamber}
          onPress={()=>navigate('taxi')}/>
        {!state.meta.travel?.chamber && <PixelButton label="Town stops & save point" size="small" tone="plain"
          style={{marginTop:8}} onPress={()=>navigate('station')}/>}
      </FieldCard>}
      <FieldCard tone="ink" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="body" color={palette.secondary}>Personal Tracker</PixelText>
        <PixelText size="tiny" color={palette.windowFill} style={{ marginTop: 4, lineHeight: 13 }}>
          Your walks, training, and logged progress in one place.
        </PixelText>
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Quest Log</PixelText>
        {(state.quests.active || []).length ? state.quests.active.map((active) => {
          const quest = getQuest(active.questId);
          if (!quest) return null;
          const prog = questProgress(quest, active, state, todayKey());
          return (
            <View key={quest.id} style={{ marginTop: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <PixelText size="tiny" color={palette.windowText}>{quest.name}</PixelText>
                <PixelText size="tiny" color={prog.done ? palette.success : prog.expired ? palette.danger : palette.windowTextDim}>
                  {prog.done ? 'Ready — turn in at reception' : prog.expired ? 'Out of time' : `until ${prog.endDay}`}
                </PixelText>
              </View>
              {prog.reqs.map((r) => (
                <View key={r.label} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
                  <PixelText size="tiny" color={r.done ? palette.success : palette.windowTextDim} style={{ flex: 1, lineHeight: 13 }}>
                    {(r.done ? '✓ ' : '· ') + r.label}
                  </PixelText>
                  <PixelText size="tiny" color={palette.windowText}>{`${Math.floor(r.have * 10) / 10}/${r.need}`}</PixelText>
                </View>
              ))}
            </View>
          );
        }) : (
          <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: 6, lineHeight: 13 }}>
            No active quests. The Quest Ledger at reception sells them for 5–15 Quest Credits — up to three at a time.
          </PixelText>
        )}
        {statRow('Completed', (state.quests.completed || []).length)}
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Token Case</PixelText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          {TOKENS.map((t) => {
            const n = (state.quests.tokens || {})[t.id] || 0;
            return (
              <View key={t.id} style={{ width: '25%', alignItems: 'center', marginBottom: space.sm }}>
                <TokenSprite tokenId={t.id} size={56} accessibilityLabel={t.name} style={{ opacity: n ? 1 : 0.2 }} />
                <PixelText size="tiny" color={n ? palette.windowText : palette.windowTextDim} style={{ marginTop: 2 }}>
                  {n ? `x${n}` : '—'}
                </PixelText>
              </View>
            );
          })}
        </View>
        <PixelText size="tiny" color={palette.windowTextDim} style={{ lineHeight: 13 }}>
          Proof of finished quests, one per category. Collectible, never spendable.
        </PixelText>
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Profile</PixelText>
        {statRow('Goal', goal ? goal.name : 'Not chosen yet')}
        {statRow('Weight', weightWasExplicitlyChanged ? `${displayWeight(bodyWeight, units)} ${units}` : 'Not logged yet')}
        {!onClose ? <PixelButton label="Log / Update Weight" tone="plain" size="small"
          style={{ marginTop: space.sm }} onPress={() => navigate('options')} /> : null}
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Mileage</PixelText>
        {statRow('Today — all', `${(today.distanceMi || 0).toFixed(1)} mi`)}
        {statRow('Today — bike', `${(today.cyclingMi || 0).toFixed(1)} mi`)}
        {statRow('Lifetime — all', `${(state.stats.distanceMi || 0).toFixed(1)} mi`)}
        {statRow('Lifetime — bike', `${(state.stats.cyclingMi || 0).toFixed(1)} mi`)}
        {statRow('Bike Rides', state.stats.ridesDone || 0)}
        {statRow('Steps', state.stats.totalSteps || 0)}
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Personal — Gym Attendance</PixelText>
        {statRow('Current Streak', `${checkIns.currentStreak}d`)}
        {statRow('Longest Streak', `${checkIns.longestStreak}d`)}
        {statRow('Days Checked In', checkIns.totalDays)}
        <GymCheckInList entries={state.gymCheckIns} />
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: space.sm, lineHeight: 13 }}>
          Reception records your first desk check-in time each day. Your attendance stats live here in the Phone’s Personal section; reception does not track mileage or award anything.
        </PixelText>
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Cardio Totals</PixelText>
        {statRow('Cardio minutes', state.stats.cardioMinutes || 0)}
        {statRow('Cardio sessions', state.stats.cardioSessionsDone || 0)}
        {statRow('Credits from cardio', state.stats.cardioCreditsEarned || 0)}
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: space.sm, letterSpacing: 1 }}>
          BY MACHINE
        </PixelText>
        {statRow('Treadmill', `${(state.stats.treadmillMi || 0).toFixed(1)} mi · ${machineSessions('treadmill')} sessions`)}
        {statRow('Bike Ride', `${(state.stats.cyclingMi || 0).toFixed(1)} mi · ${state.stats.ridesDone || 0} rides`)}
        {statRow('Rower', `${state.stats.rowerMeters || 0} m · ${machineSessions('rower')} sessions`)}
        {statRow('Stair Climber', `${state.stats.stairFloors || 0} floors · ${machineSessions('stairclimber')} sessions`)}
        {statRow('Elliptical', `${state.stats.ellipticalStrides || 0} strides · ${machineSessions('elliptical')} sessions`)}
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Recent Cardio</PixelText>
        <CardioHistoryList sessions={state.cardioSessions} limit={8} />
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: space.sm, lineHeight: 13 }}>
          All five machines land here. Their active time pays Quest Credits; none of it advances a trail, its milestones or its encounters. A * marks a figure read off the machine and entered by hand.
        </PixelText>
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Gym Work</PixelText>
        {statRow('Workouts', state.stats.workoutsDone || 0)}
        {statRow('Sets', state.stats.sets || 0)}
        {statRow('Reps', state.stats.reps || 0)}
        {statRow('Hold Time', `${state.stats.holdSec || 0}s`)}
        {statRow('Routines Logged', routineEntries.length)}
      </FieldCard>

      <FieldCard tone="paper" pad={12} style={{ marginBottom: space.sm }}>
        <PixelText size="small" color={palette.windowText}>Exercise Records</PixelText>
        {exerciseEntries.length ? exerciseEntries.slice(0, 10).map(([id, value]) => statRow(exerciseName(id), exerciseSummary(value))) : (
          <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: 6 }}>No gym exercises logged yet.</PixelText>
        )}
        <PixelText size="tiny" color={palette.windowTextDim} style={{ marginTop: space.sm, lineHeight: 13 }}>
          Bike rides, runs, lifts, and true max/PR records appear as those sources expose structured records. We do not fabricate a PR from total reps.
        </PixelText>
      </FieldCard>
    </>
  );

  const showDetails = (choose) => {
    playSfx('cursor');
    choose();
    // Small screens bring the selected item's explicit action into view
    // without performing it; a full desktop keeps both panes open.
    if (!splitInventory || shortLandscape) requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
  };

  const slotGrid = (entries, renderSlot, { title = 'CONTENTS', note } = {}) => {
    // Empty wells communicate the material of the bag, never a carrying cap.
    const empty = Math.max(0, itemColumns * 2 - entries.length);
    return <BackpackWell title={title} note={note}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -3 }}>
        {entries.map((entry, index) => <View key={entry.id || entry} style={{ width: `${100 / itemColumns}%`, padding: 3 }}>
          {renderSlot(entry, index)}
        </View>)}
        {Array.from({ length: empty }, (_, index) => <View key={`empty-${index}`} style={{ width: `${100 / itemColumns}%`, padding: 3 }}><EmptyInventorySlot /></View>)}
      </View>
    </BackpackWell>;
  };

  const inventoryPanes = (grid, detail) => <View style={{ flexDirection: splitInventory ? 'row' : 'column', alignItems: 'flex-start', gap: 12 }}>
    <View style={{ flex: splitInventory ? 1 : undefined, width: splitInventory ? undefined : '100%', minWidth: 0 }}>{grid}</View>
    <View style={{ width: splitInventory ? shortLandscape ? 232 : 272 : '100%', minWidth: 0 }}>{detail}</View>
  </View>;

  const renderBadges = () => {
    const earnedBadge = (badge) => !!state.trails.progress[badge.trailId]?.pin;
    const badge = REGIONAL_BADGES.find((entry) => entry.id === selectedBadgeId) || REGIONAL_BADGES[0];
    const earned = earnedBadge(badge);
    return <>
      <BackpackSectionTitle compact={shortLandscape} title="Badge Case" subtitle="A place for every region's Warden badge."
        count={`${REGIONAL_BADGES.filter(earnedBadge).length} / ${REGIONAL_BADGES.length}`} />
      {inventoryPanes(
        slotGrid(REGIONAL_BADGES, (entry) => <InventorySlot compact label={earnedBadge(entry) ? entry.name : `Badge slot for ${REGION_NAMES[entry.regionId]}`}
          spriteKey={entry.sprite} faded={!earnedBadge(entry)} status={earnedBadge(entry) ? 'EARNED' : undefined}
          selected={entry.id === badge.id} onPress={() => showDetails(() => setSelectedBadgeId(entry.id))} />,
        { title: 'REGIONAL BADGES' }),
        <ItemDetail title={earned ? badge.name : 'Badge Slot'} kind={REGION_NAMES[badge.regionId]} spriteKey={badge.sprite}
          status={earned ? 'Warden defeated' : 'Not earned yet'} wide={splitInventory && !shortLandscape} faded={!earned}
          description={earned ? 'You completed this region’s final Warden challenge. This badge stays in your case.' : 'Defeat this region’s final Warden to fill this outline.'} />
      )}
    </>;
  };

  const renderGear = () => {
    const charm = chosenCharm;
    const count = charm ? state.bag[charm.id] || 0 : 0;
    const worn = !!(charm && companion && companion.charm === charm.id);
    const equipped = TRAIL_CHARMS.find((entry) => companion && entry.id === companion.charm);
    return <>
      <BackpackSectionTitle compact={shortLandscape} title="Trail Gear" subtitle="Guardian Charms collected along the trail." count={`${ownedCharms.length} discovered`} />
      {inventoryPanes(
        <>
          {shortLandscape ? <PixelText size="tiny" color={tokens.accent} style={{ marginBottom: 7 }}>
            {equipped ? `Worn: ${equipped.name}` : 'No charm equipped'}
          </PixelText> : <BackpackWell style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 48, height: 48, borderWidth: 1, borderColor: tokens.frameLight, alignItems: 'center', justifyContent: 'center' }}>
                {equipped ? <PixelSprite spriteKey={equipped.id} palette={`art_${equipped.id}`} size={42} /> : <InterfaceGlyph name="compass" size={25} color={tokens.frameLight} />}
              </View>
              <View style={{ flex: 1 }}>
                <PixelText size="tiny" color={tokens.textOnDarkDim}>{companion ? `${companion.creature.name}'s equipped charm` : 'Equipped charm'}</PixelText>
                <PixelText size="small" color={tokens.accent} style={{ fontWeight: '800', marginTop: 3 }}>{equipped ? equipped.name : 'No charm equipped'}</PixelText>
              </View>
            </View>
          </BackpackWell>}
          {slotGrid(ownedCharms, (entry) => <InventorySlot compact label={entry.name} spriteKey={entry.id} spritePalette={`art_${entry.id}`}
            quantity={state.bag[entry.id] || 0} status={companion && companion.charm === entry.id ? 'WORN' : undefined}
            selected={entry.id === charm?.id} onPress={() => showDetails(() => setSelectedCharmId(entry.id))} />,
          { title: 'CHARM COLLECTION' })}
          <PixelText size="tiny" color={tokens.textOnDarkDim} style={{ marginTop: 8 }}>First clear gives one. Maple stocks extras after discovery.</PixelText>
        </>,
        charm ? <ItemDetail title={charm.name} kind="GUARDIAN CHARM" spriteKey={charm.id} spritePalette={`art_${charm.id}`}
          quantity={count} status={worn ? 'Equipped' : undefined} description={charm.effect} wide={splitInventory && !shortLandscape}>
          <View style={{ borderTopWidth: 1, borderTopColor: tokens.sheetEdge, marginTop: 12, paddingTop: 9 }}>
            {statRow('Theme', charm.theme)}
            {statRow('In the pack', count)}
          </View>
          {companion && worn ? <PixelButton label={`Take off ${companion.creature.name}'s charm`} tone="plain" size="small" sound="cancel" style={{ marginTop: 12 }}
            onPress={() => { dispatch({ type: 'UNEQUIP_CHARM' }); setToast(`${charm.name} goes back in the pack.`); }} />
            : companion && count > 0 ? <PixelButton label={`Equip on ${companion.creature.name}`} tone="gold" size="small" style={{ marginTop: 12 }}
              onPress={() => { dispatch({ type: 'EQUIP_CHARM', payload: { charmId: charm.id } }); setToast(`${companion.creature.name} wears the ${charm.name}.`); }} />
              : <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ marginTop: 12 }}>
                {companion ? 'None in the pack. Check your team’s equipped charms, or visit Maple for another.' : 'Meet Coach Maple in the gym to begin traveling with a companion.'}
              </PixelText>}
          <PixelText size="tiny" color={tokens.textOnPaperDim} align="center" style={{ marginTop: 10 }}>One charm per companion. Its effect is live in every battle.</PixelText>
        </ItemDetail> : <FieldCard tone="paper" pad={16}>
          <PixelText size="heading" color={tokens.textOnPaper} style={{ fontSize: 21 }}>A place for your first charm</PixelText>
          <PixelText size="small" color={tokens.textOnPaperDim} style={{ marginTop: 10 }}>No Trail Gear discovered yet. Complete a Keeper's trail to collect its Guardian Charm.</PixelText>
        </FieldCard>
      )}
    </>;
  };

  const renderFood = () => {
    const id = chosenFoodId;
    const item = id ? getItem(id) : null;
    return <>
      <BackpackSectionTitle compact={shortLandscape} title="Smoothies & Snacks" subtitle="Food, drinks, and recovery for the journey." />
      {inventoryPanes(
        slotGrid(ownedFood, (entryId) => {
          const entry = getItem(entryId);
          return <InventorySlot compact label={entry.name} spriteKey={entry.sprite} spritePalette={entry.palette}
            quantity={state.bag[entryId]} selected={entryId === id} onPress={() => showDetails(() => setSelectedFoodId(entryId))} />;
        }, { title: 'PACKED ITEMS', note: `${ownedFood.length} kinds` }),
        item ? <ItemDetail title={item.name} kind="FOOD + RECOVERY" spriteKey={item.sprite} spritePalette={item.palette}
          quantity={state.bag[id]} description={item.description} wide={splitInventory && !shortLandscape}>
          {companion ? <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ marginTop: 10 }}>For your active companion, {companion.creature.name}.</PixelText> : null}
          {item.effect ? <PixelButton label="Use" tone="gold" size="small" style={{ marginTop: 12 }} onPress={() => consumeItem(id)} /> : null}
        </ItemDetail> : <FieldCard tone="paper" pad={16}>
          <PixelText size="heading" color={tokens.textOnPaper} style={{ fontSize: 21 }}>Ready for provisions</PixelText>
          <PixelText size="small" color={tokens.textOnPaperDim} style={{ marginTop: 10 }}>No snacks or smoothies packed right now. Visit the smoothie bar when you're ready to stock up.</PixelText>
        </FieldCard>
      )}
    </>;
  };

  const renderKnots = () => {
    const count = state.bag.knot || 0;
    return <>
      <BackpackSectionTitle compact={shortLandscape} title="Kinship Knots" subtitle="Two journeys, tied together." />
      {inventoryPanes(
        slotGrid(count ? ['knot'] : [], () => <InventorySlot compact label="Kinship Knot" spriteKey="item_knot" spritePalette="art_item_knot"
          quantity={count} selected onPress={() => showDetails(() => {})} />, { title: 'BONDING RESOURCE' }),
        <ItemDetail title="Kinship Knot" kind="TRAIL COMPANIONSHIP" spriteKey="item_knot" spritePalette="art_item_knot" quantity={count} wide={splitInventory && !shortLandscape}
          description="Offer one to a wild companion during an encounter; it decides whether to complete the bond.">
          <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ marginTop: 12 }}>Knots cannot be used directly from the backpack.</PixelText>
        </ItemDetail>
      )}
    </>;
  };

  const renderPersonal = () => {
    const manuals = TRAIL_MANUALS.filter(({ itemId, move }) =>
      state.bag[itemId] > 0 || party.members.some((member) => member.taughtMoves?.includes(move.id)));
    const manual = manuals.find(({ itemId }) => itemId === selectedManualId) || manuals[0];
    const count = manual ? state.bag[manual.itemId] || 0 : 0;
    const recipient = party.members[manualRecipient];
    return <>
      <BackpackSectionTitle compact={shortLandscape} title="Personal Items" subtitle="Trail Manuals and keepsakes." />
      {inventoryPanes(
        slotGrid(manuals.map(({ itemId }) => itemId), (itemId) => {
          const entry = manuals.find((candidate) => candidate.itemId === itemId);
          return <InventorySlot compact label={entry.name} icon="book"
            quantity={state.bag[itemId] || 0} selected={manual === entry}
            onPress={() => showDetails(() => { setSelectedManualId(itemId); setManualRecipient(null); })} />;
        },
        { title: 'PERSONAL POCKET' }),
        manual ? <ItemDetail title={manual.name} kind="TRAIL MANUAL" art={<TrailManualMark size={54} />}
          quantity={count} wide={splitInventory && !shortLandscape}
          description={`Teaches ${manual.move.name} (${manual.move.exercise}). Each copy teaches one companion permanently.`}>
          <View style={{ marginTop: 10, gap: 6 }}>
            {party.members.map((member, index) => {
              const duplicate = party.members.some((other, i) => i !== index && other.id === member.id);
              const name = member.creature.name + (duplicate ? ` (slot ${index + 1})` : '');
              const learned = member.taughtMoves?.includes(manual.move.id);
              if (learned) return <PixelText key={index} size="tiny" color={tokens.successOnPaper}>{name} knows this move.</PixelText>;
              if (!count) return null;
              return <PixelButton key={index} size="small" tone={manualRecipient === index ? 'gold' : 'plain'}
                label={`Select ${name}`} onPress={() => setManualRecipient(index)} />;
            })}
            {count > 0 && recipient && !recipient.taughtMoves?.includes(manual.move.id) ? <PixelButton size="small" tone="gold"
              label={`Teach ${manual.move.name} to ${recipient.creature.name}`}
              onPress={() => {
                dispatch({ type: 'TEACH_TRAIL_MOVE', payload: { itemId: manual.itemId, memberIndex: manualRecipient, memberId: recipient.id } });
                setToast(`${recipient.creature.name} learned ${manual.move.name}.`);
                setManualRecipient(null);
              }} /> : null}
          </View>
        </ItemDetail> : <FieldCard tone="paper" pad={16}>
          <PixelText size="small" color={tokens.textOnPaper}>Trail Manuals and keepsakes you collect will appear here.</PixelText>
        </FieldCard>
      )}
    </>;
  };

  const renderPocket = () => {
    if (pocket === 'phone') return renderPhone();
    if (field && pocket === 'front') return renderFood();
    if (field && pocket === 'badges') return <><FieldJournal page="badges" />{renderBadges()}</>;
    if (field && FIELD_POCKETS.some(p => p.id === pocket)) return <FieldJournal page={pocket}
      open={id => switchPocket(POCKETS.find(p => p.id === id))} />;
    if (pocket === 'badges') return renderBadges();
    if (pocket === 'gear') return renderGear();
    if (pocket === 'food') return renderFood();
    if (pocket === 'knots') return renderKnots();
    if (pocket === 'personal') return renderPersonal();
    return null;
  };

  const switchPocket = (next) => {
    if (next.id === pocket) return;
    playSfx('cursor');
    setPocket(next.id);
    setManualRecipient(null);
    setToast(field ? next.sub : next.id === 'phone' ? 'Your records come from the work you have logged.' : 'Select an item to take a closer look.');
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  return <Screen maxWidth={1240} style={{ paddingHorizontal: shortLandscape ? 12 : width < 540 ? 6 : 18, paddingTop: shortLandscape ? 3 : 6, paddingBottom: shortLandscape ? 3 : width < 540 ? 6 : 14 }}>
    <BackpackFrame wide={wide} compact={shortLandscape} railWidth={railWidth}
      header={<View style={{ marginBottom: shortLandscape ? 6 : wide ? 14 : 9, paddingHorizontal: wide ? 6 : 2,
        paddingTop: shortLandscape ? 0 : 2, paddingBottom: shortLandscape ? 0 : 9,
        height: shortLandscape ? 44 : undefined, flexShrink: 0,
        borderBottomWidth: shortLandscape ? 1 : 2, borderBottomColor: packColors.edge, flexDirection: 'row', alignItems: 'center', gap: wide ? 12 : 9 }}>
        <View style={{ width: shortLandscape ? 32 : wide ? 46 : 36, height: shortLandscape ? 32 : wide ? 46 : 40, backgroundColor: packColors.leatherDark, borderWidth: 2, borderColor: packColors.brassDark,
          alignItems: 'center', justifyContent: 'center' }}><InterfaceGlyph name="bag" size={shortLandscape ? 23 : wide ? 29 : 25} color={tokens.accent} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <PixelText size="heading" color={tokens.textOnDark} style={{ fontSize: shortLandscape ? 20 : wide ? 28 : 23, lineHeight: shortLandscape ? 25 : wide ? 34 : 28 }}>Backpack</PixelText>
          <PixelText size="tiny" color={tokens.textOnDark} numberOfLines={1}>{companion ? `Traveling with ${companion.creature.name}` : 'Everything has a place.'}</PixelText>
        </View>
        <View style={{ alignItems: shortLandscape ? 'center' : 'flex-end', flexDirection: shortLandscape ? 'row' : 'column', gap: shortLandscape ? 7 : 0,
          backgroundColor: packColors.leatherDark, borderWidth: 1, borderColor: packColors.brassDark,
          paddingHorizontal: wide ? 12 : 7, paddingVertical: 5 }}>
          <PixelText size="body" color={tokens.accent} style={{ fontWeight: '800' }}>{state.credits || 0}</PixelText>
          <PixelText size="tiny" color={tokens.textOnDark} style={{ fontSize: wide ? 12 : 10 }}>Quest Credits</PixelText>
        </View>
      </View>}
      living={field}
      navigation={<View style={{ width: wide ? railWidth : '100%', flexShrink: 0 }}>
        {wide && !shortLandscape ? <PixelText size="tiny" color={tokens.textOnDark} style={{ marginBottom: 7, letterSpacing: 1, fontWeight: '800' }}>YOUR POCKETS</PixelText> : null}
        <View style={{ flexDirection: wide && !shortLandscape ? 'column' : 'row', flexWrap: wide && !shortLandscape ? 'nowrap' : 'wrap', margin: -2 }}>
          {(field ? FIELD_POCKETS : POCKETS).map((entry) => <View key={entry.id} style={{ width: wide && !shortLandscape ? '100%' : `${100 / (field && !shortLandscape ? 3 : pocketColumns)}%`, padding: 2 }}>
            <BackpackPocket stitch={field?entry.id:null} label={entry.label} shortLabel={shortLandscape ? entry.railLabel : entry.shortLabel} sublabel={entry.sub} icon={entry.icon} spriteKey={entry.sprite}
              compact={!wide || shortLandscape} stacked={shortLandscape} selected={entry.id === pocket || (field && (pocket !== 'phone' && POCKETS.some(p => p.id === pocket) && pocket !== 'badges' && entry.id === 'main'))} onPress={() => switchPocket(entry)} />
          </View>)}
        </View>
        {wide && !shortLandscape && companion ? <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: packColors.brassDark, paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <PixelSprite growthPath={companion.growthPath} spriteKey={companion.creature.sprite} palette={companion.creature.palette} size={52} />
            <View style={{ flex: 1 }}><PixelText size="small" color={tokens.textOnDark} style={{ fontWeight: '800' }}>{companion.creature.name}</PixelText>
              <PixelText size="tiny" color={tokens.textOnDarkDim}>{`Level ${companion.level} · Bond ${companion.bond}`}</PixelText></View>
          </View>
          {!onClose ? <PixelButton label="Your Team" tone="dark" size="small" icon="party"
            style={{ marginTop: 7 }} onPress={() => navigate('party')} /> : null}
        </View> : null}
      </View>}
      footer={<View style={{ paddingTop: shortLandscape ? 6 : 8, flexDirection: shortLandscape ? 'row' : 'column', alignItems: shortLandscape ? 'center' : undefined,
        height: shortLandscape ? 50 : undefined, flexShrink: 0, gap: shortLandscape ? 12 : 0 }}>
        <View accessibilityLiveRegion="polite" style={{ minHeight: 20, marginBottom: shortLandscape ? 0 : 5, flex: shortLandscape ? 1 : undefined }}>
          <PixelText size="tiny" color={tokens.textOnDark} numberOfLines={shortLandscape ? 2 : undefined}>{toast}</PixelText>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, width: shortLandscape ? 280 : undefined }}>
          <PixelButton label={onClose ? 'Back to trail' : back.label} tone="dark" sound="cancel" size="small"
            onPress={onClose || goBack} style={{ flex: 1 }} />
          {!onClose && (!wide || shortLandscape) && companion ? <PixelButton label="Team" tone="dark"
            size="small" icon="party" onPress={() => navigate('party')} /> : null}
        </View>
      </View>}>
      <ScrollView ref={scrollRef} key={pocket} showsVerticalScrollIndicator contentContainerStyle={{ padding: shortLandscape ? 10 : wide ? 16 : 10, paddingBottom: shortLandscape ? 10 : 16 }} style={{ flex: 1 }}>
        {field ? <PageTurn name={pocket}>
          {!FIELD_POCKETS.some(p => p.id === pocket) && <PixelButton size="small" tone="gold" label="Back to compartments"
            style={{ marginBottom: 10 }} onPress={() => switchPocket(FIELD_POCKETS[1])} />}
          {renderPocket()}
        </PageTurn> : renderPocket()}
      </ScrollView>
    </BackpackFrame>
  </Screen>;
}
