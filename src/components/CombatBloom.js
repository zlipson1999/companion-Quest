import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import useReducedMotion from '../state/useReducedMotion';

// Square sparks come from the sprite's centre and remain clear of the HUD.
export default function CombatBloom({ tint, finish = false, size = 90 }) {
  const progress = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return undefined;
    const effect = Animated.timing(progress, {
      toValue: 1, duration: finish ? 1170 : 740, easing: Easing.out(Easing.quad), useNativeDriver: true,
    });
    effect.start();
    return () => effect.stop();
  }, [finish, reduce, progress]);
  if (reduce) return null;
  const n = finish ? 18 : 10;
  return <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', zIndex: 4 }}>
    {finish ? [0, 45].map((angle) => <Animated.View key={angle} style={{
      position: 'absolute', height: size, width: size, top: -size / 2, left: -size / 2, borderWidth: 3, borderColor: tint,
      opacity: progress.interpolate({ inputRange: [0, 0.32, 1], outputRange: [0, 0.95, 0] }),
      transform: [
        { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: [angle + 'deg', (angle + 90) + 'deg'] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1.25] }) },
      ],
    }} />) : null}
    {Array.from({ length: n }, (_, i) => {
      const a = i * Math.PI * 2 / n;
      const dx = Math.cos(a) * size;
      const dy = Math.sin(a) * size;
      return <Animated.View key={i} style={{
        position: 'absolute', width: finish && i % 2 ? 8 : 5, height: finish && i % 2 ? 8 : 5,
        backgroundColor: i % 3 ? tint : '#fff5cc',
        opacity: progress.interpolate({ inputRange: [0, 0.12, 0.72, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 0.58, 1], outputRange: [dx * 0.18, dx * 0.58, dx * 0.76] }) },
          { translateY: progress.interpolate({ inputRange: [0, 0.58, 1], outputRange: [dy * 0.18, dy * 0.58, dy * 0.76 + (finish ? 30 : 0)] }) },
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', finish ? '225deg' : '45deg'] }) },
        ],
      }} />;
    })}
  </View>;
}
