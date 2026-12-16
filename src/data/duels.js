import {scripts} from './moveScripts';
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
  const [gesture,height,delay]=scripts[move.id]||['dash',31,2];
  return {gesture,delay,art,shape:shapes[art],tint:ARTS[art][2],field,dust:palette[field],
    spin:(seed%2?1:-1)*(32+seed%220),height,angle:(seed>>>5)%360,
    count:4+(seed>>>18)%5,spread:.36+(seed%53)/100,seed};
}

// Five key poses for each strike. u tracks progress along the line between
// partners and v is the lift above it. Side strikes converge on the contact.
export function motionPath({gesture,delay},i){
  const s=[0,-1,1][i],b=.55+delay*.14;
  return ({
    dash:[[0,0],[-.06,0],[.11,.05],[.72,.1],[1,0]],
    wave:[[0,0],[.26,-b*.6],[.54,b],[.83,-.45],[1,0]],
    hook:[[0,0],[.18,.61],[.5,1.3],[1.07,.97],[1,0]],
    slam:[[0,0],[.24,1],[.9,1.7],[1,1.1],[1,0]],
    rise:[[0,0],[.39,-.36],[.85,-.66],[.96,-.41],[1,0]],
    dive:[[0,0],[.05,1.28],[.23,1.54],[.72,.86],[1,0]],
    vault:[[0,0],[.12,.9],[.47,1.67],[.85,.83],[1,0]],
    fan:[[0,0],[.23,.72*s],[.56,1.32*s],[.8,.98*s],[1,0]],
    pair:[[0,0],[.34,i?b:-b],[.58,0],[.72,i?-.6:.6],[1,0]],
    spin:[[0,0],[.46,b],[.29,.08],[.62,-b*.72],[1,0]],
    guard:[[0,0],[.03,s*.54],[.05,.1],[.4,s*.64],[1,0]],
    burst:[[0,0],[.5,0],[.77,0],[1+.055*s,s*b],[1,0]],
  })[gesture];
}
// The predictable duel reward is a seal or a chapter. A trained team should
// still feel its level. Never adjust these stats to the player's current HP.
export function duelStats(level,hp){
  const regular=18+2*(level-1);
  return {hp:Math.max(hp,Math.round(regular*(level<10?2.7:level<26?3.4:3.9))),counter:Math.min(15,3+Math.floor(level*.24))};
}

// One measured movement per strike. Both zoom and lateral travel resolve
// back to zero before a counter. Limit travel to the overscan at peak zoom.
export function cameraCue(fx, width, hitByRival=false) {
  const strength = hitByRival && fx?.guard ? .022 : fx?.shape==='fissure'||fx?.shape==='star' ? .064 : .042;
  const sign = hitByRival ? 1 : -1;
  return { zoom:1+strength, pan:sign*Math.min(10,Math.max(0,width)*strength*.32),
    lean:-sign*(fx?.guard && hitByRival?2.5:6), lift: ['arc','leaf','spiral'].includes(fx?.shape) ? 9 : 3 };
}
export function growthSignature(creature) {
  const name=creature?.id||creature?.sprite||'';
  let seed=1;
  for(const ch of name+'-'+(creature?.growthPath||''))seed=(seed*31+ch.charCodeAt(0))>>>0;
  const theme=/ember|pyre|cinder|flame/.test(name)?'ember':/dewb|splash|fin|brine/.test(name)?'tide':
    /hound|pebble|granite/.test(name)?'stone':creature?.type;
  const [shape,color]=({grove:['leaf','#9cdd72'],ember:['star','#ff9956'],stone:['fissure','#f6c47f'],
    wind:['arc','#94daff'],tide:['wave','#63d9d5'],rest:['ring','#dcb1fa']})[theme]||['spiral','#ffdc83'];
  return {shape,color,turn:(seed%2?-1:1)*(58+seed%230),count:5+seed%5,
    rise:(creature?.stage===3?16:8)+seed%9,tilt:seed%33-16};
}
