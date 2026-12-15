// One pixel sampling rule for every illustrated atlas and ground plane.
// Keep interaction geometry independent of shadow and crop padding.
const crisp=Object.freeze({imageRendering:'pixelated'});
export const pixelFinish=platform=>platform==='web'?crisp:null;
export const lightWash=Object.freeze({night:'#16244858',dawn:'#f7b69221',dusk:'#b864521e',day:'transparent'});
export function paintedTile({width,height},district){
  const edge=district?33:23;
  return Math.max(26,Math.ceil(width/edge),Math.ceil(height/edge),
    Math.round(Math.min(width/(district?13:11),height/(district?11:10))));
}
export function onCamera(person,area){
  if(!area||person.entering||person.seated||person.id==='rowan'||person.spriteKey)return true;
  const {x,y}=person;
  return !(x<area.left||x>area.right||y<area.top||y>area.bottom);
}
export function objectShadow(width,base,tile){
  return {position:'absolute',left:width*.06,top:base-tile*.18,width:width*.88,height:tile*.18,
    borderRadius:tile,backgroundColor:'#1b263c59'};
}
