import React, { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { practiceUrl } from '../state/practice';
import { tokens, fonts } from '../theme';

function Action({ label, onPress, disabled, shortLabel }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44, paddingHorizontal: 12, justifyContent: 'center',
        borderRadius: 7, borderWidth: 1, borderBottomWidth: 3, borderColor: tokens.frameLight, backgroundColor: pressed ? tokens.surfaceTop : tokens.surfaceRaised,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      <Text style={{ ...fonts.small, color: tokens.textOnDark, fontWeight: '700' }}>{shortLabel || label}</Text>
    </Pressable>
  );
}

export default function PracticeBanner({ onReset }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const { width } = useWindowDimensions();
  const compact = width < 620;
  return (
    <View accessibilityRole="summary" style={{ backgroundColor: tokens.surfaceSunken, borderBottomWidth: 2, borderColor: tokens.frameLight, paddingHorizontal: 14, paddingVertical: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <View style={{ flex: 1, minWidth: compact ? 130 : 170 }}>
          <Text style={{ ...fonts.tiny, color: tokens.accent, fontWeight: '800', letterSpacing: compact ? 0.4 : 1 }}>{compact ? 'PRACTICE' : 'PRACTICE ADVENTURE'}</Text>
          <Text style={{ ...fonts.tiny, color: tokens.textOnDarkDim, marginTop: 2 }}>{compact ? 'Simulated · separate save' : 'Simulated progress · separate from your real journey'}</Text>
        </View>
        <Action label={confirm ? 'Cancel reset' : 'Reset practice'} shortLabel={compact ? (confirm ? 'Cancel' : 'Reset') : undefined} onPress={() => setConfirm((value) => !value)} disabled={busy} />
        <Action label="Exit practice" shortLabel={compact ? 'Exit' : undefined} onPress={() => window.location.assign(practiceUrl(false))} />
      </View>
      {confirm ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
          <Text style={{ ...fonts.small, color: tokens.textOnDark, flex: 1 }}>Restart only this practice journey?</Text>
          <Action label={busy ? 'Resetting...' : 'Restart practice'} disabled={busy} onPress={async () => {
            setBusy(true);
            try { await onReset(); setConfirm(false); } finally { setBusy(false); }
          }} />
        </View>
      ) : null}
    </View>
  );
}
