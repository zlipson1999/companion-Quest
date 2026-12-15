import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { getCreature } from '../data/creatures';
import { tracks, clubTasks, guardianMove, nickname, plays } from '../state/postOffice';
import { cue } from '../audio/livingSound';
import { tokens } from '../theme';
import BattleStage, { Platform } from './BattleStage';
import FieldCard from './FieldCard';
import PixelButton from './PixelButton';
import PixelSprite from './PixelSprite';
import PixelText from './PixelText';

// In each scene a choice resolves the local problem using the same three
// counters as a friend duel. The lost turn costs no HP or supplies.
const scenes = [
  ['maple', 'A shy companion is stranded across the bridge.', 'Run to greet it', 'Shelter it', 'Draw Cairn away', 'A little paw touches your hand.'],
  ['canopy', 'Nia is carrying seedlings home through the storm.', 'Race ahead', 'Shield her plants', 'Leave decoy tracks', 'Nia waves from the dry side of the hollow.'],
  ['gale', 'Wind whips the trail signs around. Which way?', 'Take the shortcut', 'Hug the wall', 'Double back', 'A turning sail points the way to the creek.'],
  ['rill', 'Kit unrolls a map. How should the club cross this week?', 'Sprint the ford', 'Brace together', 'Fake a crossing', 'Kit draws your route in blue ink.'],
  ['cairn', 'Oren is waiting across the quarry with a picnic.', 'Rush the gap', 'Cover the basket', 'Toss a decoy', 'Oren breaks a loaf in two and passes you half.'],
  ['staticridge', 'Your buddy spots a quiet campsite above the clouds.', 'Run for camp', 'Raise a shelter', 'Hide your tracks', 'You rest side by side under a clear sky.'],
];
const tells = [
  'Cairn lowers its head and digs in to Dash.',
  'Cairn plants all four paws to Guard.',
  'Cairn glances left, then right. A Feint!',
];
const row = { flexDirection:'row', alignItems:'center', gap:6 };
const bar = { ...row, justifyContent:'space-between', flexWrap:'wrap' };
const smallButton = { flex:1, paddingHorizontal:3 };
const forward = { x:1, y:-0.25 };
const backward = { x:-1, y:0.25 };

export function ClubSeal({ claimed }) {
  if (!claimed?.[18]) return null;
  return <View style={{...row, marginBottom:6}}>
    <Svg width={21} height={26} viewBox="0 0 20 26" accessibilityElementsHidden>
      <Path d="M6 8V5a4 4 0 1 1 8 0v3M9 20v4h2v-4" stroke="#654327" strokeWidth="2" fill="none" />
      <Path d="M2 8L8 5h4l6 3v2H2zm1 10h14v3H3z" fill="#754332" />
      <Rect x="5" y="10" width="10" height="8" fill="#F1BB4B" stroke="#77543B" strokeWidth="2" />
      <Path d="M10 10l3 4-3 4-3-4z" fill="#FFF4D8" />
    </Svg>
    <PixelText size="small" style={{fontWeight:'800'}}>Ridge Lantern keeper</PixelText>
  </View>;
}

function Clearing({ tone, lead, swings, hits, misses }) {
  return <View style={{height:140, borderWidth:2, borderColor:tokens.frame, marginVertical:8}}>
    <BattleStage tone={tone} groundAt={0.75}>
      <View style={{position:'absolute',left:'9%',bottom:8,alignItems:'center'}}>
        <View style={{position:'absolute',bottom:-3}}><Platform width={77} tone={tone} /></View>
        <PixelSprite growthPath={lead.growthPath} spriteKey={lead.sprite} size={81} locomotion facing="up" bob
          lungeCount={swings} lungeDir={forward} hitCount={misses} accessibilityLabel={lead.name} />
      </View>
      <View style={{position:'absolute',right:'10%',bottom:29,alignItems:'center'}}>
        <View style={{position:'absolute',bottom:-3}}><Platform width={88} tone={tone} /></View>
        <PixelSprite spriteKey="monolithound" facing="left" size={91} bob lungeCount={misses} lungeDir={backward}
          hitCount={hits} accessibilityLabel="Cairn, the storm guardian" />
      </View>
    </BattleStage>
  </View>;
}

