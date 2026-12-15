import {onJourney,whereabouts,towns} from './travel';
import {trainerBattle} from './duels';
import {caveBattle} from './glimmerdeep';
import {getRoute} from './routes';

const vale={name:'Vale',kit:'hero_nonbinary'};
const cast=[
  {...vale,id:'whistlet',terrain:'grass',level:4,hp:55,
    opening:'Race you to the last note. Last one there writes down the tracks!',
    after:'Fine, I’ll write. Funny, the little prints face away from the big ones. Meet me at the sawmill.',
    turns:[['False start','Core',2],['Sprint','Agility',0]]},
  {name:'Orla · Forest champion',kit:'hero_woman',id:'canopore',terrain:'forest',level:14,hp:129,
    opening:'The trees fall in pairs here. I leave one beat free between them.',
    after:'Hear that return whistle? It comes from the other side of the mountain. Go back to Sunkist and follow the tunnel through Glimmerdeep.',
    turns:[['Split cedar','Strength',3],['Pine hush','Mobility',0],['Timberfall','Core',5]]},
  {...vale,id:'reedgale',terrain:'coast',level:21,hp:157,
    opening:'I said I’d beat you here. I left out the part where I got seasick.',
    after:'My partner won’t leave that last nest. I’ll wait here until it’s empty. Take my whistle to Fenlight.',
    turns:[['Quickstep','Agility',0],['Double echo','Endurance',3],['Backwash','Core',5]]},
  {name:'Ivo · Marsh champion',kit:'hero_man',id:'grovelamp',terrain:'wet',level:28,hp:177,
    opening:'Count the lanterns you see in the water. Now count the ones in the reeds.',
    after:'One extra light. A train lamp. Follow the old rail bed up to Coppervale.',
    turns:[['Decoy','Core',2],['Fog bank','Strength',1],['Lantern dive','Agility',5]]},
  {name:'Nessa · Rail champion',kit:'hero_woman',id:'quartzspire',terrain:'rock',level:36,hp:196,
    opening:'I can hear every footfall through the sleepers. Surprise me.',
    after:'The flood bent the clock’s brass tooth. I’ve straightened it. Amberwick should hear us now.',
    turns:[['Express','Core',5],['Siding','Mobility',0],['Switchback','Agility',2],['Tunnel','Explosive',3]]},
  {...vale,id:'stormflute',terrain:'grass',level:44,hp:221,
    opening:'The last chick took off yesterday. We’ve got all night for our tiebreaker.',
    after:'I thought winning meant getting there first. My partner kept looking back. This time I’m taking the rear.',
    turns:[['Updraft','Strength',3],['Tailwind','Endurance',3],['Thunderclap','Agility',6],['Eye of the storm','Mobility',0]]},
  {name:'Sela · Coast champion',kit:'hero_woman',id:'maelstride',terrain:'coast',level:52,hp:242,
    opening:'Lead the call. I’ll be the tide trying to drown it out.',
    after:'All seven calls came back. See those tiny lights in the roots? The last of the young are home. Rowan left something for you in Sunkist.',
    turns:[['Flood tide','Core',6],['Salt wind','Agility',2],['Undertow','Strength',4],['Still water','Mobility',0]]},
];
const verses=[
  ['The empty bench','lanternbud','Two short flashes, then a long one. What used to answer the light?',
    ['Rowan','See the three grooves under this bench? I cut them when I was a signal runner. Shale used to put his paw right here.'],
    ['Rowan','The night of the flood I rang the warning bell. Shale dug six pups out of the culvert. In the morning I cut the line so nobody would follow us in.'],
    ['Vale','And this morning a whole flock flew in from the sea. They’re circling your bench. Let’s see which of us they’ll follow.']],
  ['Against the grain','sporelet','Whistle from the Signal Cabin. Earn the Cedar seal at the lodge.',
    ['Orla','Look at this board. Every spring the birds peck a ring around the same tree. This year they pecked it on the wrong side.'],
    ['Rowan','That cut line ran to the mill. Can you give the valley its voice back? One long note, two short. Jules keeps the old signal stamp.']],
  ['A light below the sea','kitefin','Relight the lighthouse and earn the Tideglass seal at Harbor Gym.',
    ['Vale','I won the race across the cave. My partner went straight back in. Look down, you’ll see why.'],
    ['Captain Lio','Those lights under the pier are the young. They’ve been following the reflection of a beacon that went dark years ago. Two short flashes, one long.']],
  ['One light too many','whistlet','Trace the stray lanterns along the first trail.',
    ['Ivo','Listen. Every time a bird calls, a light in the marsh goes out. The parents are finding their young.'],
    ['Ivo','But one lamp’s moving against the current. Bring back the first trail pin and we’ll follow it.']],
  ['The missing beat','facetel','Find where the railway clock skips a beat.',
    ['Nessa','The signal clock has seven teeth. See this flat one? The hammer misses the very note the flock waits for.'],
    ['Rowan','I blamed myself for the silence all these years. I thought I was the only break in the chain.']],
  ['The last bird','wispurr','Bring the orchard patrol’s first pin to Vale.',
    ['Vale','You can keep my whistle. Ever since the clock started, the trees have been whistling back.'],
    ['Vale','See the old bird on the fence? He’s waiting for the slowest chick. Nobody ever waits at the finish line in my races.']],
  ['The answering shore','dewbble','Bring the first mangrove trail pin and lead the final call.',
    ['Sela','The roots span the bay. When all seven towns sing, the water carries the sound under every nest.'],
    ['Rowan','The answer was always the first call in reverse. I’ve tied a new line under our bench. When you hear us, send it back.']],
];
export const chapters=verses.map(([name,visitor,hint,...scene],i)=>({
  name,visitor,hint,scene:scene.map(([speaker,text])=>({speaker,text})),host:towns[i],leader:cast[i],id:'chorus-'+i,
}));
export const homecoming=[
  {speaker:'Rowan',text:'Shale fell asleep under the bench. He hasn’t done that since the flood. There’s a whole nest of little lights in his fur.'},
  {speaker:'Vale',text:'We carved an eighth groove. That one’s for whoever gets here last.'},
  {speaker:'Rowan',text:'Keep the signal book. Each morning, follow the new tracks in any town. I’ll be out on my rounds.'},
];
export function chorus(state){
  const {town,chamber}=whereabouts(state), book=state.meta.chorus||{};
  const step=book.step||0,chapter=chapters[step],host=chapter?.host||towns[0];
  const here=!chamber && town.id===host.id && onJourney(state);
  const desk=state.meta.districts?.[host.id]||{};
  const first=host.trails[0];
  const needs=[];
  if(step===1||step===2){
    if(!(step===1?desk.whistle:desk.light))needs.push(step===1?'Restore the Signal Cabin whistle':'Light the lighthouse');
    if(!state.meta.seals?.[host.id])needs.push(step===1?'Win the Cedar seal':'Win the Tideglass seal');
  }
  if(chapter&&step>=3&&!state.trails?.progress?.[first]?.pin)needs.push('Earn the pin on '+getRoute(first).name);
  if(step===6&&!book.reply)needs.push('Answer the call');
  const ready=!!(here&&chapter&&book.read&&book.seen&&!needs.length);
  return {step,chapter,book,host,here,needs,ready,town};
}
export function challenger(chapter){
  return trainerBattle(chapter.id,chapter.leader,'story');
}
export function migrant(state,day){
  const {chapter,book,here,town}=chorus(state);
  if(!(onJourney(state)&&!whereabouts(state).chamber))return null;
  if(chapter&&!(here&&book.read))return null;
  const i=String(day).split('').reduce((n,c)=>n+c.charCodeAt(0),town.tier)%chapters.length;
  const id=chapter?.visitor||chapters[i].visitor;
  return {...caveBattle({tone:cast[town.tier].terrain},id),from:'story',migration:true};
}
export function chorusAction(state,{type,payload}){
  const {chapter,here,ready,step,book}=chorus(state);
  if(!here)return state;
  const save=next=>({...state,meta:{...state.meta,chorus:next}});
  if(!chapter)return type==='STORY_HOME'&&!book.home?save({...book,home:true}):state;
  if(payload?.id!==chapter.id)return state;
  if(type==='STORY_READ'&&!book.read)return save({...book,read:true});
  if(type==='STORY_TRACK'&&book.read&&!book.seen)return save({...book,seen:true});
  if(type==='STORY_REPLY'&&step===6&&book.seen&&!book.reply&&payload.notes==='LSS')return save({...book,reply:true});
  if(type==='STORY_WIN'&&ready&&payload.foe===chapter.leader.id)return save({step:step+1});
  return state;
}
