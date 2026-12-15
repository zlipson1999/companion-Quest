import {onJourney,whereabouts} from './travel';
import {getRoute} from './routes';

const stories={
  sunkist:['A place at the finish','Rowan','I kept Shale’s old race ribbon. He never wore it after the flood. Could you take it out on a walk before I decide what to do with it?',
    'Walk the first stretch of your local trail.',s=>s.trails?.progress?.maple?.miles>0,
    ['Tie it under the bench','Shale slept with his nose on the knot. I think he finally recognises this spot.'],
    ['Mark the slow lane','Three new kids walked through the ribbon together today. Nobody wrote down a time.']],
  pinecross:['An apprentice’s mark','Ida','I cut the old cog too thin. When it split, Jules took the blame. I want to put our names on the new one.',
    'Gather cedar in the timber yard, then repair the watermill.',s=>s.meta.districts?.pinecross?.gear,
    ['Carve both names','Jules put my name first. I haven’t told him I noticed.'],
    ['Invite the apprentices','Every tooth has a different initial now. I’ve never had so many helpers.']],
  alder:['The last boat in','Vale','That little one under the pier kept turning back for me. I want to give it a flash it can follow, even on foggy nights.',
    'Land a fish and light the lighthouse.',s=>s.meta.districts?.alder?.landings&&s.meta.districts.alder.light,
    ['Guide the fishing fleet','I got on the boat again. Still seasick. But this time I looked up at the light.'],
    ['Guide the young home','I counted eleven wakes heading out and twelve coming back. A new one found us.']],
  fenlight:['The quiet hour','Ivo','A family of reed birds has taken over the pier. The evening crowd scares them. Find a resting place for us upstream.',
    'Repair a tent on either marsh trail.',(s,logs)=>logs.slice(0,2).some(p=>p.tent),
    ['Move the gathering','The pier is quiet. You can hear the little ones practising the call.'],
    ['Start a silent watch','Watching strangers pass a lantern hand to hand without a word was worth the early start.']],
  coppervale:['A second hand','Nessa','My father was the last signalman. He said there was a chamber inside the old railway cut. Bring me its sound.',
    'Solve a cave or ruins puzzle on any local trail.',(s,logs)=>logs.some(p=>p.cave||p.ruins),
    ['Add it to the clock','I hear his knock in the hour bell now. Thank you for bringing that home.'],
    ['Teach the whistle','The youngest apprentice whistles it when she oils the switch. Dad would have loved that.']],
  amberwick:['Always last','Vale','I used to take a photo at every finish before the rest of the field arrived. Could we put someone else in the picture?',
    'Take a photo at a local vista.',(s,logs)=>logs.some(p=>p.photo),
    ['Send it to Rowan','Rowan sent back a picture of Shale with his eyes shut. We’re putting them side by side.'],
    ['Pin it at the start','Everyone signed the photograph before setting out. I stayed to wait for the last one.']],
  ringhaven:['The eighth groove','Sela','Rowan left a blank line in the signal book. He thinks the coast should decide who carries it next.',
    'Finish all seven calls and return to the bench in Sunkist.',s=>s.meta.chorus?.home,
    ['Choose Vale','Vale handed the book to a shy new runner and walked beside her. I think we chose well.'],
    ['Share the book','The book goes to a new family each season. Shale has already stamped the first page.']],
};
export function errand(state){
  const {town,chamber}=whereabouts(state);
  if(!onJourney(state)||chamber)return null;
  const [title,name,intro,task,check,...options]=stories[town.id];
  const page=state.meta.errands?.[town.id];
  const logs=town.trails.map(id=>state.meta.wilderness?.routes?.[id]||{});
  const hint=town.tier===0?task+' Start at '+getRoute(town.trails[0]).name+'.':task;
  return {id:town.id,title,name,intro,hint,options,page,ready:!!check(state,logs),ending:options[page?.answer]?.[1]};
}
export function errandAction(state,action){
  const q=errand(state);
  if(!q||q.ending||q.id!==action.payload?.id)return state;
  const save=(entry,reward=0)=>({...state,credits:state.credits+reward,meta:{...state.meta,
    errands:{...state.meta.errands,[q.id]:entry}}});
  if(!q.page&&action.type==='ERRAND_START')return save({started:true});
  const answer=action.payload.answer;
  if(action.type==='ERRAND_END'&&q.page&&q.ready&&[0,1].includes(answer))return save({started:true,answer},8);
  return state;
}
