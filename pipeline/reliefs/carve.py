"""From figures to a carved and painted slab: the scene is seen from the front, pressed flat as a relief carver does,
undercut where something stands free, framed out of the same block, and painted thin and matt."""
import os,subprocess,tempfile,numpy as np
from scipy.ndimage import gaussian_filter,distance_transform_edt,minimum_filter,maximum_filter,zoom,median_filter
from PIL import Image
import native as N,body as B,people as P,shapes as S
np.seterr(all='ignore');unit=B.unit
lin=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
hexc=lambda h:lin(np.array([h>>16&255,h>>8&255,h&255])/255)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# Pigments found on Attic marble: Egyptian blue, red and yellow ochre, malachite, madder, cinnabar, lead white, bone black
# (V. Brinkmann, Bunte Goetter, 2003; C. Blume-Jung on votive and grave reliefs). Which garment had which colour is conjectural.
INK=dict(blue=0x3c6590,deep=0x2c4a72,sky=0x84a3b6,red=0xa2402a,cinnabar=0xb8452c,ochre=0xc9963f,yellow=0xd9b25a,green=0x5c8a66,olive=0x7d8250,madder=0xb9666b,rose=0xd3988f,purple=0x6f4058,white=0xeee6d5,cream=0xe3d3b2,black=0x2b2421,brown=0x6f4529,marble=0xe9e0cf,
 man=0xb97e58,woman=0xf0e2cf,hair=0x4a2a1a,fair=0x9a6a35,grey=0xb9b0a2,dark=0x2f211b,bronze=0xa9793a,gold=0xd2a243,wood=0x8a5a34,iron=0x6b6864,horse=0x8a5636,chestnut=0x7a3f24,pale=0xd8c9ae,stone=0xd9cdb6)
_r=np.random.default_rng(406).random((256,256)).astype(np.float32)
def noise2(x,y,s):
    x,y=x/s,y/s;i,j=np.floor(x).astype(int),np.floor(y).astype(int);f,g=x-i,y-j;f,g=f*f*(3-2*f),g*g*(3-2*g);a=lambda u,v:_r[(j+v)&255,(i+u)&255];return (a(0,0)*(1-f)+a(1,0)*f)*(1-g)+(a(0,1)*(1-f)+a(1,1)*f)*g
fbm=lambda x,y,s:.55*noise2(x,y,s)+.3*noise2(x+17,y+5,s*.47)+.15*noise2(x-9,y+31,s*.21)
soft=lambda x,y,s:(noise2(x,y,s)+noise2(.80*x-.60*y+3.1,.60*x+.80*y+1.7,s*.83)+noise2(.36*x+.93*y+7.7,.36*y-.93*x+5.3,s*.69))/3   # three turned layers: no squares of the lattice
def facets(x,y,c,seed=0):
    """Broken stone: every cell a plane of its own slope, meeting its neighbours in a crack or a ridge. About -1..1."""
    u,v=x/c,y/c;i,j=np.floor(u).astype(int),np.floor(v).astype(int);r=lambda a,b,k:_r[(b*7+k*13+seed*5)&255,(a*11+k*29+seed*3)&255];d1=np.full(x.shape,9.,np.float32);h=np.zeros(x.shape,np.float32);d2=d1.copy()
    for a in(-1,0,1):
        for b in(-1,0,1):
            p,q=i+a,j+b;dx=u-p-.5-.9*(r(p,q,1)-.5);dy=v-q-.5-.9*(r(p,q,2)-.5);d=dx*dx+dy*dy;g=(r(p,q,3)-.5)*1.5+dx*(r(p,q,4)-.5)*2.2+dy*(r(p,q,5)-.5)*2.2;m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));h=np.where(m,g,h);d1=np.where(m,d,d1)
    e=step(.0,.16,np.sqrt(d2)-np.sqrt(d1));return (h*(.35+.65*e)-.22*(1-e)).astype(np.float32)
