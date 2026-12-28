# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='site')
H.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=ROOT+'/mockups/intro',**k)
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=sv.serve_forever,daemon=True).start()
from PIL import Image
shots=[(int(a.split(':')[0]),[float(x) for x in a.split(':')[1].split(',')]) for a in sys.argv[2:]]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for nm,w,h,d in [('desk',1280,720,1),('phone',390,844,2)]:
        if sys.argv[1] not in(nm,'both'):continue
        pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=d);pg.on('console',lambda m:print(m.text));pg.on('pageerror',lambda e:print('ERR',e))
        pg.goto(f'http://127.0.0.1:{sv.server_port}/');pg.wait_for_function('window.intro&&document.querySelector(".t")')
        fs=[]
        for s,ts in shots:
            for t in ts:pg.evaluate(f'intro.seek({s},{t})');f=f'/tmp/{nm}{s}_{t}.png';pg.screenshot(path=f);fs.append(f)
        ims=[Image.open(f).convert('RGB') for f in fs];c=2 if nm=='desk' else 5
        ims=[i.resize((960,540),0) if nm=='desk' else i.resize((390,844),1) for i in ims];iw,ih=ims[0].size;r=-(-len(ims)//c)
        o=Image.new('RGB',(iw*min(c,len(ims)),ih*r))
        for k,i in enumerate(ims):o.paste(i,(k%c*iw,k//c*ih))
        o.save(f'{nm}.png')
        print(nm,pg.evaluate('[0,1,2].map(i=>{intro.seek(i,0);const s=intro.scenes[i];return s.blocks.map(b=>b.times).concat(s.len)})'),pg.evaluate('document.fonts.check(\'400 20px "Jersey 15"\')'))
