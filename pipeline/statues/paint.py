"""Scan to statue, step 2 (ordinary Python: numpy, scipy, Pillow and the basisu tool).

  python3 pipeline/statues/paint.py WORK OUT NAME:FINISH [NAME:FINISH ...]

Reads what build.py left, finds skin, hair and cloth on the full surface, paints
bronze or coloured marble texel by texel and writes OUT/NAME.bin (two meshes), OUT/NAME-{near,middle}-normal.ktx2,
OUT/NAME-FINISH-{near,middle}-{colour,orm}.ktx2 and one row of OUT/far.bin per finish.
Maps: normal in the space of the figure; orm = occlusion, roughness, metal, and in the fourth channel
how much paint or metal lies on the stone (0 = bare marble, which src/sculpt/gallery.js lets glow).
Figures with areas (cast_areas.py) are painted by polychromy.py, bronzes and the rest here.
"""
import sys,os,json,subprocess,tempfile
import numpy as np
np.seterr(all='ignore')   # Apple's matmul raises false alarms
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.ndimage import gaussian_filter,distance_transform_edt
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));sys.dont_write_bytecode=True
import figures as F,carve,stone,polychromy as C
lin=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
# numpy before 2.3 under Python 3.14 overwrites arrays that are still in use: silent wrong colours.
if (lambda c:(c*2,c))(np.ones(400000))[1][0]!=1:raise SystemExit('this numpy and Python do not go together; run with python3.11')
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
hexc=lambda h:lin(np.array([h>>16&255,h>>8&255,h&255])/255)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*(t[...,None] if np.ndim(t) else t)
_r=np.random.default_rng(406).random((64,64,64)).astype(np.float32)
def noise(p,s):
    q=np.asarray(p)/s;i=np.floor(q).astype(int);f=q-i;f=f*f*(3-2*f);o=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                w=np.where(a,f[...,0],1-f[...,0])*np.where(b,f[...,1],1-f[...,1])*np.where(c,f[...,2],1-f[...,2])
                o=o+w*_r[(i[...,0]+a)&63,(i[...,1]+b)&63,(i[...,2]+c)&63]
    return o
fbm=lambda p,s:.55*noise(p,s)+.3*noise(p+3.1,s*.47)+.15*noise(p-7.7,s*.21)

