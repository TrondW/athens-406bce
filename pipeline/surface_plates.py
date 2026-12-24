# Photograph-like plates for dressed stone and plaster, drawn from sums of filtered noise and laid strokes.
#   python3.11 pipeline/surface_plates.py [name...]  ->  src/data/finishes/{poros,slab,lime}.webp
# The shader (gl-finish-shader.js) reads each plate at three scales and only as a ratio to its mean, so what
# is drawn here is tone: no light, no joints, and accidents few, small and unlike one another. Every plate
# closes on itself left to right and top to bottom.
#   poros  soft yellow limestone of Piraeus and Aigina, 2.4 m a side: level bedding, drove strokes, few voids, fewer shells
#   slab   hard grey limestone for paving, 1.9 m: cloud, hair veins of calcite, pecks of the point worn flat
#   lime   Attic house plaster, 1.9 m: two or three coats, floated and trowelled smooth, a last wash of lime
#          (coats and trowelling: Robinson and Graham, Olynthus VIII, 1938, 290-304)
import sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];N=1024
fy,fx=np.meshgrid(np.fft.fftfreq(N)*N,np.fft.fftfreq(N)*N,indexing='ij')   # cycles a plate

def field(rng,lo,hi,stretch=1.,angle=0.,slope=1.):
    """Periodic noise between lo and hi cycles a plate, unit deviation. stretch>1 draws it out along angle."""
    c,s=np.cos(angle),np.sin(angle);u=(fx*c+fy*s)*stretch;v=-fx*s+fy*c;r=np.hypot(u,v)+1e-6
    band=np.exp(-(r/hi)**2)*(1-np.exp(-(r/lo)**2))*r**-slope
    a=np.fft.ifft2(np.fft.fft2(rng.standard_normal((N,N)))*band).real
    return (a-a.mean())/a.std()

def stamp(a,x,y,r,draw):
    """Add draw(dx,dy) round a point, over the edge and back in."""
    k=int(np.ceil(r));g=np.arange(-k,k+1);dx,dy=np.meshgrid(g-(x%1),g-(y%1))
    a[np.ix_((int(y)+g)%N,(int(x)+g)%N)]+=draw(dx,dy)

def soft(e,w):return 1/(1+np.exp(np.clip(e/w,-40,40)))

def strokes(rng,n,length,width,angle,spread,ridge):
    """Passes of a flat tool: each leaves a shallow trough and a fine ridge where its edge ran."""
    a=np.zeros((N,N))
    for _ in range(n):
        L=length*rng.uniform(.6,1.5)/2;W=width*rng.uniform(.6,1.35)/2;t=angle+rng.normal(0,spread);c,s=np.cos(t),np.sin(t)
        bow=rng.normal(0,.12)/L;h=rng.normal(0,1);side=rng.choice([-1,1])
        def draw(dx,dy):
            u=dx*c+dy*s;v=-dx*s+dy*c-bow*u*u;m=soft(np.abs(u)-L,L*.09)
            return m*(h*soft(np.abs(v)-W,W*.16)+ridge*np.exp(-((v*side-W)/1.3)**2))
        stamp(a,rng.uniform(0,N),rng.uniform(0,N),np.hypot(L,W)*1.25+4,draw)
    return (a-a.mean())/a.std()

def voids(rng,n,mean,deep):
    """Small holes, most of them pin-pricks, no two of one shape."""
    a=np.zeros((N,N))
    for _ in range(n):
        r=min(9.,mean*np.exp(rng.normal(0,.55)));d=deep*rng.uniform(.35,1);q=rng.uniform(.45,1);t=rng.normal(0,.7);c,s=np.cos(t),np.sin(t)
        p=rng.uniform(0,6.28,3);w=rng.uniform(.05,.24,3)
        def draw(dx,dy):
            u=dx*c+dy*s;v=(-dx*s+dy*c)/q;g=np.arctan2(v,u);e=r*(1+sum(w[k]*np.sin((k+2)*g+p[k]) for k in range(3)))
            return -d*soft(np.hypot(u,v)-e,.42+.08*r)
        stamp(a,rng.uniform(0,N),rng.uniform(0,N),r*2.3+4,draw)
    return a

