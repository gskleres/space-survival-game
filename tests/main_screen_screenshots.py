# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys,threading,http.server
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=ROOT+'/mockups/main-screen',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for n,w,h,d in [('rd',1280,720,1),('rp',390,844,3)]:
        g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d);g.on('pageerror',lambda e:print('ERR',e));g.goto(f'http://127.0.0.1:{sv.server_port}/');g.wait_for_selector('body[data-ready]')
        for k,(t,l,ld) in enumerate([(5,0,0),(6,1,1),(7,0,1),(8,0,.55)]):
            g.evaluate(f'room.lid({ld})');g.evaluate(f'room.hold({t},{l},null)');g.screenshot(path=f'/tmp/{n}{k}.png')
        print(n,'things in front of the monitor:',g.evaluate('room.gaps()'),g.evaluate('(()=>{const a=performance.now();for(let i=0;i<20;i++)room.hold(i,0);return (performance.now()-a)/20})()'))
    o=Image.new('RGB',(1280,1450));a=[Image.open(f'/tmp/rd{k}.png').convert('RGB') for k in range(4)];o.paste(a[0],(0,0));o.paste(a[1].resize((640,360)),(0,725));o.paste(a[2].resize((640,360)),(640,725));o.paste(a[3].crop((0,420,640,720)),(0,1090));o.paste(a[2].crop((0,420,640,720)),(640,1090));o.save('z.png')
    a=[Image.open(f'/tmp/rp{k}.png').convert('RGB').resize((600,1298)) for k in range(3)];o=Image.new('RGB',(1810,1298))
    for k in range(3):o.paste(a[k],(k*605,0))
    o.paste(Image.open('/tmp/rp2.png').convert('RGB').crop((0,1550,1170,2200)).resize((1170,650)),(0,640));o.save('z2.png')