class Shape:
    def __init__(self,work,name):
        self.spec=F.figures[name];self.dir=os.path.join(work,name);z=np.load(self.dir+'/high.npz');self.v,self.f=z['v'].astype(np.float64),z['f'];v,f=self.v,self.f;own=z['part'] if 'part' in z else None
        e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);self.e=np.concatenate([e,e[:,::-1]]);self.deg=np.bincount(self.e[:,0],minlength=len(v)).clip(1)
        n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros_like(v)
        for k in range(3):np.add.at(N,f[:,k],n)
        self.n=N/np.linalg.norm(N,axis=1)[:,None].clip(1e-12);self.tree=cKDTree(v);self.ao=z['ao'].astype(float);self.bent=z['bent'].astype(float)
        # + ridge, - hollow, at three sizes: a line of the chisel, a fold, a limb. Measured in metres, for the mesh is not evenly fine.
        k=self.spec.get('size',1.);self.fine,self.mid,self.broad=(self.rise(r*k)/(h*k) for r,h in ((.0025,.00035),(.009,.0016),(.026,.0055)))
        self.part=None;self.areas=[];self.P=None
        if os.path.exists(self.dir+'/sources.npz'):
            z=np.load(self.dir+'/sources.npz')
            if own is None:d,i=cKDTree(z['v']).query(v,k=3,workers=4)
            else:                                          # loose parts lie close upon each other: each asks only its own
                d,i=np.zeros((len(v),3)),np.zeros((len(v),3),int)
                for a in np.unique(own):m=own==a;j=np.where(z['id']==a)[0];d[m],q=cKDTree(z['v'][j]).query(v[m],k=3,workers=4);i[m]=j[q]
            self.part=z['id'][i[:,0]]
            if 'names' in z:self.areas=[str(n) for n in z['names']];w=1/(d+1e-4)**2;w*=z['id'][i]==self.part[:,None];w/=w.sum(1)[:,None];self.P=(z['P'][i]*w[...,None]).sum(1)
        self.wide()
        self.label=self.regions() if 'regions' in self.spec and not self.spec.get('areas') else np.zeros(len(v),int)
    def wide(self,most=.012,step=.009):
        """A shaft or a panel has corners only at its ends: whoever asks the corners near its middle finds the hand or the rosette
        beside it. So the wide triangles lie strewn with points, and each point knows a corner of its triangle."""
        c=self.v[self.f];l=np.stack([np.linalg.norm(c[:,(k+2)%3]-c[:,(k+1)%3],axis=1) for k in range(3)],1);t=np.where(l.max(1)>most)[0];self.far=None;q,i=[],[]
        for j in t:
            k=int(l[j].argmin());a,b,d=c[j,k],c[j,(k+1)%3],c[j,(k+2)%3];n=int(np.ceil(l[j].max()/step));s=(np.arange(n)+.5)/n
            for h in range(int(np.ceil(l[j,k]/step))):
                x=s*(h+.5)/np.ceil(l[j,k]/step);q.append(a+s[:,None]*(b-a)+x[:,None]*(d-b));i.append(np.full(n,self.f[j,k]))
        if len(t):self.far=cKDTree(np.concatenate(q));self.at=np.concatenate(i)
    def close(self,q):
        """Corners of the triangles that may lie nearest to each point."""
        i=self.tree.query(q,k=6,workers=4)[1]
        return i if self.far is None else np.column_stack([i,self.at[self.far.query(q,k=2,workers=4)[1]]])
    def rise(self,r):
        """How far the surface stands above its own average within r."""
        v,n=self.v,self.n;c=r*.5;key=np.floor(v/c).astype(np.int64);side=(n>0)@np.array([1,2,4]);key=((key[:,0]*73856093)^(key[:,1]*19349663)^(key[:,2]*83492791))*8+side;_,i=np.unique(key,return_inverse=True);i=i.ravel();m=np.bincount(i).astype(float)
        q=np.stack([np.bincount(i,v[:,a])/m for a in range(3)],1);qn=np.stack([np.bincount(i,n[:,a])/m for a in range(3)],1);d,j=cKDTree(q).query(v,k=26,distance_upper_bound=r*2.2,workers=4);ok=np.isfinite(d);j=np.where(ok,j,0);w=np.exp(-(np.where(ok,d,9.)/r)**2)*np.clip(((qn[j]*n[:,None]).sum(2)+.25)*2,0,1)*ok
        return ((v*w.sum(1)[:,None]-(q[j]*w[...,None]).sum(1))*n).sum(1)/w.sum(1).clip(1e-9)
    def mean(self,x,k):
        x=np.asarray(x,float)
        for _ in range(k):x=np.stack([np.bincount(self.e[:,0],x[self.e[:,1],i],len(x)) for i in range(x.shape[1])],1)/self.deg[:,None]
        return x
    def graph(self,cost):return coo_matrix((cost,(self.e[:,0],self.e[:,1])),shape=(len(self.v),)*2).tocsr()
    def hit(self,s):
        """A seed (view, across, up) lands on the first surface seen from that side."""
        if len(s)==3 and not isinstance(s[0],str):return self.tree.query(s)[1]
        k,a,y=s;ax,sg,dep,ds={'f':(0,1,2,1),'b':(0,-1,2,-1),'r':(2,-1,0,1),'l':(2,1,0,-1)}[k]
        m=np.where((abs(self.v[:,ax]-a*sg)<.012)&(abs(self.v[:,1]-y)<.012))[0]
        if not len(m):raise ValueError('seed misses '+str(s))
        return m[np.argmax(self.v[m,dep]*ds)]
    def regions(self):
        """Grow from seeds; a carved hollow between two materials is expensive to cross."""
        h=np.clip(-(.6*self.fine+.8*self.mid),0,3);l=np.linalg.norm(self.v[self.e[:,0]]-self.v[self.e[:,1]],axis=1);cost=l*(1+14*np.maximum(h[self.e[:,0]],h[self.e[:,1]])**1.5)
        if 'within' in self.spec:cost=np.where(self.part[self.e[:,0]]!=self.part[self.e[:,1]],cost*2000,cost)   # colour stays on its own piece
        g=self.graph(cost)
        ids,lab=[],[]
        for r,(name,seeds) in enumerate(self.spec['regions']):
            for s in seeds:
                try:ids.append(self.hit(s));lab.append(r)
                except ValueError as e:print('  ',name,e)
        _,_,src=dijkstra(g,indices=ids,min_only=True,return_predecessors=True);m=np.zeros(len(self.v),int);m[ids]=lab
        L=np.where(src>=0,m[src.clip(0)],0)
        for name,test in self.spec.get('force',[]):L[test(self.v,L)]=[r[0] for r in self.spec['regions']].index(name)
        for name,ids in self.spec.get('whole',{}).items():L[np.isin(self.part,ids)]=[r[0] for r in self.spec['regions']].index(name)
        for _ in range(4):   # majority vote cleans the frayed line
            k=max(L)+1;c=np.stack([np.bincount(self.e[:,0],L[self.e[:,1]]==i,len(L)) for i in range(k)],1);L=np.where(c.max(1)>.6*self.deg,c.argmax(1),L)
        return L
    def isregion(self,*names):
        o=np.zeros(len(self.v),bool)
        if self.spec.get('areas'):return np.isin(self.P.argmax(1),[i for i,n in enumerate(self.areas) if n in names])
        for i,(n,_) in enumerate(self.spec.get('regions',[])):
            if n in names:o|=self.label==i
        return o
    def edge(self,mask,other=None):
        """Distance over the surface from the border of a region, inside it."""
        a,b=self.e.T;m=mask[a]&~mask[b]
        if other is not None:m&=other[b]
        s=np.unique(a[m])
        if not len(s):return np.full(len(mask),9.)
        l=np.linalg.norm(self.v[a]-self.v[b],axis=1);k=mask[a]&mask[b]
        g=coo_matrix((l[k],(a[k],b[k])),shape=(len(mask),)*2).tocsr();d=dijkstra(g,indices=s,min_only=True,limit=.3);return np.where(np.isfinite(d),d,9.)

