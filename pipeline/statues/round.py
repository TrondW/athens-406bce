"""Figures in the round, as the workshop of the Parthenon carved them: whole, finished behind as well as before
(A. H. Smith, A Catalogue of Sculpture in the British Museum 1, 1892, 303: 'the backs are finished with the same care').

A posed body (pipeline/reliefs/body.py), a head from the casts, and cloth that is hung on it, pressed to the body and folded finer
than for the reliefs. Then the cloth becomes stone: every garment is a slab with an outer and an inner side, its hollows filled,
its valleys rounded as a drill and a rasp leave them. Linen gets thin crinkled ridges that run with its threads, wool deep folds.

  m=Model(body=…,pose=…,dress=[(garment,{…}),…],head=…)      see gables.py
  m.stone()  ->  [dict(v,f,names,P,marks)]                   one piece for skin, head, each garment and each thing"""
import ctypes as C,hashlib,importlib.util,os,subprocess,sys,numpy as np
here=os.path.dirname(os.path.abspath(__file__));TMP=os.environ.get('STATUE_TMP','/Volumes/Loadstar/Code/athens-work/tmp/st/bin')
os.environ.setdefault('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/friezes');os.environ.setdefault('RELIEFS_THREADS','3')
code=os.environ.get('RELIEFS_CODE',os.path.join(here,'../reliefs'))
if code not in sys.path:sys.path.insert(0,code)
import body as B,dress as D,people as P,shapes as S,native as N,troupe as T
from scipy.ndimage import gaussian_filter,gaussian_filter1d,map_coordinates
from scipy.spatial import cKDTree
np.seterr(all='ignore')
unit=B.unit;V=lambda *a:np.array(a,float);step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def other(name):
    """A module of this folder whose name the relief workshop also uses."""
    k='statues_'+name
    if k not in sys.modules:
        s=importlib.util.spec_from_file_location(k,os.path.join(here,name+'.py'));m=importlib.util.module_from_spec(s);sys.modules[k]=m;s.loader.exec_module(m)
    return sys.modules[k]
_l=None
def lib():
    global _l
    if _l is None:
        src=os.path.join(here,'solid.cpp');so=os.path.join(TMP,'solid-'+hashlib.sha1(open(src,'rb').read()).hexdigest()[:10]+'.so');os.makedirs(TMP,exist_ok=True)
        if not os.path.exists(so):subprocess.run(['clang++','-O3','-march=native','-ffast-math','-std=c++17','-shared','-fPIC','-o',so+'.t',src],check=True);os.replace(so+'.t',so)
        _l=C.CDLL(so);_l.nets.restype=_l.faces.restype=C.c_long
    return _l
# --- fields of distances ------------------------------------------------------------------------------------------
class Box:
    """A grid of distances round some points: below nought is stone."""
    def __init__(s,lo,hi,h,pad=None):
        pad=4*h if pad is None else pad;s.h=float(h);s.o=np.asarray(lo,np.float32)-np.float32(pad);s.n=np.ceil((np.asarray(hi,float)+pad-s.o)/h).astype(np.int32)+1;s.d=np.full(s.n[::-1],3*h,np.float32)
    def _call(s,name,v,t,band):
        out=np.empty_like(s.d);v,t=N.F(v),N.I(t);getattr(N._l,name)(N.f(v),N.i(t),C.c_long(len(t)),N.f(s.o),C.c_float(s.h),int(s.n[0]),int(s.n[1]),int(s.n[2]),int(band),N.f(out));return out
    def body(s,v,t,out=0.):np.minimum(s.d,s._call('body_field',v,t,3)-np.float32(out),out=s.d)
    def sheet(s,v,t,r):np.minimum(s.d,s._call('sheet_field',v,t,int(np.ceil(r/s.h))+2)-np.float32(r),out=s.d)
    def fill(s):lib().fill(N.f(s.d),int(s.n[0]),int(s.n[1]),int(s.n[2]),C.c_float(-s.h))
    def mesh(s):
        L=lib();n=L.nets(N.f(s.d),N.f(s.o),C.c_float(s.h),int(s.n[0]),int(s.n[1]),int(s.n[2]));m=L.faces();v=np.empty((n,3),np.float32);t=np.empty((m,3),np.int32);L.take(N.f(v),N.i(t));return v,t
def normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N_=np.stack([sum(np.bincount(f[:,k],n[:,j],len(v)) for k in range(3)) for j in range(3)],1);return N_/np.linalg.norm(N_,axis=1)[:,None].clip(1e-12)
def edges(n,f):e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);return np.concatenate([e,e[:,::-1]])
def polish(v,f,k=2,hollow=0):
    """Take the steps of the grid out without shrinking (G. Taubin, 1995); then rub the valleys a little rounder than the crests."""
    e=edges(len(v),f);deg=np.bincount(e[:,0],minlength=len(v)).clip(1)[:,None];p=v.astype(float);mean=lambda q:np.stack([np.bincount(e[:,0],q[e[:,1],j],len(q)) for j in range(q.shape[1])],1)/deg
    for i in range(2*k):p=p+(mean(p)-p)*(.52 if i%2==0 else -.54)
    if hollow:
        l=np.linalg.norm(v[f[:,0]]-v[f[:,1]],axis=1).mean()
        for _ in range(hollow):n=normals(p,f);d=mean(p)-p;w=step(.02,.20,(d*n).sum(1)/l);p=p+d*(.7*w)[:,None]
    return p.astype(np.float32)
