// Reading the journal never advances a turn. All previews come from the same
// move list as battles, and only a confirmed lesson can change a companion.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { FieldCard, InterfaceGlyph, PixelButton, PixelSprite, PixelText, Screen } from '../components';
import TrailManualMark from '../components/TrailManualMark';
import { decorateBattleMove, learnedMovesFor, nextBattleMoves, TRAIL_MANUALS } from '../data/battleMoves';
import { ARTS } from '../data/combatArts';
import { EXERCISES, LEARNSET } from '../data/exercises';
import { GYM_MOVES } from '../data/gymMoves';
import { getRoute } from '../data/routes';
import { useGame, useParty } from '../state';
import { fonts, ramps, scale, space, tokens } from '../theme';
import { useNav } from './navContext';

const TABS = ['Next turn', 'Learned', 'Gym', 'Manuals'];
const PAGE_SIZE = 12;

function Profile({ member, active, count }) {
  const next = LEARNSET.find(({ atLevel }) => atLevel > member.level);
  return <FieldCard pad={12} style={styles.cover}>
    <View style={styles.row}>
      <View style={styles.portrait}>
        <PixelSprite growthPath={member.growthPath} spriteKey={member.creature.sprite} palette={member.creature.palette} size={80} bob />
      </View>
      <View style={styles.fill}>
        <PixelText size="tiny" color={tokens.accent} style={styles.eyebrow}>
          LEVEL {member.level} · {active ? 'ACTIVE' : 'TEAM'}
        </PixelText>
        <PixelText size="heading">{member.creature.name}</PixelText>
        <PixelText size="small">{count} moves learned</PixelText>
        {next ? <PixelText size="tiny" color={tokens.textOnDark} style={{ marginTop: 3 }}>
          Next at Lv. {next.atLevel} · {EXERCISES[next.id].name}
        </PixelText> : null}
      </View>
    </View>
  </FieldCard>;
}

function MoveRow({ move, source = move.sourceLabel, children }) {
  return <View style={styles.entry}>
    <View style={styles.row}>
      <View style={styles.fill}>
        <PixelText size="tiny" color={tokens.successOnPaper} style={styles.bold} accessibilityLiveRegion="polite">{source}</PixelText>
        <PixelText size="label">{move.name}</PixelText>
        {move.art ? <PixelText size="tiny" color={tokens.textOnPaperDim}>{move.art} · {ARTS[move.art][0]} · {move.skill.name}</PixelText> : null}
        <PixelText size="small" color={tokens.textOnPaperDim}>
          {move.exercise} · {move.target} {move.kind === 'hold' ? 'sec' : 'reps'}
        </PixelText>
      </View>
      <View style={styles.power}>
        <PixelText align="center" size="heading" color={ramps.grove[0]}>{move.power}</PixelText>
        <PixelText align="center" size="tiny" color={tokens.textOnPaperDim}>Base damage</PixelText>
      </View>
    </View>
    {children}
  </View>;
}

// Let a player find a gym exercise by its original name or by the move
// it teaches. Keep the book light even with a full training history.
const searchKey = (text = '') => text.toLowerCase().replace(/[\s-]+/g, '');

function SearchBook({ moves, renderRow }) {
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const query = searchKey(search);
  const matches = query ? moves.filter((move) =>
    [move.name, move.exercise, move.gymName, move.sourceLabel].some((name) => searchKey(name).includes(query))) : moves;
  return <>
    {moves.length > PAGE_SIZE ? <View style={styles.search}>
      <TextInput accessibilityLabel="Search moves and exercises" placeholder="Search moves and exercises"
        placeholderTextColor={tokens.textOnPaperDim} autoCorrect={false} autoCapitalize="none"
        returnKeyType="search" style={styles.input} value={search}
        onChangeText={(value) => { setSearch(value); setLimit(PAGE_SIZE); }} />
      {search ? <PixelButton tone="plain" size="small" label="Clear"
        onPress={() => { setSearch(''); setLimit(PAGE_SIZE); }} /> : null}
    </View> : null}
    {matches.length === 0 ? <PixelText size="small" style={styles.entry}>No matches. Try a shorter name.</PixelText> : null}
    {matches.slice(0, limit).map(renderRow)}
    {matches.length > limit ? <PixelButton tone="dark" size="small"
      label={`Show more · ${limit} of ${matches.length}`} onPress={() => setLimit(limit + PAGE_SIZE)} /> : null}
  </>;
}

