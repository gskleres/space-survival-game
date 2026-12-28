# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import threading,http.server
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');u='file://'+ROOT+'/build/Voidflight%20intro.html'
    sz=[(1280,720,1),(390,844,2),(844,390,3),(2560,1080,1),(820,1180,2),(360,640,3),(1024,768,2),(1920,1080,1)]
    ims=[]
    for w,h,d in sz:
        c=b.new_context(offline=True,viewport={'width':w,'height':h},device_scale_factor=d);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto(u);g.wait_for_selector('.t',state='attached')
        g.evaluate('intro.seek(3,5)');g.screenshot(path=f'/tmp/m{w}.png');ims.append(Image.open(f'/tmp/m{w}.png').convert('RGB'))
        print(w,h,g.evaluate('[...document.querySelectorAll("#menu button")].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})'))
        if w==1280:
            g.evaluate('intro.seek(3,2.9)');print('before 3s:',g.evaluate('[document.getElementById("menu").inert,getComputedStyle(document.getElementById("menu")).opacity]'))
            g.evaluate('intro.seek(3,5)');g.hover('#survive');g.wait_for_timeout(100);g.screenshot(path='/tmp/h1.png',clip={'x':0,'y':200,'width':640,'height':240})
            g.mouse.down();g.wait_for_timeout(80);g.screenshot(path='/tmp/h2.png',clip={'x':0,'y':200,'width':640,'height':240});g.mouse.up();print('after survive',g.evaluate('intro.state()'))
            g.mouse.move(5,5);g.evaluate('document.activeElement.blur()');g.evaluate('document.getElementById("survive").focus()');g.keyboard.press('Tab');print('focus',g.evaluate('document.activeElement.id'));g.screenshot(path='/tmp/h3.png',clip={'x':0,'y':200,'width':640,'height':240})
            g.keyboard.press('Enter');g.wait_for_timeout(50);print('after replay key',g.evaluate('intro.state()'))
            g.evaluate('intro.seek(3,5)');g.click('#replay');g.evaluate('intro.play()');print('after replay click',g.evaluate('intro.state()'),g.evaluate('getComputedStyle(document.getElementById("menu")).visibility'))
            g.wait_for_timeout(40500);print('real playthrough 40s later (stays on menu):',g.evaluate('intro.state()'))
    o=Image.new('RGB',(1950,1500));x=y=0;rh=0
    for i in ims[2:]:
        k=480/i.height;i=i.resize((int(i.width*k),480))
        if x+i.width>1950:x=0;y+=490
        o.paste(i,(x,y));x+=i.width+10
    o.save('sizes.png')
    o=Image.new('RGB',(1910,1440+0));
    a=ims[0];o.paste(a,(0,0));q=ims[1];o.paste(q.resize((585,1266)),(1290,0))
    for k in(1,2,3):o.paste(Image.open(f'/tmp/h{k}.png').convert('RGB'),(((k-1)%2)*645,730+((k-1)//2)*245))
    o.save('big.png')
