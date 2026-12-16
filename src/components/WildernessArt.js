import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getCreature } from '../data/creatures';
import { getRoute } from '../data/routes';
import { sceneArtFor } from '../data/sceneArt';
import { outfitPalette } from '../data/outfits';
import { playerSprite, rowanSprite, wardenSprite } from '../data/characters';
import { SUNKIST_PARTNER } from '../data/rowanSpar';
import DiscoveryLandscape, {hasLandscape} from './DiscoveryLandscape';
import AdventureScene from './AdventureScene';
import PixelSprite from './PixelSprite';

// These symbols illustrate named entries in the field journal and camp.
// They do not have terrain coordinates or a place on the walking surface.
const shapes = {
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

export const Waymark = memo(function Waymark({ id, size = 42, kit, route }) {
  if (route && hasLandscape(id)) return <DiscoveryLandscape route={route} site={id} thumbnail/>;
  if (id === 'trainer') return <PixelSprite spriteKey={wardenSprite(kit, 'down', 0)} size={Math.round(size / 1.5)} />;
  return <Svg width={size} height={size} viewBox="0 0 32 32" pointerEvents="none">
    {(shapes[id] || shapes.pass).map(([color, path], i) => <Path key={i} d={path} fill={color} />)}
  </Svg>;
});

export function SkyTint({ clock }) {
  const color = clock.night ? '#18245177' : clock.period === 'dusk' ? '#b9512c36'
    : clock.period === 'dawn' ? '#ea955535' : clock.weather === 'storm' ? '#213e5944'
      : clock.season === 'winter' ? '#d4edff23' : clock.season === 'autumn' ? '#f58a3120' : 'transparent';
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color }} />;
}

function Actor({ left, bottom, size, spriteKey, ...props }) {
  return <View style={{ position: 'absolute', left, bottom, marginLeft: -size / 2, width: size, alignItems: 'center' }}>
    <View style={{ position: 'absolute', bottom: -2, width: size * 0.8, height: size * 0.18, backgroundColor: '#291c2066', borderRadius: 40 }} />
    <PixelSprite size={size} spriteKey={spriteKey} {...props} />
  </View>;
}

// Store the recipe for a portrait, not camera data or a duplicate raster.
export function TrailPhotograph({ photo, height = 165, camp = false, rowan = false, grown = false }) {
  const route = getRoute(photo.routeId);
  const partner = getCreature(photo.memberId);
  const facing = camp ? 'right' : 'down';
  const hero = playerSprite(photo.gender, facing, 0);
  const size = Math.round(Math.min(53, height * 0.28));
  const party=<>
    <SkyTint clock={{ ...photo, night: photo.period === 'night' }} />
    {rowan ? <>
      <Actor left="74%" bottom="15%" size={size} spriteKey={rowanSprite('left')} facing="left" />
      <Actor left="87%" bottom="6%" size={size * 0.95} spriteKey={grown?'monolithound':SUNKIST_PARTNER.sprite} facing="left" />
    </> : null}
    <Actor left={camp ? '36%' : '43%'} bottom="18%" size={size} spriteKey={hero} facing={facing}
      palette={outfitPalette(photo.outfit, photo.gender, hero)} outfit={photo.outfit} backpack />
    {partner ? <Actor left={camp ? (rowan ? '21%' : '69%') : '60%'} bottom={camp ? '6%' : '15%'} size={size * 1.05}
      spriteKey={partner.sprite} growthPath={photo.growthPath} palette={partner.palette} facing={camp ? 'left' : 'down'} bob={camp} /> : null}
  </>;
  if(camp)return <DiscoveryLandscape route={route} site="tent">{party}</DiscoveryLandscape>;
  return <AdventureScene art={sceneArtFor(route.stageTone)} style={{ width: '100%', height, borderRadius: 3 }}>
    {party}
  </AdventureScene>;
}
