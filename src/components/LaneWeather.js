import React, { memo, useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, Rect, Path, RadialGradient, Stop } from 'react-native-svg';
import { worldBuildingLayouts } from '../data/worldFrame';
import useReducedMotion from '../state/useReducedMotion';
import { puddleAt } from '../state/buddyReducer';
import { festivalRoute } from '../state/laneReducer';

const fill = { position:'absolute', left:0, top:0, right:0, bottom:0 };
const wet = (weather) => weather === 'rain' || weather === 'storm';
const series = (n, fn) => Array.from({ length:n }, (_, i) => fn(i));
// Browser animations are independent of gameplay ticks, including during
// camera movement. Static keyframes avoid allocating a sheet on every resize.
const drop = dx => ({ animationKeyframes: {
  '0%': { opacity:.5, transform:'translate(0,0)' }, '20%': {opacity:.95},
  '80%': {opacity:.95}, '100%':{opacity:.5, transform:'translate('+dx+',50%)'},
} });
const skies = Platform.OS === 'web' && StyleSheet.create({
  rain: drop('-10%'), leaves: drop('62px'), snow: drop('18px'),
  fireflies: { animationKeyframes:{
    '0%': {opacity:0,transform:'translate(0,50%)'}, '20%':{opacity:.92}, '80%':{opacity:.9},
    '100%':{opacity:0,transform:'translate(18px,calc(50% - 25px))'},
  }},
  water: {animationKeyframes:{'0%,100%':{opacity:.18,transform:'translateX(-1px)'},'52%':{opacity:.78,transform:'translateX(2px)'}}},
  current: { animationKeyframes:{
    '0%':{opacity:.18,transform:'translateX(0)'}, '50%':{opacity:.7},
    '100%':{opacity:.18,transform:'translateX(5%)'},
  }},
  smoke: { animationKeyframes:{
    '0%':{opacity:0,transform:'translate(0,0)'}, '15%':{opacity:.46},
    '50%':{transform:'translate(20%,-99%)'}, '75%':{opacity:.23},
    '100%':{opacity:0,transform:'translate(85%,-198%)'},
  }},
});
const repeat = ms => ({ animationIterationCount:'infinite', animationTimingFunction:'linear', animationDuration:ms+'ms' });
const Motion = skies ? View : Animated.View;

function useLoop(ms) {
  const phase = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (skies || reduced || !ms) return undefined;
    const loop = Animated.loop(Animated.timing(phase,{ toValue:1, duration:ms, easing:Easing.linear,
      isInteraction:false, useNativeDriver:Platform.OS !== 'web' }));
    loop.start();
    return () => { loop.stop(); phase.setValue(0); };
  }, [phase,reduced,ms]);
  return { phase, reduced };
}

// Repeat a single light particle sheet. One animated transform per layer,
// independent of the map's scale and of the number of drops on screen.
export const WeatherFront = memo(function WeatherFront({ weather, season, night, width, height, light }) {
  const rain = wet(weather);
  const snow = weather === 'snow';
  const fireflies = !rain && !snow && night && season !== 'winter';
  const leaves = !rain && !snow && !night && season !== 'winter';
  const visible = rain || snow || (!light && (leaves || fireflies));
  const ms = !visible ? 0 : rain ? (weather === 'storm' ? 660 : 980) : snow ? 5700 : 8400;
  const { phase, reduced } = useLoop(ms);
  if (!visible || reduced || !width || !height) return null;
  const count = Math.min(leaves?18:light ? 48 : 120, Math.max(leaves?5:14, Math.round(width*height*(light ? .32 : 1)/(rain ? 3600 : snow ? 6100 : 24000))));
  const drift = rain ? -height*.21 : leaves ? 62 : 18;
  const w = width + Math.abs(drift)*2;
  const h = height;
  const color = rain ? '#b4e6fe' : snow ? '#fff' : fireflies ? '#f5f693' : season === 'spring' ? '#ffd6dc' : season==='summer'?'#accc5f':'#f9a146';
  const sheet = series(count, i => {
    const x = ((i*97+11)%191)/191 * w;
    const y = ((i*i*13+i*71+17)%337)/337 * h;
    const opacity = (i%3+1)*(rain ? .13 : .25);
    return rain ? <Path key={i} d={'M'+x+' '+y+'l-2.25 10.5'} stroke={color} opacity={opacity} strokeWidth={1.15} /> :
      leaves ? <Path key={i} d={'M'+x+' '+y+'q5 -2 7 3q-5 2 -7 -3'} fill={color} opacity={opacity}/> :
      <Rect key={i} x={x} y={y} width={i%2+2} height={i%2+2} fill={color} opacity={opacity}/>;
  });
  return <View pointerEvents="none" style={{ ...fill, overflow:'hidden' }}>
    <Motion style={[{position:'absolute',left:-Math.abs(drift),top:-h,width:w,height:h*2},
      skies ? [skies[rain ? 'rain' : snow ? 'snow' : fireflies ? 'fireflies' : 'leaves'], repeat(ms)] : {
      transform:[{ translateY:phase.interpolate({ inputRange:[0,1], outputRange:fireflies ? [h,h-25] : [0,h] }) },
        { translateX:phase.interpolate({ inputRange:[0,.5,1], outputRange:[0,drift*.5,drift] }) }],
      opacity:phase.interpolate({ inputRange:[0,.2,.8,1], outputRange:fireflies ? [0,.92,.9,0] : [.5,.95,.95,.5] }) }]}>
      {[0,1].map((i)=><Svg key={i} width={w} height={h}>{sheet}</Svg>)}
    </Motion>
  </View>;
});

