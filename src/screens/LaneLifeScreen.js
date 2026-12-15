import { surveyCount } from '../data/passage';
// A village notice board and the pages tucked in the player's satchel.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { FieldCard, PixelButton, PixelSprite, PixelText, Screen } from '../components';
import { errandHint } from '../data/eastLane';
import { NEIGHBORS, FESTIVALS, TRADE, festivalRoute, pinCount } from '../state/laneReducer';
import { worldClock, clockLabel } from '../state/livingClock';
import { community } from '../data/neighbours';
import { wardenSprite } from '../data/characters';
import { getItem } from '../data/items';
import { useGame } from '../state';
import { useNav } from './navContext';
import { tokens, space } from '../theme';

const tabs = ['News', 'People', 'Market'];
const moments = [
  [5, 'The first footprints', 'Lanterns go out and shutters open along the south road.'],
  [6, 'The morning lap', 'Rowan’s partner leads the run around the pond. The carpenters are already at work.'],
  [8, 'Wagon day', 'Finch is here to trade. Look for a green jacket near the gym.'],
  [9, 'Opening bell', 'Maple opens Quest Fitness. The regulars check the cardio machines.'],
  [11, 'Fresh deliveries', 'Finch has letters and supplies. A picnic is taking shape near the pond.'],
  [12, 'Lunch on the lawn', 'Beck’s bread is still warm. Take a walk around the pond to share it.'],
  [14, 'Mail call', 'Finch is sorting letters near the red mailbox.'],
  [15, 'Mint and marigolds', 'The garden volunteers are tending the herb beds.'],
  [17, 'Lamplighters wanted', 'Light the three lamps on the lane before the day is out.'],
  [18, 'Evening rounds', 'The sparring club is warming up in front of Quest Fitness.'],
  [20, 'One last tune', 'Look for a little light along the shore as the last lanterns go up.'],
  [21, 'Lights in the windows', 'The neighbors have gone home. A wild Glim wanders the pond after dark.'],
];

function Entry({ title, text, sprite, resolved, children }) {
  return <FieldCard tone="paper" pad={13}>
    <View style={styles.line}>
      {sprite && <PixelSprite spriteKey={sprite} size={54} />}
      <View style={styles.fill}>
        <PixelText size="label" color={resolved ? tokens.successOnPaper : tokens.textOnPaper}>
          {resolved ? '✓  ' : ''}{title}
        </PixelText>
        <PixelText size="small" style={{ marginTop: 4 }}>{text}</PixelText>
      </View>
    </View>
    {children}
  </FieldCard>;
}

function News({ state, clock, dispatch, lane, navigate }) {
  const book = lane.passage || {};
  const event = lane.festival?.day === clock.dayKey && lane.festival;
  const when = [...moments].reverse().find(([hour]) => clock.hour >= hour) || moments[moments.length - 1];
  const open = clock.hour >= 17 && clock.hour < 21;
  return <>
    <FieldCard title={when[1]} pad={13}>
      <PixelText size="small">{when[2]}</PixelText>
      <PixelButton size="small" tone="gold" style={styles.action} label="Open almanac" onPress={() => navigate('almanac')} />
    </FieldCard>
    <Entry title="The gallery window" resolved={lane.planter===4} sprite="sproutle"
      text={errandHint(lane)}><PixelText size="small">Follow the road east of the gym. Visit the back table in each shop to finish a window box for the League Hall.</PixelText></Entry>
    <Entry title={FESTIVALS[event?.season || clock.season]} resolved={event?.done} sprite="lanternbud"
      text={event ? event.done ? 'Your lamp seal is in the album. Check your bag for a Bramble Blend.'
        : 'Walk over each marked spot on the lane today. ' + event.lamps.length + ' of 3 lit.'
        : 'The lamplighters meet every evening from 5 to 9. Earn one seal for each season.'}>
      {event && !event.done && festivalRoute(event).map(l => <PixelText key={l.name} size="small" style={styles.action}
        color={event.lamps.includes(l.name) ? tokens.successOnPaper : tokens.textOnPaperDim}>
        {event.lamps.includes(l.name) ? '✓  ' : '◇  '}{l.clue}
      </PixelText>)}
      {open && !event ? <PixelButton label="Join the lantern walk" tone="dark" size="small" style={styles.action}
        onPress={() => dispatch({ type: 'LANE_FESTIVAL' })} /> : null}
      <PixelText size="tiny" color={tokens.textOnPaperDim} style={styles.action}>
        Seals earned · {Object.keys(lane.seals || {}).length} of 4
      </PixelText>
    </Entry>
    <Entry title="The missing mushroom" sprite="sporelet" resolved={lane.rescue === 'home'}
      text={lane.rescue === 'home' ? 'Button is safe. Nia tucked a Bond Charm in your bag.'
        : lane.rescue === 'found' ? 'Talk to Nia to reunite her with Button. Check the People page for her routine.'
          : 'Nia’s companion escaped from the garden. Tap the little mushroom on the lawn below Stretch Green during the day.'} />
    <Entry title="Storm over the pond" resolved={lane.bridge}
      text={lane.bridge ? 'The new footbridge is open. Cross the pond beside the bench.'
        : lane.boards ? 'Bring the planks to Beck. His shift is listed on the People page.'
          : lane.met?.beck ? 'Find the spare planks behind the fern by the entrance to Garden Cottage.'
            : 'The storm washed away the crossing. Speak to Beck by the pond during the day.'} />
    <Entry title={'Glimmerdeep · '+surveyCount(book)+'/3'} resolved={book.badge}
      text={book.badge ? 'Surveyor seal earned at League Hall.' : 'Take a rubbing from each cave, then visit the desk on the left in League Hall.'}>
      <PixelText size="small">{[
        book.crossed ? 'Alder Reach gate discovered.' : 'Follow South Tunnel north to the caves.',
        book.letter ? 'Deliver Finch’s letter to the red postbox.' : book.delivered===clock.dayKey ? 'Mail delivered today.' : 'Pick up a letter at Finch’s Wagon.',
        book.lens ? 'Amber lens fitted.' : 'Get a survey lens at Beck’s Workshop.',
        book.song ? 'Kit’s call learned. Try the bell in Windrise Steps.' : 'Learn Kit’s tune in Mill House.',
        book.mint ? 'Glowmint keeps the moss quiet.' : 'Pack glowmint at the Potting Shed for a quiet crossing.',
        'Rowan keeps water at the tea table in Garden Cottage.',
      ].join('\n')}</PixelText>
    </Entry>
    <Entry title="A fiddle at Mill House" resolved={lane.moved} text={lane.moved
      ? 'Visit Oren and Kit after 9 pm. Take the west fork or choose Mill House in Places.'
      : 'Once the bridge is open, welcome Oren on the south road. He and Kit will move into the empty house.'} />
    <Entry title="A light by the water" sprite="lanternbud"
      text={clock.hour >= 20 || clock.hour < 6 ? 'Glim is by the north bank now. Greet it for a wild encounter. A Kinship Knot can help you become friends.'
        : 'Neighbors saw a wild Glim by the pond. Look along the north bank between 8 pm and 6 am.'} />
    <Entry title="The first scorecard" sprite="cairnhound" text={lane.hike === 'done'
      ? 'You shared camp with Rowan and his partner. ' + pinCount(state) + ' trails cleared.'
      : lane.hike ? 'Rowan invited you to join him at trail camp.' : 'The next time you see Rowan, stop for a conversation. He likes having company on the trail.'}>
      <PixelButton label="Read the challenge" size="small" tone="dark" style={styles.action}
        onPress={() => navigate('legacy', { tab: 'Rowan' })} />
    </Entry>
    <Entry title="Quest Fitness" text="Neighbors meet outside the gym at six in the evening. Check the arena for upcoming competition.">
      <PixelButton label="Visit the arena" size="small" tone="dark" style={styles.action}
        onPress={() => navigate('clubhouse', { tab: 'Arena' })} />
    </Entry>
  </>;
}

