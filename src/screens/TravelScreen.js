import { junctions, directions } from '../data/trailJunctions';
import {villageLife} from '../data/roadVillages';
import Errand from '../components/Errand';
import React, { useState, useRef } from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import { Screen, FieldCard, PixelButton, PixelText, TrailAction } from '../components';
import { useGame } from '../state';
import { useNav } from './navContext';
import { playSfx } from '../audio';
import { tokens } from '../theme';
import { getRoute, trailGateRoute } from '../data/routes';
import { LANE_MAP, EAST } from '../data/neighbours';
import { DISTRICTS } from '../data/districts';
import { towns, townById, whereabouts, roadOpen, taxiPlan, localTrail, townChallenge, travelReducer } from '../data/travel';
import { rememberSpot, forgetSpot } from './placeMemory';

const views=require('../../assets/handheld-world/glimmerdeep/road-stops.png');
const column={flexGrow:1,flexBasis:300,gap:12};
const rows={gap:8};
const button={marginTop:8};
export function Postcard({index}) {
  return <View style={{aspectRatio:2,width:'100%',overflow:'hidden',borderWidth:2,borderColor:tokens.frame,borderRadius:5}}>
    <Image source={views} fadeDuration={0} accessible={false} resizeMode="stretch"
      style={{position:'absolute',width:'202%',height:'404%',left:(-0.5-index%2*101)+'%',top:(-0.5-Math.floor(index/2)*101)+'%'}}/>
  </View>;
}

function setDown(stop,transfer) {
  forgetSpot('route:session');
  if (stop.id==='alder') {
    forgetSpot('caverns');
    rememberSpot('alder',transfer?DISTRICTS.alder.anchors.caveEntrance:DISTRICTS.alder.spawn);
  } else if (stop.id==='sunkist') {
    if (transfer) rememberSpot('hub',{...LANE_MAP.anchors.fromTunnel,facing:'up'});
    else forgetSpot('hub');
  }
}

