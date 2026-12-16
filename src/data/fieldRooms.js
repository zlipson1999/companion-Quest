import { same } from './streetWalk';
import {fieldPlace} from './fieldPlacePlans';

// The three passes split above a common gallery. The walls are also the
// collision grid, so no route can cross a painted ridge or bypass a seal.
export const glyphs=['Wave','Leaf','Sun'];
export function fieldRoom(type,routeId) {
  const cave=type==='cave';
  const seed=[...routeId].reduce((s,c)=>s*7%991+c.charCodeAt(0),0);
  const place=fieldPlace(routeId,type);
  const goals=place.seals.map(({x,y,approach},index)=>{
    const label=cave?['Left echo','Center echo','Right echo'][index]:glyphs[index];
    return {x,y,width:1,height:1,index,code:'W',name:'seal',drawnSeparately:true,approach,
      interaction:{label,verb:cave?'Listen':'Press '+label}};
  });
  return {...place,id:'fieldRoom',visualId:type+'-'+routeId,cave,seed,goals,
    furnishings:goals,interactions:{}};
}
export function solveFieldRoom(map,view,at,sequence){
  const point=map.goals.find(g=>same(g,at));
  if(!point)return null;
  if(map.cave) return point.index===view.tunnel ?
    {words:'The sound keeps going. A hidden spring! You found a Kinship Knot.',job:'search',value:point.index} :
    {words:'Your steps echo back, then fall silent. Try the passage with blue droplets.'};
  const symbol=glyphs[point.index];
  if(view.runes[sequence.length]!==symbol)return {sequence:[],words:'The stone goes dark. Begin again with '+view.runes[0]+'.'};
  const next=[...sequence,symbol];
  return next.length===view.runes.length ?
    {sequence:next,words:'The ring turns. A Bond Charm drops into your palm.',job:'decipher',value:next.join('/')} :
    {sequence:next,words:symbol+' glows. Look for '+view.runes[next.length]+' next.'};
}