function People({ lane, clock }) {
  const outdoors = community(lane, clock.hour);
  return Object.entries(NEIGHBORS).map(([id, person]) => {
    const where = outdoors.find(r => r.id === id);
    const location = where?.title || (id === 'kit' && !lane.moved ? 'Across the water' : person.home);
    const met = lane.met?.[id] || 0;
    return <Entry key={id} sprite={wardenSprite(person.kit)} title={person.name + ' · ' + person.job} text={person.about}>
      <PixelText size="small" style={styles.action} color={tokens.successOnPaper}>{location}</PixelText>
      <PixelText size="tiny" color={tokens.textOnPaperDim}>Home · {person.home}   ·   {met ? met + (met === 1 ? ' chat' : ' chats') : 'Yet to meet'}</PixelText>
    </Entry>;
  });
}

function Market({ lane, clock, state, dispatch }) {
  const open = clock.hour >= 8 && clock.hour < 18;
  return <>
    <Entry title="Finch’s wagon" sprite={wardenSprite('hero_nonbinary')} text={!open ? 'Closed for the evening. Come by between 8 am and 6 pm.'
      : !lane.met?.finch ? 'Talk to Finch on the lane to start trading.' : 'One of each item per day. You have ' + state.credits + ' Quest Credits.'} />
    {Object.entries(TRADE).map(([id, cost]) => {
      const item = getItem(id);
      const bought = lane.stock?.[id] === clock.dayKey;
      return <Entry key={id} sprite={item.sprite} title={item.name + ' · ' + cost + ' credits'} text={item.description}>
        <PixelButton label={bought ? 'Sold today' : 'Buy ' + item.name} size="small" tone="dark" style={styles.action}
          disabled={!open || !lane.met?.finch || state.credits < cost || bought}
          onPress={() => dispatch({ type: 'LANE_TRADE', payload: { id } })} />
      </Entry>;
    })}
  </>;
}

export default function LaneLifeScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const { navigate, goBack, back } = useNav();
  const [tab, change] = useState(tabs.includes(params.tab) ? params.tab : 'News');
  const clock = worldClock(state);
  const lane = state.meta.lane || {};
  const data = { lane, clock, state, dispatch, navigate };
  return <Screen maxWidth={580} style={styles.screen}>
    <View style={styles.line}>
      <PixelText size="heading" color={tokens.accent} style={styles.fill}>Around town</PixelText>
      <PixelText size="small" color={tokens.textOnDark}>{clockLabel(clock)}</PixelText>
    </View>
    <View style={styles.line}>{tabs.map(name => <PixelButton key={name} label={name} size="small"
      tone={tab === name ? 'gold' : 'dark'} onPress={() => change(name)} style={styles.tab} />)}</View>
    <ScrollView key={tab} contentContainerStyle={styles.pages}>
      {!state.meta.townTourDone ? <Entry title="The village post" text="Finish the morning walk with Rowan to open the town’s notices." />
        : tab === 'News' ? <News {...data} /> : tab === 'People' ? <People {...data} /> : <Market {...data} />}
    </ScrollView>
    <PixelButton label={back.label} tone="plain" size="small" onPress={goBack} />
  </Screen>;
}

const styles = StyleSheet.create({
  screen: { padding: space.md, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  action: { marginTop: 10 },
  pages: { gap: 11, paddingBottom: 10 },
  fill: { flex: 1, minWidth: 0 },
  tab: { flex: 1, paddingHorizontal: 2 },
});
