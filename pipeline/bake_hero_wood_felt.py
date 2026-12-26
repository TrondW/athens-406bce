"""What his staff and his cap are made of, for the material of hero-leather.js (R, G slope along u and v, B tint, .5 the mean).
  python3.11 pipeline/bake_hero_wood_felt.py  ->  generated/people/hero-wood.jpg, hero-felt.jpg
wood: 30 cm of olive along u, once round the stick along v: fibres, long flats of the knife, strips of bark it left, cracks.
felt: 4 cm of matted hair, every way at once, with a nap. Made from numbers alone."""
import os
import numpy as np, cv2
from scipy.ndimage import gaussian_filter
def white(shape,seed):return np.random.default_rng(seed).standard_normal(shape)
def soft(shape,sy,sx,seed):
    f=gaussian_filter(white(shape,seed),(sy,sx),mode='wrap');return f/f.std()
step=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def save(name,h,mmx,mmy,tint,q):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*mmx/2;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*mmy/2
    out=np.stack([.5-.5*np.clip(gx,-1,1),.5-.5*np.clip(gy,-1,1),np.clip(tint,0,1)],-1)
    p=os.path.join(os.path.dirname(__file__),'../generated/people/',name)
    cv2.imwrite(p,(out[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    print(name,os.path.getsize(p)//1024,'KB','slope 95%',np.percentile(np.abs(gx),95).round(2),np.percentile(np.abs(gy),95).round(2),'tint',np.percentile(tint,[1,50,99]).round(2))

# ---- wood: 1024 along (3.4 a mm), 512 round 72 mm (7.1 a mm) ----
S=(512,1024);mmx,mmy=1024/300,512/72
y,x=np.mgrid[0:S[0],0:S[1]].astype(float)
# The fibres go round the knots and wander a little.
bendy=soft(S,60,120,1)*9
def along(f):return cv2.remap(np.tile(f,(3,1)).astype(np.float32),x.astype(np.float32),(y+bendy+S[0]).astype(np.float32),cv2.INTER_LINEAR)
fine=along(soft(S,.75,26,2));vein=along(soft(S,2.2,70,3));broad=along(soft(S,11,190,4))
rays=along(soft(S,.6,5,5))
# Knife: flats 7 to 13 mm wide and some centimetres long, each a shade of its own, a low ridge between two.
rng=np.random.default_rng(6);n=54;px=rng.random(n)*S[1];py=rng.random(n)*S[0];best=np.full(S,1e9);second=best.copy();own=np.zeros(S)
for i in range(n):
    dx=(x-px[i]+S[1]/2)%S[1]-S[1]/2;dy=(y-py[i]+S[0]/2)%S[0]-S[0]/2;d=np.hypot(dx/mmx/6.5,dy/mmy)+.35*soft(S,9,40,60+i%7)*.4
    near=d<best;second=np.where(near,best,np.minimum(second,d));own=np.where(near,i,own);best=np.where(near,d,best)
ridge=np.exp(-((second-best)/.55)**2);flat=rng.normal(0,1,n)[own.astype(int)]
# Bark the knife left: thin islands along the stick, dark, torn at the edge.
isle=along(soft(S,9,60,8))*.75+along(soft(S,3,14,9))*.33;bark=step(isle,1.02,1.22);scale=along(soft(S,2.2,5,10))
crack=np.exp(-(along(soft(S,1.5,55,11))/.045)**2)*step(soft(S,14,60,12),.45,1.2)
nick=np.zeros(S,np.float32)
for i in range(34):
    a=rng.normal(np.pi/2,.5);l=rng.uniform(6,30);c=rng.random(2)*[S[1],S[0]]
    cv2.line(nick,tuple((c*8).astype(int).tolist()),tuple(((c+l*np.array([np.cos(a),np.sin(a)]))*8).astype(int).tolist()),float(rng.uniform(.4,1)),1,cv2.LINE_AA,3)
nick=gaussian_filter(nick,.7,mode='wrap')
h=.012*fine+.018*vein+.030*ridge*.8+bark*(.16+.05*scale)-.13*crack*(1-bark)-.06*nick
tint=.52+.050*fine+.075*vein+.060*broad+.045*flat+.022*rays+.05*ridge-.30*crack-.10*nick
tint=tint*(1-bark)+bark*(.17+.055*scale+.03*fine)
save('hero-wood.jpg',gaussian_filter(h,.45,mode='wrap')*1.6,mmx,mmy,tint,88)

# ---- felt: 512 for 40 mm ----
N=512;mm=N/40;h=np.zeros((N,N),np.float32);t=np.zeros((N,N),np.float32);rng=np.random.default_rng(9)
for k in range(5200):
    a=rng.random()*np.pi*2;bend=rng.normal(0,.10);p=rng.random(2)*N;pts=[p.copy()];step_=5
    for j in range(int(rng.uniform(5,16))):
        a+=bend+rng.normal(0,.13);p=p+step_*np.array([np.cos(a),np.sin(a)]);pts.append(p.copy())
    P=np.array(pts);v=float(rng.uniform(.35,1)*(k/5200*.6+.4));lay=np.zeros((N,N),np.float32)
    lo=np.floor(P.min(0)/N).astype(int);hi=np.floor(P.max(0)/N).astype(int)
    for ox in range(lo[0],hi[0]+1):
        for oy in range(lo[1],hi[1]+1):cv2.polylines(lay,[((P-[ox*N,oy*N])*8).round().astype(np.int32).reshape(-1,1,2)],False,v,1,cv2.LINE_AA,3)
    m=lay>0;h[m]=np.maximum(h[m]*.93,lay[m]);
    if k%3==0:t[m]=t[m]*.6+lay[m]*float(rng.normal(0,1))*.5
lump=soft((N,N),26,26,20)*.5+soft((N,N),9,9,21)*.5
H=gaussian_filter(h,.8,mode='wrap')*.16+.10*lump
tint=.40+.22*(gaussian_filter(h,.5,mode='wrap')-h.mean())+.10*t+.055*lump+.10
save('hero-felt.jpg',H,mm,mm,tint-tint.mean()+.5,84)
