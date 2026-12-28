# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');o=Image.new('RGB',(1900,1250));y=0
    for w,h,d in [(844,390,3),(2560,1080,1),(820,1180,2),(360,640,3)]:
        g=b.new_context(offline=True,viewport={'width':w,'height':h},device_scale_factor=d).new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('file://'+ROOT+'/build/Voidflight%20intro.html');g.wait_for_selector('.t',state='attached');x=0
        for s,t in [(0,8.5),(1,6),(2,9)]:
            g.evaluate(f'intro.seek({s},{t})');g.screenshot(path='/tmp/a.png');i=Image.open('/tmp/a.png').convert('RGB');i=i.resize((int(w*300/h),300));o.paste(i,(x,y));x+=i.width+5
            print(w,s,g.evaluate(f'intro.scenes[{s}].blocks.map(b=>b.times)'),round(g.evaluate(f'intro.scenes[{s}].len'),2),g.evaluate('[...document.querySelectorAll(".t")].every(e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})'))
        y+=305
    g.evaluate('intro.seek(3,5)');g.click('#replay');g.evaluate('intro.play()');g.wait_for_timeout(39500);print('playthrough',g.evaluate('intro.state()'))
    o.save('sizes.png')
