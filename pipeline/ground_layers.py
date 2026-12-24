"""Pack the ground materials into two square-celled strips for the terrain shader.

  python3 pipeline/ground_layers.py

ground-colour.webp  RGB albedo, one 1024 px square per layer, top to bottom
ground-relief.webp  R,G tangent normal (OpenGL), B height

Layers: 0 trodden earth, 1 gravel with fallen leaves, 2 limestone, 3 dry turf
with field stones, 4 thin stony soil seen from a distance, 5 packed fine earth.
Sources: Poly Haven CC0 scans in external_assets/pbr, and earth.webp made for
this project. Broad light and dark blotches are removed so tiles do not show.
"""
from pathlib import Path
import numpy as np
import true_sums  # noqa: F401  stops where sums come out wrong
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, binary_dilation
ROOT=Path(__file__).resolve().parents[1]; PBR=ROOT/'external_assets/pbr'; OUT=ROOT/'src/data/finishes'; N=1024
def load(p):return np.asarray(Image.open(p).convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/255
wrap=lambda a,s:np.stack([blur(a[...,i],s,mode='wrap') for i in range(a.shape[2])],2) if a.ndim==3 else blur(a,s,mode='wrap')
def tileable(a,m=150):
    # Cross-fade the far margin over the near one, then crop to the period.
    t=np.clip(np.arange(m)/m,0,1);t=t*t*(3-2*t);n=a.shape[0]-m
    b=a[:n].copy();b[:m]=a[:m]*t[:,None,None]+a[n:]*(1-t)[:,None,None]
    c=b[:,:n].copy();c[:,:m]=b[:,:m]*t[None,:,None]+b[:,n:]*(1-t)[None,:,None]
    im=Image.fromarray((c*255).clip(0,255).astype(np.uint8)).resize((N,N),Image.LANCZOS)
    return np.asarray(im).astype(np.float32)/255
def flat(a,s,k):
    low=wrap(a,s);return np.clip(a*(1-k+k*a.mean((0,1))/np.maximum(low,.02)),0,1)
lum=lambda a:a@np.array([.3,.59,.11],np.float32)
def norm(h):
    lo,hi=np.percentile(h,[1,99]);return np.clip((h-lo)/(hi-lo),0,1)
def slopes(h,k):
    x=(np.roll(h,-1,1)-np.roll(h,1,1))*k;y=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    z=1/np.sqrt(1+x*x+y*y);return np.stack([-x*z,y*z],2)*.5+.5
def scan(name,smooth=26,k=.8):
    a=load(PBR/name/'diff.jpg');n=load(PBR/name/'nor_gl.jpg')[...,:2]
    # Integrate the normal map (Frankot-Chellappa) for a true height.
    gx=-(n[...,0]*2-1);gy=(n[...,1]*2-1);z=np.sqrt(np.clip(1-gx*gx-gy*gy,.1,1));gx/=z;gy/=z
    w=np.fft.fftfreq(N)*2*np.pi;wx,wy=np.meshgrid(w,w);d=wx*wx+wy*wy;d[0,0]=1
    h=np.real(np.fft.ifft2((-1j*wx*np.fft.fft2(gx)-1j*wy*np.fft.fft2(gy))/d));h-=blur(h,60,mode='wrap')
    return flat(a,smooth,k),n,norm(h)
def layers():
    e=tileable(load(ROOT/'src/data/finishes/earth.webp'));e=flat(e,70,.7);l=lum(e)
    h=norm(blur(l,1.1,mode='wrap')-.75*blur(l,26,mode='wrap'));yield e,slopes(blur(h,.7,mode="wrap"),3),h
    a,n,h=scan('stony_dirt_path',60,.7);yield a**.82,n,h
    a,n,h=scan('rock_boulder_dry',120,.6);yield a,n,h
    a,n,h=scan('coast_sand_rocks_02',90,.55)
    # The living moss of the scan becomes grass cured by a dry summer.
    g=np.clip((a[...,1]-np.maximum(a[...,0],a[...,2])*.92)*16,0,1);g=blur(g,1.2,mode='wrap')[...,None]
    q=lum(a);q=(q/ max(1e-3,(q*g[...,0]).sum()/g.sum()))[...,None]
    dry=np.array([.63,.505,.27])*(.45+.55*q**1.25);warm=np.clip(a*np.array([1.32,1.2,1.05]),0,1)
    yield np.clip(warm*(1-g)+dry*g,0,1),n,np.clip(h*.8+.2*g[...,0],0,1)
    a,n,h=scan('aerial_ground_rock',170,.5);yield a,n,h
    a,n,h=scan('flower_scattered_dirt',80,.8);m=(a[...,2]>a[...,1]*1.02)
    m=binary_dilation(m,iterations=5).astype(np.float32);w=1-m
    fill=wrap(a*w[...,None],16)/np.maximum(blur(w,16,mode='wrap'),.05)[...,None]
    grain=lum(a)-blur(lum(a),3,mode='wrap');s=blur(m,1.5,mode='wrap')[...,None]
    yield np.clip(a*(1-s)+(fill+.3*np.roll(grain,(211,97),(0,1))[...,None])*s,0,1),n*(1-s)+.5*s,h*(1-s[...,0])+.5*s[...,0]
if __name__=='__main__':
    C,R=[],[]
    for a,n,h in layers():
        C.append(a);R.append(np.dstack([n,h]));print(a.mean((0,1)).round(3),h.mean().round(3),h.std().round(3))
    for name,x,q in (('ground-colour',C,84),('ground-relief',R,82)):
        im=Image.fromarray((np.concatenate(x)*255).clip(0,255).astype(np.uint8));im.save(OUT/(name+'.webp'),quality=q,method=6);print(name,(OUT/(name+'.webp')).stat().st_size)
