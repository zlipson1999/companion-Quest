import {phraseAt,tunes} from './arrangements';
// Original handheld score. Schedule a small rolling window of notes so the
// pocket edition needs no network, samples, or separate audio install.
let mix=1;
let ctx, bus, hiss, beat = 0, nextBeat = 0, interval, lastFoot = -1;
let scene = '', night = false, intense = false, quiet = true, music = false, sky = 'clear';
export function soundSeed(key) {
  let n = 17;
  for (const c of String(key)) n = ((n * 31) + c.charCodeAt(0)) >>> 0;
  return n;
}
const scales = [[0,2,4,7,9,12,14,16], [0,3,5,7,10,12,15,17], [0,2,5,7,9,12,14,17]];
const melodies = [
  [2,3,4,6,5,3,4,2,1,2,3,5,4,2,1,0], [5,4,3,1,2,4,0,2,1,4,3,5,2,3,1,0],
  [0,1,2,5,3,2,3,1,0,2,4,3,2,1,2,0], [4,3,1,3,2,4,5,2,4,6,4,2,1,3,1,0],
];
// Two sixteen-step phrases, bass progression and pulse per region.
// Night answers the lead with a lower octave and longer note tails.
const themes={
  grove:      ['0235332142321002','2403635210232010',[0,5,4,7],.268],
  tideglass:  ['0154321356514231','3202421645321320',[0,7,5,2],.296],
  redmesa:    ['0024003513554312','3002451300124210',[0,3,5,7],.211],
  moonfen:    ['5312103164321010','2653120142123010',[0,7,3,5],.312],
  frostpine:  ['5405210652163021','2465321624123100',[0,4,9,5],.288],
  copper:     ['0203431202356423','1103224304532100',[0,5,10,7],.204],
  starfall:   ['0632513426653245','1463625425101310',[0,9,2,7],.245],
  amber:      ['0331543224321012','2103224532124200',[0,5,7,4],.281],
  thunderstep:['3003052105341232','5030351246464200',[0,3,10,5],.183],
  mangrove:   ['1302154262352120','4205310243213200',[0,2,5,7],.243],
  deephorizon:['0256143215632102','6675462353212000',[0,5,9,10],.304],
};
export const compositions=Object.fromEntries(Object.entries(themes).map(([region,[a,b,bass,pulse]])=>
  [region,{song:[...a,...b].map(Number),bass,pulse}]));