def lining(v,f,side,rim,least=.0012):
    """1 on the outer side of a garment, 0 on its lining. The lining shows only in one piece with a hem or an opening: what looks like it
    in the bottom of a fold is where two layers touch."""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    e=edges(len(v),f);deg=np.bincount(e[:,0],minlength=len(v)).clip(1);p=(side>-.0008).astype(float)
    for _ in range(3):p=.4*p+.6*np.bincount(e[:,0],p[e[:,1]],len(v))/deg
    q=v[f];area=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)/2;va=sum(np.bincount(f[:,k],area/3,len(v)) for k in range(3))
    for want in(0,1):   # first small islands of lining, then small islands of the outer side
        m=(p>.5)==bool(want);k=m[e[:,0]]&m[e[:,1]];_,c=connected_components(coo_matrix((np.ones(int(k.sum())),(e[k,0],e[k,1])),(len(v),)*2),False);A=np.bincount(c,va*m);touch=np.bincount(c,(rim&m).astype(float));bad=(A<least)|((touch<3) if want==0 else False);p[m&bad[c]]=1-want
    for _ in range(2):p=.5*p+.5*np.bincount(e[:,0],p[e[:,1]],len(v))/deg
    return p
def crumbs(v,f,least=.002):
    """Drop what hangs together with nothing."""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    _,c=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(v),)*2),False);k=np.bincount(c[f[:,0]],minlength=c.max()+1);return tidy(v,f[k[c[f[:,0]]]>least*len(f)])
def tidy(v,f,*more):
    u,i=np.unique(f,return_inverse=True);return (v[u],i.reshape(-1,3).astype(np.int32),*[m[u] for m in more])
def finer(v,t,times=1):
    """Every triangle becomes four (no smoothing): for shapes made of few corners."""
    for _ in range(times):
        e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1);u,i=np.unique(e,axis=0,return_inverse=True);i=i.reshape(3,-1).T+len(v);v=np.concatenate([v,(v[u[:,0]]+v[u[:,1]])/2]);t=np.concatenate([np.column_stack(x) for x in((t[:,0],i[:,0],i[:,2]),(i[:,0],t[:,1],i[:,1]),(i[:,2],i[:,1],t[:,2]),(i[:,0],i[:,1],i[:,2]))])
    return v,t
# --- heads ------------------------------------------------------------------------------------------------------------
UNIT=.25   # chin to crown, metres, while a head is being cut
# Read off the casts in one frame (chin to crown one unit, face to +z): first the turn (roll, yaw, pitch) and shift that sets the
# face straight, then eyes (middle, half width, upper and lower lid, roll, outer side) and mouth (middle, half width, lips) as in carve.py.
FACE={
 'fillet':dict(cut=(-0.475, -0.35),eyes=[(-.142,-.010,.066,.026,.019,-5,-1),(.137,-.010,.064,.026,.019,2,1)],mouth=(0,-.296,.095,.030,.042,0,-.004,.005),line=.17),
 'bun':dict(cut=(-0.475, -0.35),eyes=[(-.150,.008,.068,.026,.022,-2,-1),(.128,-.001,.068,.026,.022,1,1)],mouth=(-.012,-.263,.093,.022,.042,0,-.004,.005),line=.225),
 'braids':dict(cut=(-0.585, -0.1),eyes=[(-.145,.032,.066,.026,.022,-4,-1),(.147,.027,.066,.026,.022,-3,1)],mouth=(-.005,-.262,.102,.022,.042,0,-.004,.005),line=.21),
 'veil':dict(cut=(-0.585, -0.1),eyes=[(-.153,.034,.076,.026,.020,3,-1),(.150,.032,.076,.026,.020,-4,1)],mouth=(0,-.270,.115,.024,.042,0,-.003,.004),line=.21),
 'athena':dict(cut=(-0.6, -0.1),eyes=[(-.139,.036,.074,.028,.024,5,-1),(.165,.046,.074,.028,.024,-6,1)],mouth=(.026,-.282,.104,.028,.044,2,-.004,.005),line=.25),
 'god':dict(cut=(-0.475, -0.41),turn=(-6,0,0),shift=(-.01,0,0),eyes=[(-.167,.018,.074,.028,.022,-6,-1),(.138,.018,.074,.028,.022,6,1)],mouth=(.022,-.302,.092,.018,.034,0,-.003,.003),line=.23,beard=1),
 'citizen':dict(cut=(-0.505, -0.4),turn=(3.5,0,0),eyes=[(-.123,.014,.068,.022,.020,3,-1),(.157,.012,.072,.022,.020,-8,1)],mouth=(-.005,-.285,.095,.014,.036,0,-.003,.003),line=.26,beard=1),
 'general':dict(cut=(-0.48, -0.37),turn=(-2,0,0),eyes=[(-.156,.034,.080,.034,.026,1,-1),(.156,.034,.082,.034,.026,-6,1)],mouth=(.005,-.302,.112,.016,.040,0,-.003,.003),line=.22,beard=1),
}
_heads={}
def strokes(name,v,f,names,seed,wide=.016):
    """The sure places of head_areas.py, on the stone that is seen from that side."""
    import areas as A,head_areas as H_
    for yaw,by in H_.STROKES[name].items():
        a,b,vis=A.seen(v,f,yaw)
        for area,lines in by.items():
            for l in lines:
                q=(np.array(l,float)-H_.K/2)*[H_.W/H_.K,-H_.W/H_.K];d=np.full(len(v),9.)
                for p0,p1 in zip(q,q[1:] if len(q)>1 else q):
                    e=p1-p0;t=np.clip(((a-p0[0])*e[0]+(b-p0[1])*e[1])/max(e@e,1e-9),0,1);d=np.minimum(d,np.hypot(a-p0[0]-t*e[0],b-p0[1]-t*e[1]))
                seed[vis&(d<wide)]=names.index(area)
    return seed
