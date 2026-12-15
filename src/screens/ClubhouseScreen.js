import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { Screen, WorldScreen, PixelText, PixelSprite, PixelButton, TrailAction, FieldCard } from '../components';
import StationPanel from '../components/StationPanel';
import { useGame, useCompanion } from '../state';
import { useNav } from './navContext';
import { tokens, space } from '../theme';
import { cue } from '../audio/livingSound';
import { isWalkable, tileAt } from '../data/maps';
import { getMovement } from '../data/movements';
import { getCreature } from '../data/creatures';
import { CLUB_GEAR, CLUB_ROOMS, CLUB_TRAINERS, STATIONS, studioMap } from '../data/clubLife';
import { clubStatus, cupPattern, cupScore, weekOptions, DEFAULT_WEEK, CUP_SIGNS } from '../state/clubReducer';
import { unitLabel, formatSet } from '../modules/forge/weight';

// Fixed label surface inside the card has its own contrast pair.
const signInk = tokens.textOnPaper;
const tabs = ['Maple', 'Week', 'Arena', 'Gear', 'Rooms'];
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const row = { flexDirection: 'row', alignItems: 'center', gap: 6 };
const fill = { flex: 1, minWidth: 0 };
const inset = { marginTop: 9 };

function Button({ label, onPress, gold, disabled }) {
  return <PixelButton label={label} onPress={onPress} disabled={disabled}
    size="small" tone={gold ? 'gold' : 'dark'} style={{ ...fill, paddingHorizontal: 2 }} />;
}

function Maple({ status, open }) {
  const { state, dispatch } = useGame();
  const { navigate } = useNav();
  return <>
    <FieldCard title="Coach Maple’s challenge card" tone="paper" pad={14}>
      <PixelText size="small">“Some weeks it’s the first set. Some weeks it’s coming back. Bring me your card for a stamp.”</PixelText>
      <PixelText size="tiny" style={inset}>Each new gym move earns 1 reputation point. Each stamp earns 2. Open the Rooms and Gear tabs to see what you’ve unlocked.</PixelText>
    </FieldCard>
    {status.challenges.map((q, i) => <FieldCard key={q.id} title={q.label} pad={13}>
      <PixelText size="small">{q.hint}</PixelText>
      <View style={{ ...row, ...inset }}>
        <PixelText size="label" color={tokens.accent} style={fill}>{q.claimed ? 'Stamped ✓' : Math.min(q.target, q.done) + ' / ' + q.target}</PixelText>
        {q.claimed ? null : q.done >= q.target
          ? <Button label="Stamp card" gold onPress={() => dispatch({ type: 'CLUB_STAMP', payload: { id: q.id } })} />
          : <Button label={['Learn moves', 'Plan week', 'Play Cup'][i]} onPress={() => i === 0 ? navigate('moveLearner') : open(i === 1 ? 'Week' : 'Arena')} />}
      </View>
    </FieldCard>)}
    {!state.meta.mapleSessionDone && state.meta.homeTourDone ? <TrailAction label="Maple’s first session" tone="accent" onPress={() => navigate('mapleSession')} /> : null}
    <TrailAction label="Talk to Coach Maple" onPress={() => navigate('coach')} />
  </>;
}

