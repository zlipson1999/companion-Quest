import React,{useMemo,useRef,useState} from 'react';
import {underPlan,mechanism} from '../data/underways';
import {isWalkable} from '../data/maps';
import WorldScreen from './WorldScreen';
import DialogueBox from './DialogueBox';
import {cue} from '../audio/livingSound';

export default function Underway({view,type,act,leave,rehearsal}){
  const plan=useMemo(()=>underPlan(view.route.id,type),[view.route.id,type]);
  const [player,place]=useState(plan.spawn),pos=useRef(player);
  const [input,set]=useState([]),[text,say]=useState('');
  const result=useMemo(()=>mechanism(plan,input),[plan,input]);
  const done=result.done||(!rehearsal&&view.notes[type+'Deep']);
  const map=useMemo(()=>({...plan,sequence:result.lit,completed:done}),[plan,result,done]);
  const move=dir=>{
    if(text)return false;
    const {x,y}=pos.current,p={x:x+(dir==='right')-(dir==='left'),y:y+(dir==='down')-(dir==='up'),facing:dir};
    if(p.x===map.exit.x&&p.y===map.exit.y){leave();return false;}
    const walk=isWalkable(map,p.x,p.y);
    pos.current=walk?p:{x,y,facing:dir};place(pos.current);
    if(walk)return true;
    const g=map.goals.find(a=>a.x===p.x&&a.y===p.y);
    if(!g||done)return false;
    const next=[...input,g.index],effect=mechanism(plan,next);
    cue(map.cave?'water':'page');
    if(effect.done){
      if(!rehearsal)act(type+'Deep',next);
      say(rehearsal?'Practice complete. Solve it on the trail to collect the reward.':'The mechanism locks in place. Inside the wall you find five credits and a Kinship Knot.');
    }else say(effect.readout);
    set(next);return false;
  };
  return <WorldScreen map={map} player={player} place={plan.title} onMove={move} showControl={!text}
    prominentObjective objective={done?'Room cleared. Leave by the gold arrow.':plan.hint+'  '+result.readout}
    dialogue={text?<DialogueBox lines={[{speaker:plan.title,text}]} onComplete={()=>say('')}/>:null}
    stationGuide={[{heading:plan.title,stations:[...map.goals.map(g=>({label:g.interaction.label,at:g,approach:g.approach})),
      {label:'Back to camp',at:map.exit,approach:map.spawn}]}]}
    menu={done?[{label:'Back to camp',value:'out'}]:[{label:'Reset puzzle',value:'reset'},{label:'Back to camp',value:'out'}]}
    onSelect={item=>item.value==='out'?leave():set([])}/>;
}
