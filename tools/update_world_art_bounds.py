#!/usr/bin/env python3
"""Remeasure replacement world sheets; update crop metadata, never PNG pixels."""
import json
from pathlib import Path
import re
import subprocess

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / 'src/data/illustratedAssets.js'
QUERY = """
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const file=path.resolve('src/data/illustratedAssets.js');
const source=fs.readFileSync(file,'utf8').replaceAll('export ','')+
  '\\n({ILLUSTRATED_ATLASES,ILLUSTRATED_SPRITES,GROUND_MATERIALS});';
console.log(JSON.stringify(vm.runInNewContext(source,{
  require:name=>path.resolve(path.dirname(file),name)
})));
"""


def registry():
    return json.loads(subprocess.check_output(['node', '-e', QUERY], cwd=ROOT, text=True))


def seams(counts, cells):
    length = len(counts)
    result = [0]
    for index in range(1, cells):
        nominal = length * index / cells
        radius = max(8, round(length * 0.1))
        low = max(result[-1] + 1, round(nominal) - radius)
        high = min(length - 1, round(nominal) + radius)
        runs = []
        for point in range(low, high + 1):
            if counts[point] != 0:
                continue
            if runs and point == runs[-1][-1] + 1:
                runs[-1].append(point)
            else:
                runs.append([point])
        if not runs:
            raise ValueError(f'No transparent separator near {nominal:.1f}px; inspect the source sheet before registering it')
        clear = max(runs, key=lambda run: (len(run), -abs((run[0] + run[-1]) / 2 - nominal)))
        result.append(round((clear[0] + clear[-1]) / 2))
    return result + [length]


art = registry()
source = REGISTRY.read_text()
for name, atlas in art['ILLUSTRATED_ATLASES'].items():
    with Image.open(atlas['source']) as image:
        if image.mode != 'RGBA':
            raise ValueError(f'{name}: expected a transparent RGBA source sheet')
        width, height = image.size
        alpha = np.asarray(image.getchannel('A'))
    solid = alpha > 24
    ys = seams(solid.sum(axis=1), atlas['rows'])
    row_columns = [seams(solid[ys[row]:ys[row + 1]].sum(axis=0), atlas['columns']) for row in range(atlas['rows'])]
    xs = row_columns[0]
    bottoms, bodies, frames = [], [], []
    for index in range(atlas['columns'] * atlas['rows']):
        column, row = index % atlas['columns'], index // atlas['columns']
        x0, x1 = row_columns[row][column:column + 2]
        y0, y1 = ys[row:row + 2]
        frames.append([x0, y0, x1 - x0, y1 - y0])
        yy, xx = np.nonzero(solid[y0:y1, x0:x1])
        if not xx.size:
            raise ValueError(f'{name}: empty object cell {index}')
        bottom = y1 - y0 - 1 - int(yy.max())
        if min(int(xx.min()), int(yy.min()), x1 - x0 - 1 - int(xx.max()), bottom) < 1:
            raise ValueError(f'{name}: cell {index} meets a crop boundary; inspect before registering')
        left, top = max(0, int(xx.min()) - 2), max(0, int(yy.min()) - 2)
        right, lower = min(x1 - x0, int(xx.max()) + 3), min(y1 - y0, int(yy.max()) + 3)
        bottoms.append(bottom)
        bodies.append([left, top, right - left, lower - top])
    pattern = rf"  {re.escape(name)}: \{{[^}}]*\}},"
    match = re.search(pattern, source)
    if not match:
        raise ValueError(f'Could not find the {name} atlas registry block')
    require = re.search(r"source: require\(([^)]+)\)", match.group(0)).group(1)
    replacement = (
        f"  {name}: {{ source: require({require}), columns: {atlas['columns']}, rows: {atlas['rows']}, width: {width}, height: {height},\n"
        f"    columnEdges: {json.dumps(xs)}, rowEdges: {json.dumps(ys)},\n"
        f"    frames: {json.dumps(frames)},\n"
        f"    bottomInsets: {json.dumps(bottoms)},\n"
        f"    contentBounds: {json.dumps(bodies)} }},"
    )
    source = source[:match.start()] + replacement + source[match.end():]
    print(f'{name}: {width}x{height}, {len(frames)} complete transparent object cells')

temporary = REGISTRY.with_suffix('.js.pending')
temporary.write_text(source)
temporary.replace(REGISTRY)
metadata = registry()
for atlas in metadata['ILLUSTRATED_ATLASES'].values():
    atlas['source'] = str(Path(atlas['source']).relative_to(ROOT))
for material in metadata['GROUND_MATERIALS'].values():
    material['source'] = str(Path(material['source']).relative_to(ROOT))
(ROOT / 'assets/handheld-world/object-layouts.json').write_text(json.dumps(metadata, indent=2) + '\n')
print('Updated world crop/footing/natural-aspect metadata; no raster pixels changed')