function Week({ status }) {
  const { state, dispatch } = useGame();
  const { navigate } = useNav();
  const [editing, edit] = useState(null);
  const schedule = status.club.schedule || DEFAULT_WEEK;
  const options = weekOptions(state);
  const records = Object.entries(state.modules?.forge?.records || {}).filter(([id]) => getMovement(id))
    .sort((a, b) => String(b[1].date).localeCompare(String(a[1].date)));
  const launch = (id) => {
    if (id === 'forge') navigate('forge');
    else if (id.startsWith('plan-')) navigate('forge', { resume: { planId: id.slice(5) } });
    else navigate('workout', { workoutId: id });
  };
  if (editing != null) return <>
    <FieldCard title={'Every ' + days[editing]} pad={12}>
      <PixelText size="small">Choose a session or a rest day. Your plan repeats each week.</PixelText>
      <PixelButton label="Cancel" size="small" tone="dark" style={inset} onPress={() => edit(null)} />
    </FieldCard>
    {options.map((o) => <TrailAction key={o.id} label={o.name} selected={o.id === schedule[editing]}
      tone="paper" sublabel={o.minutes ? o.minutes + ' min · ' + o.intensity : undefined}
      onPress={() => { dispatch({ type: 'CLUB_PLAN', payload: { day: editing, id: o.id } }); edit(null); }} />)}
  </>;
  return <>
    <FieldCard title="Weekly training plan" tone="paper" pad={12}>
      <PixelText size="small">Repeats every Monday. Counts show all sessions logged each day.</PixelText>
      {status.days.map((day, i) => {
        const plan = options.find((o) => o.id === schedule[i]);
        const count = day.workouts + day.sessions + day.cardioSessions;
        return <View key={day.date} style={{ ...row, paddingVertical: 8, borderBottomWidth: 1, borderColor: tokens.sheetEdge }}>
          <View style={{ width: 42 }}>
            <PixelText size="label">{days[i]}</PixelText>
            {day.date === status.day ? <PixelText size="tiny">Today</PixelText> : null}
          </View>
          <View style={fill}>
            <PixelText size="small">{plan?.name || 'Plan removed'}</PixelText>
            {count ? <PixelText size="tiny" color={tokens.successOnPaper}>{count} logged</PixelText> : null}
          </View>
          {plan && plan.id !== 'rest' ? <PixelButton size="small" tone="gold" label="Start" onPress={() => launch(plan.id)} style={{ paddingHorizontal: 7 }} /> : null}
          <PixelButton size="small" tone="plain" label="Edit" onPress={() => edit(i)} style={{ paddingHorizontal: 6 }} />
        </View>;
      })}
    </FieldCard>
    <TrailAction label="Compare this week with last week" onPress={() => navigate('week')} />
    <FieldCard title="Personal records" pad={12}>
      {records.length ? records.map(([id, record]) => <View key={id} style={{ ...row, marginVertical: 6 }}>
        <View style={fill}>
          <PixelText size="small">{getMovement(id).name}</PixelText>
          <PixelText size="tiny" color={tokens.textOnDarkDim}>{record.date}</PixelText>
        </View>
        <PixelText size="small" color={tokens.accent}>{formatSet(record, getMovement(id), unitLabel(state.settings))}</PixelText>
      </View>) : <PixelText size="small">Log your first set at a station or in the Forge.</PixelText>}
    </FieldCard>
    <TrailAction label="Build a plan in the Forge" onPress={() => navigate('forge')} />
  </>;
}

const colors = ['#a7d9a4', '#f9c766', '#99d8ef', '#d6b9c6'];

