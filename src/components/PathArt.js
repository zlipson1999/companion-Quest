import React from 'react';
import Svg, { Path } from 'react-native-svg';

// Hand-registered silhouettes share a foot line and scale within each gait.
// Never substitute these for the original neutral adult, including Rowan's.
const stone = require('../../assets/handheld-world/cohesive-v3/stone-paths.png');
const gait = {
  power:[[17,23,401,321],[426,26,412,315],[846,21,410,323]],
  guard:[[37,399,388,336],[431,396,413,336],[859,398,401,337]],
  swift:[[19,778,391,358],[411,778,432,358],[847,778,415,358]],
};
export function stonePose(path,walking,phase,facing) {
  const row=gait[path];
  if(!row)return null;
  const frame=row[walking ? [0,1,0,2][phase&3] : 0];
  return {kind:'companion',sheet:[1282,1227],source:stone,frame,extent:[432,358],aspect:358/432,mirror:facing==='right'};
}
// Equipment cut for each discipline, worn behind the shoulders. No tinting
// of the species artwork. Keep the face, paws and ground contact clear.
export function Mantle({path,size,height}) {
  const art={
    power:['#b73f22','#ffd87a','M11 28L4 23 6 19 0 10 7 12 6 4 15 12 20 23Z','M6 19L13 22 9 13 11 16 10 10 19 23Z'],
    guard:['#257064','#9af5bc','M19 23L10 31 3 25 0 10 7 9 12 3 19 11Z','M5 20L3 13 9 12 12 7 17 14 12 24 9 19 9 26Z'],
    swift:['#334fb1','#acf2ff','M19 22L6 25 9 20 2 19 6 15 0 8 7 9 15 13 13 5 18 10Z','M4 11L10 12 16 17 9 15 14 19 7 18 15 21 10 22Z'],
  }[path];
  if(!art)return null;
  const [dark,light,d,shine]=art;
  return <Svg width={size*1.28} height={height} viewBox="0 0 48 36" style={{position:'absolute',left:-size*.14,bottom:0}}>
    {[undefined,'translate(48 0) scale(-1 1)'].map((t,i)=><React.Fragment key={i}>
      <Path d={d} transform={t} stroke="#281933" strokeWidth="1.4" fill={dark}/>
      <Path d={shine} transform={t} fill={light}/>
    </React.Fragment>)}
  </Svg>;
}

const starters=require('../../assets/handheld-world/cohesive-v3/starter-rest.png');
const expressions={
  sproutle:[[72,63,280,292],[94,423,244,357],[78,830,256,366]],
  emberkit:[[437,96,363,256],[454,442,345,339],[437,836,365,371]],
  dewbble:[[878,91,295,265],[886,438,281,345],[879,835,292,364]],
};
export function greetingPose(species,mood){
  const poses=expressions[species];
  if(!poses)return null;
  const idx=mood==='sleep'?0:['sit','watch','meet','love'].includes(mood)?1:['celebrate','find','splash'].includes(mood)?2:-1;
  const frame=poses[idx];
  if(!frame)return null;
  return {kind:'companion',sheet:[1245,1263],frame,source:starters,aspect:frame[3]/frame[2]};
}
