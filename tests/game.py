# Checks the joined game in build/Voidflight.html, at phone, tablet and computer sizes.
# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os, sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = lambda f: 'file://' + ROOT + '/build/' + f.replace(' ', '%20')
SIZES = [(1280, 720, 1, 0), (390, 844, 3, 1), (844, 390, 3, 1), (820, 1180, 2, 1), (1024, 768, 1, 0), (320, 568, 2, 1), (1920, 1080, 1, 0)]
ONLY = sys.argv[1:]  # sizes (or one width, like 390), rules, playthrough or mistakes; all of them if none is named
problems = []
def check(ok, what):
    if not ok: problems.append(what); print('  PROBLEM:', what)
def rect(g, s): return g.evaluate('s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}', s)
def inside(r, w, h): return r[0] >= 0 and r[1] >= 0 and r[2] <= w and r[3] <= h
def apart(a, b): return a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]
def same(a, b): return ImageChops.difference(Image.open(a).convert('RGB'), Image.open(b).convert('RGB')).getbbox() is None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, d, touch in [q for q in SIZES if not ONLY or 'sizes' in ONLY or str(q[0]) in ONLY]:
        print(w, h)
        def tab(f):
            g = b.new_context(offline=True, viewport={'width': w, 'height': h}, device_scale_factor=d, has_touch=bool(touch)).new_page()
            g.on('pageerror', lambda e: check(False, f'{w}: page error: {e}')); g.goto(page(f)); return g
        g = tab('Voidflight.html'); g.wait_for_selector('body[data-ready]')
        shot = lambda t, n: (t.screenshot(path=f'/tmp/{n}_{w}.png'), f'/tmp/{n}_{w}.png')[1]
        tap = lambda s: g.tap(s) if touch else g.click(s)

        # the intro and menu look exactly like the approved mockup
        old = tab('Voidflight intro.html'); old.wait_for_selector('.t', state='attached')
        for s, t in [(0, 2), (0, 8), (1, 2), (1, 6), (2, 4), (2, 9), (3, 5)]:
            for q in (g, old): q.evaluate(f'intro.seek({s},{t})')
            if s == 3: g.add_style_tag(content='#version{visibility:hidden}')
            check(same(shot(g, 'new'), shot(old, 'old')), f'{w}: scene {s} at {t} s differs from the mockup')
        g.add_style_tag(content='#version{visibility:visible!important}'); g.wait_for_timeout(50); g.screenshot(path=f'menu_{w}.png')
        v = rect(g, '#version'); check(g.inner_text('#version') == '0.4' and inside(v, w, h) and v[2] > w - 30 and v[1] < 30, f'{w}: version number {v}')

        # a tap fast forwards one scene 10 times, without speeding up anything that flashes, and can't press a menu button
        spot = rect(g, '#replay'); x, y = (spot[0] + spot[2]) / 2, (spot[1] + spot[3]) / 2
        press = lambda: g.touchscreen.tap(x, y) if touch else g.mouse.click(x, y)
        g.evaluate('intro.seek(0,1);intro.play()'); g.wait_for_timeout(300); s, t, beat, fast = g.evaluate('intro.state()'); check(not fast and abs(t - beat) < 1e-6, f'{w}: the intro is fast before a tap')
        for n in range(3):
            press(); g.wait_for_timeout(300); s, t, beat, fast = g.evaluate('intro.state()'); lead = g.evaluate('intro.scenes()[intro.state()[0]].len')
            check(s == n and fast and t - beat > 1.5 and beat < 2, f'{w}: scene {n} did not fast forward: {s}, {t}, {beat}')
            if n == 1: g.screenshot(path=f'fast_{w}.png')
            g.wait_for_function(f'intro.state()[0]=={n + 1}', timeout=(lead / 10 + 2) * 1000); check(not g.evaluate('intro.state()[3]'), f'{w}: the fast forward did not stop after scene {n}')
        for _ in range(8): press(); g.wait_for_timeout(150)
        s, t, beat, fast = g.evaluate('intro.state()'); check(s == 3 and not fast and abs(t - beat) < 1e-6, f'{w}: taps on the appearing menu did something: {s}, {t}, {beat}')
        g.evaluate('intro.seek(3,5)')

        # Survive shows the difficulty levels, and one of them opens the main screen with the player asleep
        tap('#survive'); check(inside(rect(g, '#menu'), w, h), f'{w}: the difficulty levels are cut off'); g.screenshot(path=f'levels_{w}.png')
        tap('#back'); check(g.is_visible('#replay'), f'{w}: Back did not go back'); tap('#survive'); tap('[data-level=medium]')
        g.wait_for_selector('#room', state='visible'); g.wait_for_timeout(1400); check(g.evaluate('document.getElementById("intro").hidden'), f'{w}: the intro is still there')
        label = lambda k: g.get_attribute(f'#keys [data-part={k}]', 'aria-label')
        def part(k): # taps a part in the drawing
            x, y = g.evaluate('k=>room.where(k)', k)
            g.touchscreen.tap(x, y) if touch else g.mouse.click(x, y); g.wait_for_timeout(80)
        def fits(what):
            r = rect(g, '#pop'); check(inside(r, w, h), f'{w}: {what} is cut off {r}'); g.screenshot(path=f'{what}_{w}.png')
            check(g.evaluate('(()=>{const e=document.getElementById("pop");return e.scrollWidth<=e.clientWidth})()'), f'{w}: {what} scrolls sideways')
            for q in g.query_selector_all('#pop button:visible'):
                r = q.bounding_box(); check(r['height'] >= 44, f"{w}: a button in {what} is only {r['height']} tall")
        # what can be tapped glows in turn on a touch screen, and only lights up on hover with a mouse
        starts = g.evaluate('room.glows()'); order = sorted(starts, key=starts.get); gaps = [starts[q] - starts[o] for o, q in zip(order, order[1:])]
        check(len(order) == 8 and abs(starts[order[0]] - 1.1) < 1e-6 and all(.2499 < q < .5001 for q in gaps), f'{w}: the glows start at {starts}')
        got = [round(g.evaluate('([p,t])=>room.glowOf(p,t)', [order[0], 1.1 + t]), 3) for t in (-.1, 0, .25, .5, .75, 1, 2, 5, 5.25, 5.5)]
        check(got == [0, 0, .75, 1, .25, 0, 0, 0, .75, 1], f'{w}: the first glow goes {got}')
        g.mouse.move(w / 2, 1)
        def frame(t): g.evaluate('t=>room.hold(t,0)', t); return g.evaluate('p=>{const [x,y]=room.where(p),c=document.querySelector("#room canvas"),r=c.getBoundingClientRect();return [...c.getContext("2d").getImageData((x-r.left)*c.width/r.width,(y-r.top)*c.height/r.height,1,1).data]}', 'pod')
        up = starts['pod'] + .5 + 5; lit, dark = frame(up), frame(up + .6); check((lit[0] - dark[0] > 8) == bool(touch), f'{w}: the pod glowing {lit} and not {dark}'); frame(up); g.screenshot(path=f'glow_{w}.png')
        g.evaluate('room.hold(5,0)'); g.screenshot(path=f'room_{w}.png'); g.evaluate('room.go()')
        check(label('life') == 'Life Support: Oxygen 700' and label('water') == 'Water: 24.0' and label('ship') == 'Ship Status: Time 01:11:58, Power 50', f'{w}: the start is wrong: {label("life")}, {label("water")}, {label("ship")}')
        for k in ['life', 'water', 'ship', 'food', 'aid', 'log', 'monitor']: # info only while asleep
            part(k); check(g.is_visible('#pop') and not g.query_selector('#body button.do'), f'{w}: {k} offers an action while the player is asleep'); tap('#close')

        check(g.is_hidden('#bar'), f'{w}: the next action bar shows while the player is asleep')

        # waking up
        part('pod'); fits('wake'); check(g.inner_text('#body').strip().startswith('Pod AI: Hello, Worker 232. You have been unconscious for 11.6 hours.'), f'{w}: the message is wrong'); tap('#pop'); check(g.is_hidden('#veil'), f'{w}: tapping the message did not continue')
        part('log'); fits('log'); check('01:11:58 Pod AI: Hello, Worker 232.' in g.inner_text('#body'), f'{w}: the message is not in the log'); tap('#close')

        # the next action bar: empty at first, and the displays only give information
        bar = lambda: g.inner_text('#next').split('\n')
        idle = lambda what: check(bar() == ['TAP TO SELECT NEXT ACTION'] and g.is_disabled('#go'), f'{w}: {what}: the bar says {bar()}')
        idle('at the start'); r = rect(g, '#bar'); check(inside(r, w, h) and r[2] > w - 12 and r[3] > h - 12 and rect(g, '#next')[2] == rect(g, '#go')[0] and rect(g, '#go')[2] == r[2], f'{w}: the bar is in the wrong place {r}'); g.screenshot(path=f'bar_{w}.png')
        for k in ['life', 'water', 'ship', 'pod', 'food', 'aid', 'log', 'monitor']:
            part(k); fits(k); check(len(g.query_selector_all('#pop button:visible:not(.stat)')) == 1, f'{w}: {k} still has buttons'); tap('#close')
        seen = '#actions .action:not([hidden])'
        def reveal(box, want): # scrolls a list with its arrows until the button shows
            for way in ('down', 'up'):
                while not g.is_visible(want) and g.evaluate('s=>{const e=document.querySelector(s);return !e.hidden&&e.style.visibility!="hidden"}', f'{box} .{way}'): tap(f'{box} .{way}')
            check(g.is_visible(want), f'{w}: {want} can not be reached')
        def find(group, action):
            if g.is_hidden('#choices'): tap('#next')
            reveal('#groups', f'[data-group={group}]'); tap(f'[data-group={group}]'); reveal('#actions', f'[data-action={action}]')
        def queue(group, action, *steps):
            find(group, action); tap(f'[data-action={action}]')
            if g.is_visible('#amount'):
                check(inside(rect(g, '#amount'), w, h), f'{w}: the amount pop-up is cut off')
                for q in steps: tap(f'[data-step="{q}"]')
                tap('#amount .set')
            check(g.is_hidden('#choices') and bar()[0] == 'NEXT ACTION:' and len(bar()) == 2 and g.is_enabled('#go'), f'{w}: {action} is not ready: {bar()}')
            check(g.evaluate('(()=>{const e=document.querySelector("#next .what");return e.scrollWidth<=document.querySelector("#next").clientWidth})()'), f'{w}: {bar()} is cut off')
        def do(group, action, *steps): queue(group, action, *steps); said = bar()[1]; tap('#go'); return said

        # the pop-up sits above the bar, and its two lists move one at a time
        tap('#next'); r = rect(g, '#sheet'); check(inside(r, w, h) and r[3] <= rect(g, '#bar')[1], f'{w}: the list is in the wrong place {r}'); check(not g.query_selector_all(seen), f'{w}: actions show before a group is picked')
        if h > 600 and h > w: check(r[1] >= g.evaluate('room.mon()')[3], f'{w}: the list covers the monitor')
        for group in ['rest', 'water', 'drones', 'repairs', 'beacon']:
            reveal('#groups', f'[data-group={group}]'); tap(f'[data-group={group}]'); g.screenshot(path=f'list_{group}_{w}.png')
            for q in g.query_selector_all(seen + ',#groups .group:not([hidden])'):
                q = q.bounding_box(); check(q['height'] >= 44 and q['y'] >= r[1] and q['y'] + q['height'] <= r[3] + .5, f'{w}: a button in {group} is cut off or too small')
        arrows = lambda box: g.evaluate('b=>["up","down"].map(k=>{const e=document.querySelector(b+" ."+k);return !e.hidden&&e.style.visibility!="hidden"})', box)
        shown = lambda: g.evaluate('[...document.querySelectorAll("#groups .group")].map(e=>+!e.hidden)'); reveal('#groups', '[data-group=rest]'); first = shown()
        if sum(first) < 5: # too short for all five icons
            check(arrows('#groups') == [False, True], f'{w}: arrows at the top {arrows("#groups")}'); tap('#groups .down'); check(shown() == [0] + first[:-1] and arrows('#groups')[0], f'{w}: one step went from {first} to {shown()}')
            reveal('#groups', '[data-group=beacon]'); check(arrows('#groups') == [True, False], f'{w}: arrows at the bottom {arrows("#groups")}')
        else: check(arrows('#groups') == [False, False], f'{w}: arrows on a list that fits')
        if touch: g.touchscreen.tap(3, h / 2)
        else: g.mouse.click(5, 5)
        check(g.is_hidden('#choices'), f'{w}: a tap outside did not close the list')

        if w == 320: # holding an arrow moves the list every 0.75 seconds
            tap('#next'); reveal('#groups', '[data-group=rest]'); a = rect(g, '#groups .down'); g.mouse.move((a[0] + a[2]) / 2, (a[1] + a[3]) / 2); top = lambda: shown().index(1); g.mouse.down(); got = [top()]; g.wait_for_timeout(500); got.append(top()); g.wait_for_timeout(500); got.append(top()); g.mouse.up(); g.wait_for_timeout(900); got.append(top())
            check(got == [1, 1, 2, 2], f'{w}: holding the arrow went {got}'); tap('#next')

        # what the player sets is not in the list
        names = []
        for group, ids in [('rest', ['sleep', 'rest']), ('water', ['drink', 'make_oxygen', 'recycler']), ('drones', ['send_water', 'pilot_water', 'pilot_scrap'])]:
            for q in ids: find(group, q); names.append(g.inner_text(f'[data-action={q}] .what'))
        tap('#next'); check(names == ['Sleep', 'Rest', 'Drink Water', 'Make Oxygen', 'Turn Recycler Off (1 min)', 'Send Drone for Water (1 min)', 'Pilot Drone for Water', 'Pilot Drone for Scrap'], f'{w}: the list says {names}')

        # what can't be done yet says what it needs in bold red
        find('repairs', 'panel'); need = '[data-action=panel] .need'; check(g.is_disabled('[data-action=panel]') and g.inner_text(need) == 'Needs 10 scrap', f'{w}: the repair needs nothing')
        check(g.evaluate('s=>{const c=getComputedStyle(document.querySelector(s));return [c.color,c.fontWeight]}', need) == ['rgb(255, 90, 74)', '700'], f'{w}: what is needed is not red and bold')
        find('beacon', 'send_signal'); check('Needs 20 kWh in the beacon' in g.inner_text('[data-action=send_signal]'), f'{w}: the signal needs nothing'); tap('#next')

        # every action
        check(do('water', 'recycler') == 'Turn Recycler Off (1 min)' and not g.evaluate('Play.state.recyclerOn'), f'{w}: the recycler did not turn off'); idle('after an action'); do('water', 'recycler')
        check(do('water', 'make_oxygen', 'tenths+') == 'Make 100 L Oxygen from 0.2 L Water (1 min)', f'{w}: two steps of water should make 100 L'); check(do('water', 'drink') == 'Drink 0.5 L Water (1 min)', f'{w}: drinking')
        check(label('water') == 'Water: 23.3' and label('life') == 'Life Support: Oxygen 799' and '01:12:02' in label('ship'), f'{w}: after four actions: {label("life")}, {label("water")}, {label("ship")}')
        queue('rest', 'sleep'); check(bar()[1] == 'Sleep (7 hours)' and '01:12:02' in label('ship'), f'{w}: picking an action moved the clock: {bar()}'); g.screenshot(path=f'queued_{w}.png')
        find('rest', 'rest'); tap('[data-action=rest]'); g.screenshot(path=f'amount_{w}.png'); tap('#amount .back'); check(g.is_visible('#choices') and bar()[1] == 'Sleep (7 hours)', f'{w}: Cancel changed the action'); tap('#next')
        check(do('rest', 'rest', 'hours+', 'minutes+', 'minutes-') == 'Rest (2 hours)', f'{w}: setting the time'); g.wait_for_timeout(1700); check('01:14:02' in label('ship'), f'{w}: resting 2 hours: {label("ship")}')
        do('rest', 'sleep'); g.wait_for_timeout(2300); check('01:21:02' in label('ship') and g.is_hidden('#veil'), f'{w}: sleeping 7 hours: {label("ship")}'); idle('after sleeping')

        # drones, repairs and the Distress Beacon, with the luck fixed: 0 is always a critical success
        over = lambda: g.evaluate('room.mon()')[3]
        def under(what): fits(what); check(rect(g, '#pop')[1] >= over() - 1, f'{w}: {what} covers the monitor')
        g.evaluate('Rules.random=()=>0;Play.state.power=90;Play.state.oxygen=999;0'); part('monitor'); under('drones'); check('Drones ready: 3 of 3' in g.inner_text('#body'), f'{w}: the drones are wrong'); tap('#close')
        check(do('drones', 'send_scrap') == 'Send Drone for Scrap (1 min)', f'{w}: sending'); part('monitor'); check('2 of 3' in g.inner_text('#body') and 'Looking for scrap: back in 5 hours 59 minutes' in g.inner_text('#body'), f'{w}: no drone left: ' + g.inner_text('#body')); under('launched'); tap('#close')
        do('drones', 'send_scrap'); check(do('drones', 'pilot_scrap') == 'Pilot Drone for Scrap (6 hours)', f'{w}: piloting'); g.wait_for_timeout(1700); check(g.is_visible('#pop') and 'Scrap: 30' in g.inner_text('#body') and '3 of 3' in g.inner_text('#body'), f'{w}: piloting: ' + g.inner_text('#body')); tap('#close')
        check(g.evaluate('Play.state.power') < 90, f'{w}: flights were free')
        do('repairs', 'panel'); part('ship'); under('repair'); check('patched' in g.inner_text('#body') and 'Scrap: 20' in g.inner_text('#body'), f'{w}: patching'); tap('#close'); do('repairs', 'panel'); part('ship'); check('fully repaired' in g.inner_text('#body'), f'{w}: repairing'); tap('#close')
        find('repairs', 'panel'); check(g.is_disabled('[data-action=panel]'), f'{w}: a third repair'); tap('#next')
        do('beacon', 'charge'); part('log'); under('beacon'); check('Charging' in g.inner_text('.beacon'), f'{w}: not charging'); tap('#close'); g.evaluate('Play.state.beacon=50;room.refresh()'); do('beacon', 'send_signal')
        fits('message'); check('reply should arrive in 8 hours' in g.inner_text('#body') and '20 kWh' in g.inner_text('#body'), f'{w}: no warning: ' + g.inner_text('#body')); tap('#pop')
        def hours(n): g.evaluate('()=>{const s=Play.state;s.oxygen=999;s.thirst=0;s.power=90}'); g.evaluate('n=>room.skip(n*60,false)', n); g.wait_for_timeout(300)
        hours(8); check('delayed' in g.inner_text('#body') and '60 hours' in g.inner_text('#body') and '40 kWh' in g.inner_text('#body'), f'{w}: no reply: ' + g.inner_text('#body')); fits('reply'); tap('#pop')
        hours(20); check('confirmation within 40 hours' in g.inner_text('#body'), f'{w}: no return signal: ' + g.inner_text('#body')); tap('#pop'); g.evaluate('Play.state.beacon=50;0')
        part('log'); under('confirm'); tap('#close'); do('beacon', 'send_confirmation'); check('Confirmation sent' in g.inner_text('#body'), f'{w}: not confirmed'); tap('#pop'); check(g.is_hidden('#veil'), f'{w}: a message is stuck')
        hours(40); check(g.is_visible('#over') and g.inner_text('#overTitle') == 'Rescued', f'{w}: no rescue'); g.screenshot(path=f'won_{w}.png')
        tap('#overMenu'); g.wait_for_timeout(5200); tap('#survive'); tap('[data-level=medium]'); g.wait_for_timeout(2600); part('pod'); tap('#pop')

        # the test panel
        parts = ['life', 'food', 'water', 'aid', 'log', 'ship']
        for k in parts: check(apart(rect(g, '#testOpen'), rect(g, '#bar')) and apart(rect(g, '#testOpen'), rect(g, f'#keys [data-part={k}]')), f'{w}: the Test button is on {k}')
        tap('#testOpen'); r = rect(g, '#test'); check(inside(r, w, h), f'{w}: the test panel is cut off {r}')
        for k in ['life', 'food', 'water', 'aid', 'ship']: check(apart(r, rect(g, f'#keys [data-part={k}]')), f'{w}: the test panel covers {k}')
        check(g.evaluate('(()=>{const e=document.getElementById("testRows");return e.scrollWidth<=e.clientWidth})()'), f'{w}: the test panel scrolls sideways')
        g.fill('#test_oxygen', '41.9'); g.fill('#test_water', '150'); g.press('#test_water', 'Tab'); check(g.input_value('#test_water') == '99.9', f'{w}: water above its max became ' + g.input_value('#test_water'))
        tap('[aria-label="Lower Day"]'); tap('[aria-label="Raise Day"]'); g.fill('#test_hour', '39'); g.fill('#test_minute', '59'); g.fill('#test_thirst', '3600'); g.fill('#test_power', '999'); g.press('#test_power', 'Tab')
        check(label('life') == 'Life Support: Oxygen 41, Critically Dehydrated' and label('ship') == 'Ship Status: Time 02:39:59, Power 999', f'{w}: numbers did not follow the test panel: {label("life")}, {label("ship")}')
        g.fill('#test_oxygen', '999'); g.evaluate('room.hold(5,0)'); g.screenshot(path=f'panel_{w}.png'); g.evaluate('room.go()')
        tap('#testReset'); check(label('water') == 'Water: 24.0' and '01:11:58' in label('ship'), f'{w}: Reset did not work'); g.fill('#test_oxygen', '1'); g.fill('#test_water', '0'); tap('#testClose'); check(g.is_hidden('#test'), f'{w}: the test panel did not close')

        # losing, and back to the menu for another game
        do('rest', 'rest'); g.wait_for_timeout(1900); check(g.is_visible('#over') and 'ran out of oxygen' in g.inner_text('#overWhy'), f'{w}: no Game Over'); g.screenshot(path=f'over_{w}.png')
        tap('#overMenu'); g.wait_for_timeout(5200); check(g.is_visible('#survive') and g.is_hidden('#room'), f'{w}: the menu did not come back'); tap('#survive'); tap('[data-level=brutal]'); g.wait_for_timeout(2600)
        check(g.evaluate('room.glows()') != starts, f'{w}: the second game glows in the same order')
        check(label('water') == 'Water: 6.0' and label('life') == 'Life Support: Oxygen 500' and g.evaluate('Play.log.length') == 0 and not g.evaluate('Play.state.awake'), f'{w}: the second game did not start fresh')
        g.context.close(); old.context.close()

    if not ONLY or 'rules' in ONLY:
        # the rules, against examples worked out by hand
        print('rules'); g = b.new_page(); g.goto(page('Voidflight.html')); g.wait_for_selector('body[data-ready]')
        g.evaluate('data=>{}', 0); g.evaluate('window.DATA=GameData.parse(PACKED.data).data')
        def game(level, js, **start): return g.evaluate('([level,start,js])=>{const d=DATA,s=Object.assign(Rules.begin(d,level),start),notes=[],note=(id,v)=>notes.push([id,v&&v.label,s.time]);return new Function("d","s","note","notes",js)(d,s,note,notes)}', [level, start, js])
        def equal(got, want, what): check(got == want, f'{what}: got {got}, expected {want}'); print('  ', what, '->', got)
        equal(game('easy', 'Rules.pass(d,s,4,true);const a=s.oxygen;Rules.pass(d,s,40,true);return [a,s.oxygen]', oxygen=500), [499.9, 498.9], 'easy, asleep, 500 L, after 4 and 44 minutes')
        for level, lost in [('easy', 99), ('medium', 297), ('hard', 495), ('brutal', 693)]:
            equal(game(level, 'const p=s.power;for(const [m,a] of [[780,false],[420,true],[780,false],[420,true]])Rules.pass(d,s,m,a);return [999-s.oxygen,Math.round((500+5-s.power)*1000)/1000]', oxygen=999, power=500), [lost, 9.9], f'{level}: oxygen lost and power used by the recycler in a planet day with 14 hours of sleep')
        equal(game('easy', 's.recyclerOn=false;Rules.pass(d,s,60,false);return [s.oxygen,Math.round(s.power*1e6)/1e6]', power=0), [770, 0.25], 'an hour awake in daylight with the recycler off')
        equal(game('easy', 'Rules.pass(d,s,60,false);return [s.oxygen,notes.length]', power=0, time=32 * 60), [770, 0], 'an hour at night without power')
        equal(game('easy', 's.recyclerOn=false;Rules.pass(d,s,10,false,note);return [s.dead,s.time-718,notes]', oxygen=2), ['oxygen', 6, [['thirst', 'Thirsty', 720], ['oxygen_out', None, 721]]], 'the last 2 L: the display reaches 0 after 3 minutes, and death comes 3 minutes later')
        equal(game('easy', 's.recyclerOn=false;Rules.pass(d,s,5,false);Rules.addWater(d,s,1);return [s.dead,s.airless,s.oxygen]', oxygen=2), [None, 0, 49.5], 'adding water 2 minutes after the oxygen ran out')
        equal(game('easy', 'Rules.pass(d,s,4320-718-1,false);const a=s.dead;Rules.pass(d,s,1,false);return [a,s.dead,s.thirst]', oxygen=999), [None, 'thirst', 4320], 'death by thirst at 72 hours')
        equal(game('easy', 'return [0,359,360,719,720,1440,2160,2880,3600,4319].map(n=>{s.thirst=n;return Rules.thirstLabel(d,s).name})'), ['Well Hydrated', 'Well Hydrated', '', '', 'Thirsty', 'Very Thirsty', 'Dehydrated', 'Severely Dehydrated', 'Critically Dehydrated', 'Critically Dehydrated'], 'thirst labels')
        equal(game('easy', 'Rules.drink(d,s,1);const a=[s.thirst,s.water];Rules.drink(d,s,20);return [...a,s.thirst,s.water]'), [671, 47.9, 1, 45.9], 'drinking 0.1 L, then 2 L with the excess lost')
        equal(game('easy', 'return [s.time,718+27*60+2,40*60*2-1].map(t=>[Rules.clockText(d,t),Rules.daylight(d,t)])'), [['01:11:58', True], ['01:39:00', False], ['02:39:59', False]], 'the clock and daylight')
        equal(game('easy', 'return [0,1,60,61,125].map(Rules.span)'), ['0 minutes', '1 minute', '1 hour', '1 hour 1 minute', '2 hours 5 minutes'], 'time in words')
        # how long a careful player lasts: drinks when Thirsty, adds water when oxygen is low, sleeps 7 hours in every 20
        for level in ['easy', 'medium', 'hard', 'brutal']:
            print('  ', level, 'lasts', game(level, 'let n=0;while(!s.dead){while(s.thirst>=720&&s.water>=.1)Rules.drink(d,s,1);if(s.oxygen<50&&Rules.mostAdd(d,s)>0)Rules.addWater(d,s,1);Rules.pass(d,s,10,(s.time-718)%1200>=780)}return ((s.time-718)/2400).toFixed(1)+" planet days, then dies of "+s.dead'))

        # drones, repairs and the beacon
        equal(game('easy', 'const old=Rules.random,out=[];for(const [q,t] of [[.049,1],[.05,1],[.149,1],[.15,1],[.349,1],[.35,1],[.12,2.5],[.37,2.5],[.87,2.5],[.88,2.5]]){Rules.random=()=>q;out.push(Rules.find(d,t))}Rules.random=old;return out'), [10, 5, 5, 1, 1, 0, 10, 5, 1, 0], 'what flights find, alone and piloted for 6 hours')
        equal(game('easy', 'const old=Rules.random;Rules.random=()=>0;Rules.launch(d,s,"water",note);Rules.pass(d,s,358,false);const a=[s.water,Rules.ready(s)];Rules.pass(d,s,1,false);Rules.random=old;return [...a,s.water,Rules.ready(s)]'), [48, 3, 58, 4], 'a drone is back after exactly 6 hours')
        equal(game('easy', 'return [0,1,2].map(n=>{s.panel=n;s.power=0;s.recyclerOn=false;s.time=720;Rules.pass(d,s,60,false);return Math.round(s.power*1e6)/1e6})'), [.25, 1, 2], 'an hour of sun on a damaged, patched and repaired panel')
        equal(game('easy', 's.recyclerOn=false;s.charging=true;Rules.pass(d,s,600,false);const a=Rules.canSend(d,s);Rules.pass(d,s,1500,false);return [a,s.beacon]', oxygen=999, thirst=0), [True, 50], 'charging: 20 kWh after 10 hours, and never above 50')
        run = lambda pre, js: 's.recyclerOn=false;const live=m=>{for(let i=0;i<m;i++){s.oxygen=900;s.thirst=0;Rules.pass(d,s,1,false,note)}};s.beacon=50;const t=s.time;Rules.send(d,s,note);' + pre + js + ';return [notes.map(n=>[n[0],n[2]-t]),s.signal,s.won]'
        equal(game('easy', run('', 's.beacon=19;live(480)')), [[['sent', 0], ['missed_reply', 480]], 'none', False], 'a reply without the charge is missed')
        equal(game('easy', run('live(480);', 's.beacon=39;live(1200)')), [[['sent', 0], ['reply', 480], ['missed_return', 1680]], 'none', False], 'a return signal without the charge is missed')
        equal(game('easy', run('live(480);s.beacon=40;', 'live(3700)')), [[['sent', 0], ['reply', 480], ['returned', 1680], ['late', 4080]], 'none', False], 'no confirmation in 60 hours')
        equal(game('easy', run('live(480);s.beacon=40;live(1200);s.beacon=40;', 'Rules.confirm(d,s,note);live(3700)')), [[['sent', 0], ['reply', 480], ['returned', 1680], ['confirmed', 1681]], 'confirmed', True], 'the whole rescue')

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
            ('stats.csv', 'Oxygen,999', 'Oxygen,lots', 2), ('stats.csv', 'power,', 'pwoer,', 5), ('stats.csv', 'id,name', 'id;name', 1), ('stats.csv', 'Water,99.9', 'Water,', 4), ('stats.csv', 'Thirst,4319', '"Thirst,4319', 3), ('stats.csv', 'power,Power', 'water,Power', 5),
            ('difficulty.csv', 'Easy,800', 'Easy,8000', 2), ('difficulty.csv', 'hard,', 'harsh,', 4), ('thirst.csv', 'Thirsty,720', 'Thirsty,300', 4), ('thirst.csv', 'Hydrated,0', 'Hydrated,5', 2), ('rules.csv', 'oxygen_awake,2', 'oxygen_awake,0', 5), ('rules.csv', 'start_hour,11', 'start_hour,40', 3), ('rules.csv', 'action_minutes,1', 'action_minutes,1.5', 14),
            ('timing.csv', '0.4', '0,4', 3), ('timing.csv', '1.1', '0', 5), ('timing.csv', 'forward,10', 'forward,0', 8), ('timing.csv', 'glow_out,0.5', 'glow_out,0', 10), ('timing.csv', 'max,0.5', 'max,0.05', 13), ('text.yaml', 'I slept for {time}.', 'Warning: slept', 12), ('text.yaml', 'for {time}', 'for {tme}', 12), ('text.yaml', 'sleep: Sleep', 'slep: Sleep', 89), ('text.yaml', 'parts:', 'prts:', 44),
            ('intro.yaml', 'starts: 3.7', 'starts: soon', 15), ('intro.yaml', '    starts: 5.6', '\tstarts: 5.6', 21), ('intro.yaml', 'starts: 5.6', 'starts: 1', 21), ('intro.yaml', 'planet:', 'plant:', 17), ('intro.yaml', 'A catastrophic', 'Alert: A catastrophic', 7), ('intro.yaml', 'starts: 1.2', 'start: 1.2', 13)]:
            got = broken(f, a, z); ok = any(e['file'] == f and e['line'] == line for e in got); check(ok, f'{f} line {line} was not named: {got}'); print('  ', f, z.strip(), '->', '; '.join(f"{e['file']} line {e['line']}: {e['what']}" for e in got))
        # and what the player sees
        html = open(ROOT + '/build/Voidflight.html', encoding='utf-8').read(); assert html.count('Oxygen,999') == 1
        open(ROOT + '/build/broken.html', 'w', encoding='utf-8').write(html.replace('Oxygen,999', 'Oxygen,lots').replace('starts: 3.7', 'starts: soon'))
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto(page('broken.html')); g.wait_for_selector('#errors', state='visible'); check('data/stats.csv, line 2' in g.inner_text('#errors') and 'data/intro.yaml, line 15' in g.inner_text('#errors'), 'the error page is wrong'); g.screenshot(path='errors.png')
print('PROBLEMS:' if problems else 'No problems.', *problems, sep='\n  ' if problems else ' ')
sys.exit(bool(problems))
