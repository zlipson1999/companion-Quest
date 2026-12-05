"""Measure original sprite drawings without changing their image pixels."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets/illustrated/companions-authored'


def measure_cells(path, sheet):
    grid = sheet['cells']
    columns, rows = len(grid[0]), len(grid)
    if any(len(row) != columns for row in grid):
        raise ValueError(f'{path.name}: inconsistent grid rows')
    with Image.open(path) as image:
        if image.mode != 'RGBA':
            raise ValueError(f'{path.name}: original transparent RGBA artwork required')
        width, height = image.size
        alpha = image.getchannel('A').point(lambda value: 255 if value >= 96 else 0)
    xs = sheet.get('x_edges', [round(column * width / columns) for column in range(columns + 1)])
    uniform_y = [round(row * height / rows) for row in range(rows + 1)]
    ys = sheet.get('column_y_edges', [sheet.get('y_edges', uniform_y)] * columns)
    valid_x = len(xs) == columns + 1 and xs[0] == 0 and xs[-1] == width
    valid_y = len(ys) == columns and all(len(cuts) == rows + 1 and cuts[0] == 0 and cuts[-1] == height for cuts in ys)
    if not valid_x or not valid_y or any(a >= b for cuts in [xs, *ys] for a, b in zip(cuts, cuts[1:])):
        raise ValueError(f'{path.name}: grid edges do not cover the atlas')
    frames = {}
    for row, entries in enumerate(grid):
        for column, identity in enumerate(entries):
            if identity is None:
                continue
            left, right = xs[column:column + 2]
            top, bottom = ys[column][row:row + 2]
            box = alpha.crop((left, top, right, bottom)).getbbox()
            if box is None:
                raise ValueError(f'{path.name}: empty pose for {identity}')
            x1, y1, x2, y2 = box
            if min(x1, y1, right - left - x2, bottom - top - y2) < 1:
                raise ValueError(f'{path.name}: the crop would cut off {identity}')
            # Nearby rows can leave only one transparent pixel. Use the
            # measured cell's available padding and never clip someone else's art.
            x0, y0 = max(0, x1 - 2), max(0, y1 - 2)
            x3, y3 = min(right - left, x2 + 2), min(bottom - top, y2 + 2)
            frames.setdefault(identity, []).append([left + x0, top + y0, x3 - x0, y3 - y0])
    return [width, height], frames


def load_authored_art():
    manifest = json.loads((ART / 'manifest.json').read_text())
    artwork = {'portraits': {}, 'walks': {}, 'rear': {}}
    for sheet in manifest['sheets']:
        path = ART / sheet['file']
        if sha256(path.read_bytes()).hexdigest() != sheet['sha256']:
            raise ValueError(f'{path.name}: the original drawing changed')
        size, actors = measure_cells(path, sheet)
        kind = sheet['view']
        for identity, frames in actors.items():
            if identity in artwork[kind]:
                raise ValueError(f'{identity}: duplicate {kind} artwork')
            art = {'source': '../../' + path.relative_to(ROOT).as_posix(),
                   'sheet': size, 'mirror': identity in sheet.get('mirror', [])}
            if kind == 'portraits' and len(frames) == 1:
                art['frame'] = frames[0]
            elif kind != 'portraits' and len(frames) == 3:
                art.update(frames=frames, extent=[max(frame[axis] for frame in frames) for axis in (2, 3)], directions=1)
                frame_mirrors = sheet.get('frame_mirrors', {}).get(identity)
                if frame_mirrors is not None:
                    if len(frame_mirrors) != len(frames) or any(type(value) is not bool for value in frame_mirrors):
                        raise ValueError(f'{identity}: each pose needs a Boolean mirror setting')
                    art['frameMirrors'] = frame_mirrors
            else:
                raise ValueError(f'{identity}: incomplete {kind} poses')
            artwork[kind][identity] = art

    trained_forms = set(artwork['walks'])
    declared_forms = [name for family in manifest['families'] for name in family]
    if len(declared_forms) != len(set(declared_forms)) or any(len(family) != 3 for family in manifest['families']):
        raise ValueError('Each approved companion family needs three unique forms')
    if trained_forms != set(declared_forms) or trained_forms != set(artwork['rear']) or not trained_forms <= set(artwork['portraits']):
        raise ValueError('Each approved form needs its own portrait, side walk and rear walk')
    if set(artwork['portraits']) - trained_forms != set(manifest['stationary_opponents']):
        raise ValueError('Only documented stationary opponents can ship with just a portrait')
    return artwork


def roster_coverage(artwork):
    original = ROOT / 'assets/illustrated'
    rear = json.loads((original / 'companions-rear/provenance.json').read_text())
    companions = {name for sheet in rear['assets'] for name in sheet['identities']}
    layout = json.loads((original / 'companion-layouts.json').read_text())
    opponents = {name for sheet in layout.values() for name in sheet} - companions
    missing_companions = companions - artwork['walks'].keys()
    missing_opponents = opponents - artwork['portraits'].keys()
    print(f"Companion families: {(len(companions) - len(missing_companions)) // 3}/{len(companions) // 3}")
    print(f"Companion forms: {len(companions) - len(missing_companions)}/{len(companions)}")
    print(f"Encounter opponents: {len(opponents) - len(missing_opponents)}/{len(opponents)}")
    if missing_companions:
        print("Missing companion forms: " + ", ".join(sorted(missing_companions)))
    if missing_opponents:
        print("Missing encounter opponents: " + ", ".join(sorted(missing_opponents)))
    return not missing_companions and not missing_opponents


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--require-full-roster', action='store_true',
                        help='List missing forms and exit unsuccessfully until the exact roster is complete')
    args = parser.parse_args()
    art = load_authored_art()
    print(f"ok   {len(art['walks'])} complete drawn companion forms and {len(art['portraits']) - len(art['walks'])} stationary opponents")
    if args.require_full_roster and not roster_coverage(art):
        raise SystemExit(1)
