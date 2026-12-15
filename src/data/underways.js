import {ROUTE_ORDER} from './routes';
import {glyphs} from './fieldRooms';
const types=[
  ['Sluice chamber','Fill the pool to six. Wave adds two, Leaf drains one and Sun adds three. Overflow empties it.','#165e94'],
  ['Echo court','Ring the four carved notes in reverse order.','#744586'],
  ['Orchard vault','Light all three stones. Wave flips the first two, Leaf the last two and Sun only the last.','#296654'],
  ['Sun dial','Turn the dial to north after leaving zero. Wave turns one, Leaf turns two and Sun turns four. One circle takes seven.','#a3621e'],
];
export function underPlan(routeId,type){
  const number=ROUTE_ORDER.indexOf(routeId)+(type==='cave'?0:26);
  const kind=number%4;
  const [title,hint,color]=types[kind];
  const grid=['WWWWWWWWWWW',...'123456789'.split('').map(()=> 'W.........W'),'W....X....W','WWWWWWWWWWW'].map(r=>[...r]);
  const goals=[1,5,9].map((x,index)=>{
    const y=1;
    grid[y][x]='W';
    return {x,y,height:1,width:1,index,code:'W',name:'seal',drawnSeparately:true,
      interaction:{label:glyphs[index],verb:'Turn '+glyphs[index]}};
  });
  // Breakwaters with offset openings. Keep the banks and central gallery open.
  for(let i=0;i<3;i++){
    const gap=(number>>i*2)%4;
    for(let n=0;n<4;n++)if(n!==gap)grid[3+2*i][2+2*n]='W';
  }
  for(let i=0;i<3;i++)if(number&(1<<i))grid[8][2+i*3]='W';
  const notes=[number%3, (number+1)%3,(number+Math.floor(number/4))%3,(number+2)%3];
  return {id:'fieldRoom',visualId:'deep-'+routeId+'-'+type,deep:true,cols:11,rows:12,seed:number+120,cave:type==='cave',
    kind,title,color,hint,notes,grid:grid.map(r=>r.join('')),goals,furnishings:goals,spawn:{x:5,y:9,facing:'up'},exit:{x:5,y:10},interactions:{}};
}
export function mechanism(plan,history){
  let value=0,done=false;
  for(const i of history){
    if(done||![0,1,2].includes(i))return null;
    switch(plan.kind){
      case 0:value+= [2,-1,3][i];if(value<0||value>6)value=0;done=value===6;break;
      case 1:value=plan.notes[3-value]===i?value+1:0;done=value===4;break;
      case 2:value^=[3,6,4][i];done=value===7;break;
      case 3:value=(value+[1,2,4][i])%7;done=value===0;break;
      default:return null;
    }
  }
  const lit=glyphs.filter((_,i)=>plan.kind===2?value&(1<<i):value>i*(plan.kind===0?2:1));
  const readout=['Water '+value+'/6',plan.notes.map(i=>glyphs[i]).join(' · ')+'  —  '+value+'/4',lit.join(' + ')||'All dark','Dial '+value+'/7'][plan.kind];
  return {done,lit,readout};
}
