// A story beat keeps the speaker in the world and gives dialogue a fitted panel.
import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import AdventureScene from './AdventureScene';
import { TITLE_SCENE } from '../data/sceneArt';

export default function StoryScene({ children, dialogue, art = TITLE_SCENE }) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 840 || (width >= 620 && width > height * 1.45);
  return (
    <AdventureScene art={art} style={{ flex: 1 }} dim={0.06}>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', alignItems: 'stretch',
        padding: wide ? 24 : 12, gap: wide ? 24 : 12 }}>
        <View style={{ flex: 1, minHeight: wide ? 0 : 170, alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </View>
        <ScrollView style={wide ? { width: Math.min(400, width * 0.42), flexGrow: 0 } : { maxHeight: '47%', flexGrow: 0 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: wide ? 'center' : 'flex-end' }}
          showsVerticalScrollIndicator keyboardShouldPersistTaps="handled">
          {dialogue}
        </ScrollView>
      </View>
    </AdventureScene>
  );
}
