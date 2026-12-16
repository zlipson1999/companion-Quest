// Original material finish for shared panels; decoration never handles input.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens, scale } from '../theme';
import WorldSurface from './WorldSurface';

const corners = [{ left: 5, top: 5 }, { right: 5, top: 5 }, { left: 5, bottom: 5 }, { right: 5, bottom: 5 }];

export default function PanelFinish({ paper = false, material, texture = true, studs = true }) {
  return <>
    {texture ? <WorldSurface material={material || (paper ? 'plaster' : 'fabric')} width="100%" height="100%" pitch={128}
      opacity={paper ? 0.07 : 0.09} style={StyleSheet.absoluteFillObject} /> : null}
    <View pointerEvents="none" style={{ position: 'absolute', left: 3, right: 3, top: 3, bottom: 3,
      borderWidth: 1, borderRadius: Math.max(0, scale.radius.panel - 2),
      borderTopColor: paper ? tokens.sheetHighlight : tokens.frameLight,
      borderLeftColor: paper ? tokens.sheetHighlight : tokens.line,
      borderRightColor: paper ? tokens.sheetEdge : tokens.lineStrong,
      borderBottomColor: paper ? tokens.sheetEdge : tokens.lineStrong, opacity: paper ? 0.9 : 0.65 }} />
    {studs && !material && !paper ? <View pointerEvents="none" style={{position:'absolute',left:6,right:6,top:6,bottom:6,
      borderColor:tokens.frameLight,borderWidth:1,borderStyle:'dashed',opacity:.38}}/> : null}
    {studs ? corners.map((corner, index) => <View key={index} pointerEvents="none" style={{ position: 'absolute', ...corner,
      width: 3, height: 3, backgroundColor: paper ? tokens.accentDeep : tokens.frameLight,
      borderBottomWidth: 1, borderRightWidth: 1, borderColor: tokens.shadow, opacity: 0.8 }} />) : null}
  </>;
}