function Manuals({ member, memberIndex }) {
  const { state, dispatch } = useGame();
  const [selected, setSelected] = useState(null);
  return <FieldCard tone="paper" pad={14}>
    <View style={styles.row}>
      <TrailManualMark size={28} />
      <PixelText size="label">Trail manuals</PixelText>
    </View>
    {TRAIL_MANUALS.map(({ itemId, name, keeperTrail, move }) => {
      const learned = member.taughtMoves?.includes(move.id);
      const owned = !learned && state.bag[itemId] > 0;
      const spent = keeperTrail ? state.meta.keeperManuals?.[itemId] : state.meta.trailManualCollected;
      const hint = keeperTrail ? `Clear ${getRoute(keeperTrail).name}` : 'On your desk at home';
      const availability = owned ? `${state.bag[itemId]} in bag` : spent ? 'Already used' : hint;
      const source = `${name} · ${learned ? 'Learned' : availability}`;
      return <MoveRow key={itemId} move={decorateBattleMove(move, member)} source={source}>
        {owned && selected !== itemId ? <PixelButton size="small" tone="plain" style={styles.teach}
          label={`Teach ${move.name}`} onPress={() => setSelected(itemId)} /> : null}
        {owned && selected === itemId ? <View style={styles.teach}>
          <PixelText size="small">Use one copy to teach {member.creature.name} this move permanently?</PixelText>
          <View style={styles.search}>
            <PixelButton size="small" tone="plain" label="Cancel" onPress={() => setSelected(null)} />
            <PixelButton size="small" tone="gold" label="Use manual" style={styles.fill} onPress={() => {
              dispatch({ type: 'TEACH_TRAIL_MOVE', payload: { itemId, memberIndex, memberId: member.id } });
              setSelected(null);
            }} />
          </View>
        </View> : null}
      </MoveRow>;
    })}
  </FieldCard>;
}

function GymLibrary({ member, memberIndex }) {
  const { state, dispatch } = useGame();
  const { navigate, back } = useNav();
  const unlocked = new Set(state.meta.gymLibrary || []);
  const known = new Set(member.gymMoves || []);
  const catalog = [...GYM_MOVES].sort((a, b) => Number(unlocked.has(b.id)) - Number(unlocked.has(a.id))
    || a.gymName.localeCompare(b.gymName));
  return <FieldCard tone="paper" title={`Gym library · ${unlocked.size} of ${catalog.length} unlocked`} pad={14}>
    <PixelText size="small">Log a new gym exercise and your active buddy learns its bodyweight move. Teach it to other teammates here.</PixelText>
    {back.to === 'title' && state.meta.townTourDone ? <PixelButton label="Train at the gym" size="small" tone="gold"
      style={styles.teach} onPress={() => navigate('gym')} /> : null}
    <SearchBook moves={catalog} renderRow={(move) => {
      const available = unlocked.has(move.id);
      const learned = known.has(move.id);
      const status = learned ? 'Learned' : available ? 'Ready to teach' : 'Locked';
      return <MoveRow key={move.id} move={decorateBattleMove(move, member)} source={`${status} · ${move.gymName}`}>
        {available && !learned ? <PixelButton size="small" tone="gold" style={styles.teach}
          label={`Teach ${member.creature.name}`} onPress={() => dispatch({
            type: 'TEACH_GYM_MOVE', payload: { memberIndex, memberId: member.id, moveId: move.id },
          })} /> : null}
      </MoveRow>;
    }} />
  </FieldCard>;
}

