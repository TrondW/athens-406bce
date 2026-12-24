"""Plain solids for what people hold, sit on and stand beside."""
import json,struct,os,functools,numpy as np
import body as B
unit=B.unit;here=os.path.dirname(os.path.abspath(__file__))
def basis(a):
    a=unit(a);x=np.cross(a,[0,0,1.] if abs(a[2])<.9 else [1.,0,0]);x=unit(x);return np.array([x,a,np.cross(x,a)]).T   # columns: across, along, out
def join(*p):
    v,t,n=[],[],0
    for a,b in p:v.append(np.asarray(a,float));t.append(np.asarray(b,int)+n);n+=len(a)
    return np.vstack(v),np.vstack(t)
def _skin(m,n,closed=True,caps=True):
    i=np.arange(m*n).reshape(m,n);a,b=i[:-1],i[1:];a2,b2=np.roll(a,-1,1),np.roll(b,-1,1)
    if not closed:a,b,a2,b2=a[:,:-1],b[:,:-1],a2[:,:-1],b2[:,:-1]
    t=[np.stack([a,b,a2],-1).reshape(-1,3),np.stack([a2,b,b2],-1).reshape(-1,3)]
    if caps:t+=[np.array([[i[0,0],i[0,k],i[0,k+1]] for k in range(1,n-1)]),np.array([[i[-1,0],i[-1,k+1],i[-1,k]] for k in range(1,n-1)])]
    return np.concatenate(t)
def lathe(prof,at=(0,0,0),axis=(0,1,0),n=40,start=None):
    """prof: (radius, height) along the axis."""
    p=np.asarray(prof,float);M=basis(axis);a=np.linspace(0,2*np.pi,n,endpoint=False);c=np.stack([np.cos(a),np.sin(a)],1);v=np.concatenate([np.column_stack([r*c[:,0],np.full(n,y),-r*c[:,1]]) for r,y in p]);return v@M.T+np.asarray(at,float),_skin(len(p),n)[:,::-1]
def curve(P,n=40):
    P=np.asarray(P,float);m=len(P)-1;t=np.linspace(0,m,n);i=np.minimum(t.astype(int),m-1);f=(t-i)[:,None];g=lambda k:P[np.clip(i+k,0,m)];a,b,c,d=g(-1),g(0),g(1),g(2)
    a=np.where((i==0)[:,None],2*b-c,a);d=np.where((i==m-1)[:,None],2*c-b,d);return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def sweep(P,r,n=16,flat=1.,up=None):
    """A round (or flattened) rope along points; r may change along it."""
    P=np.asarray(P,float);m=len(P);r=np.interp(np.linspace(0,1,m),np.linspace(0,1,len(r)),r) if np.ndim(r) else np.full(m,r);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True).clip(1e-9);u=np.asarray(up if up is not None else ([0,0,1.] if abs(T[0][2])<.9 else [1.,0,0]),float);out=[];a=np.linspace(0,2*np.pi,n,endpoint=False)
    for p,t,q in zip(P,T,r):
        if up is None:u=u-t*(u@t);u=unit(u);w=u
        else:w=u-t*(u@t);w=unit(w)
        s=np.cross(t,w);out.append(p+q*(np.cos(a)[:,None]*s+np.sin(a)[:,None]*w*flat))
    return np.concatenate(out),_skin(m,n)[:,::-1]
rod=lambda a,b,r=.012,r2=None,n=14:sweep(np.linspace(a,b,6),[r,r2 if r2 is not None else r],n)
def box(c,h,R=np.eye(3),bevel=.12):
    """A block with slightly broken edges."""
    h=np.asarray(h,float);b=min(h)*bevel;o=[]
    for s in((1,0,0),(0,1,0),(0,0,1)):
        k=np.full(3,b)*(1-np.array(s));o.append(h-k)
    P=[np.array([x,y,z])*q for q in o for x in(-1,1) for y in(-1,1) for z in(-1,1)]
    from scipy.spatial import ConvexHull
    P=np.array(P);H=ConvexHull(P);t=H.simplices.copy();n=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]);f=(n*H.equations[:,:3]).sum(1)<0;t[f]=t[f][:,::-1];return P@np.asarray(R).T+np.asarray(c,float),t
def ball(c,r,n=24,R=np.eye(3)):
    a=np.linspace(0,np.pi,n//2+1)[1:-1];r=np.broadcast_to(np.asarray(r,float),(3,));v,t=lathe([(np.sin(x),-np.cos(x)) for x in a],n=n);return (v*r)@np.asarray(R).T+np.asarray(c,float),t
def shield(c,out,R=.44,up=(0,1,0)):
    """The hoplite's bowl with its offset rim; out: where it faces."""
    M=basis(out);p=[(0,.10),(.25,.095),(.5,.078),(.72,.047),(.84,.012),(.86,.004),(1,.004),(1.005,-.008),(.99,-.018),(.85,-.016),(.80,.0),(.6,.05),(.3,.075),(0,.082)];q=np.array(p)*[R,R*1.1];q[0,0]=q[-1,0]=1e-4;return lathe(q,c,out,64)
def phiale(c,r=.085,up=(0,1,0)):return lathe([(1e-4,.012),(.012,.016),(.018,.004),(.05,.004),(.075,.018),(.085,.034),(.081,.034),(.070,.020),(.045,.010),(1e-4,.010)],c,up,36) if r==.085 else tuple([lambda v,t:(v,t)][0](*lathe(np.array([(1e-4,.012),(.012,.016),(.018,.004),(.05,.004),(.075,.018),(.085,.034),(.081,.034),(.070,.020),(.045,.010),(1e-4,.010)])*r/.085,c,up,36)))
@functools.lru_cache(None)
def beast(name):
    """The project's modelled animals (external_assets/pbr/models/animals), all parts in one mesh, front towards +z."""
    b=open(os.path.join(here,'../../external_assets/pbr/models/animals/',name+'.glb'),'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bin_=b[20+n+8:];T={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);k=C[a['type']];d=np.dtype(T[a['componentType']]);s=v.get('byteStride',0)
        if s and s!=d.itemsize*k:return np.stack([np.frombuffer(bin_,d,k,o+s*q) for q in range(a['count'])])
        return np.frombuffer(bin_,d,a['count']*k,o).reshape(-1,k)
    return [(acc(p['attributes']['POSITION']).astype(float),acc(p['indices']).reshape(-1,3).astype(int)) for p in j['meshes'][0]['primitives']]
