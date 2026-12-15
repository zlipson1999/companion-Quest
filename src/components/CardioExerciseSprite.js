import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { illustratedArtFor } from '../data/characterArt';
import { playerSprite } from '../data/characters';
import { cardioExercisePose } from '../data/cardioExercise';
import { EXERCISE_PIXELS_PER_TILE, exercisePixelPath } from '../data/cardioPixels';
import CroppedSprite from './CroppedSprite';
import { CarriedPack } from './CharacterWearables';

const THREAD = '#231b24';
const SHOES = '#e9dcb1';
const GEARS = {
  pace: ['#244669', '#5f8f9e', '#d5e4d9'],
  grove: ['#344e3c', '#6c8157', '#f0dfa9'],
  spark: ['#6e3543', '#a55d52', '#f2c6a1'],
  'cream-hoodie': ['#8b7963', '#c9b691', '#eee0b8'],
  'coral-tee': ['#9e554a', '#c87260', '#eee0b8'],
  'navy-stripes': ['#29415a', '#536e84', '#e7ddbb'],
  'field-vest': ['#454e3a', '#788362', '#a6ac78'],
  'plum-knit': ['#493753', '#89637b', '#91b29c'],
  'trail-jacket': ['#523729', '#96724f', '#e4cea9'],
};
const DEFAULT_GEAR = { woman: 'pace', man: 'grove', nonbinary: 'spark' };
const SKIN = { woman: '#e4a779', man: '#edab72', nonbinary: '#b97d54' };
const FRAMES = 32;

function PixelLine({ points, stroke, strokeWidth }) {
  return <Path d={exercisePixelPath(points, { strokeWidth })} fill={stroke} />;
}

function PixelPolygon({ points, fill, stroke, strokeWidth = 0 }) {
  return <>
    <Path d={exercisePixelPath(points, { fill: true })} fill={fill} />
    {strokeWidth ? <Path d={exercisePixelPath(points, { strokeWidth, closed: true })} fill={stroke} /> : null}
  </>;
}

function Leg({ leg, shaded, gear }) {
  const { root, joint, end: [x, y], shoe } = leg;
  const shape = [root, joint, leg.end];
  const sole = shoe === 'brace' ? [[x - 0.05, y - 0.14], [x + 0.015, y]]
    : [[x - 0.065, y], [x + 0.065, y]];
  const heel = shoe === 'raised' ? y - 0.15 : y - 0.10;
  const boot = shoe === 'brace'
    ? [[x - 0.01, y - 0.17], [x + 0.075, y - 0.06], [x + 0.06, y + 0.025], [x - 0.015, y], [x - 0.09, y - 0.12]]
    : [[x - 0.08, heel], [x + 0.06, heel], [x + 0.10, y - 0.02],
      [x + 0.065, y + 0.022], [x - 0.08, y + 0.022], [x - 0.105, y - 0.05]];
  return <>
    <PixelLine points={shape} stroke={THREAD} strokeWidth={0.176} />
    <PixelLine points={shape} stroke={shaded ? '#40343b' : '#56434b'} strokeWidth={0.116} />
    <PixelLine points={[root, joint]} stroke={gear[shaded ? 0 : 1]} strokeWidth={0.104} />
    <PixelPolygon points={boot} fill={gear[shaded ? 0 : 1]} stroke={THREAD} strokeWidth={0.042} />
    <PixelLine points={sole} stroke={shaded ? '#a4957d' : SHOES} strokeWidth={0.052} />
  </>;
}

function Arm({ arm, shaded, gear, skin }) {
  const { root, joint, end } = arm;
  const elbow = [root[0] + (joint[0] - root[0]) * 0.75, root[1] + (joint[1] - root[1]) * 0.75];
  return <>
    <PixelLine points={[root, joint, end]} stroke={THREAD} strokeWidth={0.144} />
    <PixelLine points={[joint, end]} stroke={shaded ? '#ac795c' : skin} strokeWidth={0.088} />
    <PixelLine points={[root, elbow]} stroke={gear[shaded ? 0 : 1]} strokeWidth={0.108} />
  </>;
}