class Texels:
    """What lies on the full stone nearest to each texel (or corner) of a reduced mesh."""
    def __init__(self,S,q,qn,ok=None,texel=None):
        self.S=S;self.ok=ok;self.shape=None if ok is None else ok.shape;t,self.w=stone.nearest(q,qn,S.v,S.n,S.f,S.close(q));self.i=S.f[t]
        self.p=self(S.v);n=self(S.n);self.n=n/np.linalg.norm(n,axis=1)[:,None].clip(1e-9);self.nmap=self.n.copy();self.ao=self(S.ao).clip(0,1);self.texel=np.full(len(q),.002) if texel is None else texel   # metres to a texel
        self.fine,self.mid,self.broad=self(S.fine),self(S.mid),self(S.broad)
    @staticmethod
    def of(S,z,size):
        """The texels of a mesh with charts."""
        v,f=z['v'].astype(float),z['loop'];n=stone.normals(v,f);tri,b=stone.unfold(z['uv'],size);ok=tri>=0;t=tri[ok];b=b[ok];b=np.column_stack([1-b.sum(1),b]);u=z['uv'].astype(float)*size;c=v[f];A=np.linalg.norm(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]),axis=1);B=abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0]))
        q=(c[t]*b[...,None]).sum(1);m=(n[f[t]]*b[...,None]).sum(1);T=Texels(S,q,m/np.linalg.norm(m,axis=1)[:,None].clip(1e-9),ok,np.sqrt(A/B.clip(1e-9))[t].clip(2e-4,.006))
        # How far one texel to the right and one row on lead over the stone.
        e,g=u[:,1]-u[:,0],u[:,2]-u[:,0];D=e[:,0]*g[:,1]-e[:,1]*g[:,0];D=np.where(abs(D)<1e-9,1e-9,D)[:,None];d,h=c[:,1]-c[:,0],c[:,2]-c[:,0];T.q,T.m,T.right,T.on=q,m,((d*g[:,1:]-h*e[:,1:])/D)[t],((h*e[:,:1]-d*g[:,:1])/D)[t];return T
    def within(self,i,a,b):
        """The same place a part of a texel further."""
        m=self.m[i];return Texels(self.S,self.q[i]+self.right[i]*a+self.on[i]*b,m/np.linalg.norm(m,axis=1)[:,None].clip(1e-9),None,self.texel[i]*.5)
    def area(self,i):
        """Share of an area, in full where its chance is the greatest."""
        P=self(self.S.P);o=P.copy();o[:,i]=-1;return np.clip((P[:,i]-o.max(1))*6+.5,0,1)
    def __call__(self,a):
        a=np.asarray(a,float);return (a[self.i]*(self.w if a.ndim==1 else self.w[...,None])).sum(1)
