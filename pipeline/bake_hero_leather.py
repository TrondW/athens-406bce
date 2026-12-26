"""The hide of everything Lykos carries: one tile of 10 cm, 1024 points (.1 mm).
  python3.11 pipeline/bake_hero_leather.py  ->  generated/people/hero-leather.jpg
R, G: slope of the grain along u and v (.5 is flat). B: tint, light where it is rubbed, dark in pores and creases (.5 is the mean).
Made from numbers alone: cells of ox hide of .7 to 1.4 mm, pores, creases of a thing that is bent every day, and scratches."""
import os
import numpy as np, cv2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
N,MM=1024,10.24 # points, points per millimetre
rng=np.random.default_rng(406)
def noise(scale,seed,octaves=4):
    """Noise that repeats; scale in points."""
    r=np.random.default_rng(seed);out=np.zeros((N,N));a=1.
    for o in range(octaves):
        f=gaussian_filter(r.standard_normal((N,N)),max(scale/2**o,.6),mode='wrap');out+=a*f/f.std();a*=.5
    return out/out.std()
y,x=np.mgrid[0:N,0:N].astype(float)
wx,wy=noise(26,1)*2.2,noise(26,2)*2.2
# Cells: jittered points, denser in some places. Between two of them runs a furrow.
n=int((N/(1.05*MM))**2);p=rng.random((n,2))*N
for _ in range(3): # push them apart
    t=cKDTree(p,boxsize=N);d,i=t.query(p,k=4);q=p[i[:,1:]]-p[:,None];q-=N*np.round(q/N);p=(p-.30*(q/np.maximum(d[:,1:,None],1)*np.maximum(0,1.05*MM-d[:,1:,None])).sum(1))%N
d,i=cKDTree(p,boxsize=N).query(np.stack([(x+wx)%N,(y+wy)%N],-1).reshape(-1,2),k=2,workers=4)
f=(d[:,1]-d[:,0]).reshape(N,N)/MM;own=rng.random(n)[i[:,0]].reshape(N,N)
cell=1-np.exp(-(f/.20)**1.3)                      # 0 in the furrow, 1 on the cell
furrow=(.45+.55*np.clip(.5+.5*noise(60,3),0,1))   # deep here, worn away there
grain=cell*furrow*.055+own*.012
pores=np.zeros((N,N));k=rng.integers(0,N,(5200,2));pores[k[:,0],k[:,1]]=1;pores=gaussian_filter(pores,.85,mode='wrap');pores/=pores.max()
# Creases of bending: long, thin, more or less across the strap (u runs along it).
def crease(seed,wide,far):
    c=np.abs(noise(wide,seed,3));l=gaussian_filter(np.random.default_rng(seed+50).standard_normal((N,N)),(far*2.6,far*.55),mode='wrap');l=np.abs(l/l.std());return np.exp(-(l/.055)**2)*np.clip(c,0,1.2)
cr=crease(7,30,15)+.7*crease(8,20,8)
height=grain-pores*.045-cr*.10+.05*noise(80,9)
# Scratches: straight, shallow, light.
s=np.zeros((N,N),np.float32)
for _ in range(46):
    a=rng.random()*np.pi;l=rng.uniform(40,320);c=rng.random(2)*N;e=c+l*np.array([np.cos(a),np.sin(a)]);v=rng.uniform(.25,1)
    for ox in(-N,0,N):
        for oy in(-N,0,N):cv2.line(s,tuple(int(v_*16) for v_ in c+[ox,oy]),tuple(int(v_*16) for v_ in e+[ox,oy]),v,1,cv2.LINE_AA,4)
s=gaussian_filter(s,.6,mode='wrap');height-=s*.012
g=lambda h:((np.roll(h,-1,1)-np.roll(h,1,1))*MM/2,(np.roll(h,-1,0)-np.roll(h,1,0))*MM/2)
gx,gy=g(gaussian_filter(height,.7,mode='wrap'))
blot=noise(90,11,3)
tint=.5+.10*(cell*furrow-.62)-.16*pores-.17*np.clip(cr,0,1)+.12*s+.055*blot+.05*(own-.5)+.03*noise(5,12,2)
out=np.stack([.5-.5*np.clip(gx*1.0,-1,1),.5-.5*np.clip(gy*1.0,-1,1),np.clip(tint-tint.mean()+.5,0,1)],-1)
print('slope 95%',np.percentile(np.abs(gx),95).round(3),'tint',np.percentile(out[...,2],[1,50,99]).round(2))
path=os.path.join(os.path.dirname(__file__),'../generated/people/hero-leather.jpg')
cv2.imwrite(path,(out[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,86,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444]);print(os.path.getsize(path)//1024,'KB')