function Torso({ pose, gear }) {
  const [hx, hy] = pose.hips, [sx, sy] = pose.shoulders;
  const width = pose.profile ? 0.127 : 0.182;
  const hem = pose.profile ? 0.097 : 0.155;
  return <>
    <PixelPolygon points={[[sx - width * 0.68, sy - 0.07], [sx + width * 0.8, sy - 0.07],
      [sx + width, sy + 0.04], [hx + hem, hy + 0.055], [hx - hem, hy + 0.055],
      [sx - width, sy + 0.065]]} stroke={THREAD} strokeWidth={0.046} fill={gear[0]} />
    <PixelPolygon points={[[sx - width * 0.85, sy], [sx + width * 0.48, sy], [hx + hem * 0.15, hy - 0.066],
      [hx - hem * 0.73, hy - 0.045]]} fill={gear[1]} />
    <PixelLine points={[[sx - width * 0.75, sy + 0.045], [sx - width * 0.32, sy + 0.088],
      [sx + width * 0.43, sy + 0.088]]} stroke={gear[2]} strokeWidth={0.058} />
    <PixelLine points={[[hx - hem * 0.77, hy + 0.012], [hx + hem * 0.68, hy + 0.012]]} stroke={gear[2]} strokeWidth={0.037} />
  </>;
}

function ExerciseHead({ character, outfit, pose, size }) {
  const art = illustratedArtFor(playerSprite(character, pose.profile ? 'left' : 'up', 0), { outfit });
  if (!art) return null;
  const [x, y, width, height] = art.frame;
  const headHeight = Math.round(height * 0.49);
  const headSize = size * 0.73;
  const head = { ...art, frame: [x, y, width, headHeight], extent: [width, headHeight], aspect: headHeight / width };
  return <View style={{ position: 'absolute', left: pose.head[0] * size - headSize / 2,
    top: (pose.head[1] + 0.16) * size - headSize * head.aspect }}>
    <CroppedSprite art={head} size={headSize} />
  </View>;
}

export default function CardioExerciseSprite({ type, ink, tileSize, phase, active, character, outfit }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!active) {
      setFrame(0);
      return undefined;
    }
    const listener = phase.addListener(({ value }) => setFrame(Math.round(value * FRAMES) % FRAMES));
    return () => phase.removeListener(listener);
  }, [active, phase]);

  const visibleFrame = active ? frame : 0;
  const relativeInk = { x: ink.x / tileSize, y: ink.y / tileSize, width: ink.width / tileSize, height: ink.height / tileSize };
  const pose = cardioExercisePose(type, relativeInk, visibleFrame / FRAMES, !active);
  const gear = GEARS[outfit] || GEARS[DEFAULT_GEAR[character]] || GEARS.grove;
  const skin = SKIN[character] || SKIN.man;
  const [farLeg, nearLeg] = pose.legs;
  const [farArm, nearArm] = pose.arms;

  // The art extends up from the machine. Keep it in the machine's layer and
  // give the canvas room above its base for hair and the treadmill flight pose.
  const w = relativeInk.x * 2 + relativeInk.width;
  const h = relativeInk.y + relativeInk.height + 1.5;
  const pixels = EXERCISE_PIXELS_PER_TILE;
  return <View pointerEvents="none" testID="cardio-training-player"
    style={{ position: 'absolute', left: 0, top: 0, width: w * tileSize, height: (h - 1.5) * tileSize }}>
    <Svg testID={`cardio-${type}-body`} width={w * tileSize} height={h * tileSize} viewBox={`0 ${-1.5 * pixels} ${w * pixels} ${h * pixels}`}
      style={{ position: 'absolute', left: 0, top: -1.5 * tileSize }}>
      <Leg leg={farLeg} shaded gear={gear} />
      <Arm arm={farArm} shaded gear={gear} skin={skin} />
      <Torso pose={pose} gear={gear} />
      <Leg leg={nearLeg} gear={gear} />
      <Arm arm={nearArm} gear={gear} skin={skin} />
    </Svg>
    {!pose.profile ? <View style={{ position: 'absolute', left: (pose.shoulders[0] - 0.32) * tileSize,
      top: (pose.shoulders[1] - 0.35) * tileSize }}>
      <CarriedPack facing="up" width={0.64 * tileSize} height={0.85 * tileSize} />
    </View> : null}
    <ExerciseHead character={character} outfit={outfit} pose={pose} size={tileSize} />
  </View>;
}

// The ground stations use the same articulated figure and character art.
export { Arm, Leg, Torso, ExerciseHead, GEARS, SKIN, DEFAULT_GEAR };
