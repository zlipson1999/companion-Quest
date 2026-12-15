// The patrol wears a peaked cap with a brass sunrise and a double row of
// buttons. Use the lane's existing illustrated faces beneath the brim.
import React, { memo } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ILLUSTRATED_PEOPLE } from '../data/residentAtlas';
import { worldContactShadow } from '../data/worldDepth';
import CroppedSprite from './CroppedSprite';

// The chin line is the shared anchor for the collar, bun and side locks.
function face(kit, top, chin) {
  const { source, sheet, frames } = ILLUSTRATED_PEOPLE[kit];
  const [x, , width] = frames[0];
  const frame = [x, top, width, chin - top];
  return { source, sheet, frame, kind: 'person', aspect: frame[3] / width };
}
const short = face('hero_man:pace', 64, 192);
const faces = [short, face('hero_woman:pace', 65, 195), face('hero_nonbinary:pace', 58, 181), short];

const ink = {
  k: '#251522', d: '#21233b', n: '#293953', b: '#32616d', t: '#469091', l: '#8ac8b3',
  w: '#fff1cb', g: '#ffca54', a: '#bc6c32', r: '#633536', h: '#a85f3d',
  p: '#ffbc83', s: '#cc704a', e: '#d1c8ae', c: '#806969',
};
const cap = [
  '.....kkkkkkkkk....',
  '...kklllltttttkk..',
  '..kltttttbbbbbbnk.',
  '.klttbbbbbbgnnnnk.',
  '.ktbbbbbnggwggddk.',
  '.kbdnnnnnnadaeddk.',
  '..kdkaaggggggggak.',
  '..kdkkddddddddddkk',
  '...kkkdkkkkkkkkkk.',
  '.......ddddddkk...',
];
const uniform = [
  '.....kk....kk.....',
  '....kttkkkkttk....',
  '...kgakwwdwwkgk...',
  '..kbtbntwtwntbnk..',
  '..kbnkbnbtnbgknnk.',
  '..knnkbtbgbbtkdnk.',
  '..kggknbnnnbnkagk.',
  '..kddknbngnbnkddk.',
  '..kppkkhhggkrkppk.',
  '..kskkhrkgakdkskk.',
  '...kkkrkkdddnkk...',
  '.....kbndkdbnk....',
  '.....knndkkndk....',
  '.....khrrkkhrk....',
  '....khrrdkkhrdk...',
  '....kddddkkdddk...',
  '....kkkkkkkkkkk...',
];
const clipboard = [
  '...kkkkkkk........',
  '..krrggahk........',
  '..khweeeerk.......',
  '..krwcccwrk.......',
  '..kppweeerk.......',
  '..kspwccwrk.......',
  '...kkhrrrkk.......',
  '.....kkkk.........',
];
const foldedArms = [
  '..knnkddddkkppdnk.',
  '..kbttttggdnntbnk.',
  '..kbnnbnddttbbnnk.',
  '...kkddppgndddkk..',
  '.....kkkkkkkkk....',
];

// One path per ink, prepared once for each post. No moving timers, JSX
// nodes per pixel, or touch targets on top of the tile's interaction.
function artwork(variant) {
  const paths = {};
  const cells = Array.from({ length: 31 }, () => []);
  function place(rows, y) {
    rows.forEach((line, i) => [...line].forEach((key, x) => {
      if (key !== '.') cells[y + i][x] = key;
    }));
  }
  place(cap, 0);
  place(uniform, 14);
  if (variant === 1) place(clipboard, 18);
  if (variant === 2) place(foldedArms, 19);
  if (variant === 3) place(['....c........c....', '....e........e....', '........ee........', '.......c..c.......'], 11);
  cells.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (!key) continue;
      const start = x;
      while (row[x + 1] === key) x++;
      paths[key] = (paths[key] || '') + 'M' + start + ' ' + y + 'H' + (x + 1) + 'v1H' + start + 'Z';
    }
  });
  return Object.entries(paths).map(([key, d]) => <Path key={key} d={d} fill={ink[key]} />);
}
const outfits = faces.map((_, i) => artwork(i));
const crisp = Platform.OS === 'web' ? { shapeRendering: 'crispEdges' } : null;

export default memo(function TunnelGuard({ s, side, variant = 0 }) {
  const art = faces[variant] || short;
  const px = s * 0.05;
  const width = 16 * px;
  return <View pointerEvents="none" style={{ width: s, height: s }}>
    <View style={worldContactShadow(s, 0.72)} />
    <View style={{ position: 'absolute', bottom: 0, left: px, width: 18 * px, height: 31 * px,
      transform: [{ scaleX: side === 'right' ? -1 : 1 }] }}>
      <View style={{ position: 'absolute', left: px, bottom: 16 * px }}>
        <CroppedSprite art={art} size={width} />
      </View>
      <Svg width={18 * px} height={31 * px} viewBox="0 0 18 31" style={crisp}>{outfits[variant] || outfits[0]}</Svg>
    </View>
  </View>;
});
