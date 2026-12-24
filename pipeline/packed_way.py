"""Paint the packed gravel of streets, squares and trodden paths.

  python3 pipeline/packed_way.py

Rewrites layer 5 of ground-colour.webp and ground-relief.webp. Run it after
ground_layers.py, which packs all six and still fills layer 5 with plain earth.
Own work over two CC0 scans of Poly Haven: gravel_floor for the grit and
flower_scattered_dirt for the clay between. The stones are pressed in, so only
worn tops show, each in its own tone of Attic limestone, marl, schist or chert.
One tile is 2.3 m wide.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
ROOT=Path(__file__).resolve().parents[1]; PBR=ROOT/'external_assets/pbr'; OUT=ROOT/'src/data/finishes'; N=1024
wrap=lambda a,s:blur(a,s,mode='wrap')
def scan(name,size=N):
    a=np.asarray(Image.open(PBR/name/'diff.jpg').convert('RGB').resize((size,size),Image.LANCZOS)).astype(np.float32)/255
    return np.tile(a,(N//size,N//size,1))
def field(rng,s):
    a=wrap(rng.standard_normal((N,N)).astype(np.float32),s);return (a-a.mean())/a.std()
def norm(h,a=1,b=99):
    lo,hi=np.percentile(h,[a,b]);return np.clip((h-lo)/(hi-lo),0,1)
def paint(clay=None,seed=406):
    rng=np.random.default_rng(seed)
    grit=scan('gravel_floor',512);g=grit@np.array([.3,.59,.11],np.float32);g=g-wrap(g,9)
    if clay is None:clay=scan('flower_scattered_dirt')
    c=clay@np.array([.3,.59,.11],np.float32);c=c-wrap(c,20);c=np.clip(c,-.12,.12)
    stony=1/(1+np.exp(-1.7*(field(rng,52)+.45*field(rng,17))))          # where stones and grit lie closer
    sandy=1/(1+np.exp(-2.2*(field(rng,34)-.2)))
    # Height of the bed in metres: gentle lumps, grit, fine clay grain.
    h=.0016*field(rng,22)+.0011*field(rng,8)+.0060*g*(.30+.9*stony)+.004*c
    col=np.stack([np.full((N,N),v,np.float32) for v in (.655,.572,.470)],2)
    col=col*(1+.055*field(rng,40)[...,None])*(1+.5*c[...,None])
    col=col*(1-.10*sandy[...,None])+np.array([.76,.69,.585],np.float32)*(.10*sandy[...,None])
    own=(grit-np.stack([wrap(grit[...,i],7) for i in range(3)],2))
    col=col+own*(.42+.70*stony[...,None])
    taken=np.zeros((N,N),bool);shadow=np.zeros((N,N),np.float32);lift=np.zeros((N,N),np.float32)
    tones=np.array([[.77,.73,.66],[.70,.66,.60],[.80,.76,.70],[.66,.60,.53],[.74,.62,.52],[.60,.56,.52],[.70,.56,.46],[.84,.81,.76],[.55,.50,.46]],np.float32)
    odds=np.array([.19,.18,.12,.15,.11,.09,.07,.05,.04]);odds/=odds.sum()
    wob=field(rng,2.6)
    def stones(count,lo,hi,pull,rise):
        laid=0
        for _ in range(count*3):
            if laid>=count:break
            x,y=rng.integers(0,N,2)
            if rng.random()>pull(stony[y,x]):continue
            r=lo*(hi/lo)**(rng.random()**1.7);R=int(np.ceil(r*1.55))+3
            iy=(np.arange(y-R,y+R+1))%N;ix=(np.arange(x-R,x+R+1))%N;w=np.ix_(iy,ix)
            v,u=np.mgrid[-R:R+1,-R:R+1].astype(np.float32)
            a=rng.random()*np.pi;c_,s_=np.cos(a),np.sin(a);asp=rng.uniform(.62,1.)
            q=np.stack([(u*c_+v*s_),(-u*s_+v*c_)/asp],0)/r
            k=rng.integers(5,9);th=np.sort(rng.random(k)*.55+np.arange(k))*2*np.pi/k
            d=rng.uniform(.78,1.12,k)
            m=np.zeros_like(u)
            for t,e in zip(th,d):m+=np.maximum(0,(q[0]*np.cos(t)+q[1]*np.sin(t))/e)**9
            m=m**(1/9)
            m=m+.075*wob[w];inside=m<1.
            if taken[w][m<1.12].any() or not inside.any():continue
            laid+=1;taken[w]|=m<1.10
            edge=np.clip((1-m)*r/(1.2+.16*r),0,1);top=edge*edge*(3-2*edge)
            tilt=(q[0]*rng.normal()+q[1]*rng.normal())*.10
            up=rise*(.55+.75*rng.random())*(1+.02*r)
            H=h[w].mean()+up*(top*(1+tilt)-.12)+.0006*field_small(rng,u.shape)
            h[w]=np.where(inside,np.maximum(H,h[w]*.35+H*.65),h[w])
            # The clay has shrunk from the stone: a thin dark line round it.
            ring=np.exp(-((m-1.03)*r/1.15)**2);shadow[w]=np.maximum(shadow[w],ring*min(.62,.26+r/40))
            tone=tones[rng.choice(len(tones),p=odds)]*rng.uniform(.86,1.10)
            grain=1+.05*field_small(rng,u.shape)
            dust=np.clip(.30+.42*rng.random()-.26*top+.16*wob[w],0,1)[...,None]
            s=tone*grain[...,None]*(.90+.12*top[...,None])
            s=s*(1-dust)+col[w]*dust
            t=np.clip((1-m)*r/1.1+.2,0,1)[...,None]*inside[...,None]
            col[w]=col[w]*(1-t)+s*t;lift[w]=np.maximum(lift[w],top*inside)
        return laid
    a=stones(38,13,25,lambda s:.25+.75*s,.0062)
    b=stones(230,6.5,13,lambda s:.12+.88*s,.0050)
    d=stones(1300,3.3,6.5,lambda s:.05+.95*s**1.3,.0034)
    e=stones(3800,1.7,3.3,lambda s:.10+.90*s,.0022)
    print('stones',a,b,d,e)
    # Hair cracks in the bare clay, and bits of chaff trodden in.
    crack=field(rng,11)+.35*field(rng,3.2);line=np.exp(-(crack/.050)**2)*(field(rng,60)>.55)*(1-stony)*(~taken)
    line=wrap(line.astype(np.float32),.6);h-=.0022*line;col*=1-.30*line[...,None]
    for _ in range(150):
        x,y=rng.random(2)*N;t=rng.random()*np.pi;L=rng.uniform(5,17);n=int(L*2);bend=rng.normal()*.25
        for i in range(n):
            f=i/n-.5;px=int(x+L*f*np.cos(t+bend*f))%N;py=int(y+L*f*np.sin(t+bend*f))%N
            col[py,px]=col[py,px]*.35+np.array([.80,.70,.48])*.65*rng.uniform(.85,1.05);h[py,px]+=.0009
    low=h-wrap(h,3.2);hollow=np.clip(-(h-wrap(h,6))/.003,0,1)
    col=col*(1-.40*shadow[...,None])*(1-.20*hollow[...,None])*(1+np.clip(low*24,-.10,.09))[...,None]
    # Take out the broad drift, or the eye finds the tile.
    for i in range(3):
        f=wrap(col[...,i],110);col[...,i]*=1-.8+.8*f.mean()/f
    h-=wrap(h,60)
    metre=2.3/N;x=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*metre);y=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*metre)
    x*=1.15;y*=1.15;z=1/np.sqrt(1+x*x+y*y)
    lo,hi=np.percentile(h,[.3,99.7]);print('height mm',1000*lo,1000*hi)
    return np.clip(col,0,1).astype(np.float32),(np.stack([-x*z,y*z],2)*.5+.5).astype(np.float32),np.clip((h-lo)/(hi-lo),0,1).astype(np.float32)
def field_small(rng,shape):
    return blur(rng.standard_normal(shape),1.0).astype(np.float32)*3
if __name__=='__main__':
    C=np.asarray(Image.open(OUT/'ground-colour.webp').convert('RGB')).copy();R=np.asarray(Image.open(OUT/'ground-relief.webp').convert('RGB')).copy()
    old=C[5*N:].astype(np.float32)/255;print('old linear mean',(old**2.2).mean((0,1)).round(4))
    c,n,h=paint();print('new linear mean',(c**2.2).mean((0,1)).round(4),'height',h.mean().round(3),h.std().round(3))
    C[5*N:]=(c*255+.5).astype(np.uint8);R[5*N:]=(np.dstack([n,h])*255+.5).clip(0,255).astype(np.uint8)
    # Only this layer is new. The other five were already compressed once.
    for name,x,q in (('ground-colour',C,86),('ground-relief',R,86)):
        Image.fromarray(x).save(OUT/(name+'.webp'),quality=q,method=4);print(name,(OUT/(name+'.webp')).stat().st_size)
