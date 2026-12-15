"""Check the exact images shipped by App.js and compare current evolution art."""
import hashlib
import itertools
import json
import pathlib
import re
import subprocess

from PIL import Image, ImageChops, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIELD = ROOT / 'assets/illustrated/companions-authored/field14'
EXTENSIONS = set('.png .jpg .jpeg .webp .gif .avif .bmp .tif .tiff .ico .svg'.split())
SPECIALISTS = ('power', 'guard', 'swift')


def roster_src():
    """creatures.js + horizonCreatures.js. Horizon roots live in the latter.

    Horizon is concatenated FIRST. Obstacle entries at the end of creatures.js
    have no evolvesTo; if they came first the regex would swallow the next
    family's evolvesTo (Brineling).
    """
    creatures = (ROOT / 'src' / 'data' / 'creatures.js').read_text(encoding='utf-8')
    horizon = ROOT / 'src' / 'data' / 'horizonCreatures.js'
    extra = horizon.read_text(encoding='utf-8') if horizon.exists() else ''
    return extra + '\n' + creatures


IOU_SAME_SILHOUETTE = 0.90
IOU_NEAR = 0.85
MSE_NEAR = 2500.0
# Full-frame 64² MSE catches same-prompt 1024 regenerations whose ribbons
# jitter enough to drop crop-IoU (whistlet/reedgale ~720, fernap/frondrest ~733).
# sproutle/bloomtail is ~1265; spinseed/whirlkey ~1609.
FULLFRAME_MSE_SAME = 800.0
IOU_SNAPBACK = 0.85
COMPARE_SIZE = 64


def _array_block(src, name):
    m = re.search(rf"{name} = \[([^\]]+)\]", src)
    if not m:
        raise SystemExit(f'check_art: could not find {name} — has creatures.js moved?')
    return m.group(1)


def _expand_id_array(src, name, seen=None):
    """Read a JS id array, expanding `...OTHER_IDS` spreads.

    WILD_COMPANION_IDS is `[...STARTER_IDS, 'pebblepup', ..., ...TRAIL_COMPANION_IDS]`.
    Walking only the quoted ids inside that one literal missed Dewbble (and
    every other starter and trail root).
    """
    seen = seen if seen is not None else set()
    if name in seen:
        return []
    seen.add(name)
    ids = []
    for spread, lit in re.findall(r"\.\.\.(\w+)|['\"](\w+)['\"]", _array_block(src, name)):
        if spread:
            ids.extend(_expand_id_array(src, spread, seen))
        else:
            ids.append(lit)
    return ids


def family_chains():
    """root -> [stage ids], read out of creatures.js so it cannot drift.

    WILD_COMPANION_IDS spreads STARTER_IDS, TRAIL_COMPANION_IDS, and
    HORIZON_COMPANION_IDS (the last lives in horizonCreatures.js).
    """
    src = roster_src()
    evolves = dict(re.findall(r"^  (\w+): \{$\n(?:.*\n)*?    evolvesTo: ['\"]?(\w+)['\"]?,", src, re.M))
    roots = _expand_id_array(src, 'WILD_COMPANION_IDS')
    seen, uniq = set(), []
    for root in roots:
        if root not in seen:
            seen.add(root)
            uniq.append(root)
    chains = {}
    for root in uniq:
        chain, cur = [], root
        # `evolvesTo: null` is how a final form is written, and the regex reads
        # it as the word "null" — a stage nobody has.
        while cur and cur != 'null' and cur not in chain:
            chain.append(cur)
            cur = evolves.get(cur)
        chains[root] = chain
    return chains


def _pixels(img):
    px = img.load()
    w, h = img.size
    return [px[x, y] for y in range(h) for x in range(w)]


def _content_bbox(img, thresh=24):
    a = img.getchannel('A')
    return a.point(lambda v: 255 if v >= thresh else 0).getbbox()


