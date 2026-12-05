import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { handheldIconFor } from '../data/handheldIcons';
import { pixelItemFor } from '../data/pixelItems';
import CroppedSprite from './CroppedSprite';

const SHAPES = { path: Path, circle: Circle, ellipse: Ellipse, rect: Rect, g: G };

function draw(shape, index) {
  const { type, children, ...props } = shape;
  const Element = SHAPES[type];
  return <Element key={index} {...props}>{children ? children.map(draw) : null}</Element>;
}

// A consistent icon surface for the bag, tokens, shop and habit modules.
// Inventory objects use the authored pixel atlas. Interface emblems retain
// their vector source, so every existing icon key keeps its own identity.
export default function GameIcon({ iconKey, size = 48, style, accessibilityLabel, tintColor }) {
  const icon = handheldIconFor(iconKey) || handheldIconFor('ui_art_pending');
  const pixelItem = pixelItemFor(iconKey);
  const shapes = !pixelItem && tintColor ? icon.shapes.map((shape) => tintShape(shape, tintColor)) : icon.shapes;
  return (
    <View
      accessible={accessibilityLabel ? true : undefined}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[{ width: size, height: size }, style]}
    >
      {pixelItem
        ? <CroppedSprite art={pixelItem} size={size} tintColor={tintColor} />
        : <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false}>{shapes.map(draw)}</Svg>}
    </View>
  );
}

function tintShape(shape, color) {
  return {
    ...shape,
    ...(shape.fill && shape.fill !== 'none' ? { fill: color } : {}),
    ...(shape.stroke && shape.stroke !== 'none' ? { stroke: color } : {}),
    ...(shape.children ? { children: shape.children.map((child) => tintShape(child, color)) } : {}),
  };
}

