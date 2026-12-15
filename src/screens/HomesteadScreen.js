import React, { useEffect, useMemo, useState } from 'react';
import { View, Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Screen, FieldCard, PixelButton, PixelText, PixelSprite, TrailAction } from '../components';
import { IllustratedSprite, IllustratedTerrain } from '../components/IllustratedWorld';
import { TrailPhotograph } from '../components/WildernessArt';
import HomeDetails, { Cup } from '../components/HomeDetails';
import { BAYS, BUILD_PRICE, CROPS, FURNITURE, GUESTS, HABITATS, PLOTS, ROOMS, ROOMS_LABEL,
  canHost, furnishHome, homeOf, plotState, printsOf, trophyList } from '../data/homestead';
import { getCreature } from '../data/creatures';
import { playerSprite, coachSprite, rowanSprite, wardenSprite } from '../data/characters';
import { outfitPalette } from '../data/outfits';
import { useGame } from '../state';
import { useNav } from './navContext';
import { tokens, space } from '../theme';
import { playSfx } from '../audio';

// Fixed label surface inside the card has its own contrast pair.
const markerInk = tokens.textOnDark;
const pages = { room: 'Rooms', garden: 'Garden', friends: 'Guests', wall: 'Shelf' };
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  page: { padding: space.md, gap: 10 },
  options: { gap: 5, flexDirection: 'row', alignItems: 'stretch' },
  tab: { flex: 1, paddingHorizontal: 2 },
  scroll: { gap: 12, paddingBottom: 15 },
  small: { marginTop: 6, marginBottom: 7 },
  rule: { paddingTop: 10, marginTop: 9, borderTopWidth: 1, borderTopColor: tokens.sheetEdge },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  option: { width: '48.7%', alignItems: 'center', padding: 8, backgroundColor: tokens.sheetAlt,
    marginTop: 7, borderColor: tokens.sheetEdge, borderWidth: 2, borderRadius: 5 },
  emphasis: { fontWeight: '800' },
  shelf: { backgroundColor: tokens.surface, borderColor: tokens.sheetEdge, borderWidth: 2,
    padding: 4, marginVertical: 8 },
});
function Pick({ labels, active, onPick }) {
  return <View style={styles.options}>
    {Object.entries(labels).map(([key, label]) => <PixelButton key={key} size="small" tone={active === key ? 'gold' : 'dark'}
      label={label} style={styles.tab} onPress={() => onPick(key)} />)}
  </View>;
}
function Row({ icon, label, note, children }) {
  return <View style={[styles.row, styles.rule]}>
    {icon}
    <View style={styles.fill}>
      <PixelText size="small" style={styles.emphasis}>{label}</PixelText>
      {note ? <PixelText size="tiny">{note}</PixelText> : null}
    </View>
    {children}
  </View>;
}

