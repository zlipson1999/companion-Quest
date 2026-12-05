// Companion Quest — app entry. Boots the audio system and mounts the game.
// Readable system fonts render immediately, without a blocking asset download.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { GameProvider } from './src/state';
import { Router } from './src/screens';
import { initAudio } from './src/audio';
import { palette } from './src/theme';
import PixelDepthLabScreen from './src/screens/PixelDepthLabScreen';

const pixelDepthLab = typeof window !== 'undefined' && typeof document !== 'undefined'
  && new URLSearchParams(window.location.search).get('pixelDepth') === '1';

export default function App() {
  useEffect(() => {
    if (!pixelDepthLab) initAudio();
  }, []);

  if (pixelDepthLab) return <PixelDepthLabScreen />;

  return (
    <GameProvider>
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <StatusBar style="light" />
        <Router />
      </View>
    </GameProvider>
  );
}
