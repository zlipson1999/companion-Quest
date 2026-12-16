import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { FieldCard, PixelButton, PixelSprite, PixelText, Screen, TrailAction } from '../components';
import { playSfx } from '../audio';
import DiscoveryLandscape, {hasLandscape} from '../components/DiscoveryLandscape';
import FieldRoom from '../components/FieldRoom';
import { TrailPhotograph, Waymark } from '../components/WildernessArt';
import { tokens, space } from '../theme';
import { useGame, useCompanion, useParty } from '../state';
import { expeditionBattle, survey, trailPhoto } from '../state/wildernessReducer';
import { clockLabel } from '../state/livingClock';
import { getCreature } from '../data/creatures';
import { formatMiles } from '../data/route';
import { getItem } from '../data/items';
import { priceOf } from '../data/shop';
import { useNav } from './navContext';
import { cue } from '../audio/livingSound';
import useReducedMotion from '../state/useReducedMotion';

const stack = { gap: 9 };
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 };
const fill = { flex: 1, minWidth: 0 };
const slim = { ...fill, paddingHorizontal: 4 };

function Fishing({ view, act }) {
  const [phase, setPhase] = useState(0);
  const reduce = useReducedMotion();
  const [patient, setPatient] = useState(reduce);
  const caught = view.today('fish');
  useEffect(() => {
    if (patient || caught || phase === 0 || phase > 3) return undefined;
    const timer = setTimeout(() => setPhase(phase + 1), phase === 3 ? 3000 : 960);
    return () => clearTimeout(timer);
  }, [phase, patient, caught]);
  if (caught) return <PixelText size="body">You caught a {view.notes.catch}. The pool will settle by tomorrow.</PixelText>;
  const status = ['Cast off the bank', 'First ripple…', 'A second ripple…', 'A bite! Reel now', 'It slipped away. Cast again.'][phase];
  return <View style={stack}>
    <View style={{ backgroundColor: '#235365', padding: 10, borderRadius: 6, alignItems: 'center' }}>
      <DiscoveryLandscape route={view.route} site="fish" phase={phase}/>
      <PixelText accessibilityLiveRegion="polite" size="label" color={phase === 3 ? '#ffdf78' : '#f4f5e6'}>{status}</PixelText>
    </View>
    <PixelButton size="small" tone={phase === 3 ? 'gold' : 'primary'} disabled={!patient && [1, 2].includes(phase)}
      label={phase === 3 ? 'Reel in' : phase === 0 || phase === 4 ? 'Cast line' : patient ? 'Follow ripple' : 'Watch the water'}
      onPress={() => {
        cue('water');
        if (phase === 3) act('catch', view.fish);
        setPhase(phase === 4 || phase === 3 ? 1 : phase + 1);
      }} />
    <PixelButton size="small" tone="plain" label={patient ? 'Switch to timed fishing' : 'Switch to untimed fishing'}
      onPress={() => { setPhase(0); setPatient(!patient); }} />
    <PixelText size="small">Night, rain and snow bring different fish. Keep one per day at this pool.</PixelText>
  </View>;
}

function Puzzle({ stop, view, act }) {
  const [attempt, setAttempt] = useState([]);
  const [wrong, setWrong] = useState(false);
  if (stop.id === 'cave') return view.notes.cave ? <PixelText>Spring found. Look for unusual tracks at the hide.</PixelText> :
    <View style={stack}>
      <PixelText size="small">Find the spring. Listen for a sound that keeps going when you stop.</PixelText>
      {['Left', 'Middle', 'Right'].map((side, i) => <TrailAction key={side} tone="paper" label={side + ' passage'}
        sublabel={i === view.tunnel ? 'A steady patter beyond the bend' : i === 0 ? 'A quick echo at your heels' : 'A scuff each time you step'}
        onPress={() => { if (i !== view.tunnel) { setWrong(true); return; } cue('water'); act('search', i); }} />)}
      {wrong ? <PixelText size="small">A dead end. You hear your own footsteps.</PixelText> : null}
    </View>;
  return view.notes.ruins ? <PixelText>Carvings copied. You recovered the Bond Charm.</PixelText> :
    <View style={stack}>
      <PixelText size="small">Read the carving from left to right. Touch the discs in that order.</PixelText>
      <PixelText align="center" size="heading">{view.runes.join(' › ')}</PixelText>
      <View style={row}>{['Wave', 'Leaf', 'Sun'].map((r) => <PixelButton key={r} size="small" tone="dark" style={slim} label={r}
        onPress={() => {
          const next = [...attempt, r];
          if (view.runes[attempt.length] !== r) { setWrong(true); setAttempt([]); return; }
          setWrong(false);
          if (next.length === view.runes.length) act('decipher', next.join('/'));
          else setAttempt(next);
        }} />)}</View>
      <PixelText size="small">{wrong ? 'The discs reset. Try again.' : attempt.length + ' of 3 discs alight.'}</PixelText>
    </View>;
}

