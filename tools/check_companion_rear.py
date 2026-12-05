#!/usr/bin/env python3
"""Verify rear locomotion source integrity, transparent gutters and full poses."""
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets/illustrated/companions-rear'
manifest = json.loads((ART / 'provenance.json').read_text())
assert len(manifest['assets']) == 20, 'Complete rear atlas must contain 20 sheets'
seen = set()
for record in manifest['assets']:
    path = ART / record['sheet']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == record['sha256'], f'{path.name}: PNG differs from recorded unchanged source'
    assert len(record.get('prompt', '')) > 100, f'{path.name}: preserve complete original generation prompt'
    reference = ROOT / record['reference']
    assert reference.exists(), f'{path.name}: missing durable original identity reference'
    assert record.get('provider') == 'built-in image_gen', f'{path.name}: document actual generation provider'
    with Image.open(path) as im:
        assert im.mode == 'RGBA', f'{path.name}: genuine transparent alpha required'
        assert list(im.size) == record['dimensions'], f'{path.name}: source dimensions drifted'
        w, h = im.size
        alpha = im.getchannel('A')
        histogram = alpha.histogram()
        assert sum(histogram[:16]) / (w*h) >= .65, f'{path.name}: diffuse backdrop remains outside sprites'
        border = (alpha.crop((0, 0, w, 1)).tobytes() + alpha.crop((0, h-1, w, h)).tobytes()
                  + alpha.crop((0, 0, 1, h)).tobytes() + alpha.crop((w-1, 0, w, h)).tobytes())
        assert sum(a < 16 for a in border) / len(border) >= .98, f'{path.name}: canvas edges retain a visible backdrop'
        bounds = record['row_bounds']
        assert len(bounds) == len(record['identities'])+1 and bounds[0] == 0 and bounds[-1] == h
        for boundary in bounds[1:-1]:
            assert max(alpha.crop((0, boundary, w, boundary+1)).tobytes()) < 64, f'{path.name}: row seam cuts into authored art'
        for row, identity in enumerate(record['identities']):
            assert identity not in seen, f'{identity}: duplicate rear cycle'
            seen.add(identity)
            for column in range(3):
                left, right = round(column*w/3), round((column+1)*w/3)
                top, bottom = bounds[row:row+2]
                cell = alpha.crop((left, top, right, bottom)).point(lambda a: 255 if a >= 64 else 0)
                box = cell.getbbox()
                assert box and box[2]-box[0] > 8 and box[3]-box[1] > 8, f'{identity}: missing pose {column}'
                assert box[0] >= 2 and box[2] <= right-left-2, f'{identity}: horizontal clipping'
assert len(seen) == 174, 'Every playable companion stage must retain a rear stance and gait'
print('ok   20 immutable rear PNG sheets, 174 identities / 522 complete poses, transparent backgrounds and safe gutters')
