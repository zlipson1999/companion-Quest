// A field notebook for the companion you selected. Nothing progresses on open.
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FieldCard, GrowthCeremony, PixelButton, PixelSprite, PixelText, Screen } from '../components';
import { useGame, useParty } from '../state';
import { canEvolve, evolveHint } from '../state/evolution';
import { evolveChecklist } from '../state/companionLife';
import { hallChallenge, HALL_BOUTS, completedTrails, pathOptions, rowanRematch } from '../state/combatReducer';
import { ARTS, PACES, PATHS, RANKS } from '../data/combatArts';
import { learnedMovesFor } from '../data/battleMoves';
import { getCreature } from '../data/creatures';
import { cue } from '../audio/livingSound';
import { playSfx } from '../audio';
import { tokens, space } from '../theme';
import { useNav } from './navContext';

const tabs = ['Mastery', 'Growth', 'Rowan'];
const row = { flexDirection: 'row', gap: 6, alignItems: 'center' };
const fill = { flex: 1, minWidth: 0 };

function Mastery({ member, memberIndex }) {
  const { dispatch } = useGame();
  const [count, setCount] = useState(10);
  const list = learnedMovesFor(member).sort((a, b) => b.skill.count - a.skill.count);
  const pace = PACES.find(([id]) => id === member.movePace) || PACES[0];
  return <>
    <FieldCard title="Choose your workout" pad={12}>
      <View style={row}>
        {PACES.map(([id, name]) => <PixelButton key={id} label={name} tone={id === pace[0] ? 'gold' : 'dark'}
          size="small" style={{ ...fill, paddingHorizontal: 1 }}
          onPress={() => dispatch({ type: 'COMBAT_PACE', payload: { memberIndex, pace: id } })} />)}
      </View>
      <PixelText size="small" style={{ marginTop: 8 }}>{pace[2]} Damage, mastery and trail progress stay the same.</PixelText>
    </FieldCard>
    <FieldCard tone="paper" title="Practice makes progress" pad={12}>
      <PixelText size="small">Every confirmed attack in an adventure battle earns one mark. Simulating a move in the practice ring earns none.</PixelText>
      {RANKS.map(([name, n, effect]) => <View key={name} style={{ ...row, marginTop: 8 }}>
        <PixelText size="small" style={{ width: 102, fontWeight: '700' }}>{name} · {n}</PixelText>
        <PixelText size="tiny" style={fill}>{effect}</PixelText>
      </View>)}
    </FieldCard>
    <FieldCard title="Your techniques" pad={12}>
      {list.slice(0, count).map((move) => <View key={move.id}
        style={{ paddingVertical: 9, borderBottomWidth: 1, borderColor: tokens.frameLight }}>
        <View style={row}>
          <PixelText size="label" style={fill}>{move.name}</PixelText>
          <PixelText size="tiny" color={ARTS[move.art][2]}>{move.skill.name} · {move.skill.count}{move.skill.next ? '/' + move.skill.next : ''}</PixelText>
        </View>
        <PixelText size="small" color={tokens.textOnDarkDim}>{move.art} · {ARTS[move.art][1]}</PixelText>
      </View>)}
      {count < list.length ? <PixelButton tone="dark" label="More techniques" onPress={() => setCount(count + 10)} /> : null}
    </FieldCard>
  </>;
}

function Growth({ member, memberIndex }) {
  const { dispatch } = useGame();
  const [pick, setPick] = useState(null);
  const [growing, setGrowing] = useState(false);
  const [message, setMessage] = useState('');
  const choices = pathOptions(member);
  const ready = canEvolve(member, member.creature, member.level);
  const skill = PATHS[member.growthPath];
  if (growing && pick) return <GrowthCeremony fromCreature={member.creature} toCreature={{...pick.form,growthPath:pick.move?pick.key:null}}
    checks={evolveChecklist(member, member.creature, member.level)} tint={pick.tint || tokens.accent}
    onDone={() => {
      dispatch({ type: 'COMBAT_EVOLVE', payload: { memberIndex, memberId: member.id, path: pick.key } });
      cue('cry', pick.form.id);
      setMessage(member.creature.name + ' grew into ' + pick.form.name + '!');
      setGrowing(false);
      setPick(null);
    }} />;
  return <>
    {message ? <FieldCard title={message} accent={tokens.accent} /> : null}
    <FieldCard title={evolveHint(member, member.creature, member.level)} tone="paper" pad={12}>
      {skill ? <PixelText size="small">{skill.name} · {skill.effect} {skill.move} has joined your rotation.</PixelText> : null}
      {choices.length > 1 ? <PixelText size="small">Choose one adult path. Workouts favor Force, rest and bond favor Guardian, and movement favors Runner. You can choose any of the three.</PixelText> : null}
      {choices.map((item) => <View key={item.key} style={{ borderTopWidth: 1, borderColor: tokens.sheetEdge, marginTop: 10, paddingTop: 10 }}>
        <View style={row}>
          <PixelSprite growthPath={item.move ? item.key : null} spriteKey={item.form.sprite} size={62} palette={item.form.palette} />
          <View style={fill}>
            <PixelText size="label">{item.form.name}{item.key !== 'rise' ? ' · ' + item.name : ''}</PixelText>
            {item.recommended ? <PixelText size="tiny" color={tokens.successOnPaper}>Fits your training</PixelText> : null}
            <PixelText size="small">{item.move ? item.move + ' · ' : ''}{item.effect}</PixelText>
          </View>
        </View>
        {ready && !pick ? <PixelButton label={'Choose ' + item.name} size="small" tone="gold"
          style={{ marginTop: 6 }} onPress={() => setPick(item)} /> : null}
      </View>)}
      {pick ? <View style={{ gap: 7, marginTop: 12 }}>
        <PixelText size="small">Grow into {pick.form.name}{pick.move ? ' on the ' + pick.name + ' path' : ''}? This change is permanent.</PixelText>
        <View style={row}>
          <PixelButton label="Later" tone="plain" size="small" style={fill} onPress={() => setPick(null)} />
          <PixelButton label="Evolve" tone="gold" size="small" style={fill}
            onPress={() => { playSfx('evolve'); cue('grow'); setGrowing(true); }} />
        </View>
      </View> : null}
    </FieldCard>
    <FieldCard title="Growth journal" pad={12}>
      {member.growthRecord?.length ? member.growthRecord.map((stamp) => <PixelText size="small" key={stamp.memberId}>
        {stamp.from} → {stamp.to} · {PATHS[stamp.path]?.name || 'First evolution'}
      </PixelText>) : <PixelText size="small">Your first transformation will be recorded here.</PixelText>}
      {(member.memories || []).slice(-5).reverse().map((m) => <PixelText key={m.id} size="small" color={tokens.textOnDarkDim} style={{ marginTop: 8 }}>
        {m.title} · {m.detail}
      </PixelText>)}
    </FieldCard>
  </>;
}