def head(name,look=None):
    """The head of a cast with its lids and lips cut anew: v (canonical units), f, names, P, marks. Areas grow from sure places over the
    stone and stop in the hollow the sculptor cut (areas.py)."""
    src=''.join(open(os.path.join(here,x)).read() for x in('carve.py','areas.py','head_areas.py'))+repr(sorted((k,v) for k,v in FACE[name].items() if not callable(v)))+open(os.path.join(code,'heads.py')).read()+'8'
    p=os.path.join(TMP,f'head-{name}-{hashlib.sha1(src.encode()).hexdigest()[:10]}.npz')
    if name in _heads:return _heads[name]
    if not os.path.exists(p):
        import json;K,A=other('carve'),__import__('areas');F=FACE[name];v,t=P.head(name);q=np.asarray(v,float)[t].reshape(-1,3);r,y,x=F.get('turn',(0,0,0));q=q@(B.turn([0,0,1],r)@B.turn([0,1,0],y)@B.turn([1,0,0],x)).T+F.get('shift',(0,0,0))
        k=np.round(q*4e4).astype(np.int64);_,i,j=np.unique(k,axis=0,return_index=True,return_inverse=True);v=q[i];f=j.reshape(-1,3);f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];v,f=crumbs(v,f,.08)
        if len(f)>170000:v,f=N.simplify(v*UNIT,f,150000);v=v/UNIT
        v=np.asarray(v,float);f=np.asarray(f,np.int32);x,y,z=v.T;ax=abs(x);n=normals(v,f);names=['skin','hair']+[a for a in('band','cap') if a in __import__('head_areas').STROKES[name][90]];seed=np.full(len(v),-1);bearded=F.get('beard')
        seed=strokes(name,v,f,names,seed);front=n[:,2]>.1;seed[front&(np.hypot(x/.17,(y+(.045 if bearded else .15))/(.14 if bearded else .25))<1)&(z>.2)]=0;l=F['line'];seed[front&(ax<.16)&(y>l+.05)&(y<l+.09)&(z>.15)]=names.index('cap') if name=='athena' else 1;seed[front&(np.hypot(x/.12,(y-.115)/(l-.165))<1)&(z>.2)]=0
        if name=='bun':seed[(z<-.46)&(y>-.30)]=1
        for e in F['eyes']:seed[front&(np.hypot((x-e[0])/(e[2]*1.22),(y-e[1])/.045)<1)]=0
        if bearded:seed[(np.hypot(x/F['mouth'][2],(y-F['mouth'][1]+.012)/.024)<.8)&(z>.2)]=0;seed[(ax<.10)&(z>.15)&(y<F['mouth'][1]-.10)]=1;seed[(ax<.05)&(z>.2)&(abs(y-F['mouth'][1]-.05)<.012)]=1
        P_=A.walk(v*UNIT,f,n,seed,len(names))**4;P_/=P_.sum(1)[:,None]
        K.faces['now']=dict(yaw=0,eyes=[(a*UNIT,b*UNIT,c*UNIT,d*UNIT,e*UNIT,g,o) for a,b,c,d,e,g,o in F['eyes']],mouth=tuple(np.array(F['mouth'][:5])*UNIT)+(F['mouth'][5],)+tuple(np.array(F['mouth'][6:])*UNIT),heal=F.get('heal',.8 if not bearded else 0))
        W,G,M=K.face('now',(v*UNIT).astype(np.float32),f.astype(np.int32),skin=P_[:,0]);i=cKDTree(v*UNIT).query(W,k=3,workers=3);w=1/(i[0]+1e-5)**2;w/=w.sum(1)[:,None];P2=(P_[i[1]]*w[...,None]).sum(1)
        np.savez(p,v=(W/UNIT).astype(np.float32),f=G.astype(np.int32),names=np.array(names,'U24'),P=P2.astype(np.float32),marks=json.dumps(M))
    import json;z=np.load(p);_heads[name]=(z['v'].astype(float),z['f'],[str(n) for n in z['names']],z['P'],json.loads(str(z['marks'])));return _heads[name]
