import Underway from './Underway';
import React, { memo, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import { fieldRoom, glyphs, solveFieldRoom } from '../data/fieldRooms';
import { tileAt, isWalkable } from '../data/maps';
import { cue } from '../audio/livingSound';
import { WorldMaterial, IllustratedSprite } from './IllustratedWorld';
import { MaterialPattern } from './WorldSurface';
import DialogueBox from './DialogueBox';
import WorldScreen from './WorldScreen';
import {trailTheme} from '../data/trailWorld';

const signs=[
  'M4 13l3 -2 4 2 4 -2 2 1M4 9l3 -2 4 2 4 -2 2 1',
  'M6 14Q3 5 16 4Q16 16 6 14L13 7M6 14L4 16',
  'M7 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1 1M14 14l1 1M5 15l1 -1M14 6l1 -1',
];
const pos=(x,y,w,h)=>({position:'absolute',left:x,top:y,width:w,height:h});
export const Understory=memo(function Understory({map,s}){
  const {cave,seed,goals}=map;
  const width=map.cols*s,height=map.rows*s;
  const terrain=trailTheme(map.biome);
  const cold=['snow','ice-cavern','alpine'].includes(map.biome);
  const shore=['coast','wetland','mangrove'].includes(map.biome);
  const id='glow'+seed;
  const blocks=[];
  const lamps=map.lamps;
  let ridges='';
  map.grid.forEach((line,y)=>[...line].forEach((cell,x)=>{
    if(cell!=='W'||goals.some(g=>g.x===x&&g.y===y))return;
    ridges+='M'+(x*s)+' '+(y*s)+'h'+s+'v'+s+'h-'+s+'z';
    // Only the exposed rock lip needs sprites. Deep solid rock stays one
    // continuous material instead of hundreds of overlapping prop images.
    if(![[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>'.X'.includes(map.grid[y+dy]?.[x+dx]||'W')))return;
    const v=(17*x+y*13+seed)%9;
    const name=cold?(v%3?'snowRock':'iceSpire'):shore?(v%3?'moss_rocks':'mangroveRoots'):
      ['arid','volcanic','geothermal'].includes(map.biome)?(v%3?'volcanicBasalt':'mineralVent'):
      cave ? v===3?'moss_rocks':v%3?'rock_wall':'laneRocks' :
        v===3?'laneFernClump':v%2?'moss_rocks':'rock_wall';
    blocks.push(<View key={x+'-'+y} style={pos(x*s,y*s,s,s)}>
      <IllustratedSprite name={name} width={s*1.4} height={s*1.42} style={pos(-s*.2,-s*.31,s*1.4,s*1.42)}/>
      {v<2?<IllustratedSprite name={cave?'mushrooms':'laneBlossoms'} width={s*.68} height={s*.56} style={pos(s*.14,s*.39,s*.68,s*.56)}/>:null}
    </View>);
  }));
  return <View pointerEvents="none" style={{...pos(0,0,width,height),overflow:'hidden',backgroundColor:'#292434'}}>
    <WorldMaterial material={cave?terrain.groundTexture:'lanePaving'} width={width} height={height} pitch={s*4}/>
    <View style={{...pos(0,0,width,height),backgroundColor:terrain.ground+'55'}}/>
    <Svg width={width} height={height} style={pos(0,0,width,height)}>
      <Defs><MaterialPattern id={id+'-stone'} material={cave?'masonry':'laneGrass'} pitch={s*3.75}/></Defs>
      <Path d={ridges} fill={'url(#'+id+'-stone)'} />
      <Path d={ridges} fill={cave?'#160e29':'#1d341a'} opacity={cave ? .53 : .27} />
    </Svg>
    {blocks}
    <View style={{...pos(0,0,width,height),backgroundColor:map.color?map.color+'68':cave?'#16133988':'#1135213f'}}/>
    <Svg width={width} height={height} style={pos(0,0,width,height)} viewBox={'0 0 '+map.cols*20+' '+map.rows*20}>
      <Defs><RadialGradient id={id}><Stop offset="0%" stopColor="#ffdb7a" stopOpacity=".83"/><Stop offset="100%" stopColor="#ffad23" stopOpacity="0"/></RadialGradient></Defs>
      {lamps.map(([x,y])=><Ellipse key={x+'-'+y} cx={x*20+10} cy={y*20-3} rx="35" ry="32" fill={'url(#'+id+')'}/>)}
      <Path transform={'translate('+map.exit.x*20+' '+map.exit.y*20+')'} d="M1 7l9 6 9 -6v5l-9 6 -9 -6z" fill="#fee895" stroke="#3c2814"/>
    </Svg>
    {lamps.map(([x,y])=><IllustratedSprite key={x+'-'+y} name="laneLantern" width={s} height={s*1.48} style={pos(x*s,(y-.5)*s,s,s*1.48)}/>)}
    {goals.map(({x,y,index})=>{
      const lit=map.completed||((map.deep||!cave)&&map.sequence.includes(glyphs[index]));
      const spring=cave && map.source===index;
      return <Svg key={index} width={s} height={s*1.26} viewBox="0 0 20 25" style={pos(x*s,(y-.26)*s,s,s*1.26)}>
        <Path d="M1 23V9Q1 1 10 1Q19 1 19 9V23Z" fill={cave?'#131324':lit?'#216456':'#674c38'} stroke="#201726" strokeWidth="2"/>
        <Path d="M2 21V8Q2 2 10 2Q18 2 18 8V21M1 22H19" stroke={lit?'#a5ffdc':'#dfb770'} fill="none" strokeWidth="1.6"/>
        <Path transform="translate(0 2)" d={spring?'M10 3Q1 15 10 15Q19 15 10 3Z':cave&&!map.deep?'M5 10h10M6 13h8':signs[index]} stroke={spring?'#9cf5ff':lit?'#beffe1':'#ffdf88'} strokeWidth="1.5" fill={spring?'#3cabde':'none'}/>
      </Svg>;
    })}
  </View>;
});
export default function FieldRoom({type,view,act,leave,rehearsal=false}){
  const plan=useMemo(()=>fieldRoom(type,view.route.id),[type,view.route.id]);
  const [deep,open]=useState(false);
  const [player,setPlayer]=useState(plan.spawn);
  const [sequence,setSequence]=useState([]);
  const [lines,say]=useState(null);
  const current=useRef(player);
  const exit=useRef(false);
  const [rehearsed,finishRehearsal]=useState(false);
  const completed=rehearsal ? rehearsed : !!view.notes[type];
  const map=useMemo(()=>({...plan,completed,sequence,source:view.tunnel}),[plan,completed,sequence,view.tunnel]);
  function move(dir){
    if(exit.current||lines)return false;
    const {x,y}=current.current;
    const p={x:x+(dir==='left'?-1:dir==='right'?1:0),y:y+(dir==='up'?-1:dir==='down'?1:0),facing:dir};
    if(tileAt(map,p.x,p.y)==='X'){exit.current=true;leave();return false;}
    const clear=isWalkable(map,p.x,p.y);
    current.current=clear?p:{x,y,facing:dir};
    setPlayer(current.current);
    if(!clear){
      const hit=solveFieldRoom(map,view,p,sequence);
      if(hit){
        if(!completed){
          if(hit.sequence)setSequence(hit.sequence);
          if(hit.job){
            if(rehearsal)finishRehearsal(true);
            else act(hit.job,hit.value);
          }
        }
        cue(map.cave?'water':'page');
        say([{speaker:map.cave?'Whispering cave':'Ancient ruins',text:completed?'You have already explored this place. Return by the gold arrow.':rehearsal&&hit.job?'Practice complete! Find this spot on the trail to earn the treasure.':hit.words}]);
      }
    }
    return clear;
  }
  if(deep)return <Underway view={view} type={type} act={act} leave={leave} rehearsal={rehearsal}/>;
  return <WorldScreen menu={completed?[{label:'Enter hidden gallery',value:'deep',sublabel:'A second puzzle beyond the seals'}]:[]}
    onSelect={()=>open(true)} map={map} player={player} place={map.placeTitle+(rehearsal?' — Practice':'')}
    onMove={move} prominentObjective showControl={!lines} objective={completed?'Open the menu for the hidden gallery or walk down to the gold arrow.':map.cave?'Find the blue spring. Walk down to leave.':view.runes.join(' › ')+'  ·  '+sequence.length+'/3. Walk down to leave.'}
    dialogue={lines?<DialogueBox lines={lines} onComplete={()=>say(null)}/>:null}
    stationGuide={[{heading:completed?'Back to camp':map.cave?'Find the blue spring':view.runes.join(' › '),stations:[...map.goals.map(g=>({label:g.interaction.label,at:{x:g.x,y:g.y},approach:g.approach})),{label:'Back to camp',at:map.exit,approach:map.spawn}]}]} />;
}
