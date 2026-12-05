// The A/B action buttons, to the D-pad's right. The overworld's control surface
// is now a handheld's: pad on the left, two round buttons on the right.
//
// A is "confirm / interact" — when you're facing something you can use it lights
// up and does it (the same step-into-the-tile the map has always used), and its
// verb shows above the cluster so nobody stands beside a person wondering what
// to press. B is "back / cancel"; in the open world there is nothing to cancel,
// so it rests quiet and wakes wherever a back exists.
//
// Neither is a cursor. Menus and dialogue are still touched directly — the menu
// button is a finger tap, and a conversation advances by tapping the screen.

import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import PixelText from './PixelText';
import { palette, tokens } from '../theme';
import { playSfx } from '../audio';
import TextSurfaceContext from '../theme/TextSurfaceContext';

function Btn({ label, onPress, tone }) {
  const enabled = !!onPress;
  const [focused, setFocused] = useState(false);
  // B used to wear the panel's own background and disappeared into the band.
  // Both buttons get a face that exists against bgAlt: A is the gold every
  // "do the thing" control wears, B is a raised slate with light text.
  const rest = tone === 'a' ? palette.secondary : tokens.surfaceRaised;
  const down = tone === 'a' ? '#E8B55C' : tokens.surfaceTop;
  const text = tone === 'a' ? palette.ink : tokens.textOnDark;
  return (
    <Pressable
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityLabel={tone === 'a' ? 'A — confirm' : 'B — back'}
      accessibilityState={{ disabled: !enabled }}
      onPress={() => {
        playSfx(tone === 'a' ? 'confirm' : 'cancel');
        onPress && onPress();
      }}
      style={({ pressed }) => ({
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: pressed ? down : rest,
        opacity: enabled ? 1 : 0.55,
        borderWidth: 2, borderBottomWidth: 5,
        borderColor: focused ? tokens.focus : tone === 'a' ? tokens.accentDeep : tokens.surfaceSunken,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <View pointerEvents="none" style={{ position: 'absolute', left: 9, right: 9, top: 4, height: 2, borderRadius: 2, backgroundColor: tone === 'a' ? '#FFF0BF' : tokens.frameLight }} />
      <TextSurfaceContext.Provider value={tone === 'a' ? 'paper' : 'ink'}>
        <PixelText size="label" color={text} style={{ fontWeight: '800' }}>{label}</PixelText>
      </TextSurfaceContext.Provider>
    </Pressable>
  );
}

export default function FaceButtons({ onA, onB }) {
  return (
    <View style={{ alignItems: 'center' }}>
      {/* A sits high-right, B low-left — the real hardware's diagonal. A
          lighting up IS the signal that something is in reach; no label. */}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ marginTop: 22, marginRight: 8 }}>
          <Btn label="B" tone="b" onPress={onB} />
        </View>
        <View style={{ marginBottom: 22 }}>
          <Btn label="A" tone="a" onPress={onA} />
        </View>
      </View>
    </View>
  );
}