class Slab:
    def __init__(s,w,h,ppm=1500,back=.055,seed=1,ground='blue'):
        s.w,s.h,s.ppm,s.back=w,h,ppm,back;s.W,s.H=int(round(w*ppm)),int(round(h*ppm));s.z=np.zeros((s.H,s.W),np.float32);s.id=np.full((s.H,s.W),-1,np.int16);s.uv=np.zeros((s.H,s.W,3),np.float32);s.mats=[];s.mask=np.ones((s.H,s.W),bool);s.ground=ground;s.rng=np.random.default_rng(seed);s.seed=seed
        s.layer=np.full((s.H,s.W),-9,np.float32);s.y,s.x=np.mgrid[:s.H,:s.W].astype(np.float32);s.y=(s.H-1-s.y)/ppm;s.x=s.x/ppm;s.z+=(fbm(s.x+seed,s.y,.09)-.5)*.0016;s.band=None
    def mat(s,**k):s.mats.append(k);return len(s.mats)-1
    def put(s,parts,at,scale=.25,yaw=0,z=0.,depth=.45,detail=.62,lean=0.,mirror=False,paint=None,tilt=0.,blur=.05,floor=None,clip=None):
        """parts stand on at=(x,y) of the slab; z: how far their middle stands before the ground; depth: how much of their own depth they keep."""
        assert not(mirror and any(p['mat'] in('head','skin') for p in parts)),'people are never mirrored: cloaks, shields and pouring hands have a side'
        q=P.turned(parts,yaw,scale,(at[0],at[1],0),mirror,tilt);lo=np.min([p['v'].min(0) for p in q],0);hi=np.max([p['v'].max(0) for p in q],0);ppm=s.ppm;x0,x1=max(0,int(lo[0]*ppm)-2),min(s.W,int(hi[0]*ppm)+3);y0,y1=max(0,int(s.H-1-hi[1]*ppm)-2),min(s.H,int(s.H-1-lo[1]*ppm)+3)
        if x1<=x0 or y1<=y0:return s
        h,w=y1-y0,x1-x0;Z=np.full((h,w),-9,np.float32);I=np.full((h,w),-1,np.int16);UV=np.zeros((h,w,3),np.float32);paint=paint or {}
        for p in q:
            v=p['v'].astype(np.float64);V=np.column_stack([v[:,0]*ppm-x0,(s.H-1-v[:,1]*ppm)-y0,v[:,2]+p['bias']]);z_,n,b1,b2=N.raster(V,p['t'],w,h,cull=False);k=z_>Z
            if not k.any():continue
            Z[k]=z_[k];t=p['t'][n[k]];a,b=b1[k][:,None],b2[k][:,None];src=p.get('canon',p['uv'])
            if src is not None:u=src[t[:,0]]*(1-a-b)+src[t[:,1]]*a+src[t[:,2]]*b;UV[k]=0;UV[k,:u.shape[1]]=u
            pc=paint.get(p['mat'],{});pc={'c':pc} if isinstance(pc,str) else pc;I[k]=s.mat(kind=p['mat'],scale=scale,size=p.get('size'),head=p.get('head'),name=p.get('name'),crinkle=p.get('crinkle',0),mirror=mirror,**{**{k2:p[k2] for k2 in('c','cap','band','device') if k2 in p},**pc})
        ok=Z>-9
        if clip is not None:ok&=clip(s.x[y0:y1,x0:x1],s.y[y0:y1,x0:x1])
        if not ok.any():return s
        ref=np.median(Z[ok]);sg=max(1.,blur*scale/.25*.25*ppm);m=ok.astype(np.float32);f=max(1,int(sg/6));f=min(f,8)
        lo_=_blur(np.where(ok,Z-ref,0),sg,f)/np.maximum(_blur(m,sg,f),1e-4);hi_=(Z-ref)-lo_;zl=z+depth*lo_+lean*(s.y[y0:y1,x0:x1]-at[1]);fl=(.0075 if floor is None else floor)*s.size;kk=.0045*s.size;zl=zl+max(0.,fl-np.quantile(zl[ok],.10))*.7;zl=fl+kk*np.logaddexp(0,(zl-fl)/kk).astype(np.float32);zz=np.maximum(zl+detail*hi_,fl*.35);T=s.z[y0:y1,x0:x1];Y=s.layer[y0:y1,x0:x1]
        # Who stands farther forward (z) is carved before the others: where it crosses them its surface swells out over theirs.
        over=ok&(Y>-9)&(Y<z)
        if over.any():
            from scipy.ndimage import grey_dilation
            g=max(1,int(.004*s.size*ppm));nd=np.where(over,T-zz+.0022*s.size,0).clip(0,.034*s.size);hh,ww=-(-h//g),-(-w//g);nd=np.pad(nd,((0,hh*g-h),(0,ww*g-w))).reshape(hh,g,ww,g).max((1,3));nd=gaussian_filter(grey_dilation(nd,size=(45,45)),11.);nd=np.repeat(np.repeat(nd,g,0),g,1)[:h,:w];zz=zz+_blur(nd,g*.8,1)
        k=ok&(over|((Y<=z)&(zz>T)));T[k]=zz[k];Y[k]=z;s.id[y0:y1,x0:x1][k]=I[k];s.uv[y0:y1,x0:x1][k]=UV[k];return s
    def lay(s,z,kind,where=None,**k):
        """A shape given as heights over the whole slab."""
        i=s.mat(kind=kind,scale=1,**k);m=(z>s.z)&(s.mask if where is None else where);s.z[m]=np.broadcast_to(z,s.z.shape)[m];s.id[m]=i;return s
    # --- frames, cut from the same block ---
    def frame_naiskos(s,wall=.07,top=.10,base=.055,d=.055,paint='marble',tiles=True):
        """Side pillars, architrave and the edge of a tiled roof: the usual frame of votive reliefs from about 420 on
        (G. Neumann, Probleme des griechischen Weihreliefs, 1979; Boardman 1985, 131)."""
        w,h,x,y=s.w,s.h,s.x,s.y;e=np.minimum(x,w-x);wl=wall*min(w,h*1.3);tp=top*h;bs=base*h;cap=h-tp;k=max(.0015,h*.004)
        pil=np.where(e<wl*.94,d*.80,-1)+0;pil=np.where((e<wl)&(y>cap-wl*.55)&(y<cap),d*(.86+.10*step(cap-wl*.55,cap-wl*.1,y)),pil);pil=np.where((e<wl)&(y<bs+wl*.22),d*.88,pil)
        s.lay(pil.astype(np.float32),'frame',c=paint);ar=np.where((y>=cap)&(y<cap+tp*.55),d*.90,-1);ar=np.where((y>=cap+tp*.55)&(y<cap+tp*.70),d*1.0,ar);s.lay(ar.astype(np.float32),'frame',c=paint,part='epistyle')
        roof=np.where(y>=cap+tp*.70,d*(1.12-.35*(y-cap-tp*.70)/(tp*.30)),-1)
        if tiles:
            n=max(5,int(round(w/(h*.115))));u=(x/w*n)%1;t=((y-cap-tp*.70)/(tp*.30));hw=.27*np.sqrt(np.clip(1.02-t.clip(0)**2.6,0,None));m=(y>=cap+tp*.70)&(abs(u-.5)<hw);roof=np.where(m,d*(1.20-.05*(abs(u-.5)/np.maximum(hw,.01))**4+.03*abs(np.cos(np.arctan2(u-.5,t+.12)*4.))),roof)
        s.lay(roof.astype(np.float32),'frame',c=paint,part='roof');s.lay(np.where(y<bs,d*1.02,-1).astype(np.float32),'frame',c=paint,part='base');s.cap,s.floor,s.wall=cap,bs,wl
        s.band=(w/2,cap+tp*.27,w*.90,tp*.34);return s
    def frame_plain(s,wall=.0,top=.06,base=.06,d=.045,paint='marble'):
        """A ledge below and a moulding above, sides open: the older and cheaper kind."""
        w,h,x,y=s.w,s.h,s.x,s.y;tp=top*h;bs=base*h;cap=h-tp;t=((y-cap)/tp).clip(0,1);z=np.where(y>=cap,d*(.45+.55*np.where(t<.62,np.sin(t/.62*np.pi/2)*.75,1.)),-1);s.lay(z.astype(np.float32),'frame',c=paint,part='epistyle');s.lay(np.where(y<bs,d,-1).astype(np.float32),'frame',c=paint,part='base')
        if wall:s.lay(np.where(np.minimum(x,w-x)<wall*w,d*.7,-1).astype(np.float32),'frame',c=paint)
        s.cap,s.floor,s.wall=cap,bs,wall*w
        s.band=(w/2,bs*.5,w*.90,bs*.46);return s
    def frame_band(s,top=.17,base=.10,d=.045,eggs=11,paint='marble',egg='cream',dart='deep'):
        """No sides: a picture that goes round a drum or along an altar. Above it a row of eggs and darts, below a round foot;
        both ends fit each other."""
        w,h,x,y=s.w,s.h,s.x,s.y;tp=top*h;bs=base*h;cap=h-tp;t=(y/bs).clip(0,1);foot=np.where(t<.36,1.,np.where(t<.42,.66,np.where(t<.80,.62+.36*np.sqrt(np.clip(1-((t-.61)/.19)**2,0,1)),.55*(1-(t-.80)/.20)**1.6+.10)))
        s.lay(np.where(y<bs,d*foot,-1).astype(np.float32),'frame',c=paint,part='base')
        v=((y-cap)/tp).clip(0,1);u=(x/w*eggs)%1-.5;k=((v-.16)/.56).clip(0,1);round_=.42+.50*np.sin(k*np.pi/2);line=np.where(v<.13,.40,np.where(v<.16,.20,np.where(v<.72,round_,np.where(v<.77,.70,1.08))))
        s.lay(np.where(y>=cap,d*line,-1).astype(np.float32),'frame',c=paint)
        belt=(v>=.16)&(v<.72)&(y>=cap);q=np.hypot(u/.30,np.minimum((k-.60)/.56,0));rim=np.hypot(u/.41,np.minimum((k-.60)/.60,0));s.z=np.where(belt&(rim<1)&(q>=1),s.z-.30*d*round_*step(1.0,.86,rim)*step(1.,1.12,q),s.z).astype(np.float32);full=belt&(q<1);s.z=np.where(full,s.z+.10*d*np.sqrt(np.clip(1-q*q,0,1)),s.z).astype(np.float32)
        tip=belt&(rim>=1);s.z=np.where(tip,s.z-.16*d*step(.0,.10,.5-abs(u))*(1-k),s.z).astype(np.float32)
        for m,c in((full,egg),(tip,dart)):
            if c:i=s.mat(kind='petal',scale=1,c=c);s.id[m]=i
        s.cap,s.floor,s.wall=cap,bs,0;s.band=(w/2,cap+tp*.88,w*.90,tp*.18);return s
    def frame_pediment(s,wall=.075,top=.17,base=.035,d=.06,paint='marble',acro=True):
        """A little temple front, the frame of grave stelai (Hegeso, Athens NM 3624, about 410 to 400)."""
        w,h,x,y=s.w,s.h,s.x,s.y;c=abs(x-w/2);e=w/2-c;ov=w*.028;wl=wall*w+ov;tp=top*h;bs=base*h;cap=h-tp;bnd=tp*.26;s.mask&=(e>=ov)|((y>cap)|(y<bs))
        apex=tp*(.60 if acro else .72);roofy=cap+bnd+(apex-0)*(1-c/(w/2));A=np.zeros_like(s.z)-1
        A=np.where((e<wl)&(e>=ov)&(y<=cap),d*.78,A);A=np.where((e<wl)&(e>=ov)&(y>cap-wl*.42)&(y<=cap),d*.9,A);A=np.where((y>cap)&(y<=cap+bnd*.62),d*.84,A);A=np.where((y>cap+bnd*.62)&(y<=cap+bnd),d*1.04,A);tym=(y>cap+bnd)&(y<=roofy);A=np.where(tym,d*.62,A);rk=tym&(roofy-y<tp*.115);A=np.where(rk,d*(1.04+.10*step(tp*.05,0,roofy-y)),A)
        on=(y<=roofy)
        if acro:
            for cx,cy,r in((w/2,cap+bnd+apex,tp*.23),(ov*1.0+r_(tp),cap+bnd,tp*.20),(w-ov*1.0-r_(tp),cap+bnd,tp*.20)):
                a=np.arctan2(x-cx,y-cy);q=np.hypot(x-cx,(y-cy)*.92);lobes=.80+.20*abs(np.cos(a*4.5));m=(q<r*lobes)&(y>=cy-r*.15);A=np.where(m&(A<d*.9),d*(.80+.18*(1-q/r)+.10*abs(np.cos(a*4.5))),A);on|=m
        s.mask&=on|(y<=cap+bnd);s.lay(A.astype(np.float32),'frame',c=paint,part='epistyle');s.lay(np.where(y<bs,d*1.0,-1).astype(np.float32),'frame',c=paint,part='base');s.cap,s.floor,s.wall=cap,bs,wl
        s.band=(w/2,cap+bnd*.31,w*.84,bnd*.44);return s
    def frame_cave(s,wall=.13,top=.17,base=.07,d=.06,paint='stone'):
        """The rough mouth of a cave: reliefs for the Nymphs and Pan (C. M. Edwards, Greek Votive Reliefs to Pan and the Nymphs, 1985)."""
        w,h,x,y=s.w,s.h,s.x,s.y;a=np.arctan2((y-h*.42)/h,(x-w/2)/w);q=max(w,h)/.9;n=(noise2(np.cos(a)*3+9,np.sin(a)*3+s.seed,.55)-.5);n2=soft(x+s.seed*3,y,.055*q)-.5;e=np.minimum(np.minimum(x,w-x)/(wall*w),np.minimum((h-y)/(top*h),y/(base*h)*1.0))+n*.55+n2*.62;k=step(1.10,.62,e);wob=.05*q*(soft(x,y,.05*q)-.5);u,v=.86*x+.50*y+wob,.86*y-.50*x-wob
        rock=d*(.18+.70*k)+(.0125*facets(u,v*1.25,.105*q,s.seed)+.0048*facets(u*1.1+3,v,.037*q,s.seed+7)+.0018*facets(u+1,v*1.2+5,.013*q,s.seed+3))*q*k;rock=np.where(e<1.10,rock,-1);low=y<base*h*(.8+.5*noise2(x,y*0+2,.06));rock=np.where(low&(np.minimum(x,w-x)>wall*w*.85),-1,rock)   # one tread below the figures
        out=np.minimum(np.minimum(x,w-x),h-y);s.mask&=out>.012*min(w,h)*(1+1.6*noise2(x*1.,y+s.seed,.035));s.lay(rock.astype(np.float32),'rock',c=paint);s.lay(np.where(low,d*(.95+.1*fbm(x,y,.03))+.0016*q*facets(x,y*1.6,.045*q,s.seed+4),-1).astype(np.float32),'rock',c=paint);s.cap,s.floor,s.wall=h*(1-top),base*h,wall*w;return s
r_=lambda tp:tp*.10
def _blur(a,sg,f):
    if f<=1:return gaussian_filter(a,sg,mode='nearest',truncate=2.5)
    h,w=a.shape;H,W=-(-h//f),-(-w//f);b=np.pad(a,((0,H*f-h),(0,W*f-w)),mode='edge').reshape(H,f,W,f).mean((1,3));b=gaussian_filter(b,sg/f,mode='nearest',truncate=2.5);yy=(np.arange(h)+.5)/f-.5;xx=(np.arange(w)+.5)/f-.5
    y0=np.clip(np.floor(yy).astype(int),0,H-1);x0=np.clip(np.floor(xx).astype(int),0,W-1);y1=np.minimum(y0+1,H-1);x1=np.minimum(x0+1,W-1);fy=np.clip(yy-y0,0,1)[:,None].astype(np.float32);fx=np.clip(xx-x0,0,1)[None].astype(np.float32);return (b[y0][:,x0]*(1-fx)+b[y0][:,x1]*fx)*(1-fy)+(b[y1][:,x0]*(1-fx)+b[y1][:,x1]*fx)*fy
# --- the finished stone ---------------------------------------------------------------------------------------
def scale_net(x,y,c=.034):
    """Overlapping scales: distance from the middle of the scale (1 at its rim) and which one it is."""
    v=y/c*1.35;r=np.floor(v);best=np.full(x.shape,9.);who=np.zeros(x.shape)
    for k in(1,0):
        q=r+k;u=x/c+.5*(q%2);i=np.floor(u);d=np.hypot((u-i-.5)*2,(v-q)*1.05);m=(d<1)&(best>1.5);best=np.where(m,d,best);who=np.where(m,i*7+q*3,who)
    return np.minimum(best,1.),who
def device_on(name,u,v):
    """Signs of the owners on their shields."""
    r=np.hypot(u,v);a=np.arctan2(u,v)
    if name=='star':return r<.62*(.34+.66*abs(np.cos(a*4))**2.2)
    if name=='rays':return ((abs(((a/np.pi*8)%1)-.5)<.27)&(r>.16)&(r<.70))|(r<.12)
    if name=='wreath':return abs(r-.56)<.05+.075*abs(np.sin(a*11))
    if name=='wheel':return ((np.cos(3*(a+r*1.5))>.62)&(r<.66))|(r<.10)
    if name=='moon':return (np.hypot(u,v+.05)<.52)&(np.hypot(u,v-.20)>.44)
    if name=='owl':   # the bird of the coins: standing to the right, face to us, a sprig of olive behind
        el=lambda x,y,a,b,t=0.:np.hypot(((u-x)*np.cos(t)+(v-y)*np.sin(t))/a,((v-y)*np.cos(t)-(u-x)*np.sin(t))/b);bar=lambda x0,y0,x1,y1,w0,w1:(lambda k:np.hypot(u-x0-k*(x1-x0),v-y0-k*(y1-y0))<w0+(w1-w0)*k)(np.clip(((u-x0)*(x1-x0)+(v-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1))
        body=(el(-.02,-.10,.235,.40,-.38)<1)|(el(.07,.33,.27,.19)<1)|bar(-.20,-.36,-.37,-.63,.105,.055)|bar(.05,-.44,.06,-.64,.045,.035)|bar(.17,-.40,.20,-.64,.045,.035)|bar(.03,-.655,.33,-.655,.022,.018)|bar(-.52,.60,-.36,.30,.012,.016)|(el(-.55,.40,.055,.16,.35)<1)|(el(-.34,.50,.055,.16,-.75)<1)
        eye=np.minimum(np.hypot(u+.035,v-.35),np.hypot(u-.175,v-.35));wing=(abs(el(-.12,-.14,.165,.38,-.42)-1)<.085)&(u<.05);dots=(np.hypot(((u*7+v*2)%1)-.5,((v*7-u*2)%1)-.5)<.20)&(el(.10,-.08,.12,.28,-.38)<1)&~(el(-.12,-.14,.165,.38,-.42)<1.08)
        return (body&~((eye<.088)&(eye>.040))&~wing&~dots&~((abs(u-.07)<.030*np.clip((.33-v)/.05,0,1))&(v>.17)&(v<.33)))
    return r<0
def even(s,sg=.006,kinds=('snake','hull','wood','bronze','terracotta','shield','lion','ox','food','berry','leaf','gold','stone')):
    """Rods, pots and shields come as facets: rubbed smooth here, while steep edges stay."""
    t=2.5/s.ppm
    for i,m in enumerate(s.mats):
        k=s.id==i
        if m['kind'] not in kinds or k.sum()<60:continue
        r,c=np.where(k);a,b=slice(max(0,r.min()-1),r.max()+2),slice(max(0,c.min()-1),c.max()+2);q=k[a,b];z=s.z[a,b].copy()
        for _ in range(int(np.clip(((.034 if m['kind'] in('horse','ox') else sg)*m['scale']*s.ppm)**2/.4,0,170))):
            g=np.zeros_like(z)
            for ax in(0,1):
                d=np.diff(z,axis=ax);l=(q[1:]&q[:-1]) if ax==0 else (q[:,1:]&q[:,:-1]);d=np.where(l,d*np.exp(-(d/t)**2),0)
                if ax==0:g[:-1]+=d;g[1:]-=d
                else:g[:,:-1]+=d;g[:,1:]-=d
            z+=.2*g
        s.z[a,b][q]=z[q]
def weld(s):
    """The neck of a cast and the neck of the body it stands on: one skin without a step."""
    from scipy.ndimage import binary_dilation
    for i,m in enumerate(s.mats):
        if m['kind']!='head' or not m.get('head'):continue
        h=(s.id==i)&(s.uv[...,1]<-.36)
        if not h.any():continue
        g=max(2,int(.030*m['scale']*s.ppm));r,c=np.where(h);a,b=slice(max(0,r.min()-3*g),r.max()+3*g),slice(max(0,c.min()-3*g),c.max()+3*g);h=h[a,b];I=s.id[a,b];skin=np.isin(I,[j for j,q in enumerate(s.mats) if q['kind']=='skin' and q['scale']==m['scale']]);z=s.z[a,b]
        it=lambda q,n:binary_dilation(q,iterations=n);d=it(h,2)&it(skin,2);zone=it(d,g)&(h|skin);w=(h|skin).astype(np.float32);jump=abs(_blur(np.where(h,z,0),2.,1)/np.maximum(_blur(h.astype(np.float32),2.,1),1e-3)-z);near=.05*m['scale']
        if not zone.any():continue
        q=_blur(z*w,g*.45,1)/np.maximum(_blur(w,g*.45,1),1e-3);k=_blur(zone.astype(np.float32),g*.4,1)*(abs(q-z)<near);z[h|skin]=(z+(q-z)*k.clip(0,1))[h|skin]
def drawn(s,pts,z0,r,kind,**k):
    """An outline, filled and rounded off at its edge over r metres."""
    from PIL import Image,ImageDraw
    from scipy.ndimage import distance_transform_edt
    h,w=s.z.shape;f=s.ppm;im=Image.new('L',(w,h));ImageDraw.Draw(im).polygon([((x-s.x[0,0])*f,(s.y[0,0]-y)*f) for x,y in pts],fill=1);m=np.asarray(im)>0;d=distance_transform_edt(np.pad(m,1,mode='edge'))[1:-1,1:-1]/f;return s.lay(np.where(m,z0+r*np.sqrt(np.clip(1-(1-np.clip(d/r,0,1))**2,0,1)),-1).astype(np.float32),kind,**k)
def stroke(s,P,R,z0,kind,flat=1.,**k):
    """A round bar along a line, R its radius from point to point."""
    P=np.asarray(P,float);R=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(R)),R) if np.ndim(R) else np.full(len(P),float(R));z=np.full(s.z.shape,-1,np.float32);f=s.ppm
    for a,b,ra,rb in zip(P[:-1],P[1:],R[:-1],R[1:]):
        e=max(ra,rb);x0,x1=sorted((a[0],b[0]));y0,y1=sorted((a[1],b[1]));c=slice(max(0,int((x0-e-s.x[0,0])*f)-1),max(0,int((x1+e-s.x[0,0])*f)+2));r=slice(max(0,int((s.y[0,0]-y1-e)*f)-1),max(0,int((s.y[0,0]-y0+e)*f)+2));x,y=s.x[r,c],s.y[r,c]
        if not x.size:continue
        g=b-a;t=np.clip(((x-a[0])*g[0]+(y-a[1])*g[1])/max(g@g,1e-12),0,1);d2=(x-a[0]-t*g[0])**2+(y-a[1]-t*g[1])**2;q=ra+(rb-ra)*t;z[r,c]=np.maximum(z[r,c],np.where(d2<q*q,z0+flat*np.sqrt(np.clip(q*q-d2,0,None)),-1))
    return s.lay(z,kind,**k)
def crisp(s):
    """Fine pleats of linen, the marks of the chisel on the ground, and folds cut a little deeper than nature has them."""
    even(s);weld(s);lam=.019
    for i,m in enumerate(s.mats):
        if m.get('crinkle'):
            k=s.id==i
            if k.any() and lam*m['scale']*s.ppm>3.4:u,v=s.uv[k,0],s.uv[k,1];s.z[k]+=(.0011*m['scale']*np.sin(2*np.pi*(u/lam+.7*np.sin(v*9+u*3)+.3*np.sin(v*23+u*11)))*(.55+.45*np.sin(u*19+v*5))).astype(np.float32)
    for i,m in enumerate(s.mats):
        if m['kind'] in('scales','pelt','wicker','horse','mane','plume','crag'):
            k=s.id==i
            if not k.any():continue
            a=m['scale'];x,y=s.x[k]/a,s.y[k]/a;kd=m['kind']
            if kd=='scales':r,f_=scale_net(x,y);h=.0045*np.clip(1-r*r,0,1)-.002
            elif kd=='crag':h=.030*facets(x*.9+y*.4,y,.15,3)+.010*facets(x-y*.3,y*.95+x*.3,.052,5)+.004*(noise2(x,y,.02)-.5)
            elif kd=='wicker':h=.0035*np.sin(x*150)*np.sin(y*130+np.pi*(np.floor(x*150/np.pi)%2))
            elif kd=='mane':h=np.zeros_like(x)
            elif kd in('horse','plume'):h=.0006*(noise2(x,y,.02)-.5)
            else:h=.007*(abs(noise2(x*1.0+.5*np.sin(y*14),y*.26,.020)-.5)*2-.4)+.004*(noise2(x,y*.3,.009)-.5)
            s.z[k]+=(h*a).astype(np.float32)
    f=(s.id>=0)&np.isin(s.id,[i for i,m in enumerate(s.mats) if m['kind'] not in('frame','rock')]);sg=.0035*s.size*s.ppm;b=_blur(np.where(f,s.z,0),sg,1)/np.maximum(_blur(f.astype(np.float32),sg,1),1e-3);s.z=np.where(f,s.z+.35*(s.z-b).clip(-.0022*s.size,.0022*s.size),s.z).astype(np.float32)
    g=s.id<0;a=noise2(s.x*.6+s.y*.35+3,s.y*.6-s.x*.35,.0045)-.5;s.z=np.where(g,s.z+a*.00055,s.z).astype(np.float32);return s
def one_stone(s):
    """A relief is let down into its block, not set upon it. The ground is no plane: it was dressed by hand with the flat chisel,
    dips where the carver went deep round heads and shoulders, and rises to meet hems and feet. Every contour rounds off and
    runs out into it; what is low lies nearly flush, only what stands high keeps a free edge."""
    q=s.size;p=s.ppm;x,y=s.x,s.y;stone=[i for i,m in enumerate(s.mats) if m['kind'] in('frame','rock','petal')];wall=np.isin(s.id,stone)&s.mask;fig=(s.id>=0)&~wall&s.mask;g=(s.id<0)&s.mask
    s.one=True;s.near=np.full(s.z.shape,9.,np.float32);s.rise=np.zeros(s.z.shape,np.float32)
    if not g.any():return s
    base=float(np.median(s.z[g]));t=.45*(soft(x,y+s.seed,.30*q)-.5)+.5;u,v=x*np.cos(t)+y*np.sin(t),y*np.cos(t)-x*np.sin(t)
    wave=(soft(x+s.seed*.7,y,.17*q)-.5)*.0125*q+(soft(x+5,y*.8+s.seed,.052*q)-.5)*.0046*q;mark=(noise2(u,v*.30,.0072*q)-.5)*.00085*q+(noise2(u*.9+3,v*.42,.0165*q)-.5)*.0013*q   # strokes of the flat chisel, side by side
    z=s.z.copy();sm=lambda a,r,f=2:_blur(a.astype(np.float32),r*q*p,f)
    if fig.any():
        # Feet and hems stay back on the ledge, heads and shoulders come forward.
        y0=getattr(s,'floor',0.);y1=getattr(s,'cap',s.h);k=.70+.38*step(0,1,(y-y0)/max(.05,y1-y0));z=np.where(fig,base+(z-base)*k,z)
        Z=np.where(fig,z-base,0);hi=sm(Z,.0060)/np.maximum(sm(fig,.0060),.02);d=(distance_transform_edt(~fig)/p).astype(np.float32)
        far=sm(Z,.022,6)/np.maximum(sm(fig,.022,6),1e-3);low=np.where(fig,step(.034*q,.010*q,hi),step(.034*q,.010*q,far));mild=.55+.9*soft(x*.9+2,y+s.seed,.040*q)   # nowhere the same width
        up=np.minimum(sm(Z,.0042)*(.30+.85*low)+sm(Z,.0115)*(.12+.45*low)*mild,.0120*q);dip=.0100*q*sm(np.where(fig,step(.012*q,.036*q,Z),0),.024,6)
        din=(distance_transform_edt(~g)/p).astype(np.float32);inner=(.0040+.0030*low)*q;prof=np.sqrt(np.clip(1-(1-np.clip(din/inner,0,1))**2,0,1));keep=.72-.50*low;z=np.where(fig,base+(z-base)*(keep+(1-keep)*prof),z);s.near=np.where(fig,din,d).astype(np.float32);s.rise=hi.astype(np.float32)
    else:up=dip=0.
    corner=0.
    if wall.any():
        e=(distance_transform_edt(~wall)/p).astype(np.float32);corner=np.minimum(sm(np.where(wall,(z-base).clip(0,.05*q),0),.0042)*.42,.0070*q);s.corner=np.where(g,e,9.).astype(np.float32)
    z=np.where(g,z+wave+mark-dip+np.maximum(up,corner),np.where(fig,z+wave*.6,z)).astype(np.float32)
    if fig.any():
        w=np.exp(-(s.near/(.0034*q))**2)*(g|fig);z=np.where(wall,z,z+(_blur(np.where(s.mask,z,base),max(1.6,.0014*q*p),1)-z)*w).astype(np.float32)
    s.z=z;return s
def undercut(s,beta=.75,steep=1.05):
    """Where one thing stands well before another its edge is cut back behind it, so that shadow lies under heads and hands."""
    px=1/s.ppm;z=np.where(s.mask,s.z,-s.back).astype(np.float32);tau=.0055*s.size;k=3;lowz=minimum_filter(z,size=k);edge=(z-lowz>tau)&s.mask;free=~edge;low=z.copy();under=np.full_like(z,9);top=np.full_like(z,-9)
    if edge.any():
        dist,(iy,ix)=distance_transform_edt(~edge,return_indices=True);dist=dist*px;ze=z[iy,ix];zl=minimum_filter(z,size=5)[iy,ix];zl=np.maximum(zl,-s.back*.5);up=(z>zl+tau*.8)&(z>ze-.35*(ze-zl))
        dz=.0024*s.size;un=np.minimum(z,ze)-1.25*dz-np.maximum(beta*(z-ze).clip(0),dist*steep);ok=median_filter((up&(un>zl+1.6*dz)&s.mask&(s.kind_free())).astype(np.uint8),9)>0;low=np.where(ok,zl,low);under=np.where(ok,un,under);top=np.where(ok,z,top)
    low=np.where(s.mask,low,-9);return low.astype(np.float32),under.astype(np.float32),top.astype(np.float32)
def kind_free(s):
    fixed=[i for i,m in enumerate(s.mats) if m['kind'] in('frame','ground')];return (s.id>=0)&~np.isin(s.id,fixed)
Slab.kind_free=kind_free;Slab.size=property(lambda s:max(s.w,s.h))
def normals(s):
    """From the cut surface, never across an edge."""
    p=s.ppm;z=s.z;a=np.diff(z,axis=1,prepend=z[:,:1])*p;b=np.diff(z,axis=1,append=z[:,-1:])*p;gx=np.where(abs(a)<abs(b),a,b);both=(abs(a)<2.2)&(abs(b)<2.2);gx=np.where(both,(a+b)/2,gx)
    a=np.diff(z,axis=0,prepend=z[:1])*p;b=np.diff(z,axis=0,append=z[-1:])*p;gy=np.where(abs(a)<abs(b),a,b);both=(abs(a)<2.2)&(abs(b)<2.2);gy=np.where(both,(a+b)/2,gy);n=np.dstack([-gx,gy,np.ones_like(gx)]);return n/np.linalg.norm(n,axis=-1,keepdims=True)
def face_parts(m,p):
    """Hair, beard, eyes and lips by their place on the head: p in units of chin to crown."""
    n=m['head'];x,y,z=p[...,0],p[...,1],p[...,2];ax=abs(x);J=(noise2(x*1.7+4,y*1.7+z,.035)-.5)*.05;line={'fillet':.17,'bun':.20,'braids':.19,'flowers':.20,'diadem':.23,'veil':.23,'mourner':.26,'god':.21,'citizen':.26,'elder':.23,'worker':.30,'old':.33,'general':.17,'warrior':.20,'youth':.21,'locks':.20,'kore':.20,'silen':.30,'athena':.17,'crest':.19,'short':.21}[n]
    top=line-1.05*np.clip(.41-z,0,None)**1.35;side=.085+.30*np.clip(y+.02,0,.3);hair=step(-.012,.012,np.maximum(y-top,np.where(y>-.20,side-z,-(z+.12))*1.+J*.8))
    low=np.where(y<-.28,step(-.05,-.13,z)*step(-.62,-.50,y),0);hair=np.maximum(hair,low*(n not in('short','fillet','warrior')))
    if n in P.BEARD:
        d=-.155-.10*np.clip(1-ax/.17,0,1)*0-y;mouth=np.exp(-((x/.085)**2+((y+.275)/.022)**2)**1.2);chin=-.17+.55*np.clip(ax-.16,0,.2);beard=step(-.012,.02,chin-y+J)*step(-.10,-.02,z)*(1-.95*mouth);nose=np.exp(-((x/.05)**2+((y+.13)/.05)**2)**2);hair=np.maximum(hair,beard*(1-nose))
    eye=0*x;iris=0*x;brow=0*x
    for q in(-1,1):
        u=(x*q-.137)/.062;w=(y-.018)/.026;lid=np.hypot(u,w*np.where(w>0,1,1.25));f=(z>.22);eye=np.maximum(eye,step(1.05,.80,lid)*f);iris=np.maximum(iris,step(.52,.36,np.hypot(u*1.0,w*.62))*step(1.0,.8,lid)*f);brow=np.maximum(brow,np.exp(-((y-.088-.020*(1-u*u*.5))/.0085)**2)*step(1.5,1.1,abs(u))*f*.8)
    lash=np.maximum(0,step(1.32,1.05,np.maximum(np.where(abs(x)>0,0,0),np.minimum(np.hypot((ax-.137)/.062,(y-.018)/.026*np.where(y>.018,1,1.25)),9)))-eye)*(z>.22);lips=np.exp(-((x/.078)**2+((y+.272)/.026)**2)**1.6)*(z>.2);return hair,eye,iris,np.maximum(brow,lash*.8),lips
def paint(s,ao,n):
    if getattr(s,'unpainted',False):   # fresh from the chisel: only the stone, whiter where it was just cut
        s.inks={k:hexc(INK['marble']) for k in('ground','cloth1','cloth2')};q=soft(s.x,s.y,.03)[...,None];c0=lin(np.array([240,235,224])/255)*(1-.07*np.clip((.7-ao)/.6,0,1))[...,None]*(.97+.05*q);return np.clip(c0,0,1),np.zeros(s.z.shape,np.float32)
    H,W=s.z.shape;x,y=s.x,s.y;cl=fbm(x+s.seed,y,.11);sp=fbm(x,y+3,.007);marble=hexc(INK['marble'])*(1-.10*step(.45,.8,cl)[...,None]*np.array([.2,.5,1.]));col=marble.copy();sel=np.zeros((H,W),np.float32);lum=lambda c:c@np.array([.2126,.7152,.0722]);s.lums={}
    c=lambda k:hexc(INK[k] if isinstance(k,str) else k)
    # Thin paint on marble: the crystals show through everywhere. It gathers in folds, along contours and in the lee of the frame;
    # ridges and the open ground were rubbed and rained on first. The two are measured each within figure or ground, so that no pale rim runs round a figure.
    Q=s.size;fig=((s.id>=0)&~np.isin(s.id,[i for i,m in enumerate(s.mats) if m['kind'] in('frame','rock','petal')])).astype(np.float32)
    def within(sg,f):
        a=_blur(s.z*fig,sg,f)/np.maximum(_blur(fig,sg,f),1e-3);b=_blur(s.z*(1-fig),sg,f)/np.maximum(_blur(1-fig,sg,f),1e-3);return s.z-np.where(fig>0,a,b)
    fine=np.clip(within(.0035*Q*s.ppm,2)/(.0014*Q),-1,1);wide=np.clip(within(.016*Q*s.ppm,6)/(.007*Q),-1,1);near=getattr(s,'near',np.full((H,W),9.,np.float32));corner=getattr(s,'corner',np.full((H,W),9.,np.float32));rise=getattr(s,'rise',np.zeros((H,W),np.float32));grain=.5*noise2(x,y,.0021)+.5*noise2(x*.8-y*.6,x*.6+y*.8,.0046)
    open_=np.where(fig>0,1.,1-np.exp(-(near/(.024*Q))**2)-.0).astype(np.float32)   # the rise of the ground to a figure is no ridge: paint covers it
    lie=.34*np.clip(-fine,0,1)+.26*np.clip(-wide,0,1)-(.36*np.clip(fine,0,1)+.20*np.clip(wide,0,1))*open_+.40*(soft(x+s.seed,y,.085*Q)-.5)+.26*(soft(u_:=x*.34+y*.12+s.seed,v_:=y*1.15-x*.10,.013*Q)-.5)+.20*(soft(u_*1.9,v_,.030*Q)-.5)+.36*(grain-.5)+np.where(fig>0,0.,(.20*np.exp(-near/(.020*Q))+.24*np.exp(-corner/(.022*Q)))*(.15+1.7*step(.36,.66,soft(x*1.3+s.seed,y,.046*Q)))-.02)
    def ink(m,k,cover=.88,keep=None,firm=0.):
        q=c(k)*(1-.16*(noise2(x*.5+y*.2,y*1.6,.012)-.5)-.10*(sp-.5))[...,None];t=np.clip(cover*(.70+(1-firm)*lie+.30*firm),0,.94)*(m if keep is None else m*keep);return t[...,None],q
    def over(m,k,cover=.88,firm=0.):
        nonlocal col;t,q=ink(m,k,cover,None,firm);col=col*(1-t)+q*t
    g=(s.id<0)
    if s.ground!='bare':over(g.astype(np.float32),s.ground,.84);sel[g]=.3333
    bare=lin(np.array([233,224,207])/255);s.inks=dict(ground=c(s.ground if s.ground!='bare' else 'marble'),cloth1=c('cream'),cloth2=c('cream'))
    for i,m in enumerate(s.mats):
        k=s.id==i
        if not k.any():continue
        kf=k.astype(np.float32);kd=m['kind']
        if kd in('frame','rock'):
            if m.get('c','marble')!='marble':over(kf,m['c'],.6)
            pt=m.get('part')
            if pt=='roof':u=(x/s.w*max(5,int(round(s.w/(s.h*.115)))));over(kf*(abs((u%1)-.5)<.25),'cinnabar' if s.seed%2 else 'deep',.55)
            if pt=='epistyle' and s.seed%3!=2:over(kf*(n[...,1]<-.25),'cinnabar',.7)
        elif kd=='skin':over(kf,m.get('c','man'),.62 if m.get('c')!='woman' else .34)
        elif kd=='head':
            p=s.uv[k];h,e,ir,br,li=face_parts(m,p);full=np.zeros((H,W),np.float32)
            def pt(v,q,cv,firm=0.):full[:]=0;full[k]=v;over(full,q,cv,firm)
            pt(np.ones(len(p)),m.get('c','man'),.62 if m.get('c')!='woman' else .34);cap=m.get('cap')
            if cap:   # helmet or veil above the line
                pc=np.zeros(len(p))
                if m['head'] in('general','athena','crest','warrior'):yy=p[:,1];zz=p[:,2];pc=step(-.01,.01,np.maximum(yy-(.215-.10*(zz<.0)-.25*np.clip(.2-zz,0,.6)*0),0)+0*yy)
                else:pc=step(.0,.03,np.where(p[:,1]>.10,(.20-p[:,2])+.9*(p[:,1]-.25),-.02-p[:,2]))
                h=h*(1-pc)
            pt(h,m.get('hair','hair'),.80);pt(e,'white',.85,1.);pt(ir,'dark',.92,1.);pt(br*(1-h),'dark',.70,1.);pt(li*(1-h*.6),'cinnabar',.52,1.)
            if cap:pt(pc,cap,.80)
            if m.get('band'):
                q=p;d={'fillet':q[:,1]-(.235+.34*(q[:,2]-.1)),'bun':q[:,1]-(.235+.30*(q[:,2]-.1)),'god':q[:,1]-(.20+.18*(q[:,2]-.1)),'citizen':q[:,1]-(.22+.42*(q[:,2]-.1))}.get(m['head'],q[:,1]-(.26+.2*q[:,2]));pt(step(.040,.030,abs(d)),m['band'],.85)
        elif kd.startswith('cloth'):
            over(kf,m.get('c','cream'),.80);sel[k]=.6667 if kd=='cloth1' else 1.
            if m.get('border'):
                u,v=s.uv[...,0],s.uv[...,1];U,V=m['size'];bw=m.get('bw',.055);d=V-v
                if m.get('name') in('end','chlamys','veil'):d=np.minimum(d,np.minimum(u,U-u))
                if m.get('top') or m.get('name') in('apron','overfold','roll') and False:d=np.minimum(d,v)
                a=(kf*step(bw*1.04,bw*.94,d)).astype(np.float32);over(a,m['border'],.80);sel[a>.5]=0
                if bw*m['scale']*s.ppm>9:over(kf*(step(bw*.13,bw*.07,abs(d-bw*1.34))).astype(np.float32),m['border'],.70)   # and a thin line beside it, as on the korai
            if m.get('dots'):
                u,v=s.uv[...,0]/.075,s.uv[...,1]/.075;u=u+.5*(np.floor(v)%2);r=np.hypot((u%1)-.5,(v%1)-.5);a=(kf*(r<.17)).astype(np.float32);over(a,m['dots'],.8);sel[a>.5]=0
            s.inks[kd]=c(m.get('c','cream'))
        elif kd=='ground':pass
        else:over(kf,m.get('c',{'belt':'red','bronze':'bronze','wood':'wood','gold':'gold','iron':'iron','horse':'horse','mane':'dark','stone':'stone','shield':'red','leaf':'green','snake':'olive','food':'ochre','dog':'brown','bird':'pale','goat':'brown','leather':'brown','linen':'cream','black':'black','terracotta':'red','crag':'stone','wicker':'ochre','pelt':'ochre','scales':'green','plume':'blue','horn':'pale','swathe':'cream','lion':'ochre','mattress':'red','hull':'wood','oar':'ochre','cat':'grey','wool':'cream','ox':'brown'}.get(kd,'cream')),m.get('cover',.78))
        if kd=='scales':_,w=scale_net(x[k]/m['scale'],y[k]/m['scale']);full=np.zeros((H,W),np.float32);full[k]=(w%3==0);over(full,'ochre',.75);full[k]=(w%3==1);over(full,'deep',.75)
        if kd=='shield':
            u,v=s.uv[k,0],s.uv[k,1];full=np.zeros((H,W),np.float32);full[k]=np.hypot(u,v)>.86;over(full,'bronze',.80)
            if m.get('device'):full[k]=device_on(m['device'],u,v);over(full,m.get('sign','cream'),.86)
    # Rain takes it from what looks up and runs down in threads.
    free=np.clip((_blur(ao,.002*Q*s.ppm,1)-.35)/.5,0,1);thread=soft(x+s.seed,y*.075,.0062*Q);foot=np.clip(1-y/s.h/.28,0,1)**1.5
    gone=np.clip(.12*np.clip(wide,0,1)*free*open_+.30*step(.12,.80,n[...,1])*free*(.35+1.3*step(.36,.64,thread))*(.35+.65*open_)+.12*foot*free+.16*free*(thread-.40),0,.50)[...,None];s.gone=gone[...,0];col=col*(1-gone)+marble*gone
    col*=(1-.20*np.clip(-fine,0,1))[...,None]*(np.array([1,.97,.93])**np.clip(-fine,0,1)[...,None]);col*=(.86+.14*np.clip((ao-.15)/.6,0,1))[...,None]
    # Where the figure leaves the ground the light does not reach: a soft dark seam, deeper under what stands high.
    seat=np.where(fig>0,.35*np.exp(-near/(.0022*Q)),np.exp(-near/(.0075*Q)))*(.07+.27*step(.005*Q,.032*Q,rise))*(.55+.9*soft(x+9,y,.034*Q))+.12*np.exp(-corner/(.0080*Q));col*=(1-seat.clip(0,.5))[...,None]**np.array([1.,1.04,1.10])
    return np.clip(col,0,1),sel
def seam(s,over=.012):
    """What runs round a drum comes back to its beginning: both ends are led to their common height."""
    n=max(2,int(over*s.ppm));k=step(0,1,np.linspace(1,0,n))[None]
    for a in(s.z,)+((s.col[...,0],s.col[...,1],s.col[...,2]) if hasattr(s,'col') else ()):
        d=(a[:,-1:]-a[:,:1])/2;a[:,:n]+=(d*k).astype(a.dtype);a[:,-n:]-=(d*k[:,::-1]).astype(a.dtype)
def finish(s):
    crisp(s);one_stone(s)
    if getattr(s,'joined',False):seam(s)
    _finish(s)
    if getattr(s,'joined',False):seam(s)
    return s
def _finish(s):
    s.n=normals(s);s.ao=np.clip(.12+1.0*_blur(N.open_sky(np.where(s.mask,s.z,-s.back),1/s.ppm,10,10,1.7),1.2,1),0,1);s.col,s.sel=paint(s,s.ao,s.n);return s
def look(s,light=(-.55,.62,.56),sun=2.1,sky=.75):
    """A quick picture without the engine."""
    L=unit(light);d=np.clip(s.n@L,0,1);sh=np.ones_like(d);z=s.z;k=np.hypot(L[0],L[1]);dx,dy=L[0]/k,-L[1]/k;ra=L[2]/k/s.ppm;H,W=z.shape
    for r in(2,4,7,11,17,26,40,60,90,130):
        sx,sy=int(round(dx*r)),int(round(dy*r));q=np.roll(z,(-sy,-sx),(0,1));sh=np.minimum(sh,1-step(0,.002,q-z-ra*r))
    e=s.col*(sun*d*(.25+.75*sh)+sky*s.ao*(.6+.4*s.n[...,1:2][...,0]))[...,None];e=np.where(s.mask[...,None],e,.03);return (srgb(np.clip(e*.62/(1+e*.12),0,1))*255).astype(np.uint8)
def mesh(s,near=24000,middle=3200,grid=.0014):
    """The closed stone, thinned; faces, hands and thin rods keep most points."""
    low,un,top=undercut(s);st=max(1,int(round(grid*s.size*s.ppm)));v,t=N.stone(low,un,top,st,1/s.ppm,-s.back,st/s.ppm*1.1);v,t=whole(v,t);v=calm(v,t,s.back);out=[]
    z=np.where(s.mask,s.z,-s.back);kinds=np.array([{'head':3.,'skin':2.4,'wood':1.8,'bronze':1.8,'gold':1.8,'snake':1.6,'frame':1.0,'rock':.7}.get(m['kind'],1.) for m in s.mats]+[.6]);ix=np.clip(np.round(v[:,0]*s.ppm).astype(int),0,s.W-1);iy=np.clip(np.round(s.H-1-v[:,1]*s.ppm).astype(int),0,s.H-1);i=s.id[iy,ix];care=np.where(v[:,2]<-s.back+grid*s.size*.8,.02,kinds[i]*np.where(z[iy,ix]-v[:,2]>.004*s.size,.7,1.)).astype(np.float32)
    for goal,tol in((near,.0022),(middle,.010)):   # wide triangles lie farther from the true skin: only what is well behind counts as hidden
        a,b=N.simplify(v,t,goal,care=care);c=a[b];keep=~((c[...,2]<-s.back+.0008).all(1));b=b[keep] if s.nobk else b;u,k=np.unique(b,return_inverse=True);a=a[u];b=k.reshape(-1,3).astype(np.int32);out.append(dress_mesh(s,a,b,z,tol))
    return out
def calm(v,t,back,rounds=5):
    """The outline came in steps of the grid: smoothed along the skin and swelled back by the same measure (G. Taubin, 1995)."""
    from scipy.sparse import coo_matrix
    n=len(v);e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);A=coo_matrix((np.ones(2*len(e),np.float32),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();A.data[:]=1;d=np.asarray(A.sum(1)).ravel().clip(1)[:,None];q=v.astype(np.float32).copy();free=(v[:,2]>-back+1e-4)[:,None]
    for _ in range(rounds):
        for k in(.52,-.54):q+=free*k*(A@q/d-q)
    return q
Slab.nobk=False
def whole(v,t,least=.03):
    """Leave out crumbs that hang on nothing."""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    n,l=connected_components(coo_matrix((np.ones(2*len(t)),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(len(v),)*2),False);c=np.bincount(l[t[:,0]],minlength=n);k=c[l[t[:,0]]]>least*len(t);t=t[k];u,i=np.unique(t,return_inverse=True);return v[u],i.reshape(-1,3).astype(np.int32)
def donor(s,p,n,z,near):
    """The spot of the picture that lends a hidden point its colour: at the foot of a wall what lies before it,
    higher up the thing the wall belongs to, just inside its outline."""
    H,W=z.shape;x,y=p[:,0]*s.ppm,H-1-p[:,1]*s.ppm;l=np.hypot(n[:,0],n[:,1]).clip(.15);dx,dy=n[:,0]/l,-n[:,1]/l;ox,oy=np.zeros(len(p),int),np.zeros(len(p),int);todo=np.ones(len(p),bool);tol=.0015*s.size;f=max(1.,s.ppm*s.size/1600);d=lambda r:(np.clip(np.round(x+dx*r).astype(int),0,W-1),np.clip(np.round(y+dy*r).astype(int),0,H-1))
    flat=n[:,2]>.5   # what lies open under an overhang goes on like the surface before it
    if flat.any():ox[flat],oy[flat]=near(p[flat],p[flat,2],.07);todo&=~flat
    for r in(2,4,7,11):
        xx,yy=d(r*f);k=todo&s.mask[yy,xx]&(abs(z[yy,xx]-p[:,2])<tol*1.6);xx,yy=d((r+3)*f);ox[k],oy[k]=xx[k],yy[k];todo&=~k
    for r in(0,1,2,3,4,6,8,11,15,20,27):
        xx,yy=d(-r*f);k=todo&s.mask[yy,xx]&(z[yy,xx]>=p[:,2]-tol)&(s.id[yy,xx]>=0);i=s.id[yy,xx]
        for e in(5,3,2):   # a little farther in, where the edge is not worn
            x2,y2=d(-(r+e)*f);m=k&(s.id[y2,x2]==i)&s.mask[y2,x2];ox[m],oy[m]=x2[m],y2[m];todo&=~m;k&=~m
        ox[k],oy[k]=xx[k],yy[k];todo&=~k
    if todo.any():ox[todo],oy[todo]=near(p[todo],p[todo,2],.05)
    return ox,oy
def dress_mesh(s,v,t,z,tol=.0022):
    """Faces the picture shows take their place on it; what lies behind an edge borrows its colour, point by point, and has its own slope."""
    H,W=z.shape;c=v[t];e=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);en=e/np.linalg.norm(e,axis=1,keepdims=True).clip(1e-12);n=np.zeros_like(v)
    for i in range(3):
        a=c[:,(i+1)%3]-c[:,i];b=c[:,(i+2)%3]-c[:,i];w=np.arccos(np.clip((a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-12),-1,1));np.add.at(n,t[:,i],en*w[:,None])
    n/=np.linalg.norm(n,axis=1,keepdims=True).clip(1e-9);px=lambda p:(np.clip(p[:,0]*s.ppm,0,W-1),np.clip(H-1-p[:,1]*s.ppm,0,H-1))
    X,Y=px(v);ix,iy=np.round(X).astype(int),np.round(Y).astype(int)
    if not hasattr(s,'_zx'):s._zx,s._zn,s._ao=maximum_filter(z,3),minimum_filter(z,3),_blur(s.ao,.0032*s.size*s.ppm,2)
    off=np.maximum(v[:,2]-s._zx[iy,ix],s._zn[iy,ix]-v[:,2])>tol*s.size;k=off[t].sum(1);hid=(en[:,2]<.16)|(k>1)|((k==1)&(en[:,2]<.45))
    def near(p,zz,far):   # the closest spot of the picture at this depth
        x,y=px(p);best=np.full(len(p),9.);bx,by=np.round(x).astype(int),np.round(y).astype(int);R=max(2,int(far*s.size*s.ppm))
        for r in np.unique(np.linspace(0,R,16).astype(int)):
            for a in np.linspace(0,2*np.pi,24,endpoint=False)+r if r else (0.,):
                xx=np.clip((x+np.cos(a)*r).astype(int),0,W-1);yy=np.clip((y+np.sin(a)*r).astype(int),0,H-1);d=abs(z[yy,xx]-zz)+r/s.ppm*.12+(~s.mask[yy,xx])*.5;m=d<best;best=np.where(m,d,best);bx=np.where(m,xx,bx);by=np.where(m,yy,by)
        return bx,by
    f=np.unique(t[~hid]);u,w=X.copy(),Y.copy();q=f[off[f]]
    if len(q):u[q],w[q]=near(v[q],v[q,2],.014)
    m=np.full(len(v),-1);m[f]=np.arange(len(f));tri=np.empty_like(t);tri[~hid]=m[t[~hid]];p,back=np.unique(t[hid],return_inverse=True);tri[hid]=len(f)+back.reshape(-1,3);r=donor(s,v[p],n[p],z,near);o=np.r_[f,p]
    uu=np.r_[u[f],r[0]];ww=np.r_[w[f],r[1]];own=np.r_[np.zeros(len(f)),np.ones(len(p))];ao=np.r_[s._ao[np.round(w[f]).astype(int),np.round(u[f]).astype(int)],.36+.30*np.clip(n[p,2],0,1)+.26*np.clip(n[p,1],0,1)]
    return dict(v=v[o],n=n[o],uv=np.column_stack([(uu+.5)/W,1-(ww+.5)/H]),own=own.astype(np.float32),ao=ao.clip(0,1).astype(np.float32),t=tri)
