import pages from './fieldPages';

// Keep ledger keys and save data independent of atlas positions. The last
// sheet is the revised specialist family. Discard all superseded roughs.
const poses = Object.create(null);
const branches = ['power', 'guard', 'swift'];
for (const [page, { source, keys, frames, sheet, clips }] of pages.entries()) {
  const specialist = page === 48;
  keys.forEach((key, index) => {
    if (!specialist && branches.includes(key)) return;
    const slot = specialist ? Math.floor(index / 3) : Math.floor(page / 12);
    const frame = frames[index];
    const outline = clips[index];
    const clipPath = outline && 'polygon(evenodd, ' + outline.map(([x,y]) =>
      (100*x/frame[2]).toFixed(2) + '% ' + (100*y/frame[3]).toFixed(2) + '%').join(',') + ')';
    if (!poses[key]) poses[key] = [];
    poses[key][slot] = { source, sheet, frame, kind: 'companion', aspect: 1, clipPath, outline, slot };
  });
}
export function fieldArtFor(key, { growthPath, expression, walking, locomotion, facing = 'down', cycle = 0, reduceMotion } = {}) {
  const path = key === 'monolithound' && branches.includes(growthPath);
  const sleep = expression === 'sleep' && poses[key + '_sleep'];
  const family = sleep || poses[path ? growthPath : key];
  if (!family) return null;
  const rear = !expression && (locomotion || walking) && facing === 'up';
  const stride = walking && !reduceMotion && !(cycle & 1);
  const joy = ['celebrate','find','splash','exercise','play'].includes(expression);
  const active = expression === 'study' || (!sleep && !reduceMotion && (stride || (joy && !walking)));
  const slot = (rear ? 1 : 0) + (active ? 2 : 0);
  const art = family[slot];
  // The planted and airborne drawings have a common foot anchor. Alternate
  // the lifted rear paw only in the away-facing pose, where it reads correctly.
  const mirror = rear ? Boolean(active && (cycle & 2)) : facing === 'right' || (!locomotion && facing !== 'left');
  return { ...art, mirror, sleepDrawing:!!sleep, fieldKey: path ? growthPath : key };
}
export const fieldRegistry = Object.fromEntries(Object.keys(poses)
  .filter(k => !branches.includes(k) && !k.endsWith('_sleep'))
  .map(k => [k, { ...poses[k][0], resolve: fieldArtFor }]));