// Laid before the patrols arrive and packed away after lunch. The
// checkered ground cloth is walkable so the short route stays open.
function Picnic({ s }) {
  return <Svg width={s*2.85} height={s*1.55} viewBox="0 0 74 40" style={{position:'absolute',left:s*1.16,top:s*21.43}}>
    <Path d="M3 9h69v30H3z" fill="#25271a" opacity=".46"/>
    <Path d="M1 7h69v29H1z" fill="#6b3327"/>
    <Path d="M2 8h67v26H2z" fill="#e8c590"/>
    {series(6,i=><Rect key={i} x={4+i*11} y="8" width="5" height="26" fill="#a23b36" opacity=".58"/>)}
    {series(3,i=><Rect key={i} x="2" y={9+i*9} width="67" height="4" fill="#a23b36" opacity=".58"/>)}
    <Path d="M2 9h66v24H2z" fill="none" stroke="#fff1bf" strokeDasharray="2 2"/>
    <Ellipse cx="28" cy="24" rx="14" ry="6" fill="#733b2b" opacity=".56"/>
    <Ellipse cx="27" cy="22" rx="13" ry="6" fill="#faf3cc" stroke="#774829"/>
    <Ellipse cx="27" cy="22" rx="10" ry="4" fill="#d6c092"/>
    {[18,27].map(x=><React.Fragment key={x}>
      <Rect x={x} y="17" width="9" height="7" rx="3" fill="#ce702d" stroke="#672d17"/>
      <Path d={'M'+(x+2)+' 20l2 -2m1 2 2 -2'} stroke="#ffdc82" strokeWidth="1.6"/>
    </React.Fragment>)}
    <Path d="M47 17v-7q0 -9 6 -9t6 9v7" fill="none" stroke="#613019" strokeWidth="3"/>
    <Path d="M47 14v-5q0 -8 6 -8t6 8v5" fill="none" stroke="#e2ac5c"/>
    <Path d="M42 12h22l-3 13H45z" fill="#a05d2d" stroke="#522e1b" strokeWidth="2"/>
    <Path d="M43 14h20m-18 4h16m-15 4h14m-12 -6v7m5 -7v7m5 -7v7" stroke="#f8c574" strokeWidth="1.4"/>
    <Path d="M48 11h13v6h-2v2h-8v-3h-3z" fill="#fff3ba"/>
    <Path d="M51 13h9m-7 -2v6" stroke="#789053" strokeWidth="2"/>
  </Svg>;
}

