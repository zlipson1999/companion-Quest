import { getRoute } from './routes';

// The painted town cores keep their original scale and every existing door.
// These paths follow the new ground east of the harbor and the mill stream.
export const districtEdges={
  alder:{
    cols:47,rows:35,
    paving:[
      [34,11,10,1],[37,10,5,1],
      [41,9,3,2],[42,7,3,3],[43,5,2,3],[42,4,3,2],
      [39,4,4,2],[38,3,3,2],[39,2,2,2],
      [44,2,2,3],[43,3,3,3],[43,10,4,2],
      [34,20,3,2],[36,19,4,2],[38,18,9,2],[37,18,3,1],
    ],
    trails:[
      {id:'saltglass',direction:'Lower shore walk',x:45,y:18},
      {id:'tideglass',direction:'Palm steps',x:40,y:1},
      {id:'suncrack',direction:'East dry terrace',x:45,y:10},
      {id:'redmesa',direction:'Upper limestone path',x:45,y:1},
    ],
    trailWalks:[[[40,3],[39,3],[39,4]],[[36,11],[40,11]],[[40,19],[43,19]]],
    fixtures:[
      {name:'netCourt',x:38,y:9,approach:{x:38,y:10},label:'Net-mending court',
        words:'Etta stretches each repaired net between these posts. The old harbor wall shelters the work from the sea breeze.'},
      {name:'coastalSeat',x:38,y:17,approach:{x:38,y:18},label:'Limestone recess',
        words:'The sea-facing seat is cut into the retaining wall. Sol waits here while the harbor lamps are lit.'},
    ],
  },
  pinecross:{
    cols:47,rows:35,
    paving:[
      [29,21,3,1],[31,19,1,3],[32,19,7,1],
      [37,17,2,4],[36,14,2,4],[37,12,2,3],[38,10,2,3],
      [38,8,2,3],[37,6,2,3],[37,4,2,3],[38,3,2,2],
      [39,7,5,2],[39,18,5,2],[42,19,5,2],
      [37,20,2,3],[36,22,2,3],[37,24,3,2],[39,25,4,2],
      [41,26,6,2],[40,17,3,2],
    ],
    trails:[
      {id:'canopy',direction:'North cedar climb',x:39,y:2},
      {id:'rill',direction:'East riverbank',x:45,y:19},
      {id:'ember',direction:'Southeast seasoning road',x:45,y:26},
    ],
    trailWalks:[[[39,3],[38,3],[38,5]],[[39,19],[42,19]],[[39,26],[42,26]]],
    fixtures:[
      {name:'millLookout',x:42,y:7,approach:{x:42,y:8},label:'Waterwheel lookout',
        words:'The uphill bench faces the millrace. Jules listens for a steady wheel before sending walkers across the bridge.'},
      {name:'cedarStacks',x:41,y:16,approach:{x:41,y:17},label:'Seasoned cedar court',
        words:'Gus leaves air between every layer of cedar. Ida marks each stack with the winter it was cut.'},
      {name:'dryingRack',x:41,y:24,approach:{x:41,y:25},label:'Open-air drying rack',
        words:'Thin boards hang above the wet ground. The river breeze dries both faces before they go to the signal workshop.'},
    ],
  },
};

export function trailhead({id,direction,x,y}){
  const route=getRoute(id),approach={x,y:y+1};
  return {
    gate:{id,direction,x,y,approach},
    furnishing:{name:'trailGate',code:'i',x:x-1,y,width:3,height:1,visualHeight:2.4,approach,
      interaction:{kind:'trail',id,direction,label:route.name,verb:'Enter '+route.name}},
    station:{label:route.name,detail:direction,at:{x,y},approach},
  };
}

export function expandSunkist(grid){
  const cols=43,rows=42;
  const tiles=Array.from({length:rows},(_,y)=>Array.from({length:cols},(_,x)=>
    y<grid.length&&x<grid[0].length?grid[y][x]:
      x===cols-1||y===0||y===rows-1||(y>=grid.length&&x<35)?'T':'.'));
  const pave=(x,y,w,h)=>{for(let j=y;j<y+h;j++)tiles[j].fill('#',x,x+w);};
  // Four door courts join an orchard lane. The old shops remain on their
  // original thresholds; the paths run through the gaps between their lots.
  [[30,7,10,1],[30,15,10,1],[24,26,17,1],[30,32,10,1],
    [38,5,2,33],[35,38,5,2],[35,35,5,2],[35,15,4,1],
    [40,25,2,2],[38,2,2,2],[40,21,2,3]].forEach(r=>pave(...r));
  const gates=[],furnishings=[],stations=[];
  for(const spec of [
    {id:'maple',direction:'North lane gate',x:10,y:0},
    {id:'gale',direction:'Northeast orchard climb',x:38,y:4},
    {id:'cairn',direction:'East ridge path',x:40,y:24},
  ]){
    const t=trailhead(spec);
    tiles[spec.y].fill('i',spec.x-1,spec.x+2);
    gates.push(t.gate);furnishings.push(t.furnishing);stations.push(t.station);
  }
  const put=(name,code,x,y,width,height,visualHeight,interaction,approach)=>{
    for(let j=y;j<y+height;j++)tiles[j].fill(code,x,x+width);
    furnishings.push({name,code,x,y,width,height,visualHeight,interaction,approach});
    if(interaction&&approach)stations.push({label:interaction.label,detail:interaction.words||'Orchard lane',
      at:{x:Math.max(x,Math.min(x+width-1,approach.x)),y},approach});
  };
  for(const [x,y] of [[35,10],[40,10],[35,19],[40,18],[35,23],[40,30]])
    put('appleTree','p',x,y,2,1,3.1);
  for(const [x,y] of [[40,20],[40,22],[35,40]])put('laneRocks','p',x,y,2,1,1.4);
  put('parkBench','+',35,14,2,1,1.12,
    {kind:'bench',label:'Orchard bench',verb:'Sit on the bench',seat:{center:36,foot:14.93,
      buddy:{x:35,y:15,facing:'right'},message:'June sorts windfalls under the next row of trees. The hill path begins above the orchard.'}},
    {x:36,y:15});
  put('diningTable','p',36,34,2,1,1.4,
    {label:'Orchard sorting table',verb:'Inspect the sorting table',
      words:'June keeps bruised apples in one basket and good keeping fruit in another. Opal leaves patched carrying straps on the end of the table.'},
    {x:37,y:35});
  return {cols,rows,grid:tiles.map(row=>row.join('')),gates,furnishings,stations,
    trailWalks:[[[38,8],[38,12]],[[38,18],[38,22]],[[38,33],[38,37]]],
  };
}