def letterbox(img, size=COMPARE_SIZE):
    bbox = _content_bbox(img)
    if not bbox:
        return None
    cropped = img.crop(bbox)
    w, h = cropped.size
    side = max(w, h)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(cropped, ((side - w) // 2, (side - h) // 2))
    return canvas.resize((size, size), Image.Resampling.BILINEAR)


def iou(a, b):
    ma = [p[3] >= 24 for p in _pixels(a)]
    mb = [p[3] >= 24 for p in _pixels(b)]
    inter = sum(x and y for x, y in zip(ma, mb))
    union = sum(x or y for x, y in zip(ma, mb))
    return inter / union if union else 0.0


def color_mse(a, b):
    acc = n = 0.0
    for pa, pb in zip(_pixels(a), _pixels(b)):
        if pa[3] < 24 and pb[3] < 24:
            continue
        n += 1
        acc += sum((pa[i] - pb[i]) ** 2 for i in range(3)) / 3.0
    return acc / n if n else 0.0


def clone_reason(score_iou, score_mse, full_mse, stage_a, stage_b, n_stages):
    """Return a fail string, or None if the pair is different enough."""
    if score_iou >= IOU_SAME_SILHOUETTE:
        return (f'same silhouette IoU={score_iou:.3f} mse={score_mse:.0f} '
                f'(>= {IOU_SAME_SILHOUETTE})')
    if score_iou >= IOU_NEAR and score_mse < MSE_NEAR:
        return (f'same pose IoU={score_iou:.3f} mse={score_mse:.0f} '
                f'(IoU>= {IOU_NEAR} and mse< {MSE_NEAR:.0f})')
    if full_mse is not None and full_mse < FULLFRAME_MSE_SAME:
        return (f'same regeneration full-frame mse={full_mse:.0f} '
                f'(< {FULLFRAME_MSE_SAME:.0f})')
    # Stage 3 snapped back to stage 1: closer to the baby than a grown form
    # is allowed to be.
    if n_stages >= 3 and {stage_a, stage_b} == {1, 3} and score_iou >= IOU_SNAPBACK:
        return (f'stage 3 snapped back to stage 1 IoU={score_iou:.3f} '
                f'(>= {IOU_SNAPBACK})')
    return None


def require(condition, message):
    if not condition:
        raise SystemExit('FAIL   ' + message)


def verify_inventory():
    inventory = json.loads((ROOT / 'tools/current-art.json').read_text())
    # GitHub checks every tracked path, including previews outside assets/.
    # In an extracted build, ignore installed dependencies and build outputs.
    if (ROOT / '.git').exists():
        paths = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
    else:
        paths = [p.relative_to(ROOT).as_posix() for p in (ROOT / 'assets').rglob('*') if p.is_file()]
    actual = {p for p in paths if pathlib.Path(p).suffix.lower() in EXTENSIONS}
    require(actual == inventory.keys(), f'Image inventory mismatch: {sorted(actual ^ inventory.keys())}')
    for path, expected in inventory.items():
        file = ROOT / path
        require(hashlib.sha256(file.read_bytes()).hexdigest() == expected, f'Image changed: {path}')
        with Image.open(file) as image:
            image.verify()
    print(f'ok   {len(inventory)} shipped images match the App.js inventory and SHA-256 hashes')
    return inventory


def read_poses(inventory):
    pages = json.loads((FIELD / 'registry.json').read_text())
    poses = {}
    front = {}
    require(len(pages) == 49, 'Incomplete field atlas')
    for page, meta in enumerate(pages):
        file = FIELD / meta['file']
        require(file.name == f'page{page + 1:02d}.png', f'Wrong page order: {file}')
        require(inventory[file.relative_to(ROOT).as_posix()] == meta['sha256'], f'Stale crops: {file}')
        with Image.open(file) as image:
            require(image.mode == 'RGBA' and list(image.size) == meta['sheet'], f'Incorrect page: {file}')
            for i, (key, frame) in enumerate(zip(meta['keys'], meta['frames'], strict=True)):
                # The alternate evolutions come exclusively from page 49.
                if page != 48 and key in SPECIALISTS:
                    continue
                slot = i // 3 if page == 48 else page // 12
                x, y, w, h = frame
                require(0 <= x < x+w <= image.width and 0 <= y < y+h <= image.height,
                        f'Crop exceeds {file}: {key}')
                crop = image.crop((x, y, x+w, y+h))
                # Match the in-game silhouette clip on interleaved and soft-matte cells.
                outline = meta['clips'].get(str(i))
                if outline:
                    mask = Image.new('L', (w, h))
                    ImageDraw.Draw(mask).polygon(list(map(tuple, outline)), fill=255)
                    crop.putalpha(ImageChops.multiply(crop.getchannel('A'), mask))
                lo, hi = crop.getchannel('A').getextrema()
                require(lo < 24 and hi > 200, f'Missing subject or alpha: {key} pose {slot}')
                require((key, slot) not in poses, f'Duplicate pose: {key} {slot}')
                poses[key, slot] = hashlib.sha256(crop.tobytes()).digest()
                if slot == 0:
                    front[key] = crop
    chains = family_chains()
    keys = {key for chain in chains.values() for key in chain} | set(SPECIALISTS)
    require(len(chains) == 58 and len(keys) == 177, 'Unexpected family coverage')
    for key in keys:
        require(len({poses.get((key, i)) for i in range(4)} - {None}) == 4, f'Missing or repeated pose: {key}')
    for starter in ('sproutle', 'emberkit', 'dewbble'):
        require(starter + '_sleep' in front, f'Missing sleep pose: {starter}')
    print(f'ok   {len(keys)} forms with four poses each, plus three sleeping starters')
    return chains, front


def verify_stages(chains, front):
    groups = dict(chains)
    groups['specialists'] = list(SPECIALISTS)
    for name, chain in groups.items():
        require(len(chain) == 3, f'{name}: expected three forms')
        for (i, a), (j, b) in itertools.combinations(enumerate(chain), 2):
            first, second = letterbox(front[a]), letterbox(front[b])
            # Compare the cropped figures, never the entire multi-character page.
            originals = [front[k].convert('RGB').resize((COMPARE_SIZE, COMPARE_SIZE),
                                                       Image.Resampling.BILINEAR) for k in (a, b)]
            total = sum(sum((x-y)**2 for x, y in zip(p, q)) for p, q in
                        zip(_pixels(originals[0]), _pixels(originals[1])))
            full = total / (3 * COMPARE_SIZE ** 2)
            why = clone_reason(iou(first, second), color_mse(first, second), full, i+1, j+1, len(chain))
            require(not why, f'{name}: {a} vs {b}: {why}')
    print(f'ok   {len(chains)} evolution lines and three specialist forms pass the silhouette checks')


if __name__ == '__main__':
    verify_stages(*read_poses(verify_inventory()))
