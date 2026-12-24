"""Height field to small meshes: blend -b --factory-startup -P relief_mesh.py -- WORK slab ..."""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from build import obj,arrays,apply,fresh,area,sound
a=sys.argv[sys.argv.index('--')+1:]
for name in a[1:]:
    d=next(q for q in (f'{a[0]}/nike-{name}',f'{a[0]}/stele-{name}') if os.path.exists(q));q=np.load(d+'/relief.npz');z=q['z'][::-1];P=int(q['P']) if 'P' in q else 1250;H,W=(round(n/P,2) for n in z.shape);fine_=P>1250
    nx,ny=(round(k*(620 if fine_ else 358)) for k in(W,H));j=np.linspace(0,z.shape[1]-1,nx).round().astype(int);i=np.linspace(0,z.shape[0]-1,ny).round().astype(int)
    # The highest point near each corner, so that thin edges are kept.
    e=np.pad(z,1,'edge');q=np.max([e[1+m:1+m+z.shape[0],1+n:1+n+z.shape[1]] for m in(-1,0,1) for n in(-1,0,1)],0)[np.ix_(i,j)];X,Y=np.meshgrid(j/(z.shape[1]-1)*W-W/2,i/(z.shape[0]-1)*H)
    v=np.column_stack([X.ravel(),Y.ravel(),q.ravel()+.0005]);k=np.arange(nx*ny).reshape(ny,nx);A,B,C,D=k[:-1,:-1].ravel(),k[:-1,1:].ravel(),k[1:,1:].ravel(),k[1:,:-1].ravel()
    fine=np.concatenate([np.column_stack([A,B,C]),np.column_stack([A,C,D])]);last=len(fine)
    near=area(v,fine)
    for lod,want in enumerate((11000,3000,1500) if fine_ else (7000,3000,1500)):
        fresh();o=obj('r',v,fine);apply(o,'DECIMATE',ratio=want/last);p,f=arrays(o)
        q=sound(p,f,near,f'{name} level {lod}');np.savez(f'{d}/mesh{lod}.npz',v=p,f=f);print(name,lod,len(f),round(q,3),flush=True)
        if lod==0:near=area(p,f)
