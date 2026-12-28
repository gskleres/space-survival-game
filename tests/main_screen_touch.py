# Needs Python with playwright and Pillow, and Google Chrome. Start it with tests/run.sh.
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
names=['life','food','water','aid','log','pod','ship'];sh=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,d in [(390,844,3),(360,640,3),(430,932,3),(320,568,2),(412,915,2.625),(844,390,3),(667,375,2),(820,1180,2)]:
        c=b.new_context(offline=True,viewport={'width':w,'height':h},device_scale_factor=d,has_touch=True);g=c.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('file://'+ROOT+'/build/Voidflight%20main%20screen%20mockup.html');g.wait_for_selector('body[data-ready]');g.wait_for_timeout(120)
        cdp=c.new_cdp_session(g);m=g.evaluate('room.mon()');out=[];bad=[]
        k=g.evaluate("(()=>{const c=document.getElementById('c');return parseFloat(c.style.width)/c.width})()")
        T=[(s[0],s[1]) for s in g.evaluate(f'room.spots().map(s=>[(s.x0+s.x1)/2*{k},(s.y0+s.y1)/2*{k}])')]
        bx=g.evaluate('[...document.querySelectorAll("#keys button")].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})')
        for i in(0,1,2,3,4,5):
            r=bx[i];x0,y0,x1,y1=max(r[0],0),max(r[1],0),min(r[2],w),min(r[3],h);T.append(((x0+x1)/2,y0+(y1-y0)*(.35 if i==4 else .6)))
        for n,(x,y) in enumerate(T):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});g.wait_for_timeout(450)
            q=g.evaluate('(()=>{const t=document.getElementById("tip"),r=t.getBoundingClientRect();return [t.hidden?"NONE":t.textContent,r.left,r.top,r.right,r.bottom]})()')
            if w==390 and n in(1,2,3,5,6):g.screenshot(path='/tmp/t.png');i=Image.open('/tmp/t.png').convert('RGB').resize((390,844));ImageDraw.Draw(i).ellipse((x-24,y-24,x+24,y+24),outline=(255,255,255),width=3);sh.append(i)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(30)
            if q[0]=='NONE':bad.append(('none',n));continue
            pos=('left' if q[3]<=x else 'right' if q[1]>=x else 'mid')+('-up' if q[4]<=y else '-down' if q[2]>=y else '-side')
            out.append(f'{q[0]}:{pos}')
            if q[1]<0 or q[2]<0 or q[3]>w or q[4]>h:bad.append(('off',q[0]))
            if q[1]<x+24 and q[3]>x-24 and q[2]<y+24 and q[4]>y-24:bad.append(('under thumb',q[0]))
            if not g.evaluate('document.getElementById("tip").hidden&&document.getElementById("veil").hidden'):bad.append(('not cleared',q[0]))
        print(w,h,'problems:',bad);print('  ',out)
        r=bx[0];g.touchscreen.tap((r[0]+r[2])/2,(r[1]+r[3])/2);g.wait_for_timeout(80);S=g.evaluate('[...document.querySelectorAll(".stat")].map(q=>{const r=q.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})');P=g.evaluate('(()=>{const r=document.getElementById("pop").getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()');big=[]
        if P[0]<0 or P[1]<0 or P[2]>w or P[3]>h:bad.append(('overlay off',P))
        for n,z in enumerate(S):
            x,y=(z[0]+z[2])/2,(z[1]+z[3])/2
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});g.wait_for_timeout(420)
            q=g.evaluate('(()=>{const t=document.getElementById("tip"),r=t.getBoundingClientRect();return [t.hidden?"NONE":t.textContent,r.left,r.top,r.right,r.bottom]})()');big.append(q[0])
            if w in(390,844) and n in(0,3):g.screenshot(path='/tmp/t.png');i=Image.open('/tmp/t.png').convert('RGB').resize((390,round(390*h/w)));sh.append(i)
            if q[1]<0 or q[2]<0 or q[3]>w or q[4]>h or (q[1]<x+24 and q[3]>x-24 and q[2]<y+24 and q[4]>y-24):bad.append(('big tip',q))
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(40)
        z=S[4];g.touchscreen.tap((z[0]+z[2])/2,(z[1]+z[3])/2);g.wait_for_timeout(100);a=g.evaluate('document.getElementById("tip").textContent+" shown="+!document.getElementById("tip").hidden');g.wait_for_timeout(1700);a+=' later '+str(g.evaluate('!document.getElementById("tip").hidden'));g.click('#close')
        print(w,h,'overlay',big,'quick tap:',a,'closed',g.evaluate('document.getElementById("veil").hidden'),'problems:',bad)
        if w==390:
            r=bx[5];a=[]
            for _ in range(2):g.touchscreen.tap((r[0]+r[2])/2,r[1]+(r[3]-r[1])*.6);g.wait_for_timeout(60);g.screenshot(path='/tmp/p.png');a.append(Image.open('/tmp/p.png').convert('RGB').crop((0,1550,1170,2300)))
            print('  pod switches:',a[0].tobytes()!=a[1].tobytes());sh.append(a[0].resize((390,250)))
    o=Image.new('RGB',(395*4,850*2))
    for i,s in enumerate(sh[:8]):o.paste(s,(i%4*395,i//4*850))
    o.save('z3.png')
