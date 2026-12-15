// Load the same registries as Metro. Resolve PNGs to absolute paths so the
// tests can verify each crop against the bytes the game actually ships.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

export function readCharacterArt(basePlayerOutfit) {
  const directory = fileURLToPath(new URL('../src/data/', import.meta.url));
  const read = name => readFileSync(resolve(directory, name + '.js'), 'utf8')
    .replace(/^import .*;$/gm, '').replaceAll('export default ', 'const pages = ').replaceAll('export ', '');
  const code = ['fieldPages', 'fieldArt', 'residentAtlas', 'characterArt'].map(read).join('\n');
  return runInNewContext(code + '\n({ illustratedArtFor, silhouetteColorFor, fieldRegistry, ILLUSTRATED_PEOPLE, ILLUSTRATED_COMPANIONS, HUMAN_WORLD_ASPECT })', {
    basePlayerOutfit, require: path => resolve(directory, path),
  });
}
