"""Six stones of the Parthenon as scans (CC BY 4.0, Daniel Pett and Ryan Baumann; ATTRIBUTIONS.md), turned into heights over
the ground of our own blocks. The scans are foreign files: they are read here as plain numbers, never changed, never copied
into the repository. python3.11 -I stones.py [NAME...]   writes RELIEFS_WORK/stone-NAME.npz and prints what was measured."""
import sys,os,json,struct
here=os.path.dirname(os.path.abspath(__file__));sys.path.append(os.path.join(here,'../reliefs'))
RAW=os.environ.get('PARTHENON_SCANS','/Volumes/Loadstar/Code/athens-work/raw-parthenon');os.environ.setdefault('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/parthenon/work')
import numpy as np
np.seterr(all='ignore')
STONES=dict(e5='Large_scene_from_Parthenon_frieze_d897efe6',w2='Block_II__Parthenon_West_Frieze_0f2e4456',n33='Block_XXXIII_Parthenon_2a795503',
 s31='Block_XXXI_Parthenon_frieze_5b286d89',s44='Block_XLIV_Parthenon_Marbles_0aa96b41',m31='Parthenon__South_Metope_XXXI__BM_1816_0610_15_07e00213')
# corners read off the turned picture (foot left, foot right, top right, top left, in units of the turned model), metres in one unit, width
# and height on our side. The height is the known one (frieze 1.02 m, metope 1.34 m with its fillet); lengths follow from it.
_box=lambda x0,x1,y0,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
FRAME=dict(e5=dict(c=[(-.8627,-.160),(.716,-.142),(.716,.2067),(-.8627,.1967)],k=2.845,w=4.42,h=1.02),
 w2=dict(c=_box(-.945,1.040,-.525,.640),k=.8755,w=1.738,h=1.02),n33=dict(c=_box(-1.05,.90,-.446,1.155),k=.637,w=1.242,h=1.02),
 s31=dict(c=_box(-.940,1.015,-.996,.628),k=.628,w=1.228,h=1.02),s44=dict(c=_box(-1.135,.790,-.790,.813),k=.636,w=1.224,h=1.02),m31=dict(c=_box(-.975,.960,-.807,1.110),k=.70,w=1.355,h=1.34))
def read(k):
    b=open(f"{RAW}/{STONES[k]}/model.glb",'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=20+n+8;ty={5126:np.float32,5125:np.uint32,5123:np.uint16};nc=dict(SCALAR=1,VEC2=2,VEC3=3)
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];s=o+v.get('byteOffset',0)+a.get('byteOffset',0);d=np.dtype(ty[a['componentType']]);c=nc[a['type']];w=d.itemsize*c;st=v.get('byteStride') or w
        q=np.frombuffer(b,np.uint8,(a['count']-1)*st+w,s);return np.lib.stride_tricks.as_strided(q,(a['count'],w),(st,1)).copy().view(d).reshape(-1,c)
    M=np.array(j['nodes'][0]['matrix'],float).reshape(4,4).T[:3,:3];v,t,m=[],[],0
    for q in j['meshes']:
        for r in q['primitives']:p=acc(r['attributes']['POSITION']).astype(float);v.append(np.einsum('ij,nj->ni',M,p));t.append(acc(r['indices']).reshape(-1,3).astype(np.int64)+m);m+=len(p)
    return np.vstack(v),np.vstack(t)
def raster(v,t,ppm,x0,x1,y0,y1):
    import native as N
    z0=v[:,2].min();w,h=int((x1-x0)*ppm),int((y1-y0)*ppm);z,*_=N.raster(np.column_stack([(v[:,0]-x0)*ppm,h-1-(v[:,1]-y0)*ppm,v[:,2]-z0+1]),t.astype(np.int32),w,h,cull=False);return np.where(z>.5,z+z0-1,np.nan)
