# Turns the raw pictures drawn by room.cpp into the main screen's PNG files. Run from the art-generator folder.
import glob,struct,os
from PIL import Image
OUT='../mockups/main-screen/art/'
for f in glob.glob('raw/room_*.rgba')+glob.glob('raw/wreck_small.rgba'):
    b=open(f,'rb').read();w,h=struct.unpack('ii',b[:8]);i=Image.frombytes('RGBA',(w,h),b[8:]);n=os.path.basename(f)[:-5]
    if '_pod_' in n:i=i.crop((w//8*7,0,w,h)) # eight lid positions are drawn; only the shut one is used
    i.save(OUT+n+'.png')
