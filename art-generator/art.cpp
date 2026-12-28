// Voidflight intro art: every layer is ray-marched from shapes, then reduced to a small palette.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <functional>
#include <string>
#include <algorithm>
using namespace std; typedef float F;
struct V{F x,y,z;V(F a=0):x(a),y(a),z(a){}V(F a,F b,F c):x(a),y(b),z(c){}};
V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}V operator*(V a,F b){return V(a.x*b,a.y*b,a.z*b);}
F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}F len(V a){return sqrtf(dot(a,a));}V norm(V a){return a*(1/(len(a)+1e-9f));}
V mix(V a,V b,F t){return a*(1-t)+b*t;}F cl(F x,F a=0,F b=1){return x<a?a:x>b?b:x;}F ss(F a,F b,F x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
V rx(V p,F a){F c=cosf(a),s=sinf(a);return V(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}V ry(V p,F a){F c=cosf(a),s=sinf(a);return V(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}V rz(V p,F a){F c=cosf(a),s=sinf(a);return V(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
V hex(unsigned h){return V(((h>>16)&255)/255.f,((h>>8)&255)/255.f,(h&255)/255.f);}
F hs(int x,int y=0,int z=0){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777216.f;}
F noise(V p,int per=0){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F fx=p.x-X,fy=p.y-Y,fz=p.z-Z;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);F r=0;
 for(int i=0;i<8;i++){int a=i&1,b=i>>1&1,c=i>>2;int xx=X+a;if(per)xx=((xx%per)+per)%per;r+=hs(xx,Y+b,Z+c)*(a?fx:1-fx)*(b?fy:1-fy)*(c?fz:1-fz);}return r;}
F fbm(V p,int o=5,int per=0){F s=0,a=.5;for(int i=0;i<o;i++){s+=a*noise(p,per);p=V(p.x*2,p.y*2+3.1f,p.z*2+1.7f);per*=2;a*=.5;}return s/(1-powf(.5,o));}
F box(V p,V b,F r=0){V q(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len(V(max(q.x,0.f),max(q.y,0.f),max(q.z,0.f)))+min(max(q.x,max(q.y,q.z)),0.f)-r;}
F cap(V p,V a,V b,F r){V pa=p-a,ba=b-a;F h=cl(dot(pa,ba)/dot(ba,ba));return len(pa-ba*h)-r;}
F cylY(V p,F r,F h){F d=sqrtf(p.x*p.x+p.z*p.z)-r,e=fabsf(p.y)-h;return min(max(d,e),0.f)+hypotf(max(d,0.f),max(e,0.f));}
struct H{F d;int m;};H U(H a,H b){return a.d<b.d?a:b;}
struct Img{int w,h;vector<V>c;vector<F>a;Img(int W,int HH):w(W),h(HH),c(W*HH),a(W*HH){}};
vector<V> pal;const int B4[16]={0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5};
void setpal(vector<unsigned> v){pal.clear();for(auto h:v)pal.push_back(hex(h));}
V q(V c,int x,int y,F sp){F d=(B4[(y&3)*4+(x&3)]+.5f)/16-.5f;c=c+V(d*sp);F bd=1e9;V b;for(V&p:pal){V e=c-p;F r=(c.x+p.x)/2;F k=(2+r)*e.x*e.x+4*e.y*e.y+(3-r)*e.z*e.z;if(k<bd){bd=k;b=p;}}return b;}
void save(Img&I,string n,F sp=.075){FILE*f=fopen(("raw/"+n+".rgba").c_str(),"wb");fwrite(&I.w,4,1,f);fwrite(&I.h,4,1,f);for(int y=0;y<I.h;y++)for(int x=0;x<I.w;x++){int i=y*I.w+x;V c=I.a[i]>=.5?q(I.c[i]*(1/max(I.a[i],.01f)),x,y,sp):V(0);unsigned char o[4]={(unsigned char)(c.x*255+.5),(unsigned char)(c.y*255+.5),(unsigned char)(c.z*255+.5),(unsigned char)(I.a[i]>=.5?255:0)};fwrite(o,1,4,f);}fclose(f);printf("%s %dx%d\n",n.c_str(),I.w,I.h);}
typedef function<bool(F,F,V&)> Px; // returns colour at a pixel position
Img render(int w,int h,Px f,int aa=2){Img I(w,h);
#pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){V s;F a=0;for(int j=0;j<aa;j++)for(int i=0;i<aa;i++){V c;if(f(x+(i+.5f)/aa,y+(j+.5f)/aa,c)){s=s+V(cl(c.x),cl(c.y),cl(c.z));a+=1;}}I.c[y*w+x]=s*(1.f/(aa*aa));I.a[y*w+x]=a/(aa*aa);}return I;}
template<class M>bool march(M&m,V o,V d,F tmax,F&t,int&id,F k=.7,int n=220){for(int i=0;i<n;i++){H h=m(o+d*t);if(h.d<.0015f*(1+t*.2f)){id=h.m;return true;}t+=h.d*k;if(t>tmax)return false;}return false;}
template<class M>V nrm(M&m,V p,F e=.004){F d=m(p).d;return norm(V(m(p+V(e,0,0)).d-d,m(p+V(0,e,0)).d-d,m(p+V(0,0,e)).d-d));}
template<class M>F shad(M&m,V p,V l,F mx,F k=.8){F t=.03;for(int i=0;i<50&&t<mx;i++){F d=m(p+l*t).d;if(d<.002)return 0;t+=max(d*k,.01f);}return 1;}
template<class M>F ao(M&m,V p,V n,F s){F a=0;for(int i=1;i<=4;i++){F r=s*i/4;a+=(r-m(p+n*r).d)/r;}return cl(1-a*.28f,.15,1);}

vector<unsigned> METAL={0x050608,0x0d1016,0x181d26,0x272e39,0x3b444f,0x56606b,0x79828a,0xa3a8a8,0xd3d2c6},
 PURP={0x0a0610,0x160c20,0x251434,0x3a2049,0x54305f,0x714574,0x925f86,0xb68095,0xd6a7a0,0xefd0ac},
 FIRE={0x2a0a0c,0x5a1410,0x962812,0xd35516,0xf6922a,0xffcf5c,0xfff2bd},
 ROCK={0x121016,0x201c26,0x332d3b,0x4a4253,0x655a6c,0x847688,0xa796a4},
 SUIT={0x2a3a40,0x48605f,0x8a8a70,0x6a4a3a,0xb07a5a};
vector<unsigned> cat(vector<vector<unsigned>> v){vector<unsigned> r;for(auto&a:v)r.insert(r.end(),a.begin(),a.end());return r;}

// ---------- station ----------
F greeb(V p,F s,F a){V c=p*s;return a*floorf(hs(floorf(c.x),floorf(c.y),floorf(c.z))*4)/4;}
F truss(V p,F L,F r){ // along x
 F d=1e9;V a=p;a.y=fabsf(a.y)-r;a.z=fabsf(a.z)-r;d=max(hypotf(a.y,a.z)-.016f,fabsf(p.x)-L);F c=.16;F u=p.x-c*roundf(p.x/c);if(fabsf(p.x)<L+.1f){d=min(d,max(box(V(u,p.y,p.z),V(.012,r,r)),-box(V(u,p.y,p.z),V(.1,r-.02f,r-.02f))));F s=p.y+(fabsf(u)*2/c-.5f)*2*r;d=min(d,max(max(fabsf(s)*.35f-.006f,fabsf(fabsf(p.z)-r)-.01f),max(fabsf(p.x)-L,fabsf(p.y)-r)));}return d;}
H ship(V p){H h={box(p,V(.30,.06,.075),.02)-greeb(p,14,.012),1};for(int i=-1;i<2;i++)h=U(h,{box(p-V(i*.17f,-.085,0),V(.07,.05,.085),.005),i?6:5});h=U(h,{box(p-V(.33,.03,0),V(.05,.05,.06),.02),3});h=U(h,{cylY(rz(p-V(-.33,0,0),1.57),.06,.05),2});return h;}
bool intact=false;V DM(.62,.42,.28);
H stationM(V p){F bd=box(p,V(1.75,1.5,.85));if(bd>.25)return{bd,0};
 H h={box(p-V(0,-.05,0),V(.42,.52,.36),.02)-greeb(p,9,.05),1};
 h=U(h,{box(p-V(0,.72,0),V(.27,.32,.24),.01)-greeb(p,6,.012),3});h=U(h,{box(p-V(-.05,1.12,.02),V(.16,.12,.14),.01),3});
 h=U(h,{box(p-V(0,.47,0),V(.52,.05,.44)),2});h=U(h,{box(p-V(0,-.62,0),V(.98,.06,.5),.01)-greeb(p,8,.02),2});
 for(int s=-1;s<2;s+=2){V a=p;a.x=a.x*s-.71f;a.z=fabsf(a.z)-.23f;F r=.205f+.012f*(fabsf(fmodf(p.y+5,.2f)-.1f)<.02f);h=U(h,{cylY(a-V(0,-.06,0),r,.46)-.02f,4});h=U(h,{cylY(a-V(0,.46,0),.08,.08),2});}
 V hp=p-V(0,-.9,0);h=U(h,{(cylY(hp,.16f+.3f*cl((hp.y+.25f)/.5f),.24))*.7f,1});h=U(h,{cylY(p-V(0,-1.22,0),.07,.16),2});
 for(int s=-1;s<2;s+=2)h=U(h,{cap(p,V(s*.75f,-.68,.2),V(s*.2f,-1.02,.1),.03),2});
 h=U(h,{truss(p-V(0,.62,0),1.62,.075),2});h=U(h,{truss(rz(p-V(0,-.62,.0),0),1.5,.05),2});
 for(int s=-1;s<2;s+=2){V a=p-V(s*1.28f,.62,0);h=U(h,{box(a,V(.07,.14,.13),.01),1});V b=a-V(0,-.24,.1);h=U(h,ship(V(b.x*s,b.y,b.z)));h=U(h,ship(V(-b.x,b.y-.55f,b.z+.1f)));h=U(h,{cap(p,V(s*1.28f,.62,0),V(s*1.28f,.95,0),.025),2});}
 h=U(h,{cap(p,V(.1,1,-.05),V(.1,1.46,-.05),.012),2});h=U(h,{cap(p,V(-.14,1.1,0),V(-.14,1.36,0),.01),2});V ds=p-V(.22,1.12,.1);h=U(h,{max(fabsf(len(ds)-.13f)-.012f,ds.y*.5f-ds.z*.8f),4});
 for(int i=0;i<3;i++)h=U(h,{cap(p,V(-.3f+i*.12f,-.5,.44),V(-.3f+i*.12f,.42,.44),.022),6});
 if(!intact){F n=(noise(p*9)-.5f)*.16f+(noise(p*22)-.5f)*.06f;F c=len(p-DM)-.42f+n;c=min(c,len(p-V(-.45,-.75,.35))-.27f+n);c=min(c,len(p-V(-1.0,.6,.1))-.13f+n);if(-c>h.d)h={-c*.8f,7};}
 return h;}
V albedo(int m,V p){F g=.8f+.35f*hs(floorf(p.x*11),floorf(p.y*11),floorf(p.z*11));F w=.75f+.5f*fbm(p*5,3);g*=w;switch(m){case 1:return V(.42,.44,.48)*g;case 2:return V(.26,.28,.32)*g;case 3:return V(.62,.62,.6)*g;case 4:return V(.55,.52,.5)*g;case 5:return V(.6,.33,.15)*g;case 6:return V(.5,.42,.25)*g;case 7:return V(.12,.1,.1)*g;}return V(.4)*g;}
Px stationPx(int w,int h,F scale,F az,F ax,F ay,V L,V Lc,V amb,V fill,V fd,F heat,F win,F hot,V haze,F hz,function<bool(V)> clip=nullptr){
 return [=](F x,F y,V&c){auto inv=[&](V p){return ry(rx(rz(p,-az),-ax),-ay);};auto m=[&](V p){return stationM(inv(p));};
 V o((x-w/2.f)/scale,(h/2.f-y)/scale,4),d(0,0,-1);if(clip&&!clip(V(x,y,0)))return false;F t=1.5;int id;if(!march(m,o,d,7,t,id,.55,320))return false;V p=o+d*t,l=inv(p),n=nrm(m,p);V a=albedo(id,l);
 F df=max(dot(n,L),0.f);if(df>0)df*=shad(m,p+n*.02f,L,2);F A=ao(m,p,n,.16);c=a*(Lc*df+amb*A+fill*(max(dot(n,fd),0.f)*A));
 F rim=powf(1-max(n.z,0.f),3);c=c+Lc*(rim*.06f*max(dot(n,L)+.3f,0.f));
 if((id==3||id==1)&&win>0){V g=l*V(26,20,26);F fx=g.x-floorf(g.x),fy=g.y-floorf(g.y),fz=g.z-floorf(g.z);F r=hs(floorf(g.x),floorf(g.y),floorf(g.z)+9);if(r<(id==3?.42f:.07f)*win&&fy>.3&&(fx>.25||fz>.25))c=V(1,.8,.45)*(.65f+.5f*hs(floorf(g.x),floorf(g.y),4));}
 if(id==7)c=c+V(1.0,.36,.08)*(hot*(.25f+1.5f*powf(noise(l*13),2.2f)));
 F un=max(-n.y,0.f);c=c+V(1,.42,.12)*(heat*powf(un,1.3f)*ss(.4,-1.2,p.y))+V(1,.4,.1)*(hot*.55f*exp(-len(l-DM)*3.2f));
 c=mix(c,haze,hz);return true;};}

// ---------- humans ----------
struct Pose{V j[14];};// 0 pelvis 1 chest 2 head 3 lsh 4 lel 5 lha 6 rsh 7 rel 8 rha 9 lkn 10 lft 11 rkn 12 rft 13 toe unused
Pose mk(F lean,F tl,F kl,F tr,F kr,F al,F el,F ar,F er){Pose P;V pe(0,.95,0);P.j[0]=pe;V up=rz(V(0,1,0),-lean);P.j[1]=pe+up*.45f;P.j[2]=pe+up*.72f+V(.05,0,0);
 auto leg=[&](F z,F t,F k,V&kn,V&ft){V a=pe+V(0,0,z);kn=a+rz(V(0,-.45,0),t);ft=kn+rz(V(0,-.46,0),t-k);};auto arm=[&](F z,F t,F e,V&s,V&l,V&h){s=pe+up*.5f+V(0,0,z);l=s+rz(V(0,-.29,0),t);h=l+rz(V(0,-.27,0),t+e);};
 leg(.1,tl,kl,P.j[9],P.j[10]);leg(-.1,tr,kr,P.j[11],P.j[12]);arm(.2,al,el,P.j[3],P.j[4],P.j[5]);arm(-.2,ar,er,P.j[6],P.j[7],P.j[8]);return P;}
F smin(F a,F b,F k){F h=cl(.5f+.5f*(b-a)/k);return b*(1-h)+a*h-k*h*(1-h);}
H human(V p,const Pose&P){const V*j=P.j;F b=len(p-j[0]);if(b>1.6f)return{b-1.3f,20};F d=cap(p,j[0],j[1],.135);d=smin(d,cap(p,j[3],j[6],.085),.08);auto L=[&](int a,int c,F r){d=smin(d,cap(p,j[a],j[c],r),.03);};
 V hl=j[0]+V(0,0,.09),hr=j[0]-V(0,0,.09);d=smin(d,cap(p,hl,j[9],.088),.04);d=smin(d,cap(p,hr,j[11],.088),.04);L(9,10,.062);L(11,12,.062);L(3,4,.058);L(6,7,.058);L(4,5,.047);L(7,8,.047);
 H h={d,20};h=U(h,{len((p-j[2])*V(1.08,.92,1.12))-.112f,21});h=U(h,{len(p-j[5])-.052f,21});h=U(h,{len(p-j[8])-.052f,21});
 V hd=j[2]+norm(j[2]-j[1])*.035f;h=U(h,{max(len(p-hd)-.128f,-dot(p-hd,norm(j[2]-j[1]))+.0f),23});
 V f(.13,0,0);h=U(h,{cap(p,j[10],j[10]+f*.9f,.062),22});h=U(h,{cap(p,j[12],j[12]+f*.9f,.062),22});h=U(h,{len(p-mix(j[1],j[0],.5))-.02f,20});return h;}
V halb(int m){return m==20?V(.42,.5,.5):m==21?V(.72,.5,.38):m==23?V(.86,.9,.88):V(.12,.12,.13);}

// ---------- corridor ----------
const F CW=3.4,CH=3.3;Pose trapP,lieP,sitP,armP;bool showB=true,onlyB=false;int armF=0;
H corr(V p){// inner room: floor 0, ceiling CH
 F rib=p.z-2.2f*roundf(p.z/2.2f);F ay=fabsf(p.x);F wl=CW-ay-(fabsf(rib)<.16f?.22f:0.f);H h={p.y-.0f+(.012f*(fmodf(p.z*6+600,1)<.3f)),10};
 F cor=(CW+CH-.8f-ay-p.y)*.707f;h=U(h,{min(wl,cor)*.8f,11});h=U(h,{(CH-p.y-(fabsf(rib)<.16f?.2f:0.f))*.8f,11});
 if(p.z<17){for(int i=0;i<3;i++)h=U(h,{hypotf(ay-1.7f-i*.26f,p.y-CH+.22f)-.09f,12});}
 F hz=p.z-(4.4f*roundf((p.z-1.1f)/4.4f)+1.1f);F rr=hypotf(hz,p.y-1.25f);F hd=max(fabsf(rr-.98f)-.13f,CW-.2f-ay-.02f);h=U(h,{hd,13});if(rr<.86f)h=U(h,{max((CW+.0f-ay)-.06f,rr-.86f),14});
 h=U(h,{box(V(hz,p.y-2.52f,ay-CW+.22f),V(.3,.07,.07)),15});
 F lz=p.z-(4.4f*roundf((p.z-3.3f)/4.4f)+3.3f);h=U(h,{box(V(p.x,p.y-CH+.1f,lz),V(.5,.06,.14),.02),16});
 h=U(h,{box(V(ay-CW+.32f,p.y-.1f,0),V(.12,.1,100)),12});
 h=U(h,{18.5f-p.z+ (fbm(p*1.3f,3)-.5f)*2.f,17});return h;}
H rubble(V p){H h={1e9,18};auto bx=[&](V c,V b,F a,F bb,F g,int m){V qv=rz(ry(rx(p-c,a),bb),g);h=U(h,{box(qv,b,.02)-.03f*noise(p*5),m});};
 auto beam=[&](V a,V b,F r){V d=b-a;F L=len(d);d=norm(d);V u=norm(V(-d.y,d.x,0)+V(.001,0,0));V w(d.y*u.z-d.z*u.y,d.z*u.x-d.x*u.z,d.x*u.y-d.y*u.x);V c=p-(a+b)*.5f;V l(dot(c,d),dot(c,u),dot(c,w));F I=min(min(box(l-V(0,r,0),V(L/2,r*.2f,r*.8f)),box(l+V(0,r,0),V(L/2,r*.2f,r*.8f))),box(l,V(L/2,r,r*.2f)));h=U(h,{I,19});};
 // left pile
 bx(V(-1.95,.35,5.3),V(.75,.32,.5),.2,.5,.25,18);bx(V(-1.75,.85,5.6),V(.55,.12,.6),.3,-.3,-.35,18);bx(V(-1.2,.45,5.5),V(.4,.07,.45),.35,.4,-.5,18);bx(V(-2.5,1.1,5.7),V(.4,.35,.4),.6,.2,.5,18);
 beam(V(-2.6,2.9,6.4),V(-.75,.25,5.0),.1);beam(V(-2.8,.2,4.9),V(-1.0,1.05,5.6),.09);
 bx(V(-1.95,.42,4.5),V(.62,.1,.5),.12,.25,-.16,18);bx(V(-2.15,.62,4.55),V(.38,.16,.36),-.2,.6,.2,18);bx(V(-1.62,.16,4.12),V(.2,.13,.16),.3,.5,.2,18);
 // right pile
 bx(V(2.1,.3,7.3),V(.7,.3,.55),.1,-.5,-.2,18);bx(V(2.3,.8,7.6),V(.5,.15,.5),.4,.3,.4,18);beam(V(2.9,2.8,8.2),V(1.0,.15,7.0),.1);
 beam(V(-.6,3.4,11),V(1.5,.1,10.4),.09);bx(V(1.4,.2,10.6),V(.5,.22,.4),.3,.4,.3,18);
 for(int i=0;i<26;i++){F a=hs(i,3),b=hs(i,7),s=.04f+.1f*hs(i,9);V c(-2.6f+a*5.2f,s*.6f,4.2f+b*6);h=U(h,{box(ry(rz(p-c,a*3),b*6),V(s,s*.6f,s*.8f),.01),18});}return h;}
V trT(V p){V l=p-V(-1.05,.16,4.75);return l;}
H people(V p){H h={1e9,20};
 {V l=p-V(-.92,.14,4.45);l=ry(l,.12);V o(-l.y,0,0);o=V(-l.y*1.f,l.x,l.z);o.y+=1.35f;H a=human(o,trapP);h=U(h,a);}          // trapped, chest up, reaching out
 {V l=p-V(1.0,.14,4.9);l=ry(l,-.35);V o=V(l.y,-l.x,l.z);o.y+=.95f;h=U(h,human(o,lieP));}              // lying unconscious
 {V l=p-V(2.55,-.72,8.9);l=V(-l.x,l.y,-l.z);h=U(h,human(l,sitP));}                                    // slumped at wall
 {V l=p-V(-1.35,.14,8.6);V o=V(l.y,l.x,-l.z);o.y+=.95f;h=U(h,human(o,lieP));}
 return h;}
Px corrPx(int w,int h,F f,bool lamps){return [=](F x,F y,V&c){V o(0,1.55,0),d=norm(V((x-w/2.f)/f,(h/2.f-y)/f,1));auto all=[&](V p){return U(corr(p),U(rubble(p),people(p)));};auto bg=[&](V p){return corr(p);};auto fg=[&](V p){return U(rubble(p),people(p));};
 F t=.4;int id;if(onlyB){if(!march(fg,o,d,16,t,id,.7,260))return false;F t2=.4;int i2;if(march(bg,o,d,19,t2,i2,.7,260)&&t2<t-.03f)return false;}else if(!march(bg,o,d,30,t,id,.7,300))return false;
 V p=o+d*t;V n=onlyB?nrm(fg,p):nrm(bg,p,.01);V a;F g=.75f+.5f*fbm(p*3,4);switch(id){case 10:a=V(.3,.31,.34);if(fabsf(fabsf(p.x)-1.9f)<.06f)a=V(.7,.55,.15);break;case 11:a=V(.44,.46,.5);{F u=p.z*1.3f,v=p.y*1.5f;if(fabsf(u-roundf(u))<.025f||fabsf(v-roundf(v))<.03f)a=a*.4f;}break;case 12:a=V(.4,.36,.32);break;case 13:a=V(.62,.45,.14);{F s=atan2f(p.y-1.25f,1)*3;if(sinf((p.z+p.y)*16)>0)a=V(.12);}break;case 14:a=V(.3,.33,.36);break;case 18:a=V(.36,.36,.38);break;case 19:a=V(.42,.34,.28);break;default:a=id>=20?halb(id):V(.3);}
 a=a*g;if(id==20){F s=fmodf((p.x+p.z*.3f+10)*5,1);if(s<.13f)a=V(.8,.8,.65);}
 F A=ao(all,p,n,.35);V s=a*V(.05,.045,.075)*(A);V fl(.4,1.4,16.5);V l=fl-p;F r=len(l);l=l*(1/r);F di=max(dot(n,l),0.f);if(di>0)di*=shad(all,p+n*.03f,l,r-1.5f);s=s+a*V(1,.42,.12)*(di*14/(3+r*r*.10f)*.55f);
 F rim=powf(1-fabsf(dot(n,d)),2.5f);if(id>=18)s=s+V(1,.4,.12)*(rim*.35f);
 if(lamps)for(int i=0;i<4;i++){V lp(0,CH-.3f,3.3f+4.4f*i);V k=lp-p;F q2=len(k);k=k*(1/q2);F e=max(dot(n,k),0.f);if(e>0)e*=shad(all,p+n*.03f,k,q2-.25f);s=s+a*V(1,.2,.13)*(e*4.2f/(.7f+q2*q2));}
 {V k=V(0,2.1f,.2f)-p;F q2=len(k);k=k*(1/q2);F e=max(dot(n,k),0.f)*.8f+.2f*A;if(onlyB||id<17)s=s+a*V(.72,.74,.70)*(e*(onlyB?(id>=20?16.f:8.f):3.2f)/(5+q2*q2)*(lamps?1.f:.7f));}
 if(id==16)s=lamps?V(1,.42,.3):V(.16,.05,.05);if(id==15){s=hs(roundf((p.z-1.1f)/4.4f),p.x>0)<.6f?V(.45,1,.55)*.8f:V(1,.25,.15);} // hatch lights
 if(id==17){F n1=fbm(V(p.x*1.1f,p.y*.8f,0),4);F e=ss(.3,.75,n1+.25f-p.y*.06f);s=mix(V(.45,.1,.04),V(1,.8,.35),e);}
 F fg2=1-expf(-max(t-4.5f,0.f)*.075f);V hz=mix(V(.17,.06,.08),V(.95,.42,.13),ss(5,18,t)*(1-.35f*cl(fabsf(p.x)/4)));s=mix(s,hz,fg2*.8f);c=s;return true;};}

// ---------- pod interior frame, 1 unit = 1 pixel ----------
Px framePx(int w,int h,F cx,F cy,F bx,F by,F R,bool lit){return [=](F x,F y,V&c){
 auto rr=[&](F px,F py,F e){F qx=fabsf(px)-bx-e+R,qy=fabsf(py)-by-e+R;return hypotf(max(qx,0.f),max(qy,0.f))+min(max(qx,qy),0.f)-R;};
 auto m=[&](V p){F d=rr(p.x,p.y,0);F base=p.z+0;{F s=34;F gx=p.x-s*roundf(p.x/s),gy=p.y-s*roundf((p.y+9)/s)+9;F gg=max(15.6f-fabsf(gx),0.f)>0&&fabsf(gy)<15.6f?0:1.6f;if(d>17)base=p.z+gg+3-2.f*floorf(hs(floorf(p.x/s+.5f),floorf((p.y+9)/s+.5f))*3);}
  H a={base*.7f,1};F ring=max(p.z-9-min(0.f,(d-3)*.0f),max(d-13,-d));F ch=(p.z-9+max(0.f,6-d)*1.1f)*.67f;a=U(a,{max(ring,ch),2});
  F s1=min(box(V(p.x,p.y-by-30,p.z-5),V(1000,3.4,3.4),2),box(V(p.x,p.y+by+84,p.z-5),V(1000,3.4,3.4),2));{F ph=by>bx?35:26;F bp=box(V(p.x,p.y+by+15+ph,p.z-3),V(bx+13,ph,5),3);a=U(a,{bp,7});a=U(a,{max(box(V(p.x,p.y+by+15+ph,p.z-4),V(bx+16,ph+3,5.5),3),-box(V(p.x,p.y+by+15+ph,p.z-4),V(bx+13,ph,40),3)),3});}a=U(a,{s1,3});F s2=box(V(fabsf(p.x)-bx-34,p.y,p.z-6),V(4,1000,5),2);a=U(a,{s2,3});
  F sx=fabsf(p.x)-bx-24+5*sinf(p.y*.045f);a=U(a,{hypotf(sx,p.z-3)-2.4f,4});a=U(a,{hypotf(sx-6,p.z-3)-1.8f,5});
  a.d=max(a.d,-d); // hole
  // bolts round the ring
  F bd=fabsf(d-8.6f);if(bd<6){F k=22;F px=p.x-k*roundf(p.x/k),py=p.y-k*roundf(p.y/k);bool hor=fabsf(p.y)>by+2;F u=hor?px:py;F q=hypotf(hypotf(u,d-8.6f),max(0.f,p.z-9)*1.6f)-2.5f;a=U(a,{q*.6f,6});}return a;};
 V o(x-cx,cy-y,60),dd(0,0,-1);F d0=rr(o.x,o.y,0);if(d0<0)return false;F t=30;int id;if(!march(m,o,dd,90,t,id,.7,200))return false;V p=o+dd*t;V n=nrm(m,p,.3);F d=d0;
 F e=.5;V og=norm(V(rr(p.x-e,p.y,0)-rr(p.x+e,p.y,0),rr(p.x,p.y-e,0)-rr(p.x,p.y+e,0),0));
 V al=id==1?V(1.12,.80,.10):id==2?V(.36,.35,.36):id==3?V(.24,.23,.25):id==7?V(.13,.125,.14):id==4?V(.4,.2,.13):id==5?V(.18,.2,.24):V(.62,.6,.56);F g=.8f+.4f*fbm(V(p.x*.12f,p.y*.12f,1),4);al=al*g;if(id==2&&fbm(V(p.x*.3f,p.y*.3f,7),3)>.62f)al=al*.6f;
 F A=1;for(int i=1;i<4;i++)A-=max(0.f,(i*3-m(p+n*(i*3.f)).d)/(i*3))*.24f;
 F w1=max(dot(n,norm(og+V(0,0,.12))),0.f)*expf(-d*.045f);V fire=lit?V(1,.33,.16):V(.75,.33,.12);V kl=norm(V(-.3,.8,.7));
 c=al*(V(.36,.34,.31)*A*.9f+V(.66,.62,.55)*(max(dot(n,kl),0.f)*A*.8f)+fire*(w1*(lit?1.15f:.6f))+fire*(expf(-d*.09f)*(lit?.28f:.14f)));
 // tiny status lights
 if(id==1&&d>40){F s=9;int ix=floorf(p.x/s),iy=floorf(p.y/s);F lx=p.x-(ix+.5f)*s,ly=p.y-(iy+.5f)*s;F r=hs(ix,iy,5);if(r<.16f&&fbm(V(ix*.16f,iy*.2f,3),2)>.6f&&fabsf(lx)<1.1f&&fabsf(ly)<1.1f)c=r<.09f?V(.95,.6,.2):r<.13f?V(.4,.85,.6):V(.9,.25,.2);}
 return true;};}
Px doorPx(int w,int h){return [=](F x,F y,V&c){auto m=[&](V p){F b=p.z;F s=p.y-26*roundf(p.y/26);b=min(b,box(V(p.x,s,p.z),V(w*.5f-14,4.5,5),2.f));b=min(b,box(V(fabsf(p.x)-w*.36f,p.y,p.z),V(5,1000,7),2));F q=hypotf(hypotf(fabsf(p.x)-w*.36f,s-13+26*(s<0)),max(0.f,p.z-7)*1.5f)-2.2f;b=min(b,q*.6f);return H{b*.8f,1};};
 V o(x-w/2.f,h/2.f-y,40);F t=20;int id;march(m,o,V(0,0,-1),60,t,id,.8,120);V p=o+V(0,0,-t);V n=nrm(m,p,.3);F g=.75f+.5f*fbm(V(x*.07f,y*.07f,3),5);V al=(p.z>3.2f?V(.23,.22,.24):V(.98,.70,.09))*g;F by=h-y;if(by<13){al=(fmodf(x+y,16)<8)?V(1.15,.85,.12)*g:V(.08,.08,.09);if(by<2)al=al*.4f;}
 F sc=fbm(V(x*.02f+y*.3f,y*.02f,9),3);if(sc>.7f)al=al*1.35f;c=al*(V(.23,.215,.195)+V(.46,.43,.39)*max(dot(n,norm(V(-.3,.8,.6))),0.f)+V(.5,.2,.1)*max(dot(n,norm(V(0,-1,.2))),0.f)*.6f);return true;};}

// ---------- planet surface ----------
F shard(F x,F w,F cs,int sd,F hmax){F b=0;int X=floorf(x/cs),W=floorf(w/cs);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int a=X+i,c=W+j;F r=hs(a,c,sd);if(r<.44f)continue;F cx=(a+.2f+.6f*hs(a,c,sd+1))*cs,cz=(c+.2f+.6f*hs(a,c,sd+2))*cs;F dx=x-cx,dz=w-cz;F hh=hmax*(.25f+.75f*powf(hs(a,c,sd+3),2.5f));F ph=hs(a,c,sd+4)*6.28f,mx=-1e9;int N=5;F lean=(hs(a,c,sd+6)-.5f)*.9f;for(int k=0;k<N;k++){F an=ph+k*6.283f/N+.5f*hs(a,c,sd+10+k);mx=max(mx,(dx*cosf(an)+dz*sinf(an))*(1.7f+lean*cosf(an)+1.3f*hs(a,c,sd+20+k)));}F v=hh-mx*hh/(cs*(.5f+.3f*hs(a,c,sd+30)));F ct=hh*(.45f+.6f*hs(a,c,sd+31));F tl=ph*2;v=min(v,ct+(dx*cosf(tl)+dz*sinf(tl))*hh/cs*.8f);b=max(b,v);}return b;}
struct Ter{F s;int sd;F amp;};
V tint(1);V sunC(1.25,.82,.62);
H podM(V p){// tiny reinforced capsule, about four metres long, lying along x
 H h={cap(p,V(-1.05,0,0),V(1.05,0,0),.98),30};F ax=fabsf(p.x);F r=hypotf(p.y,p.z);for(F c:{.0f,.62f,1.24f})h=U(h,{max(fabsf(ax-c)-.09f,r-1.08f)*.9f,31});for(int i=0;i<6;i++){F a=i*1.0472f+.52f;V l=V(p.x,p.y*cosf(a)+p.z*sinf(a),-p.y*sinf(a)+p.z*cosf(a));h=U(h,{box(l-V(0,1.03,0),V(1.4,.09,.11),.03),31});}
 h=U(h,{cylY(rx(p-V(.31,.12,-1.0),1.5708),.36,.12),32});h=U(h,{cylY(rx(p-V(.31,.12,-1.08),1.5708),.25,.06),33});h=U(h,{box(p-V(-.95,.95,.0),V(.3,.2,.32),.05),32});h=U(h,{cap(p,V(-.8,1,.1),V(-.8,2.35,.1),.045),32});h=U(h,{len(p-V(-.8,2.4,.1))-.09f,34});h=U(h,{box(p-V(1.98,0,0),V(.12,.45,.45),.05),32});return h;}
void rocks(string name,int w,int up,int dn,int sd,F camH,F f,F zn,F zf,F cs,F hm,F hz0,F hz1,V haze,F bright,bool withPod,F podx,F podz){
 auto hgt=[=](F x,F z){F w2=logf(max(z,.5f))*12;F k=powf(max(z,1.f)/12,.75f);F rg=1-fabsf(2*fbm(V(x*.13f+w2*.05f,w2*.16f,sd+2),5)-1);F b=.8f*(fbm(V(x*.16f,w2*.22f,sd),4)-.5f)+1.5f*powf(max(rg-.45f,0.f)*1.8f,3.f)*(withPod?.15f+.85f*ss(1.5,5,hypotf(x-podx,z-podz)):1.f);F s=max(shard(x,w2,cs,sd,hm),max(shard(x+3,w2+1,cs*.42f,sd+50,hm*.4f),shard(x,w2,cs*.17f,sd+90,hm*.12f)));if(withPod){F e=ss(1.1,3.2,hypotf((x-podx)*.75f,(z-podz)*.9f));s*=.12f+.88f*e;F fr=box(V((x-podx),0,z-podz+2.3f),V(2.1,1,.35));{F q=max(fabsf(x-podx+1.75f)*1.25f+(x-podx+1.75f)*.35f,0.f)+fabsf(z-podz+.95f)*.8f;s=max(s,1.75f-q*2.1f);}s=max(s,ss(.9,0,fr)*(.12f+1.1f*shard(x+2,z*1.4f,1.3,sd+7,1.0)+.5f*shard(x,z,.5,sd+8,.5)));}return (b+s)*k;};
 Img I=render(w,up+dn,[=](F x,F y,V&c){V o((x-w/2.f)/11.5f,camH,0);F yy=(y-up)/f;V d(0,-yy,1);auto top=[&](F t){V p=o+d*t;return p.y-hgt(p.x,p.z);};
  F t=zn,pt=zn;bool hit=false;V pc(podx,hgt(podx,podz)+.62f,podz);auto pm=[&](V p){return podM(rz(p-pc,.17));};
  while(t<zf){F dd=top(t);if(dd<0){F a=pt,b=t;for(int i=0;i<10;i++){F mm=(a+b)/2;(top(mm)<0?b:a)=mm;}t=b;hit=true;break;}pt=t;t+=max(.012f*t*.35f,min(dd*.12f,.3f));}
  V L=norm(V(-.55,.55,.62));V Lc=sunC;
  if(withPod){V nd=norm(d);F k=len(d);F tp=(podz-3.2f)*k;int id;if(march(pm,o,nd,(podz+3)*k,tp,id,.85,120)&&(!hit||tp/k<t)){V p=o+nd*tp;V n=nrm(pm,p,.01);F A=ao(pm,p,n,.3);F g=.7f+.6f*fbm(p*3,4);V a=id==30?V(1.75,1.27,.12):id==31?V(.24,.23,.26):id==32?V(.26,.25,.28):V(.3);a=a*g;{V q=rz(p-pc,.17);if(id==30){F so=max(ss(.5,.1,len(q-V(-1.45,.35,-.75))),ss(.42,.1,len(q-V(.95,.55,-.8))));a=mix(a,V(.10,.08,.09),so*.8f*ss(.35,.6,fbm(q*5,3)));}}V l0=norm(V(-.6,.75,-.35));c=a*((id==30?V(.42,.38,.34):V(.36,.24,.42))*A+Lc*(max(dot(n,L),0.f)*shad(pm,p+n*.03f,L,4))*.9f+V(.75,.55,.6)*(max(dot(n,l0),0.f)*.75f));
    if(id==33)c=V(1,.99,.93);if(id==34)c=V(1,.3,.2);return true;}}
  if(!hit)return false;V p=o+d*t;F e=.035f*max(1.f,p.z/12);F h0=hgt(p.x,p.z);V n=norm(V(-(hgt(p.x+e,p.z)-h0)/e,1,-(hgt(p.x,p.z+e)-h0)/e));
  F s=1;{F q2=.08;for(int i=0;i<44;i++){V r=p+L*q2;if(r.y<hgt(r.x,r.z)){s=0;break;}q2+=.05f+q2*.09f;}}if(s>0&&withPod)s*=shad(pm,p+V(0,.05,0),L,5);
  F g=.7f+.6f*fbm(V(p.x*2.4f,p.y*3,p.z*2),4);V a=mix(V(.46,.455,.47),V(.47,.42,.49),fbm(V(p.x*.4f,p.z*.4f,2),3))*(g*bright);V side=norm(V(-.8,.5,-.5));
  F cav=ss(-.4,1.2,p.y);c=a*(V(.25,.16,.32)*(.55f+.6f*max(n.y,0.f))*(.55f+.45f*cav)+Lc*(max(dot(n,L),0.f)*s*1.05f)+V(.5,.36,.52)*(max(dot(n,side),0.f)*.55f));
  if(withPod){V gl=V(podx+.31f,pc.y+.1f,podz-1.1f)-p;F r=len(gl);c=c+a*V(.95,.92,.85)*(max(dot(n,gl*(1/r)),0.f)*1.6f/(.5f+r*r));}
  F zt=cl((logf(p.z)-logf(zn))/(logf(zf)-logf(zn)));c=mix(c*tint,haze,hz0+(hz1-hz0)*zt*zt);return true;});save(I,name);}

int main(int ac,char**av){string only=ac>1?av[1]:"";auto want=[&](string s){return only==""||only.find(s)!=string::npos;};
 V HZ(.44,.27,.45);
 if(want("a")){ // the fall
  setpal(cat({METAL,PURP,FIRE,{0x05040a,0x0b0914}}));
  Img st=render(480,900,[](F x,F y,V&c){F n=fbm(V(x*.007f+y*.004f,y*.006f,4),6);F b=ss(.45,.8,n)*ss(.35,.6,fbm(V(x*.02f,y*.02f,8),5));c=V(.016,.013,.032)+V(.13,.06,.17)*b;return true;},1);
  for(int i=0;i<1100;i++){int x=hs(i,1)*480,y=hs(i,2)*900;F b=powf(hs(i,3),5);V c=mix(V(.24,.2,.32),mix(V(.85,.8,.75),V(.8,.65,.75),hs(i,4)),b);st.c[y*480+x]=c;if(b>.75&&x>0&&x<479&&y>0&&y<899)for(int k:{-1,1,-480,480})st.c[y*480+x+k]=V(.24,.15,.32);}save(st,"stars",.04);
  setpal(cat({PURP,{0x1d1029,0x2f1a3c,0x46284f,0x633a63,0x835075,0xa67089,0xc89699,0xe6c3a6}}));Img pl=render(560,330,[](F x,F y,V&c){F R=430,dx=x-280,dy=y-22-R,r=hypotf(dx,dy);if(r>R+14)return false;V L=norm(V(-.55,.75,.25));if(r>R){F a=(r-R)/14;V n(dx/r,-dy/r,0);F l=ss(-.2,.9,dot(n,L));F br=(B4[((int)y&3)*4+((int)x&3)]+.5f)/16;if(powf(1-a,1.6f)*(.25f+.75f*l)<br)return false;c=mix(V(.33,.19,.37),V(.84,.65,.63),l*(1-a));return true;}
   F z=sqrtf(R*R-r*r);V n(dx/R,-dy/R,z/R);V p=n*7;F w=fbm(p+V(3,1,0),5);F k=fbm(V(p.x*1.1f+w*3.2f,p.y*3.4f+w*2.2f,p.z*1.2f),6);F k2=fbm(V(p.x*5+k*4,p.y*9,p.z*4),4);F l=cl(dot(n,L)*1.05f+.12f);V a=mix(V(.27,.15,.33),V(.80,.56,.6),ss(.3,.72,k*.8f+k2*.22f));a=mix(a,V(.33,.29,.36),ss(.56,.7,w)*.5f);F rim=powf(1-n.z,2.2f);c=a*(.12f+l*1.02f)+V(.5,.33,.45)*(rim*(.12f+l*.65f));return true;},1);save(pl,"planet",.05);setpal(cat({METAL,PURP,FIRE,{0x05040a,0x0b0914}}));
  V L=norm(V(-.65,.55,.5));auto s=stationPx(250,250,68,.33,.38,-.62,L,V(1.5,1.38,1.25),V(.12,.12,.19),V(.5,.28,.46),norm(V(.2,-1,.2)),1.25,1,1.35,V(0),0);
  Img si=render(250,250,s);save(si,"station");
  // tumbling debris: 6 kinds, 8 turns each, 26px cells
  Img de(26*8,26*6);for(int k=0;k<6;k++)for(int r=0;r<8;r++){F a=r*.7854f;auto m=[&](V p){p=rx(ry(rz(p,a),a+k),k*1.3f);F d;if(k==0)d=truss(p,.8,.14);else if(k==1)d=box(p,V(.7,.5,.05))-greeb(p,5,.05);else if(k==2)d=max(fabsf(cylY(p,.45,.6))-.04f,p.x-.1f);else if(k==3)d=box(p,V(.35,.3,.4))-greeb(p,6,.07);else if(k==4)d=min(box(p,V(.8,.06,.2)),box(p-V(.3,.2,0),V(.1,.3,.15)));else d=box(p,V(.5,.35,.3),.1)-.2f*noise(p*4);return H{d,1};};
   Img o=render(26,26,[&](F x,F y,V&c){V O((x-13)/12.5f,(13-y)/12.5f,3);F t=1;int id;if(!march(m,O,V(0,0,-1),5,t,id,.5,150))return false;V p=O+V(0,0,-t);V n=nrm(m,p);c=V(.42,.43,.46)*(V(1.4,1.25,1.1)*max(dot(n,L),0.f)+V(.13,.12,.2)+V(1,.42,.15)*max(-n.y,0.f)*.8f);return true;});for(int y=0;y<26;y++)for(int x=0;x<26;x++){de.c[(k*26+y)*208+r*26+x]=o.c[y*26+x];de.a[(k*26+y)*208+r*26+x]=o.a[y*26+x];}}save(de,"debris");
 }
 if(want("b")){ // inside the pod
  setpal(cat({METAL,FIRE,SUIT,{0x1c0a10,0x35101a,0x541a1e,0x7a2a22,0x120a0e,0x231418,0x3a2220,0x5a3428,0x8a5030,0xb8733a,0x6fdc8c,0x2c6a48,0xb03326,0xe0523a}}));
  lieP=mk(.08,.3,.6,-.05,.2,.25,.35,-.2,.3);trapP=mk(0,.1,.2,-.1,.2,2.6,.35,2.9,.2);sitP=mk(-.12,1.45,.35,1.3,.1,.3,.5,.1,.4);sitP.j[2]=sitP.j[2]+V(.13,-.05,0);
  if(ac<3)for(int l=0;l<2;l++){onlyB=false;Img a=render(330,300,corrPx(330,300,172,l));save(a,l?"hall_on":"hall_off");onlyB=true;Img b=render(330,300,corrPx(330,300,172,l));save(b,l?"crew_on":"crew_off");}
  struct R{const char*n;F s;F fog;};if(ac<3)for(R r:{R{"run_near",31,.12},R{"run_mid",20,.3},R{"run_far",13.5,.5}}){int cw=ceilf(r.s*1.7f),ch=ceilf(r.s*2.0f);Img o(cw*8,ch);for(int k=0;k<8;k++){F ph=k*.7854f;auto kn=[](F a){return .22f+1.25f*max(0.f,cosf(a+.25f));};Pose P=mk(.28,.2f+.8f*sinf(ph),kn(ph),.2f-.8f*sinf(ph),kn(ph+3.1416f),-.95f*sinf(ph),1.5,.95f*sinf(ph),1.5);F bob=.05f*fabsf(cosf(ph));auto m=[&](V p){return human(p,P);};
    Img f=render(cw,ch,[&](F x,F y,V&c){V O((x-cw/2.f)/r.s-.0f,(ch-y)/r.s-.02f-bob,3);O.x+=.05f;F t=1.2;int id;if(!march(m,O,V(0,0,-1),5,t,id,.8,120))return false;V p=O+V(0,0,-t);V n=nrm(m,p);V a=halb(id);if(id==20&&(fabsf(p.y-1.22f)<.035f||fabsf(p.y-.62f)<.0f))a=V(.85,.85,.7);F rim=powf(1-max(n.z,0.f),1.6f);c=a*(V(.34,.31,.34)+V(.5,.5,.48)*max(dot(n,norm(V(.2,.3,.9))),0.f)*.8f+V(.9,.3,.2)*max(n.y,0.f)*.7f)+V(1,.45,.14)*(rim*.75f);c=mix(c,V(.75,.33,.12),r.fog*.6f);return true;},3);
    for(int y=0;y<ch;y++)for(int x=0;x<cw;x++){o.c[y*cw*8+k*cw+x]=f.c[y*cw+x];o.a[y*cw*8+k*cw+x]=f.a[y*cw+x];}}save(o,r.n);}
  setpal({0x06060a,0x0e0d11,0x18171c,0x242329,0x333138,0x47444c,0x5f5b61,0x7c777a,0x1c1408,0x30220b,0x4a350f,0x684a12,0x886115,0xa97b19,0xca9a1d,0xe8b926,0xf7d24a,0x5a1410,0x962812,0xd35516,0xe8772a,0xf6922a,0x7a3c12,0xb05a16,0x3a1a10,0x6fdc8c,0xe0523a});for(int l=0;l<2;l++){Img a=render(480,320,framePx(480,320,240,130,118,64,26,l));save(a,l?"frameL_on":"frameL_off");Img b=render(340,520,framePx(340,520,170,220,72,112,26,l));save(b,l?"frameP_on":"frameP_off");}
  Img d=render(240,132,doorPx(240,132));save(d,"doorL");Img e=render(148,228,doorPx(148,228));save(e,"doorP");
 }
 if(want("m")){ // main menu, dusk
  vector<unsigned> DK={0x07050f,0x0d0919,0x150e26,0x1f1435,0x2b1a45,0x3a2256,0x4c2b63,0x64366c,0x823f6c,0xa34c64,0xc8605a,0xe67d4e,0xf6a24c,0xffc968,0xffeaa8};
  setpal(DK);
  if(ac<3||*av[2]=='k'){Img sk=render(760,400,[](F x,F y,V&c){F hx=280,hy=340;F e=(hy-y)/340;V top(.030,.020,.070),mid(.115,.065,.21),low(.36,.17,.36);c=e>.4f?mix(mid,top,ss(.3,1.,e)):mix(low,mid,ss(-.04,.42,e));
    F dx=(x-hx)*.62f,dy=y-(hy-8);F r=hypotf(dx,dy);c=c+V(.95,.38,.14)*(expf(-r*.017f)*.75f)+V(.7,.45,.15)*(expf(-r*.05f)*.6f);
    F b=fbm(V(x*.006f,y*.034f,13),6),b2=fbm(V(x*.017f+b*2,y*.075f,15),5);F nr=expf(-r*.009f);c=mix(c,V(.09,.045,.16),ss(.5,.75,b)*.55f);c=mix(c,mix(V(.24,.12,.32),V(.95,.45,.25),nr),ss(.52,.78,b2)*.38f);
    F sr=hypotf(x-hx,y-(hy-6));if(sr<24)c=mix(V(1,.86,.55),V(.98,.62,.3),ss(.35,.7,fbm(V(x*.02f,y*.18f,9),4)));return true;},1);
  for(int i=0;i<450;i++){int x=hs(i,21)*760,y=hs(i,22)*235;if(hs(i,24)<y/300.f)continue;F b=powf(hs(i,23),3);sk.c[y*760+x]=mix(V(.25,.17,.35),V(.95,.85,.9),b);}save(sk,"dusk",.05);
  tint=V(.40,.32,.52);sunC=V(1.9,.75,.42);V dz(.33,.14,.28);
  rocks("dusk_far",760,90,30,31,1.4,70,16,50,8.5,5.2,.35,.7,dz,1,false,0,0);
  rocks("dusk_ground",760,60,120,17,1.7,120,2.2,90,3.3,2.3,.0,.45,dz,1.1,false,0,0);tint=V(1);sunC=V(1.25,.82,.62);
  setpal(cat({DK,{0xff5a3a,0x2a2230,0x3b3040,0x55445a}}));
  Img wi=render(270,190,stationPx(270,190,29,1.12,.2,-.5,norm(V(.55,.35,-.75)),V(1.6,.62,.30),V(.13,.09,.20),V(.26,.14,.26),norm(V(-.7,.2,.6)),0,0,1.25,V(.24,.10,.22),.32,[](V p){return p.y<122+6*(fbm(V(p.x*.05f,3,1),3)-.5f)*2;}));save(wi,"dusk_wreck");}
  setpal({0x07060b,0x100e15,0x1a1720,0x26222c,0x35303a,0x48414b,0x625863,0x857985,0x1c1408,0x33230a,0x4f380d,0x6f4f10,0x926912,0xb78615,0xdba416,0xf7c21c,0xffdc4e,0xfff0a0,0xfffdf0,0xe6dcc8,0xc8605a,0xe67d4e,0xff5a3a,0x7a3a1c,0xb05a24});
  // close-up of the pod, looking up at it; 76 pixels to the metre
  auto dent=[](V p){auto g=[&](V c,F r,F d){V e=p-c;return d*expf(-dot(e,e)/(r*r));};return g(V(-1.72,.42,-.62),.27,.15f)+g(V(-1.35,-.35,-.92),.24,.11f)+g(V(.92,.62,-.78),.22,.12f)+g(V(1.75,.1,-.65),.3,.14f);};
  auto big=[=](V p){H h={(cap(p,V(-1.05,0,0),V(1.05,0,0),.98)+dent(p))*.85f,30};F ax=fabsf(p.x),rr=hypotf(p.y,p.z);{F ba=atan2f(p.y,-p.z);F bw=.15f*expf(-powf((ba-.62f)/.17f,2));for(F c:{-1.24f,-.62f,.0f,.62f,1.24f}){F w=c==-.62f?bw:0,o=c==-.62f?bw*.7f:0;h=U(h,{max(fabsf(p.x-c+w)-.085f,rr-1.08f-o)*.75f,31});}}
   for(int i=0;i<6;i++){F a=i*1.0472f+.52f;V l=V(p.x,p.y*cosf(a)+p.z*sinf(a),-p.y*sinf(a)+p.z*cosf(a));h=U(h,{box(l-V(0,1.03,0),V(1.4,.075,.1),.03),31});}
   F an=atan2f(p.y-.0f,-p.z);{F pl=max(max(fabsf(p.x+.64f)-.63f,fabsf(an-.30f)*1.1f-.235f),max(rr-1.135f,.9f-rr));h=U(h,{pl*.8f,35});}
   {F ho=max(max(fabsf(p.x+.31f)-.185f,fabsf(an-.70f)-.135f),.80f-rr);h.d=max(h.d,-ho*.8f);if(rr<.97f&&ho<.02f)h.m=37;for(int i=0;i<3;i++){V q=p-V(-.42f+i*.10f,.62f,-.80f);F wv=.035f*sinf(p.y*22+i*2);h=U(h,{max(hypotf(q.x+wv,rr-.99f)-.014f,fabsf(an-.70f)-.15f)*.6f,38+i});}V c=rz(rx(p-V(.02,.80,-1.02),-.55),-.95);h=U(h,{box(c-V(-.10,-.03,0),V(.175,.135,.012),.01)*.8f,35+4+3});}
   {F u=p.x-.31f*roundf(p.x/.31f);for(F q:{.52f,-.527f}){F w=(an-q)*1.08f;if(ax<1.35f)h=U(h,{len(V(u,w,rr-1.13f))-.026f,36});}for(F c:{.62f,1.24f}){F st=.2618f;F k=an-st*roundf(an/st);h=U(h,{len(V(ax-c,k*1.08f,rr-1.08f))-.024f,36});}}
   h=U(h,{cylY(rx(p-V(.35,.24,-.99),1.5708),.34,.13)-.02f,32});h=U(h,{cylY(rx(p-V(.35,.24,-1.08),1.5708),.235,.06),33});for(int i=0;i<10;i++){F a=i*.6283f;h=U(h,{len(p-V(.35f+.3f*cosf(a),.24f+.3f*sinf(a),-1.14))-.026f,36});}
   h=U(h,{box(p-V(-.95,1.0,.0),V(.3,.17,.32),.05),32});h=U(h,{cap(p,V(-.8,1,.1),V(-.76,1.22,.08),.026),32});h=U(h,{min(cap(p,V(-.76,1.22,.08),V(-.62,1.30,-.02),.024),cap(p,V(-.62,1.30,-.02),V(-.47,1.20,-.16),.022)),32});h=U(h,{len(p-V(-.45,1.18,-.18))-.05f,34});h=U(h,{cap(p,V(-1.1,1.1,.1),V(-1.2,1.27,.1),.016),32});h=U(h,{box(p-V(1.98,0,0),V(.12,.45,.45),.05),32});return h;};
  setpal({0x07060b,0x100e15,0x1a1720,0x26222c,0x35303a,0x48414b,0x625863,0x857985,0x1c1408,0x33230a,0x4f380d,0x6f4f10,0x926912,0xb78615,0xdba416,0xf7c21c,0xffdc4e,0xfff0a0,0xfffdf0,0xe6dcc8,0xc8605a,0xe67d4e,0xff5a3a,0x7a3a1c,0xb05a24,0x150e26,0x1f1435,0x2b1a45,0x3f2852,0x5a3a62,0x7d4a68,0xa9606a,0x3d6a7a,0x9fb0b0});
  const F TILT=.175f,PIT=.20f;auto body=[=](V p){return rx(rz(p,TILT),PIT);};
  struct Sh{V a;F h,r,ph,lx,lz;};const Sh SH[]={{V(-1.86,.20,-1.22),1.5,1.15,.5,-.2,0},{V(-1.42,-.22,-1.42),1.2,1.2,2.1,.35,0},{V(-2.35,-.18,-1.1),1.3,.9,1.9,-.3,0},{V(-2.45,-.62,-1.0),1.2,.9,1.3,-.4,.1},{V(-.85,-.95,-1.5),1.0,1.3,.2,.3,0},{V(-.1,-1.12,-1.45),.8,1.2,2.9,-.2,0},{V(.75,-.98,-1.4),.9,1.3,1.0,.2,0},{V(1.45,-.62,-1.35),1.1,1.1,2.4,-.3,0},{V(2.05,-.35,-1.1),1.2,1.0,.7,.35,0},{V(-2.2,-.95,-1.6),.9,1.2,2.6,0,0},{V(1.75,-1.05,-1.65),.8,1.3,.1,0,0}};
  auto rock=[=](V p){F d=1e9;for(auto&q:SH){V e=p-q.a;F m=-1e9;for(int k=0;k<6;k++){F an=q.ph+k*1.0472f+.9f*hs(k,int(q.ph*10),3);F vr=q.r*(.35f+1.0f*hs(k,int(q.ph*10),5));V n=norm(V(cosf(an)*q.h+q.lx*.4f,vr,sinf(an)*q.h));m=max(m,dot(e,n));}m=max(m,dot(e-V(0,-.07f,0),norm(V(.35f*cosf(q.ph*3),1,.3f*sinf(q.ph*3)))));d=min(d,m);}{V u=p*3.4f;F f1=fabsf(noise(u)-.5f),f2=fabsf(noise(u*2.3f+V(4))-.5f);d+=.10f*f1+.05f*f2-.03f;}return d*.85f;};
  Img pd=render(370,290,[&](F x,F y,V&c){auto m=[&](V p){H h=big(body(p));h=U(h,{rock(p)*.85f,50});return h;};V o((x-185)/76.f,(185-y)/76.f,-4),d(0,0,1);F t=1.5;int id;if(!march(m,o,d,7,t,id,.6,340))return false;V p=o+d*t;V n=nrm(m,p,.006);V l=body(p);
   V sun=norm(V(-.85,.18,.35)),key=norm(V(-.45,.55,-.7));F A=ao(m,p,n,.16);F g=.78f+.44f*fbm(l*3.2f,5);
   if(id==50){F g2=.65f+.7f*fbm(V(p.x*3,p.y*5,p.z*3),5);V a=V(.46,.41,.50)*g2;F sd=max(dot(n,sun),0.f);if(sd>0)sd*=shad(m,p+n*.03f,sun,4);c=a*(V(.22,.15,.33)*A+V(.60,.44,.62)*(max(dot(n,key),0.f)*A)+V(2.2,.95,.55)*sd);c=c*mix(V(.35,.3,.45),V(1),ss(-1.35,-.6,p.y));return true;}
   bool ye=id==30||id==35||id==42;V a=ye?V(1.05,.74,.07):id==31?V(.20,.19,.23):id==32?V(.24,.23,.27):id==36?V(.55,.53,.52):id==37?V(.03,.028,.04):id==38?V(.95,.35,.12):id==39?V(.2,.5,.6):id==40?V(.75,.7,.6):V(.3);a=a*g;
   if(id==30||id==35){F gr=fbm(V(l.x*7,l.y*2.2f,l.z*2),5);a=a*(1-.45f*ss(.52,.75,gr)*(id==35?.2f:1.f));F sc=fbm(V(l.x*3+l.y*14,l.y*5,2),3);if(sc>.72f&&id==30)a=a*.45f;}
   // scorch marks and bare-metal scratches
   {auto so=[&](V q,F r){return ss(r,r*.15f,len((l-q)*V(1,1.25,1)))*ss(.18,.5,fbm(l*6+V(3),4));};F k=max(max(so(V(-1.5,.55,-.6),.62),so(V(-.31,.72,-.75),.50)*(id==35?.35f:1.f)),max(so(V(1.0,-.1,-1.0),.6),so(V(-1.75,-.3,-.6),.5)*.8f));if(id==30||id==31||id==35||id==42)a=mix(a,V(.055,.045,.055),k*.88f);
    if(id==30){F u=l.x*.55f+l.y;F sl=fbm(V(l.x*1.6f,u*26,5),2);F zone=max(ss(.5,.1,len(l-V(-1.55,-.05,-.8))),ss(.45,.1,len(l-V(.95,.3,-.95))));if(sl>.66f&&zone>.25f)a=V(.62,.60,.60)*g;}}
   F sd=max(dot(n,sun),0.f);if(sd>0)sd*=shad(m,p+n*.03f,sun,4);c=a*((ye?V(.33,.29,.33):V(.26,.21,.34))*A+V(.72,.62,.60)*(max(dot(n,key),0.f)*(.5f+.5f*A))+V(1.5,.95,.50)*sd);c=c+V(1,.45,.2)*(powf(1-fabsf(n.z),4)*.35f*max(-n.x+.2f,0.f));
   if(id==33){V w=l-V(.35,.24,0);F q=hypotf(w.x,w.y);c=mix(V(1,.99,.93),V(.90,.82,.70),ss(.05,.24,q));V im(w.x+.09f,w.y-.05f,0);F R=hypotf(im.x,im.y),th=atan2f(im.y,im.x)+.07f*sinf(R*40);F st=6.2832f/7;F k=floorf(th/st),f=th-(k+.5f)*st-(hs(int(k)+20,3)-.5f)*.5f;F ln=.10f+.34f*hs(int(k)+20,7);if((fabsf(f)*R<.0085f&&R<ln+.12f)||R<.018f)c=V(.13,.11,.17);}
   else{V gl=V(.35,.24,-1.45)-l;F r2=dot(gl,gl);c=c+a*V(.9,.85,.75)*(.10f/(.06f+r2));}
   if(id==35)c=c*1.18f;if(id==34)c=V(1,.32,.2);c=c*mix(V(.45,.38,.5),V(1),ss(-1.05,-.1,p.y));return true;});if(1){save(pd,"menu_pod",.06);}
  setpal({0x05040a,0x0b0814,0x140d20,0x1f1430,0x2e1c40,0x44284f,0x6a3a58,0x9a5458});Img mf=render(560,46,[](F x,F y,V&c){F X=x/11.5f;F h=0;for(int k=0;k<3;k++)h=max(h,shard(X+k*5+3,k*2.3f+.7f,k==0?3.2f:k==1?1.8f:.9f,170+k*31,k==0?2.1f:k==1?1.4f:.7f));h=min(h*11.5f,27.f)+9+5*fbm(V(X,1,4),4);F u=46-y;if(u>h)return false;F e=h-u;F g=fbm(V(x*.11f+u*.06f,u*.14f,4),4);c=V(.055,.036,.085)*(.6f+g)+V(.42,.20,.25)*(expf(-e*.6f)*.8f);return true;});save(mf,"menu_front");
 }
 if(want("c")){ const char*sel=ac>2?av[2]:""; // the planet
  setpal(cat({PURP,ROCK,{0xffe9b4,0xfff8dc,0xd98f7a,0xb86a78,0x8d4f74,0x64406e,0x4a3a4a,0x6b5a58,0x8f7a70,0xbda58f,0xf09a3a,0xffcf5c,0xff5a3a,0x2b2230,0x1b1622}}));
  setpal(cat({PURP,{0xffe9b4,0xfff8dc,0x1d1029,0x2f1a3c,0x46284f,0x633a63,0x7d4a6e,0x9c6280,0xb87888,0xcf9293,0xe2b19f,0xf4d3a8,0xd98f7a}}));if(!*sel){Img sk=render(540,430,[=](F x,F y,V&c){F hx=270,hy=250;F e=(hy-y)/250;V top(.13,.07,.18),mid(.36,.2,.4),low(.72,.47,.52);c=e>.42f?mix(mid,top,ss(.3,1.1,e)):mix(low,mid,ss(-.05,.46,e));
    F sx=hx+14,sy=hy-74,r=hypotf(x-sx,(y-sy));F bnd=fbm(V(x*.006f,y*.032f,3),6),b2=fbm(V(x*.018f+bnd*2,y*.07f,5),5);c=c+V(.95,.62,.42)*(expf(-r*.0135f)*.55f)+V(.8,.55,.4)*(expf(-r*.045f)*.55f);c=mix(c,V(.30,.17,.34),ss(.5,.78,bnd)*.5f);c=mix(c,V(.82,.58,.56),ss(.5,.8,b2)*.28f);
    if(r<21){F v=ss(.35,.75,fbm(V(x*.02f,y*.16f,9),4));c=mix(V(1,.97,.84),V(.95,.72,.55),v*.8f);}return true;},1);save(sk,"sky",.045);}setpal(cat({PURP,ROCK,{0xffe9b4,0xfff8dc,0xd98f7a,0xb86a78,0x8d4f74,0x64406e,0x7b6a7e,0x91808f,0xf09a3a,0xffcf5c,0xff5a3a,0x2b2230,0x1b1622}}));
  if(!*sel||*sel=='x')rocks("far1",640,130,30,11,1.0,60,20,60,13,11,.80,.86,V(.56,.35,.50),1,false,0,0);
  if(!*sel||*sel=='x')rocks("far2",760,110,40,31,1.4,70,16,50,8.5,6.2,.56,.7,V(.47,.28,.46),1,false,0,0);
  auto W=stationPx(270,230,46,1.12,.2,-.5,norm(V(-.5,.75,-.25)),V(1.7,1.1,.85),V(.28,.18,.32),V(.4,.26,.4),norm(V(-.7,.2,.6)),0,0,.95,V(.47,.28,.46),.3,[](V p){return p.y<158+8*(fbm(V(p.x*.05f,3,1),3)-.5f)*2;});Img wi=render(270,230,W);save(wi,"wreck");
  setpal({0x0e0c14,0x1a1722,0x272331,0x363142,0x484253,0x5b5466,0x716a7a,0x8a8290,0xa59aa4,0xc4b2b4,0xe3cbbd,0x3a2a4a,0x573f63,0x75567c,0x967093,0xffe9b4,0xff5a3a,0xffe14a,0xffc914,0xe09f10,0xa87312,0x6a4717,0xfffdf0});rocks("ground",1000,60,240,5,4.2,138,2.6,95,3.3,2.7,.0,.5,HZ,1.12,true,18.5,12);
  setpal({0x07060b,0x0e0c14,0x1a1722,0x272331,0x363142,0x484253,0x5b5466,0x75567c});Img fo=render(1200,150,[](F x,F y,V&c){F X=x/11.5f;F h=0;for(int k=0;k<3;k++)h=max(h,shard(X+k*7,k*3.1f+.5f,k==0?7.f:k==1?4.f:1.9f,70+k*31,k==0?8.f:k==1?4.4f:1.8f));h=h*11.5f+14+6*fbm(V(X,1,1),4);F u=150-y;if(u>h)return false;F e=h-u;F g=fbm(V(x*.09f+u*.05f,u*.12f,4),4);c=V(.072,.05,.09)*(.7f+g*.9f)+V(.30,.19,.29)*(expf(-e*.45f)*.8f);return true;});save(fo,"front");
  setpal(cat({PURP}));Img hz=render(512,120,[](F x,F y,V&c){F n=fbm(V(x*8/512,y*.055f,2),5,8);F e=1-fabsf(y-60)/60;F v=ss(.36,.85,n*sqrtf(max(e,0.f))+.12f*e);F br=(B4[((int)y&3)*4+((int)x&3)]+.5f)/16;if(v*.8f<br)return false;c=mix(V(.45,.27,.46),V(.72,.5,.55),n);return true;},1);save(hz,"haze",.03);
 }
}