cast_head=head
# --- cloth ------------------------------------------------------------------------------------------------------------
class Dress(D.Dress):
    """Cloth also meets the seat and the rock."""
    solids=()
    def field(s,arms='LR',sheets=(),thick=.006,h=.009):
        f=super().field(arms,sheets,thick,h)
        if s.solids and not f.get('with'):
            for v,t in s.solids:
                b=Box.__new__(Box);b.h=f['h'];b.o=np.asarray(f['o'],np.float32);b.n=f['n'];b.d=f['d'];f['d']=np.minimum(f['d'],b._call('body_field',v,t,5))
            f['with']=1
        return f
def sample(f,p):
    """Distance and the way out at points."""
    g=((p-f['o'])/f['h'])[:,::-1].T;q=lambda a:map_coordinates(a,g,order=1,mode='nearest');d=q(f['d']);e=1.
    n=np.column_stack([map_coordinates(f['d'],g+np.array(o,float)[:,None],order=1,mode='nearest')-map_coordinates(f['d'],g-np.array(o,float)[:,None],order=1,mode='nearest') for o in((0,0,e),(0,e,0),(e,0,0))]);return d,n/np.linalg.norm(n,axis=1)[:,None].clip(1e-6)
def outward(q,closed,centre=None):
    """The way out of a garment at each of its points."""
    a=np.roll(q,-1,1)-np.roll(q,1,1) if closed else np.gradient(q,axis=1);n=np.cross(a,np.gradient(q,axis=0));n/=np.linalg.norm(n,axis=-1,keepdims=True).clip(1e-9);c=q.mean(1,keepdims=True) if centre is None else np.asarray(centre,float);s=np.sign(((q-c)*n).sum(-1).mean()) or 1.;return n*s
