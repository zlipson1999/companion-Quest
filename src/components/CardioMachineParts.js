import {pixelFinish} from '../data/artDirection';
import React from 'react';
import { Animated, Image, Platform, View } from 'react-native';
import { ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES } from '../data/illustratedAssets';
import { worldSpriteInkBounds } from '../data/worldDepth';
import { exerciseTrack, rowerRig, ROW_STROKE_DRIVE, ROW_STROKE_PHASE } from '../data/cardioExercise';
import CardioExerciseSprite from './CardioExerciseSprite';

const pixelArt = pixelFinish(Platform.OS);

function Tracks({ name, phase, ink }) {
  const stairs = name === 'stairclimber';
  const { x, y, width, height, spacing, rows, advance } = exerciseTrack(name, ink);
  const offset = phase.interpolate({ inputRange: [0, 1], outputRange: [-advance * spacing, 0] });
  return <View pointerEvents="none" style={{ position: 'absolute', overflow: 'hidden', left: x, top: y, width, height }}>
    <Animated.View testID="cardio-machine-moving-part" style={{ transform: [{ translateY: offset }] }}>
      {Array.from({ length: rows + advance }, (_, index) => <View key={index} style={{ height: spacing,
        backgroundColor: stairs ? '#333334f0' : '#32323666',
        borderBottomColor: stairs ? '#a77b42' : '#b4ac9b65', borderBottomWidth: Math.max(0.65, spacing * 0.18) }} />)}
    </Animated.View>
  </View>;
}

function Crank({ phase, x, y, diameter, flywheel = false }) {
  const spin = phase.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const axis = diameter * 0.5;
  return <Animated.View testID="cardio-machine-moving-part" pointerEvents="none" style={{ position: 'absolute',
    left: x - axis, top: y - axis, width: diameter, height: diameter, borderRadius: axis,
    backgroundColor: flywheel ? '#292b2a88' : '#353534', transform: [{ rotate: spin }] }}>
    {(flywheel ? [0, 60, 120] : [0]).map((angle) => <View key={angle} style={{ position: 'absolute',
      left: diameter * 0.12, right: diameter * 0.12, top: axis - diameter * 0.045, height: diameter * 0.09,
      backgroundColor: flywheel ? '#6e6d63' : '#aca698', transform: [{ rotate: `${angle}deg` }] }} />)}
    <View style={{ position: 'absolute', left: axis - diameter * 0.085, top: axis - diameter * 0.085,
      width: diameter * 0.17, height: diameter * 0.17, backgroundColor: '#b89860', borderRadius: axis }} />
    {flywheel ? null : <View style={{ position: 'absolute', left: diameter * 0.76, top: diameter * 0.39,
      width: diameter * 0.20, height: diameter * 0.22, backgroundColor: '#c2a571', borderRadius: 1 }} />}
  </Animated.View>;
}

// The seat is baked into the idle atlas. Draw the original machine in four
// clips around that section, bridge the rail and draw the moving seat on it.
function Rower({ atlas, sprite, ink, phase, s }) {
  const [frameX, frameY] = sprite.frame;
  const [inkX, inkY, sourceWidth, sourceHeight] = sprite.contentBounds;
  const scale = ink.width / sourceWidth;
  const opening = { left: 180, top: 65, right: 254, bottom: 122 };
  const sections = [
    [0, 0, sourceWidth, opening.top],
    [0, opening.bottom, sourceWidth, sourceHeight - opening.bottom],
    [0, opening.top, opening.left, opening.bottom - opening.top],
    [opening.right, opening.top, sourceWidth - opening.right, opening.bottom - opening.top],
  ];
  const drive = phase.interpolate({ inputRange: ROW_STROKE_PHASE, outputRange: ROW_STROKE_DRIVE });
  const { seatX, seatY, seatTravel, chainX, handleY, handleX, handleTravel } = rowerRig(ink);
  const seatSlide = drive.interpolate({ inputRange: [0, 1], outputRange: [0, seatTravel] });
  const handleSlide = drive.interpolate({ inputRange: [0, 1], outputRange: [0, handleTravel] });
  const length = handleX - chainX;
  const pull = drive.interpolate({ inputRange: [0, 1], outputRange: [1, (length + handleTravel) / length] });
  return <>
    {sections.map(([x, y, width, height]) => <View key={`${x}:${y}`} pointerEvents="none"
      style={{ position: 'absolute', overflow: 'hidden', left: ink.x + x * scale, top: ink.y + y * scale,
        width: width * scale, height: height * scale }}>
      <Image source={atlas.source} resizeMode="stretch" fadeDuration={0} accessible={false}
        style={[{ position: 'absolute', left: -(frameX + inkX + x) * scale, top: -(frameY + inkY + y) * scale,
          width: atlas.width * scale, height: atlas.height * scale }, pixelArt]} />
    </View>)}
    <View style={{ position: 'absolute', left: ink.x + opening.left * scale, top: ink.y + 96 * scale,
      width: (opening.right - opening.left) * scale, height: 27 * scale, backgroundColor: '#3e3e38',
      borderTopWidth: 3 * scale, borderTopColor: '#837b6c' }} />
    <View style={{ position: 'absolute', left: ink.x + opening.left * scale, top: ink.y + 101 * scale,
      width: (opening.right - opening.left) * scale, height: 8 * scale, backgroundColor: '#b2a48f' }} />
    <Crank phase={phase} x={ink.x + 49 * scale} y={ink.y + 96 * scale} diameter={63 * scale} flywheel />
    <Animated.View testID="cardio-rower-chain" style={{ position: 'absolute', left: chainX, top: handleY,
      width: length, height: Math.max(1, 3 * scale), backgroundColor: '#aca493', transformOrigin: 'left center',
      transform: [{ scaleX: pull }] }} />
    <Animated.View testID="cardio-rower-handle" style={{ position: 'absolute', left: handleX - s * 0.10,
      top: handleY - s * 0.045, width: s * 0.20, height: s * 0.105, borderRadius: 1,
      backgroundColor: '#b29363', borderColor: '#252721', borderWidth: 1, transform: [{ translateX: handleSlide }] }} />
    <Animated.View testID="cardio-rower-seat" style={{ position: 'absolute', left: seatX - 28 * scale,
      top: seatY, width: 56 * scale, height: 34 * scale, borderWidth: 3 * scale,
      borderColor: '#272d25', borderTopColor: '#778265', borderBottomColor: '#9a7248', borderRadius: 9 * scale,
      backgroundColor: '#4e6045', transform: [{ translateX: seatSlide }] }} />
  </>;
}

export default function CardioMachineParts({ motion, rect, tileSize: s, children }) {
  const { type, phase, exercise } = motion;
  const sprite = ILLUSTRATED_SPRITES[type];
  const atlas = ILLUSTRATED_ATLASES[sprite.atlas];
  const ink = worldSpriteInkBounds(sprite, atlas, rect.width * s, rect.height * s);
  const bike = type === 'bike';
  return <>
    {type === 'rower' ? <Rower atlas={atlas} sprite={sprite} ink={ink} phase={phase} s={s} /> : <>
      {children}
      {bike || type === 'elliptical' ? <Crank phase={phase}
        x={ink.x + ink.width * (bike ? 0.33 : 0.73)} y={ink.y + ink.height * (bike ? 0.69 : 0.76)}
        diameter={ink.width * (bike ? 0.35 : 0.28)} /> : <Tracks name={type} phase={phase} ink={ink} />}
    </>}
    {exercise ? <CardioExerciseSprite type={type} ink={ink} tileSize={s} phase={phase} {...exercise} /> : null}
  </>;
}
