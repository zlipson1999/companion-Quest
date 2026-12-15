import {ARTS,styleFor} from './combatArts';
import {whereabouts} from './travel';
export const leaders={
  alder:{name:'Captain Lio',kit:'hero_woman',id:'prismore',hp:155,level:19,pin:'Tideglass',terrain:'coast',
    opening:'I count waves, not seconds. Watch for my third swell. Guard before it breaks.',
    after:'You found space between the waves. Take the Tideglass seal. The old beacon keeper would have loved that finish.',
    turns:[['Low tide','Endurance',0],['Rip current','Strength',2],['Breaker','Core',6]]},
  pinecross:{name:'Ranger Jules',kit:'hero_nonbinary',id:'cairnstack',hp:121,level:12,pin:'Cedar',terrain:'forest',
    opening:'Hear that branch creak? That’s your cue. Stay light on the first turn and hit when the trail opens.',
    after:'Good ears. This Cedar seal came from the first tree we planted after the flood.',
    turns:[['Falling branch','Agility',4],['Thicket','Explosive',0],['Clearing','Mobility',1]]},
};
export function trainerBattle(id,leader=leaders[id],from='district'){
  return {duel:id,from,trainer:leader.name,trainerKit:leader.kit,trainerBattle:true,creatureId:leader.id,
    stageTone:leader.terrain,level:leader.level,hp:leader.hp,xp:60+leader.level*2,bond:9,isCompanion:false,
    opening:leader.opening,after:leader.after,pattern:leader.turns};
}
export function forecast(params,n){
  if(!params.pattern)return null;
  const [name,art,force]=params.pattern[n%params.pattern.length];
  return {name,art,force,hint:name+' · '+(force>=4?'Heavy counter':'Counter +'+force)+' · '+art+' earns +8 damage and blocks 4.'};
}
export function duelResult(state,{type,payload}){
  if(type!=='DUEL_WIN')return state;
  const {town,chamber}=whereabouts(state), leader=leaders[town.id];
  if(!leader||chamber||town.id!==payload?.id||payload.foe!==leader.id||state.meta.seals?.[town.id])return state;
  return {...state,meta:{...state.meta,seals:{...state.meta.seals,[town.id]:leader.pin}}};
}
// Techniques share physical families. Each move owns a stable trajectory,
// pulse spacing, spin, color and trail length, even after evolving.
export function choreography(move,terrain='forest'){
  const art=move.art || styleFor(move);
  const seed=[...move.id].reduce((s,c)=>Math.imul(s^c.charCodeAt(0),16777619)>>>0,2166136261);
  const shapes={Strength:'fissure',Endurance:'wave',Agility:'arc',Core:'ring',Mobility:'leaf',Explosive:'star',Signature:'spiral'};
  const field=/coast|rill|ice|wet|tide|water|mangrove/.test(terrain)?'spray':/rock|volca|ember|desert|stone|arid/.test(terrain)?'grit':'leaves';
  const palette={spray:'#8ce5ff',grit:'#ffc989',leaves:'#cbe880'};
  return {art,shape:shapes[art],tint:ARTS[art][2],field,dust:palette[field],
    spin:(seed%2?1:-1)*(32+seed%220),height:12+(seed>>>11)%52,angle:(seed>>>5)%360,
    count:4+(seed>>>18)%5,spread:.36+(seed%53)/100,seed};
}
