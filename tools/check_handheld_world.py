#!/usr/bin/env python3
"""Verify source alpha and registered footing without editing image pixels."""
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
QUERY = """
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = path.resolve('src/data/illustratedAssets.js');
const source = fs.readFileSync(file, 'utf8').replaceAll('export ', '') +
  '\\n({ ILLUSTRATED_ATLASES, ILLUSTRATED_SPRITES });';
const art = vm.runInNewContext(source, { require: (name) => path.resolve(path.dirname(file), name) });
console.log(JSON.stringify(art));
"""
art = json.loads(subprocess.check_output(['node', '-e', QUERY], cwd=ROOT, text=True))
atlases = art['ILLUSTRATED_ATLASES']
sprites = art['ILLUSTRATED_SPRITES']
alphas = {}
for name, atlas in atlases.items():
    with Image.open(atlas['source']) as image:
        assert image.mode == 'RGBA', f'{name}: real transparent alpha is required'
        assert image.size == (atlas['width'], atlas['height'])
        alpha = np.asarray(image.getchannel('A'))
        assert np.mean(alpha == 0) > 0.35, f'{name}: props must be isolated, without a solid plate'
        alphas[name] = alpha
minimum_padding = 1000
for name, sprite in sprites.items():
    x, y, width, height = sprite['frame']
    alpha = alphas[sprite['atlas']][y:y + height, x:x + width]
    solid_y, solid_x = np.nonzero(alpha > 24)
    assert solid_x.size > 100, f'{name}: empty crop'
    padding = min(int(solid_x.min()), width - 1 - int(solid_x.max()),
                  int(solid_y.min()), height - 1 - int(solid_y.max()))
    assert padding >= 1, f'{name}: source silhouette meets a crop seam'
    expected_bottom = height - 1 - int(solid_y.max())
    assert sprite['bottomInset'] == expected_bottom, f'{name}: runtime foot registration drifted'
    left, top, body_width, body_height = sprite['contentBounds']
    assert left <= int(solid_x.min()) and top <= int(solid_y.min()), f'{name}: natural-aspect crop loses its leading edge'
    assert left + body_width > int(solid_x.max()) and top + body_height > int(solid_y.max()), f'{name}: natural-aspect crop loses its trailing edge'
    assert left >= 0 and top >= 0 and left + body_width <= width and top + body_height <= height
    minimum_padding = min(minimum_padding, padding)
assert len(sprites) == sum(atlas['columns'] * atlas['rows'] for atlas in atlases.values()), 'Every authored atlas cell needs one unique registered object'
print(f'ok   {len(atlases)} RGBA sheets / {len(sprites)} complete prop silhouettes; minimum clear alpha seam {minimum_padding}px')
print(f'ok   all {len(sprites)} objects register their actual solid base to the ground; PNG pixels remain unchanged')
