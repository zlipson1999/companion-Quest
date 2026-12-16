// Classic JRPG dialogue: a bordered window with a speaker name tab, text that
// types out character-by-character with a blip and an explicit advance action.
// Tap once to finish typing instantly, again to continue. The whole card stays
// tappable, and keyboard/screen-reader users get the same named action.
//
// Pass a STABLE `lines` array ([{ speaker, text }]). onComplete fires after the
// last line is advanced.

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';
import FieldCard from './FieldCard';
import PixelText from './PixelText';
import { tokens, scale } from '../theme';
import { playSfx } from '../audio';

export default function DialogueBox({ lines, onComplete, speed = 30, style }) {
  const [li, setLi] = useState(0);
  const [shown, setShown] = useState(0);
  const intervalRef = useRef(null);
  const completedRef = useRef(false);
  const { width, height } = useWindowDimensions();
  const compact = width < 620 || height < 500;

  const safeLines = lines && lines.length ? lines : [{ speaker: '', text: '' }];
  const line = safeLines[Math.min(li, safeLines.length - 1)];
  const full = line.text || '';
  const reduce = useReducedMotion();
  const typing = !reduce && shown < full.length;

  useEffect(() => {
    completedRef.current = false;
    setLi(0);
    setShown(0);
  }, [lines]);

  useEffect(() => {
    setShown(0);
    const text = safeLines[Math.min(li, safeLines.length - 1)].text || '';
    if (reduce || !text) { setShown(text.length); return; }
    let i = 0;
    intervalRef.current = setInterval(() => {
      i += 1;
      setShown(i);
      const ch = text[i - 1];
      if (ch && ch !== ' ' && ch !== '\n' && i % 2 === 0) playSfx('blip');
      if (i >= text.length) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, Math.max(16, Math.round(1000 / speed)));
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [li, lines, reduce]);

  const handlePress = () => {
    if (completedRef.current) return;
    if (typing) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      setShown(full.length);
      playSfx('cursor');
      return;
    }
    if (li < safeLines.length - 1) {
      playSfx('confirm');
      setLi(li + 1);
    } else {
      completedRef.current = true;
      playSfx('confirm');
      onComplete && onComplete();
    }
  };

  const speaker = line.speaker && line.speaker !== 'Narration' ? line.speaker : null;
  const action = typing ? 'Show full text' : 'Continue';

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={action}
      accessibilityHint={`${speaker ? `${speaker}: ` : ''}${full}`}
      style={style}
    >
      <FieldCard tone="paper" accent={tokens.selectionEdge} title={speaker || undefined} pad={compact ? 12 : 16}>
        <View style={{ minHeight: compact ? 44 : 88 }}>
          <PixelText size="body" color={tokens.textOnPaper} style={{ lineHeight: 22 }}>
            {reduce ? full : full.slice(0, shown)}
          </PixelText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: compact ? 8 : 14, paddingTop: compact ? 8 : 12, borderTopWidth: 1, borderColor: tokens.sheetEdge }}>
          <PixelText size="tiny" color={tokens.textOnPaperDim} style={{ flex: 1 }}>
            {safeLines.length > 1 ? `${li + 1} of ${safeLines.length}` : 'Tap to advance'}
          </PixelText>
          <View style={{ minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: scale.radius.small, borderWidth: 2, borderBottomWidth: 3, borderColor: tokens.accentDeep, backgroundColor: tokens.accent }}>
            <PixelText size="small" color={tokens.textOnPaper} style={{ fontWeight: '700' }}>{action}</PixelText>
          </View>
        </View>
      </FieldCard>
    </Pressable>
  );
}