def features(T,spec):
    """Eyes with iris and pupil, and the lips: exact shapes, not vertices."""
    k=('white','iris','ring','pupil','lash','lid','tear','brow','lips','parting');return carve.painted_face(spec['face'],T.p) if spec.get('face') else {n:np.zeros(len(T.p)) for n in k}
def bronze(T,spec,opt):
    """Kept as the Greeks kept it: rubbed with oil, golden brown, dark only where cloths do not reach
    (Plutarch, De Pyth. or. 2, wonders at a blue bloom; R. Mattusch, Classical Bronzes 1996)."""
    n=len(T.p);f=features(T,spec);cl=fbm(T.p,.16);sp=fbm(T.p,.018)
    base=np.tile(opt.get('metal',np.array([.43,.243,.092])),(n,1));warm=np.array([.60,.365,.145]);dark=np.array([.135,.075,.034])
    c=mix(base,base*np.array([.80,.70,.62]),step(.35,.75,cl)*.75)
    rub=np.clip(.55*np.clip(T.mid,0,1.4)+.5*np.clip(T.fine,0,1.4)+.25*np.clip(T.broad,0,1),0,1)*step(.25,.8,T.ao);c=mix(c,np.tile(warm,(n,1)),rub*.75)
    calm=spec.get('calm',1);hol=np.clip(calm*(.30*np.clip(-T.mid,0,1.6)+.30*np.clip(-T.fine,0,1.5))+.8*(1-step(.05,.62,T.ao)),0,1);c=mix(c,np.tile(dark,(n,1)),hol*.8)
    streak=fbm(T.p*np.array([1,.07,1]),.03)*step(-.2,.5,-abs(T.n[:,1])+.45);c*=(1-.22*step(.5,.72,streak))[:,None];c*=(.9+.2*sp)[:,None]
    rough=.36+.13*(cl-.5)+.22*hol-.08*rub+.10*(sp-.5);metal=np.full(n,1.)-.12*hol
    if T.S.part is not None:
        k=T(np.isin(T.S.part,opt.get('cloth',[])).astype(float));c=mix(c,c*np.array([.74,.68,.62]),k*.8);rough+=.07*k
    if opt.get('hair'):k=T(T.S.isregion('hair').astype(float));c=mix(c,c*np.array([.55,.5,.47]),k*.85)
    if opt.get('garment'):k=T(T.S.isregion(*opt['garment']).astype(float));c=mix(c,c*np.array([.76,.69,.62]),k*.8);rough+=.07*k
    cop=np.array([.34,.105,.052]);c=mix(c,np.tile(cop,(n,1))*(.75+.5*T.ao)[:,None],f['lips']*.8);rough=np.where(f['lips']>.5,.46,rough)
    for k,h,m in (('lid',0x1b110b,.6),('white',0xe9e0cd,0),('iris',0x5a2f14,0),('pupil',0x0b0807,0)):
        t=f[k];c=mix(c,np.tile(hexc(h),(n,1))*(.55+.45*T.ao)[:,None],t);metal=metal*(1-t)+m*t;rough=rough*(1-t)+(.14 if m==0 else .5)*t
    return c,np.clip(rough,.1,.9),metal
