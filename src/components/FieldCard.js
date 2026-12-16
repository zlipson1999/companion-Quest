// Double-keyline adventure panels, shared across menus, journals and dialogs.
import React from 'react';
import { View } from 'react-native';
import PixelText from './PixelText';
import PanelFinish from './PanelFinish';
import { DISPLAY_FAMILY } from '../theme/typography';
import { packColors } from '../theme/packColors';
import { tokens, scale } from '../theme';
import TextSurfaceContext from '../theme/TextSurfaceContext';

export default function FieldCard({ title, caption, tone = 'ink', accent, pad, children, style, ...rest }) {
  const onPaper = tone === 'paper';
  const titleColor = onPaper ? tokens.textOnPaper : tokens.textOnDark;
  const captionColor = onPaper ? tokens.textOnPaperDim : tokens.textOnDarkDim;
  return (
    <TextSurfaceContext.Provider value={onPaper ? 'paper' : 'ink'}>
      <View style={[{
        backgroundColor: onPaper ? tokens.sheet : tokens.surfaceRaised,
        borderColor: onPaper ? packColors.brassDark : packColors.leatherDark, borderWidth: 2,
        borderRadius: scale.radius.panel, padding: pad === undefined ? 16 : pad,
        shadowColor: tokens.shadow, shadowOpacity: 0.45, shadowRadius: 0,
        shadowOffset: { width: 0, height: scale.shadowOffset }, elevation: 2,
      }, style]} {...rest}>
        <PanelFinish paper={onPaper} />
        {accent ? <View pointerEvents="none" style={{ position: 'absolute', left: 4, top: 12, bottom: 12, width: 3, borderRadius: 1, backgroundColor: accent }} /> : null}
        {title ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 5, height: 5, backgroundColor: accent || (onPaper ? tokens.selectionEdge : tokens.accent), transform: [{ rotate: '45deg' }] }} />
          <PixelText size="small" color={titleColor} style={{ flex: 1, fontWeight: '800', letterSpacing: 0.15, fontFamily:DISPLAY_FAMILY, fontSize:17, lineHeight:21 }}>{title}</PixelText>
        </View> : null}
        {caption ? <PixelText size="tiny" color={captionColor} style={{ marginTop: scale.gap.xs, fontSize:13, lineHeight:18 }}>{caption}</PixelText> : null}
        {children ? <View style={{ marginTop: title || caption ? scale.gap.sm : 0 }}>{children}</View> : null}
      </View>
    </TextSurfaceContext.Provider>
  );
}
