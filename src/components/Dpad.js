// A compact, tactile directional cross. Every key remains a 46px target.
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Triangle from './Triangle';
import { tokens, palette } from '../theme';
import { playSfx } from '../audio';

function Pad({ dir, onMove }) {
  const [focused, setFocused] = useState(false);
  const release = useRef(null);
  const pressed = useRef(false);
  const stop = () => {
    if (typeof release.current === 'function') release.current();
    release.current = null;
  };
  useEffect(() => stop, []);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Move ${dir}`}
      onFocus={() => setFocused(true)} onBlur={() => { stop(); setFocused(false); }}
      delayPressIn={0}
      onPressIn={() => {
        pressed.current = true;
        playSfx('cursor');
        release.current = onMove(dir, true);
      }}
      onPressOut={stop}
      onPress={() => {
        // A screen reader can activate the button without a pointer down.
        if (!pressed.current) { playSfx('cursor'); onMove(dir); }
        pressed.current = false;
      }}
      style={({ pressed }) => ({ width: 46, height: 46, margin: 1,
        backgroundColor: pressed ? palette.primary : tokens.surfaceRaised,
        borderWidth: 2, borderBottomWidth: 4, borderRadius: 3,
        borderColor: focused ? tokens.focus : tokens.frame,
        alignItems: 'center', justifyContent: 'center' })}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: 2, height: 1, backgroundColor: tokens.frameLight }} />
      <Triangle direction={dir} size={8} color={tokens.textOnDark} />
    </Pressable>
  );
}

export default function Dpad({ onMove, compact = false }) {
  if (compact) return (
    <View style={{ alignItems: 'center' }}>
      <Pad dir="up" onMove={onMove} />
      <View style={{ flexDirection: 'row' }}>
        <Pad dir="left" onMove={onMove} />
        <Pad dir="down" onMove={onMove} />
        <Pad dir="right" onMove={onMove} />
      </View>
    </View>
  );
  const spacer = <View style={{ width: 46, height: 46, margin: 1 }} />;
  return (
    <View style={{ alignItems: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 49, top: 6, bottom: 6, width: 46, backgroundColor: tokens.surfaceSunken, borderRadius: 2 }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 49, left: 6, right: 6, height: 46, backgroundColor: tokens.surfaceSunken, borderRadius: 2 }} />
      <View style={{ flexDirection: 'row' }}>{spacer}<Pad dir="up" onMove={onMove} />{spacer}</View>
      <View style={{ flexDirection: 'row' }}>
        <Pad dir="left" onMove={onMove} />
        <View style={{ width: 46, height: 46, margin: 1, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, borderWidth: 1, borderColor: tokens.frameLight, transform: [{ rotate: '45deg' }] }} />
        </View>
        <Pad dir="right" onMove={onMove} />
      </View>
      <View style={{ flexDirection: 'row' }}>{spacer}<Pad dir="down" onMove={onMove} />{spacer}</View>
    </View>
  );
}
