// A cooperative game with no access to the main save. The host orders
// inputs. Only one movement letter or a bounded position snapshot travels.
export const grounds = [
  'TTTTTTTTTTT',
  'T....~....T',
  'T.T..~..T.T',
  'T....~....T',
  'T..T...T..T',
  'T....~....T',
  'T.T..~..T.T',
  'T....~....T',
  'TTTTTTTTTTT',
];
export const fires = [12,26,78,20,28,86];
export const meeting=[48,50];
export const stride = { u:-11,d:11,l:-1,r:1 };
const open = v=>Number.isInteger(v) && grounds[Math.floor(v/11)]?.[v%11]==='.';
export const freshRelay=()=>({feet:[45,53],bright:0,moves:0});
export const relayWon = r=>r.bright===63 && r.feet.every((p,i)=>p===meeting[i]);
export function validRelay(r){
  return !!r && Array.isArray(r.feet)&&r.feet.length===2&&r.feet.every(open)&&r.feet[0]!==r.feet[1]
    && Number.isInteger(r.bright)&&r.bright>=0&&r.bright<64 && Number.isSafeInteger(r.moves)&&r.moves>=0;
}
export function advanceRelay(r,who,key){
  if(![0,1].includes(who)||!Object.hasOwn(stride,key)||relayWon(r))return r;
  const next=r.feet[who]+stride[key];
  if(!open(next)||r.feet.includes(next))return r;
  const feet=r.feet.slice();
  feet[who]=next;
  const lamp=fires.indexOf(next);
  const light=lamp>=0&&Math.floor(lamp/3)===who ? 1<<lamp : 0;
  return {feet,bright:r.bright|light,moves:r.moves+1};
}
export function parseSignal(text,type){
  if(typeof text!=='string'||text.length>32000||!text.trim().startsWith('CQ13.'))throw Error('Invalid invitation.');
  const parsed=JSON.parse(decodeURIComponent(text.trim().slice(5)));
  if(parsed.type!==type||typeof parsed.sdp!=='string'||!parsed.sdp.startsWith('v=0')||
    !parsed.sdp.includes('m=application')||/m=(audio|video)/i.test(parsed.sdp))throw Error('Wrong card.');
  return {type,sdp:parsed.sdp};
}
export async function signalCard(peer,host){
  await peer.setLocalDescription(await (host?peer.createOffer():peer.createAnswer()));
  if(peer.iceGatheringState!=='complete')await new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);peer.onicegatheringstatechange=null;resolve();};
    const timer=setTimeout(done,6000);
    peer.onicegatheringstatechange=()=>{if(peer.iceGatheringState==='complete')done();};
  });
  if(!peer.localDescription)throw Error('Room closed.');
  const {type,sdp}=peer.localDescription;
  return 'CQ13.'+encodeURIComponent(JSON.stringify({type,sdp}));
}
