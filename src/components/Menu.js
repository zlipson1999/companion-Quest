// Tactile choice tiles. The selected tile has a clear keyline and marker,
// while keyboard focus and press still use the existing action callbacks.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import FieldCard from './FieldCard';
import PixelText from './PixelText';
import InterfaceGlyph from './InterfaceGlyph';
import { tokens, scale } from '../theme';
import { playSfx } from '../audio';
import TextSurfaceContext from '../theme/TextSurfaceContext';

const FOCUS = {
  cream: { fill: tokens.selection, idle: tokens.sheet, rule: tokens.selectionEdge, edge: tokens.sheetEdge, text: tokens.textOnPaper, dim: tokens.textOnPaperDim, cursor: tokens.infoOnPaper },
  dark: { fill: tokens.surfaceTop, idle: tokens.surfaceRaised, rule: tokens.accent, edge: tokens.frameLight, text: tokens.textOnDark, dim: tokens.textOnDarkDim, cursor: tokens.accent },
};

function MenuItem({ option, focused, onIn, onPress, width, focusTone }) {
  const disabled = option.disabled;
  const f = FOCUS[focusTone] || FOCUS.cream;
  return (
    <TextSurfaceContext.Provider value={focusTone === 'dark' ? 'ink' : 'paper'}>
    <View style={{ width, padding: 3 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={option.label}
        accessibilityHint={option.sublabel || undefined} accessibilityState={{ disabled: !!disabled }}
        disabled={!!disabled} onFocus={() => !disabled && onIn()}
        onPressIn={() => !disabled && onIn()} onPress={() => !disabled && onPress()}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 52,
          paddingVertical: 10, paddingHorizontal: 9, flex: 1,
          opacity: disabled ? 0.4 : pressed ? 0.9 : 1,
          backgroundColor: focused ? f.fill : f.idle,
          borderWidth: 2, borderBottomWidth: 3, borderRadius: scale.radius.small,
          borderColor: focused ? f.rule : f.edge,
        })}>
        <View style={{ width: option.icon ? 24 : 12, alignItems: 'center', justifyContent: 'center', marginRight: 7 }}>
          {option.icon ? <InterfaceGlyph name={option.icon} size={21} color={f.cursor} />
            : <View style={{ width: 6, height: 6, borderWidth: focused ? 0 : 1, borderColor: f.edge,
              backgroundColor: focused ? f.cursor : 'transparent', transform: [{ rotate: '45deg' }] }} />}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <PixelText size="body" color={f.text} style={{ fontWeight: '700' }}>{option.label}</PixelText>
          {option.sublabel ? <PixelText size="tiny" color={f.dim} style={{ marginTop: 3 }}>{option.sublabel}</PixelText> : null}
        </View>
      </Pressable>
    </View>
    </TextSurfaceContext.Provider>
  );
}

export default function Menu({ options, onSelect, columns = 1, framed = true, tone = 'cream', initialFocus = 0, style, pad = 6 }) {
  const [focused, setFocused] = useState(initialFocus);
  const handleIn = (i) => { setFocused(i); playSfx('cursor'); };
  const handlePress = (opt, i) => { playSfx('confirm'); onSelect && onSelect(opt, i); };
  const itemWidth = columns === 2 ? '50%' : '100%';
  const list = <View style={{ flexDirection: columns === 2 ? 'row' : 'column', flexWrap: 'wrap' }}>
    {options.map((opt, i) => <MenuItem key={opt.value != null ? String(opt.value) : i} option={opt}
      focused={focused === i} onIn={() => handleIn(i)} onPress={() => handlePress(opt, i)}
      width={itemWidth} focusTone={tone} />)}
  </View>;
  if (!framed) return <View style={style}>{list}</View>;
  return <FieldCard tone={tone === 'dark' ? 'ink' : 'paper'} pad={pad} style={style}>{list}</FieldCard>;
}