export default function TravelScreen() {
  const {state,dispatch,saveError}=useGame();
  const {route,navigate,goBack}=useNav();
  const taxi=route.name==='taxi';
  const {town,saved,visited,chamber}=whereabouts(state);
  const [message,say]=useState('');
  const [choice,choose]=useState(null);
  const scroll=useRef(null);
  const {width}=useWindowDimensions();
  const wide=width>=750;
  const landmark=town.id==='sunkist'?'hub':town.id==='alder'?'district':null;
  const neighbors=towns.filter(t=>t.side===town.side && Math.abs(t.tier-town.tier)===1);
  const savedName=townById(saved?.town)?.name;
  const savedTrail=saved?.trail && getRoute(saved.trail);
  const savedText=savedName ? savedName+(savedTrail?' · '+savedTrail.name:'') : 'Save a town stop to return here later.';
  const edge=town.id==='sunkist' || town.id==='alder';
  const plan=choice && taxiPlan(state,choice.id);
  const target=choice && townById(choice.id);
  const change=(action)=>{
    if (travelReducer(state,action)===state) return false;
    dispatch(action);
    playSfx('confirm');
    return true;
  };
  const walk=t=>{
    if (!change({type:'TRAVEL_ROAD',payload:{id:t.id}})) return;
    setDown(t,false);
    if(t.id!=='sunkist')return navigate('district');
    say('You reach '+t.name+' on foot. Lane Taxi now knows this stop.');
    scroll.current?.scrollTo({y:0,animated:false});
  };
  const hail=(id,resume=false)=>{
    if (!taxiPlan(state,id)) return;
    choose({id,resume});
    scroll.current?.scrollTo({y:0,animated:false});
  };
  const ride=()=>{
    if (!plan || !change({type:'TRAVEL_TAXI',payload:choice})) return;
    setDown(plan.stop,plan.transfer);
    if (plan.transfer) return navigate(plan.stop.id==='sunkist'?'hub':'district');
    if (choice.resume && savedTrail && plan.stop.trails.includes(savedTrail.id)) return navigate('route');
    navigate(plan.stop.id==='sunkist'?'hub':'district');
  };
  const save=()=>{
    if (change({type:'TRAVEL_SAVE'})) say('Return point marked at '+town.name+'. Find it under Phone in your bag.');
  };
  const enterTrail=id=>{
    if (!localTrail(state,id)) return;
    dispatch({type:'SET_TRAIL',payload:{routeId:id}});
    navigate('route');
  };
  const cross=()=>{
    setDown(town,true);
    navigate(landmark);
  };
  const visitHall=()=>{
    rememberSpot('hub',EAST.leagueHall.approach);
    navigate('cottage',{east:'leagueHall'});
  };
  const destinations=towns.filter(t=>visited[t.id] && t.id!==town.id);
  const title=taxi?'Lane Taxi':town.name;
  const controls=<View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
    {taxi ? <PixelButton size="small" label="Hang up" tone="dark" onPress={goBack}/> : <>
      {landmark && <PixelButton size="small" label={town.id==='sunkist'?'Back to the lane':'Return to the harbor'} tone="dark" onPress={()=>navigate(landmark)}/>}
      <PixelButton label="Bag" size="small" tone="dark" onPress={()=>navigate('bag')}/>
      <PixelButton label="The Missing Chorus" size="small" tone="dark" onPress={()=>navigate('story')}/>
      <PixelButton label="World map" size="small" tone="dark" onPress={()=>navigate('world')}/>
      <PixelButton label="Title" size="small" tone="dark" onPress={()=>navigate('title')}/>
    </>}
  </View>;
  return <Screen style={{padding:12}}>
    <ScrollView ref={scroll} contentContainerStyle={{alignItems:'center',paddingBottom:28}}>
      <View style={{width:'100%',maxWidth:1000,gap:12}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}}>
          <PixelText size="heading" color={tokens.textOnDark}>{title}</PixelText>
          {controls}
        </View>
        <View style={{flexDirection:wide?'row':'column',alignItems:'stretch',gap:12}}>
          <View style={wide?column:{gap:12}}>
            <FieldCard tone="ink" pad={9}>
              <Postcard index={taxi?7:town.tier}/>
              <PixelText size="small" color={tokens.textOnDark} style={{margin:8}}>
                {taxi ? town.name+' · '+(town.side==='east'?'Eastern':'Western')+' road' : town.note}
              </PixelText>
            </FieldCard>
            {saveError || message ? <FieldCard tone="paper" title={saveError || message}/> : null}
            {taxi ? (plan && <FieldCard tone="paper" title={plan.transfer?'Change at '+plan.stop.name:'Ride to '+target.name}
              caption={plan.transfer ? 'The road ends at '+plan.stop.name+'. Cross Glimmerdeep on foot, then call again for '+target.name+'.'
                : choice.resume && savedTrail ? 'Continue your walk on '+savedTrail.name+'.' : 'The driver will meet you at the stand. Rides are free.'}>
              <TrailAction label={plan.transfer && plan.stop===town?'Walk to the cave entrance':'Ride to '+plan.stop.name} tone="accent" onPress={ride}/>
              <PixelButton label="Choose another stop" size="small" style={button} tone="plain" onPress={()=>choose(null)}/>
            </FieldCard>) : <>
              {town.id!=='sunkist' && <TrailAction label={'Explore '+town.name} tone="accent" sublabel={villageLife[town.id]?.objective||(town.id==='alder'?'Harbor Gym, pier and lighthouse':'Ranger lodge, mill and signal cabin')} onPress={()=>navigate('district')}/>}
              <TrailAction label="Trail junction" tone="primary" sublabel={junctions[town.id].name+' · '+directions(state)} onPress={()=>navigate('junction')}/>
              <Errand/>
              <FieldCard tone="paper" title="Return point" caption={savedText}>
                <View style={rows}>
                  <TrailAction label="Save this stop" sublabel="Remember this town and your current local trail" tone="paper" onPress={save}/>
                  <TrailAction label="Call a taxi" sublabel="Bag → Phone · Free rides to visited towns" tone="accent" onPress={()=>navigate('taxi')}/>
                </View>
              </FieldCard>
              {town.id==='sunkist' && <FieldCard tone="paper" title="Sunkist Lane">
                <View style={rows}>
                  <TrailAction label="Quest Fitness" sublabel="Train with your team" tone="paper" onPress={()=>navigate('gym')}/>
                  <TrailAction label="Town Hall" sublabel="League Hall · Survey and travel desks" tone="paper" onPress={visitHall}/>
                  <TrailAction label="Go home" sublabel="Rest upstairs" tone="paper" onPress={()=>navigate('rest')}/>
                </View>
              </FieldCard>}
            </>}
          </View>
          <View style={wide?column:{gap:12}}>
            {taxi ? <>
              <FieldCard tone="paper" title="Where to?" caption={chamber?'No pickup underground. Walk to the next town.':'The road stops at Glimmerdeep. Your driver can take you to the nearest entrance.'}>
                <View style={rows}>
                  {town.id!=='sunkist' && <TrailAction label="Go home · Sunkist Lane" tone="accent" disabled={!taxiPlan(state,'sunkist')}
                    sublabel={town.side==='east'?'Change at Alder Reach · Cross on foot':'Home, gym and Town Hall'} onPress={()=>hail('sunkist')}/>}
                  {saved && <TrailAction label="Return to saved stop" sublabel={savedText} tone="primary" disabled={!taxiPlan(state,saved.town)} onPress={()=>hail(saved.town,true)}/>}
                  {destinations.filter(t=>t.id!=='sunkist').map(t=><TrailAction key={t.id} label={t.name} tone="paper"
                    disabled={!taxiPlan(state,t.id)} sublabel={t.side===town.side?'Direct ride':'Via '+(town.side==='east'?'Alder Reach':'Sunkist Lane')+' · Cave crossing on foot'} onPress={()=>hail(t.id)}/>)}
                  {!destinations.length && <PixelText size="small">You’re at your first stop. Visit another town on foot to add it here.</PixelText>}
                </View>
              </FieldCard>
              <PixelButton label="View town stops" tone="dark" disabled={!!chamber} onPress={()=>navigate('station')}/>
            </> : <>
              <FieldCard tone="paper" title="Local trails" caption="Finish each Keeper or Warden challenge to open the next trail.">
                <View style={rows}>
                  {town.trails.map(id=>{
                    const r=getRoute(id),p=state.trails.progress[id];
                    const open=localTrail(state,id), difficulty=townChallenge(id,p?.miles);
                    return <TrailAction key={id} label={r.name+' · Lv. '+difficulty.level}
                      tone={open && id===state.trails.activeId?'accent':'paper'} disabled={!open}
                      sublabel={open ? (p?.pin?'Cleared · ':'')+Number(p?.miles || 0).toFixed(1)+' / '+r.miles+' mi · '+(p?.reps || 0)+' / '+r.reps+' reps'
                        : 'Clear '+trailGateRoute(id)?.name+' first'} onPress={()=>enterTrail(id)}/>;
                  })}
                </View>
              </FieldCard>
              <FieldCard tone="paper" title="Roads out of town" caption="Walking between stops never adds workout miles.">
                <View style={rows}>
                  {edge && <TrailAction tone="primary" label={town.id==='sunkist'?'South Tunnel → Alder Reach':'Glimmerdeep → Sunkist Lane'}
                    sublabel="Go to the entrance and cross on foot" onPress={cross}/>}
                  {neighbors.map(t=><TrailAction key={t.id} tone="paper" label={'Walk to '+t.name} disabled={!roadOpen(state,t.id)}
                    sublabel={roadOpen(state,t.id) ? (visited[t.id]?'Visited · Taxi available':'First visit unlocks a taxi stop') : 'Clear '+trailGateRoute(t.trails[0])?.name+' first'} onPress={()=>walk(t)}/>)}
                </View>
              </FieldCard>
            </>}
          </View>
        </View>
      </View>
    </ScrollView>
  </Screen>;
}
