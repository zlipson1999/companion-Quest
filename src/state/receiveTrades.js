import {blankBehaviors} from './companionLife';

// Replay only contiguous server deliveries. Keep local trail progress on a
// returning phone and never evict the current lead or an equipped reserve.
export function receiveTrades(state,receipts){
  if(!state.started||state.meta?.practice||!Array.isArray(receipts))return state;
  let next=state;
  for(const {rev,index,sent,received} of receipts){
    const current=next.meta.exchangeRev||0;
    if(rev<=current)continue;
    const prior=next.party[index];
    if(rev!==current+1||!Number.isInteger(index)||!received?.id||!prior||prior.id!==sent||
      prior.charm||prior.guest||prior.loan||next.activeIndex===index)break;
    const party=next.party.slice();
    party[index]={...received,behaviors:blankBehaviors()};
    next={...next,party,dex:{...next.dex,[received.id]:'owned'},meta:{...next.meta,exchangeRev:rev}};
  }
  return next;
}
