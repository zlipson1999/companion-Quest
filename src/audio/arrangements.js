// Eight phrases of eight bars. Each phrase has a bass line, a lead contour,
// a register and a distinct orchestration. A quiet pickup closes the loop.
const parts=[
  ['Prelude', [0,0,5,5,9,9,7,7],0,0],
  ['Theme',   [0,5,9,7,0,5,7,7],0,1],
  ['Response',[9,5,0,7,9,5,7,0],2,2],
  ['Crossing',[5,7,9,9,5,7,2,7],-1,3],
  ['Lullaby', [9,9,5,5,0,0,7,7],-2,0],
  ['Return',  [0,5,9,7,5,2,7,0],0,2],
  ['Chorus',  [5,7,0,9,5,2,7,7],1,3],
  ['Coda',    [9,5,0,7,5,7,0,0],0,1],
];
export const tunes={
  'town-alder':'0256764253465210', 'town-pinecross':'0542032142531010',
  'town-fenlight':'0013421567543021','town-coppervale':'2505421013352400',
  'town-amberwick':'0352425146425310','town-ringhaven':'5310367534201210',
  story:'0030530211025210', lane:'0321253442354210', garden:'2024310255432120',
  home:'0543254202312320', gym:'2042032513153050', tunnel:'0350321043232100',
};
export function phraseAt(score,beat){
  const step=beat%512, section=Math.floor(step/64), bar=Math.floor(step/8)%8;
  const [name,chords,bias,band]=parts[section];
  const {song,scale,root,bass}=score;
  const beats=step%8;
  const i=(Math.floor(step/2)+section*3)%song.length;
  const melody=section===3?song[song.length-i-1]:song[i];
  const degree=Math.min(7,Math.max(0,melody+bias));
  const note=root+scale[degree];
  const chord=(section===1||section===5)?bass[bar%4]:chords[bar];
  const active=step<503;
  return {name,band,chord,note:step>=496?root:note,lead:active&&beats%2===0&&(band!==0||beats%4===0),
    bass:beats===0||band>1&&beats===4,beat:active&&band>0,
    reply:band>=2&&beats%4===3?root+scale[(degree+2)%7]:null,
    pad:band===3&&beats===0?[root+chord-12,root+chord-5]:[],
    bell:step===0||step===256||step===496,level:section===4?.62:1};
}
