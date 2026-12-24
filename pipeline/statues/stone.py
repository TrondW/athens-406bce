"""Heavy geometry in C (stone.c), called from ordinary Python and from Blender's: only numpy."""
import os,ctypes,subprocess,math,numpy as np
np.seterr(all='ignore')   # Apple's matmul raises false alarms
here=os.path.dirname(os.path.abspath(__file__));_lib=None
def lib():
    global _lib
    if _lib is None:
        so=os.path.join(os.environ.get('STATUE_TMP','/Volumes/Loadstar/Code/athens-work/tmp/st/bin'),'stone.dylib');src=os.path.join(here,'stone.c')
        if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(src):os.makedirs(os.path.dirname(so),exist_ok=True);subprocess.run(['cc','-O3','-ffast-math','-shared','-fPIC',src,'-o',so],check=True)
        _lib=ctypes.CDLL(so);_lib.decimate.restype=ctypes.c_int;_lib.clusters.restype=ctypes.c_int
    return _lib
P=lambda a:a.ctypes.data_as(ctypes.c_void_p);I=ctypes.c_int;R_=ctypes.c_float
flo=lambda a:np.ascontiguousarray(a,np.float32);num=lambda a:np.ascontiguousarray(a,np.int32)
def sphere(n,floor=-1.):
    """Directions spread evenly; none that comes from below `floor`."""
    i=np.arange(n)+.5;y=1-(1-floor)*i/n;a=i*math.pi*(3-5**.5);r=np.sqrt(1-y*y);return flo(np.column_stack([r*np.cos(a),y,r*np.sin(a)]))
def normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]).astype(float);N=np.zeros((len(v),3))
    for k in range(3):N+=np.stack([np.bincount(f[:,k],n[:,j],len(v)) for j in range(3)],1)
    return flo(N/np.linalg.norm(N,axis=1)[:,None].clip(1e-20))
def occlusion(v,f,n=None,rays=400,res=1500,extra=None,floor=-1.):
    """Share of open sky per corner and the mean direction of it. extra=(v,f): stands in the light but is not measured."""
    v,f=flo(v),num(f);n=normals(v,f) if n is None else flo(n);q=len(v)
    if extra is not None:f=num(np.concatenate([f,np.asarray(extra[1])+len(v)]));v=flo(np.concatenate([v,extra[0]]))
    d=sphere(rays,floor);ao=np.zeros(q,np.float32);b=np.zeros((q,3),np.float32);lib().occlusion(P(v),P(n),I(len(v)),I(q),P(f),I(len(f)),P(d),I(len(d)),I(res),P(ao),P(b));return ao,b
def seen(v,f,rays=300,res=1400,floor=-1.,extra=None):
    v,f=flo(v),num(f);m=len(f);q=len(v)
    if extra is not None:f=num(np.concatenate([f,np.asarray(extra[1])+len(v)]));v=flo(np.concatenate([v,extra[0]]))
    d=sphere(rays,floor);o=np.zeros(len(f),np.uint8);lib().seen(P(v),I(len(v)),I(q),P(f),I(len(f)),P(d),I(len(d)),I(res),P(o));return o[:m]>0
def tidy(v,f):
    u=np.unique(f);m=np.full(len(v),-1);m[u]=np.arange(len(u));return v[u],num(m[f])
def open_side(v,f,rings=3,keep=None,**k):
    """The part of a surface that anyone could ever see, and a little round it. keep: triangles too small to be judged."""
    o=seen(v,f,**k);o=o if keep is None else o|keep
    for _ in range(rings):s=np.zeros(len(v),bool);s[f[o]]=True;o=s[f].any(1)
    return tidy(v,f[o])
def decimate(v,f,goal,weight=None,even=1e-7):
    v,f=flo(v).copy(),num(f).copy();w=np.ones(len(v),np.float32) if weight is None else flo(weight);k=lib().decimate(P(v),I(len(v)),P(f),I(len(f)),P(w),I(int(goal)),ctypes.c_double(even));return tidy(v,f[:k])
def edges(f):
    """Pairs of triangles that share an edge, and that edge's corners."""
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);t=np.tile(np.arange(len(f)),3);e=np.sort(e,1);k=e[:,0].astype(np.int64)*(f.max()+1)+e[:,1];o=np.argsort(k,kind='stable');k=k[o];s=np.where(k[1:]==k[:-1])[0];return np.column_stack([t[o[s]],t[o[s+1]]]),e[o[s]]
def clusters(v,f,shape=.02,limit=68,small=6e-4,loose=82):
    a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]).astype(float);l=np.linalg.norm(a,axis=1);n=flo(a/l[:,None].clip(1e-20));per=sum(np.linalg.norm(v[f[:,k]]-v[f[:,(k+1)%3]],axis=1) for k in range(3));ed,c=edges(f);ln=np.linalg.norm(v[c[:,0]]-v[c[:,1]],axis=1);o=np.zeros(len(f),np.int32)
    lib().clusters(I(len(f)),P(n),P(flo(l/2)),P(flo(per)),I(len(ed)),P(num(ed)),P(flo(ln)),R_(shape),R_(math.cos(math.radians(limit))),R_(small),R_(math.cos(math.radians(loose))),P(o));return np.unique(o,return_inverse=True)[1].ravel()
def unfold(uv,size):
    """Triangle and place in it under the middle of each texel. uv: (triangles,3,2), 0 to 1."""
    t=np.full((size,size),-1,np.int32);b=np.zeros((size,size,2),np.float32);lib().unfold(P(flo(uv*size)),I(len(uv)),I(size),P(t),P(b));return t,b
def nearest(q,qn,v,n,f,near):
    t=np.zeros(len(q),np.int32);w=np.zeros((len(q),2),np.float32);near=num(near);lib().nearest(P(flo(q)),P(flo(qn)),I(len(q)),P(flo(v)),P(flo(n)),I(len(v)),P(num(f)),I(len(f)),P(near),I(near.shape[1]),P(t),P(w));return t,np.column_stack([1-w.sum(1),w])
def pack(u,k,grid=1024,full=.84):
    """Charts u (triangles,3,2) in even measure, numbered k, side by side in the unit square."""
    u=np.asarray(u,float).copy();n=k.max()+1;o=np.argsort(k,kind='stable');cut=np.searchsorted(k[o],np.arange(n+1))
    a=np.radians(np.arange(0,90,3.));R=np.stack([np.cos(a),np.sin(a)],1)
    for c in range(n):   # lay each chart along the axes
        t=o[cut[c]:cut[c+1]];p=u[t].reshape(-1,2);x=p@R.T;y=p@np.stack([-R[:,1],R[:,0]],1).T;b=np.argmin(np.ptp(x,0)*np.ptp(y,0));u[t]=np.stack([x[:,b],y[:,b]],1).reshape(-1,3,2)
    e=u[:,1]-u[:,0];g=u[:,2]-u[:,0];A=abs(e[:,0]*g[:,1]-e[:,1]*g[:,0]).sum()/2;out=np.zeros((n,3),np.float32);f=lib().pack;f.restype=ctypes.c_float
    s=f(P(flo(u)),P(num(k)),I(len(u)),I(n),I(grid),R_(grid*math.sqrt(full/A)),P(out));u*=s;r=out[k,0][:,None];x,y=u[...,0],u[...,1]
    X=np.where(r==0,x,np.where(r==1,-y,np.where(r==2,-x,y)));Y=np.where(r==0,y,np.where(r==1,x,np.where(r==2,-y,-x)));return flo(np.stack([X+out[k,1][:,None],Y+out[k,2][:,None]],-1)/grid)
