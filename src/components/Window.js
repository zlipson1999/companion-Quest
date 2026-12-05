// Compatibility shell. Old imports receive the same adventure panel finish.
import React from 'react';
import { View } from 'react-native';
import FieldCard from './FieldCard';

export default function Window({ children, tone = 'cream', pad = 12, style, innerStyle }) {
  return <FieldCard tone={tone === 'dark' ? 'ink' : 'paper'} pad={pad} style={style}>
    <View style={innerStyle}>{children}</View>
  </FieldCard>;
}
