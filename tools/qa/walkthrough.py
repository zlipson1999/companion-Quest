"""Play an exported web build using a separate, local Sunkist practice save.

Run python3 tools/qa/walkthrough.py /path/to/web-export after installing
Playwright and its Chromium browser. Optional CQ_CHROMIUM selects a binary.
Screenshots and generated practice states stay in a temporary directory.
"""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import threading
import time

from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

ROOT = Path(__file__).resolve().parents[2]
KEY = 'companionquest:sunkist:save:v1'


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass  # Browser closed while loading an offscreen resource.


class Run:
    def __init__(self, browser, url, work):
        self.browser, self.url, self.work = browser, url, work
        self.errors = []
        self.page = None

    def start(self, sample=None):
        if self.page:
            self.page.close()
        p = self.page = self.browser.new_page(
            viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        p.on('pageerror', lambda err: self.errors.append(str(err)))
        p.on('response', lambda r: self.errors.append(r.url) if r.status >= 400 else None)
        p.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        if sample:
            raw = (self.work / (sample + '.json')).read_text()
            assert json.loads(raw)['meta']['practice']
            p.add_init_script(f"if(!localStorage.getItem('{KEY}'))"
                              f"localStorage.setItem('{KEY}',{json.dumps(raw)})")
        p.goto(self.url)
        p.get_by_role('button').first.wait_for(timeout=20000)
        if sample:
            self.click('Continue$')
            self.wait(430)

    def save(self):
        return json.loads(self.page.evaluate("k=>localStorage.getItem(k)||'{}'", KEY))

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def shot(self, name):
        self.page.screenshot(path=str(self.work / (name + '.png')))

    def button(self, name):
        return self.page.get_by_role('button', name=re.compile('^' + name, re.I)).first

    def labels(self):
        return self.page.get_by_role('button').evaluate_all(
            r'es=>es.map(e=>e.ariaLabel||e.innerText.split("\n")[0])')

    def click(self, *names):
        for name in names:
            self.button(name).click(timeout=15000)
            self.wait(145)

    def talk(self):
        # A short result line sometimes dismisses itself between two frames.
        for label in ('Continue', 'Show full text'):
            if label in self.labels():
                try:
                    self.button(label+'$').click(timeout=650)
                except PlaywrightTimeout:
                    if label in self.labels():
                        raise
                self.wait(110)
                return True
        return False

    def advance(self, end, seconds=150):
        until = time.monotonic() + seconds
        while time.monotonic() < until:
            options = self.labels()
            if end in options:
                return
            if self.talk():
                continue
            action = next((a for a in ('Try move', 'Push-Up Press') if a in options), None)
            if action:
                self.click(action)
            else:
                self.wait(125)
        raise RuntimeError(f'Could not reach {end}: {self.labels()}')

    def walk(self, steps):
        for step in steps:
            self.page.keyboard.press('Arrow' + dict(l='Left', r='Right', u='Up', d='Down')[step])
            self.wait(155)
        self.wait(450)

    def prepare(self):
        self.start()
        self.click('Play from')
        while self.talk():
            pass
        self.click('Man', 'Turn preview', 'Grove Green', 'This Is My Character')
        self.wait(500)
        self.shot('bedroom')
        self.walk('uuuuurrr')
        self.shot('downstairs')
        self.walk('dddddddddddddlld')
        self.walk('rrrrrrrrrrru')
        self.shot('gym')
        self.walk('uulul')
        self.advance('This Is My Companion')
        self.click('Sproutle', 'This Is My Companion')
        self.advance('Leave home')
        self.shot('morning')
        self.click('Leave home')
        self.advance('Find a place in town')
        self.wait(1100)
        self.shot('outside')
        (self.work / 'outside.json').write_text(json.dumps(self.save()))
        subprocess.run(['node', '--import', './tools/register-esm.mjs', 'tools/test_finish.mjs'],
                       cwd=ROOT, env=dict(os.environ, CQ_PRACTICE_FIXTURES=str(self.work)), check=True)
        self.stops()
        self.click('Maple Trail', 'Explore farther')
        self.button('Abandoned camp').wait_for(timeout=9000)
        self.click('Abandoned camp', 'Repair the', 'Resume trail', 'Explore farther')
        self.click('Fishing pool', 'Cast line', 'Follow ripple', 'Follow ripple', 'Reel in')
        self.page.get_by_text(re.compile('You caught a')).first.wait_for(timeout=5000)
        self.shot('catch')
        print('PASS opening, gym loss, tours, camp and fishing', flush=True)

    def stops(self):
        if 'Open menu' in self.labels():
            self.click('Open menu', 'Town stops')
        self.button('Save this stop').wait_for(timeout=10000)

    def fight(self, name, won):
        until = time.monotonic() + 110
        turns = 0
        assert not won(self.save()), name + ' started already won'
        while time.monotonic() < until:
            if won(self.save()):
                assert turns > 0
                print('PASS', name, turns, 'turns', flush=True)
                return
            labels = self.labels()
            if 'Done' in labels:
                self.click('Done$')
            elif 'Rotate' in labels or 'Pace · Full' in labels or 'Flee' in labels:
                if 'Your next move' not in self.page.locator('body').inner_text():
                    self.wait(100)
                    continue
                if not turns:
                    self.shot('battle-' + name)
                moves = [m for m in labels[:4] if m and not re.search(
                    'plank|hold|wall sit|tree pose|balance|pace|backpack|rotate|flee|swap', m, re.I)]
                assert moves, labels
                self.click(re.escape(moves[0]) + '$')
                turns += 1
            elif not self.talk():
                self.wait(110)
        raise RuntimeError(f'No win for {name}: {self.labels()}')

    def route(self, route):
        key = route['id']
        name = re.escape(route['name']) + ' ·'
        self.start('start-' + key)
        self.stops()
        self.click(name, 'Explore farther')
        self.button('Abandoned camp').wait_for(timeout=8000)
        self.wait(350)
        self.shot('camp-' + key)
        title = self.page.get_by_text(route['name'], exact=True).first
        for width in (320, 390, 1366):
            self.page.set_viewport_size({'width': width, 'height': 844 if width < 400 else 768})
            self.wait(300)
            assert title.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1'), (key, width)
        self.start('challenge-' + key)
        self.stops()
        self.click(name, 'Challenge the')
        self.fight(key, lambda s: s['trails']['progress'][key]['pin'])

    def junctions(self, town):
        key = town['id']
        self.start('town-' + key)
        if town['tier']:
            self.stops()
            self.click('Explore ' + town['name'])
        self.click('Find a place', 'Trail junction' if town['tier'] else 'Trail Gate')
        self.click('Enter trail junction' if town['tier'] else 'Go to trails')
        self.wait(600)
        self.shot('entry-' + key)
        self.click('Find a place', 'Trail board', 'Choose a trail')
        self.wait(300)
        self.shot('board-' + key)
        options = self.labels()
        for route in town['routes']:
            assert any(v.startswith(route['name'] + ' ·') for v in options), options
        self.click(re.escape(next(v for v in options if '· Locked' in v)))
        assert 'Gate closed' in self.page.locator('body').inner_text()
        self.click('Compare all trails', re.escape(next(v for v in options if '· Open' in v)), 'Enter ')
        self.button('Explore farther').wait_for(timeout=8000)
        print('PASS', town['name'], 'through board to first local trail', flush=True)

    def story(self, town):
        name = 'story-' + town['id']
        self.start(name)
        self.stops()
        self.click('The Missing Chorus', 'Challenge ')
        self.fight(name, lambda s: s['meta'].get('chorus', {}).get('step', 0) > town['tier'])

    def rooms(self, town):
        if not town['rooms']:
            return
        self.start('town-' + town['id'])
        self.stops()
        self.click('Explore ' + town['name'])
        for label in town['rooms']:
            self.click('Find a place', re.escape(label), 'Enter ' + re.escape(label))
            self.wait(450)
            self.shot('room-' + town['id'] + '-' + label)
            self.click('Find a station', 'Outside', 'Go outside')
            self.wait(500)
            print('PASS', town['name'], label, flush=True)

    def seals(self):
        for town, place, host in [('pinecross', 'Pine Ranger Lodge', 'Ranger Jules'),
                                  ('alder', 'Harbor Gym', 'Captain Lio')]:
            self.start('town-' + town)
            self.stops()
            self.click('Explore ', 'Find a place', place, 'Enter ' + place)
            self.click('Find a station', host, host, 'Challenge ' + host)
            self.fight('seal-' + town, lambda s: s['meta'].get('seals', {}).get(town))

    def league_desk(self):
        self.click('Find a station', 'See the League', 'See the League')

    def league(self):
        for index, stage in enumerate(('mid', 'final')):
            self.start('rematch-' + stage)
            self.stops()
            self.click('Town Hall')
            self.league_desk()
            self.click('Begin gym match')
            self.fight('rowan-' + stage, lambda s: s['meta'].get('rowanWins', 0) > index)
        self.start('league')
        self.click('Find a place', 'League Hall', 'Enter League Hall')
        assert 'See the League on the right' in self.page.locator('body').inner_text()
        self.league_desk()
        for index, trainer in enumerate(('Beck', 'Nia', 'Finch', 'Rowan')):
            self.advance('Challenge ' + trainer, 25)
            self.click('Challenge ' + trainer)
            self.fight('league-' + trainer, lambda s: s['meta'].get('hallWins', 0) > index)
        self.advance('Back', 25)
        assert 'Every name is carved' in self.page.locator('body').inner_text()
        self.shot('champions')
        self.click('Back')
        self.page.reload()
        self.click('Continue$')
        self.wait(700)
        assert self.save()['meta']['hallWins'] == 4
        print('PASS champions after reload')

    def home(self):
        self.start('return')
        self.stops()
        self.click('Call a taxi', 'Go home', 'Ride to Alder')
        for dest, action in [('Windrise Steps', 'Back to Windrise'), ('Mirror Lake', 'Back to Mirror'),
                             ('Lantern Hollow', 'Back to Lantern'), ('South Tunnel', 'Back to South'),
                             ('Sunkist Lane', 'Go outside')]:
            for _ in range(10):
                self.click('Find a station', dest)
                until = time.monotonic() + 15
                while time.monotonic() < until:
                    if self.button(action).is_visible():
                        break
                    if 'Flee' in self.labels():
                        self.click('Flee')
                        self.advance('Find a station', 15)
                        break
                    if not self.talk():
                        self.wait(135)
                if self.button(action).is_visible():
                    self.shot('crossing-' + dest)
                    self.click(action)
                    self.wait(800)
                    break
            else:
                raise RuntimeError('Stalled before ' + dest)
        trip = self.save()['meta']['travel']
        assert trip['town'] == 'sunkist' and trip['saved']['town'] == 'ringhaven'
        print('PASS cave crossing and return point')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('web', type=Path)
    parser.add_argument('--fixtures', type=Path, help='Reuse the practice directory from a previous run')
    parser.add_argument('--suite', choices=['all', 'opening', 'routes', 'junctions', 'story', 'rooms', 'seals', 'league', 'home'], default='all')
    parser.add_argument('--shards', type=int, default=1)
    parser.add_argument('--shard', type=int, default=0)
    args = parser.parse_args()
    if args.fixtures and args.suite == 'opening':
        parser.error('Start the opening without --fixtures so it gets a fresh save.')
    assert (args.web / 'index.html').is_file()
    assert 0 <= args.shard < args.shards
    work = args.fixtures or Path(tempfile.mkdtemp(prefix='cq-practice-'))
    print('Practice folder', work, flush=True)
    handler = functools.partial(Handler, directory=str(args.web.resolve()))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CQ_CHROMIUM'))
        run = Run(browser, f'http://127.0.0.1:{server.server_port}/?sunkist=1', work)
        try:
            if not args.fixtures:
                run.prepare()
            towns = json.loads((work / 'manifest.json').read_text())
            if args.suite in ('all', 'routes'):
                routes = [r for t in towns for r in t['routes']]
                for route in routes[args.shard::args.shards]:
                    run.route(route)
            for suite in ('junctions', 'story', 'rooms'):
                if args.suite in ('all', suite):
                    for town in towns[args.shard::args.shards]:
                        getattr(run, suite)(town)
            for suite in ('seals', 'league', 'home'):
                if args.suite in ('all', suite) and args.shard == 0:
                    getattr(run, suite)()
            assert not run.errors, run.errors
        except Exception:
            if run.page:
                run.shot('failure-' + args.suite + str(args.shard))
                print(run.labels(), run.errors)
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