export default function MoveLearnerScreen({ params = {} }) {
  const { navigate, goBack, back } = useNav();
  const { members, activeIndex } = useParty();
  const [tab, setTab] = useState(TABS[0]);
  const memberIndex = members[params.memberIndex] ? params.memberIndex : activeIndex;
  const member = members[memberIndex];
  const active = member && memberIndex === activeIndex;
  const learned = member ? learnedMovesFor(member) : [];
  return <Screen maxWidth={580} style={styles.screen}>
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pages}
      stickyHeaderIndices={member ? [2] : []}>
      <View style={styles.row}>
        <InterfaceGlyph name="book" size={25} color={tokens.accent} />
        <PixelText size="heading" accessibilityRole="header" color={tokens.accent} style={styles.fill}>Move Learner</PixelText>
        {members.length > 1 && back.to !== 'party' ? <PixelButton size="small" label="Team" icon="party" tone="dark"
          onPress={() => navigate('party')} /> : null}
      </View>
      {member ? <View style={{ gap: 8 }}>
        <Profile member={member} active={active} count={learned.length} />
        <PixelButton tone="dark" size="small" label="Mastery · Workout pace · Evolution" onPress={() => navigate('legacy', { memberIndex })} />
      </View> : null}
      {member ? <View style={styles.tabs}>
        {TABS.map((label) => <PixelButton key={label} label={label} size="small" style={styles.tab}
          tone={tab === label ? 'gold' : 'dark'} onPress={() => setTab(label)} />)}
      </View> : null}
      {member ? <>
        {tab === 'Next turn' ? <>
          <FieldCard tone="paper" pad={14}>
            <PixelText size="small">Choose one of four each turn. All {learned.length} learned moves appear equally often.</PixelText>
            {nextBattleMoves(member).map((move) => <MoveRow key={move.id} move={move} />)}
          </FieldCard>
          <FieldCard title="Level bonuses" pad={12}>
            <PixelText size="small">
              Each level adds 2 damage and 1 rep or 2 seconds, up to 10 extra reps or 20 extra seconds. Each evolution adds its own bonus.
            </PixelText>
          </FieldCard>
        </> : null}
        {tab === 'Learned' ? <FieldCard tone="paper" title="Learned moves" pad={14}>
          <SearchBook moves={learned} renderRow={(move) => <MoveRow key={move.id} move={move} />} />
        </FieldCard> : null}
        {tab === 'Gym' ? <GymLibrary member={member} memberIndex={memberIndex} /> : null}
        {tab === 'Manuals' ? <Manuals member={member} memberIndex={memberIndex} /> : null}
      </> : <FieldCard tone="paper" caption="Meet your first companion at the gym to start learning moves." />}
    </ScrollView>
    <View style={styles.row}>
      <PixelButton tone="plain" size="small" label={back.label} sound="cancel" onPress={goBack} style={styles.fill} />
      {active ? <PixelButton tone="gold" size="small" label="Practice battle" style={styles.fill}
        onPress={() => navigate('movePractice')} /> : null}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  screen: { padding: space.md, gap: space.sm },
  pages: { gap: space.md, paddingBottom: space.md },
  cover: { backgroundColor: ramps.grove[0], borderColor: tokens.frameLight },
  portrait: { backgroundColor: tokens.sheetAlt, borderColor: tokens.frameLight, borderWidth: 2, borderRadius: 44 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  fill: { flex: 1, minWidth: 0 },
  eyebrow: { letterSpacing: 1, fontWeight: '800' },
  bold: { fontWeight: '700' },
  tabs: { flexDirection: 'row', gap: 4, backgroundColor: tokens.surface },
  tab: { flex: 1, paddingHorizontal: 3 },
  entry: { borderTopWidth: 1, borderColor: tokens.sheetEdge, paddingTop: 10, marginTop: 10, paddingBottom: 2 },
  power: { borderLeftWidth: 1, borderColor: tokens.sheetEdge, paddingLeft: space.md },
  teach: { marginTop: space.sm },
  search: { flexDirection: 'row', gap: space.xs, marginVertical: space.sm },
  input: { ...fonts.body, flex: 1, minWidth: 0, minHeight: scale.touchMin, color: tokens.textOnPaper,
    backgroundColor: tokens.sheetHighlight, borderWidth: 1, borderColor: tokens.sheetEdge, paddingHorizontal: space.sm },
});