function Site({ stop, view, act, open, challenge, photo, credits, enter }) {
  const { notes, trainer, guest, buddy, stock, kit } = view;
  const button = (label, job, done) => done ? <PixelText>{done}</PixelText> :
    <PixelButton tone="gold" label={label} onPress={() => act(job)} />;
  let content;
  switch (stop.id) {
    case 'tent':
      content = button('Repair the ridge pole', 'mend', notes.tent && 'Shelter repaired. Your rest here now restores all Resolve.');
      break;
    case 'tree':
      content = button('Move branches together', 'clear', notes.tree && 'Blaze revealed. Look for the signpost at the shortcut.');
      break;
    case 'fish':
      content = <Fishing view={view} act={act} />;
      break;
    case 'market':
      content = <View style={stack}>
        <PixelText size="label">Your wallet · {credits} credits</PixelText>
        {stock.map((id) => <TrailAction tone="paper" key={id} label={'Buy ' + getItem(id).name + ' · ' + priceOf(id) + ' credits'}
          sublabel={getItem(id).description} disabled={credits < priceOf(id)} onPress={() => act('buy', id)} />)}
      </View>;
      break;
    case 'pass':
      content = notes.pass ? <PixelButton label="Take the side path" onPress={() => open('habitat')} />
        : !notes.tree ? <PixelButton label="Check the fallen tree" onPress={() => open('tree')} />
          : button('Follow the white blaze', 'cut');
      break;
    case 'cave':
    case 'ruins':
      content = <View style={stack}>
        <PixelButton tone="gold" label={stop.id==='cave'?'Enter the cave':'Walk the ruins'} onPress={enter}/>
        <PixelText size="tiny">For a text-only route, solve the same puzzle here.</PixelText>
        <Puzzle key={stop.id} stop={stop} view={view} act={act} />
      </View>;
      break;
    case 'vista':
      content = <View style={stack}>
        <TrailPhotograph photo={photo} />
        <PixelButton label={notes.photo ? 'Replace portrait' : 'Save trail portrait'} tone="gold" onPress={() => act('photograph')} />
      </View>;
      break;
    case 'trainer':
    case 'habitat': {
      const wild = stop.id === 'habitat';
      const visitor = getCreature(wild ? guest : buddy);
      const battle = expeditionBattle(view, stop.id);
      content = visitor ? <View style={stack}>
        <View style={row}>
          <PixelSprite spriteKey={visitor.sprite} size={72} bob />
          <PixelText size="label" style={fill}>{wild ? visitor.name + ' is nearby' : trainer + ' and ' + visitor.name}</PixelText>
        </View>
        <PixelText size="small">{view.today(stop.id) ? 'They have moved on for today. Come back tomorrow.'
          : wild ? 'Bring a Kinship Knot if you want to invite them to join you.' : 'A friendly challenge. This spar uses your current team and supplies.'}</PixelText>
        {battle ? <PixelButton label={wild ? 'Approach ' + visitor.name : 'Challenge ' + trainer} tone="gold"
          onPress={() => challenge(stop.id, battle)} /> : null}
      </View> : <PixelText>The hide is quiet. Come back at a different hour or after another walk.</PixelText>;
      break;
    }
    default: return null;
  }
  return <FieldCard tone="paper" pad={14}>
    <View style={stack}>
      <View style={row}>{!hasLandscape(stop.id) && <Waymark id={stop.id} kit={kit} />}
        <View style={fill}><PixelText size="heading">{stop.title}</PixelText>
          <PixelText size="tiny" color={tokens.successOnPaper}>{stop.shortcut ? 'Reached by side path' : formatMiles(stop.miles)}</PixelText></View>
      </View>
      <PixelText size="small">{stop.hint}</PixelText>
      {stop.id !== 'fish' || view.today('fish') ? <DiscoveryLandscape route={view.route} site={stop.id} /> : null}
      {content}
      <PixelButton tone="plain" size="small" label="All discoveries" onPress={() => open('Discoveries')} />
    </View>
  </FieldCard>;
}

