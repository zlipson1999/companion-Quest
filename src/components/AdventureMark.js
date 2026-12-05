// An original trail crest drawn at device resolution for the new interface.
import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { palette } from '../theme';

export default function AdventureMark({ size = 48 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>
      <Path d="M32 3 54 15 60 37 45 57 20 60 5 43 7 19Z" fill={palette.windowFrameDark} />
      <Path d="M32 8 50 18 55 36 42 52 22 55 10 41 12 22Z" fill={palette.secondary} stroke={palette.windowFillHi} strokeWidth="2" />
      <Path d="M32 14 46 22 49 35 39 47 24 49 16 39 18 25Z" fill={palette.primary} stroke={palette.windowFrameDark} strokeWidth="2" />
      <Circle cx="37" cy="25" r="5" fill={palette.windowFillHi} />
      <Path d="M23 48c-5-9 5-11 9-15 4-4 1-7-3-10 10 5 12 11 4 16-4 3-4 5-2 9" fill={palette.secondary} />
      <Path d="M16 32c4-5 9-5 11-1-5 3-9 4-11 1Z" fill="#A8DA9E" stroke={palette.windowFrameDark} strokeWidth="1.5" />
    </Svg>
  );
}