def meander(s,d,w):
    """Running key: s along the hem, d in from it, band of width w. 1 = line."""
    u=(s/w)%1;v=d/w;t=.115
    line=lambda a,b,c,e:((u>=a-t/2)&(u<=b+t/2)&(v>=c-t/2)&(v<=e+t/2))
    k=line(.06,.94,.88,.88)|line(.06,.06,.12,.88)|line(.94,.94,.12,.88)*0|line(.70,.70,.34,.88)|line(.34,.70,.34,.34)|line(.34,.34,.34,.62)|line(.94,1.06,.12,.12)|line(.88,.88,.12,.88)|line(.88,1.06,.12,.12)|line(0,.06,.12,.12)
    return k.astype(float)
def painted(T,spec,opt):
    """Coloured marble. Pigments and borders after the traces listed in ATTRIBUTIONS.md and
    docs of V. Brinkmann, Bunte Goetter; the choice for each figure is conjectural."""
    n=len(T.p);S=T.S;f=features(T,spec);cl=fbm(T.p,.22);sp=fbm(T.p,.012);stone=mix(np.tile(hexc(0xe9dfca),(n,1)),np.tile(hexc(0xd9c39a),(n,1)),step(.42,.75,cl)*.7)
    c=stone.copy();rough=np.full(n,.55);age=opt.get('age',.35)
    for region,look in opt['paint'].items():
        m=S.isregion(region);k=np.clip((T(m.astype(float))-.5)*5+.5,0,1)
        if not k.any():continue
        col=np.tile(hexc(look['colour']),(n,1));r=look.get('rough',.72)
        if region=='hair':col=col*(.62+.5*np.clip(.5+.5*T.fine+.4*T.mid,0,1.4))[:,None]
        if 'dot' in look:   # sprinkled rosettes and stars on the cloth
            q=T.p/look.get('pitch',.085);j=np.floor(q);h=np.modf(np.sin((j@np.array([12.98,78.23,37.71])))*43758.5)[0]
            u=np.stack([(T.p@np.array([1,0,0.])),T.p[:,1]],1)/look.get('pitch',.085);u[:,0]+=.5*(np.floor(u[:,1])%2);g=(u%1)-.5;rr=np.hypot(g[:,0],g[:,1]);a=np.arctan2(g[:,1],g[:,0]);star=step(.20,.16,rr/(.62+.38*abs(np.cos(3*a))))*(abs(T.n[:,2])>.45)
            col=mix(col,np.tile(hexc(look['dot']),(n,1)),star)
        if 'border' in look:
            D=T(np.minimum(S.edge(m,None if not look.get('against') else S.isregion(*look['against'])),.3));w=look.get('width',.05);s=np.arctan2(T.p[:,0],T.p[:,2])*look.get('round',.24)+.35*T.p[:,1]*look.get('climb',0)
            b=hexc(look['border']);g=hexc(look.get('ground',0xe8dcc0));band=step(w+.012,w+.010,D)*step(.002,.004,D);inner=((D>.010)&(D<w+.002))*look.get('key',0)
            col=mix(col,np.tile(b,(n,1)),band);col=mix(col,np.tile(g,(n,1)),inner*1.)
            key=meander(s,(D-.010).clip(0),w-.008)*inner;col=mix(col,np.tile(b,(n,1)),key)
        # Colour rubs from the ridges first and stays in the folds.
        wear=np.clip(age*(step(.45,.8,fbm(T.p,.05))*.9+.9*np.clip(T.mid,0,1.2)*step(.3,.7,sp)+.35*np.clip(T.n[:,1],0,1)),0,.85);wear=wear*(.35 if region in('skin','hair') else 1)
        c=mix(c,mix(col*(.94+.12*sp)[:,None],stone,wear),k*look.get('cover',.96));rough=rough*(1-k)+r*k
    c=mix(c,np.tile(hexc(0x9b4a3e),(n,1)),f['lips']*.85)
    for k,h,g in (('brow',0x3a2318,.7),('lid',0x2a1a14,.65),('white',0xefe7d6,1),('iris',0x6b3a1c,1),('pupil',0x120c0a,1)):c=mix(c,np.tile(hexc(h),(n,1)),f[k]*g);rough=rough*(1-f[k])+.25*f[k]
    # Hollows keep the colour of the cloth, only deeper and warmer.
    dust=np.clip(.40*np.clip(-T.mid,0,1.4)+.7*(1-step(.05,.55,T.ao)),0,1);c=mix(c,c*np.array([.66,.56,.47]),dust*.6)
    grime=step(.55,.8,fbm(T.p*np.array([1,.12,1]),.05))*step(.1,-.5,T.n[:,1])*.25;c=mix(c,c*np.array([.72,.66,.56]),grime)
    return c,np.clip(rough,.2,.95),np.zeros(n)