function Camp({ state, dispatch, view, act, companion, party, photo, rowan }) {
  const [exchange, setExchange] = useState(0);
  const { berries, fillets, notes, today } = view;
  const full = companion.hp >= companion.maxHp;
  return <>
    <FieldCard pad={6}>
      <TrailPhotograph photo={photo} camp rowan={rowan} grown={state.meta.rowanWins===2} />
      <View style={[row, { padding: 7 }]}>
        <PixelText size="small" color={tokens.accent} style={fill}>{companion.creature.name} · {companion.hp}/{companion.maxHp} Resolve</PixelText>
        <PixelText size="small">{companion.bond} bond</PixelText>
      </View>
    </FieldCard>
    {rowan ? <FieldCard title={state.meta.rowanWins===2?'Rowan & Cairn':'Rowan & Shale'} tone="paper" pad={13}>
      <View style={stack}>
        <PixelText size="small">{[
          'Saved you a seat! Shale carried the mugs all the way up here. He only dropped them twice.',
          'See those ripples? When we first walked this trail, I kept chasing the big splashes. Shale just watched the little ones.',
          'Give that fishing pool a try with ' + companion.creature.name + '. You’ll hear a lot more once you slow down.',
        ][exchange].replaceAll('Shale',state.meta.rowanWins===2?'Cairn':'Shale')}</PixelText>
        <PixelButton size="small" label={exchange === 2 ? 'Share tea and say goodbye' : 'Hear more'}
          onPress={() => { if (exchange === 2) dispatch({ type: 'LANE_HIKE_DONE' }); else setExchange(exchange + 1); }} />
      </View>
    </FieldCard> : null}
    <FieldCard title="Around the firepit" tone="paper" pad={12}>
      <View style={stack}>
        <View style={row}>
          <PixelButton size="small" style={slim} tone="primary" disabled={today('care')} onPress={() => act('care')}
            label={today('care') ? 'Coat brushed' : 'Brush coat · +3 bond'} />
          <PixelButton size="small" style={slim} tone="dark" disabled={full || today('rest')} onPress={() => act('rest')}
            label={today('rest') ? 'Rested today' : full ? 'Full Resolve' : notes.tent ? 'Rest to full' : 'Rest · +15'} />
        </View>
        <PixelText size="small">{berries} berries · {fillets} fillets</PixelText>
        <TrailAction tone="paper" disabled={today('forage')} label={today('forage') ? 'Gathered today' : 'Gather berries'}
          sublabel="Once a day on each trail. More in summer." onPress={() => act('forage')} />
        <TrailAction tone="paper" disabled={berries < 2} label="Bake a berry bar"
          sublabel="2 berries · Pack an Energy Bar" onPress={() => act('bake')} />
        <TrailAction tone="paper" disabled={!berries || !fillets} label="Cook a berry glaze"
          sublabel="1 fillet + 1 berry · Up to 40 Resolve and 6 bond" onPress={() => act('stew')} />
      </View>
    </FieldCard>
    <FieldCard title="Choose your trail lead" pad={12}>
      <View style={stack}>{party.members.map((m, i) => <TrailAction key={i} tone="paper" selected={state.activeIndex === i}
        label={m.creature.name + ' · Lv. ' + m.level} sublabel={m.hp + '/' + m.maxHp + ' Resolve'} disabled={m.hp <= 0}
        onPress={() => dispatch({ type: 'SWAP_ACTIVE', payload: { index: i } })} />)}</View>
    </FieldCard>
  </>;
}