function Cup({ status, hint }) {
  const { dispatch } = useGame();
  const [rounds, submit] = useState([]);
  const [answer, setAnswer] = useState([]);
  const [phase, setPhase] = useState('welcome');
  const target = cupPattern(status.month, rounds.length);
  const finish = () => {
    const played = [...rounds, answer];
    submit(played);
    setAnswer([]);
    if (played.length === 3) {
      dispatch({ type: 'CLUB_CUP', payload: { month: status.month, rounds: played } });
      setPhase('done');
    } else setPhase('show');
  };
  const points = cupScore(status.month, rounds);
  const board = CLUB_TRAINERS.map((t, i) => [t.name, 7 + i * 2]);
  if (status.score != null) board.push(['You', status.score]);
  board.sort((a, b) => b[1] - a[1]);
  return <FieldCard title={'Maple Cup · ' + status.month} pad={13}>
    {phase === 'welcome' || phase === 'done' ? <>
      <PixelText size="small">Remember the signs. Repeat them in order to beat the gym regulars in three rounds. Your best score counts until next month.</PixelText>
      {phase === 'done' ? <PixelText size="label" color={tokens.accent} style={inset}>{points} / 12 · {points >= 11 ? 'Top of the board!' : points >= 8 ? 'Maple’s stamp earned!' : 'Try another run.'}</PixelText> : null}
      <View style={{ marginVertical: 10 }}>
        {board.map(([name, score]) => <View key={name} style={{ ...row, paddingVertical: 3 }}>
          <PixelText style={fill} size="small" color={name === 'You' ? tokens.accent : undefined}>{name}</PixelText>
          <PixelText size="small">{score} / 12</PixelText>
        </View>)}
      </View>
      <PixelButton tone="gold" size="small" label={phase === 'done' ? 'Try again' : 'Start memory relay'}
        onPress={() => { submit([]); setAnswer([]); setPhase('show'); }} />
    </> : <>
      <PixelText size="small">Round {rounds.length + 1} of 3 · {phase === 'show' ? 'Remember this order' : 'Repeat the pattern'}</PixelText>
      <View style={{ ...row, marginVertical: 16 }}>
        {target.map((id, i) => {
          const sign = phase === 'show' ? id : answer[i];
          return <View key={i} style={{ ...fill, paddingVertical: 10, borderRadius: 5, backgroundColor: colors[sign] || tokens.sheet }}>
            <PixelText color={signInk} size="small" align="center">{CUP_SIGNS[sign] || '–'}</PixelText>
          </View>;
        })}
      </View>
      {phase === 'show' ? <PixelButton label="Hide signs" tone="gold" size="small" onPress={() => setPhase('answer')} /> : <>
        {hint ? <PixelText size="small" color={tokens.accent}>Visor · First sign was {CUP_SIGNS[target[0]]}.</PixelText> : null}
        <View style={row}>
          {CUP_SIGNS.map((s, i) => <Button key={s} label={s} disabled={answer.length >= target.length} onPress={() => {
            cue('equipment', s);
            setAnswer([...answer, i]);
          }} />)}
        </View>
        <View style={{ ...row, ...inset }}>
          <Button label="Undo" disabled={!answer.length} onPress={() => setAnswer(answer.slice(0, -1))} />
          <Button label="Submit" gold disabled={answer.length !== target.length} onPress={finish} />
        </View>
      </>}
    </>}
  </FieldCard>;
}

function Arena({ status, trainer, member }) {
  const { toBattle, navigate } = useNav();
  const people = [...CLUB_TRAINERS].sort((a, b) => Number(b.id === trainer) - Number(a.id === trainer));
  const spar = (t) => toBattle({ targetId: t.buddy, trainer: t.name, trainerBattle: true, trainerKit: t.kit,
    isCompanion: false, hp: t.hp, xp: 18, bond: 5, from: 'gym', stageTone: 'hall' });
  const cup = <Cup key={status.month} status={status} hint={member.trainingGear === 'lens'} />;
  return <>
    {!trainer ? cup : null}
    {people.map((t) => {
      const buddy = getCreature(t.buddy);
      return <FieldCard tone="paper" key={t.id} pad={12}>
        <View style={row}>
          <PixelSprite spriteKey={buddy.sprite} palette={buddy.palette} size={62} bob />
          <View style={fill}>
            <PixelText size="label">{t.name} &amp; {buddy.name}</PixelText>
            <PixelText size="small">{t.line}</PixelText>
          </View>
        </View>
        <PixelButton tone="gold" label={'Friendly battle · ' + t.hp + ' resolve'} size="small" style={inset} onPress={() => spar(t)} />
      </FieldCard>;
    })}
    <TrailAction label="Rowan’s challenge" sublabel="Return to the ring after your first trail pin" onPress={() => navigate('legacy', { tab: 'Rowan' })} />
    {trainer ? cup : null}
  </>;
}

