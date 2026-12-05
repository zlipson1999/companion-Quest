// Small interface symbols share one clear, code-native line style.
import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { tokens } from '../theme';

const PATHS = {
  compass: 'M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z',
  bag: 'M8 7V5a4 4 0 018 0v2M6 7h12l2 13H4zM8 11h8',
  move: 'M8 3c3 0 4 4 3 6l-2 4-5-2 1-5c0-2 1-3 3-3ZM17 11c3 0 4 4 3 6l-2 4-5-2 1-5c0-2 1-3 3-3Z',
  party: 'M3 20v-2a4 4 0 014-4h3a4 4 0 014 4v2M16 14a4 4 0 015 4v2',
  knot: 'M9 7L5 11a4 4 0 005.7 5.7l3-3M15 17l4-4a4 4 0 00-5.7-5.7l-3 3M8 16l8-8',
  settings: 'M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6',
  check: 'M5 12l4 4L19 6',
  spark: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  menu: 'M5 6h14M5 12h14M5 18h14',
  zoomIn: 'M15 15l5 5M9.5 6.5v6m-3-3h6M16 9.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Z',
  zoomOut: 'M15 15l5 5M6.5 9.5h6M16 9.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Z',
  book: 'M12 5v15M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-7-2-10 1z',
};

export default function InterfaceGlyph({ name = 'spark', size = 20, color = tokens.textOnDark, style }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {name === 'compass' ? <Circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="1.8" /> : null}
      {name === 'party' ? <><Circle cx="8.5" cy="7" r="3" fill="none" stroke={color} strokeWidth="1.8" /><Circle cx="17" cy="8" r="2.4" fill="none" stroke={color} strokeWidth="1.8" /></> : null}
      {name === 'grid' ? <>{[[3, 3], [14, 3], [3, 14], [14, 14]].map(([x, y]) => <Rect key={`${x}-${y}`} x={x} y={y} width="7" height="7" rx="1.5" fill="none" stroke={color} strokeWidth="1.8" />)}</>
        : <Path d={PATHS[name] || PATHS.spark} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
    </Svg>
  );
}