function TimberBridge({ s }) {
  return <Svg width={s*5.48} height={s*1.65} viewBox="0 0 274 82" style={{ position:'absolute', left:1.76*s, top:16.62*s }}>
    <Rect x="4" y="27" width="266" height="51" rx="4" fill="#113433" opacity=".55"/>
    <Rect x="2" y="19" width="270" height="52" fill="#553722"/>
    {series(18,i=><React.Fragment key={i}>
      <Rect x={3+i*15} y={19+(i%2)} width="14" height="48" fill={['#b0784c','#c9925a','#bc875a'][i%3]}/>
      <Path d={'M'+(4+i*15)+' 24v41m5 -8v-18'} stroke="#edbd7c" strokeWidth="1.7"/>
      <Path d={'M'+(9+i*15)+' 26v3m0 31v3'} stroke="#6b422b" strokeWidth="2.8"/>
    </React.Fragment>)}
    <Path d="M5 11H270M5 61H270" stroke="#5e371f" strokeWidth="6"/>
    <Path d="M5 9H270M5 59H270" stroke="#dda56c" strokeWidth="2"/>
    {[2,85,176,260].flatMap(x=>[2,53].map(y=><React.Fragment key={x+'-'+y}>
      <Rect x={x} y={y} width="11" height="19" fill="#754323" stroke="#503124" strokeWidth="2"/>
      <Rect x={x} y={y} width="11" height="7" fill="#edc591" stroke="#835132"/>
    </React.Fragment>))}
  </Svg>;
}

export const LaneGround = memo(function LaneGround({ s, map, weather, bridge, period, season, hour, light }) {
  const { phase:current, reduced } = useLoop(light?0:3400);
  const w = s*map.cols;
  const h = s*map.rows;
  const cast = period==='night'?.18:Math.max(-1,Math.min(1,(12-(hour??12))/6));
  const reflections=[];
  if(map.regional) map.grid.forEach((row,y)=>[...row].forEach((tile,x)=>{
    if(tile==='~' && (x+3*y)%3===1)reflections.push([x+.28,y+.48]);
  }));
  const rain = wet(weather);
  // Batch like-coloured ground geometry. These are background marks with
  // no interaction and a common depth, even at full-map zoom.
  let leaves='',shadows='',puddles='';
  map.grid.forEach((row,y)=>[...row].forEach((tile,x)=>{
    const seed = (x*171+y*83+17*x*y)%101;
    if(tile==='T'||tile==='!')shadows+='M'+(x+.11)+' '+(y+.88)+'l'+(cast*1.5)+' .42h.8l'+(-cast*1.5)+' -.42z';
    else if(tile==='.'&&seed%3===0)leaves+='M'+(x+.12)+' '+(y+.61)+'l-.04 -.12 .11 .06 .05 -.11v.17z';
    else if(rain&&puddleAt(tile,x,y))puddles+='M'+(x+.11)+' '+(y+.72)+'a.43 .118 0 1 0 .86 0a.43 .118 0 1 0 -.86 0Z';
  }));
  return <View pointerEvents="none" style={{ ...fill }}>
    <Svg width={w} height={h} viewBox={'0 0 '+map.cols+' '+map.rows} style={fill}>
      {weather === 'snow' ? <Rect width={map.cols} height={map.rows} fill="#d8f1f2" opacity=".38"/> : null}
      {shadows && <Path d={shadows} fill="#152521" opacity=".24"/>}
      {leaves && <Path d={leaves} fill={season==='autumn' ? '#dfa047' : '#b4cb68'} opacity=".54"/>}
      {puddles && <Path d={puddles} fill="#78acc8" stroke="#c9e9ea" strokeWidth=".022" opacity=".56"/>}
      {worldBuildingLayouts(map).map(b=>{
        const end=b.y+b.height-.19;
        const lean=cast*b.height*.32;
        const edge=lean<0?b.x+.6:b.x+b.width-.6;
        return <Path key={b.name} fill="#1c2924" opacity={rain?.1:.22}
          d={'M'+edge+' '+(end-1.8)+' l'+lean+' .78 v1.1 l'+(-lean)+' -.08Z'}/>;
      })}
      {!map.regional && <Path d="M3.34 16.22l1.9 -.89 .93 .37 .58 .89 -1.53 -.28 -1.3 .35zM2.2 18l.62 .54 .32 1.08 -.28 .22 -.52 -.67z" fill="#173f41" opacity=".19"/>}
    </Svg>
    {map.regional ? <Motion style={[{position:'absolute',left:0,top:0,width:w,height:h,opacity:.4},
      skies ? !light && !reduced && [skies.water,repeat(3700)] :
      {opacity:current.interpolate({inputRange:[0,.5,1],outputRange:[.22,.7,.22]})}]}>
      <Svg width={w} height={h} viewBox={'0 0 '+map.cols+' '+map.rows}>
        {reflections.length>0 && <Path d={reflections.map(([x,y])=>'M'+x+' '+y+'h.18l.06 -.05h.21m-.3 .14h.14').join('')}
          fill="none" stroke={period==='night'?'#f4d38d':'#c2efea'} strokeWidth=".052"/>}
      </Svg>
    </Motion> : <>
    <Motion style={[{ position:'absolute',left:2.6*s,top:15.65*s,width:4.1*s,height:4.3*s,opacity:.18 },
      skies ? !light && !reduced && [skies.current, repeat(3400)] : { opacity:current.interpolate({ inputRange:[0,.5,1], outputRange:[.18,.7,.18] }),
      transform:[{ translateX:current.interpolate({ inputRange:[0,1], outputRange:[0,s*.2] }) }] }]}>
      <Svg width={4.1*s} height={4.3*s} viewBox="2.6 15.65 4.1 4.3">
        {series(19,i=><Path key={i} d={'M'+(3.14+((i*13)%31)/10)+' '+(15.95+((i*19)%36)/10)+'h.17v.05h.19'} stroke="#acf0de" strokeWidth=".047" fill="none"/>)}
        <Ellipse cx="3.31" cy="18.01" rx=".49" ry=".17" stroke="#a1ded3" fill="none" strokeWidth=".034"/>
        <Ellipse cx="4.32" cy="19.63" rx=".37" ry=".12" stroke="#b2f0db" fill="none" strokeWidth=".036"/>
      </Svg>
    </Motion>
    {(hour === 12 || hour === 13) && <Picnic s={s}/>}
    </>}
    {bridge ? <TimberBridge s={s}/> : null}
  </View>;
});