function Workshop({ state, h, doIt, params }) {
  const { width } = useWindowDimensions();
  const [bay, setBay] = useState(() => BAYS.find((b) => b.id === params.bay)
    || BAYS.find((b) => b.room === params.room) || BAYS[0]);
  const room = bay.room;
  const [chosen, setChosen] = useState(null);
  const [building, setBuilding] = useState(!!params.expansion);
  const map = useMemo(() => furnishHome(ROOMS[room], room, state), [state, room]);
  const tile = Math.max(12, Math.floor(Math.min((width - 70) / map.cols, 322 / map.rows)));
  const placed = h.layout[bay.id];
  const rooms = h.expanded ? ROOMS_LABEL : { downstairs: 'Living room', upstairs: 'Bedroom' };
  const where = (id) => BAYS.find((b) => h.layout[b.id] === id);
  const pick = (spot) => { setBay(spot); setChosen(null); setBuilding(false); };
  return <>
    {!h.expanded && <FieldCard pad={10}>
      <TrailAction label={building ? 'Build sunroom · ' + BUILD_PRICE + ' credits' : 'Expand the house'}
        sublabel={building ? 'Adds a walkable room, two planters and two furniture spots. Use the new arch east of the dining table.' : 'Add a sunny garden room · ' + BUILD_PRICE + ' credits'}
        disabled={building && state.credits < BUILD_PRICE} tone={building ? 'accent' : 'quiet'}
        onPress={() => {
          if (!building) return setBuilding(true);
          doIt('BUILD'); pick(BAYS.find((b) => b.room === 'sunroom'));
        }} />
      {building && <PixelButton label="Cancel" size="small" tone="dark" style={styles.small} onPress={() => setBuilding(false)} />}
    </FieldCard>}
    <Pick labels={rooms} active={room} onPick={(id) => pick(BAYS.find((b) => b.room === id))} />
    <FieldCard tone="paper" pad={10}>
      <PixelText size="small" align="center">Tap a marked spot, then choose a piece.</PixelText>
      <View style={{ alignSelf: 'center', marginVertical: 9 }}>
        <IllustratedTerrain map={map} tileSize={tile} sunkist />
        <HomeDetails map={map} s={tile} />
        {BAYS.filter((b) => b.room === room).map((b, i) => <Pressable key={b.id} accessibilityRole="button"
          accessibilityLabel={b.label} accessibilityState={{ selected: b.id === bay.id }} onPress={() => pick(b)}
          style={{ position: 'absolute', left: b.x * tile - 4, top: (b.y - .65) * tile, width: 2 * tile + 8,
            height: Math.max(36, tile * 1.8), borderWidth: 2, zIndex: 500, borderRadius: 6,
            backgroundColor: b.id === bay.id ? '#ffc85e49' : '#1b332b33',
            borderColor: b.id === bay.id ? '#ffdf73' : '#fff7df' }}>
          <View style={{ width: 18, backgroundColor: '#2c271e', borderRadius: 3 }}>
            <PixelText size="tiny" color={markerInk} align="center">{i + 1}</PixelText>
          </View>
        </Pressable>)}
      </View>
      <PixelText size="label">{bay.label}</PixelText>
      <PixelText size="small">{FURNITURE.find((f) => f.id === placed)?.name || 'Empty spot'}</PixelText>
      {placed && <PixelButton label="Pack away" tone="plain" size="small" style={styles.small}
        onPress={() => { doIt('PLACE', { id: null, bay: bay.id }); setChosen(null); }} />}
      <View style={styles.grid}>
        {FURNITURE.map((item) => {
          const owned = h.owned.includes(item.id);
          const at = where(item.id);
          const isHere = placed === item.id;
          const selectedHere = chosen === item.id;
          const cost = owned ? 0 : item.price;
          return <View key={item.id} style={[styles.option, selectedHere && { borderColor: tokens.successOnPaper, backgroundColor: tokens.selection }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={item.name} style={{ width: '100%', alignItems: 'center' }}
              accessibilityState={{ selected: selectedHere, disabled: isHere }} disabled={isHere}
              onPress={() => setChosen(item.id)}>
            <IllustratedSprite name={item.art} width={72} height={56} />
            <PixelText size="small" align="center" style={styles.emphasis}>{item.name}</PixelText>
            <PixelText size="tiny" align="center">{isHere ? 'Here' : at ? ROOMS_LABEL[at.room] : owned ? 'In storage' : cost + ' credits'}</PixelText>
            </Pressable>
            {selectedHere && <PixelButton tone="gold" size="small" style={{ marginTop: 6, paddingHorizontal: 8 }}
              label={cost ? 'Buy & place' : at && placed ? 'Swap' : 'Place here'} disabled={state.credits < cost}
              onPress={() => { doIt('PLACE', { id: item.id, bay: bay.id }); setChosen(null); }} />}
          </View>;
        })}
      </View>
      <PixelText size="tiny" style={styles.small}>Moving a placed piece swaps the two spots. Replaced furniture stays in storage.</PixelText>
    </FieldCard>
  </>;
}

function Garden({ state, h, doIt, params }) {
  const [now, setNow] = useState(Date.now);
  const [seeds, setSeeds] = useState(CROPS[0].id);
  const { navigate } = useNav();
  const growing = h.plots.some((p) => p?.readyAt > now);
  useEffect(() => {
    if (!growing) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, [growing]);
  const plots = PLOTS.slice(0, h.expanded ? 3 : 1).sort((a, b) => Number(b.index === params.plot) - Number(a.index === params.plot));
  const guest = GUESTS.find((g) => g.id === h.guest);
  return <>
    <FieldCard title="Seed packets" tone="paper" pad={12}>
      <Pick labels={Object.fromEntries(CROPS.map((crop) => [crop.id, crop.name]))} active={seeds} onPick={setSeeds} />
      <PixelText size="tiny" style={styles.small}>Seeds are free. Water once. Crops keep growing while you explore.</PixelText>
      {plots.map(({ index }) => {
        const plot = plotState(h.plots[index], now);
        const action = plot.empty ? 'PLANT' : plot.dry ? 'WATER' : 'PICK';
        return <Row key={index} icon={<IllustratedSprite name={plot.crop?.art || 'herbPots'} width={46} height={40} />}
          label={(index ? 'Sunroom ' + index : 'Kitchen') + (plot.crop ? ' · ' + plot.crop.name : '')} note={plot.status}>
          <PixelButton label={plot.empty ? 'Plant' : plot.dry ? 'Water' : 'Harvest'} disabled={!(plot.empty || plot.dry || plot.ready)}
            tone="gold" size="small" onPress={() => { setNow(Date.now()); doIt(action, { id: seeds, index }); }} />
        </Row>;
      })}
    </FieldCard>
    <FieldCard title="At the stove" tone="paper" pad={12}>
      <PixelText size="small">Share a dish with {guest?.name || getCreature(state.party[state.activeIndex]?.id)?.name || 'your companion'} for a new photo on the shelf.</PixelText>
      {CROPS.map((crop) => <View key={crop.id} style={styles.rule}>
        <PixelText size="label">{crop.dish}</PixelText>
        <PixelText size="tiny" style={styles.small}>{crop.description}</PixelText>
        <View style={styles.options}>
          <PixelButton label={'Cook · ' + (h.pantry[crop.id] || 0) + ' crops'} disabled={!h.pantry[crop.id]} style={styles.tab}
            size="small" tone="plain" onPress={() => doIt('COOK', { id: crop.id })} />
          <PixelButton label={'Share · ' + (h.dishes[crop.id] || 0) + ' ready'} disabled={!h.dishes[crop.id]} style={styles.tab}
            size="small" tone="gold" onPress={() => doIt('SHARE', { id: crop.id })} />
        </View>
      </View>)}
      <PixelText size="tiny" style={styles.small}>{h.meals} meals shared · Your food log stays separate.</PixelText>
    </FieldCard>
    <TrailAction label="Open the kitchen cookbook" onPress={() => navigate('cookbook')} />
    <TrailAction label="Log a meal you ate" onPress={() => navigate('habit', { moduleId: 'diet' })} />
  </>;
}
function guestArt(g) {
  return g.id === 'maple' ? coachSprite() : g.id === 'rowan' ? rowanSprite() : wardenSprite(g.kit);
}

function Company({ state, h, doIt }) {
  return <>
    <FieldCard tone="paper" title="Invite someone over" pad={12}>
      <PixelText size="small">Friends join you by the dining table. Meet more neighbors on the lane.</PixelText>
      {GUESTS.filter((g) => canHost(state, g)).map((guest) => {
        const here = guest.id === h.guest;
        return <Row key={guest.id} label={guest.name} note={here ? 'Here for tea' : guest.kind === 'rowan' ? (state.meta.rowanWins===2?'Brings Cairn':'Brings Shale') : 'Available'}
          icon={<PixelSprite growthPath={guest.growthPath} spriteKey={guestArt(guest)} outfit={guest.outfit} size={42} />}>
          <PixelButton label={here ? 'Say bye' : 'Invite'} tone={here ? 'plain' : 'gold'} size="small"
            onPress={() => doIt('INVITE', { id: here ? null : guest.id })} />
        </Row>;
      })}
    </FieldCard>
    <FieldCard tone="paper" title="Beds & habitats" pad={12}>
      <PixelText size="small">Your lead travels with you. The rest of your team stays here. A new design unlocks for everyone.</PixelText>
      {state.party.map((member, index) => {
        const c = getCreature(member.id);
        if (!c) return null;
        const habitat = HABITATS.find((b) => b.id === h.beds[index]) || HABITATS[0];
        return <View key={index} style={styles.rule}>
          <View style={styles.row}>
            <PixelSprite growthPath={member.growthPath} spriteKey={c.sprite} size={44} />
            <View style={styles.fill}>
              <PixelText size="label">{member.pathName || c.name}</PixelText>
              <PixelText size="tiny">{habitat.name}{index === state.activeIndex ? ' · Out with you' : ''}</PixelText>
            </View>
          </View>
          <View style={styles.grid}>
            {HABITATS.map((b) => {
              const cost = h.owned.includes('habitat-' + b.id) ? 0 : b.price;
              return <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.name + ' for ' + c.name}
                disabled={cost > state.credits || habitat === b} onPress={() => doIt('BED', { index, id: b.id })}
                style={[styles.option, b === habitat && { backgroundColor: tokens.selection, borderColor: tokens.successOnPaper }]}>
                <IllustratedSprite name={b.art} width={57} height={38} />
                <PixelText size="tiny" style={styles.emphasis}>{b.name}</PixelText>
                <PixelText size="tiny">{b === habitat ? 'In use' : cost ? 'Buy · ' + cost + ' credits' : 'Choose'}</PixelText>
              </Pressable>;
            })}
          </View>
        </View>;
      })}
    </FieldCard>
  </>;
}
function SupperPhoto({ photo }) {
  const friend = GUESTS.find((g) => g.id === photo.guest);
  const hero = playerSprite(photo.gender);
  return <View style={{ height: 156, overflow: 'hidden', backgroundColor: '#b9754a', justifyContent: 'flex-end' }}>
    <View style={{ backgroundColor: photo.period === 'night' ? '#21495b' : '#97c8b6',
      height: 79, position: 'absolute', top: 0, width: '100%', flexDirection: 'row', justifyContent: 'space-evenly' }}>
      <IllustratedSprite name="curtainedWindow" width={76} height={74} />
      <IllustratedSprite name="wallClock" width={32} height={50} />
      <IllustratedSprite name="curtainedWindow" width={76} height={74} />
    </View>
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 8, marginBottom: 24 }}>
      <PixelSprite spriteKey={hero} size={70} palette={outfitPalette(photo.outfit, photo.gender, hero)} outfit={photo.outfit} />
      <PixelSprite growthPath={photo.growthPath} spriteKey={getCreature(photo.memberId).sprite} size={56} />
      {friend && <PixelSprite spriteKey={guestArt(friend)} size={70} outfit={friend.outfit} />}
    </View>
    <IllustratedSprite name="diningTable" width={140} height={70} style={{ position: 'absolute', bottom: -25, alignSelf: 'center' }} />
  </View>;
}
function Wall({ state, h, doIt }) {
  const photos = printsOf(state);
  return <>
    <FieldCard title="Trophy shelf" tone="paper" pad={12}>
      <PixelText size="small">Pick a keepsake to display above the downstairs television.</PixelText>
      {trophyList(state).map((t) => <Row key={t.id} icon={<Cup size={32} color={t.color} />} label={t.name} note={t.note}>
        <PixelButton label={t.id === h.trophy ? 'Shown' : 'Show'} tone="plain" size="small" disabled={t.id === h.trophy}
          onPress={() => doIt('TROPHY', { id: t.id })} />
      </Row>)}
    </FieldCard>
    <FieldCard title="Your photographs" tone="paper" pad={12}>
      <PixelText size="small">Take a photo at a trail overlook or share a dish. A new picture of the same occasion replaces the previous one.</PixelText>
      {photos.map((p) => <View key={p.id} style={styles.rule}>
        <PixelText size="label">{p.title}</PixelText>
        <PixelText size="tiny">{p.dayKey} · {p.season} · {p.period}</PixelText>
        <View style={styles.shelf}>
          {p.routeId ? <TrailPhotograph photo={p} height={156} /> : <SupperPhoto photo={p} />}
        </View>
        <PixelButton label={p.id === h.photo ? 'Take down' : 'Hang this print'} tone={p.id === h.photo ? 'plain' : 'gold'}
          size="small" onPress={() => doIt('FRAME', { id: p.id === h.photo ? null : p.id })} />
      </View>)}
    </FieldCard>
  </>;
}
const sections = { room: Workshop, garden: Garden, friends: Company, wall: Wall };
export default function HomesteadScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const { navigate, back, goBack } = useNav();
  const [tab, setTab] = useState(Object.keys(pages).includes(params.tab) ? params.tab : 'room');
  const h = homeOf(state);
  const Section = sections[tab];
  const doIt = (action, payload = {}) => {
    dispatch({ type: 'HOME_LIFE_' + action, payload });
    if (['SHARE', 'PICK', 'BUILD'].includes(action)) playSfx('heal');
  };
  const available = state.meta.sunkistChapter && state.meta.practice && state.meta.townTourDone;
  return <Screen maxWidth={550} style={styles.page}>
    <View style={styles.row}>
      <PixelText size="heading" color={tokens.accent} style={styles.fill}>My home</PixelText>
      <PixelText size="small">{state.credits} credits</PixelText>
    </View>
    {available ? <>
      <Pick labels={pages} active={tab} onPick={setTab} />
      <ScrollView key={tab} contentContainerStyle={styles.scroll}>
        <Section state={state} h={h} doIt={doIt} params={params} />
      </ScrollView>
    </> : <FieldCard caption="Finish Rowan’s walk around Sunkist Lane to start decorating." />}
    <View style={styles.options}>
      <PixelButton label={back.label} style={styles.tab} tone="plain" size="small" onPress={goBack} />
      {available && <PixelButton label="Wardrobe" style={styles.tab} tone="dark" size="small" onPress={() => navigate('wardrobe')} />}
      {available && back.to !== 'rest' && <PixelButton label="Go home" style={styles.tab} tone="gold" size="small" onPress={() => navigate('rest')} />}
    </View>
  </Screen>;
}
