import assert from 'node:assert/strict';
import { battleLayout, BATTLE_STATUS_HEIGHTS } from '../src/data/battleLayout.js';

const cases = [
  // Actual battlefield sizes, after the practice banner and action pane.
  { width: 360, height: 256 },
  { width: 390, height: 330 },
  { width: 476, height: 292 },
  { width: 740, height: 720 },
  { width: 900, height: 800 },
  { width: 368, height: 227, ally: 75, enemy: 66 },
  { width: 248, height: 227, ally: 75, enemy: 66 },
  { width: 248, height: 180, ally: 75, enemy: 66 },
  { width: 220, height: 160, ally: 75, enemy: 66 },
  // The first layout uses the full default panels until measurement arrives.
  { width: 368, height: 227 },
  { width: 248, height: 227 },
  // Larger text and longer content must move actors, not obscure them.
  { width: 360, height: 256, ally: 118, enemy: 94 },
  { width: 248, height: 227, ally: 108, enemy: 88 },
];

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

for (const { width, height, ally: allyHeight = BATTLE_STATUS_HEIGHTS.ally, enemy: enemyHeight = BATTLE_STATUS_HEIGHTS.enemy } of cases) {
  const layout = battleLayout(width, height, { allyCardHeight: allyHeight, enemyCardHeight: enemyHeight });
  const { ally, enemy, allyCard, enemyCard } = layout;
  const cards = [
    { left: width - allyCard.right - allyCard.width, right: width - allyCard.right, top: height - allyCard.bottom - allyHeight, bottom: height - allyCard.bottom },
    { left: enemyCard.left, right: enemyCard.left + enemyCard.width, top: enemyCard.top, bottom: enemyCard.top + enemyHeight },
  ];
  assert.ok(ally.size > enemy.size && ally.feet > enemy.feet, 'Near and far actors have a coherent depth relationship');
  for (const actor of [ally, enemy]) {
    for (const offset of [{ x: 0, y: 0 }, actor.lunge]) {
      const bounds = {
        left: actor.x - actor.size / 2 + offset.x,
        right: actor.x + actor.size / 2 + offset.x,
        top: actor.feet - actor.size + offset.y,
        bottom: actor.feet + actor.size * 0.06 + offset.y,
      };
      assert.ok(bounds.left >= 0 && bounds.right <= width, `${width}×${height}: full silhouettes fit horizontally`);
      assert.ok(bounds.top >= 0 && bounds.bottom <= height, `${width}×${height}: heads and contact shadows fit vertically`);
      for (const card of cards) assert.ok(!overlaps(bounds, card), `${width}×${height}: status panels clear both resting and attacking creatures`);
    }
  }
  assert.ok(!overlaps(cards[0], cards[1]), `${width}×${height}: status panels do not overlap each other`);
}
console.log(`ok   ${cases.length} battle layouts: measured panels, short/narrow stages, enlarged text, clear silhouettes and attack travel`);