def halve(s,full=1.):
    """The same sheet with twice the threads. full: how much wider the finer cloth is than the hull it was hung in; it crinkles."""
    q,_=D._split(s.p,1,s.closed,0,np.zeros((s.nv,s.nu,2)));q,_=D._split(q,0,False,0,np.zeros(q.shape[:2]+(2,)));nv,nu=q.shape[:2];i=np.arange(nu)//2;r=np.arange(nv)/2;a=np.floor(r).astype(int);b=np.minimum(a+1,s.nv-1);du=(s.du[a]*(1-(r-a))[:,None]+s.du[b]*(r-a)[:,None])[:,i]/2*full
    o=D.Sheet(q,du,s.dv[np.arange(nv-1)//2][:,i]/2,s.closed,s.name);o.pin[::2,::2]=s.pin;m=s.pin&(np.roll(s.pin,-1,1) if s.closed else np.column_stack([s.pin[:,1:],np.zeros(s.nv,bool)]));o.pin[::2,1::2]=m[:,:nu//2];o.lead=q.copy();o.lead[::2,::2]=np.where(s.pin[...,None],s.lead,s.p);return o
def press(f,much=14.,reach=.045,wind=None):
    """Wet cloth: drawn to the skin wherever it hangs near it."""
    def go(s):
        p=s.p.reshape(-1,3);d,n=sample(f,p);w=-n*(much*step(reach,reach*.35,d)*step(.004,.012,d))[:,None]
        if wind is not None:w=w+np.broadcast_to(wind(s) if callable(wind) else np.asarray(wind,float),s.p.shape).reshape(-1,3)
        return w.reshape(s.p.shape)
    return go
def crinkle(s,f,rng,wide=.020,high=.0045,sharp=2.6,free=.010,where=None):
    """Linen: thin ridges that run with the threads, part and join, stand high where the cloth is slack and die where a limb stretches it."""
    q=s.p;nv,nu=q.shape[:2];U=s.nu*s.du.max();n=max(8,int(round(U/wide)));walk=D.warp(nu,rng,.42,14);t=np.arange(nv)/nv;a=2*np.pi*n*walk[None]
    def soft(k,su,sv):z=rng.normal(size=(nv,nu));z=gaussian_filter(z,(sv,su),mode=('nearest','wrap' if s.closed else 'nearest'));return z/z.std()*k
    su,sv=nu/n,nv/14;wander=soft(.55,su*2.2,sv*1.3);one=np.cos(a+wander);two=np.cos(a*(1+1/n*round(n*.31))+soft(.6,su*2,sv)+1.7);m=step(-.55,.55,soft(1.,su*2.6,sv*1.5));h=(1-m)*((1+one)/2)**sharp+m*((1+two)/2)**sharp
    d,_=sample(f,q.reshape(-1,3));d=d.reshape(nv,nu);slack=.34+.66*step(free,free*3.2,d);slack=gaussian_filter(slack,(4,3),mode=('nearest','wrap' if s.closed else 'nearest'));A=high*slack*(.62+.38*np.clip(soft(1.,su*3,sv*1.4)+.6,0,1.6))
    if where is not None:A=A*where(q)
    o=outward(q,s.closed);o=np.stack([gaussian_filter(o[...,j],(3,3),mode=('nearest','wrap' if s.closed else 'nearest')) for j in range(3)],-1);o/=np.linalg.norm(o,axis=-1,keepdims=True).clip(1e-9);s.p=q+o*(h*A)[...,None];return s
def soft(s,k):m=('nearest','wrap' if s.closed else 'nearest');pin=s.p[0].copy();q=np.stack([gaussian_filter(s.p[...,j],(k,k),mode=m) for j in range(3)],-1);q[0]=pin;return q
def deepen(s,much=.6,over=.030):
    """Wool: draw the crests out and the hollows in, as a chisel exaggerates a fold."""
    m=('nearest','wrap' if s.closed else 'nearest');sg=(over/s.dv.mean(),over/s.du.max());b=np.stack([gaussian_filter(s.p[...,j],sg,mode=m) for j in range(3)],-1);d=s.p-b;l=np.linalg.norm(d,axis=-1,keepdims=True);s.p=s.p+d*much*np.minimum(1,.016/l.clip(1e-6));return s
class Model(P.Person):
    """A person whose clothes are kept as sheets until they are carved. Garments take besides their own options: area (what the painter
    calls it), press, wind, full, ridge (linen) or deep (wool), thick. quick: poses only, no second hanging."""
    def __init__(s,body=None,pose=None,dress=(),head=None,seed=1,scale_head=.90,quick=0,solids=()):
        s.f=f=B.Figure(**(body or {}));f.pose(**(pose or {}));s.d=Dress(f,seed);s.d.solids=list(solids);s.parts=[];s.at=f.at;s.sheets={};s.quick=quick;s.cloths=[];s.things=[];s.rng=np.random.default_rng(seed*7+1);s.headname=None
        S2,q2=B.finer(2);s.skin=(S2@s.d.v,B.tris(q2),np.asarray(S2@B.weights_under('head')).ravel())
        n,o=(head,{}) if isinstance(head,str) or head is None else head;s.headlook=dict(o);c,h=P.head_frame(f);s.headR,s.headH=f.R['head']@B.turn([0,1,0],o.get('yaw',0))@B.turn([1,0,0],o.get('nod',0)),h*scale_head;s.headC=f.at['head']+f.R['head']@(c-f.head['head']);s.headname=n
        if n:
            hv,hf,*_=cast_head(n);hv=hv*[(-1 if o.get('mirror') else 1)*o.get('wide',1.),o.get('tall',1.),1.];hf=hf[:,::-1] if o.get('mirror') else hf;s.d.solids=s.d.solids+[(s.headC+(hv*s.headH)@s.headR.T,hf)]
        for g,k in dress:getattr(s,'wear_'+g)(**dict(k))
    hem=.022     # breadth of the woven edge of a cloth: it gets a name of its own, AREA-hem
    oneside=False     # True: mantles have one colour inside and out
    def keep(s,o,area,press_=0,wind=None,full=1.,ridge=None,deep=0.,thick=.0042,arms='LR',under=(),steps=120,reach=.045,bend=4e-6,friction=.3,inside='lining',least=.012,apart=.0072):
        """Hang each sheet once more with twice the threads, then cut its folds."""
        if s.oneside and inside=='lining':inside=area
        for i,x in enumerate(o):
            if not s.quick:
                f=s.d.field(arms,list(under)+list(o[:i]),.007);x=halve(x,full)
                if x.closed:dd,nn=sample(f,x.p[0]);dn=-nn*(np.clip(dd-.0075,0,None)*(dd<.05))[:,None];x.p[0]+=dn;x.lead[0]+=dn   # pins lie on the shoulder
                w=press(f,press_,reach,wind) if press_ or wind is not None else None
                for k in range(4 if w else 1):x.settle(f,steps=steps//(4 if w else 1),wind=w,skin=.006 if i==0 else .005,friction=friction,floor=.004,passes=6,drag=.965,bend=bend,selfd=apart,every=4)
                x.p=soft(x,1.1 if x.closed else 1.7)
                if ridge:crinkle(x,f,s.rng,**ridge)
                if deep:deepen(x,deep)
                o[i].p=(x.p[::2,::2] if x.closed else x.p[::2,::2])[:o[i].nv,:o[i].nu]     # what is worn over it meets the finer cloth
            x.both=s._ends;s.cloths.append((x,area,thick,inside,least))
        s.d._key=None;return o
    _ends=False
    _own=('area','press_','wind','full','ridge','deep','thick','reach','bend2','fric','inside','least','apart','fine_steps')
    def split(s,k,**d):
        k={**d,**k};a={n:k.pop(n) for n in list(k) if n in s._own};a['bend']=a.pop('bend2',4e-6);a['friction']=a.pop('fric',.3);a['steps']=a.pop('fine_steps',120);return a,k
    def wear_peplos(s,**k):
        k={**dict(pins=.128,out=.74),**k};a,k=s.split(k,area='peplos',press_=10,deep=.7,thick=.0046,ridge=dict(wide=.050,high=.0085,sharp=1.7,free=.012));a.setdefault('inside',a['area']);arms=k.get('arms','') if not k.get('sleeves') else 'LR';o=D.peplos(s.d,**k);s.sheets['under']=o;s.keep(o,arms=arms,**a)
        if k.get('belt',True):s.girdle()
    def wear_chiton(s,**k):
        a,k=s.split(k,area='chiton',press_=16,full=1.05,ridge={},thick=.0038);a.setdefault('inside',a['area']);k={**dict(width=3.1,flutes=54,overfold=0,hem=.02,pins=.125,sleeves=.40,out=.62,blouse=.07),**k};o=D.peplos(s.d,**k);s.sheets['under']=o;s.keep(o,arms='LR' if k['sleeves'] else '',**a)
        if k.get('belt',True):s.girdle()
    def wear_tunic(s,**k):
        s.wear_peplos(**{**dict(area='chiton',width=1.9,flutes=28,overfold=0,hem=s.f.at['lowerleg01.L'][1]+.09,pins=.125,blouse=.07,out=.8),**k})
    def wear_himation(s,style='man',**k):
        a,k=s.split(k,area='mantle',least=.0025,deep=.5,thick=.0062);u=s.sheets.get('under',[]);o=D.himation(s.d,style,under=u,**k);s.sheets['over']=o;s.keep(o,under=u,**a)
    def wear_lap(s,**k):
        a,k=s.split(k,area='mantle',least=.0025,deep=.5,thick=.0062);u=s.sheets.get('under',[]);o=D.lap(s.d,under=u,**k);s.sheets['over']=o;s.keep(o,arms='',under=u,**a)
    def wear_end(s,at,along,face,**k):
        a,k=s.split(k,area='mantle',least=.0025,deep=.25,thick=.0056);p=np.array(at(s) if callable(at) else at,float);u=[x for q in s.sheets.values() for x in q][:3];s._ends=True;s.keep([D.cascade(s.d,p,along,face,under=u,**k)],under=u,**a);s._ends=False
    def wear_chlamys(s,**k):
        a,k=s.split(k,area='mantle',least=.0025,deep=.4,thick=.0056);u=s.sheets.get('under',[]);s.keep([D.chlamys(s.d,under=u,**k)],under=u,**a)
    def wear_veil(s,**k):
        a,k=s.split(k,area='veil',deep=.3,thick=.0046);s.keep([D.veil(s,**k)],under=s.sheets.get('under',[]),**a)
    def wear_sail(s,edge,length=1.,width=None,wind=(0,0,-6),steps=260,nu=150,out=(0,0,-1),pins=(0,1),flutes=9,amp=.02,memory=None,**k):
        """A mantle that the wind fills: its upper edge runs through the points given (person's own metres, or a function), held where pins say."""
        a,k=s.split(k,area='mantle',least=.0025,deep=.45,thick=.0056);E=np.array(edge(s) if callable(edge) else edge,float);L,l=D.resample(S.curve(E,80),nu,3);nv=int(length/.0125);w=np.asarray(wind,float);way=unit(w*.6+V(0,-9.8,0));u=np.linspace(0,1,nu);fl=np.sin(2*np.pi*flutes*D.warp(nu,s.rng,.4));q=np.empty((nv,nu,3))
        for j in range(nv):t=j/(nv-1);q[j]=L+way*length*t+np.outer(amp*(1+fl)*D.ease(t*3)+.10*t,unit(out))
        width=l*1.12 if width is None else width;x=D.Sheet(q,np.broadcast_to(D.lerp(l/nu*1.03,width/nu,D.ease(np.arange(nv)/nv*2.5))[:,None],(nv,nu)),length/(nv-1),closed=False,name='sail');g=np.zeros(nu,bool)
        for p in pins:c=int(round(p*(nu-1)));g[max(0,c-3):c+4]=True
        x.pin[0]=g;u_=[y for z in s.sheets.values() for y in z][:3];x.settle(s.d.field('LR',u_,.008),steps=steps,wind=lambda q:w*(1+.25*np.sin(np.arange(q.nv)*.11)[:,None,None])*np.ones((q.nv,q.nu,1)),skin=.010,friction=.35,floor=.004,passes=8,drag=.975,memory=memory,bend=2e-5);a.setdefault('wind',w);s.keep([x],under=u_,**a)
    def girdle(s,r=.0095,area='belt',at=None):
        """The cord under the breast or round the waist, with its bow in front."""
        if getattr(s.d,'belt',None) is None:return
        q=s.d.belt;c=q.mean(0);n_=(q-c)*[1,0,1];q=q+n_/np.linalg.norm(n_,axis=1)[:,None]*.0095;k=np.argsort(np.arctan2(q[:,2]-c[2],q[:,0]-c[0]));q=q[k];q=gaussian_filter1d(q,9,axis=0,mode='wrap')[::4];s.add(S.sweep(np.vstack([q,q[:1]]),r,12,.8),area)
    def add(s,vt,mat,bias=0.,**k):s.things.append((np.asarray(vt[0],float),np.asarray(vt[1],int),mat,k));return s
    # --- to stone ---
    def stone(s,h=.003):
        out=[];v,t,w=s.skin;keep=(w[t]<.5).any(1)
        if s.headname:
            hv,hf,names,HP,marks=head(s.headname);o=s.headlook;hv=hv*[o.get('wide',1.),o.get('tall',1.),1.];L=s.headH;R=s.headR
            if o.get('mirror'):hv=hv*[-1,1,1];hf=hf[:,::-1]
            put=lambda q:s.headC+(q*L)@R.T
            # The head is cut off under the jaw; the neck of the body widens or narrows until it meets it there, as a mason fits a head on.
            ca,cb=FACE[s.headname]['cut'];line=lambda q:q[:,1]-ca-cb*q[:,2];inv=lambda p:((p-s.headC)@R)/L;p=put(hv);ln=line(hv);bare=HP[:,0]>.5
            bq=inv(v);lb=line(bq);polar=lambda q:(np.arctan2(q[:,0],q[:,2]+.03),np.hypot(q[:,0],q[:,2]+.03));ha,hr=polar(hv);ba,br=polar(bq);K=72
            def ring(a,r,m,top=1):
                """Radius round the neck, by direction."""
                k=((a[m]/(2*np.pi)+.5)*K).astype(int)%K;o=np.full(K,np.nan)
                for i in range(K):
                    q=r[m][k==i]
                    if len(q):o[i]=np.percentile(q,80)
                g=~np.isnan(o);i=np.arange(K);return np.interp(i,np.r_[i[g]-K,i[g],i[g]+K],np.tile(o[g],3)) if g.any() else None
            near=(ln>-.004)&(ln<.045)&(hr<.46);rh=ring(ha,hr,near);rb=ring(ba,br,(abs(lb)<.05)&(br<.42));hb=ring(ha,bare.astype(float),near);front=np.cos((np.arange(K)+.5)/K*2*np.pi-np.pi);ratio=np.clip(rh/rb*.985,.80,np.where(front>.45,1.06,1.30));ratio=np.where(hb>.5,ratio,np.minimum(ratio,.97));ratio=gaussian_filter1d(ratio,2.6,mode='wrap')
            w_=step(-.42,-.03,lb)*(br<.62)*(1-.10*step(.0,.12,lb));g=np.interp((ba/(2*np.pi)+.5)*K-.5,np.arange(-1,K+1),np.r_[ratio[-1],ratio,ratio[0]]);k=1+(g-1)*w_;bq=np.column_stack([bq[:,0]*k,bq[:,1],(bq[:,2]+.03)*k-.03]);mv=w_>0;v=v.copy();v[mv]=put(bq[mv])
            free=~bare&((hv[:,1]>-1.02) if s.headname in('veil','braids','athena') else (hv[:,2]>.10)&(ln>-.62));hk=((ln[hf]>0)|free[hf]).any(1)&((ln[hf]>-.05)|free[hf]).all(1);low=~free&(ln<0)&(ln>-.05);hv=hv.copy();hv[low,1]-=ln[low];cu=(1-.20*step(.05,0.,ln))*1.;cu=np.where(bare&(hr<.50)&(ln>-.05),cu,1.);hv[:,0]*=cu;hv[:,2]=(hv[:,2]+.03)*cu-.03;hv[:,1]+=np.where(cu<1,.018*step(.05,0.,ln),0);p=put(hv);q=line(inv(v));up_=w>.02;keep=(~up_[t]).all(1)|((q[t]<.075).all(1)&((np.hypot(*(inv(v)[:,[0,2]]+[0,.03]).T)[t]<.45)|(q[t]<-.12)).all(1));hvv,hff,HPP=tidy(p,hf[hk],HP)
            M=[]
            for m in marks:sc=np.diag([o.get('wide',1.)*(-1 if o.get('mirror') else 1),o.get('tall',1.),1.]);at=np.array(m['at'])/UNIT@sc;M.append({**m,'at':put(at[None])[0].tolist(),'frame':((R*L)@sc@(np.array(m['frame'])/UNIT)).tolist()})
            out.append(dict(v=hvv.astype(np.float32),f=hff.astype(np.int32),names=names,P=HPP.astype(np.float32),marks=M,kind='head'))
        a,b,_=tidy(v,t[keep],w);out.insert(0,dict(v=a.astype(np.float32),f=b,names=['skin'],P=np.ones((len(a),1),np.float32),kind='skin'))
        groups={}
        for x,area,thick,inside,least in s.cloths:groups.setdefault(area,[]).append((x,thick,inside,least))
        for area,l in groups.items():
            pts=np.concatenate([x.p.reshape(-1,3) for x,*_ in l]);b=Box(pts.min(0),pts.max(0),h,pad=.02);src,nn,rim,low=[],[],[],[]
            for x,r,*_ in l:
                q=x.fine(2)[0] if s.quick and h<.005 else x.p;b.sheet(q.reshape(-1,3),x.tris(q),max(r,h*1.15));src.append(q.reshape(-1,3));nn.append(outward(q,x.closed).reshape(-1,3));e=np.zeros(q.shape[:2],bool);e[-4:]=True
                if not x.closed:e[:,:4]=e[:,-4:]=True
                rim.append(e.ravel());g=np.linalg.norm(np.diff(q,axis=0),axis=-1)[::-1].cumsum(0)[::-1];g=np.vstack([g,g[-1:]*0]);low.append((np.minimum(g,g[0]-g) if x.both else g).ravel())     # how far it is to the lower edge
            b.fill();v,f=b.mesh();v,f=crumbs(v,f,.004);v=polish(v,f,6,3 if h<.005 else 1);src,nn,rim=np.concatenate(src),np.concatenate(nn),np.concatenate(rim);_,j=cKDTree(src).query(v,k=3,workers=3);side=((v[:,None]-src[j])*nn[j]).sum(-1).mean(1);p=lining(v,f,side,rim[j[:,0]],l[0][3]);inside=l[0][2]
            hem=np.clip((s.hem-np.concatenate(low)[j].mean(1))/.004+.5,0,1) if inside==area and s.hem else None
            out.append(dict(v=v,f=f,names=[area,inside] if inside!=area else [area,area+'-hem'] if hem is not None else [area],P=(np.column_stack([p,1-p]) if inside!=area else np.column_stack([1-hem,hem]) if hem is not None else np.ones((len(v),1))).astype(np.float32),kind='cloth'))
        for v,f,area,k in s.things:
            q=v[f].astype(float);vol=np.einsum('ij,ij->i',q[:,0],np.cross(q[:,1],q[:,2])).sum();out.append({**dict(v=v.astype(np.float32),f=(f if vol>=0 else f[:,::-1]).astype(np.int32),names=[area],P=np.ones((len(v),1),np.float32),kind='thing'),**k})
        return out
def placed(parts,yaw=0,scale=1.,at=(0,0,0),tilt=0.,roll=0.):
    R=B.turn([0,1,0],yaw)@B.turn([1,0,0],tilt)@B.turn([0,0,1],roll);o=[]
    for p in parts:
        q={**p,'v':(p['v'].astype(float)@R.T*scale+np.asarray(at,float)).astype(np.float32)}
        if p.get('marks'):q['marks']=[{**m,'at':(R@np.array(m['at'])*scale+np.asarray(at,float)).tolist(),'frame':(R@np.array(m['frame'])*scale).tolist()} for m in p['marks']]
        o.append(q)
    return o
def seen(parts,size=1300,floor=-.25,rings=2):
    """Only what the eye can reach from somewhere above the floor: under the cloth nothing needs to be painted."""
    V_=np.concatenate([p['v'] for p in parts]).astype(float);n=np.cumsum([0]+[len(p['v']) for p in parts]);F_=np.concatenate([p['f']+k for p,k in zip(parts,n)]);see=np.zeros(len(F_),bool);c=(V_.min(0)+V_.max(0))/2;R=np.linalg.norm(V_-c,axis=1).max()*1.02;k=size/2/R
    for i in range(54):
        y=1-(i+.5)/54*2;a=i*2.39996
        if y<floor:continue
        r=np.sqrt(1-y*y);d=np.array([r*np.sin(a),y,r*np.cos(a)]);x=unit(np.cross([0,1.,0],d) if r>.05 else [1.,0,0]);u=np.cross(d,x);q=np.column_stack([(V_-c)@x*k+size/2,size/2-(V_-c)@u*k,(V_-c)@d]);_,id_,_,_=N.raster(q,F_,size,size,cull=False);see[np.unique(id_[id_>=0])]=True
    for _ in range(rings):m=np.zeros(len(V_),bool);m[F_[see]]=True;see|=m[F_].any(1)
    o=[];at=0
    for p in parts:
        k=see[at:at+len(p['f'])];at+=len(p['f'])
        if k.any():v,f,q=tidy(p['v'],p['f'][k],p['P']);o.append({**p,'v':v,'f':f,'P':q})
    return o