def look_again(T,K,spec,opt,out,shots=7):
    """Where areas, bands or the lines of an eye meet inside a texel, take the mean of several places in it."""
    ok=T.ok;X=np.zeros(ok.shape+(3,));P=X.copy();X[ok]=srgb(T.flat.clip(0,1));P[ok]=T.p;E=np.zeros(ok.shape,bool);far=.006*spec.get('size',1.)
    for ax in (0,1):
        a,b=np.moveaxis(X,ax,0),np.moveaxis(P,ax,0);k=np.moveaxis(ok,ax,0);h=(abs(a[1:]-a[:-1]).max(-1)>.05)&k[1:]&k[:-1]&(np.linalg.norm(b[1:]-b[:-1],axis=-1)<far);e=np.moveaxis(E,ax,0);e[1:]|=h;e[:-1]|=h
    i=np.where(E[ok])[0]
    if not len(i):return out
    sums=[np.zeros((len(i),)+o.shape[1:]) for o in out]
    for n in range(shots):
        a,b=((n+1)*.7548776662%1)-.5,((n+1)*.5698402910%1)-.5
        for x,y in zip(sums,C.paint(T.within(i,a,b),K,spec,opt)):x+=y/shots
    for o,x in zip(out,sums):o[i]=x
    return out
def fill(a,ok):
    i=distance_transform_edt(~ok,return_distances=False,return_indices=True);return a[tuple(i)]
full=['taskpolicy','-a'] if os.path.exists('/usr/sbin/taskpolicy') else []   # macOS holds what a background job starts to a tenth of a core
def ktx(img,path,linear,q,tmp):
    p=os.path.join(tmp,'t.png');Image.fromarray(img[::-1]).save(p)
    a=[*full,'basisu',p,'-ktx2','-mipmap','-output_file',path,'-no_multithreading']+(['-linear','-mip_linear'] if linear else ['-mip_srgb'])
    a+=['-uastc','-uastc_level','2' if q<1 else '1','-uastc_rdo_l',str(q)] if q else ['-q','255','-comp_level','2']
    subprocess.run(a,check=True,stdout=subprocess.DEVNULL)
def weld(z):
    loop,uv,n=z['loop'].reshape(-1),np.round(z['uv'].reshape(-1,2)*65535).clip(0,65535).astype(np.int64),z['n'];k=np.column_stack([loop,uv]);u,i=np.unique(k,axis=0,return_inverse=True)
    return z['v'][u[:,0]],n[u[:,0]],u[:,1:].astype(np.uint16),i.reshape(-1,3)
