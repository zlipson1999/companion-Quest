#!/usr/bin/env python3
"""Check that the numbers in docs/GAME_BIBLE.md still match the code.

CLAUDE.md says: "If you change a number in code, change it there in the same
commit." That is a rule nobody can keep by memory. The bible went thirty commits
stale — still claiming save version 5 when the code was on 8, 21 screens when
there were 28 — because every one of those commits was individually fine and
nobody re-read a forty-thousand-word document to check.

So the rule is enforced instead of remembered. Run this after changing a tuning
constant, a map size, or anything the bible quotes a figure for:

    python3 tools/check_docs.py

It reads the ACTUAL value out of the source and the CLAIMED value out of the
bible and compares them. It deliberately does not try to fix anything: a
mismatch means a human has to decide which one is wrong, and quite often the
answer is that the code changed for a good reason and the prose around the
number needs rewriting, not just the digit.

Adding a check is one line in CHECKS. Please do that when you add a number to
the bible — a documented figure with nothing watching it is the next stale one.
"""

import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')


def first(pattern, text, label):
    m = re.search(pattern, text)
    if not m:
        raise SystemExit(f'check_docs: could not find {label} — has the source moved?')
    return m.group(1)


def build_checks():
    bible = read('docs/GAME_BIBLE.md')
    game = read('src/state/hydrate.js')
    econ = read('src/state/economy.js')
    cardio = read('src/state/cardioMaths.js')
    maps = read('src/data/maps.js')
    router = read('src/screens/Router.js')

    creatures = read('src/data/creatures.js')
    obstacles = len(re.findall(r"'\w+'", first(r'OBSTACLE_IDS = \[([^\]]+)\]',
                                               creatures, 'OBSTACLE_IDS')))
    companions = len(re.findall(r'^  \w+: \{$', creatures, re.M)) - obstacles

    def map_dims(name):
        blk = maps[maps.index(f'export const {name} = {{'):]
        d = re.search(r'cols: (\d+),\n  rows: (\d+)', blk)
        return f'{d.group(1)}x{d.group(2)}'

    art_kit = read('docs/ART_KIT.md')
    readme = read('README.md')
    claude = read('CLAUDE.md')
    masters = len(list((ROOT / 'assets/illustrated/companions-authored/field14').glob('page*.png')))

    checks = [
        ('save version', r'`version: (\d+)`',
         first(r'SAVE_VERSION = (\d+)', game, 'SAVE_VERSION')),
        ('screen count', r'## 4\. Screens \(all (\d+)',
         str(len(re.findall(r'^  \w+: \w+Screen,', router, re.M)))),
        ('component count', r'## 9\. UI components \((\d+)\)',
         str(len(re.findall(r'^export ', read('src/components/index.js'), re.M)))),
        ('runtime images', r'The current build ships (\d+) image files',
         str(len(json.loads(read('tools/current-art.json'))))),
        ('runtime sprites', r'Sprite inventory \((\d+) runtime',
         str(read('src/data/sprites.js').count('"palette":'))),
        ('kcal per lb-mile walking', r'`KCAL_PER_LB_MILE_WALK = ([\d.]+)`',
         first(r'KCAL_PER_LB_MILE_WALK = ([\d.]+)', cardio, 'walk rate')),
        ('kcal per lb-mile running', r'`KCAL_PER_LB_MILE_RUN = ([\d.]+)`',
         first(r'KCAL_PER_LB_MILE_RUN = ([\d.]+)', cardio, 'run rate')),
        ('run/walk pace threshold', r'`RUN_PACE_MIN_PER_MILE = (\d+)`',
         first(r'RUN_PACE_MIN_PER_MILE = (\d+)', cardio, 'pace threshold')),
        # The roster claim went stale for a release and took a real bug with
        # it: an Index that listed 13 of the 22 and no final evolution at all.
        ('companion creatures', r'\*\*(\d+) companions', str(companions)),
        ('obstacle creatures', r'plus (\d+) obstacles', str(obstacles)),
        ('recipes', r'(\d+) recipes, 18 categories',
         str(len(re.findall(r'^  R\(', read('src/data/recipes.js'), re.M)))),
        ('Kinship Knot price (miles)', r'\*\*Kinship Knot\*\* \| ([\d.]+) mi',
         first(r"itemId: 'knot', price: MILES\(([\d.]+)\)", read('src/data/shop.js'), 'knot price')),
    ]

    # The walk is a physical distance through authored ground. These numbers
    # explain its visual pace and road clearance, so keep the prose attached
    # to the actual presentation constants rather than a previous release.
    trail_motion = read('src/data/trailMotion.js')
    wardrobe = read('src/data/wardrobe.js')
    garment_count = len(re.findall(r"^  \{ id: '", wardrobe, re.M))
    training_count = len(re.findall(r"'[^']+'", first(
        r'TRAINING_OUTFIT_IDS = \[([^\]]+)\]', wardrobe, 'training outfits')))
    checks += [
        ('trail world pixels per mile', r'\*\*(\d+) world pixels per\nmile\*\*',
         first(r'TRAIL_WORLD_PIXELS_PER_MILE = (\d+)',
               read('src/data/trailSections.js'), 'trail distance scale')),
        ('trail maximum world speed', r'\*\*(\d+)-world-pixels-per-second ceiling\*\*',
         first(r'TRAIL_MAX_WORLD_SPEED = (\d+)', trail_motion, 'trail speed')),
        ('trail minimum tween milliseconds', r'\*\*(\d+)-millisecond minimum tween\*\*',
         first(r'TRAIL_MIN_TWEEN_MS = (\d+)', trail_motion, 'trail minimum tween')),
        ('trail smoothing clearance', r'\*\*(\d+)-pixel centerline deviation\*\*',
         first(r'TRAIL_CORNER_CLEARANCE = (\d+)',
               read('src/data/trailPath.js'), 'trail corner clearance')),
        ('closet choices', r'\*\*(\d+) closet choices\*\*',
         str(garment_count + training_count)),
    ]

    charms_src = read('src/data/charms.js')
    charm_battle = read('src/state/charmBattle.js')
    checks += [
        ('trail charms', r'(\d+) Trail Charms',
         str(len(re.findall(r"^  \{ id: '", charms_src, re.M)))),
        ('charm battle hooks', r'all (\d+) charms have a live battle hook',
         str(len(re.findall(r"^  '[\w-]+': \{", charm_battle, re.M)))),
        ('Trail Spark first-move bonus', r'Trail Spark \| ×([\d.]+) on the first confirmed move',
         first(r"'trail-spark': \{ firstMoveMult: ([\d.]+)", charm_battle, 'trail spark mult')),
        ('Pace Token incoming multiplier', r'Pace Token \| every incoming hit ×([\d.]+)',
         first(r"'pace-token': \{ incomingMult: ([\d.]+)", charm_battle, 'pace token mult')),
    ]

    # The daylight transform. Both of these are quoted in prose that explains
    # WHY they are what they are — the five phases and the night veil's ceiling —
    # so a silent change to either leaves the reasoning describing a different
    # system.
    # The density floor below which a sprite drops a level, and the size the
    # status strip draws a companion at. Both are quoted with the reasoning.
    lod = read('src/data/spriteLod.js')
    checks += [
        ('lod density floor', r'below\n  \*\*([\d.]+)\*\* device pixels per sprite pixel it halves',
         first(r'MIN_DENSITY = ([\d.]+)', lod, 'MIN_DENSITY')),
        ('companion strip size', r'the strip draws at \*\*(\d+)\*\*',
         first(r'CREATURE_SIZE = (\d+)', read('src/components/CompanionStatus.js'), 'CREATURE_SIZE')),
    ]

    # How tall the companion is drawn beside the player. Quoted with the
    # reasoning about grid fill, so a silent change leaves the argument stale.
    checks.append(('follower height', r'Drawn at \*\*([\d.]+)\*\* tiles',
                   first(r'const FOLLOW_HEIGHT = ([\d.]+);', read('src/components/TileMap.js'),
                         'FOLLOW_HEIGHT')))

    # The idle squash: the band it takes a row from and the travel it targets
    # are both quoted with the reasoning for the value, so both are watched.
    idle = read('src/data/idleFrame.js')
    checks += [
        ('idle squash band', r'band \*\*([\d]+%–[\d]+%)\*\* down the subject',
         '{}%–{}%'.format(int(float(first(r'BAND_TOP = ([\d.]+)', idle, 'band top')) * 100),
                          int(float(first(r'BAND_BOTTOM = ([\d.]+)', idle, 'band bottom')) * 100))),
        ('idle squash travel', r'targeting\n  \*\*([\d.]+)pt\*\* of travel',
         first(r'TARGET_POINTS = ([\d.]+)', idle, 'target points')),
    ]

    daylight = read('src/data/daylight.js')
    checks += [
        ('daylight phases', r'one of \*\*(\w+) phases\*\*',
         WORDS[len(re.findall(r'^  (\w+): \{$', daylight, re.M))]),
        ('night veil opacity', r'Opacity runs 0 \(day\) to \*\*([\d.]+)\*\*',
         first(r"night: \{ color: '#\w+', opacity: ([\d.]+) \}", daylight, 'night veil')),
    ]

    quests_src = read('src/data/quests.js')
    checks += [
        ('quest tokens', r'(\d+) Quest Tokens, one per category',
         str(len(re.findall(r"^  \{ id: '", quests_src, re.M)))),
        ('quests on the board', r'(\d+) quests on\nthe board',
         str(len(re.findall(r"^    id: '", quests_src, re.M)))),
        # Quests are priced 5-15 by ease and reward quality. The band and the
        # flagship's price are quoted in the bible, so both are watched.
        ('quest price band', r'Prices run (\d+–\d+)',
         '{}–{}'.format(min(int(p) for p in re.findall(r'price: (\d+)', quests_src)),
                        max(int(p) for p in re.findall(r'price: (\d+)', quests_src)))),
        ('flagship quest price', r'Seven-Day Foundation \| Root \| (\d+) \|',
         first(r"id: 'sevendayfoundation'[\s\S]*?price: (\d+)", quests_src, 'flagship price')),
    ]

    for const, label in (('CREDIT_PER_MILE', 'a walked mile'),
                         ('CREDIT_PER_SESSION', 'a completed session'),
                         ('CREDIT_PER_WIN', 'a challenge won'),
                         ('CREDIT_PER_GOAL', 'a habit goal hit')):
        checks.append((f'credit for {label}',
                       r'\(`' + const + r'`\) \| (\d+)',
                       first(const + r' = (\d+)', econ, const)))

    # Not every documented figure lives in the bible. These are checked against
    # the file that actually claims them.
    other = [
        ('active field sheets', art_kit, r'\*\*(\d+) field sheets', str(masters)),
        ('perks', claude, r'`forge/perks\.js` — (\d+) perks',
         str(len(re.findall(r"^    id: '", read('src/modules/forge/perks.js'), re.M)))),
        ('hub menu entries', claude, r'It lists (\w+) places now',
         WORDS[len(re.findall(r"^  \{ label: '", read('src/screens/HubScreen.js'), re.M))]),
        ('README module count', readme, r'plugin system \+ (\d+) modules',
         str(len(first(r'MODULES = \[([^\]]+)\]',
                       read('src/modules/index.js'), 'MODULES').split(',')))),
        ('CLAUDE.md save version', claude, r'auto-migrated by `version`, currently\n\*\*(\d+)\*\*',
         first(r'SAVE_VERSION = (\d+)', game, 'SAVE_VERSION')),
    ]

    for name, label in (('HUB', r'Sunkist Lane \(`HUB`\)'),
                        ('GYM', r'Quest Fitness \(`GYM`\)'),
                        ('DOWNSTAIRS', r'Downstairs \(`DOWNSTAIRS`\)'),
                        ('BEDROOM', r'Bedroom \(`BEDROOM`\)')):
        checks.append((f'{name} size', label + r' \| (\d+.\d+) \|', map_dims(name)))

    return bible, checks, other


