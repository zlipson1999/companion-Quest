import { same } from './streetWalk';

// The three passes split above a common gallery. The walls are also the
// collision grid, so no route can cross a painted ridge or bypass a seal.
export const glyphs=['Wave','Leaf','Sun'];
export function fieldRoom(type,routeId) {
  const cave=type==='cave';
  const seed=[...routeId].reduce((s,c)=>s*7%991+c.charCodeAt(0),0);
  const grid=cave?[
    'WWWWWWWWWWW','WWWWWWWWWWW','W..W...W..W','W..W...W..W','W..WW.WW..W',
    'W..W...W..W','W.........W','WW..W.W..WW','W.........W','W.W.....W.W','W....X....W','WWWWWWWWWWW',
  ]:[
    'WWWWWWWWWWW','W.........W','W..W...W..W','W..WW.WW..W','W.........W',
    'WW..W.W..WW','W...W.W...W','W.........W','W.WW...WW.W','W.........W','W....X....W','WWWWWWWWWWW',
  ];
  if(cave){
    if(seed%2) grid[3]='WW.W...W..W';
    if(seed%3) grid[4]='W..WW.WW.WW';
    if(seed%5) grid[8]='W.W.....W.W';
  } else {
    if(seed%2)grid[2]='W..WW.W...W';
    if(seed%3)grid[6]='W.W.W.W.W.W';
    if(seed%5)grid[9]='W..W...W..W';
  }
  const goals=(cave?[[1,1],[5,1],[9,1]]:[[1,4],[5,1],[9,4]]).map(([x,y],index)=>{
    grid[y]=grid[y].slice(0,x)+'W'+grid[y].slice(x+1);
    const label=cave?['Left echo','Center echo','Right echo'][index]:glyphs[index];
    return {x,y,width:1,height:1,index,code:'W',name:'seal',drawnSeparately:true,
      interaction:{label,verb:cave?'Listen':'Press '+label}};
  });
  return {id:'fieldRoom',visualId:type+'-'+routeId,cols:11,rows:12,grid,cave,seed,goals,
    furnishings:goals,spawn:{x:5,y:9,facing:'up'},exit:{x:5,y:10},interactions:{}};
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