def order(tri,n):
    """Walk the triangles for the vertex cache."""
    adj=[[] for _ in range(n)]
    for t,(a,b,c) in enumerate(tri):adj[a].append(t);adj[b].append(t);adj[c].append(t)
    done=np.zeros(len(tri),bool);out=[];q=[]
    for s in range(len(tri)):
        if done[s]:continue
        q.append(s);done[s]=True;h=len(q)-1
        while h<len(q):
            t=q[h];h+=1
            for v in tri[t]:
                for w in adj[v]:
                    if not done[w]:done[w]=True;q.append(w)
    tri=tri[q];m=np.full(n,-1);u,first=np.unique(tri.reshape(-1),return_index=True);m[u[np.argsort(first)]]=np.arange(len(u));return m[tri],np.argsort(m)[(m<0).sum():]   # corners that no face uses are left out
def area(p,t):t=p[t].astype(float);return np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()/2
def pack(p,n,uv,t):
    whole=area(p,t);t,o=order(t,len(p));p,n=p[o],n[o];assert abs(area(p,t)/whole-1)<.001,'packing tore the mesh';uv=None if uv is None else uv[o];lo,hi=p.min(0),p.max(0)
    a=[np.round((p-lo)/(hi-lo)*65535).astype(np.uint16),np.zeros(len(p),np.uint16)];P=np.column_stack(a);N=np.column_stack([np.round(n*127).astype(np.int8),np.zeros(len(n),np.int8)])
    idx=t.astype(np.uint16 if len(p)<65536 else np.uint32).reshape(-1);b=[P.tobytes(),N.tobytes()]+([uv.tobytes()] if uv is not None else [])+[idx.tobytes()+b'\0'*(-idx.nbytes%4)]
    return {'verts':len(p),'index':len(idx),'lo':lo.round(5).tolist(),'hi':hi.round(5).tolist()},b''.join(b),o
