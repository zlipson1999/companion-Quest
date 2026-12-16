import {abilities,workoutMood,gaitOf} from '../data/bondArts';
import PartnerMotion from '../components/PartnerMotion';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen, PixelButton, PixelText, PixelSprite, FieldCard, InterfaceGlyph } from '../components';
import { useGame, useParty } from '../state';
import { learnedHabit, BUDDY_ACTIONS, disposition, KEEPSAKES } from '../state/buddyReducer';
import { getRoute } from '../data/routes';
import { worldClock } from '../state/livingClock';
import { LifePose } from '../components/LivingMotion';
import { useNav } from './navContext';
import { space, tokens } from '../theme';
import { cue } from '../audio/livingSound';

const row = { flexDirection: 'row', alignItems: 'center', gap: 8 };
const small = { flex:1, paddingHorizontal:3 };
const top = { marginTop: 8 };
const tabs = ['Together', 'Keepsakes', 'Memories'];

export default function BuddyScreen({ params = {} }) {
  const { state, dispatch } = useGame();
  const { members, activeIndex } = useParty();
  const { goBack, back } = useNav();
  const [tab, setTab] = useState(tabs[0]);
  const [reaction, setReaction] = useState(null);
  const index = members[params.memberIndex] ? params.memberIndex : activeIndex;
  const member = members[index];
  if (!member) return <Screen><PixelButton label={back.label} onPress={goBack} /></Screen>;
  const { dayKey, night } = worldClock(state);
  const { creature } = member;
  const life = member.buddy || {};
  const habit = learnedHabit(member);
  const trait = disposition(member, index);
  const favorite = getRoute(life.favoriteTrail || 'maple');
  const selected = getRoute(state.trails?.activeId || 'maple');
  const pose = reaction?.pose || (night ? 'sleep' : null);
  const care = (action) => {
    const a = BUDDY_ACTIONS[action];
    cue('cry', member.id);
    const paid = life.cared?.[action] !== dayKey;
    const points = action === trait.favorite ? 2 : 1;
    setReaction({ pose:a.pose, line:(a.phrase || trait.play) + (paid ? '  +' + points + ' bond' : '') });
    dispatch({ type:'BUDDY_CARE', payload:{ memberIndex:index, memberId:member.id, action } });
  };
  return <Screen maxWidth={600} style={{ padding:space.md, gap:10 }}>
    <View style={row}>
      <InterfaceGlyph name="party" size={26} color={tokens.accent}/>
      <PixelText size="heading" color={tokens.textOnDark} style={{ flex:1 }}>{creature.name}</PixelText>
      <PixelText color={tokens.accent} size="small">Bond {member.bond}</PixelText>
    </View>
    <ScrollView contentContainerStyle={{ gap:12, paddingBottom: 12 }}>
      <FieldCard style={{ backgroundColor:night ? '#243349' : '#234132', borderColor:'#926836' }} pad={14}>
        <View style={row}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Pet ' + creature.name} onPress={() => care('pet')}
            style={{ alignItems:'center', justifyContent:'flex-end', height:140, width:116 }}>
            <View style={{ backgroundColor:'#071c2177', position:'absolute', bottom:0, width:76, height:14, borderRadius:40 }} />
            <PartnerMotion member={member} s={86} pose={pose}><LifePose pose={pose} s={86}>
              <PixelSprite growthPath={member.growthPath} expression={pose} spriteKey={creature.sprite} size={111} bob={!pose} locomotion walking={pose === 'celebrate'} />
            </LifePose></PartnerMotion>
          </Pressable>
          <View style={{ flex:1 }}>
            <PixelText size="tiny" style={{ fontWeight:'bold', letterSpacing:1 }} color={tokens.accent}>LEVEL {member.level}</PixelText>
            <PixelText size="heading">{trait.name}</PixelText>
            <PixelText size="small" style={top}>{trait.instinct}</PixelText>
            <PixelText size="tiny" color={tokens.accent} style={top}>Favorite · {BUDDY_ACTIONS[trait.favorite].label}</PixelText>
          </View>
        </View>
      </FieldCard>
      <FieldCard tone="paper" title="Little habits">
        <PixelText size="small">{habit ? habit.label + ' when you pause together.' :
          'What you do together first each day shapes how your companion greets you.'}</PixelText>
      </FieldCard>
      <FieldCard tone="paper" title={gaitOf(member).name+' · Loves '+workoutMood(trait).favorite}
        caption={creature.name+' '+gaitOf(member).line+'.'+(member.strain?' Rare form from '+member.homeChamber+'.':'')}>
        {abilities.map(([n,name,detail])=><PixelText key={n} size="tiny" style={{marginTop:6}}>
          {member.bond>=n?'◆ ':'Bond '+n+' · '}{name} · {detail}
        </PixelText>)}
      </FieldCard>
      <View style={row}>
        {tabs.map((name) => <PixelButton key={name} label={name} size="small" style={small} tone={tab === name ? 'gold':'dark'} onPress={() => setTab(name)}/>)}
      </View>
      {tab === tabs[0] ? <FieldCard tone="paper" title={creature.name + ' and you'}>
        <PixelText size="body" accessibilityLiveRegion="polite">{reaction?.line || 'Spend a moment together. Tap your companion to give them a pat.'}</PixelText>
        <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8, marginVertical:14 }}>
          {Object.entries(BUDDY_ACTIONS).map(([id,a]) => <PixelButton key={id} tone={id === trait.favorite ? 'gold':'plain'} size="small"
            style={{ flexGrow:1, flexBasis:'46%', paddingHorizontal:3 }}
            label={a.label + (life.cared?.[id] === dayKey ? ' ✓':'')} sound={null} onPress={() => care(id)} />)}
        </View>
        <PixelText size="tiny" color={tokens.textOnPaperDim}>Each activity adds bond once per day. A favorite adds two. Come back to play whenever you like.</PixelText>
        <View style={{ borderTopWidth:1, borderColor:tokens.sheetEdge, marginTop:12, paddingTop:12 }}>
          <PixelText size="label">Favorite trail · {favorite.name}</PixelText>
          <PixelText size="small" style={top}>Choose another route in Trails to set a new favorite. Watch for a happy bounce near the north gate.</PixelText>
          {selected.id !== favorite.id ? <PixelButton label={'Choose ' + selected.name} tone="dark" size="small" style={top}
            onPress={() => dispatch({type:'BUDDY_TRAIL',payload:{memberIndex:index,memberId:member.id}})}/> : null}
        </View>
      </FieldCard> : tab === tabs[1] ? <FieldCard tone="paper" title={'Little treasures · ' + (life.finds?.length || 0) + ' / ' + KEEPSAKES.length}>
        <PixelText size="small">Pause in Sunkist Lane and let your companion explore. They can bring you one new treasure a day.</PixelText>
        {KEEPSAKES.map(([name, hint, color], i) => life.finds?.includes(i) ? <View key={name} style={[row, top, { marginVertical:6 }]}>
          <View style={{ width:24, height:24, marginHorizontal:4, backgroundColor:color, borderColor:'#59301d', borderWidth:2, borderRadius:i%2 ? 6:14, transform:[{ rotate:'36deg' }] }}>
            <View style={{ width:6, height:5, margin:3, backgroundColor:'#fff8cc' }} />
          </View>
          <View style={{ flex:1 }}><PixelText size="label">{name}</PixelText><PixelText size="small">{hint}</PixelText></View>
        </View> : null)}
      </FieldCard> : <FieldCard tone="paper" title="Familiar faces">
        <PixelText size="small">{life.friends?.length ? life.friends.join(' · ') : 'Stop near a neighbor and give your companion time to say hello.'}</PixelText>
        {life.notes?.map((note, i) => <View key={i} style={{ borderTopWidth:1, borderColor:tokens.sheetEdge, paddingTop:10, marginTop:10 }}>
          <PixelText size="tiny" color={tokens.successOnPaper}>{note.dayKey}</PixelText>
          <PixelText size="small">{note.memory}</PixelText>
        </View>)}
      </FieldCard>}
    </ScrollView>
    <PixelButton tone="plain" size="small" label={back.label} sound="cancel" onPress={goBack}/>
  </Screen>;
}

