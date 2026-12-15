import React,{useEffect,useRef,useState} from 'react';
import {FieldCard,PixelText,TrailAction} from './index';
import {useGame} from '../state';
import {tokens,space} from '../theme';
import {getCreature} from '../data/creatures';
import {receiveTrades} from '../state/receiveTrades';
import api from '../net/api';

function describe(m){
  return getCreature(m.id).name+' · '+(m.xp||0)+' XP · '+(m.bond||0)+' bond'+
    (m.growthPath?' · '+m.growthPath:'')+(m.taughtMoves?.length?' · '+m.taughtMoves.join(', '):'');
}
export default function Exchange({token,friends}){
  const {state,dispatch}=useGame();
  const [page,setPage]=useState(null),[busy,setBusy]=useState(false);
  const [peer,setPeer]=useState(null),[index,setIndex]=useState(null);
  const [note,setNote]=useState(''),[restore,setRestore]=useState(false);
  const lock=useRef(false),live=useRef(true);
  useEffect(()=>{live.current=true;return ()=>{live.current=false;};},[]);
  const contacts=friends.filter(f=>f.state==='accepted');
  const trade=page?.trade;
  const other=contacts.find(f=>f.id===(trade?.other||peer));
  const stale=(page?.receipts?.slice(-1)[0]?.rev||0)>(state.meta.exchangeRev||0);
  const picking=!stale&&other&&(!trade||(!trade.outgoing&&!trade.reply));
  const eligible=(m,i)=>i!==state.activeIndex&&!m.charm&&!m.loan&&!m.guest;
  const choice=state.party[index];
  async function run(op){
    if(lock.current)return;
    lock.current=true;setBusy(true);setNote('');
    try{
      if(op==='restore'){
        const {save}=await api.getSave(token);
        if(!live.current)return;
        if(!save?.started||save.meta?.practice||!save.party?.length||!(save.meta?.exchangeRev>(state.meta.exchangeRev||0)))throw Error('Refresh this trade first.');
        dispatch({type:'HYDRATE',payload:{...state,party:save.party,activeIndex:save.activeIndex,
          dex:{...state.dex,...save.dex},meta:{...state.meta,exchangeRev:save.meta.exchangeRev}}});
        setRestore(false);setNote('Cloud party restored.');return;
      }
      if(['offer','reply','confirm'].includes(op))await api.putSave(token,state);
      if(!live.current)return;
      const data=await api.trade(token,{op,id:trade?.id,index,peer,expected:choice?.id});
      if(!live.current)return;
      const next=receiveTrades(state,data.receipts);
      if(next!==state){
        dispatch({type:'EXCHANGE_RECEIPTS',payload:data.receipts});
        setNote('Trade delivered. Welcome '+getCreature(data.receipts.find(r=>r.rev===next.meta.exchangeRev).received.id).name+'!');
      }
      setPage(data);setIndex(null);setPeer(null);setRestore(false);
    }catch(e){if(live.current)setNote(e.message);}
    finally{lock.current=false;if(live.current)setBusy(false);}
  }
  const button=(label,action,key=label,tone='quiet')=>
    <TrailAction key={key} label={label} disabled={busy} onPress={action} tone={tone} style={{marginTop:space.sm}}/>;
  const line=text=><PixelText size="tiny" color={tokens.textOnPaper} style={{marginTop:space.sm}}>{text}</PixelText>;
  return <FieldCard tone="paper" title="Permanent trade" style={{marginTop:space.md}}>
    {line('Trade an unequipped reserve with a friend. XP, bond and manuals travel with them. Personal notes, training history and nicknames stay private. Offers expire after 24 hours.')}
    {button(busy?'Checking…':page?'Refresh trades':'Check trades',()=>run('list'))}
    {note?line(note):null}
    {stale?<>{line('Your reserve has changed on another device. Restore the cloud party to resume syncing. Local party changes will be replaced.')}
      {restore?button('Confirm replacing party',()=>run('restore')):button('Review party recovery',()=>setRestore(true))}
      {restore?button('Keep my party',()=>setRestore(false)):null}</>:null}
    {page&&!trade&&!stale&&!other?(contacts.length?contacts.map(f=>button('Offer to '+f.name,()=>setPeer(f.id),f.id)):line('Connect a friend to start.')):null}
    {trade?<>{line((other?.name||'Friend')+' · '+(trade.outgoing?'You offer ':'They offer ')+describe(trade.offer))}
      {trade.reply?line((trade.outgoing?'You receive ':'You send ')+describe(trade.reply)):null}
      {trade.outgoing&&trade.reply&&!stale?button('Confirm permanent trade',()=>run('confirm'),'confirm','primary'):
        trade.outgoing||trade.reply?line('Waiting for your friend. Refresh to see their answer.'):null}
      {button('Cancel this trade',()=>run('cancel'))}</>:null}
    {picking?<>{line('Choose a reserve for '+other.name+'. Keep this companion unchanged until the exchange closes.')}
      {state.party.some(eligible)?state.party.map((m,i)=>eligible(m,i)?button(describe(m),()=>setIndex(i),i):null):line('You need a reserve without a charm.')}
      {choice&&eligible(choice,index)?<>{line('Send '+describe(choice)+' to '+other.name+'?'+(trade?' They can finalize this permanent trade once you agree.':' You will review their offer before the swap.'))}
        {button(trade?'Agree to this pair':'Send offer',()=>run(trade?'reply':'offer'),'send','primary')}</>:null}
      {!trade?button('Back to friends',()=>{setPeer(null);setIndex(null);}):null}</>:null}
  </FieldCard>;
}
