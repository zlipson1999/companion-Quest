import {villageLife,villages} from '../data/roadVillages';
import useStreetLife from '../state/useStreetLife';
import { directions } from '../data/trailAccess';
import LocalTrails from '../components/LocalTrails';
import VenueFeature from '../components/VenueFeature';
import Errand from '../components/Errand';
import {venues} from '../data/districtRooms';
import {leaders,trainerBattle} from '../data/duels';
import React,{useEffect,useLayoutEffect,useState,useRef} from 'react';
import {View,Modal,ScrollView} from 'react-native';
import {WorldScreen,FieldCard,TrailAction,PixelButton,CompanionStatus} from '../components';
import {useGame,useCompanion} from '../state';
import {useNav} from './navContext';
import {recallSpot,rememberSpot} from './placeMemory';
import {CAVERNS,arrival} from '../data/glimmerdeep';
import {visitCounter} from '../data/neighbours';
import {isWalkable,interactionFrom} from '../data/maps';
import {whereabouts,localTrail} from '../data/travel';
import {DISTRICTS,localToken,signalKeys,wares,waterfrontBattle} from '../data/districts';
import {worldClock} from '../state/livingClock';
import {playSfx} from '../audio';

export default function DistrictScreen(){
  const {state,dispatch}=useGame(), companion=useCompanion();
  const {navigate,toBattle}=useNav();
  const {town}=whereabouts(state),id=town.id,port=id==='alder', street=DISTRICTS[id]||villages[id],local=villageLife[id];
  const [steps,step]=useState([]);
  const worked=state.meta.shifts?.[id]===worldClock(state).dayKey;
  const [room,enter]=useState(null);
  const [trailPanel,showTrails]=useState(null);
  const map=room||street;
  const book=state.meta.districts?.[id]||{}, day=worldClock(state).dayKey;
  const [player,place]=useState(()=>recallSpot(id,map.spawn,p=>isWalkable(map,p.x,p.y)));
  const me=useRef(player),busy=useRef(false);
  const trailDeparture=useRef({mounted:false,leaving:false});
  useLayoutEffect(()=>{
    const visit=trailDeparture.current;
    visit.mounted=true;visit.leaving=false;
    return ()=>{visit.mounted=false;};
  },[]);
  const [door,setDoor]=useState(null),[text,say]=useState(''),[cast,line]=useState(null),[taps,tap]=useState(0);
  const people=useStreetLife(town,false,me,worldClock(state).hour,!!room||!!door||!!trailPanel,a=>{
    busy.current=true;
    say('');
    setDoor({kind:'neighbour',label:a.name,name:a.role,words:a.words});
  },state.settings?.lightTown);
  const kind=door?.kind,ready=book[signalKeys[id]];
  const switchMap=target=>{
    const spot=target?target.spawn:recallSpot(id,street.spawn,p=>isWalkable(street,p.x,p.y));
    me.current=spot;place(spot);enter(target);busy.current=false;playSfx('confirm');
  };
  const move=dir=>{
    if(door||trailPanel||busy.current)return false;
    const p=me.current,x=p.x+(dir==='right')-(dir==='left'),y=p.y+(dir==='down')-(dir==='up');
    if(room && map.grid[y]?.[x]==='X'){switchMap(null);return false;}
    const walk=isWalkable(map,x,y);
    if(!room&&walk&&!people.pass(p,{x,y}))return false;
    me.current={x:walk?x:p.x,y:walk?y:p.y,facing:dir};place(me.current);if(!room)rememberSpot(id,me.current);
    if(walk)return true;
    const d=interactionFrom(map,x,y,p);
    if(!d)return false;
    busy.current=true;
    if(!room && venues[id]?.[d.kind]){switchMap(venues[id][d.kind]);return false;}
    playSfx('confirm');
    if(d.kind==='trail'){enterTrail(d.id);return false;}
    if(d.kind==='exit'){
      if(port){
        dispatch({type:'TRAVEL_STEP',payload:{id:'windrise'}});
        rememberSpot('caverns',arrival(CAVERNS.windrise,false));
        navigate('caverns');
      }else navigate('station');
      return false;
    }
    if(d.kind==='taxi'){navigate('taxi');return false;}
    const reading=d.kind==='postbox'&&visitCounter(state,'postbox');
    if(reading?.changes)dispatch({type:'LANE_PASSAGE',payload:{id:'postbox'}});
    setDoor(reading?{...d,words:reading.text}:d);say('');tap(0);step([]);return false;
  };
  function enterTrail(routeId){
    const visit=trailDeparture.current;
    if(!visit.mounted||visit.leaving)return;
    if(!localTrail(state,routeId)){showTrails({id:routeId});busy.current=false;return;}
    visit.leaving=true;busy.current=true;
    showTrails(null);
    dispatch({type:'SET_TRAIL',payload:{routeId}});
    navigate('route',{from:'town'});
  }
  const close=()=>{setDoor(null);line(null);busy.current=false;};
  const run=(name,params)=>{close();navigate(name,params);};
  const act=(key,payload)=>dispatch({type:'TOWN_'+key,payload});
  const face=rare=>{if(!companion)return;close();playSfx('encounter');toBattle(waterfrontBattle(id,rare));};
  useEffect(()=>{
    if(cast!=='wait'&&cast!=='bite')return undefined;
    const handle=setTimeout(()=>{
      if(cast==='wait'){line('bite');playSfx('confirm');}
      else {line(null);say('A swirl, then silence. Cast again when you’re ready.');}
    },cast==='wait'?1050+Math.random()*1900:3300);
    return ()=>clearTimeout(handle);
  },[cast]);
  const castLine=()=>{
    if(!cast){line('wait');say('Watch the float. Reel in when it dips.');return;}
    if(cast==='wait'){line(null);say('Too soon. Wait for the float to dip.');return;}
    line(null);act('CATCH');say('A glint of sea glass! Something brushes the pilings underneath you.');
    face(false);
  };
  const instructions={
    neighbour:door?.words,memo:door?.words,lumber:door?.words,postbox:door?.words,
    hall:local?.objective,
    craft:worked?local?.done:local?.task,
    gym:'I race the tide from here to the lighthouse. Pick a training session or meet my team.',
    lodge:'Follow the tracks in the snow. A forked print, a round paw, then a forked print again. Find the tracks for a pinecone.',
    inn:'Your team can rest here. I’ll mark your current local trail in the inn register.',
    research:book.lens?'The glass bends blue light into three bands. Fit the lens at the lighthouse.':book.landings||state.meta.lane?.passage?.stones?.mirror?'A fine sample! I can turn that into a lens for our beacon.':'Bring back sea glass from the pier or a River Pearl rubbing from Mirror Lake.',
    market:'I’ll take one piece of '+localToken(id)+' or Quest Credits for supplies. You have '+(book.tokens||0)+' '+localToken(id)+' and '+state.credits+' credits.',
    timber:book.wood?'You have enough wood. Take it up to Ida at the mill.':'A sound strip of cedar lies under the logs.',
    mill:book.gear?'Take the replacement cog to the Signal Cabin.':book.wood?'That cedar will make a fine new gear.':'Bring me a dry piece of cedar from the timber yard, west of the lower road.',
    pier:cast==='bite'?'The float just dipped!':cast==='wait'?'The float is still. Wait for a bite.':'There are bubbles beneath the old pier. Land a catch for sea glass and a wild encounter.',
    beacon:ready?'The beacon sweeps the bay. A rare companion answers its call.':book.lens?'Match the flashes carved on the lens. Two short, then one long.':'The light went out. Ask Dr. Ines for a replacement lens.',
    signal:ready?'The valley answers. There’s a new visitor in the pines.':book.gear?'The signal wheel is fixed. Sound one long note and two short ones.':'Ida can cut a new gear at the mill.',
  };
  const rhythm=kind==='lodge'?['Fork','Paw','Fork']:port?['Short','Short','Long']:['Long','Short','Short'];
  const sequence=note=>{
    if(note!==rhythm[taps]){tap(0);say('Try again from the beginning.');return;}
    playSfx('confirm');
    if(taps<2){tap(taps+1);say('Correct · '+(taps+1)+' of 3');return;}
    tap(0);
    if(kind==='lodge'){act('TRACK',{day});say('You followed the trail to a hollow pine and found a pinecone.');}
    else{act('SIGNAL');say(port?'The beacon shines again. A trail of bubbles moves toward shore.':'The whistle echoes above the falls. The pines begin to rustle.');}
  };
  const option=(label,onPress,disabled=false,sub)=> <TrailAction key={label} label={label} tone="paper" sublabel={sub} disabled={disabled} onPress={onPress}/>;
  const study=()=>{const found=state.party.filter(m=>m.strain).map(m=>m.strain);
    say('Field notes · '+Object.keys(state.dex||{}).length+' species recorded. '+(found.length?'Rare forms with you · '+found.join(', '):'Watch for Cindervein in Lantern Hollow, Moonpearl at Mirror Lake and Violetwind at Windrise Steps.'));};
  const slots=kind==='beacon'||kind==='signal';
  return <>
    <WorldScreen key={map.visualId} map={map} player={player} onMove={move} place={room?.label||town.name} townResidents={room?map.actors:people.actors}
      residentAction={!room&&people.action} onResidentApproach={room?undefined:people.approach}
      status={<CompanionStatus companion={companion} stats={state.stats}/>} showControl={!door&&!trailPanel}
      stationGuide={map.stations} objective={room?room.objective:local?local.objective:port?'Fish at the pier, visit the observatory, then relight the beacon.':'Take cedar to the mill, then repair the mountain signal.'}
      menu={room?[{label:'Back outside',value:'street',sublabel:town.name},{label:'Bag',value:'bag'}]:[{label:'Local trails',value:'trails',sublabel:directions(state)},{label:'Town stops',value:'station',sublabel:'Trails and roads'},{label:'The Missing Chorus',value:'story'},{label:'Lane Taxi',value:'taxi'}]}
      onSelect={item=>item.value==='street'?switchMap(null):item.value==='trails'?showTrails({id:null}):navigate(item.value)}/>
    {trailPanel&&<LocalTrails state={state} gates={street.gates} selected={trailPanel.id}
      onSelect={routeId=>showTrails({id:routeId})} onEnter={enterTrail} onClose={()=>showTrails(null)}/>}
    {door && <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={{flex:1,backgroundColor:room?'#11202ac2':'#11202a2a',justifyContent:room?'center':'flex-end',alignItems:'center',padding:16}}>
        <ScrollView style={{width:'100%',maxWidth:530,maxHeight:room?'95%':'46%',flexGrow:0}}>
          <FieldCard title={door.label+(door.name?' · '+door.name:'')} caption={instructions[kind]}>
            <View style={{gap:9}}>
              {!!text && <FieldCard tone="paper" pad={10} caption={text}/>}
              {kind==='venueFeature'&&<VenueFeature id={door.feature}/>}
              {kind==='neighbour' && <>
                <FieldCard tone="paper" title={town.name+' trails'} caption={directions(state)}/>
                {option('Ask about local trails',()=>{close();showTrails({id:null});})}
              </>}
              {kind==='hall' && <>
                <Errand/>
                {option('Read the signal book',()=>run('story'))}
              </>}
              {kind==='craft'&&!worked&&local.choices.map((label,i)=>option(label,()=>{
                if(local.answer[steps.length]!==i){step([]);say('Let’s start over. '+local.task);return;}
                const input=[...steps,i];
                step(input);
                if(input.length===3){
                  dispatch({type:'VILLAGE_SHIFT',payload:{id,input}});say('Come back tomorrow for another shift.');
                }else say(input.map(n=>local.choices[n]).join(' · ')+' · '+input.length+'/3');
              }))}
              {kind==='gym' && <>
                {option('Runner’s Warm-Up',()=>run('workout',{workoutId:'runnerswarmup'}))}
                {option('Quick HIIT',()=>run('workout',{workoutId:'hiit'}))}
              </>}
              {kind==='lodge' && option('Strength Circuit',()=>run('workout',{workoutId:'strength'}))}
              {(kind==='gym'||kind==='lodge') && option(state.meta.seals?.[id]?leaders[id].pin+' seal earned':'Challenge '+leaders[id].name,()=>{close();toBattle(trainerBattle(id));},!companion||!!state.meta.seals?.[id], 'Lv. '+leaders[id].level+' · Match their rhythm to soften counters.')}
              {kind==='inn' && option('Rest and save here',()=>{dispatch({type:'HEAL_FULL'});dispatch({type:'TRAVEL_SAVE'});say('Your team has full Resolve. Your return point is '+town.name+'.');})}
              {kind==='market' && wares[id].map(([item,name,cost])=> <View key={item} style={{gap:5}}>
                {option(name+' · 1 '+localToken(id),()=>{act('TRADE',{item});say(name+' packed.');},!book.tokens)}
                {option(name+' · '+cost+' credits',()=>{act('TRADE',{item,cash:true});say(name+' packed.');},state.credits<cost)}
              </View>)}
              {kind==='research' && <>
                {option('Identify sightings',study)}
                {option('Open species index',()=>run('index'))}
                {!book.lens && option('Fit a polished lens',()=>{act('RESEARCH');say('You pack the beacon lens.');},!book.landings&&!state.meta.lane?.passage?.stones?.mirror)}
              </>}
              {kind==='timber' && !book.wood && option('Gather cedar',()=>{act('TIMBER');say('Cedar and a pinecone packed.');})}
              {kind==='mill' && !book.gear && option('Cut a replacement cog',()=>{act('REPAIR');say('Signal gear packed.');},!book.wood)}
              {kind==='pier' && option(!cast?'Cast line':cast==='bite'?'Reel in!':'Waiting for a bite…',castLine,!companion)}
              {(kind==='lodge' && book.tracked!==day || slots&&!ready&&(port?book.lens:book.gear)) && [...new Set(rhythm)].map(note=>option(note,()=>sequence(note)))}
              {kind==='lodge' && book.tracked===day && <FieldCard tone="paper" caption="You tracked the forest visitor today. Come back tomorrow."/>}
              {slots && ready && option('Answer the call',()=>face(true),!companion)}
              <PixelButton label={room?'Back to the room':kind==='market'?'Leave the stall':'Keep walking'} tone="gold" onPress={close}/>
            </View>
          </FieldCard>
        </ScrollView>
      </View>
    </Modal>}
  </>;
}