function Gear({ status, member }) {
  const { dispatch } = useGame();
  const { navigate } = useNav();
  return <>
    <View style={row}>
      <Button label="Leather bag" onPress={() => navigate('bag')} />
      <Button label="Wardrobe" onPress={() => navigate('wardrobe')} />
    </View>
    <FieldCard tone="paper" pad={12}>
      <View style={row}>
        <PixelSprite growthPath={member.growthPath} spriteKey={member.creature.sprite} palette={member.creature.palette} size={68} bob />
        <View style={fill}>
          <PixelText size="label">{member.creature.name}</PixelText>
          <PixelText size="small">One training item per companion. Trail charms stay equipped.</PixelText>
        </View>
      </View>
    </FieldCard>
    {CLUB_GEAR.map((item) => {
      const equipped = member.trainingGear === item.id;
      return <TrailAction key={item.id} tone={equipped ? 'accent' : 'quiet'} selected={equipped}
        label={item.name + (equipped ? ' · Remove' : status.rank < item.rank ? ' · ' + item.rank + ' reputation' : ' · Equip')}
        disabled={status.rank < item.rank} sublabel={item.detail}
        onPress={() => dispatch({ type: 'CLUB_EQUIP', payload: { id: equipped ? null : item.id } })} />;
    })}
    <TrailAction label="Switch partners" onPress={() => navigate('party')} />
  </>;
}

function TrainingRoom({ room, exit }) {
  const map = useMemo(() => studioMap(room), [room]);
  const [player, place] = useState({ ...map.spawn, facing: 'up' });
  const [station, choose] = useState(null);
  const [active, train] = useState(false);
  const move = (dir) => {
    if (station) return false;
    const x = player.x + Number(dir === 'right') - Number(dir === 'left');
    const y = player.y + Number(dir === 'down') - Number(dir === 'up');
    const code = tileAt(map, x, y);
    if (code === 'X') { exit(); return false; }
    if (!isWalkable(map, x, y)) {
      place({ ...player, facing: dir });
      if (STATIONS[code]) { cue('equipment', code); choose(code); }
      return false;
    }
    place({ x, y, facing: dir });
    return true;
  };
  return <WorldScreen map={map} place={room.name} player={active ? { ...player, pose: 'exercise' } : player}
    objective="Use a station or leave through the south door." onMove={move}
    menu={station ? [] : [{ label: 'Return to Clubhouse', value: 'exit' }]} onSelect={exit}
    showControl={!station} worldOverlay={station ? <StationPanel code={station} close={() => { choose(null); train(false); }} onActive={train} /> : null} />;
}

export default function ClubhouseScreen({ params = {} }) {
  const { state } = useGame();
  const member = useCompanion();
  const { goBack } = useNav();
  const status = clubStatus(state);
  const [tab, open] = useState(tabs.includes(params.tab) ? params.tab : tabs[0]);
  const [room, enter] = useState(null);
  const ready = !!(member && state.meta.sunkistChapter && state.meta.sparDone && state.meta.townTourDone);
  if (ready && room && status.rank >= room.rank) return <TrainingRoom room={room} exit={() => enter(null)} />;
  return <Screen maxWidth={570} style={{ gap: 10, padding: space.md }}>
    <View style={row}>
      <View style={fill}>
        <PixelText size="heading" color={tokens.accent}>Clubhouse</PixelText>
        <PixelText size="small">{status.title} · {status.rank} reputation</PixelText>
      </View>
      <PixelButton label="Back" size="small" tone="plain" onPress={goBack} />
    </View>
    {ready ? <>
      <View style={row}>
        {tabs.map((t) => <Button key={t} label={t} gold={t === tab} onPress={() => open(t)} />)}
      </View>
      <ScrollView key={tab} contentContainerStyle={{ gap: 10, paddingBottom: space.md }}>
        {tab === 'Maple' ? <Maple status={status} open={open} /> :
          tab === 'Week' ? <Week status={status} /> :
            tab === 'Arena' ? <Arena status={status} trainer={params.trainer} member={member} /> :
              tab === 'Gear' ? <Gear status={status} member={member} /> :
                CLUB_ROOMS.map((r) => <TrailAction key={r.id} tone={status.rank < r.rank ? 'paper' : 'accent'}
                  label={status.rank < r.rank ? r.name + ' · ' + r.rank + ' reputation' : 'Enter ' + r.name}
                  sublabel={r.detail} disabled={status.rank < r.rank} onPress={() => enter(r)} />)}
      </ScrollView>
    </> : <FieldCard title="Finish Rowan’s town tour to join the club." />}
  </Screen>;
}