def plane(v,t,near=.012,seed=1):
    """The largest nearly upright plane: the ground of the relief."""
    a=v[t];e=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);A=np.linalg.norm(e,axis=1);N=e/np.maximum(A,1e-12)[:,None];m=a.mean(1);ok=abs(N[:,2])>.90;r=np.random.default_rng(seed);i=r.choice(np.flatnonzero(ok),60000,p=A[ok]/A[ok].sum());P=m[i];best=(0,)
    for _ in range(4000):
        q=P[r.integers(0,len(P),3)];w=np.cross(q[1]-q[0],q[2]-q[0]);l=np.linalg.norm(w);w=w/max(l,1e-12)*np.sign(w[2]);g=(abs((P-q[0])@w)<near).sum() if l>1e-3 and w[2]>.85 else 0
        if g>best[0]:best=(g,w,q[0])
    _,w,o=best
    for _ in range(6):g=abs((P-o)@w)<near*.7;o=P[g].mean(0);w=np.linalg.svd(P[g]-o,full_matrices=False)[2][2];w*=np.sign(w[2])
    return w,o
def block(k,ppm=1000):
    """Heights in metres over the ground, on the grid of our block, and how far the ground leans."""
    from scipy.ndimage import map_coordinates
    v,t=read(k);lo,hi=np.quantile(v,.002,0),np.quantile(v,.998,0);v=(v-(lo+hi)/2)*2/(hi-lo)[:2].max();w,o=plane(v,t);x=np.cross([0,1,0],w);x/=np.linalg.norm(x);v=np.einsum('ij,nj->ni',np.array([x,np.cross(w,x),w]),v-o);f=FRAME[k];c=np.array(f['c']);w,h=f['w'],f['h'];p=ppm*f['k'];x0,x1,y0,y1=c[:,0].min()-.03,c[:,0].max()+.03,c[:,1].min()-.03,c[:,1].max()+.03
    z=raster(v,t,p,x0,x1,y0,y1);z=np.where(np.isnan(z),np.nanmedian(z),z);W,H=int(w*ppm),int(h*ppm);U,Y=np.meshgrid((np.arange(W)+.5)/W,1-(np.arange(H)+.5)/H);q=(Y-.012/h)/(1-.012/h);X=[(1-U)*(1-q)*c[0,i]+U*(1-q)*c[1,i]+U*q*c[2,i]+(1-U)*q*c[3,i] for i in(0,1)]
    g=map_coordinates(z,[z.shape[0]-1-(X[1]-y0)*p,(X[0]-x0)*p],order=1,mode='nearest')*f['k'];U*=w;Y*=h;ok=(Y>.03)&(Y<h-.02)&(U>.05)&(U<w-.05);A=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,x*y,y*y,x**3],-1);m=ok.copy()
    # the ground is what lies lowest: from every tile of ten centimetres its deepest spot, then those that lie on one smooth surface
    T=int(.10*ppm);N_=[]
    for i in range(0,H-T//2,T//2):
        for j in range(0,W-T//2,T//2):
            q=slice(i,i+T),slice(j,j+T);e=ok[q]
            if e.mean()>.6:g_=np.where(e,g[q],np.nan);u=np.nanquantile(g_,.03);N_.append((np.median(U[q][abs(g_-u)<.0015]),np.median(Y[q][abs(g_-u)<.0015]),u))
    N_=np.array(N_);keep=np.ones(len(N_),bool)
    for n in range(12):B_=A(N_[:,0],N_[:,1])[:,:3 if n<9 else 7];b=np.linalg.lstsq(B_[keep],N_[keep,2],rcond=None)[0];e=N_[:,2]-B_@b;c0=np.median(e[keep]);keep=(e<c0+(.012,.009,.007,.006,.005,.004)[min(n,5)])&(e>c0-.012)
    b=np.r_[b,np.zeros(7-len(b))];r=g-A(U,Y)@b
    if m.any():
        for n in range(5):m=ok&(abs(r)<.004);b=np.linalg.lstsq(A(U[m][::23],Y[m][::23]),g[m][::23],rcond=None)[0];r=g-A(U,Y)@b
    m=ok&(abs(r)<.004)
    return r.astype(np.float32),dict(ground=float(m.sum()/ok.sum()),rough=float(r[m].std()),front=[(round(float(a)+.05,2),round(float(np.quantile(r[ok&(Y>a)&(Y<a+.1)],.995))*100,1)) for a in np.arange(.05,h-.1,.1)])
if __name__=='__main__':
    for k in sys.argv[1:] or FRAME:
        r,q=block(k);np.savez_compressed(f"{os.environ['RELIEFS_WORK']}/stone-{k}.npz",z=r);print(k,r.shape,q)