const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
function tone(freq, duration, volume, offset = 0, wave = 'sine', end) {
  if (!ctx || quiet || ctx.state !== 'running') return;
  const t = ctx.currentTime + Math.max(0, offset);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(volume, t + 0.009);
  env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  const osc = ctx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  if (end) osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.82);
  osc.connect(env).connect(bus);
  osc.start(t); osc.stop(t + duration + 0.01);
}
function rustle(center, duration, level, delay = 0) {
  if (!ctx || quiet || ctx.state !== 'running') return;
  const t = ctx.currentTime + Math.max(0, delay);
  const src = ctx.createBufferSource();
  src.buffer = hiss;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = center; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001,t);
  gain.gain.linearRampToValueAtTime(level, t + duration * 0.22);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(gain).connect(bus);
  src.start(t); src.stop(t + duration + 0.01);
}
export function cue(id, variant = '') {
  if (id === 'low' || id === 'normal') { intense = id === 'low'; return; }
  if (quiet || !ctx || ctx.state !== 'running') return;
  const hash = soundSeed(variant);
  if (id === 'step') {
    if (ctx.currentTime - lastFoot < 0.12) return;
    lastFoot = ctx.currentTime;
    const f = { wood: 480, stone: 1000, tunnel: 840, snow: 2900, sand: 2400, grass: 1650 }[variant] || 1200;
    rustle(f, variant === 'snow' ? 0.18 : 0.09, 0.085);
    tone(f / 6,0.066,0.04,0,'triangle',70);
    if (variant === 'tunnel') {
      rustle(720,0.18,0.035,0.085);
      tone(128,0.21,0.014,0.085,'triangle',65);
    }
  } else if (id === 'cry') {
    const f = 280 + (hash % 540);
    tone(f,0.22,0.092,0,'triangle',f * 1.6);
    tone(f * 1.23,0.24,0.073,0.12,'sine',f * (0.6 + (hash % 13) / 20));
    if (hash % 2) tone(f * 1.6,0.13,0.052,0.31,'sine',f);
  } else if (id === 'bag') {
    rustle(390,0.33,0.2); tone(185,0.24,0.058,0,'triangle',95);
    tone(1450,0.17,0.04,0.12,'sine',1210);
  } else if (id === 'page') {
    rustle(1450,0.22,0.115); rustle(3700,0.12,0.07,0.08);
  } else if (id === 'equipment') {
    tone(102,0.21,0.08,0,'triangle',64);
    [760,1040,1680].forEach((n,i) => tone(n + hash % 190,0.24,0.033,0.02 * i));
  } else if (id === 'water') {
    rustle(750,0.5,0.1); tone(330,0.13,0.043,0.15,'sine',950);
  } else if (id === 'grow') {
    [60,67,72,76,79,83,84,88,91,96].forEach((n,i) => tone(pitch(n),0.95,0.074,i * 0.117,'triangle'));
  }
}
export function scoreFor(key, dark, danger) {
  const h = soundSeed(key);
  const fight = key.startsWith('battle');
  const fast = fight || key === 'gym';
  const local=tunes[key];
  const score=key.startsWith('trail-') ? compositions[key.slice(6)] : null;
  return {
    root: (dark ? 53 : 60) + h % 8, bass:score?.bass || [0,5,9,7], stride: score ? score.pulse*(dark?1.18:1) : (danger ? 0.135 : fight ? 0.177 : fast ? 0.216 : dark ? 0.359 : 0.264) + (h % 4) * 0.006,
    scale: scales[fight ? 1 : dark ? 2 : h % 3], song: score?.song || (local?[...local].map(Number):null) || melodies[(h >>> 5) % melodies.length], fast, h,
  };
}
function tick() {
  if (!ctx || ctx.state !== 'running' || quiet || !scene) return;
  if (nextBeat < ctx.currentTime - 0.08) nextBeat = ctx.currentTime + 0.035;
  const score=scoreFor(scene,night,intense);
  const {root,stride,fast}=score;
  while (nextBeat < ctx.currentTime + 0.16) {
    const at = nextBeat - ctx.currentTime;
    if (music) {
      const {chord,band,note,lead,bass,reply,pad,bell,level,beat:drums}=phraseAt(score,beat);
      const vol=mix*level;
      if(bass)tone(pitch(root+chord-24),stride*4.8,.072*vol,at,'triangle');
      if(lead)tone(pitch(note),stride*(night?3.5:2.15),.058*vol,at,night||band===0?'sine':'triangle');
      if(reply)tone(pitch(reply-12),stride*3,.033*vol,at+.015,'sine');
      if(bell)for(const harmonic of [1,2,3])tone(pitch(root+12)*harmonic,stride*7/harmonic,.037*vol/harmonic,at,'sine');
      for(const n of pad)tone(pitch(n),stride*7.75,.018*vol,at,'sine');
      if(drums&&beat%4===1)tone(pitch(root+chord-5),stride*2.4,.025*vol,at);
      if(drums&&fast&&beat%2===0)tone(110,stride,.049*vol,at,'sine',48);
      if(drums&&(fast||beat%8===5))rustle(4900,.075,.026*vol,at);
    }
    if(scene==='tunnel' && [1,6,16].includes(beat%23)){
      const f=665+(beat*347)%430;
      tone(f,.105,.041,at,'sine',f*1.6);
      tone(f*1.58,.28,.016,at+.105,'sine');
      tone(f*1.58,.4,.007,at+.31,'sine');
      rustle(1930,.23,.018,at+.07);
    }
    const outdoors = scene === 'lane' || scene.startsWith('trail');
    if (outdoors) {
      if (beat % 8 === 0) rustle(sky === 'rain' || sky === 'storm' ? 2200 : 530,stride * 11, sky === 'storm' ? 0.08 : 0.032,at);
      if (beat % 31 === 8) {
        const f = night ? 3200 : 1420;
        tone(f,0.18,0.023,at,'sine',f * 1.4);
        tone(f * 1.25,0.21,0.021,at + 0.22,'sine',f * 0.83);
      }
      if (beat % 16 === 4) rustle(1220,1.9,0.039,at);
    }
    // A distant, wordless two-voice murmur on the busy square and gym floor.
    if ((scene === 'gym' || (scene === 'lane' && !night)) && beat % 29 === 3) {
      [147,167,158,236,219].forEach((f,i) => tone(f,0.31,0.014,at + i * 0.12,'triangle',f * 1.12));
    }
    nextBeat += stride; beat++;
  }
}
function unlock() {
  if (quiet || typeof window === 'undefined') return;
  try {
    if (!ctx) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return;
      ctx = new Engine(); bus = ctx.createGain(); bus.gain.value = 0.64;
      if(ctx.createDynamicsCompressor){
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-13;limiter.ratio.value=5;
        bus.connect(limiter).connect(ctx.destination);
      }else bus.connect(ctx.destination);
      hiss = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!interval) interval = setInterval(tick, 65);
  } catch (e) { /* The chapter also works with sound disabled by the browser. */ }
}
export function listenForSound() {
  if (typeof document === 'undefined') return undefined;
  const visibility = () => {
    if (document.hidden) ctx?.suspend().catch(() => {});
    else if (ctx && !quiet) unlock();
  };
  document.addEventListener('pointerdown',unlock,true);
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('visibilitychange',visibility);
  return () => {
    document.removeEventListener('pointerdown',unlock,true);
    document.removeEventListener('keydown',unlock,true);
    document.removeEventListener('visibilitychange',visibility);
    clearInterval(interval); interval = null;
    if (bus) bus.gain.value = 0;
  };
}
export function conduct(key, clock, settings) {
  if (key !== scene || night !== clock.night) {
    intense = false; beat = 0; nextBeat = 0;
  }
  scene = key; night = clock.night; sky = clock.weather;
  mix=settings.softScore?.52:1;
  quiet = !!settings.muted; music = !settings.bgmMuted;
  if (bus) bus.gain.value = quiet ? 0 : 0.64;
}
