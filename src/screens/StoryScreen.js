import React,{useState} from 'react';
import {View,ScrollView,useWindowDimensions} from 'react-native';
import {Screen,FieldCard,PixelButton,PixelText,TrailAction,DialogueBox,PixelSprite} from '../components';
import {useGame,useCompanion} from '../state';
import {useNav} from './navContext';
import {worldClock} from '../state/livingClock';
import {chapters,chorus,challenger,homecoming,migrant} from '../data/chorus';
import {wardenSprite} from '../data/characters';
import {getCreature} from '../data/creatures';
import {Postcard} from './TravelScreen';
import {tokens} from '../theme';
import {playSfx} from '../audio';

const row={flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center'};
export default function StoryScreen(){
  const {state,dispatch}=useGame(),partner=useCompanion();
  const {navigate,toBattle}=useNav();
  const {step,chapter,book,here,needs,ready,town,host}=chorus(state);
  const [lines,show]=useState(null),[notes,send]=useState('');
  const {width}=useWindowDimensions();
  const encounter=migrant(state,worldClock(state).dayKey);
  const townScene=town.id==='sunkist'?'hub':['pinecross','alder'].includes(town.id)?'district':'station';
  const act=(key,data)=>dispatch({type:'STORY_'+key,payload:{id:chapter?.id,...data}});
  const answer=n=>{
    const seq=(notes==='miss'?'':notes)+n;
    if(!'LSS'.startsWith(seq)){send('miss');return;}
    playSfx('confirm');
    if(seq==='LSS')act('REPLY',{notes:seq});
    send(seq);
  };
  const track=()=>{
    act('TRACK');
    playSfx('encounter');
    toBattle(encounter);
  };
  const leader=chapter?.leader;
  const place=chapter?host:town;
  const opening=chapter?chapter.scene:homecoming;
  return <Screen style={{padding:12}}>
    <ScrollView contentContainerStyle={{alignItems:'center',paddingBottom:32}}>
      <View style={{width:'100%',maxWidth:910,gap:12}}>
        <View style={[row,{justifyContent:'space-between'}]}>
          <PixelText size="heading" color={tokens.textOnDark}>The Missing Chorus</PixelText>
          <View style={row}>
            {townScene!=='station'&&<PixelButton size="small" tone="dark" label={town.name} onPress={()=>navigate(townScene)}/>}
            <PixelButton size="small" tone="dark" label="Town stops" onPress={()=>navigate('station')}/>
          </View>
        </View>
        <View style={{flexDirection:width>=725?'row':'column',gap:12}}>
          <View style={width>=725?{flex:1,gap:10}:{gap:10}}>
            <FieldCard tone="ink" pad={9}>
              <Postcard index={place.tier}/>
              <View style={[row,{marginTop:8}]}>
                <PixelSprite spriteKey={wardenSprite(leader?.kit||'hero_rowan','down',0)} size={43}/>
                <View style={{flex:1,gap:6}}>
                  <PixelText size="small" color={tokens.textOnDark}>{chapter?(step+1)+' / 7 · '+host.name:'Seven voices · '+town.name}</PixelText>
                  <PixelText size="body" color="#ffd286">{chapter?.name||'Homecoming'}</PixelText>
                </View>
              </View>
            </FieldCard>
            {!!step&&width>=725&&<Songbook step={step} show={show}/>}
          </View>
          <View style={width>=725?{flex:1,gap:10}:{gap:10}}>
            {lines?<DialogueBox lines={lines} onComplete={()=>{
              if(lines===opening)act(chapter?'READ':'HOME');
              show(null);
            }}/>:
            <>
              {!here&&!book.home&&<FieldCard tone="paper" title={'Next stop · '+host.name}
                caption={town.side!==host.side?'The taxi stops at Glimmerdeep. Cross on foot to continue.':'Find the road or a ride under Town stops. Open The Missing Chorus when you arrive.'}>
                <TrailAction label="Town stops" onPress={()=>navigate('station')} tone="primary"/>
              </FieldCard>}
              {here&&<FieldCard tone="paper" title={chapter?chapter.name:'Under the orange trees'}
                caption={chapter?book.read?chapter.hint:'A new page in Rowan’s signal book.':book.home?'Eight marks in the wood. Every flock made it back.':'Return to the bench with Shale and Vale.'}>
                <TrailAction label={book.read||book.home?'Read again':chapter?'Open the signal book':'Sit with Rowan'} onPress={()=>show(opening)} tone="primary"/>
              </FieldCard>}
              {!!encounter&&<TrailAction label={chapter&&book.seen?'Follow '+getCreature(chapter.visitor).name+' again':'Follow the fresh tracks'}
                sublabel={chapter?'See who followed the signal. You can leave the encounter freely.':'Today’s migrating visitor · '+town.name}
                tone="accent" disabled={!partner} onPress={track}/>}
              {here&&chapter&&book.read&&book.seen&&<>
                {step===6&&!book.reply&&<FieldCard title="Sound the return call" caption={notes==='miss'?'No echo. Try the first call in reverse.':notes.split('').map(n=>n==='S'?'Short':'Long').join(' · ')||'Recall the flashes at the bench. Answer in reverse.'}>
                  <View style={row}>{['Short','Long'].map(n=><PixelButton key={n} label={n} onPress={()=>answer(n[0])}/>)}</View>
                </FieldCard>}
                {needs.length>0&&<FieldCard title="Before the challenge" caption={needs.join(' · ')}/>}
                <TrailAction label={'Challenge '+leader.name} tone="primary" disabled={!partner||!ready}
                  sublabel={'Lv. '+leader.level+' · '+getCreature(leader.id).name} onPress={()=>toBattle(challenger(chapter))}/>
              </>}
            </>}
          </View>
        </View>
        {!!step&&width<725&&<Songbook step={step} show={show}/>}
      </View>
    </ScrollView>
  </Screen>;
}
function Songbook({step,show}){
  return <FieldCard title="Field notes" tone="paper">
    <View style={{gap:6}}>{chapters.slice(0,step).map(c=><TrailAction key={c.id} label={c.host.name} tone="paper"
      sublabel={c.name+' · '+getCreature(c.visitor).name} onPress={()=>show([...c.scene,{speaker:c.leader.name,text:c.leader.after}])}/>)}</View>
  </FieldCard>;
}
