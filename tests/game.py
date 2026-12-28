# Checks the joined game in build/Voidflight.html, at phone, tablet and computer sizes.
# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = lambda f: 'file://' + ROOT + '/build/' + f.replace(' ', '%20')
SIZES = [(1280, 720, 1, 0), (390, 844, 3, 1), (844, 390, 3, 1), (820, 1180, 2, 1), (1024, 768, 1, 0), (320, 568, 2, 1), (1920, 1080, 1, 0)]
ONLY = sys.argv[1:]  # sizes, playthrough or mistakes; all three if none is named
problems = []
def check(ok, what):
    if not ok: problems.append(what); print('  PROBLEM:', what)
def rect(g, s): return g.evaluate('s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}', s)
def inside(r, w, h): return r[0] >= 0 and r[1] >= 0 and r[2] <= w and r[3] <= h
def apart(a, b): return a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]
def same(a, b): return ImageChops.difference(Image.open(a).convert('RGB'), Image.open(b).convert('RGB')).getbbox() is None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, d, touch in SIZES if not ONLY or 'sizes' in ONLY else []:
        print(w, h)
        def tab(f):
            g = b.new_context(offline=True, viewport={'width': w, 'height': h}, device_scale_factor=d, has_touch=bool(touch)).new_page()
            g.on('pageerror', lambda e: check(False, f'{w}: page error: {e}')); g.goto(page(f)); return g
        g = tab('Voidflight.html'); g.wait_for_selector('body[data-ready]')
        shot = lambda t, n: (t.screenshot(path=f'/tmp/{n}.png'), f'/tmp/{n}.png')[1]
        tap = lambda s: g.tap(s) if touch else g.click(s)

        # the intro and menu look exactly like the approved mockup
        old = tab('Voidflight intro.html'); old.wait_for_selector('.t', state='attached')
        for s, t in [(0, 2), (0, 8), (1, 2), (1, 6), (2, 4), (2, 9), (3, 5)]:
            for q in (g, old): q.evaluate(f'intro.seek({s},{t})')
            if s == 3: g.add_style_tag(content='#version{visibility:hidden}')
            check(same(shot(g, 'new'), shot(old, 'old')), f'{w}: scene {s} at {t} s differs from the mockup')
        g.add_style_tag(content='#version{visibility:visible!important}'); g.wait_for_timeout(50); g.screenshot(path=f'menu_{w}.png')
        v = rect(g, '#version'); check(g.inner_text('#version') == '0.1' and inside(v, w, h) and v[2] > w - 30 and v[1] < 30, f'{w}: version number {v}')

        # Survive opens the main screen, which looks exactly like the approved mockup
        tap('#survive'); g.wait_for_selector('#room', state='visible'); g.wait_for_timeout(1300)
        check(g.evaluate('document.getElementById("intro").hidden'), f'{w}: the intro is still there')
        old = tab('Voidflight main screen mockup.html'); old.wait_for_selector('body[data-ready]')
        g.mouse.move(w / 2, 1); old.mouse.move(w / 2, 1)
        for q in (g, old): q.evaluate('room.hold(5,0)')
        g.screenshot(path=f'room_{w}.png')
        g.evaluate('document.getElementById("testOpen").hidden=true'); check(same(shot(g, 'new'), shot(old, 'old')), f'{w}: the main screen differs from the mockup'); g.evaluate('document.getElementById("testOpen").hidden=false')

        # the test panel
        parts = ['life', 'food', 'water', 'aid', 'log', 'ship']
        for k in parts: check(apart(rect(g, '#testOpen'), rect(g, f'#keys [data-part={k}]')), f'{w}: the Test button is on {k}')
        tap('#testOpen'); r = rect(g, '#test'); check(inside(r, w, h), f'{w}: the test panel is cut off {r}')
        for k in ['life', 'food', 'water', 'aid', 'ship']: check(apart(r, rect(g, f'#keys [data-part={k}]')), f'{w}: the test panel covers {k}')
        check(g.evaluate('(()=>{const e=document.getElementById("testRows");return e.scrollWidth<=e.clientWidth})()'), f'{w}: the test panel scrolls sideways')
        g.fill('#test_health', '41.9'); g.fill('#test_food', '150'); g.press('#test_food', 'Tab')
        check(g.input_value('#test_food') == '99', f'{w}: food above its max became ' + g.input_value('#test_food'))
        tap('[aria-label="Raise Water"]'); tap('[aria-label="Lower First Aid"]')
        label = lambda k: g.get_attribute(f'#keys [data-part={k}]', 'aria-label')
        check('Health 41,' in label('life') and label('food') == 'Food: 99' and label('water') == 'Water: 10' and label('aid') == 'First Aid: 1', f'{w}: numbers did not follow the test panel')
        for k in ['health', 'oxygen', 'hunger', 'thirst', 'energy', 'exhaustion', 'fuel', 'hull']: g.fill('#test_' + k, '100')
        g.fill('#test_day', '999'); g.evaluate('room.hold(5,0)'); g.screenshot(path=f'panel_{w}.png')
        tap('#testClose'); check(g.evaluate('document.getElementById("test").hidden'), f'{w}: the test panel did not close')
        life = rect(g, '#keys [data-part=life]'); x, y = (life[0] + life[2]) / 2, (life[1] + life[3]) / 2
        g.touchscreen.tap(x, y) if touch else g.mouse.click(x, y)
        g.wait_for_timeout(80); check(g.inner_text('#name') == 'Life Support', f'{w}: life support did not open'); g.screenshot(path=f'life_{w}.png')
        for i in range(6): check(g.evaluate('i=>{const s=document.querySelectorAll(".stat")[i],r=s.getBoundingClientRect(),n=s.querySelector(".n").getBoundingClientRect();return n.left>=r.left&&n.right<=r.right}', i), f'{w}: a big number does not fit')
        tap('#close'); tap('#testOpen'); tap('#testReset'); check(label('food') == 'Food: 12' and 'Day 1,' in label('ship'), f'{w}: Reset did not work')
        g.context.close(); old.context.close()

    if not ONLY or 'playthrough' in ONLY:
        # the intro plays by itself and stops on the menu; Replay starts it again
        print('playing the whole intro'); g = b.new_page(viewport={'width': 640, 'height': 360}); g.goto(page('Voidflight.html')); g.wait_for_selector('body[data-ready]')
        g.wait_for_timeout(41000); check(g.evaluate('intro.state()[0]') == 3, 'the intro did not reach the menu'); g.click('#replay'); check(g.evaluate('intro.state()[0]') == 0, 'Replay did not restart the intro')

    if not ONLY or 'mistakes' in ONLY:
        # mistakes in the data files: what is changed, then the file and line it should name
        print('mistakes in the data files'); g = b.new_page(); g.goto(page('Voidflight.html')); g.wait_for_selector('body[data-ready]'); real = g.evaluate('PACKED.data')
        def broken(f, a, z):
            assert real[f].count(a) >= 1, a; return g.evaluate('s=>GameData.parse(s).errors', {**real, f: real[f].replace(a, z, 1)})
        check(g.evaluate('s=>GameData.parse(s).errors', real) == [], 'the real files have mistakes')
        for f, a, z, line in [
            ('stats.csv', 'Health,84', 'Health,lots', 2), ('stats.csv', 'Food,12', 'Food,120', 8), ('stats.csv', 'fuel,', 'fool,', 12), ('stats.csv', 'id,name', 'id;name', 1), ('stats.csv', 'Energy,72', 'Energy,', 6),
            ('stats.csv', 'Hunger,61', '"Hunger,61', 4), ('stats.csv', 'oxygen,Oxygen', 'health,Oxygen', 3), ('stats.csv', 'First Aid', 'First, Aid', 10), ('timing.csv', '0.4', '0,4', 3), ('timing.csv', '1.1', '0', 5),
            ('log.yaml', 'I used a med kit.', 'Warning: hull', 6), ('log.yaml', 'I became Hungry.', '12', 7), ('log.yaml', 'messages:', 'mesages:', 1), ('intro.yaml', 'starts: 3.7', 'starts: soon', 15), ('intro.yaml', '    starts: 5.6', '\tstarts: 5.6', 21),
            ('intro.yaml', 'starts: 5.6', 'starts: 1', 21), ('intro.yaml', 'planet:', 'plant:', 17), ('intro.yaml', 'A catastrophic', 'Alert: A catastrophic', 7), ('intro.yaml', 'starts: 1.2', 'start: 1.2', 13)]:
            got = broken(f, a, z); ok = any(e['file'] == f and e['line'] == line for e in got); check(ok, f'{f} line {line} was not named: {got}'); print('  ', f, z.strip(), '->', '; '.join(f"{e['file']} line {e['line']}: {e['what']}" for e in got))
        # and what the player sees
        html = open(ROOT + '/build/Voidflight.html', encoding='utf-8').read(); assert html.count('Health,84') == 1
        open(ROOT + '/build/broken.html', 'w', encoding='utf-8').write(html.replace('Health,84', 'Health,lots').replace('starts: 3.7', 'starts: soon'))
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto(page('broken.html')); g.wait_for_selector('#errors', state='visible'); check('data/stats.csv, line 2' in g.inner_text('#errors') and 'data/intro.yaml, line 15' in g.inner_text('#errors'), 'the error page is wrong'); g.screenshot(path='errors.png')
print('PROBLEMS:' if problems else 'No problems.', *problems, sep='\n  ' if problems else ' ')
sys.exit(bool(problems))