export function Footprints({ x, y, s, surface }) {
  const [steps,setSteps] = useState([]);
  const last = useRef({x,y});
  useEffect(() => {
    const previous = last.current;
    last.current = {x,y};
    if (previous.x === x && previous.y === y) return undefined;
    setSteps((p)=>[previous,...p].slice(0,6));
    const timer = setTimeout(()=>setSteps([]),8400);
    return () => clearTimeout(timer);
  },[x,y]);
  return <View pointerEvents="none" style={fill}>
    {steps.map((step,i)=><View key={i} style={{ position:'absolute', left:(step.x+.32)*s, top:(step.y+.58)*s, opacity:(7-i)*.09 }}>
      {[0,1].map(j=><View key={j} style={{ position:'absolute', top:s*j*.12, left:s*j*.22, width:s*.13, height:s*.21,
        backgroundColor:surface === 'snow' ? '#486579' : '#473526', borderRadius:s*.08 }}/>)}
    </View>)}
  </View>;
}

const openings = {
  pottingShed:[[.22,.62],[.76,.62]],workshop:[[.22,.67],[.79,.67]],
  caravan:[[.23,.57],[.74,.57]],leagueHall:[[.27,.61],[.72,.61]],
  southTunnel:[[.32,.64],[.68,.64]],
  millHouse:[[.20,.70],[.74,.70]],
  cottage:[[.208,.48],[.62,.43],[.18,.724],[.62,.731],[.87,.696]],
  fitnessHall:[[.13,.70],[.61,.70],[.85,.61]],
  gardenCottage:[[.185,.65],[.617,.65],[.87,.60]],
};
export const LanternSky = memo(function LanternSky({ map, s, period, weather, festival, light }) {
  const id = 'lantern'+useId().replace(/[^a-z0-9]/gi,'');
  const dark = period === 'night' || period === 'dusk';
  const tone = { night:'#101a48', dusk:'#482a58', dawn:'#ffb776', day:'#1b335b' }[period];
  const strength = { night:.48, dusk:.26, dawn:.115, day:0 }[period] + (wet(weather) ? .095:0);
  const buildings = worldBuildingLayouts(map);
  const unlit = festival ? festivalRoute(festival).filter(lamp => !festival.lamps.includes(lamp.name)) : [];
  const { phase:smoke, reduced } = useLoop(weather !== 'storm' ? 5700 : 0);
  return <View pointerEvents="none" style={{ ...fill, zIndex:80000 }}>
    <View style={{ position:'absolute', top:-s*2,left:-s*2,right:-s*2,bottom:-s*2, backgroundColor:tone, opacity:strength }} />
    {dark ? <Svg width={map.cols*s} height={map.rows*s} viewBox={'0 0 '+map.cols+' '+map.rows} style={fill}>
      <Defs><RadialGradient id={id} cx=".5" cy=".5" r=".5">
        <Stop offset="0%" stopColor="#fff8ad" stopOpacity=".87"/>
        <Stop offset="38%" stopColor="#ffc455" stopOpacity=".31"/>
        <Stop offset="100%" stopColor="#fbad42" stopOpacity="0"/>
      </RadialGradient></Defs>
      {buildings.flatMap(({name,x,y,width,height})=>(openings[name]||[]).map(([dx,dy],i)=>
        <Ellipse key={name+i} cx={x+width*dx} cy={y+height*dy} rx=".68" ry=".61" fill={'url(#'+id+')'}/>))}
      {map.grid.flatMap((row,y)=>[...row].map((c,x)=> c === '!' && !unlit.some(l => Math.abs(l.x - x) === 1 && l.y === y) ? <React.Fragment key={x+'-'+y}>
        <Ellipse cx={x+.5} cy={y-.28} rx="1.75" ry="1.75" fill={'url(#'+id+')'}/>
        <Ellipse cx={x+.5} cy={y+.97} rx="1.7" ry=".72" opacity=".54" fill={'url(#'+id+')'}/>
      </React.Fragment>:null))}
    </Svg> : null}
    {festival ? <Svg width={map.cols*s} height={map.rows*s} viewBox={'0 0 '+map.cols+' '+map.rows} style={fill}>
      {festivalRoute(festival).map(lamp => {
        const x = lamp.x + .5, y = lamp.y + .66;
        const post = x + (map.grid[lamp.y][lamp.x-1] === '!' ? -1 : 1);
        return unlit.includes(lamp) ? <React.Fragment key={lamp.name}>
          <Ellipse cx={x} cy={y+.18} rx=".49" ry=".2" stroke="#ffdc78" strokeWidth=".046" fill="#492213" fillOpacity=".38"/>
          <Path d={'M'+x+' '+(y-.48)+'l.24 .33 -.24 .33 -.24 -.33z'} stroke="#593314" strokeWidth=".055" fill="#ffd666"/>
          <Path d={'M'+x+' '+(y-.37)+'l.12 .2h-.24z'} fill="#fffcd6"/>
        </React.Fragment> : <React.Fragment key={lamp.name}>
          <Ellipse cx={post} cy={y+.18} rx=".49" ry=".2" fill="#ffbb55" opacity=".48"/>
          <Path d={'M'+post+' '+(y-.62)+'v.78'} stroke="#643419" strokeWidth=".075"/>
          <Rect x={post-.18} y={y-.98} width=".36" height=".45" rx=".065" fill="#ffe399" stroke="#844013" strokeWidth=".055"/>
          <Path d={'M'+(post-.25)+' '+(y-.98)+'h.5l-.25 -.16z'} fill="#763919"/>
        </React.Fragment>;
      })}
    </Svg> : null}
    {!light && !reduced && weather !== 'storm' ? buildings.filter(b=>['workshop','cottage','gardenCottage'].includes(b.name)).map(({name,x,y,width,height})=>
      <Motion key={name} style={[{ position:'absolute',width:s*.75,height:s*.91, left:(x+width*(name==='cottage'?.26:.195))*s, top:(y+height*(name==='cottage'?.075:.012))*s },
        skies ? [skies.smoke,repeat(5700)] : { opacity:smoke.interpolate({inputRange:[0,.15,.75,1],outputRange:[0,.46,.23,0]}),
        transform:[{translateY:smoke.interpolate({inputRange:[0,1],outputRange:[0,-s*1.8]})},
          {translateX:smoke.interpolate({inputRange:[0,.5,1],outputRange:[0,s*.15,s*.64]})}] }]}>
        <Svg width={s*.75} height={s*.91} viewBox="0 0 16 20">
          <Path fill="#fffbe9" d="M3 10H10V7H14V12H10V16H5V20H1V13H3ZM5 1H11V5H5Z"/>
        </Svg>
      </Motion>) : null}
  </View>;
});

