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
        # The tunnel's broad grassy silhouette has a one-level alpha fringe.
        # Keep the same area requirement and check real cutouts in the frame,
        # so an opaque rectangle with generous outer padding cannot pass.
        if name == 'eastLane':
            assert np.mean(alpha == 0) > 0.32 and np.mean(alpha <= 1) > 0.35
            for row in range(2):
                for col in range(2):
                    tile = alpha[627*row:627*(row+1),627*col:627*(col+1)]
                    assert np.mean(tile == 0) > 0.22 and np.mean(tile > 210) > 0.45
                    assert tile[:8].max() < 25 and tile[-8:].max() < 25
                    assert tile[:, :8].max() < 25 and tile[:, -8:].max() < 25
        elif name == 'southTunnel':
            assert np.mean(alpha == 0) > 0.30, f'{name}: missing transparent background'
            assert np.mean(alpha <= 1) > 0.35, f'{name}: tunnel must be isolated'
            x, y, w, h = sprites[name]['frame']
            crop = alpha[y:y + h, x:x + w]
            assert np.mean(crop == 0) > 0.15, f'{name}: solid plate inside portal frame'
            assert np.mean(crop >= 230) > 0.65, f'{name}: portal body is translucent'
            for corner in (crop[:h // 8, :w // 8], crop[:h // 8, -(w // 8):]):
                assert np.mean(corner <= 1) > 0.90, f'{name}: hill has a filled upper corner'
        else:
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
