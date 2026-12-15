import React from 'react';
import {View} from 'react-native';
import {useGame} from '../state';
import {errand} from '../data/errands';
import FieldCard from './FieldCard';
import TrailAction from './TrailAction';
export default function Errand(){
  const {state,dispatch}=useGame();
  const q=errand(state);
  if(!q)return null;
  const choose=answer=>dispatch({type:answer==null?'ERRAND_START':'ERRAND_END',payload:{id:q.id,answer}});
  return <FieldCard tone="paper" title={q.name+' · '+q.title}
    caption={q.ending||(!q.page?q.intro:q.ready?'You’re back. What should we do?':q.hint)}>
    {!q.page?<TrailAction label="Lend a hand" tone="primary" sublabel={q.hint} onPress={()=>choose()}/>:
    q.ready&&!q.ending?<View style={{gap:6}}>{q.options.map(([name],i)=><TrailAction key={i} label={name}
      sublabel="Finish this errand · 8 credits" tone="paper" onPress={()=>choose(i)}/>)}</View>:null}
  </FieldCard>;
}
