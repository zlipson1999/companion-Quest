import React, { memo, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { finiteTrailPosition, finiteTrailProject } from '../data/finiteTrail';
import { getCreature } from '../data/creatures';
import { getRoute } from '../data/routes';
import { sceneArtFor } from '../data/sceneArt';
import { outfitPalette } from '../data/outfits';
import { playerSprite, rowanSprite, wardenSprite } from '../data/characters';
import { SUNKIST_PARTNER } from '../data/rowanSpar';
import useReducedMotion from '../state/useReducedMotion';
import AdventureScene from './AdventureScene';
import PixelSprite from './PixelSprite';

// Pixel-cut silhouettes share a 32-unit grid so the same object can mark
// the road and illustrate its entry in the field journal.
const shapes = {
  tent: [
    ['#392e29','M1 28v-4h2v-4h2v-4h2v-4h2V8h2V5h11v3h2v4h2v4h2v4h2v4h1v4z'],
    ['#ae5133','M12 7h9v3h2v4h2v4h2v4h2v4H13z'],
    ['#f6af59','M3 26v-2h2v-4h2v-4h2v-4h2V8h2v4h2v4h2v4h2v4h2v2z'],
    ['#ffe5a1','M11 9h2v4h-2zM9 13h2v4H9zM7 17h2v4H7zM14 7h7v2h-7z'],
    ['#4c3030','M8 26v-4h2v-4h1v-3h2v3h1v4h2v4zM20 12h1v4h2v4h2v4h-2v-4h-2v-4h-1z'],
    ['#ffdb69','M11 23h2v3h-2z'],
  ],
  fire: [
    ['#44302a','M4 29v-5h5v-3h14v3h5v5z'],
    ['#ab7447','M6 26h8v2H6zM19 26h7v2h-7z'],
    ['#ff6e30','M9 24v-3H7v-6h2v3h2v-6h2V6h2V2h2v7h2v4h2v3h2v-4h2v8h-2v4z'],
    ['#ffbd32','M11 23v-4h2v-3h2v-5h2v4h2v3h2v5z'],
    ['#fff4b8','M14 24v-4h2v-3h1v3h2v4zM20 6h2v2h-2zM9 9h2v2H9z'],
  ],
  fish: [
    ['#24475a','M1 24v-4h3v-3h24v3h3v4h-3v3H4v-3z'],
    ['#469eae','M2 23v-2h4v-2h20v2h4v2h-5v2H7v-2z'],
    ['#c2f4ef','M4 21h6v1H4zM19 23h5v1h-5zM22 19h4v1h-4zM9 24h6v1H9z'],
    ['#3c2a25','M14 3h3v7h2v2h2v6h-2v3h-7v-3h-2v-6h2v-2h2z'],
    ['#e14335','M14 11h3v2h2v4h-7v-4h2zM15 4h1v6h-1z'],
    ['#fff2ca','M12 16h7v2h-2v2h-3v-2h-2zM14 12h2v2h-2z'],
  ],
  market: [
    ['#3a2826','M2 16V9h2V6h3V4h18v2h3v3h2v7h-3v12H5V16z'],
    ['#bf7046','M7 13h2v12h14V13h2v13H7zM5 20h22v3H5z'],
    ['#fff1b4','M4 14v-4h2V8h3V6h14v2h3v2h2v4zM7 20h18v1H7z'],
    ['#dc5139','M4 14v-4h2V8h3V6h2v4H9v4zM14 6h4v8h-4zM21 6h2v2h3v2h2v4h-5v-4h-2z'],
    ['#9fc551','M11 17h4v3h-4zM17 18h4v2h-4z'],
  ],
  tree: [
    ['#332e24','M2 17h4v-2h5v-5h-3V7h5v4h2v3h4v-2h8v2h3v9h-3v2h-7v1H9v2H4v-2H2z'],
    ['#925433','M5 19h4v-2h4v-5h1v5h6v-2h6v7h-7v2H6z'],
    ['#da924b','M5 18h4v1h2v6H9v1H5v-1H4v-6h1zM14 19h6v-2h6v1h-5v2h-7z'],
    ['#774631','M6 20h3v4H6z'], ['#9aaa44','M4 9V6h4v1h2v3H6V9zM17 22v-4h3v4z'],
  ],
  cave: [
    ['#292b32','M1 27v-6h2v-6h3v-5h4V6h12v4h4v5h3v6h2v6z'],
    ['#6c7171','M3 25v-4h2v-5h3v-5h4V8h9v4h4v5h2v5h2v3h-7v-7h-3v-3h-6v3h-3v7z'],
    ['#b7b79a','M7 16h2v-4h4V9h7v2h-6v3h-4v3H7zM4 24h3v-3H4z'],
    ['#92b052','M10 8V6h10v2h-5v2h-5zM4 16h4v1H4z'],
    ['#75c8be','M16 24h3v2h3v2h-6v-2h-3v-1h3z'],
  ],
  pass: [
    ['#472c26','M13 3h6v4h7v2h2v2h2v3h-2v2h-2v2h-7v11h-6V18H3V7h10z'],
    ['#b8753b','M15 5h2v22h-2zM5 9h20v2h2v3h-2v2H5z'],
    ['#ffdb84','M5 9h19v2H5zM10 12h11v2H10z'],
  ],
  ruins: [
    ['#464147','M2 28v-5h2V11H2V6h12v5h-2v12h2v2h4v-5h2v-7h-2V9h11v4h-1v7h2v8z'],
    ['#a29c85','M4 8h8v2H4zM6 11h4v13H6zM4 24h8v2H4zM22 13h4v11h-4zM20 22h8v4h-8z'],
    ['#dcd4b5','M6 11h2v12H6zM4 24h6v1H4zM21 10h6v2h-6zM22 13h1v7h-1z'],
    ['#97ae4a','M3 5h8v2H8v2H6V7H3zM22 23h6v3h-6z'],
  ],
  vista: [
    ['#43312d','M2 27V11h7V7h12v4h9v16z'],
    ['#b46a3c','M4 13h24v12H4zM11 9h8v3h-8z'], ['#f4ce7c','M4 13h24v3H4zM24 18h2v2h-2z'],
    ['#2a3b49','M10 16h2v-2h7v2h2v6h-2v2h-7v-2h-2z'], ['#76b7c4','M13 17h5v4h-5z'],
    ['#fffcda','M13 17h2v2h-2z'],
  ],
  habitat: [
    ['#532f2d','M7 21h4v-4h3v-2h4v2h3v4h4v6h-5v-1h-8v1H7zM3 12h5v6H3zM10 6h5v7h-5zM17 5h5v7h-5zM24 11h5v6h-5z'],
    ['#ffcb72','M9 22h3v-3h3v-2h2v2h3v3h3v3h-4v-1h-6v1H9zM4 13h3v4H4zM11 7h3v5h-3zM18 6h3v5h-3zM25 12h3v4h-3z'],
  ],
};

export const Waymark = memo(function Waymark({ id, size = 42, kit }) {
  if (id === 'trainer') return <PixelSprite spriteKey={wardenSprite(kit, 'down', 0)} size={Math.round(size / 1.5)} />;
  return <Svg width={size} height={size} viewBox="0 0 32 32" pointerEvents="none">
    {(shapes[id] || shapes.pass).map(([color, path], i) => <Path key={i} d={path} fill={color} />)}
  </Svg>;
});

export function FieldMarkers({ layout, frame, sites, onInspect, kit, cleared }) {
  const size = Math.round(Math.max(34, Math.min(54, 64 * layout.scaleX)));
  const box = Math.max(size, 46);
  return sites.map((place) => {
    const point = finiteTrailPosition(layout, place.miles);
    const x = point.x - point.tangent.y * place.side * 49;
    const y = point.y + point.tangent.x * place.side * 49;
    const p = finiteTrailProject(layout, frame, { x, y });
    if (p.y < -8 || p.y > layout.height + size + 10 || p.x < -size || p.x > layout.width + size) return null;
    const canVisit = place.reached && frame.miles + 1e-6 >= place.miles;
    return <Pressable key={place.id} accessibilityRole="button" accessibilityLabel={place.title + (canVisit ? '' : ', up ahead')}
      style={{ position: 'absolute', left: p.x - box / 2, top: p.y - box, width: box, height: box,
        alignItems: 'center', justifyContent: 'flex-end' }}
      onPress={() => onInspect(place, canVisit)}>
      <View style={{ position: 'absolute', bottom: 1, width: size * 0.9, height: size * 0.19, borderRadius: 30, backgroundColor: '#1d180f66' }} />
      <Waymark id={cleared && place.id === 'tree' ? 'pass' : place.id} size={size} kit={kit} />
      {canVisit ? <View style={{ position: 'absolute', top: -10, width: 11, height: 11, borderWidth: 2,
        transform: [{ rotate: '45deg' }], borderColor: '#533626', backgroundColor: '#ffde74' }} /> : null}
    </Pressable>;
  });
}

export function SkyTint({ clock }) {
  const color = clock.night ? '#18245177' : clock.period === 'dusk' ? '#b9512c36'
    : clock.period === 'dawn' ? '#ea955535' : clock.weather === 'storm' ? '#213e5944'
      : clock.season === 'winter' ? '#d4edff23' : clock.season === 'autumn' ? '#f58a3120' : 'transparent';
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color }} />;
}

