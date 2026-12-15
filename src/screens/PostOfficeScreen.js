import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Screen, PixelText, FieldCard, TrailAction, PixelButton, PixelSprite } from '../components';
import LanternRelay from '../components/LanternRelay';
import ClubGuardian, { ClubSeal } from '../components/ClubGuardian';
import GuestVisit from '../components/GuestVisit';
import { getCreature } from '../data/creatures';
import { useGame } from '../state';
import { useNav } from './navContext';
import { tokens, fonts } from '../theme';
import { cue } from '../audio/livingSound';
import { postBox, freshId, readCard, encodeCard, nickname, plays, duel, clubWeek } from '../state/postOffice';

const row = { flexDirection:'row', gap:6, alignItems:'center' };
const stack = { gap:9 };
const unit = { flex:1, paddingHorizontal:4 };
const boxStyle = { ...fonts.body, backgroundColor:tokens.sheetAlt, color:tokens.textOnPaper, padding:9, minHeight:64,
  borderWidth:1, borderColor:tokens.sheetEdge, marginVertical:9 };
function Card({ value }) {
  const [copied,setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(value); }
    catch (e) { setCopied('manual'); }
  };
  return <View>
    <TextInput accessibilityLabel="Outgoing card" editable={false} style={boxStyle} multiline selectTextOnFocus value={value} />
    <PixelButton label={copied === value ? 'Copied' : 'Copy card'} tone="dark" size="small" onPress={copy} />
    {copied === 'manual' && <PixelText selectable size="small">Select and copy this text by hand.{'\n'}{value}</PixelText>}
  </View>;
}
function Tactics({ value, set, title }) {
  return <FieldCard tone="paper" title={title} pad={13}>
    <PixelText size="small">Choose three turns. Guard blocks Dash, Feint beats Guard, and Dash catches Feint.</PixelText>
    {[0,1,2].map(i => <View key={i} style={{...row,marginTop:6}}>
      <PixelText size="tiny">{i+1}</PixelText>
      {plays.map((p,j) => <PixelButton key={p} label={p} size="small" style={unit} tone={+value[i]===j?'gold':'dark'}
        onPress={()=>set(value.slice(0,i)+j+value.slice(i+1))} />)}
    </View>)}
  </FieldCard>;
}
export default function PostOfficeScreen() {
  const [live,relay]=useState(false);
  const { state, dispatch } = useGame();
  const { goBack } = useNav();
  const [tab,show] = useState('Post');
  const [raw,write] = useState('');
  const [selected,pick] = useState('');
  const [visiting,visit] = useState(false);
  const [plan,change] = useState('012');
  const [results,reveal] = useState(null);
  const [which,reserve] = useState(null);
  const [confirm,ask] = useState(null);
  const b = postBox(state);
  const send = (type,payload={}) => dispatch({ type:'POST_'+type,payload });
  useEffect(() => {
    if (!b.me) dispatch({type:'POST_OPEN',payload:{id:freshId()}});
  },[dispatch,b.me]);
  if (!b.me) return <Screen><PixelButton label="Back" onPress={goBack} /></Screen>;
  const friend = b.inbox.find(m=>m.id===selected) || b.inbox[0];
  const card = readCard(raw);
  const week = clubWeek(state);
  const offered = card?.kind === 'offer';
  const reply = card?.kind === 'reply';
  const copy = encodeCard(state);
  const current = state.party[state.activeIndex];
  const margin = { marginTop:9 };
  const issue = card?.id === b.me ? 'This is your card. Ask a friend for theirs.'
    : card && card.kind !== 'visit' && card.to !== b.me ? 'That letter belongs to someone else.'
      : card && b.used.includes(card.id+'.'+card.ref) ? 'This letter was already delivered.'
        : reply && (b.pending?.ref !== card.ref || b.pending.id !== card.id || state.activeIndex === b.pending.index ||
          state.party[b.pending.index]?.id !== b.pending.buddy || state.party[b.pending.index]?.hostedBy) ? 'Use the original reserve buddy and switch them out of the lead before accepting a matching reply.'
          : !card && raw.trim() ? 'Paste a complete CQ12 card.' : '';
  const reserves = state.party.map((m,i)=>({m,i})).filter(({i,m})=>i!==state.activeIndex && !m.hostedBy && b.pending?.index!==i);
  const valid = reserves.some(({i})=>i===which);
  const choose = <View style={{...stack,marginTop:8}}>
    <PixelText size="small">Choose a reserve buddy to visit. A guest starts at level 1 and takes that place until you call your buddy back. Their original progress stays safe.</PixelText>
    {!reserves.length && <PixelText size="small">You need one available reserve companion.</PixelText>}
    {reserves.map(({m,i})=><PixelButton key={i} tone={which===i?'gold':'plain'} label={m.pathName || getCreature(m.id).name} size="small" onPress={()=>reserve(i)} />)}
  </View>;
  if(live)return <LanternRelay close={()=>relay(false)}/>;
  if (visiting && friend) return <GuestVisit friend={friend} onClose={()=>visit(false)} />;
  return <Screen maxWidth={610} style={{ padding:12,...stack }}>
    <PixelText size="heading" align="center" color={tokens.sheetHighlight}>Sunkist Post</PixelText>
    <View style={row}>
      {['Post','Friends','Club','Outbox'].map(t=><PixelButton key={t} label={t} size="small" style={unit} tone={tab===t?'gold':'dark'} onPress={()=>{show(t);ask(null);reveal(null);reserve(null);}} />)}
    </View>
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={{...stack,paddingBottom:8}}>
      {tab==='Post' && <>
        <TrailAction label="Lantern Relay" sublabel="Play together now · One keyboard or two browsers" icon="party" tone="paper" onPress={()=>relay(true)}/>
        <FieldCard tone="paper" title={nickname(b.me)} pad={12}>
          <ClubSeal claimed={b.claimed} />
          <PixelText size="small">Copy your card to a trusted friend. Ask them to paste it here on their device. A fresh card shares your town, lead buddy, duel plan and club progress.</PixelText>
          <Card value={copy} />
        </FieldCard>
        <FieldCard tone="paper" title="Incoming mail" pad={12}>
          <PixelText size="small">Cards travel by hand. Only accept codes from people you know. No account or workout history is shared.</PixelText>
          <TextInput accessibilityLabel="Incoming card" placeholder="Paste a CQ12 card" autoCorrect={false} autoCapitalize="none" multiline maxLength={220}
            style={boxStyle} value={raw} onChangeText={t=>{write(t);reserve(null);}} />
          {!!issue && <PixelText size="small">{issue}</PixelText>}
          {card && !issue && <>
            <PixelText size="small">{nickname(card.id)} · {card.kind==='gift'?'One Kinship Knot':offered||reply?'Host '+getCreature(card.buddy).name:'Visit with '+getCreature(card.lead).name}</PixelText>
            {offered && choose}
            <PixelButton label={offered?'Exchange & write reply':reply?'Accept guest':'Receive card'} tone="gold" style={margin} disabled={offered && !valid}
              onPress={()=>{send('IMPORT',{raw,index:reply?b.pending.index:which});pick(card.id);write('');show(offered?'Outbox':'Friends');reserve(null);cue('page');}} />
          </>}
        </FieldCard>
        <Tactics title="My defense" value={b.plan} set={value=>send('PLAN',{plan:value})} />
      </>}
      {tab==='Friends' && (!friend ? <FieldCard title="The bench is open" tone="paper" caption="Receive a friend’s card in Post to visit, challenge, trade or work together." /> : <>
        {b.inbox.map(f=><TrailAction key={f.id} label={nickname(f.id)} selected={f.id===friend.id}
          sublabel={getCreature(f.lead).name+' · '+(f.flags&1?'Bridge restored':'West bank')} tone="quiet"
          onPress={()=>{pick(f.id);ask(null);reserve(null);reveal(null);}} />)}
        <FieldCard title={nickname(friend.id)} tone="paper" pad={12}>
          <View style={row}>
            <PixelSprite spriteKey={getCreature(friend.lead).sprite} size={76} bob />
            <View style={{flex:1,...stack}}>
              <PixelButton label="Visit town" size="small" tone="gold" onPress={()=>visit(true)} />
              <PixelButton label={week.club===friend.club?'Clubmates':'Join their club'} size="small" tone="dark" disabled={week.club===friend.club}
                onPress={()=>{send('JOIN',{id:friend.id});show('Club');}} />
            </View>
          </View>
          <PixelButton label={confirm==='gift'?'Spend 1 knot and write gift':'Gift a Kinship Knot'} disabled={!state.bag.knot} tone="plain" style={margin}
            onPress={()=>{if(confirm!=='gift')return ask('gift');send('GIFT',{id:friend.id,ref:freshId()});ask(null);show('Outbox');}} />
          {!b.pending && <PixelButton label="Companion exchange" tone="plain" style={margin} onPress={()=>ask(confirm==='exchange'?null:'exchange')} />}
          {confirm==='exchange' && <>{choose}<PixelButton tone="gold" label="Write visit offer" disabled={!valid} style={margin}
            onPress={()=>{send('OFFER',{id:friend.id,index:which,ref:freshId()});ask(null);show('Outbox');}} /></>}
        </FieldCard>
        <Tactics title={getCreature(current.id).name+' vs '+getCreature(friend.lead).name} value={plan} set={value=>{change(value);reveal(null);}} />
        <PixelButton label="Play three turns" tone="gold" onPress={()=>{reveal(duel(plan,friend.plan));cue('cry',current.id);}} />
        {results && <FieldCard title={['Rival wins','A draw','You win'][Math.sign(results.reduce((a,c)=>a+c,0))+1]} tone="paper" pad={12}>
          {results.map((r,i)=><PixelText size="small" key={i}>{plays[+plan[i]]} vs {plays[+friend.plan[i]]} · {['Loss','Tie','Win'][r+1]}</PixelText>)}
        </FieldCard>}
      </>)}
      {tab==='Club' && <>
        <ClubGuardian key={week.club + '.' + week.week} week={week} member={current} claimed={b.claimed} send={send} />
        {week.club!==b.me && <PixelButton label="Return to my club" tone="dark" onPress={()=>send('JOIN',{id:b.me})} />}
        <FieldCard title="Updated club card" tone="paper"><Card value={copy} /></FieldCard>
      </>}
      {tab==='Outbox' && <>
        {b.pending && <FieldCard tone="paper" title="Exchange pending">
          <PixelText size="small">Send your offer to {nickname(b.pending.id)}. When they accept, paste their reply into Post.</PixelText>
          <PixelButton label="Cancel offer" size="small" tone="plain" style={margin} onPress={()=>send('CANCEL')} />
        </FieldCard>}
        {state.party.map((m,index)=>m.hostedBy && <FieldCard key={index} title={'Guest · '+getCreature(m.id).name} tone="paper">
          <PixelText size="small">Returning ends this visit and its temporary progress. Switch a guest out of the lead first.</PixelText>
          <PixelButton label={'Call back '+getCreature(m.returnHome.id).name} size="small" tone="plain" disabled={index===state.activeIndex}
            style={margin} onPress={()=>send('RETURN',{index})} />
        </FieldCard>)}
        {!b.sent.length && <FieldCard tone="paper" title="No outgoing mail yet" caption="Gifts and companion exchanges appear here." />}
        {b.sent.map((mail,i)=>{
          const m = readCard(mail);
          return <FieldCard key={i} tone="paper" title={m.kind+' · '+nickname(m.to)} pad={12}>
            <PixelText size="small">{m.kind==='reply'?'Send this reply to complete the exchange.':'Share with this friend only.'}</PixelText>
            <Card value={mail} />
          </FieldCard>;
        })}
      </>}
    </ScrollView>
    <PixelButton label="Back" tone="plain" onPress={goBack} />
  </Screen>;
}
