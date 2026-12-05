// Surface-aware text keeps old callers readable in the shared adventure UI.
import React, { useContext } from 'react';
import { StyleSheet, Text } from 'react-native';
import { fonts, palette, tokens } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';

export default function PixelText({ children, size = 'body', color = palette.windowText,
  shadow = false, shadowColor = '#00000066', align = 'left', style, numberOfLines, ...rest }) {
  const surface = useContext(TextSurfaceContext);
  const semanticColor = surface === 'paper' && (color === palette.success || color === palette.hpHigh)
    ? tokens.successOnPaper
    : surface === 'paper' && color === palette.secondary ? tokens.accentDeep
      : surface === 'paper' && color === palette.xp ? tokens.infoOnPaper
        : surface === 'ink' && color === palette.danger ? tokens.danger
          : surface === 'ink' && color === palette.accentDark ? tokens.accent : color;
  const resolvedColor = surface === 'ink' && color === palette.windowText
    ? tokens.textOnDark
    : surface === 'ink' && color === palette.windowTextDim ? tokens.textOnDarkDim : semanticColor;
  const base = fonts[size] || fonts.body;
  const custom = StyleSheet.flatten(style) || {};
  const fontSize = custom.fontSize || base.fontSize;
  const lineHeight = Math.max(custom.lineHeight || base.lineHeight, Math.ceil(fontSize * 1.25));
  return (
    <Text numberOfLines={numberOfLines} style={[
      base,
      { color: resolvedColor, textAlign: align },
      shadow && { textShadowColor: shadowColor, textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
      style,
      { lineHeight },
    ]} {...rest}>{children}</Text>
  );
}