function Rowan() {
  const { state } = useGame();
  const { toBattle } = useNav();
  const match = rowanRematch(state);
  const bout = hallChallenge(state);
  const count = state.meta.hallWins || 0;
  const wins = state.meta.rowanWins || 0;
  const need = wins ? 4 : 1;
  return <>
    <FieldCard title="Quest Fitness · Rowan’s challenge" pad={12}>
      <View style={row}>
        {(wins ? ['skywhorl', 'groveheart', 'monolithound'] : ['cairnhound']).map((id) =>
          <View key={id} style={{ alignItems: 'center', flex: 1 }}>
            <PixelSprite spriteKey={id} size={70} palette={getCreature(id).palette} bob />
            <PixelText size="small">{id === 'cairnhound' ? 'Shale' : id === 'monolithound' ? 'Cairn' : getCreature(id).name}</PixelText>
          </View>)}
      </View>
    </FieldCard>
    <FieldCard tone="paper" title={count===HALL_BOUTS.length ? 'League champions' : wins === 2 ? 'Gym champions' : wins ? 'The final three' : 'A second chance'}>
      <PixelText size="body">{count===HALL_BOUTS.length ? 'The last carving is yours. Rowan saved you a seat on the bench where he and Shale waited that first morning.' : wins === 2 ? 'You defeated Rowan’s entire team in the gym where your adventure began. He keeps a record of that match beside your first one.'
        : wins ? 'Shale has grown into Cairn. Take on all three in order. You may switch companions between attacks. Your Resolve carries over.'
          : 'The first time, Shale barely moved. This time, you can win. Bring your entire rotation to the same gym.'}</PixelText>
      {wins < 2 ? <PixelText size="small" style={{ marginVertical: 12 }}>
        {state.meta.townTourDone ? 'Trails cleared · ' + completedTrails(state) + ' of ' + need + ' required' : 'Finish your first town tour first.'}
      </PixelText> : null}
      {match ? <PixelButton tone="gold" label="Begin gym match" onPress={() => toBattle(match)} /> : null}
    </FieldCard>
    <FieldCard title="League Hall · The cedar shield" pad={12}>
      <PixelText size="small" style={{marginBottom:10}}>{count===HALL_BOUTS.length ? 'Every name is carved into the shield. Look for Rowan on his rounds.' :
        wins===2 ? completedTrails(state)+' trail pins · Earn the next carving in order.' : 'Beat Rowan’s final three to enter these matches.'}</PixelText>
      {HALL_BOUTS.map(({path,trainer,pins,level},i)=><View key={trainer} style={[row,{marginVertical:4}]}>
        <PixelSprite spriteKey="monolithound" growthPath={path} size={64} palette={getCreature('monolithound').palette} />
        <View style={fill}>
          <PixelText size="label">{trainer} · {path ? PATHS[path].hound : 'Cairn'}</PixelText>
          <PixelText size="small">Lv {level} · {pins} pins{count>i?' · Won':''}</PixelText>
          {path?<PixelText size="tiny">{PATHS[path].move}</PixelText>:null}
        </View>
      </View>)}
      {bout ? <PixelButton label={'Challenge '+bout.trainer} tone="gold" onPress={()=>toBattle(bout)} /> : null}
    </FieldCard>
  </>;
}

export default function LegacyScreen({ params = {} }) {
  const { goBack } = useNav();
  const { members, activeIndex } = useParty();
  const index = members[params.memberIndex] ? params.memberIndex : activeIndex;
  const member = members[index];
  const [tab, setTab] = useState(tabs.includes(params.tab) ? params.tab : tabs[0]);
  return <Screen maxWidth={560} style={{ gap: 10, padding: space.md }}>
    <View style={row}>
      <PixelText size="heading" color={tokens.accent} style={fill}>{member?.creature.name || 'Partner'} · Legacy</PixelText>
      <PixelButton tone="plain" label="Back" size="small" onPress={goBack} />
    </View>
    <View style={row}>
      {tabs.map((t) => <PixelButton key={t} tone={tab === t ? 'gold' : 'dark'} label={t}
        size="small" style={{ ...fill, paddingHorizontal: 2 }} onPress={() => setTab(t)} />)}
    </View>
    <ScrollView key={tab} contentContainerStyle={{ gap: 12 }}>
      {!member ? <FieldCard title="Meet Coach Maple to find a companion." /> :
        tab === 'Mastery' ? <Mastery member={member} memberIndex={index} /> :
          tab === 'Growth' ? <Growth member={member} memberIndex={index} /> : <Rowan />}
    </ScrollView>
  </Screen>;
}