export default function TrailCampScreen({ params = {}, onClose, onChallenge }) {
  const { state, dispatch } = useGame();
  const companion = useCompanion();
  const party = useParty();
  const { goBack, toBattle } = useNav();
  const [room, setRoom] = useState(null);
  const [page, setPage] = useState(params.site || 'Camp');
  const [last, setLast] = useState(null);
  const first = useRef(state.meta.wilderness?.receipt);
  const pending = useRef(false);
  if (!state.meta.sunkistChapter || !companion) return <Screen style={{ padding: space.md }}>
    <PixelText>Meet your companion at Quest Fitness before making camp.</PixelText>
    <PixelButton label="Back" onPress={onClose || goBack} />
  </Screen>;
  const view = survey(state);
  const { route, stops, clock } = view;
  const site = stops.find((s) => s.id === page && s.reached);
  const photo = trailPhoto(state, route, clock);
  const saved = state.meta.wilderness;
  const rowan = state.meta.lane?.hike === 'invited' && route.id === state.trails.activeId;
  const photos = Object.values(saved?.routes || {}).map((s) => s.photo).filter(Boolean);
  const open = (name) => { setPage(name); setLast(null); cue('page'); };
  const act = (job, value) => {
    first.current = saved?.receipt;
    setLast(job);
    dispatch({ type: 'WILD_LIFE_DO', payload: { routeId: route.id, job, value } });
    if (job === 'care') cue('cry', companion.id);
  };
  const challenge = (id, battle) => {
    if (pending.current) return;
    pending.current = true;
    act(id, battle.creatureId);
    (onChallenge || toBattle)(battle);
  };
  if(room && page==='Camp')return <FieldRoom type={room} view={view} rehearsal leave={()=>setRoom(null)}/>;
  if(room && site?.id===room) return <FieldRoom type={room} view={view} act={act} leave={()=>setRoom(null)}/>;
  const receipt = saved?.receipt;
  return <Screen maxWidth={650} style={{ padding: space.md, gap: 9 }}>
    <View style={row}>
      <View style={fill}>
        <PixelText size="heading" color={tokens.accent}>{route.name}</PixelText>
        <PixelText size="tiny">{clockLabel(clock)} · {clock.season} · {clock.weather}</PixelText>
      </View>
      <PixelButton label={onClose ? 'Resume trail' : 'Back'} tone="plain" size="small" onPress={onClose || goBack} />
    </View>
    <View style={row}>
      {['Camp', 'Discoveries', 'Album'].map((name) => <PixelButton key={name} label={name} size="small"
        style={{ ...slim, flex: name === 'Discoveries' ? 1.45 : 1 }} tone={(site ? 'Discoveries' : page) === name ? 'gold' : 'dark'}
        onPress={() => open(name)} />)}
    </View>
    {receipt && receipt !== first.current && receipt.job === last && receipt.routeId === route.id ?
      <View accessibilityLiveRegion="polite" style={{ backgroundColor: '#285040', padding: 10, borderRadius: 3 }}>
        <PixelText size="small" color="#fff6ce">{receipt.text}</PixelText>
      </View> : null}
    <ScrollView key={page} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
      {page === 'Camp' ? <FieldCard title="Practice the trail puzzles" tone="paper">
        <PixelText size="small" style={{marginBottom:8}}>Try the paths with your partner. Only discoveries on your walk count toward rewards.</PixelText>
        <View style={row}>{['cave','ruins'].map(id=><PixelButton key={id} label={id==='cave'?'Cave':'Ruins'}
          tone="dark" style={slim} size="small" onPress={()=>setRoom(id)}/>)}</View>
      </FieldCard>:null}
      {page === 'Camp' ? <Camp {...{ state, dispatch, view, act, companion, party, photo, rowan }} />
        : site ? <Site enter={()=>setRoom(site.id)} stop={site} view={view} photo={photo} open={open} act={act} challenge={challenge} credits={state.credits} />
          : page === 'Album' ? <>
            <FieldCard tone="paper" title="Field collection">
              <PixelText size="small">{saved?.species?.length ? saved.species.join(' · ') : 'Cast at fishing pools to catalogue fish.'}</PixelText>
              <PixelText size="small" style={{ marginTop: 8 }}>Ruin rubbings · {Object.values(saved?.routes || {}).filter((s) => s.ruins).length}</PixelText>
            </FieldCard>
            {!photos.length ? <PixelText>Take your first portrait at a scenic overlook.</PixelText> : photos.map((p) =>
              <FieldCard pad={6} key={p.routeId}>
                <TrailPhotograph photo={p} />
                <PixelText size="small" style={{ padding: 8 }}>{p.title} · {p.dayKey} · {p.season} · {p.period}</PixelText>
              </FieldCard>)}
          </> : <>
            <PixelText size="small">{stops.filter((s) => s.reached).length} of {stops.length} places reached. Revisit a marked stop at any time.</PixelText>
            {stops.map((s) => <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.title} disabled={!s.reached}
              accessibilityState={{ disabled: !s.reached }} onPress={() => {playSfx('cursor');open(s.id);}}>
              <FieldCard tone={s.reached ? 'paper' : 'ink'} pad={10}>
                <View style={row}>
                  <Waymark id={s.id} kit={view.kit} route={view.route} />
                  <View style={fill}>
                    <PixelText size="label">{s.title}</PixelText>
                    <PixelText size="tiny">{s.shortcut ? 'Side path' : formatMiles(s.miles)} · {s.reached ? 'Explore' : 'Keep walking'}</PixelText>
                  </View>
                </View>
              </FieldCard>
            </Pressable>)}
          </>}
    </ScrollView>
  </Screen>;
}
