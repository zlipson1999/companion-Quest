import React from 'react';
import { Pressable, View } from 'react-native';
import PixelText from './PixelText';
import { tokens } from '../theme';

export default function SelectionTile({ label, selected, onPress, children, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [{
        flex: 1, minHeight: 44, borderWidth: 2, borderRadius: 10,
        borderColor: selected ? tokens.accent : tokens.frameLight,
        backgroundColor: selected ? tokens.selection : tokens.sheet,
        padding: 5, opacity: pressed ? 0.86 : 1,
      }, style]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', borderRadius: 6,
        paddingVertical: 9, borderWidth: 1, borderColor: selected ? tokens.selectionEdge : tokens.sheetEdge }}>
        {children}
        <PixelText size="small" color={tokens.textOnPaper} align="center"
          style={{ marginTop: 8, fontWeight: '700', fontSize: 12 }}>{label}</PixelText>
        <View style={{ height: 3, width: 22, borderRadius: 2, marginTop: 6,
          backgroundColor: selected ? tokens.accentDeep : 'transparent' }} />
      </View>
    </Pressable>
  );
}
