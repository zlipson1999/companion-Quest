import React from 'react';
import GameIcon from './GameIcon';
import { TOKEN_ICON_KEYS } from '../data/handheldIcons';

export default function TokenSprite({ tokenId, size = 56, style, accessibilityLabel }) {
  return <GameIcon iconKey={TOKEN_ICON_KEYS[tokenId]} size={size} style={style} accessibilityLabel={accessibilityLabel} />;
}
