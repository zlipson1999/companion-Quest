import React,{useEffect,useRef,useState} from 'react';
import {View, ScrollView, TextInput, Platform} from 'react-native';
import PixelText from './PixelText';
import Screen from './Screen';
import FieldCard from './FieldCard';
import PixelButton from './PixelButton';
import PixelSprite from './PixelSprite';
import { IllustratedSprite, WorldMaterial } from './IllustratedWorld';
import { tokens } from '../theme';
import { cue } from '../audio/livingSound';
import { grounds, fires, meeting, freshRelay, advanceRelay, validRelay, relayWon, parseSignal, signalCard } from '../state/lanternRelay';

const colors=['#ffcc5f','#72eff1'];
const pad={flex:1,paddingHorizontal:1};
const row={flexDirection:'row',gap:5,alignItems:'center'};
const names=['Gold','Blue'];
const stepKeys={w:[0,'u'],a:[0,'l'],s:[0,'d'],d:[0,'r'],ArrowUp:[1,'u'],ArrowLeft:[1,'l'],ArrowDown:[1,'d'],ArrowRight:[1,'r']};
const labelColor=tokens.textOnDark;
const Board=React.memo(function Board({s}){
  return <View pointerEvents="none" style={{position:'absolute',width:11*s,height:9*s,overflow:'hidden',backgroundColor:'#52653d'}}>
    <WorldMaterial width={11*s} height={9*s} material="laneGrass" pitch={4*s}/>
    <WorldMaterial width={s} height={9*s} material="laneWater" pitch={2*s} style={{position:'absolute',left:5*s,top:0}}/>
    <WorldMaterial material="wood" width={3*s} height={s} pitch={s*2} style={{position:'absolute',left:4*s,top:s*4}}/>
    {grounds.map((line,y)=>[...line].map((c,x)=>c==='T'?
      <IllustratedSprite key={11*y+x} name={(x+3*y)%3?'lanePine':'laneBroadleaf'} width={s*1.35} height={s*1.52}
        style={{position:'absolute',left:(x-.18)*s,top:(y-.44)*s}}/>:null))}
    {meeting.map((p,i)=><View key={p} style={{position:'absolute',left:(p%11+.1)*s,top:4.1*s,width:s*.8,height:s*.8,borderColor:colors[i],borderWidth:2,borderRadius:s*.5}}/>)}
  </View>;
});
function Field({game,send,role,reset}){
  const [sz,resize]=useState(25);
  const s=Math.max(15,Math.floor(sz));
  const win=relayWon(game);
  useEffect(()=>{
    if(Platform.OS!=='web')return undefined;
    const key=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      const value=stepKeys[e.key]||stepKeys[e.key.toLowerCase()];
      if(value){e.preventDefault();send(role==='couch'?value[0]:Number(role==='guest'),value[1]);}
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  return <>
    <PixelText size="small" color={labelColor} accessibilityLiveRegion="polite">{win?'Six lights! You met at the bridge in '+game.moves+' steps.':(role==='couch'?'Gold uses WASD. Blue uses arrows.':role==='host'?'You are Gold.':'You are Blue.')+' Light your three lanterns, then stand on the two bridge rings.'}</PixelText>
    <View onLayout={e=>resize(Math.min(47,e.nativeEvent.layout.width/11))} style={{alignItems:'center'}}>
      <View style={{width:11*s,height:9*s,overflow:'hidden',borderRadius:5}}>
        <Board s={s}/>
        {fires.map((p,i)=><View key={p} style={{position:'absolute',left:p%11*s,top:Math.floor(p/11)*s,width:s,height:s,alignItems:'center',justifyContent:'center',
          borderRadius:s,backgroundColor:(game.bright&(1<<i))?colors[i<3?0:1]+'cc':'#2b203465',borderColor:colors[i<3?0:1],borderWidth:2}}>
          <IllustratedSprite name="laneLantern" width={s*.83} height={s*.94} opacity={game.bright&(1<<i)?1:.53}/>
        </View>)}
        {game.feet.map((p,i)=><View key={i} style={{position:'absolute',left:(p%11-.1)*s,top:(Math.floor(p/11)-.37)*s,width:s*1.2,height:s*1.37,alignItems:'center',justifyContent:'flex-end'}}>
          <View style={{position:'absolute',bottom:0,width:s,height:.28*s,borderRadius:s,backgroundColor:colors[i]}}/>
          <PixelSprite spriteKey={i?'dewbble':'pebblepup'} size={s*1.06} flip={!i} />
        </View>)}
      </View>
    </View>
    {[0,1].filter(i=>role==='couch'||i===Number(role==='guest')).map(i=>
      <View style={row} key={i}><PixelText size="small" color={colors[i]}>{names[i]} {fires.slice(i*3,i*3+3).filter((_,n)=>game.bright&(1<<(i*3+n))).length}/3</PixelText>
        {['l','u','d','r'].map((dir,k)=><PixelButton key={dir} size="small" tone="dark" style={pad} label={['←','↑','↓','→'][k]} onPress={()=>send(i,dir)} />)}
      </View>)}
    {win&&role!=='guest'?<PixelButton label="Play again" onPress={reset}/>:null}
  </>;
}

export default function LanternRelay({close}){
  const [role,setRole]=useState('');
  const [status,setStatus]=useState('');
  const [open,setOpen]=useState(false);
  const [signal,write]=useState('');
  const [input,paste]=useState('');
  const [game,paint]=useState(freshRelay);
  const room=useRef(null);
  const board=useRef(game);
  const peerAvailable=typeof RTCPeerConnection!=='undefined';
  const tabsAvailable=Platform.OS==='web' && typeof BroadcastChannel!=='undefined' && typeof crypto!=='undefined' && !!crypto.getRandomValues;
  const connected=peerAvailable||tabsAvailable;
  function show(next){
    if(next.bright!==board.current.bright)cue('page');
    if(relayWon(next)&&!relayWon(board.current))cue('grow');
    board.current=next;
    paint(next);
  }
  function disconnect(){
    const old=room.current;
    room.current=null;
    clearTimeout(old?.deadline);
    old?.wire?.close();old?.peer?.close();
  }
  useEffect(()=>()=>disconnect(),[]);
  function abandon(){disconnect();write('');paste('');setRole('');setOpen(false);setStatus('');show(freshRelay());}
  function publish(next){
    show(next);
    const wire=room.current?.wire;
    if(wire?.readyState==='open')wire.send(JSON.stringify(next));
  }
  function send(who,dir){
    if(role==='guest'){
      const w=room.current?.wire;
      if(w?.readyState==='open')w.send(dir);
    }else publish(advanceRelay(board.current,who,dir));
  }
  function bind(session,channel){
    if(room.current!==session||session.wire||channel.label!=='lights'){channel.close();return;}
    session.wire=channel;
    channel.onopen=()=>{
      if(room.current!==session)return;
      clearTimeout(session.deadline);
      setOpen(true);write('');paste('');setStatus('');
      if(session.host)publish(board.current);
    };
    channel.onclose=()=>{if(room.current===session){abandon();setStatus('Partner left the relay.');}};
    channel.onmessage=({data})=>{
      if(room.current!==session||typeof data!=='string'||data.length>128)return;
      if(session.host){if(/^[ulrd]$/.test(data))publish(advanceRelay(board.current,1,data));}
      else {try{const next=JSON.parse(data);if(validRelay(next))show(next);}catch{/* Ignore malformed moves. */}}
    };
  }
  function awaitLink(session) {
    clearTimeout(session.deadline);
    session.deadline=setTimeout(()=>{
      if(room.current===session&&session.wire?.readyState!=='open'){
        abandon();setStatus('No connection. Check the network or try two tabs in one browser.');
      }
    },25000);
  }
  // Same-browser play has a separate, explicit invitation. A second tab
  // never needs to send an IP address or a copy of its game save.
  function tabLink(host){
    try {
      const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
      const code=host?'CQTab.'+nonce():input.trim();
      if(!/^CQTab[.][0-9a-f]{24}$/.test(code))throw Error();
      const bus=new BroadcastChannel(code);
      const session={host,local:true};room.current=session;
      const id=nonce();
      let partner=null;
      const tell=(kind,data)=>bus.postMessage({id,to:partner,kind,data});
      let timer;
      const wire={label:'lights',readyState:'connecting',
        send:data=>tell('step',data),
        close:()=>{
          if(wire.readyState==='closed')return;
          wire.readyState='closed';clearInterval(timer);
          if(partner)tell('bye');
          bus.close();
        }};
      bind(session,wire);
      setRole(host?'host':'guest');paste('');
      setStatus(host?'Open the game in another tab in this browser. Choose Join relay with this card.':'Waiting for the host in this browser…');
      if(host)write(code);
      else awaitLink(session);
      let last=Date.now();
      bus.onmessage=({data:p})=>{
        if(!p||typeof p.id!=='string'||p.id===id||session!==room.current||(partner&&partner!==p.id))return;
        if(host&&p.kind==='hello'&&!partner){partner=p.id;tell('welcome');}
        else if(!host&&p.to===id&&p.kind==='welcome'&&!partner){partner=p.id;tell('ready');}
        else if(!partner||p.to!==id)return;
        last=Date.now();
        if(p.kind==='bye'){wire.onclose();return;}
        if(wire.readyState!=='open'&&(host?p.kind==='ready':p.kind==='welcome')){
          wire.readyState='open';wire.onopen();
        }
        if(wire.readyState==='open'&&p.kind==='step')wire.onmessage(p);
      };
      if(!host)tell('hello');
      timer=setInterval(()=>{
        if(!partner)return;
        if(Date.now()-last>90000){wire.onclose();return;}
        tell('ping');
      },5000);
    }catch{abandon();setStatus('Could not link the tabs. Try one screen.');}
  }
  async function start(host){
    if(!host&&tabsAvailable&&input.trim().startsWith('CQTab.'))return tabLink(false);
    let session;
    try{
      const offer=!host&&parseSignal(input,'offer');
      const peer=new RTCPeerConnection({iceServers:[]});
      session={peer,host};room.current=session;
      setRole(host?'host':'guest');setStatus('Preparing your link…');
      peer.onconnectionstatechange=()=>{
        if(room.current===session&&['disconnected','failed'].includes(peer.connectionState)){
          abandon();setStatus('Link lost. Try the same Wi-Fi, or share one keyboard.');
        }
      };
      if(host)bind(session,peer.createDataChannel('lights'));
      else {peer.ondatachannel=e=>bind(session,e.channel);await peer.setRemoteDescription(offer);}
      const code=await signalCard(peer,host);
      if(room.current===session&&session.wire?.readyState!=='open'){
        if(!peer.localDescription?.sdp.includes('a=candidate:')){
          abandon();setStatus('This browser has no local network route. Use two tabs or one screen.');return;
        }
        write(code);paste('');
        setStatus(host?'Give this invitation to your partner. Paste their reply below.':'Give this reply to the host. Keep this page open.');
      }
    }catch{if(!session||session===room.current){abandon();setStatus('Could not start. Check the invitation or use one keyboard.');}}
  }
  async function accept(){
    const session=room.current;
    try{
      const answer=parseSignal(input,'answer');
      await session.peer.setRemoteDescription(answer);
      if(session===room.current&&session.wire?.readyState!=='open'){paste('');write('');awaitLink(session);setStatus('Waiting for the other player…');}
    }catch{if(session===room.current)setStatus('Check the complete reply card.');}
  }
  const entry={backgroundColor:'#f9eed5',color:'#38241c',borderRadius:4,padding:8,height:64,fontSize:12};
  return <Screen maxWidth={580} style={{padding:12,gap:9}}>
    <View style={row}><PixelText style={{flex:1}} color={tokens.accent} size="heading">Lantern Relay</PixelText>
      <PixelButton label={role?'Leave relay':'Back'} tone="dark" size="small" onPress={()=>role?abandon():close()}/></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:12,paddingBottom:24}}>
      {open?<Field role={role} game={game} send={send} reset={()=>publish(freshRelay())}/>:<>
        {!role?<FieldCard title="Two friends, one bridge" tone="paper" pad={13}>
          <PixelText size="small">Guide Pebblepup and Drip through the grove. Share one screen or link two browsers on the same Wi-Fi. Practice only. No progress or rewards move between saves.</PixelText>
          <PixelButton label="Play on one screen" tone="gold" onPress={()=>{setRole('couch');setOpen(true);}}/>
        </FieldCard>:null}
        {connected?<FieldCard title="Private browser link" tone="paper" pad={13}>
          <View style={{gap:8}}>
            <PixelText size="small">Pair only with someone you trust. Link cards contain temporary network details and may reveal local addresses. Only game moves and board positions are shared during play. Neither camera nor microphone is used.</PixelText>
            {status?<PixelText size="label">{status}</PixelText>:null}
            {!role&&tabsAvailable?<PixelButton label="Link two tabs" size="small" tone="dark" onPress={()=>tabLink(true)}/>:null}
            {!role&&peerAvailable?<PixelButton label="Host a relay" size="small" onPress={()=>start(true)}/>:null}
            {!!signal&&<>
              <TextInput aria-label="Your link card" accessibilityLabel="Your link card" multiline selectTextOnFocus style={entry} value={signal} editable={false}/>
              <PixelButton label="Copy link card" size="small" onPress={async()=>{try{await navigator.clipboard.writeText(signal);setStatus(room.current?.local?'Copied. Paste into the other tab.':role==='host'?'Copied. Paste your partner’s reply below.':'Copied. Send it to the host.');}catch{setStatus('Select and copy the card above.');}}}/>
            </>}
            {(!role||role==='host'&&!!signal&&!room.current?.local)&&<>
              <TextInput accessibilityLabel="Partner link card" placeholder={role?'Paste reply':'Paste an invitation to join'} multiline style={entry} maxLength={32000} value={input} onChangeText={paste}/>
              <PixelButton label={role?'Accept reply':'Join relay'} disabled={!input.trim()} onPress={()=>role?accept():start(false)}/>
            </>}
          </View>
        </FieldCard>:null}
      </>}
    </ScrollView>
  </Screen>;
}