function Hearth({ size }) {
  const [flicker, setFlicker] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return undefined;
    const timer = setInterval(() => setFlicker((value) => !value), 280);
    return () => clearInterval(timer);
  }, [reduce]);
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
    <View style={{ position: 'absolute', width: size * 1.6, height: size * 0.51, bottom: -2, borderRadius: 50,
      backgroundColor: flicker ? '#ffbe4366' : '#ffb02c44' }} />
    <Waymark id="fire" size={size * (flicker ? 0.91 : 1)} />
  </View>;
}

function Actor({ left, bottom, size, spriteKey, ...props }) {
  return <View style={{ position: 'absolute', left, bottom, marginLeft: -size / 2, width: size, alignItems: 'center' }}>
    <View style={{ position: 'absolute', bottom: -2, width: size * 0.8, height: size * 0.18, backgroundColor: '#291c2066', borderRadius: 40 }} />
    <PixelSprite size={size} spriteKey={spriteKey} {...props} />
  </View>;
}

// Store the recipe for a portrait, not camera data or a duplicate raster.
export function TrailPhotograph({ photo, height = 165, camp = false, rowan = false, grown = false }) {
  const art = sceneArtFor(getRoute(photo.routeId).stageTone);
  const partner = getCreature(photo.memberId);
  const facing = camp ? 'right' : 'down';
  const hero = playerSprite(photo.gender, facing, 0);
  const size = Math.round(Math.min(53, height * 0.28));
  return <AdventureScene art={art} style={{ width: '100%', height, borderRadius: 3 }}>
    <SkyTint clock={{ ...photo, night: photo.period === 'night' }} />
    {camp ? <View style={{ position: 'absolute', bottom: '22%', left: '3%' }}><Waymark id="tent" size={size * 1.65} /></View> : null}
    {rowan ? <>
      <Actor left="75%" bottom="20%" size={size} spriteKey={rowanSprite('left')} facing="left" />
      <Actor left="89%" bottom="14%" size={size * 0.95} spriteKey={grown?'monolithound':SUNKIST_PARTNER.sprite} facing="left" />
    </> : null}
    <Actor left={rowan ? '31%' : '43%'} bottom="18%" size={size} spriteKey={hero} facing={facing}
      palette={outfitPalette(photo.outfit, photo.gender, hero)} outfit={photo.outfit} backpack />
    {partner ? <Actor left={rowan ? '18%' : '60%'} bottom={camp ? '9%' : '15%'} size={size * 1.05}
      spriteKey={partner.sprite} growthPath={photo.growthPath} palette={partner.palette} facing={camp ? 'left' : 'down'} bob={camp} /> : null}
    {camp ? <View style={{ position: 'absolute', bottom: '5%', left: rowan ? '48%' : '63%' }}>
      <Hearth size={size * 0.85} />
    </View> : null}
  </AdventureScene>;
}
