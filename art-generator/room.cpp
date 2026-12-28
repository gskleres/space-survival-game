// Main screen mockup: the inside of Escape Pod 23. One unit = one art pixel at the back wall.
#define main art_main
#include "art.cpp"
#undef main
struct R4{F x0,y0,x1,y1;};
struct Lay{const char*n;int IW,IH,ox,oy;F cx,cy,D,floorS;R4 ls,lsS,st[3],stS[3],stC[3],mon,log,logS,shp,shpS,cot,chair,hole,patch1,patch2;F beam,lampA,lampB,half;bool tall;};
Lay LL={"L",470,260,75,40,160,18,260,133,{3,2,127,31},{7,5,123,28},{{130,2,190,31},{193,2,253,31},{256,2,317,31}},{{161,7,187,26},{224,7,250,26},{288,7,314,26}},{{133,5,158,28},{196,5,221,28},{259,5,285,28}},{22,38,298,109},{8,112,66,142},{40,116,54,123},{234,113,316,131},{237,115,313,128},{5,128,125,178},{133,112,187,172},{196,114,224,129},{84,113,108,130},{330,52,372,84},33.5f,236,72,172,false};
Lay LP={"P",350,500,85,55,90,40,330,207,{2,2,72,47},{5,5,69,44},{{75,2,108,47},{111,2,144,47},{147,2,179,47}},{{77,5,106,24},{113,5,142,24},{149,5,177,24}},{{77,26,106,45},{113,26,142,45},{149,26,177,45}},{3,57.5f,177,166},{3,170,60,212},{36,175,52,183},{117,170,179,198},{120,172,176,195},{5,262,151,350},{64,171,114,290},{132,202,168,206},{-30,205,-4,232},{196,100,232,150},49.5f,136,42,112,true};
thread_local bool skipLid=false;F lidT=0; // 0 open, 1 closed
int main(int ac,char**av){
 for(int L=0;L<2;L++){const Lay&A=L?LP:LL;
  auto K=[&](F z){return (A.D-z)/A.D;};
  auto rb=[&](V p,R4 r,F zb,F zf,F rad,F kz=-1){F k=K(kz<0?zf:kz);V c(((r.x0+r.x1)/2-A.cx)*k,(A.cy-(r.y0+r.y1)/2)*k,(zb+zf)/2);return box(p-c,V((r.x1-r.x0)/2*k,(r.y1-r.y0)/2*k,(zf-zb)/2),rad);};
  auto wx=[&](F sx,F z){return (sx-A.cx)*K(z);};auto wy=[&](F sy,F z){return (A.cy-sy)*K(z);};
  const F fl=A.cy-A.floorS;F mz=13;
  const F chZ=A.tall?70:74;F ck=K(chZ);V chC(wx((A.chair.x0+A.chair.x1)/2,chZ),0,chZ);F chW=(A.chair.x1-A.chair.x0)/2*ck,chT=wy(A.chair.y0+(A.tall?3.5f:2.5f),chZ),chB=0;
  const F podZ=A.tall?122:60;const F podX=(wx(A.cot.x0,podZ)+wx(A.cot.x1,podZ))/2,podL=(wx(A.cot.x1,podZ)-wx(A.cot.x0,podZ))/2;
  auto map=[&](V p)->H{
   // wall, ribs, beams
   F dent=0;for(int i=0;i<9;i++){V c((hs(i,71)-.5f)*A.half*2.2f,A.cy-hs(i,72)*A.floorS,0);F r=7+9*hs(i,73);V e=p-c;dent+=3.2f*expf(-(e.x*e.x+e.y*e.y)/(r*r));}
   F s=A.tall?30:34;F gx=p.x-s*roundf(p.x/s),gy=p.y-s*roundf((p.y+6)/s)+6;F seam=(s/2-fabsf(gx)<.9f||s/2-fabsf(gy)<.9f)?1.6f:0;
   H h={(p.z+dent+seam-1.3f*floorf(hs(floorf(p.x/s+.5f),floorf((p.y+6)/s+.5f),L+3)*3)/2)*.6f,50};
   {F ho=rb(p,A.hole,-30,8,1);F e=noise(V(p.x*.35f,p.y*.35f,2))*3-1.5f;h.d=max(h.d,-(ho+e));h=U(h,{p.z+14,53});}
   h=U(h,{(A.half+16-fabsf(p.x)-max(0.f,p.z)*.05f)*.8f,50});h=U(h,{(wy(-A.oy-20,0)-p.y)*.9f,50});
   F bend=7*expf(-powf((p.y-(A.cy-A.floorS*.86f))/9,2));
   for(int i=-1;i<2;i+=2){h=U(h,{box(p-V(i*(A.half-10)+0,0,3),V(4,600,5),1.5f),51});F rx0=i*(A.half*(A.tall?.33f:.445f));h=U(h,{box(p-V(rx0+(i<0?bend:0),0,(i<0?bend*.5f:0)+2),V(3,600,4),1.2f)*.8f,51});}
   F bz=6;{F bk=3.2f*expf(-powf((p.x-(A.tall?-2:-4))/16,2));h=U(h,{box(p-V(0,A.cy-A.beam-bk,bz+bk*.6f),V(600,2.6f,6),1)*.85f,51});}h=U(h,{box(p-V(0,A.cy-(A.floorS-1),2),V(600,3,4),1),51});
   {F q=22;F u=p.x-q*roundf(p.x/q);h=U(h,{len(V(u,p.y-(A.cy-A.beam),p.z-12.2f))-1.1f,54});F v=p.y-q*roundf(p.y/q);h=U(h,{len(V(fabsf(p.x)-(A.half-10),v,p.z-8.2f))-1.2f,54});}
   // patches
   for(int i=0;i<2;i++){R4 r=i?A.patch2:A.patch1;V c((r.x0+r.x1)/2-A.cx,A.cy-(r.y0+r.y1)/2,2);V qv=rz(p-c,i?-.05f:.07f);V b((r.x1-r.x0)/2,(r.y1-r.y0)/2,1.6f);h=U(h,{box(qv,b,.5f),i?56:55});V k(fabsf(qv.x)-b.x+3,fabsf(qv.y)-b.y+3,qv.z-1.6f);h=U(h,{len(k)-1.1f,54});}
   // floor: worn plates
   {F t=26;F ax=p.x-t*roundf(p.x/t),az=p.z-t*roundf(p.z/t);F sm=(t/2-fabsf(ax)<.8f||t/2-fabsf(az)<.8f)?1.2f:0;F tr=.5f*(fabsf(sinf((p.x+p.z)*.55f))>.86f)*(fabsf(sinf((p.x-p.z)*.18f))>.5f);h=U(h,{(p.y-fl+sm-tr)*.8f,52});}
   // lights: long tubes on the beam
   for(int i=0;i<2;i++){F lx=(i?A.lampB:A.lampA)-A.cx;V q=p-V(lx,A.cy-A.beam-2.2f,15);if(i)q=rz(q,-.07f);h=U(h,{box(q-V(0,2.2f,-2),V(22,1.6f,5),.6f),57});h=U(h,{cap(q,V(-19,0,1),V(19,0,1),1.7f),i?59:58});}
   // life support
   {H b={rb(p,A.ls,0,13,1.8f),1};b.d=max(b.d,-rb(p,A.lsS,10.5f,30,1,12));h=U(h,b);h=U(h,{rb(p,A.lsS,4,10.6f,.4f),2});F px=wx(A.ls.x0+3,8);for(int i=0;i<2;i++)h=U(h,{cap(p,V(wx(A.ls.x1,6)+1.5f,wy(A.ls.y0+8+i*8,6),5),V(wx(A.ls.x1,6)+5,wy(A.ls.y0+8+i*8,6),5),1.3f),54});}
   // three storages
   for(int i=0;i<3;i++){R4 r=A.st[i];H b={rb(p,r,0,14,1.6f),3+i*2};b.d=max(b.d,-rb(p,A.stS[i],12,30,1,13));b.d=max(b.d,-rb(p,A.stC[i],3,30,1.2f,12));if(b.d>14){h=U(h,b);continue;}h=U(h,b);h=U(h,{rb(p,A.stS[i],6,12.1f,.4f),4+i*2});
    R4 c=A.stC[i];F k=K(8);F X0=wx(c.x0,8),X1=wx(c.x1,8),Y0=wy(c.y1,8),Y1=wy(c.y0,8);F w=X1-X0,hh=Y1-Y0;
    if(i==0){int rows=A.tall?3:2;F rh=hh/rows;int row=cl(floorf((p.y-Y0)/rh),0,rows-1);F by=Y0+row*rh;h=U(h,{box(p-V((X0+X1)/2,by+.6f,7),V(w/2,.7f,5),.2f),60});F cw=w/(A.tall?4:4);int ci=cl(floorf((p.x-X0)/cw),0,3);F r0=hs(ci,row,L+5);if(r0>.18f){V q=p-V(X0+(ci+.5f)*cw,by+1.3f+rh*.34f,7.5f);if(r0<.62f)h=U(h,{cylY(q,cw*.40f,rh*.34f)-.2f,61+(r0<.4f)});else h=U(h,{box(rz(q,(r0-.8f)*.5f),V(cw*.40f,rh*.33f,2.4f),.8f),63});}}
    if(i==1){int n=A.tall?2:2;for(int j=0;j<n;j++){V q=p-V(X0+w*(j+.5f)/n,(Y0+Y1)/2-.5f,6);F rr=w/n*.40f;h=U(h,{cylY(q,rr,hh*.40f)-.6f,64});h=U(h,{cylY(q-V(0,hh*.43f,0),rr*.45f,hh*.06f),54});h=U(h,{cylY(q+V(0,hh*.36f,0),rr+.8f,.9f),54});h=U(h,{cylY(q-V(0,hh*.33f,0),rr+.8f,.9f),54});}}
    if(i==2){V q=p-V((X0+X1)/2,(Y0+Y1)/2,6);h=U(h,{box(q,V(w*.44f,hh*.42f,5),1.5f),65});F a=min(w,hh)*.27f,b2=a*.36f;h=U(h,{min(box(q-V(0,0,5),V(a,b2,1.1f),.3f),box(q-V(0,0,5),V(b2,a,1.1f),.3f)),66});h=U(h,{box(q-V(0,hh*.42f+1,1),V(w*.13f,1.1f,2),.4f),54});}}
   // monitor on a bracket
   {F k=K(mz);F cx=wx((A.mon.x0+A.mon.x1)/2,mz),cy=wy((A.mon.y0+A.mon.y1)/2,mz),hw=(A.mon.x1-A.mon.x0)/2*k,hh=(A.mon.y1-A.mon.y0)/2*k;V q=p-V(cx,cy,mz-4);F u=q.x/hw;q.z-=15*u*u;q.y*=1-.035f*u*u;F b=box(q,V(hw,hh,4),1.6f);F in=box(q-V(0,0,9),V(hw-3.2f,hh-3.0f,6.2f),2.2f);H m={max(b,-in)*.72f,15};h=U(h,m);h=U(h,{box(q-V(0,0,1.4f),V(hw-2.6f,hh-2.4f,2.2f),1)*.72f,16});h=U(h,{box(p-V(0,wy(A.mon.y1+3,8),7),V(26,6,7),1.5f),17});}
   // shelf under it
   h=U(h,{box(p-V(0,wy(A.mon.y1+5.5f,10),9),V(A.tall?20:70,1.6f,10),.8f),51});
   // log terminal and ship status
   // side table with the comms set on it
   {F tz=14,kk=K(tz);F x0=wx(A.log.x0,tz),x1=wx(A.log.x1,tz),cx=(x0+x1)/2,hw=(x1-x0)/2;F q0=A.tall?1.25f:1;F top=wy(A.log.y0,tz)-14.5f*q0;V q=p-V(cx,top,tz);
    if(fabsf(q.x)<hw+20&&fabsf(q.z)<40){h=U(h,{box(q+V(0,1.2f,0),V(hw,1.3f,9),.6f),20});h=U(h,{box(q+V(0,top-fl-5,0),V(hw-3,.8f,7.5f),.4f),20});for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)h=U(h,{cap(q,V(i*(hw-2),-1,j*7.f),V(i*(hw-1),fl-top,j*7.5f),1.1f),20});
     V d=rz(q-V(0,0,0),0)*(1/q0);F w=hw/q0*1.02f;V b=d-V(w*.06f,5.6f,0);h=U(h,{box(b,V(w*.72f,5.4f,5.2f),1.2f)*q0,11});
     h=U(h,{max(box(b-V(w*.30f,1.1f,5.2f),V(w*.33f,3.4f,.9f),.5f),-box(b-V(w*.30f,1.1f,6.4f),V(w*.29f,2.7f,1.2f),.3f))*q0,19});h=U(h,{box(b-V(w*.30f,1.1f,4.6f),V(w*.29f,2.7f,.9f),.2f)*q0,12});
     {F gy=b.y-2.0f*roundf(b.y/2.0f);h.d=max(h.d,-(box(V(b.x+w*.34f,gy,b.z-5.4f),V(w*.24f,.45f,.8f))*q0+(fabsf(b.y)>3.6f?9:0)));}
     for(int i=0;i<3;i++)h=U(h,{cylY(rx(b-V(w*(.10f+.18f*i),-3.6f,5.6f),1.5708f),.85f,.8f)*q0,54});
     h=U(h,{cap(b,V(-w*.55f,5,-2),V(-w*.62f,10.5f,-2),.75f)*q0,54});h=U(h,{(len(b-V(-w*.62f,10.8f,-2))-1.1f)*q0,54});h=U(h,{(len(b-V(w*.58f,5.6f,1))-1.25f)*q0,21});
     // handset resting beside it, with its curly lead
     V m=d-V(-w*.90f,1.6f,3);m=rz(ry(m,.35f),0);h=U(h,{min(cap(m,V(0,1.4f,-3.4f),V(0,1.4f,3.4f),1.0f),min(len(m-V(0,.6f,-3.6f))-1.7f,len(m-V(0,.6f,3.6f))-1.7f))*q0,18});F tt=cl((d.x+w*.86f)/(w*.22f));h=U(h,{max(hypotf(d.y-1.2f-.8f*sinf(tt*28),d.z-5-.8f*cosf(tt*28))-.45f,max(-w*.86f-d.x,d.x+w*.64f))*q0*.5f,71});}}
   {H b={rb(p,A.shp,0,12,1.8f),9};b.d=max(b.d,-rb(p,A.shpS,9.5f,30,1,11));h=U(h,b);h=U(h,{rb(p,A.shpS,3,9.6f,.4f),10});}
   // wires out of the broken panel, and loose cable runs
   {F hx=(A.hole.x0+A.hole.x1)/2-A.cx,hy=A.cy-(A.hole.y0+A.hole.y1)/2;if(fabsf(p.x-hx)<34&&fabsf(p.y-hy)<34)for(int i=0;i<5;i++){F t=cl((hy+7-p.y)/(20+i*3));F ex=hx-9+i*4.5f+6*sinf(t*3.2f+i*1.9f)*t,ez=-4+15*sinf(t*2.7f);F dy=max(p.y-(hy+7),(hy+7-20-i*3)-p.y);h=U(h,{max(hypotf(p.x-ex,p.z-ez)-.95f,dy)*.55f,70+i});}}
   for(int i=0;i<2;i++){F t=(p.x-(-A.half))/(2*A.half);F yy=A.cy-A.floorS+13+i*3.5f-5*sinf(t*9.4f+i)*sinf(t*3.14f);h=U(h,{hypotf(p.y-yy,p.z-3)*.75f-1.1f,i?71:75});}
   // stasis pod: cradle, padded bed, a canopy of three sliding glass sections
   {F q0=A.tall?1.14f:1;V q=(p-V(podX,fl,podZ))*(1/q0);F L0=podL/q0;if(fabsf(q.x)<L0+26&&fabsf(q.z)<44&&q.y<48){auto cs=[&](V a,F L2,F R){return hypotf(max(fabsf(a.x)-L2+R,0.f),a.z)-R;}; // flat capsule outline
     F o1=cs(q,L0,15);H b={max(o1,fabsf(q.y-10)-7.5f)*.9f-.5f,80};b.d=max(b.d,-max(cs(q,L0-3,12),11.f-q.y));h=U(h,{b.d*q0,80});h=U(h,{(max(fabsf(o1+.6f)-1.5f,fabsf(q.y-17.6f)-1.1f)-.4f)*q0,81});
     h=U(h,{max(cs(q,L0-3.4f,11.6f),fabsf(q.y-11.6f-1.0f*sqrtf(fabsf(sinf(q.x*.42f)))-.55f*cosf(q.z*.5f))-2.2f)*q0*.6f,82});h=U(h,{(box(q-V(-L0*.30f,16.2f,0),V(4.2f,1.7f,7),1.6f))*q0,83});
     h=U(h,{box(q-V(0,2,0),V(L0*.72f,2.2f,10),1)*q0,81});F u=q.x-(2*L0-14)/5*roundf(q.x/((2*L0-14)/5));if(fabsf(q.x)<L0-7)h=U(h,{box(V(u,q.y-9.5f,q.z-14.8f),V(1.3f,7.6f,1.4f),.5f)*q0,81});
     h=U(h,{box(q-V(L0*.52f,9.5f,15.6f),V(6.4f,4.4f,1.6f),.6f)*q0,84});for(int i=0;i<3;i++)h=U(h,{(len(q-V(L0*.52f-3.6f+i*3.6f,7.4f,17.3f))-.8f)*q0,86});h=U(h,{box(q-V(L0*.52f,11.0f,17.0f),V(4.6f,1.2f,.7f),.2f)*q0,87});
     for(int i=0;i<2;i++){V a=q-V(-L0-1,5+i*4.5f,-3);F tx=cl(-a.x/22);h=U(h,{max(hypotf(a.y+(4+i*4)*tx*tx-1.6f*sinf(tx*5+i),a.z+3*i*tx)-1.2f,max(a.x-3,-a.x-22))*q0*.7f,i?75:71});}
     if(!skipLid)for(int i=0;i<3;i++){F seg=(2*L0)/3,open=-L0+seg*(.62f+.12f*i),shut=-L0+seg*(i+1)+(i==2?1:0),x1=open+(shut-open)*lidT,x0=max(x1-seg-1.5f,-L0-1);F sc=1-.045f*(2-i);V a(q.x,(q.y-18)/sc,q.z/sc);F ell=len(V(max(fabsf(a.x)-L0+13.5f,0.f),max(a.y,0.f)*1.18f,a.z))-14.2f;F cut=max(max(q.x-x1,x0-q.x),17.8f-q.y);h=U(h,{max(fabsf(ell)-.35f,cut)*q0*.75f,90});h=U(h,{max(fabsf(ell+.0f)-.95f,max(fabsf(q.x-x1+.8f)-.8f,17.6f-q.y))*q0*.75f,81});}
    }}
   // chair, seen from behind
   {V q=p-chC;if(fabsf(q.x)<chW+16){F top=chT,seat=fl+(top-fl)*.27f;F mid=(top+seat)/2,hh=(top-seat)/2;V b=q-V(0,mid,0);b=rx(b,.05f);F tp=1-.16f*ss(.2f,1,b.y/hh);H c={box(V(b.x/tp,b.y,b.z),V(chW*.92f,hh,6),5.5f)*.8f,14};c.d+=.8f*expf(-powf(b.x/(chW*.5f),2)*8)*0;h=U(h,c);h=U(h,{box(V(b.x,b.y,b.z-6),V(chW*.60f,hh*.72f,1.3f),1.2f),84});h=U(h,{box(b-V(0,hh*.80f,2),V(chW*.52f,hh*.15f,6.5f),4),14});
     for(int i=-1;i<2;i+=2)h=U(h,{box(b-V(i*chW*.80f,0,3),V(1.7f,hh*.86f,5.5f),1.4f),85});
     h=U(h,{box(q-V(0,seat-2,-14),V(chW,4.5f,20),3.5f),14});for(int i=-1;i<2;i+=2){h=U(h,{box(q-V(i*(chW+2.5f),seat+14,-14),V(2.8f,2.2f,14),1.8f),85});h=U(h,{cap(q,V(i*(chW+2),seat+13,-10),V(i*(chW-2),seat-2,-10),1.5f),85});}
     h=U(h,{max(hypotf(q.x,q.z+10)-4,max(q.y-seat,fl-q.y)),85});h=U(h,{max(hypotf(q.x,q.z+10)-15,fabsf(q.y-fl-1.5f)-2)*.8f,85});}}
   // clutter on the floor
   for(int i=0;i<7;i++){F a=hs(i,91+L),b=hs(i,92+L);V c(wx(A.tall?84+a*90:118+a*200,50),fl+1.6f,22+b*(A.tall?90:55));V q=ry(p-c,a*6);h=U(h,{i%3==0?cylY(rx(q,1.57f),2.1f,3):i%3==1?box(q,V(3.4f,1.2f,2.2f),.3f):cap(q,V(-5,0,0),V(5,0,0),.9f),i%3==0?61:i%3==1?55:54});}
   return h;};
  auto pix=[&](F x,F y,int&id,V&p,V&n,V&d,bool lid){skipLid=!lid;F sx=x-A.ox,sy=y-A.oy;V o(0,0,A.D);d=norm(V(sx-A.cx,A.cy-sy,-A.D));F t=A.D*.42f;for(int i=0;i<260;i++){H h=map(o+d*t);if(h.d<.05f){id=h.m;p=o+d*t;break;}t+=h.d*.85f;if(t>1400){id=0;return false;}if(i==259){id=h.m;p=o+d*t;}}F e=.12f,q=map(p).d;n=norm(V(map(p+V(e,0,0)).d-q,map(p+V(0,e,0)).d-q,map(p+V(0,0,e)).d-q));return true;};
  auto sh=[&](V p,V l,F mx){F t=1.2f;for(int i=0;i<60&&t<mx;i++){F d=map(p+l*t).d;if(d<.05f)return .0f;t+=max(d,.5f);}return 1.f;};
  setpal({0x050409,0x0b0a11,0x13111a,0x1c1a25,0x272431,0x34303f,0x443f4f,0x585160,0x716874,0x8f858c,0xb1a7a6,0xd6ccc0,0x140f0a,0x241a0d,0x382810,0x503912,0x6c4d14,0x8a6317,0xa97b1b,0xc99825,0xe4b53a,0xf5d36a,0x2a1712,0x46241a,0x6b3520,0x99502a,0xc6763c,0x1c1230,0x2e1d48,0x452c63,0x614080,0x855a96,0x0e1a22,0x18303a,0x274b55,0x3d6c74,0x64979a,0x173a5e,0x2866a0,0x4c9bd0,0x9ad6ee,0x24503a,0x2f6b48,0x57a672,0x7a1f1c,0xb93a2c,0xffe9b0,0x5c5344,0x7a6e58,0xa09070,0xc6b48c,0x4a4a44,0x0a1428,0x10203c,0x183054,0x24446e,0x3a5c88,0x3c4658,0x566278,0x7a8698,0xa4aebc});
  for(int on=0;on<2;on++){
   auto shade=[&](F x,F y,V&c)->bool{int id;V p,n,d;c=V(0);V gp,gn;bool gls=false;if(pix(x,y,id,p,n,d,true)&&id==90){gls=true;gp=p;gn=n;}if(gls){if(!pix(x,y,id,p,n,d,false))return true;}else if(id==0)return true;
    F g=.72f+.56f*fbm(V(p.x*.09f,p.y*.09f,p.z*.09f+id),4);F gr=fbm(V(p.x*.035f,p.y*.05f,id*.7f),5);V a(.3);bool met=false;
    switch(id){case 50:a=V(.92,.66,.12);{V keep=p;if(fabsf(p.x)>A.half+6)p.x=p.z*.8f+37;F st=ss(.50,.78,gr+.10f*sinf(p.x*.9f)*ss(.4,.8,noise(V(p.x*.4f,p.y*.02f,1))));a=mix(a,V(.24,.16,.08),st*.85f);F sc=fbm(V(p.x*.05f+p.y*.35f,p.y*.06f,2),3);if(sc>.71f)a=V(.52,.49,.47);F ch=noise(V(p.x*.3f,p.y*.3f,8));if(ch>.86f)a=V(.33,.31,.33);p=keep;}break;
     case 51:a=V(.22,.21,.25);if(gr>.6f)a=V(.32,.2,.14);break;case 52:a=V(.30,.29,.33);if(gr>.58f)a=a*.6f;{F sc=fbm(V(p.x*.2f+p.z*.05f,p.z*.02f,3),3);if(sc>.72f)a=a*1.6f;}break;case 53:a=V(.06,.055,.07);break;case 54:a=V(.62,.6,.6);break;case 55:a=V(.34,.42,.46);break;case 56:a=V(.52,.28,.17);break;case 57:a=V(.18,.17,.2);break;
     case 1:a=V(.44,.46,.50);break;case 3:a=V(.40,.43,.36);break;case 5:a=V(.36,.46,.54);break;case 7:a=V(.58,.57,.56);break;case 9:a=V(.42,.42,.47);break;case 11:a=V(.60,.58,.50);break;case 15:a=V(.17,.165,.2);break;case 17:a=V(.2,.2,.23);break;case 18:a=V(.55,.2,.16);break;
     case 2:case 4:case 6:case 8:case 10:case 12:a=V(.035,.05,.07);break;case 16:a=V(.02);break;
     case 60:a=V(.3,.28,.27);break;case 61:a=V(.68,.32,.2);if(fabsf(sinf(p.y*1.1f))>.8f)a=V(.8,.75,.65);break;case 62:a=V(.35,.5,.35);if(fabsf(sinf(p.y*1.1f))>.8f)a=V(.8,.75,.65);break;case 63:a=V(.72,.62,.42);break;case 64:a=V(.25,.62,.92);break;case 65:a=V(.70,.69,.67);break;case 66:a=V(.12,.62,.32);break;
     case 70:a=V(.8,.25,.15);break;case 71:a=V(.2,.2,.24);break;case 72:a=V(.2,.5,.75);break;case 73:a=V(.85,.65,.15);break;case 74:a=V(.3,.6,.35);break;case 75:a=V(.45,.2,.14);break;
     case 80:a=V(.50,.52,.56);if(gr>.6f)a=mix(a,V(.26,.18,.13),.7f);{F sc=fbm(V(p.x*.12f+p.y*.3f,p.y*.1f,4),3);if(sc>.68f)a=a*.5f;}break;case 81:a=V(.30,.30,.34);break;case 82:a=V(.40,.43,.50);break;case 83:a=V(.72,.74,.78);break;case 86:a=V(.3);break;case 87:a=V(.05);break;case 20:a=V(.42,.30,.18);if(gr>.6f)a=V(.3,.28,.28);break;case 19:a=V(.16);break;case 21:a=V(.35,.08,.06);break;
     case 14:a=V(.46,.37,.36);{V q=p-chC;F c1=fbm(V(q.x*.10f,q.y*.10f,5),4);if(c1>.64f)a=V(.62,.50,.38);}break;case 84:if(p.x<chC.x-chW-6){a=V(.2,.2,.24);break;}a=V(.36,.31,.33);{V q=p-chC;F u=q.x*.75f+(p.y-(chT-(chT-fl)*.40f))*.66f,w=q.x*.75f-(p.y-(chT-(chT-fl)*.40f))*.66f;if((fabsf(u)<2.4f||fabsf(w)<2.4f)&&hypotf(q.x,p.y-(chT-(chT-fl)*.40f))<chW*.5f)a=V(.85,.84,.80);}break;case 85:a=V(.17,.17,.2);break;}
    a=a*g;F edge=0;if(id==1||id==3||id==5||id==7||id==9||id==11){if(gr>.66f)a=mix(a,V(.24,.17,.13),.6f);F sc=fbm(V(p.x*.12f+p.y*.3f,p.y*.1f,id),3);if(sc>.70f)a=a*.5f;}
    if(id>=70&&id<=75&&fabsf(sinf(p.x*.12f+1.1f))>.94f&&id!=70&&id!=72)a=V(.6,.6,.58); // tape
    F ao=1;skipLid=true;for(int i=1;i<=4;i++){F r=i*3.2f;ao-=max(0.f,(r-map(p+n*r).d)/r)*.24f;}ao=cl(ao,.12,1);
    V s=a*V(.075,.060,.105)*ao;
    auto pt=[&](V L0,V col,F fall,F wrap){V l=L0-p;F r=len(l);l=l*(1/r);F df=cl((dot(n,l)+wrap)/(1+wrap));if(df<=0)return V(0);F k=sh(p+n*.6f,l,r-7);return a*col*(df*k/(1+r*r/(fall*fall)));};
    F lz=62;V la(A.lampA-A.cx,A.cy-A.beam+(A.tall?18:16),lz);s=s+pt(la,V(2.05,1.62,1.02),A.tall?66:74,.15f);s=s+pt(V(la.x*.8f,la.y+30,150),V(.62,.48,.33),130,.35f);
    if(on){V lb(A.lampB-A.cx,A.cy-A.beam+(A.tall?18:16),lz);s=s+pt(lb,V(1.75,1.68,1.45),A.tall?66:74,.15f);s=s+pt(V(lb.x*.8f,lb.y+30,150),V(.42,.40,.34),130,.3f);}
    // glow of the monitor and small displays
    F my=A.cy-(A.mon.y0+A.mon.y1)/2,mh=(A.mon.x1-A.mon.x0)*.36f;for(int i=-1;i<2;i++)s=s+pt(V(i*mh,my-6,34),V(.62,.36,.50)*.62f,A.tall?62:52,.05f);
    auto gl=[&](R4 r,F w){V q((r.x0+r.x1)/2-A.cx,A.cy-(r.y0+r.y1)/2,24);V l=q-p;F rr=len(l);F df=max(dot(n,l*(1/rr)),0.f);s=s+a*V(.30,.62,.75)*(df*w/(1+rr*rr/260));};
    gl(A.lsS,.8f);gl(A.shpS,.6f);{V q((A.logS.x0+A.logS.x1)/2-A.cx+0.f,A.cy-A.logS.y0+6,36);V l=q-p;F rr=len(l);F df=max(dot(n,l*(1/rr)),0.f);s=s+a*V(.62,.58,.50)*(df*.85f/(1+rr*rr/420));}{F q0=A.tall?1.14f:1;for(int i=-1;i<2;i++){V pl(podX+i*podL*.55f,fl+(18+8)*q0,podZ);V l=pl-p;F rr=len(l);F df=cl((dot(n,l*(1/rr))+.25f)/1.25f);s=s+a*V(.12,.24,.62)*(df*(1-.35f*lidT)*.95f/(1+rr*rr/(200*q0*q0)));}}for(int i=0;i<3;i++)gl(A.stS[i],.6f);
    {V hv=norm(norm(la-p)-d);F sp=powf(max(dot(n,hv),0.f),id==64?40:22);if(id==54||id==64||id==51||id==81||id==1||id==5)s=s+V(1,.85,.6)*(sp*(id==64?.8f:.28f)*sh(p+n*.6f,norm(la-p),len(la-p)-7));}
    if(id==64){s=s+V(.05,.16,.26)*(.6f+.4f*n.x);}
    if(id==86)s=V(.25,.55,1.0)*.9f;if(id==87)s=V(.16,.36,.85)*(.6f+.5f*(sinf(p.x*2.4f)>0));if(id==58)s=V(1,.93,.72);if(id==59)s=on?V(.98,.97,.86):V(.17,.16,.18);if(id==16)s=V(.02,.015,.03);
    if(gls){F q0=A.tall?1.14f:1;V q=(gp-V(podX,fl,podZ))*(1/q0);F L0=podL/q0;V dv=norm(V(0,d.y,d.z));V uv=norm(V(0,1,0)-dv*dv.y);F vv=(dot(q-V(0,18,0),uv)-(A.tall?1.4f:3.2f))/(A.tall?1.0f:1.02f);
      F wob=1.1f*(fbm(V(q.x*.22f,vv*.25f,3),3)-.5f)*2;F bx=q.x+wob,bz=vv+wob*.6f;auto bl=[&](F x0,F z0,F x1,F z1,F r){return cap(V(bx,bz,0),V(x0,z0,0),V(x1,z1,0),r);};
      F m=len(V((bx+L0-11.5f)*.90f,bz,0))-3.3f;m=min(m,bl(-L0+15,0,-L0+18,0,1.2f));F t2=smin(bl(-L0+20,-2.6f,-L0+20,2.6f,2.2f),bl(-L0+21,0,-3,0,3.0f),2.0f);m=smin(m,t2,.8f);m=smin(m,bl(-L0+20,-4.2f,-L0+31,-6.6f,1.05f),.8f);m=smin(m,bl(-L0+31,-6.6f,2,-5.6f,.95f),.6f);m=smin(m,bl(-L0+20,4.2f,-L0+31,6.6f,1.05f),.8f);m=smin(m,bl(-L0+31,6.6f,2,5.6f,.95f),.6f);m=smin(m,bl(-3,-1.8f,L0-9,-4.0f,1.7f),.9f);m=smin(m,bl(-3,1.8f,L0-9,4.0f,1.7f),.9f);
      F in=ss(.35f,1,lidT);F body=ss(1.9f,-1.4f,m)*in;F sm=fbm(V(q.x*.06f,vv*.55f,6),4),sm2=fbm(V(q.x*.5f+vv*.2f,vv*.05f,16),3);F edge=ss(L0+1,L0-14,fabsf(q.x))*ss(13,5,fabsf(bz));
      V back=V(.080,.165,.40)*(edge*(.80f+.35f*sm)*(.30f+.70f*in));back=mix(back,V(.010,.015,.038),body*.93f);
      s=s*V(.15,.19,.29)*(1-.80f*in)+V(.010,.016,.040)+back+V(.05,.07,.12)*(ss(.6,.85,sm2)*.45f)+V(.03,.045,.09)*(ss(.5,.75,sm)*.5f);
      V hv=norm(norm(la-gp)-d);F sp=powf(max(dot(gn,hv),0.f),26);s=s+V(.9,.8,.6)*(sp*.12f)+V(.30,.38,.62)*(powf(1-fabsf(dot(gn,d)),3)*.35f);V mo=norm(V(0,my,34)-gp);s=s+V(.5,.32,.45)*(powf(max(dot(gn,norm(mo-d)),0.f),30)*.10f);}
    c=V(s.x/(1+.18f*s.x),s.y/(1+.18f*s.y),s.z/(1+.18f*s.z))*1.12f;return true;};
   lidT=0;if(ac<2){Img I=render(A.IW,A.IH,shade);save(I,string("room_")+A.n+(on?"_on":"_off"),.07f);}
   // the stasis pod with its lid at eight positions, cut out as a strip
   if(ac>1&&*av[1]=='m')continue;
   int bx0=A.ox-14,by0=A.oy+(A.tall?232:118),bw=A.tall?190:152,bh=A.tall?128:78;Img S(bw*8,bh);for(int f=0;f<8;f++){lidT=f/7.f;Img o=render(bw,bh,[&](F x,F y,V&c){return shade(x+bx0,y+by0,c);});for(int y=0;y<bh;y++)for(int x=0;x<bw;x++){int k=y*bw*8+f*bw+x;S.c[k]=o.c[y*bw+x];S.a[k]=o.a[y*bw+x];}}lidT=0;save(S,string("room_")+A.n+(on?"_pod_on":"_pod_off"),.07f);if(!on)printf("POD %s x %d y %d w %d h %d\n",A.n,bx0,by0,bw,bh);}
  // map: which thing each pixel belongs to, and where it falls on the monitor picture
  {lidT=1;FILE*f=fopen((string("raw/room_")+A.n+"_shut.rgba").c_str(),"wb");fwrite(&A.IW,4,1,f);fwrite(&A.IH,4,1,f);for(int y=0;y<A.IH;y++)for(int x=0;x<A.IW;x++){int id=0;V p,n,d;bool in=x>=A.ox-24&&x<A.ox+(A.tall?180:145)&&y>=A.oy+(A.tall?225:112);if(in)pix(x+.5f,y+.5f,id,p,n,d,true);bool t=(id==84&&p.x<chC.x-chW-6)||(id>=80&&id<=83)||id==86||id==87||id==90;unsigned char o[4]={(unsigned char)(t?130:0),0,0,255};fwrite(o,1,4,f);}fclose(f);lidT=0;}
  if(ac>1)continue;
  FILE*f=fopen((string("raw/room_")+A.n+"_map.rgba").c_str(),"wb");fwrite(&A.IW,4,1,f);fwrite(&A.IH,4,1,f);
  for(int y=0;y<A.IH;y++)for(int x=0;x<A.IW;x++){int id=0;V p,n,d;pix(x+.5f,y+.5f,id,p,n,d,true);unsigned char o[4]={0,0,0,255};int t=0;if(id>=1&&id<=12)t=id;else if(id>=60&&id<=63&&p.z>1&&p.y>wy(A.st[0].y1+2,8))t=3;else if(id==64)t=5;else if(id==65||id==66)t=7;else if(id==21)t=17;else if(id>=18&&id<=20)t=11;else if(id==84&&p.x<chC.x-chW-6)t=13;else if((id>=80&&id<=83)||id==86||id==87||id==90)t=13;else if(id==14||id==84||id==85)t=14;else if(id==15)t=15;else if(id==16)t=16;
   if(id==54&&p.z>1){for(int i=0;i<3;i++){F sx=x+.5f-A.ox,sy=y+.5f-A.oy;R4 r=A.st[i];if(sx>r.x0&&sx<r.x1&&sy>r.y0&&sy<r.y1)t=3+i*2;}F sx=x+.5f-A.ox,sy=y+.5f-A.oy;if(sx>A.log.x0&&sx<A.log.x1&&sy>A.log.y0-4&&sy<A.log.y1)t=11;}
   o[0]=t*10;if(t==16){F k=K(mz);printf("");F hw=(A.mon.x1-A.mon.x0)/2*k-2.6f,hh=(A.mon.y1-A.mon.y0)/2*k-2.4f;F u=(p.x-wx((A.mon.x0+A.mon.x1)/2,mz))/hw,v=(wy((A.mon.y0+A.mon.y1)/2,mz)-p.y)*(1-.035f*u*u)/hh;o[1]=cl(u*.5f+.5f)*255;o[2]=cl(v*.5f+.5f)*255;}fwrite(o,1,4,f);}fclose(f);printf("map %s\n",A.n);}
 // small wreck for the monitor picture
 setpal(cat({PURP,{0xffe9b4,0xd98f7a,0xb86a78,0x8d4f74,0x64406e,0xff5a3a,0xf09a3a,0xffcf5c,0x2b2230,0x1b1622}}));
 Img wi=render(110,80,stationPx(110,80,19,1.12,.2,-.5,norm(V(-.5,.75,-.25)),V(1.5,1.0,.85),V(.22,.14,.26),V(.34,.22,.34),norm(V(-.7,.2,.6)),0,0,1.2,V(.47,.28,.46),.24,[](V p){return p.y<57;}));save(wi,"wreck_small");
}
