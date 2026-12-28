# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image
sz=[(1280,720,1,0),(390,844,3,1),(1920,1080,1,0),(844,390,3,1),(820,1180,2,1),(360,640,3,1),(2560,1080,1,0),(1024,768,1,0),(720,900,1,0),(1440,900,2,0)]
names=['life','food','water','aid','log','pod','ship']
hit="""(()=>{const c=document.getElementById('c'),k=parseFloat(c.style.width)/c.width;return k})()"""
def over(a,m):return a[0]<m[2]-1 and a[2]>m[0]+1 and a[1]<m[3]-1 and a[3]>m[1]+1
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');ims=[]
    for w,h,d,touch in sz:
        c=b.new_context(offline=True,viewport={'width':w,'height':h},device_scale_factor=d,has_touch=bool(touch));g=c.new_page();g.on('pageerror',lambda e:print('ERR',w,e));g.goto('file://'+ROOT+'/build/Voidflight%20main%20screen%20mockup.html');g.wait_for_selector('body[data-ready]')
        g.evaluate('room.hold(5,0)');g.screenshot(path='/tmp/q.png');ims.append(Image.open('/tmp/q.png').convert('RGB'));m=g.evaluate('room.mon()')
        bx=g.evaluate('[...document.querySelectorAll("#keys button")].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})')
        rect=lambda s:g.evaluate(f'(()=>{{const r=document.querySelector("{s}").getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()')
        bad=[];res=[];cdp=c.new_cdp_session(g) if touch else None
        def press(x,y,hold):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});g.wait_for_timeout(hold)
            t=g.evaluate('document.getElementById("tip").hidden?"none":document.getElementById("tip").textContent');r=rect('#tip') if t!='none' else None
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(50);return t,r
        for i,r in enumerate(bx):
            x0,y0=max(r[0],0),max(r[1],0);x1,y1=min(r[0]+r[2],w),min(r[1]+r[3],h)
            if i!=5 and (r[0]<-1 or r[1]<-1 or r[0]+r[2]>w+1 or r[1]+r[3]>h+1):bad.append('off '+names[i])
            x,y=(x0+x1)/2,(y0+y1)/2
            if i==4:y=y0+(y1-y0)*.35
            if i==6:y=y1-3
            if i==5:y=y0+(y1-y0)*.7
            (g.touchscreen.tap if touch else g.mouse.click)(x,y);g.wait_for_timeout(60)
            o=g.evaluate('document.getElementById("veil").hidden?"none":document.getElementById("name").textContent');res.append(o)
            if o!='none':
                q=rect('#pop')
                if over(q,m) and names[i]!='life':bad.append('popup over monitor '+names[i])
                if q[3]>h+1 or q[0]<0 or q[1]<0 or q[2]>w+1:bad.append('popup cut '+names[i])
                if names[i]=='log':
                    lg=g.evaluate('[document.getElementById("pop").scrollHeight,document.getElementById("pop").clientHeight]')
                    if w in(1280,390,844):g.screenshot(path=f'/tmp/log{w}.png')
                g.click('#close')
        pts=g.evaluate(f'(()=>{{const k={hit};return room.spots().map(s=>[(s.x0+s.x1)/2*k,(s.y0+s.y1)/2*k])}})()');tips=[]
        for s in pts:
            if touch:t,r=press(s[0],s[1],480)
            else:g.mouse.move(*s);g.wait_for_timeout(30);t=g.evaluate('document.getElementById("tip").hidden?"none":document.getElementById("tip").textContent');r=rect('#tip')
            tips.append(t)
            if r and ((not touch and over(r,m)) or r[0]<0 or r[2]>w or r[3]>h or r[1]<0):bad.append('tip '+t+str([round(v) for v in r]))
            if g.evaluate('!document.getElementById("veil").hidden'):bad.append('hold opened popup')
        ptips=[]
        for i,r in enumerate(bx[1:6]):
            i+=1;x0,y0=max(r[0],0),max(r[1],0);x1,y1=min(r[0]+r[2],w),min(r[1]+r[3],h);x,y=(x0+x1)/2,(y0+(y1-y0)*(.35 if i==4 else .7 if i==5 else .5))
            if touch:t,q=press(x,y,480)
            else:g.mouse.move(x,y);g.wait_for_timeout(30);t=g.evaluate('document.getElementById("tip").textContent');q=rect('#tip')
            ptips.append(t)
            if q and not touch and over(q,m):bad.append('tip over monitor '+t)
            if w==1280 and i==1:g.screenshot(path='/tmp/tipA.png')
        print(w,h,'gaps',g.evaluate('room.gaps()'),'monitor %',round((m[3]-m[1])/h*100),'| problems:',bad)
        if w in(1280,390):print('  opens',res);print('  names',tips,ptips);print('  log scroll/height',lg)
        if w==1280:
            g.evaluate('room.lid(0)');g.evaluate('room.go()');g.mouse.click(bx[5][0]+bx[5][2]*.5,bx[5][1]+bx[5][3]*.7);g.wait_for_timeout(600);g.screenshot(path='/tmp/mid.png');g.wait_for_timeout(1000);g.screenshot(path='/tmp/hl.png');g.mouse.move(700,300);g.wait_for_timeout(100);g.screenshot(path='/tmp/shut.png')
            g.keyboard.press('Tab');g.wait_for_timeout(50);g.keyboard.press('Enter');g.wait_for_timeout(50);print('  keyboard opens',g.inner_text('#name'))
    o=Image.new('RGB',(2000,1560));x=y=0;H=510
    for i in ims[1:]:
        i=i.resize((int(i.width*H/i.height),H))
        if x+i.width>2000:x=0;y+=H+10
        o.paste(i,(x,y));x+=i.width+10
    o.save('z2.png')
    o=Image.new('RGB',(1640,1450));o.paste(Image.open('/tmp/shut.png').convert('RGB'),(0,0));o.paste(Image.open('/tmp/log1280.png').convert('RGB').resize((640,360)),(0,730));o.paste(Image.open('/tmp/tipA.png').convert('RGB').resize((640,360)),(645,730));o.paste(Image.open('/tmp/log844.png').convert('RGB').resize((640,296)),(0,1100));o.paste(Image.open('/tmp/hl.png').convert('RGB').resize((640,360)),(645,1100));o.paste(Image.open('/tmp/log390.png').convert('RGB').resize((345,747)),(1290,0));o.save('z.png')