def container(head,blobs,path):
    h=json.dumps(head,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(path,'wb').write(b'CAST'+np.uint32(len(h)).tobytes()+h+b''.join(blobs))
def main(work,out,jobs):
    os.makedirs(out,exist_ok=True)
    byname={}
    for j in jobs:a,b=j.split(':');byname.setdefault(a,[]).append(b)
    for name,finishes in byname.items():
        S=Shape(work,name);spec=S.spec;marks=json.load(open(f'{S.dir}/face.json')) if os.path.exists(f'{S.dir}/face.json') else [];spec['face']=marks;K=C.Skin(S) if spec.get('areas') else None;head={'levels':[]};blobs=[];z=[np.load(f'{S.dir}/lod{i}.npz') for i in range(3)]
        for i in (0,1):
            m,b,_=pack(*weld(z[i]));head['levels'].append(m);blobs.append(b)
        container(head,blobs,f'{out}/{name}.bin')
        with tempfile.TemporaryDirectory() as tmp:
            for i in (0,1):
                lv=('near','middle')[i];size=spec.get('levels',F.levels)[i][1];T=Texels.of(S,z[i],size);ok=T.ok;bent=None
                for centre,r in spec.get('soften',[]):   # loose parts: the seam is melted in the picture
                    m=np.where(np.linalg.norm((T.p-np.array(centre))/np.array(r),axis=1)<1)[0]
                    if len(m):t=cKDTree(T.p[m]);d,j=t.query(T.p[m],k=48,workers=4);q=T.nmap[m][j];q=q.mean(1);l=np.linalg.norm((T.p[m]-np.array(centre))/np.array(r),axis=1);q=T.nmap[m]+(q/np.linalg.norm(q,axis=1)[:,None].clip(1e-6)-T.nmap[m])*np.clip(1.6*(1-l),0,1)[:,None];T.nmap[m]=q/np.linalg.norm(q,axis=1)[:,None]
                plain=T.nmap.copy()
                for fin in finishes:
                    opt=F.finish(name,fin);T.nmap=plain.copy()
                    if opt['kind']=='bronze':c,r,mt=bronze(T,spec,opt);cv=np.ones(len(r))
                    elif K:c,r,mt,cv=look_again(T,K,spec,opt,C.paint(T,K,spec,opt))
                    else:c,r,mt=painted(T,spec,opt);cv=np.ones(len(r))
                    if bent is None:
                        bent=np.zeros((size,size,3));bent[ok]=T.nmap;bent=fill(bent,ok);made=f'{out}/{name}-{lv}-normal.ktx2';ktx(np.round((bent*.5+.5)*255).clip(0,255).astype(np.uint8),made,True,1.4,tmp)
                    X=np.zeros((size,size,3));X[ok]=c;O=np.zeros((size,size,4));O[ok]=np.column_stack([T.ao,r,mt,cv]);X=np.round(srgb(fill(X,ok).clip(0,1))*255).astype(np.uint8);O=np.round(fill(O,ok).clip(0,1)*255).astype(np.uint8)
                    small=np.dstack([np.asarray(Image.fromarray(O[...,q]).resize((size//2,)*2,Image.BOX)) for q in range(4)])
                    ktx(X,f'{out}/{name}-{fin}-{lv}-colour.ktx2',False,spec.get('fine',0) if i==0 else 0,tmp);ktx(small,f'{out}/{name}-{fin}-{lv}-orm.ktx2',True,1.,tmp)
                    if '--png' in sys.argv:Image.fromarray(X[::-1]).save(f'{S.dir}/{fin}{i}.png');Image.fromarray(O[::-1]).save(f'{S.dir}/{fin}{i}_orm.png');Image.fromarray(np.round((bent*.5+.5)*255).clip(0,255).astype(np.uint8)[::-1]).save(f'{S.dir}/n{i}.png')
        # The far mesh carries its colours on its corners.
        v=z[2]['v'];l=z[2]['loop'];T=Texels(S,v,stone.normals(v,l),texel=np.full(len(v),.012))
        for fin in finishes:
            opt=F.finish(name,fin);c,r,mt=bronze(T,spec,opt) if opt['kind']=='bronze' else C.paint(T,K,spec,opt)[:3] if K else painted(T,spec,opt);m,b,od=pack(v,z[2]['n'],None,l)
            col=np.column_stack([np.round(srgb((c).clip(0,1))*255).astype(np.uint8),np.round(T.ao.clip(0,1)*255).astype(np.uint8)])[od];m['rough']=round(float(r.mean()),3);m['metal']=round(float(mt.mean()),3);m['name']=f'{name}-{fin}'
            container({'levels':[m]},[b,col.tobytes()],f'{S.dir}/far-{fin}.bin')
        print(name,finishes,'done',flush=True)
def gather(work,out):
    """All far meshes in one small file, loaded once. What this work folder does not hold stays as it was."""
    new={};head=[];blobs=[];at=0;old=out+'/far.bin'
    if os.path.exists(old):
        b=open(old,'rb').read();k=int.from_bytes(b[4:8],'little');L=json.loads(b[8:8+k])['levels']
        for i,m in enumerate(L):new[m['name']]=(m,b[8+k+m['at']:8+k+(L[i+1]['at'] if i+1<len(L) else len(b)-8-k)])
    for n in os.listdir(work):
        for f in os.listdir(os.path.join(work,n)) if os.path.isdir(os.path.join(work,n)) else []:
            if f.startswith('far-'):b=open(os.path.join(work,n,f),'rb').read();k=int.from_bytes(b[4:8],'little');m=json.loads(b[8:8+k])['levels'][0];new[m['name']]=(m,b[8+k:])
    new={n:q for n,q in new.items() if os.path.exists(f'{out}/{n}-near-colour.ktx2')}   # a robe that is no longer painted leaves the city
    for n in sorted(new):m,d=new[n];m['at']=at;at+=len(d);head.append(m);blobs.append(d)
    container({'levels':head},blobs,old)
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x!='--png'];main(a[0],a[1],a[2:]);gather(a[0],a[1])
