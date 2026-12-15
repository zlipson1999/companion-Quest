// Read-only, including unrecruited and undiscovered families. No dispatches,
// workout writes, save creation or dex mutations come from this screen.
import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { PixelSprite, PixelText, Screen } from '../components';
import AdventureMark from '../components/AdventureMark';
import { WILD_COMPANION_IDS, familyChain, getCreature } from '../data/creatures';
import { learnedMovesFor } from '../data/battleMoves';
import { PATHS } from '../data/combatArts';
import { FIELD_NOTES, PATH_NOTES } from '../data/fieldNotes';

const green='#183c34', pine='#205349', gold='#eac17b', ink='#30271e', paper='#fff3cf', brown='#714027';
const line={flexDirection:'row',alignItems:'center',gap:8};
const center={alignItems:'center',justifyContent:'center'};
const stretch={flex:1,minWidth:0};
const labels=['Young','First evolution','Adult'];
const branches=['power','guard','swift'];
const numbers=i=>String(i+1).padStart(2,'0');
const entries=WILD_COMPANION_IDS.map((id,i)=>{
  const chain=familyChain(id).map(getCreature);
  const aliases=id==='pebblepup'?'shale cairn bouldog mossward fellstride granitusk cairnheart cragrunner':'';
  return {id,chain,text:[numbers(i),...chain.map(c=>c.name),aliases,chain[0].type].join(' ').toLowerCase()};
});
const puppy=entries.findIndex(e=>e.id==='pebblepup');
const inks={ grove:'#336338',stone:'#784831',rest:'#65507d',wind:'#32627a',tide:'#1b6472',ember:'#983d29' };
const darkInk='#51311f';
function Button({ children, onPress, selected=false, dark=false, label, style }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label || children} accessibilityState={{selected}}
    onPress={onPress} style={({pressed,hovered})=>[{
      minHeight:44,paddingHorizontal:11,borderWidth:1,borderRadius:8,
      borderColor:dark?gold:selected?green:'#cda768',
      backgroundColor:pressed?'#dca75d':selected?pine:dark?(hovered?pine:green):hovered?'#ffe6a5':'#fff4d8',
    },center,style]}>
    <PixelText size="label" style={{fontSize:14}} color={dark||selected?paper:ink} align="center">{children}</PixelText>
  </Pressable>;
}
export default function CompanionGallery({close}) {
  const {width,height}=useWindowDimensions();
  const [number,select]=useState(puppy);
  const [variant,choose]=useState(true);
  const [focus,setFocus]=useState(0);
  const [showList,list]=useState(false);
  const [term,search]=useState('');
  const [mode,change]=useState('Front');
  const compact=width<650;
  const tiny=width<375;
  const pad=compact?10:22;
  const inner=Math.min(980,width-2*pad)-2*pad-12;
  const size=Math.max(62,Math.min(222,Math.floor((inner-26)/3)-8,Math.floor(height*.31)));
  const {id,chain}=entries[number];
  const isPup=id==='pebblepup';
  const split=variant && isPup;
  const forms=split?branches.map(k=>({...chain[2],name:PATHS[k].hound,path:k})):chain;
  const current=forms[focus];
  const move=learnedMovesFor({id:current.id,xp:0})[0];
  const notes=split?PATH_NOTES[current.path]:FIELD_NOTES[id];
  const accent=inks[current.type]||green;
  const go=(index,special=false,idx=0)=>{
    select((index+entries.length)%entries.length);
    choose(special); setFocus(idx); list(false); search('');
  };
  const matches=entries.map((e,i)=>({...e,i})).filter(e=>e.text.includes(term.trim().toLowerCase()));
  const tag=word=><PixelText size="tiny" color={accent} style={{fontWeight:'800',letterSpacing:1.4}}>{word.toUpperCase()}</PixelText>;
  return <Screen padTop={false}>
    <ScrollView key={showList?'index':'plates'} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{padding:pad,alignItems:'center',justifyContent:'center',flexGrow:1}}>
      <View style={{width:'100%',maxWidth:980}}>
        <View style={[line,{marginBottom:14}]}>
          {!compact?<AdventureMark size={44}/>:null}
          <View style={stretch}>
            <PixelText color={paper} size="heading" style={{fontSize:compact?21:29}}>Companion gallery</PixelText>
            <PixelText size="small" color={gold}>58 families  ·  177 forms</PixelText>
          </View>
          <Button dark label={showList?'Return to gallery':'Close gallery'} onPress={()=>showList?list(false):close()}>{showList?'Return':'Close'}</Button>
        </View>
        <View style={{borderWidth:3,borderColor:'#ae7841',borderRadius:16,padding:4,backgroundColor:brown}}>
          <View style={{backgroundColor:paper,padding:pad,borderRadius:10,borderColor:'#edce91',borderWidth:1}}>
            {showList ? <>
              <TextInput accessibilityLabel="Search companions" value={term} onChangeText={search} autoCorrect={false}
                placeholder="Search by name, number or type" placeholderTextColor="#78654a"
                style={{height:48,borderWidth:1,borderColor:'#bc9157',backgroundColor:'#fffbef',color:ink,fontSize:16,borderRadius:8,paddingHorizontal:12}}/>
              <View style={{...line,marginVertical:14}}>{tag(matches.length+(matches.length===1?' family':' families'))}</View>
              {!matches.length?<PixelText color={ink}>No matches. Try a shorter name.</PixelText>:null}
              <View style={{flexDirection:'row',gap:7,flexWrap:'wrap'}}>
                {matches.map(({i,chain:tree,id:root})=><Pressable key={root} accessibilityRole="button" accessibilityLabel={tree[0].name+' family'}
                  onPress={()=>{
                    const q=term.trim().toLowerCase();
                    const branch=q && root==='pebblepup'?branches.findIndex((k,j)=>[PATHS[k].hound,['Granitusk','Cairnheart','Cragrunner'][j]].some(n=>n.toLowerCase().includes(q))):-1;
                    go(i,branch>=0,Math.max(0,branch>=0?branch:tree.findIndex(c=>c.name.toLowerCase().includes(q))));
                  }}
                  style={({hovered})=>[line,{width:compact?'100%':'49%',padding:10,borderRadius:8,borderWidth:1,borderColor:'#dbba80',backgroundColor:hovered?'#ffdf9a':'#fffaeb'}]}>
                  <PixelText color={brown} size="tiny">{numbers(i)}</PixelText>
                  <PixelSprite spriteKey={root} facing="left" size={42}/>
                  <View style={stretch}><PixelText size="label" color={ink}>{tree[0].name}</PixelText>
                    <PixelText size="small" color={brown}>{tree[1].name}  ·  {tree[2].name}{i===puppy?'  + 3 paths':''}</PixelText></View>
                  <PixelText color={brown}>›</PixelText>
                </Pressable>)}
              </View>
            </> : <>
              <View style={line}>
                <Button label="Previous family" onPress={()=>go(number-1)} style={{width:48}}>‹</Button>
                <Button onPress={()=>list(true)} label="Browse all families" style={stretch}>{(tiny?'':numbers(number)+'  /  ')+chain[0].name+'   ▾'}</Button>
                <Button label="Next family" onPress={()=>go(number+1)} style={{width:48}}>›</Button>
              </View>
              <View style={[line,{justifyContent:'space-between',paddingVertical:compact?12:16,flexWrap:'wrap'}]}>
                <View style={[line,{gap:6}]}>
                  <View style={{width:9,height:9,backgroundColor:accent,transform:[{rotate:'45deg'}]}}/>
                  {tag(current.type+'   /   '+(split?'Choose one adult path':'Evolution line'))}
                </View>
                {isPup?<Button selected onPress={()=>{ choose(!variant);setFocus(0); }}
                  style={compact?{width:'100%',minHeight:36}:null}>{split?'View Pebblepup’s evolution':'Compare adult paths'}</Button>:null}
              </View>
              <View style={[line,{gap:compact?4:12,alignItems:'stretch'}]}>
                {forms.map(({name,sprite,path},i)=>{
                  const caption=path?PATHS[path].name:compact?['Young','Stage 2','Adult'][i]:labels[i];
                  const active=i===focus;
                  const body=split?size:Math.floor(size*[.68,.84,1][i]);
                  return <Pressable key={name} onPress={()=>setFocus(i)} accessibilityRole="button" accessibilityLabel={name}
                    accessibilityState={{selected:active}} style={({hovered})=>[stretch,{alignItems:'center',paddingVertical:compact?10:14,
                      backgroundColor:active?'#ffe5a5':hovered?'#ffeac0':'#fff9e6',borderRadius:10,borderWidth:2,borderColor:active?accent:'#e3c38b'}]}>
                    <PixelText size="tiny" color={accent} style={{letterSpacing:compact?0:1.5,fontWeight:'700',fontSize:compact?11:13}}>{caption.toUpperCase()}</PixelText>
                    <View style={{height:size+14,alignItems:'center',justifyContent:'flex-end',marginBottom:10}}>
                      <View style={{position:'absolute',backgroundColor:'#85603330',height:body*.082,width:body*.79,borderRadius:99,bottom:-3}}/>
                      <PixelSprite spriteKey={sprite} growthPath={path} size={body} silhouette={mode==='Silhouette'?'#253a38':false}
                        expression={({Stride:'study',Sleep:'sleep',Pet:'love',Listen:'watch',Greet:'meet'})[mode]} locomotion facing={mode==='Rear'?'up':'left'}/>
                    </View>
                    <PixelText color={darkInk} size="heading" align="center" numberOfLines={1} style={{fontSize:compact?Math.max(10,Math.min(15,Math.floor(size/6.3))):22}}>{name}</PixelText>
                  </Pressable>;
                })}
              </View>
              <View style={[line,{flexWrap:'wrap',marginVertical:14,gap:compact?4:9}]}>
                {['Front','Rear','Stride','Silhouette','Sleep','Pet','Listen','Greet'].map(view=><Button key={view} selected={mode===view} onPress={()=>change(view)}
                  style={{flexGrow:1,flexBasis:'21%',paddingHorizontal:0}}>{view}</Button>)}
              </View>
              <View style={{paddingTop:14,borderTopWidth:1,borderColor:'#cda76a',flexDirection:compact?'column':'row',gap:compact?12:26}}>
                <View style={{flex:compact?undefined:1.55}}>
                  {tag('Field notes  /  '+current.name)}
                  <PixelText color={ink} style={{marginTop:4}}>{notes[0]}</PixelText>
                  {isPup && !split?<PixelText size="small" color={brown} style={{marginTop:6}}>Rowan calls his Shaloper “Shale.” When he grows into Cairnine, Rowan calls him “Cairn.”</PixelText>:null}
                </View>
                <View style={{flex:compact?undefined:1}}>
                  {tag(split?'Path move':'Family move')}
                  <PixelText color={ink} size="label" style={{marginTop:4}}>{split?PATHS[current.path].move:move.name}</PixelText>
                  <PixelText color={brown} size="small">{move.exercise}  ·  {move.target} base reps</PixelText>
                  <PixelText color={ink} size="small" style={{marginTop:4,fontStyle:'italic'}}>{notes[1]}</PixelText>
                </View>
              </View>
            </>}
          </View>
        </View>
        <PixelText size="small" color="#efd6a7" align="center" style={{marginTop:12}}>
          {showList?'Select a family to open its page.':'Select the family name to browse. Your save stays unchanged.'}
        </PixelText>
      </View>
    </ScrollView>
  </Screen>;
}
