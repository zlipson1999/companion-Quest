import React, { useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { WorldScreen, CompanionStatus, PixelText, FieldCard, TrailAction } from '../components';
import { useCompanion, useGame } from '../state';
import { useNav } from './navContext';
import { tokens } from '../theme';
import { rememberSpot, recallSpot, forgetSpot } from './placeMemory';
import { localTrail, whereabouts, towns, roadOpen } from '../data/travel';
import { isWalkable, interactionFrom } from '../data/maps';
import { directions, gateDetails, junctions } from '../data/trailJunctions';
import { DISTRICTS } from '../data/districts';
import { trailMapArtFor } from '../data/trailMaps';
import { TRAIL_MAP_GROUPS } from '../data/trailMapGeometry';
import { worldClock } from '../state/livingClock';
import useStreetLife from '../state/useStreetLife';
import { playSfx } from '../audio';

const art=id=>trailMapArtFor(TRAIL_MAP_GROUPS[id]).source;
const status=g=>g.progress.pin?'Cleared':g.open?'Open':'Locked';

function Listing({gate,choose}) {
  const {route:r,open,level,direction,locked}=gate;
  return <Pressable accessibilityRole="button" accessibilityLabel={r.name+' · '+direction+' · '+status(gate)}
    accessibilityHint={locked||gate.unlock} onPress={choose}
    style={({pressed})=>({flexDirection:'row',gap:12,padding:8,borderColor:tokens.frame,borderWidth:2,
      alignItems:'center',backgroundColor:pressed?'#e9bb6b':'#f9e9c8',borderRadius:6})}>
    <Image source={art(r.id)} fadeDuration={0} style={{width:60,height:68,borderRadius:4}}/>
    <View style={{flex:1,gap:2}}>
      <PixelText size="tiny" color={open?'#326040':'#813f27'} style={{fontWeight:'700',letterSpacing:1}}>
        {direction.toUpperCase()} · {status(gate).toUpperCase()}
      </PixelText>
      <PixelText color="#382217" style={{fontWeight:'800'}}>{r.name}</PixelText>
      <PixelText size="small" color="#583d2a">{r.miles} mi · {r.reps} reps · Lv {level}</PixelText>
      <PixelText size="small" color="#583d2a">{locked||gate.unlock}</PixelText>
    </View>
  </Pressable>;
}

export default function TrailJunctionScreen() {
  const {state,dispatch}=useGame();
  const {navigate}=useNav();
  const companion=useCompanion();
  const {town}=whereabouts(state);
  const map=junctions[town.id], next=towns[town.tier+1];
  const [player,setPlayer]=useState(()=>recallSpot(map.visualId,map.spawn,p=>isWalkable(map,p.x,p.y)));
  const me=useRef(player);
  const [panel,show]=useState(null);
  const kind=panel?.kind, gate=kind==='trail'?gateDetails(state,panel.id):null;
  const hint=directions(state);
  const people=useStreetLife(town,true,me,worldClock(state).hour,!!panel,
    actor=>show({kind:'neighbour',actor}),state.settings?.lightTown);
  const back=()=>navigate(town.id==='sunkist'?'hub':'district');
  const board=()=>show({kind:'board'});
  const roads=()=>show({kind:'roads'});
  const move=dir=>{
    if(panel)return false;
    const p=me.current,x=p.x+(dir==='right')-(dir==='left'),y=p.y+(dir==='down')-(dir==='up');
    const walk=isWalkable(map,x,y);
    if(walk&&!people.pass(p,{x,y}))return false;
    me.current={x:walk?x:p.x,y:walk?y:p.y,facing:dir};
    setPlayer(me.current);
    rememberSpot(map.visualId,me.current);
    if(walk)return true;
    const at=interactionFrom(map,x,y,p);
    if(!at)return false;
    playSfx('confirm');
    if(at.kind==='return')back();
    else show(at);
    return false;
  };
  function start() {
    if(!gate||!localTrail(state,gate.id))return;
    dispatch({type:'SET_TRAIL',payload:{routeId:gate.id}});
    navigate('route',{from:'junction'});
  }
  function walk(target) {
    if(!roadOpen(state,target.id))return;
    dispatch({type:'TRAVEL_ROAD',payload:{id:target.id}});
    forgetSpot('route:session');
    forgetSpot(target.id==='sunkist'?'hub':target.id);
    navigate(target.id==='sunkist'?'hub':'district');
  }
  const onward=town.id==='pinecross'?towns[0]:next;
  const canLeave=onward&&roadOpen(state,onward.id);
  const actions=[
    {value:'board',label:'Trail board',onPress:board,sublabel:'Gates, mileage and destinations'},
    {value:'roads',label:'Roads out of town',onPress:roads,sublabel:hint},
    {value:'station',label:'Town stops',onPress:()=>navigate('station'),sublabel:'Save a stop or call a taxi'},
    {value:'return',label:'Back to '+town.name,onPress:back},
  ];
  return <>
    <WorldScreen map={map} player={player} onMove={move} place={map.name} objective={hint}
      prominentObjective stationGuide={map.stations} showControl={!panel} townResidents={people.actors}
      residentAction={people.action} onResidentApproach={people.approach}
      status={<CompanionStatus companion={companion} stats={state.stats}/>}
      menu={actions} onSelect={item=>item.onPress()}/>
    {panel&&<Modal visible transparent animationType="fade" onRequestClose={()=>show(null)}>
      <View style={{flex:1,backgroundColor:'#110e0b99',justifyContent:'center',alignItems:'center',padding:12}}>
        <View style={{width:'100%',maxWidth:480,maxHeight:'94%',backgroundColor:'#2b1d16',borderWidth:2,
          borderColor:'#ba9357',borderRadius:10,overflow:'hidden'}}>
          <ScrollView key={kind} contentContainerStyle={{padding:12,gap:9}}>
            <PixelText size="tiny" color={tokens.accent} style={{letterSpacing:2,fontWeight:'800'}}>{town.name.toUpperCase()}</PixelText>
            {kind==='board'&&<>
              <PixelText size="heading" color={tokens.textOnDark}>Trail board</PixelText>
              <PixelText size="small" color={tokens.textOnDarkDim}>{hint}</PixelText>
              {map.gates.map(g=><Listing key={g.id} gate={gateDetails(state,g.id)}
                choose={()=>show({kind:'trail',id:g.id})}/>)}
              <TrailAction label="Roads out of town" tone="primary" onPress={roads}/>
            </>}
            {gate&&<>
              <PixelText size="heading" color={tokens.textOnDark}>{gate.route.name}</PixelText>
              <Image source={art(gate.id)} fadeDuration={0} style={{width:'100%',height:136,borderRadius:5}}/>
              <FieldCard title={gate.direction+' gate · '+gate.route.biomeName} tone="paper"
                caption={status(gate)+' · Lv '+gate.level+' · '+Number(gate.progress.miles||0).toFixed(2)+' / '+gate.route.miles+
                  ' mi · '+(gate.progress.reps||0)+' / '+gate.route.reps+' reps'}>
                <PixelText size="small">{gate.unlock}</PixelText>
              </FieldCard>
              {gate.open?<TrailAction tone="accent" label={'Enter '+gate.route.name} onPress={start}/>:
                <FieldCard title="Gate closed" caption={gate.locked}/>}
              <TrailAction tone="primary" label="Compare all trails" onPress={board}/>
            </>}
            {kind==='neighbour'&&<>
              <FieldCard title={panel.actor.name+' · '+panel.actor.role} caption={panel.actor.words} tone="paper"/>
              <TrailAction label="Ask about the trails" sublabel={hint} onPress={board} tone="accent"/>
            </>}
            {kind==='roads'&&<>
              <FieldCard title={next?'Next stop · '+next.name:'The last town'} caption={hint} tone="paper"/>
              {canLeave&&<TrailAction label={'Walk to '+onward.name} tone="accent"
                sublabel={town.id==='pinecross'?'South Tunnel begins at the far end of Sunkist Lane.':'Take the connecting road.'}
                onPress={()=>walk(onward)}/>}
              {town.id==='alder'&&<TrailAction label="Walk to cave entrance" onPress={()=>{
                rememberSpot('alder',DISTRICTS.alder.anchors.caveEntrance);
                navigate('district');
              }} tone="primary"/>}
              <TrailAction label="Town stops" tone="primary" sublabel="Return roads, cave entrances and taxi" onPress={()=>navigate('station')}/>
              <TrailAction label="Trail board" tone="paper" onPress={board}/>
            </>}
          </ScrollView>
          <TrailAction style={{margin:10,marginTop:2}} label={'Back to '+map.name} tone="quiet" onPress={()=>show(null)}/>
        </View>
      </View>
    </Modal>}
  </>;
}
