// The same new scene art introduces the adventure and frames its first choices.
import React from 'react';
import { View } from 'react-native';
import SceneBackdrop from './SceneBackdrop';
import { TITLE_SCENE } from '../data/sceneArt';
import { tokens } from '../theme';

export default function AdventureScene({ children, style, dim = 0, art = TITLE_SCENE }) {
  return (
    <View style={[{ position: 'relative', overflow: 'hidden', backgroundColor: tokens.surfaceRaised }, style]}>
      <SceneBackdrop art={art} groundY={0.76} />
      {dim > 0 ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: tokens.surface, opacity: dim }} /> : null}
      {children}
    </View>
  );
}
