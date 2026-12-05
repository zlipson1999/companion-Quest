// One camera composition across phones and desktop: the nearby companion is
// larger, the opponent stands farther along the clearing, and each status
// panel occupies the free corner opposite its creature. Card heights come
// from the rendered UI, including system font scaling, rather than assuming
// that the same percentage anchors fit every short landscape screen.
export const BATTLE_STATUS_HEIGHTS = { ally: 92, enemy: 72 };

export function battleLayout(width, height, {
  allyCardHeight = BATTLE_STATUS_HEIGHTS.ally,
  enemyCardHeight = BATTLE_STATUS_HEIGHTS.enemy,
} = {}) {
  const inset = Math.max(8, Math.min(30, width * 0.035));
  const clearance = Math.max(6, Math.min(12, width * 0.025));
  const edge = Math.max(6, Math.min(12, height * 0.035));
  const cardWidth = Math.min(286, width * 0.47, (width - inset * 2 - clearance) / 2);
  const allyCard = { right: inset, bottom: Math.max(12, height * 0.055), width: cardWidth };
  const enemyCard = { left: inset, top: Math.max(8, height * 0.1), width: cardWidth };
  const allyX = width * 0.26;
  const enemyX = width * 0.74;
  const allyCardLeft = width - allyCard.right - cardWidth;
  const allyCardTop = height - allyCard.bottom - allyCardHeight;
  const enemyCardRight = enemyCard.left + cardWidth;
  const enemyCardBottom = enemyCard.top + enemyCardHeight;
  const farScale = 0.82;
  const shadow = 0.06;

  // Reserve actual space for both panels and the contact shadows. The normal
  // composition keeps its scale; exceptionally short or narrow stages reduce
  // the actors only enough to keep their full silhouettes visible.
  const allySize = Math.max(1, Math.floor(Math.min(
    260, width * 0.35, height * 0.41,
    (height - edge - enemyCardBottom - clearance) / (1 + shadow),
    (allyCardTop - clearance - edge) / (farScale * (1 + shadow)),
    (allyCardLeft - clearance - allyX) * 2,
    (enemyX - enemyCardRight - clearance) * 2 / farScale,
  )));
  const enemySize = Math.max(1, Math.floor(allySize * farScale));
  const allyFeet = Math.min(
    height - edge - allySize * shadow,
    Math.max(height * 0.84, enemyCardBottom + clearance + allySize),
  );
  const enemyFeet = Math.max(
    edge + enemySize,
    Math.min(height * 0.57, allyCardTop - clearance - enemySize * shadow),
  );
  // A strike must stay clear as well as the resting pose. Keep the familiar
  // diagonal lunge, but shorten its travel when a compact stage needs it.
  const allyLunge = {
    x: Math.min(20, Math.max(0, allyCardLeft - allyX - allySize / 2 - 4)),
    y: -Math.min(9, Math.max(0, allyFeet - allySize - enemyCardBottom - 4)),
  };
  const enemyLunge = {
    x: -Math.min(20, Math.max(0, enemyX - enemySize / 2 - enemyCardRight - 4)),
    y: Math.min(9, Math.max(0, allyCardTop - enemyFeet - enemySize * shadow - 4)),
  };

  return {
    ally: { x: allyX, feet: allyFeet, size: allySize, lunge: allyLunge },
    enemy: { x: enemyX, feet: enemyFeet, size: enemySize, lunge: enemyLunge },
    allyCard,
    enemyCard,
    clearance,
  };
}