export default function ClubGuardian({ week, member, claimed, send }) {
  const next = tracks.findIndex((_,i)=>!week.tasks.includes(i));
  const [stop, choose] = useState(next < 0 ? 5 : next);
  const [attempt, report] = useState(null);
  const [swings, count] = useState(0);
  const [misses, miss] = useState(0);
  const lead = { ...(member.creature || getCreature(member.id)), growthPath: member.growthPath };
  const { club, progress, tasks, boss, roster } = week;
  const finished = tasks.includes(stop);
  const guardian = guardianMove(week,stop);
  const scene = scenes[stop];
  const storm = boss > 0;
  const date = { club, week:week.week };
  const moveTo = index => { choose(index); report(null); };
  function challenge(play) {
    if (finished) return;
    count(n=>n+1);
    report(play);
    if (play !== (guardian + 1) % 3) {
      miss(n=>n+1);
      cue('cry','monolithound');
      return;
    }
    send('TASK',{...date,index:stop,play});
    cue('grow');
  }
  return <>
    <FieldCard title={nickname(club)+' club'} pad={10}>
      <View style={bar}>
        <PixelText size="small" color={tokens.accent}>{storm ? 'Cairn’s shield  '+boss+'/12' : 'Storm cleared'}</PixelText>
        <PixelText size="tiny">{progress} club turns</PixelText>
      </View>
      <View style={{...row, gap:3, marginTop:5}}>
        {Array.from({length:storm?12:6},(_,i)=><View key={i} style={{flex:1,height:7,borderRadius:1,
          backgroundColor:storm ? (i<boss ? tokens.info : tokens.surfaceSunken) : (i<progress-12 ? tokens.accent : tokens.surfaceSunken)}} />)}
      </View>
      <Clearing tone={scene[0]} lead={lead} hits={tasks.length} swings={swings} misses={misses} />
      <View style={bar}>
        <PixelText size="label">{stop+1} · {tracks[stop]}</PixelText>
        <PixelText size="tiny" color={tokens.accent}>{tasks.length}/6 this week</PixelText>
      </View>
      <PixelText size="small" style={{marginVertical:5}}>{finished ? scene[5] : scene[1]}</PixelText>
      {finished ? <>
        <PixelText accessibilityLiveRegion="polite" size="small" color={tokens.growth}>
          {attempt != null ? plays[attempt]+' beats '+plays[guardian]+' · One club turn earned.' : 'Trail marker lit.'}
        </PixelText>
        {next < 0 ? <PixelText size="small" style={{marginTop:5}}>All six markers lit. Share your updated club card below.</PixelText>
          : <PixelButton label={'Next · '+tracks[next]} size="small" tone="gold" style={{marginTop:8}} onPress={()=>moveTo(next)} />}
      </> : <>
        <PixelText size="small" color={tokens.accent} accessibilityLiveRegion="polite">
          {attempt == null ? tells[guardian] : (attempt===guardian?'A draw. ':plays[guardian]+' wins. ')+'Try '+plays[(guardian+1)%3]+'. No turn spent.'}
        </PixelText>
        <View style={{...row, marginTop:8, alignItems:'stretch'}}>
          {plays.map((play,i)=><PixelButton key={play} size="small" tone="gold" label={play+' · '+scene[i+2]}
            style={smallButton} onPress={()=>challenge(i)}>
            <PixelText size="small" align="center" style={{fontWeight:'800'}}>{play}</PixelText>
            <PixelText size="tiny" align="center">{scene[i+2]}</PixelText>
          </PixelButton>)}
        </View>
        <PixelText size="tiny" style={{marginTop:6}}>Guard blocks Dash. Feint slips past Guard. Dash catches Feint.</PixelText>
      </>}
    </FieldCard>
    <FieldCard title={progress>=18 ? 'Ridge lanterns lit' : 'Weekly rewards'} tone="paper" pad={12}>
      <ClubSeal claimed={claimed} />
      <PixelText size="small">Earn one turn here. Swap fresh cards with clubmates to combine turns. The shield breaks at 12 and the ridge lights at 18.</PixelText>
      {[12,18].map(goal=>{
        const collected = claimed?.[goal]===week.week;
        const locked = progress<goal || !tasks.length;
        const reward = goal===12 ? 'Kinship Knot' : 'Knot + lantern seal';
        return <PixelButton key={goal} label={(collected?'Claimed':locked?Math.min(goal,progress)+'/'+goal:'Claim')+' · '+reward}
          disabled={collected||locked} size="small" tone={collected||locked?'plain':'gold'} style={{marginTop:7}}
          onPress={()=>{send('CLAIM',{...date,goal});cue('grow');}} />;
      })}
    </FieldCard>
    <FieldCard title="Your six stops" tone="paper" pad={12}>
      {tracks.map((track,i)=><View key={track} style={{...row,marginBottom:4}}>
        <PixelText size="tiny" style={{flex:1}}>{i+1} · {track}</PixelText>
        <PixelText size="tiny" color={tasks.includes(i)?tokens.successOnPaper:tokens.textOnPaperDim}>
          {tasks.includes(i)?'Lit':clubTasks[i]}
        </PixelText>
      </View>)}
      <PixelText size="small" style={{fontWeight:'800',marginTop:5}}>Clubmates · {roster.length+1}</PixelText>
      <PixelText size="small">You · {tasks.length}/6</PixelText>
      {roster.map(m=><PixelText size="small" key={m.id}>{nickname(m.id)} · {m.points}/6</PixelText>)}
      <PixelText size="tiny" style={{marginTop:6}}>Join a club from Friends. Your turns follow you. Turns and rewards reset each Monday.</PixelText>
    </FieldCard>
  </>;
}
