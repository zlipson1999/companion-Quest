// Full-resolution human portraits, cropped at render time from the original
// transparent character cards. Frames include a two-pixel antialiasing gutter.
// Directional hero/coach frames intentionally do not appear in this registry:
// those continue to use their authored overworld walk animation.
const PLAYER_CARD = require('../../assets/characters/player-selection-lineup-v1.png');
const MAPLE_CARD = require('../../assets/characters/coach-maple-dialogue-v1.png');

export const PORTRAIT_IMAGES = {
  portrait_woman: {
    source: PLAYER_CARD, sheet: [1536, 1024], frame: [191, 12, 339, 968], aspect: 2,
  },
  portrait_man: {
    source: PLAYER_CARD, sheet: [1536, 1024], frame: [585, 9, 362, 977], aspect: 2,
  },
  portrait_nonbinary: {
    source: PLAYER_CARD, sheet: [1536, 1024], frame: [1021, 46, 353, 938], aspect: 2,
  },
  portrait_maple: {
    source: MAPLE_CARD, sheet: [1024, 1536], frame: [130, 15, 811, 1467], aspect: 128 / 88,
  },
};

export default PORTRAIT_IMAGES;