def shells(rng,n):
    """Thin pale sections of shell, a few with their second valve."""
    a=np.zeros((N,N))
    for _ in range(n):
        r=rng.uniform(4,13);t=rng.normal(0,.6);c,s=np.cos(t),np.sin(t);w=rng.uniform(.6,1.3);span=rng.uniform(.6,1.4);d=rng.uniform(.03,.085)
        def draw(dx,dy):
            u=dx*c+dy*s;v=-dx*s+dy*c;g=np.abs(np.arctan2(v,u));rr=np.hypot(u,v*1.5)
            return d*np.exp(-((rr-r)/w)**2)*soft(g-span,.12)
        stamp(a,rng.uniform(0,N),rng.uniform(0,N),r+7,draw)
    return a

def veins(rng,lo,hi,width):
    """Hair lines where a wandering field passes nought, broken off here and there."""
    f=field(rng,lo,hi,1.6,.5,1.6);g=np.hypot(np.roll(f,-1,0)-np.roll(f,1,0),np.roll(f,-1,1)-np.roll(f,1,1))/2
    keep=soft(-(field(rng,2,9)-.55),.18)
    return np.exp(-(f/np.maximum(g,1e-4)/width)**2)*keep

def save(name,tone,warm,base):
    """tone: departure of brightness from the mean; warm: towards ochre (+) or grey (-)."""
    k=np.array([.55,.05,-1.05]);c=np.clip((1+tone)[...,None]*(1+warm[...,None]*k),.05,2)*np.array(base)
    s=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
    Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)).save(ROOT/'src/data/finishes'/(name+'.webp'),quality=95,method=5)
    print(name,'deviation %.3f, coarse %.3f'%(tone.std(),tone.reshape(16,64,16,64).mean((1,3)).std()))

def pinholes(rng,share,patch):
    """The open grain of a soft stone: specks under a few millimetres, thick in some beds and gone from others."""
    return -soft(-(field(rng,150,420,1.4,0.,0.)-share-.55*patch),.16)

def poros():
    r=np.random.default_rng(406)
    bed=field(r,3,26,5.5);lam=field(r,14,90,9.);cloud=field(r,1.5,7);grain=field(r,120,460,1.,0.,.1);mid=field(r,24,110,1.6,0.,.6)
    tool=strokes(r,3400,50,10,-.95,.13,1.2)*soft(-field(r,2,7)-.3,.45)
    t=.016*bed+.012*lam+.014*cloud+.019*grain+.014*mid+.036*tool+.15*pinholes(r,2.0,bed)+voids(r,420,1.2,.34)+voids(r,26,2.7,.34)+1.2*shells(r,70)
    save('poros',t,.010*field(r,2,9,2.5)+.010*bed,(.62,.53,.40))

def slab():
    r=np.random.default_rng(29)
    cloud=field(r,1.5,8);mid=field(r,10,70,1.,0.,.8);grain=field(r,110,460,1.,0.,.1)
    peck=voids(r,5200,1.7,.13)*soft(-field(r,2,6)+.1,.35)
    t=.017*cloud+.015*mid+.026*grain+peck+.085*veins(r,3,11,1.1)-.07*veins(r,4,16,.8)+.09*pinholes(r,2.7,cloud)+voids(r,50,1.8,.24)
    save('slab',t,.008*field(r,2,8)+.006*mid,(.56,.52,.44))

def lime():
    r=np.random.default_rng(5)
    # A last thin wash laid on with a wide brush, one way and then across it.
    turn=soft(-field(r,2,6),.35);brush=turn*field(r,30,330,16.,.12,.3)+(1-turn)*field(r,30,330,16.,1.28,.3)
    cloud=field(r,1.5,6);mid=field(r,6,30,1.,0.,1.2);grain=field(r,130,480,1.,0.,.0)
    t=.011*cloud+.007*mid+.014*grain+.013*brush+.017*strokes(r,620,230,58,.35,.55,.6)+.010*strokes(r,1100,120,30,-.5,.7,.6)+voids(r,240,1.0,.16)
    save('lime',t,.005*cloud+.004*field(r,3,12),(.74,.69,.60))

if __name__=='__main__':
    for n in sys.argv[1:] or ['poros','slab','lime']:globals()[n]()
