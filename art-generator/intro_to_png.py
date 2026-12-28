import glob,struct,os
from PIL import Image
# Turns the raw pictures drawn by art.cpp into the intro's PNG files. Run from the art-generator folder.
OUT='../mockups/intro/art/'
for f in glob.glob('raw/*.rgba'):
    if os.path.basename(f).startswith(('room_','wreck_small')):continue
    b=open(f,'rb').read();w,h=struct.unpack('ii',b[:8])
    Image.frombytes('RGBA',(w,h),b[8:]).save(OUT+os.path.basename(f)[:-5]+'.png')

# lettering on the escape pod: hand-drawn 5 x 7 letters on its name plate
G={'M':'#...# ##.## #.#.# #.#.# #...# #...# #...#','V':'#...# #...# #...# .#.#. .#.#. ..#.. ..#..','E':'##### #.... #.... ####. #.... #.... #####','P':'####. #...# #...# ####. #.... #.... #....',
'e':'..... ..... .###. #...# ##### #.... .###.','d':'....# ....# .#### #...# #...# #...# .####','u':'..... ..... #...# #...# #...# #...# .####','s':'..... ..... .#### #.... .###. ....# ####.','a':'..... ..... .###. ....# .#### #...# .####',
'c':'..... ..... .#### #.... #.... #.... .####','p':'..... ..... ####. #...# #...# ####. #.... #....','o':'..... ..... .###. #...# #...# #...# .###.','2':'.###. #...# ....# ..##. .#... #.... #####','3':'####. ....# ....# .###. ....# ....# ####.'}
p=OUT+'menu_pod.png'
if os.path.exists('raw/menu_pod.rgba'):
    im=Image.open(p);T=.176
    # plate centre is 46 left and 17 up from the middle of the pod; each column steps down to follow the tilt
    for dy,s in((-11,'Medusa V'),(2,'Escape Pod 23')):
        w=sum(6 if c!=' ' else 3 for c in s)-1;x=-w/2
        for c in s:
            if c==' ':x+=3;continue
            for j,row in enumerate(G[c].split()):
                for k,q in enumerate(row):
                    if q=='#':
                        X=x+k;Y=dy+j;im.putpixel((round(185-46+X-(Y-3)*T*.0-dy*T),round(185-17+Y+X*T)),(24,21,30,255))
            x+=6
    im.save(p)