WORDS = {0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five',
         6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
         11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen'}


def paired_source_checks():
    """Things duplicated in two files that MUST stay byte-identical.

    The coach proxy is a separate CommonJS process, deliberately outside the
    Metro graph, so it cannot import the client's guardrail — it carries its own
    copy of the jailbreak regex and the refusal line. Both had already drifted:
    the server was missing a word boundary after "act as" (so it refused "exact
    assessment" where the client did not), and its refusal said "my lane" where
    the client says "in character".

    Two hand-maintained copies of a security rule is how one ends up quietly
    weaker than the other, so the difference is a build failure now.
    """
    server = read('server/index.js')
    pairs = [
        ('coach jailbreak regex',
         first(r'const JAILBREAK =\n  (/.+/i);', read('src/coach/guardrail.js'), 'client regex'),
         first(r'const JAILBREAK =\n  (/.+/i);', server, 'server regex')),
        ('coach refusal line',
         first(r'export const JAILBREAK_LINE =\n  "(.+)";', read('src/coach/persona.js'), 'client line'),
         first(r'reply: "(Nice try!.+)",', server, 'server line')),
    ]
    bad = []
    for label, client, srv in pairs:
        good = client == srv
        print(f"{'ok  ' if good else 'DRIFT'} {label:<30} "
              f"{'client == server' if good else 'client != server'}")
        if not good:
            bad.append(label)
            print(f'      client: {client}')
            print(f'      server: {srv}')
    return bad


def repeated_figure_checks():
    """Figures the bible states in more than ONE sentence.

    CHECKS above matches once — re.search stops at the first hit — so a number
    quoted twice can pass while one of the two occurrences is stale. That is
    not hypothetical. #91 moved the rower's animation hold from 1.2s to 3s and
    updated the sentence in the cardio section, while the animation-holds
    paragraph a hundred lines earlier kept saying 1.2s. Nothing caught it: the
    hold was not a checked figure, and even as one it would have matched the
    corrected sentence first and reported ok.

    So these are checked by EVERY occurrence. Each pattern must be present and
    each captured value must agree with the source, or the build fails. A
    pattern that stops matching is also a failure — a sentence someone deleted
    or reworded is exactly how the second copy goes unwatched again.
    """
    bible = read('docs/GAME_BIBLE.md')
    hook = read('src/screens/useCardio.js')

    def seconds(ms):
        # 3000 -> '3', 2500 -> '2.5', 1200 -> '1.2'. The bible writes these
        # holds in seconds; the source declares them in milliseconds.
        return f'{int(ms) / 1000:g}'

    groups = [
        ('rower animation hold',
         seconds(first(r'STROKE_MOVING_MS = (\d+)', hook, 'STROKE_MOVING_MS')),
         bible,
         [(r'([\d.]+)s for a rower tap', 'animation-holds paragraph'),
          (r'tap starts only a ([\d.]+)s animation pulse', 'cardio floor section')]),
    ]

    bad = []
    patterns = 0
    for label, actual, doc, wanted in groups:
        for pattern, where in wanted:
            patterns += 1
            found = re.findall(pattern, doc)
            if not found:
                bad.append(f'{label} — {where}')
                print(f'DRIFT {label:<30} not found in the {where}')
                continue
            stale = [c for c in found if c != actual]
            if stale:
                bad.append(f'{label} — {where}')
                print(f'DRIFT {label:<30} doc={stale[0]}s  code={actual}s  ({where})')
            else:
                print(f'ok   {label:<30} {actual}s in the {where}')
    return bad, patterns


def banned_name_checks():
    """Renames are forever, and agents regenerate text constantly.

    The currency was renamed Trail Credit -> Quest Credits (#82) and the old
    name was swept from every live file. A future PR that pastes an old coach
    line or regenerates a doc could quietly bring it back, so the old name is
    a build failure now, the same way a stale figure is. Scans every live
    source and doc; this file is excluded because it must name the ban.
    """
    banned = [
        (re.compile(r'trail\s+credits?', re.I), 'the currency is Quest Credits'),
        # The gym bicycle is always "Bike Ride". Branding it "outdoor"
        # suggested the ride belonged to the trail system, which it never
        # does — the wording came back once already (#83 recovery).
        (re.compile(r'outdoor\s+(?:\w+\s+)?rides?\b|outdoor\s+ride\s+live', re.I),
         'the activity is named Bike Ride, never outdoor'),
    ]
    exts = {'.js', '.mjs', '.md', '.py', '.html', '.json'}
    # A guard has to be able to name what it bans. These two files exist to
    # fail the build when the old wording returns, so they are the only
    # places the old wording is allowed to appear.
    skip = {
        ROOT / 'tools' / 'check_docs.py',
        ROOT / 'tools' / 'test_cardio_machines.mjs',
    }
    bad = []
    files = [ROOT / 'CLAUDE.md', ROOT / 'README.md']
    for top in ('src', 'docs', 'server', 'tools', 'web'):
        files += [p for p in (ROOT / top).rglob('*')
                  if p.suffix in exts and 'node_modules' not in p.parts]
    for p in sorted(files):
        if p in skip or not p.is_file():
            continue
        for i, line in enumerate(p.read_text(encoding='utf-8', errors='replace').splitlines(), 1):
            for rx, why in banned:
                if rx.search(line):
                    bad.append(f'banned wording in {p.relative_to(ROOT)}:{i} — {why}')
                    print(f'DRIFT banned wording at {p.relative_to(ROOT)}:{i} — {why}')
    if not bad:
        print('ok   banned wording                 no "Trail Credit" or "outdoor ride" anywhere')
    return bad


def main():
    bible, checks, other = build_checks()
    bad = []
    for label, pattern, actual in checks + [(l, p, a) for l, _, p, a in other]:
        doc = bible if not any(l == label for l, _, _, _ in other) else \
            next(d for l, d, _, _ in other if l == label)
        m = re.search(pattern, doc)
        claimed = m.group(1).replace('×', 'x') if m else None
        good = claimed == actual.replace('×', 'x')
        print(f"{'ok  ' if good else 'DRIFT'} {label:<30} "
              f"doc={claimed or '(missing)':<10} code={actual}")
        if not good:
            bad.append(label)

    repeated_bad, repeated_n = repeated_figure_checks()
    bad += repeated_bad
    bad += paired_source_checks()
    bad += banned_name_checks()

    print()
    if bad:
        print(f'{len(bad)} check(s) failed:')
        for b in bad:
            print(f'  - {b}')
        print('\nFix the doc (and the prose around the number, not just the digit).')
        return 1
    print(f'The docs agree with the code on all {len(checks) + len(other) + repeated_n} checked figures,\nand the coach guardrail matches on both sides.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
