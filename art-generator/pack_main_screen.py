# Packs the page into one HTML file that plays offline, in the build folder. Run from the art-generator folder.
import base64,glob,os,json
b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
h=open('../mockups/main-screen/index.html').read();s=open('../mockups/main-screen/room.js').read()
def r(t,a,c):
    assert t.count(a)==1,a;return t.replace(a,c)
art={os.path.basename(f)[:-4]:'data:image/png;base64,'+b(f) for f in sorted(glob.glob('../mockups/main-screen/art/*.png'))}
s=r(s,"i.src = 'art/' + n + '.png'","i.src = ART[n]")
h=r(h,'url(art/jersey15.woff2)','url(data:font/woff2;base64,'+b('../mockups/main-screen/art/jersey15.woff2')+')')
h=r(h,'<script src="room.js"></script>','<script>\n// the art, packed in as text\nconst ART = '+json.dumps(art,indent=1)+';\n</script>\n<script>\n'+s+'</script>')
open('../build/Voidflight main screen mockup.html','w').write(h)
