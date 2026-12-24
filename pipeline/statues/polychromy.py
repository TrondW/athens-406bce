"""Painted marble, texel by texel.

The method follows what is known of the craft: the stone is finished to a silken skin and waxed;
colour is laid on thin, in egg or wax, so the marble works through it; it lies thicker in the
hollows, where the brush leaves it, and thins on the ridges; hems, eyes, lips and hair carry the
strongest colour and the sharpest lines; cloth is patterned in small bands and scattered figures
(V. Brinkmann, Bunte Goetter, 2003 and later; the Peplos Kore, Phrasikleia; G. Verri and others,
The goddess' new clothes: the carving and polychromy of the Parthenon Sculptures, Antiquity 97,
2023; for flesh and faces also the Alexander Sarcophagus, some eighty years younger). Which
statue wore which colour is not known unless its finish says so: conjectural.

Skin of the figure: areas.py gives each corner its chance of being skin, hair or a cloth. The line
where two chances are equal is drawn through the triangles, so a border is as sharp as the texel
and a woven band can follow a hem by its length.
"""
import os,json,numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components,dijkstra
from scipy.ndimage import gaussian_filter1d,binary_dilation,map_coordinates
from scipy.sparse.linalg import cg
from scipy.sparse import diags
import carve
np.seterr(all='ignore')
lin=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
hexc=lambda h:lin(np.array([h>>16&255,h>>8&255,h&255])/255)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*(np.asarray(t)[...,None] if np.ndim(t) else t)
_r=np.random.default_rng(406).random((64,64,64)).astype(np.float32)
def noise(p,s):
    q=np.asarray(p,float)/s;i=np.floor(q);f=q-i;return map_coordinates(_r,(i+f*f*(3-2*f)).T,order=1,mode='grid-wrap')
fbm=lambda p,s:.55*noise(p,s)+.3*noise(p+3.1,s*.47)+.15*noise(p-7.7,s*.21)

class Lines:
    """Borders of one area: points every half millimetre with their length along the line."""
    def __init__(self,S,D,other):
        v,f=S.v,S.f;s=D>0;a=s[f];k=a.sum(1);t=f[(k==1)|(k==2)]
        self.p=np.zeros((0,3));self.g=np.zeros((0,3));self.s=np.zeros(0);self.o=np.zeros(0,int);self.chain=np.zeros(0,int);self.tree=None;even=.0009*S.S.spec.get('size',1.)
        if not len(t):return
        e=np.stack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]],1);cross=s[e[...,0]]!=s[e[...,1]];e=np.sort(e,-1);key=e[...,0].astype(np.int64)*len(v)+e[...,1]
        ids,inv=np.unique(key[cross],return_inverse=True);A=ids//len(v);B=ids%len(v);w=(D[A]/(D[A]-D[B]))[:,None];p=v[A]*(1-w)+v[B]*w;o=np.where(s[A],other[B],other[A]);into=(v[A]-v[B])*np.where(s[A],1.,-1.)[:,None];into/=np.linalg.norm(into,axis=1)[:,None].clip(1e-12)
        pair=inv.reshape(-1,2)
        # Walk each loop from end to end and measure it.
        nb=[[] for _ in range(len(p))]
        for a,b in pair:nb[a].append(b);nb[b].append(a)
        done=np.zeros(len(p),bool);P,L,O,I,N=[],[],[],[],[];order=np.argsort([len(n)!=1 for n in nb],kind='stable')
        for s0 in order:
            if done[s0]:continue
            chain=[s0];done[s0]=True;c=s0
            while True:
                n=[q for q in nb[c] if not done[q]]
                if not n:break
                c=n[0];done[c]=True;chain.append(c)
            if len(chain)<3:continue
            closed=len(chain)>8 and chain[0] in nb[chain[-1]];chain=chain+chain[:1] if closed else chain
            measure=lambda q:np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
            at=lambda q,d,u:np.column_stack([np.interp(u,d,q[:,i]) for i in range(q.shape[1])])
            q=p[chain];d=measure(q)
            if d[-1]<.008:continue
            # The mesh leaves the line as rough as its triangles: even it by length, then measure it again.
            u=np.arange(0,d[-1],.0005);mode='wrap' if closed else 'nearest';r=gaussian_filter1d(at(q,d,u),even/.0005,axis=0,mode=mode);n=gaussian_filter1d(at(into[chain],d,u),even/.0005,axis=0,mode=mode)
            t=np.gradient(r,axis=0);t/=np.linalg.norm(t,axis=1)[:,None].clip(1e-12);n-=t*(n*t).sum(1)[:,None];n/=np.linalg.norm(n,axis=1)[:,None].clip(1e-12)
            P.append(r);L.append(measure(r));O.append(o[chain][np.searchsorted(d,u).clip(0,len(chain)-1)]);N.append(n);I.append(np.full(len(r),len(I)))
        if P:self.p,self.s,self.o,self.g,self.chain=map(np.concatenate,(P,L,O,N,I));self.tree=cKDTree(self.p)
class Skin:
    """The joined surface with its areas, borders, hollows and hair."""
    def __init__(self,S):
        self.S=S;self.v=S.v;self.f=S.f;self.names=S.areas;self.P=S.P;self._lines={};self.spread(S.spec.get('even',.0028)*S.spec.get('size',1.));self.clean(S.spec.get('least',9e-4)*S.spec.get('size',1.)**2);self.top=np.argsort(-self.P,1)
    def spread(self,far):
        """The finder's borders are as rough as the mesh. Let each area seep into its neighbours by a few millimetres
        along the surface (heat, two steps) and take the line where they balance."""
        v,f=self.v,self.f;n=len(v);I,J,W=[],[],[];A=np.zeros(n)
        for k in range(3):
            a,b,c=f[:,k],f[:,(k+1)%3],f[:,(k+2)%3];x,y=v[a]-v[c],v[b]-v[c];cr=np.linalg.norm(np.cross(x,y),axis=1).clip(1e-14);w=np.clip((x*y).sum(1)/cr/2,.02,4.);I+=[a,b];J+=[b,a];W+=[w,w];A+=np.bincount(c,cr/6,n)
        W=coo_matrix((np.concatenate(W),(np.concatenate(I),np.concatenate(J))),shape=(n,n)).tocsr();A=A.clip(1e-12);M=diags(A)+(diags(np.asarray(W.sum(1)).ravel())-W)*(far**2/4);D=diags(1/M.diagonal());P=self.P.astype(float)
        for _ in range(2):P=np.stack([cg(M,A*P[:,i],x0=P[:,i],rtol=1e-4,maxiter=60,M=D)[0] for i in range(P.shape[1])],1).clip(0,1)
        self.P=P/P.sum(1)[:,None].clip(1e-9)
    def clean(self,least):
        """A spot of cloth smaller than a thumb in the middle of the hair is an error of the finder."""
        S=self.S;t=S.v[S.f];A=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/6;a=sum(np.bincount(S.f[:,k],A,len(S.v)) for k in range(3))
        for _ in range(4):
            L=self.P.argmax(1);i,j=S.e.T;m=L[i]==L[j];n,c=connected_components(coo_matrix((np.ones(m.sum()),(i[m],j[m])),shape=(len(L),)*2),False);bad=(np.bincount(c,a,n)<least)[c]
            if not bad.any():break
            P=self.P.copy();P[np.where(bad)[0],L[bad]]=0;q=P.sum(1);k=q>1e-6;P[k]/=q[k][:,None]
            for _ in range(40):   # where nothing else was thinkable, ask the neighbours
                k=P.sum(1)<1e-6
                if not k.any():break
                P[k]=np.stack([np.bincount(S.e[:,0],P[S.e[:,1],x],len(P)) for x in range(P.shape[1])],1)[k];q=P[k].sum(1);P[k]=np.where(q[:,None]>1e-6,P[k]/q[:,None].clip(1e-9),0)
            self.P=P
        S.P=self.P
    def field(self,k):
        o=self.P.copy();o[:,k]=-1;return self.P[:,k]-o.max(1),o.argmax(1)
    def lines(self,k):
        if k not in self._lines:self._lines[k]=Lines(self,*self.field(k))
        return self._lines[k]
    def graph(self):
        """Ways over the surface: edges, and the straight way across two triangles (else a distance runs in zigzag)."""
        if not hasattr(self,'_graph'):
            v,f=self.v,self.f;e=np.concatenate([f[:,[0,1,2]],f[:,[1,2,0]],f[:,[2,0,1]]]);k=np.sort(e[:,:2],1);k=k[:,0].astype(np.int64)*len(v)+k[:,1];o=np.argsort(k,kind='stable');e,k=e[o],k[o];h=np.where(k[1:]==k[:-1])[0];x=e[h];c,d=x[:,2],e[h+1][:,2]
            a,b=v[x[:,0]],v[x[:,1]];l=np.linalg.norm(b-a,axis=1).clip(1e-9);t=(b-a)/l[:,None];C=v[c]-a;E=v[d]-a;x1=(C*t).sum(1);x2=(E*t).sum(1);h1=np.linalg.norm(C-x1[:,None]*t,axis=1);h2=np.linalg.norm(E-x2[:,None]*t,axis=1);cut=(x1*h2+x2*h1)/(h1+h2).clip(1e-12);ok=(cut>0)&(cut<l)
            u=np.unique(k);A=np.concatenate([u//len(v),c[ok]]);B=np.concatenate([u%len(v),d[ok]]);W=np.concatenate([np.linalg.norm(v[u//len(v)]-v[u%len(v)],axis=1),np.hypot(x1-x2,h1+h2)[ok]]);self._graph=A,B,W.clip(1e-7)
        return self._graph
    def weave(self,i,to=None,where=None,reach=.08):
        """For the corners of area i: the way up from its hem (against the areas `to`) and the place along the hem."""
        L=self.lines(i);v=self.v;n=len(v);size=self.S.spec.get('size',1.);far=np.full(n,np.inf);none=far,np.zeros(n),np.full(n,-1)
        ok=np.ones(len(L.p),bool)
        if to is not None:ok&=np.isin(L.o,[self.names.index(x) for x in to if x in self.names])
        if where is not None:ok&=where(L.p/size)
        if not ok.any():return none
        key=(i,tuple(to or ()),int(ok.sum()),float(L.p[ok].sum()));self._weave=getattr(self,'_weave',{})
        if key in self._weave and self._weave[key][0]>=reach:return self._weave[key][1:]
        P=self.P[:,i];mine=P>=self.P.max(1)-.25;o=np.where(ok)[0];d,j=cKDTree(L.p[ok]).query(v,distance_upper_bound=.006*size,workers=4);seed=np.where(np.isfinite(d)&mine)[0]
        A,B,W=self.graph();m=mine[A]&mine[B];a=np.concatenate([A[m],np.full(len(seed),n)]);b=np.concatenate([B[m],seed]);w=np.concatenate([W[m],d[seed]+1e-7]);g=coo_matrix((np.r_[w,w],(np.r_[a,b],np.r_[b,a])),shape=(n+1,n+1)).tocsr()
        D,pred=dijkstra(g,indices=n,limit=reach*size,return_predecessors=True);root=np.where(pred==n,np.arange(n+1),pred);root[n]=n
        for _ in range(16):root=np.where(root>=0,root[root.clip(0)],root)
        r=root[:n];hit=np.isfinite(D[:n])&(r>=0)&(r<n);u=np.zeros(n);c=np.full(n,-1);k=np.zeros(n,int);k[seed]=o[j[seed]];u[hit]=L.s[k[r[hit]]];c[hit]=L.chain[k[r[hit]]]
        self._weave[key]=reach,np.where(hit,D[:n],np.inf),u,c;return self._weave[key][1:]
    def flow(self,mask,k=36):
        """Which way the hair runs: along the carved strands, where the surface turns least."""
        S=self.S;a,b=S.e.T;m=mask[a]&mask[b];a,b=a[m],b[m];n=S.mean(S.n,1);n/=np.linalg.norm(n,axis=1)[:,None].clip(1e-9);d=n[b]-n[a];T=np.zeros((len(self.v),6));c=[(0,0),(1,1),(2,2),(0,1),(0,2),(1,2)]
        for i,(x,y) in enumerate(c):T[:,i]=np.bincount(a,d[:,x]*d[:,y],len(T))
        deg=np.bincount(a,minlength=len(T)).clip(1)[:,None];T=T/deg
        for _ in range(k):T=T*.4+.6*np.stack([np.bincount(a,T[b,i],len(T)) for i in range(6)],1)/deg
        M=np.zeros((len(T),3,3))
        for i,(x,y) in enumerate(c):M[:,x,y]=M[:,y,x]=T[:,i]
        i=np.where(mask)[0];M=M[i];N=n[i];M=M+N[:,:,None]*N[:,None,:]*(np.trace(M,axis1=1,axis2=2)[:,None,None]*4+1e-6);w,V=np.linalg.eigh(M);t=np.zeros_like(self.v);t[i]=V[:,:,0];sure=np.zeros(len(t));sure[i]=np.clip((w[:,1]-w[:,0])/(w[:,1]+w[:,0]+1e-12)*1.6,0,1);return t,sure

class Grain:
    """The run of the hair in small boxes of space, so that a streak can be followed quickly."""
    def __init__(self,K,mask,cell=.0022):
        t,sure=K.flow(mask);v=K.v[mask];self.t=t[mask];self.sure=sure[mask];self.cell=cell;self.lo=v.min(0)-6*cell;n=np.ceil((v.max(0)+6*cell-self.lo)/cell).astype(int);full=np.zeros(n,bool);full[tuple(((v-self.lo)/cell).astype(int).T)]=True;full=binary_dilation(full,iterations=4);i=np.stack(np.where(full),1)
        self.at=np.zeros(n,np.int32);self.at[tuple(i.T)]=cKDTree(v).query(self.lo+(i+.5)*cell,workers=4)[1];self.n=n
    def __call__(self,p):
        i=((p-self.lo)/self.cell).astype(int).clip(0,self.n-1);return self.at[i[:,0],i[:,1],i[:,2]]
_even={}
def strands(K,T,mask,k,cell=.0011,name=''):
    """Streaks along each lock, a fine and a broad set: noise drawn out in the direction of the hair. Never finer than the picture can hold."""
    i=np.where(k>.02)[0];out=np.full((2,len(k)),.5)
    if not len(i):return out
    K._grain=getattr(K,'_grain',{});G=K._grain.get(name) or K._grain.setdefault(name,Grain(K,mask));p0=T.p[i];j0=G(p0)
    def drawn(cell,n=15):
        s=np.zeros(len(i));W=0
        for sign in (1,-1):
            p=p0.copy();d=G.t[j0]*sign
            for j in range(n):
                w=np.cos(np.pi/2*j/n)**2;s+=w*noise(p,cell);W+=w;q=G.t[G(p)];q=q*np.where((q*d).sum(1)<0,-1.,1.)[:,None];d=d*.4+q*.6;d/=np.linalg.norm(d,axis=1)[:,None].clip(1e-9);p=p+d*cell*.62
        s=s/W;m=_even.setdefault((id(K),name,cell),(s.mean(),s.std()+1e-9));return (s-m[0])/m[1]*.22
    sure=.35+.65*G.sure[j0];b=step(cell*.42,cell*.75,T.texel[i]);fine=drawn(cell)*(1-b)+drawn(cell*2.1)*b if b.any() else drawn(cell)
    out[0,i]=np.clip(fine*sure+.5,0,1);out[1,i]=np.clip(drawn(cell*3.2,12)*sure+.5,0,1);return out
def bump(T,h,size=1.):
    """Tilt the normals by a height in metres that is given for each texel of the picture."""
    H=np.zeros(T.shape);H[T.ok]=h;P=np.zeros(T.shape+(3,));P[T.ok]=T.p;ok=T.ok
    def d(a,ax):
        f,b=np.roll(a,-1,ax),np.roll(a,1,ax);of,ob=np.roll(ok,-1,ax),np.roll(ok,1,ax);far=.006*size
        gf=of&(np.linalg.norm(np.roll(P,-1,ax)-P,axis=-1)<far);gb=ob&(np.linalg.norm(np.roll(P,1,ax)-P,axis=-1)<far)
        x=lambda g:g[...,None] if a.ndim==3 else g
        return np.where(x(gf&gb),(f-b)/2,np.where(x(gf),f-a,np.where(x(gb),a-b,0)))
    pu,pv,hu,hv=d(P,1)[ok],d(P,0)[ok],d(H,1)[ok],d(H,0)[ok];n=T.nmap;det=(n*np.cross(pu,pv)).sum(1);g=(hu[:,None]*np.cross(pv,n)+hv[:,None]*np.cross(n,pu))/np.where(abs(det)<1e-12,1e-12,det)[:,None]
    l=np.linalg.norm(g,axis=1)[:,None];g=g*np.minimum(1,1.2/l.clip(1e-9));n=n-g;T.nmap=n/np.linalg.norm(n,axis=1)[:,None].clip(1e-9)

# --- woven and painted bands: u along the hem, v from its edge (0) to the inner side (1), in units of the band ---
def meander(u,v):
    """One line that never breaks: up, over, down, back into the hook and on along the floor."""
    x=(u%1)*8;y=v*4-.5;h=.27;L=lambda a,b,c,e:(x>=a-h)&(x<=b+h)&(y>=c-h)&(y<=e+h)
    return (L(0,0,0,3)|L(8,8,0,3)|L(0,6,3,3)|L(6,6,1,3)|L(4,6,1,1)|L(4,4,1,2)|L(2,4,2,2)|L(2,2,0,2)|L(2,8,0,0)).astype(float)
def battlement(u,v):x=u%1;return np.where(x<.5,(v<.86)&(v>.60),(v<.42)&(v>.16)).astype(float)+((abs(x-.5)<.075)|(x<.075)|(x>.925))*((v>.16)&(v<.86))*1.
def laurel(u,v):
    u=(u%1)*2;x=u%1;s=np.where(u<1,1,-1);a=x-.5;b=(v-.5)*s;leaf=(abs((b-.08)*1.-.62*(a+.30))<.15*np.sqrt(np.clip(1-((a-.02)/.42)**2,0,1)))&(b>.05);return np.maximum(leaf.astype(float),(abs(v-.5)<.035).astype(float))
def waves(u,v):
    x=u%1;c=np.hypot(x-.5,v-.52);a=np.arctan2(v-.52,x-.5);spiral=step(.16,.04,abs((c-.09-.055*((a+np.pi)/(2*np.pi)))/.45*1.6))*(c<.40);return np.maximum(spiral,(v<.22+.12*np.sin(2*np.pi*x-1.))*1.)
def tongues(u,v):x=u%1-.5;return (abs(x)<.30*np.sqrt(np.clip(1-((v-.05)/.80)**2,0,1))).astype(float)
def teeth(u,v):return (v<1-2*abs(u%1-.5)).astype(float)
def beads(u,v):return (np.hypot(u%1-.5,(v-.5)*1.)<.30).astype(float)
def checks(u,v):return (((u*2)%2<1)^((v*2)%2<1)).astype(float)
def stripe(u,v):return np.zeros(len(u))
def braid(u,v):x=u*2*np.pi;return np.maximum(step(.17,.10,abs(v-.5-.26*np.sin(x))),step(.17,.10,abs(v-.5+.26*np.sin(x))))
def palmettes(u,v):
    x=(u%1-.5)*1.7;y=v-.08;a=np.arctan2(x,y);r=np.hypot(x,y);leaf=(r<(.82-.20*abs(a))*(.72+.28*np.cos(a*6.5)))&(abs(a)<1.45)&(r>.10);return leaf.astype(float)
bands={'meander':meander,'waves':waves,'tongues':tongues,'teeth':teeth,'beads':beads,'checks':checks,'stripe':stripe,'braid':braid,'palmettes':palmettes,'battlement':battlement,'laurel':laurel}
length={'meander':2.,'battlement':1.1,'laurel':2.2,'braid':1.6,'palmettes':1.7,'waves':1.15}     # one repeat, in breadths of the band

def glaze(under,pigment,thick,opaque=.35):
    """A thin coat: partly it colours the light that passes to the stone and back, partly it hides the stone."""
    t=np.asarray(thick)[:,None];p=np.asarray(pigment);p=np.tile(p,(len(under),1)) if p.ndim==1 else p
    clear=under*np.clip(p*1.10,.004,1)**np.clip(t*1.15,0,None);body=np.clip(t,0,1);body=body+((1-(1-body)**2.6)-body)*step(.35,.75,body);hide=under+(p-under)*body;return clear*(1-opaque)+hide*opaque
stone_white,stone_warm,stone_grey=0xf1ece1,0xe6d6b8,0xd9d8d2
def paint(T,K,spec,opt):
    """colour (linear), roughness, metal, cover of paint. Bends T.nmap where the brush or a tool left relief."""
    n=len(T.p);p=T.p;Z=np.zeros(n);size=opt.get('size',1.);q=p/size                     # q: as if the figure were two metres tall
    face=carve.painted_face(spec['face'],p) if spec.get('face') else None
    cloud=fbm(q,.20);fine=fbm(q,.010);speck=noise(q,.0022)
    # Pentelic marble: warm white, faint cooler veins that lie one way.
    vein=step(.60,.86,fbm(q@np.array([[.8,.5,.3],[-.5,.85,.1],[-.25,-.2,.94]])*np.array([1,.16,1]),.10));c=mix(np.tile(hexc(stone_white),(n,1)),hexc(stone_warm),.34*step(.35,.75,cloud));c=mix(c,hexc(stone_grey),.35*vein)
    rough=np.full(n,.50)+.08*(fine-.5);metal=Z.copy();cover=Z.copy();relief=Z.copy();age=opt.get('age',.25)
    hollow=np.clip(.32*np.clip(-T.mid,0,1.4)+.18*np.clip(-T.fine,0,1.4)+.50*(1-step(.08,.66,T.ao)),0,1);ridge=np.clip(.5*np.clip(T.mid,0,1.3)+.4*np.clip(T.fine,0,1.3),0,1)
    aa=np.maximum(.00035*size,.62*T.texel)     # no line is sharper than the picture can show without teeth
    tooled=Z.copy();flat=np.zeros((n,3))       # flat: what lies where, without grain, wear or shade
    for i,name in enumerate(K.names):
        look=opt['paint'].get(name)
        w=T.area(i)
        if look is None:continue
        L=K.lines(i);d=np.full(n,9.);inside=w>=.5
        if L.tree is not None:
            # Clear of its borders an area is sure; close to them the drawn line decides, a brush's breadth wide.
            d,j=L.tree.query(p,workers=4)
        if not inside.any():continue
        sd=np.where(inside,d,-d);shake=(noise(q,.014)-.5)*.0007*size;k=np.where(d<.012*size,step(-aa,aa,sd+shake),inside).astype(float)
        flat=mix(flat,hexc(look.get('colour',0xf1ece1)),k)
        kind=look.get('kind','cloth');col=np.tile(hexc(look['colour']),(n,1)) if 'colour' in look else None;t=np.full(n,look.get('cover',.8));op=look.get('opaque',.45);r=look.get('rough',.62)
        if kind=='skin':
            # Waxed and rubbed with a cloth (ganosis: Vitruvius 7.9.3, Pliny 33.122): a breath of colour, warmer where blood is near.
            t=t*(.88+.18*cloud+.26*hollow);warm=.30*np.clip(T.broad,0,1)*step(.4,.8,T.ao)
            for m in spec.get('face',[]):
                if m['kind']!='mouth':continue
                x,y,z=(carve.local(m,p)/(m['w']/.0245)).T;front=z>-.06;warm=np.where(front&(np.hypot(x,y)<.16),0,warm)
                for a,b,ra,rb,much in ((-.041,.024,.021,.018,1.),(.041,.024,.021,.018,1.),(0,.021,.009,.007,.55),(0,-.031,.012,.009,.45)):warm=np.maximum(warm,much*np.exp(-((x-a)/ra)**2-((y-b)/rb)**2)*front)
            c1=glaze(c,col,t,op);c1=glaze(c1,hexc(look.get('blush',0xc8705a)),warm*look.get('rouge',.20),.2);r=r+.10*(cloud-.5)-.05*np.clip(T.broad,0,1)
        elif kind=='hair':
            # Three tones: the ground, umber laid into the hollows, a lighter ochre drawn over the locks; the highest places are rubbed.
            mask=K.top[:,0]==i;s,s2=strands(K,T,mask,k,look.get('cell',.0011)*size,name);lit=np.clip(.10+.80*ridge+.9*(s-.5)+.7*(s2-.5),0,1);dark=np.clip(.06+.80*hollow+.75*(.5-s)+.45*(.5-s2)-.25*ridge,0,1)
            tone=mix(col,hexc(look.get('light',0xb98446)),lit*look.get('sheen',.55));tone=mix(tone,hexc(look.get('deep',0x2a120a)),dark*look.get('contrast',.8))
            rub=step(.45,1.1,ridge*1.2+.7*(fbm(q,.035)-.5)+.25*np.clip(T.n[:,1],0,1))*look.get('rub',.5);t=t*(.94+.16*hollow+.12*(.5-s))*(1-.72*rub)
            c1=glaze(mix(c,c*np.array([.80,.62,.42]),.75),tone,t,op);relief+=k*((s-.5)*.0005+(s2-.5)*.0004)*size*look.get('relief',1.);r=r+.10*(.5-s)-.06*rub
        elif kind=='metal':
            c1=col*(.86+.28*fine)[:,None];c1=mix(c1,c1*np.array([.45,.36,.30]),.7*hollow);t=np.ones(n)
        elif kind=='bare':c1=c.copy();t=np.zeros(n)
        elif kind=='hollow':t=t*step(.12,.55,hollow)*(look['where'](q) if 'where' in look else 1);c1=glaze(c,col,t,op)     # the ground between carved leaves
        else:
            stroke=fbm(q*np.array([1,.22,1]),.030);t=t*(.92+.26*look.get('stroke',1.)*(stroke-.5)+.22*hollow-.24*ridge*look.get('thin',1.))
            c1=glaze(c,mix(col,hexc(look['deep']),.62*step(.10,.75,hollow)) if 'deep' in look else mix(col,col*col,.16*hollow),t,op)   # deep: a second, darker paint laid into the hollows
        for m in look.get('strewn',[]):c1,t,flat=strew(T,K,i,c1,t,flat,m,size,aa,k)
        for b in look.get('hems',[]):
            # A woven band beside the border: against the areas named, or everywhere. Near the edge its breadth is measured
            # from the drawn line, further in along the cloth, so that it goes down into the folds with it.
            if L.tree is None:continue
            ok=np.ones(len(L.p),bool)
            if 'to' in b:ok&=np.isin(L.o,[K.names.index(x) for x in b['to'] if x in K.names])
            if 'where' in b:ok&=b['where'](L.p/size)
            if not ok.any():continue
            w0=b['width'];lo=b.get('from',.0);D,U,_=K.weave(i,b.get('to'),b.get('where'),max(.05,lo+w0+.02));dd,_=cKDTree(L.p[ok]).query(p,distance_upper_bound=.012*size,workers=4)
            dg=T(np.where(np.isfinite(D),D,.4*size))/size;dd=np.where(np.isfinite(dd),dd,9.)/size;dd=np.where(dd<.010,mix(dd[:,None],dg[:,None],step(.004,.010,dd))[:,0],dg);soft=aa/size;inn=step(lo-soft,lo+soft,dd)*step(lo+w0+soft,lo+w0-soft,dd)*k
            if not inn.any():continue
            pattern=b.get('pattern','stripe');ink=hexc(b['colour']);ground=hexc(b['ground']) if 'ground' in b else None;pat=np.ones(n)
            if pattern!='stripe':a=2*np.pi*U/(w0*size*length.get(pattern,1.));z=np.where(np.isfinite(D),1,0);u=np.arctan2(T(np.sin(a)*z),T(np.cos(a)*z))/(2*np.pi)%1;pat=bands[pattern](u,np.clip((dd-lo)/w0,0,1))
            wash=fbm(q*np.array([1,.22,1]),.030);tt=b.get('cover',.92)*(.92+.16*(wash-.5)+.12*hollow-.22*ridge)
            c2=glaze(c,ground,tt,.7) if ground is not None else c1;c2=mix(c2,glaze(c if ground is None else c2,ink,tt,.75),pat);c1=mix(c1,c2,inn);flat=mix(flat if ground is None else mix(flat,ground,inn),ink,inn*pat);t=t*(1-inn)+np.maximum(tt*np.maximum(pat,ground is not None),t)*inn
            relief+=inn*pat*.00010*size
        # A few summers: colour goes first from ridges and from what faces the sky.
        wear=np.clip(age*(1.1*step(.52,.80,fbm(q,.045))+1.0*np.clip(T.mid+.5*T.fine,0,1.4)*step(.35,.7,fine)+.7*np.clip(T.n[:,1],0,1)*step(.35,.7,cloud)*T.ao),0,.9)*(.35 if kind in('skin','hair') else 0 if kind=='metal' else 1)
        c=mix(c,mix(c1,c,wear),k);t=np.clip(t,0,1)*(1-wear);cover=cover*(1-k)+k*np.clip(t*look.get('hide',.72),0,.96);cover=np.where(kind=='metal',np.maximum(cover,k),cover) if kind=='metal' else cover
        rough=rough*(1-k)+k*(r+.10*(fine-.5));metal=metal*(1-k)+k*(1. if kind=='metal' else 0)
        if look.get('tool'):tooled=np.maximum(tooled,k*look['tool'])
    if face is not None:
        # Eyes, lashes, brows and lips: the finest brush, in thin coats over one another. The ball is polished, so it shines.
        ec=opt.get('eyes',0x5b3216)
        for key,h,much,op in (('lid',opt.get('lidtone',0xb07a62),opt.get('lid',.16),.3),('lips',opt.get('lips',0xb56a58),opt.get('lipcoat',.46),.26),('lip2',opt.get('lipdeep',0x96483a),.34,.26),('parting',opt.get('parting',0x4a1c15),opt.get('part',.55),.5),('white',0xf0ebdf,.92,.9),('iris',ec,.97,.9),('ring',0x1f100a,.80,.9),('pupil',0x080504,1,1),('tear',0xb4675a,.55,.6),('lash',opt.get('lash',0x2a170e),.86,.9),('brow',opt.get('brow',0x4a2a18),.80,.42)):
            a=face[key]*much;flat=mix(flat,hexc(h),a)
            if key=='iris':
                # Fine rays, lighter below, where light from above gathers in a real eye.
                for m in spec['face']:
                    if m['kind']!='eye':continue
                    g=m.get('gaze',(0,.06));l=carve.local(m,p)-np.array([g[0]*m['w'],g[1]*m['w'],0]);u=np.arctan2(l[:,1],l[:,0]);r=np.hypot(l[:,0],l[:,1])/(m['w']*.388);near=r<1.5;ray=.74+.52*np.clip(noise(np.column_stack([np.cos(u)*3,np.sin(u)*3,0*u]),.36),0,1);ray=ray*(1.30-.50*np.clip(r,0,1))*(1+.55*step(.1,-.35,l[:,1]/m['w']));c=np.where((near&(a>0))[:,None],mix(c,hexc(ec)*ray[:,None],a),c)
            else:c=glaze(c,hexc(h),a*1.05,op) if op<.8 else mix(c,hexc(h),a)
            eye=key in('white','iris','ring','pupil');cover=np.maximum(cover*(1-a),a*(.92 if eye else .45 if key in('lips','lip2','lid') else .8));rough=rough*(1-a)+a*(.15 if eye else .34 if key in('lips','lip2') else .6);metal=metal*(1-a)
    # Time: dust settles warm in deep hollows, rain leaves a greyer veil on what lies open to the sky and thins the wax there.
    dust=np.clip(1-step(.0,.36,T.ao),0,1)*opt.get('dust',.30);c=mix(c,c*np.array([.84,.75,.64]),dust)
    rain=np.clip(T.n[:,1]*1.15,0,1)**1.4*step(.40,.68,fbm(q,.03))*step(.45,.85,T.ao)*opt.get('rain',.22);c=mix(c,c*np.array([.80,.80,.76]),rain);rough=rough+.30*rain
    drip=step(.56,.80,fbm(q*np.array([1,.05,1]),.022))*np.clip(1-abs(T.n[:,1])*1.6,0,1)*opt.get('drip',.08);c=mix(c,c*np.array([.88,.84,.74]),drip)
    if tooled.any():
        # Claw chisel, four teeth to the centimetre, in short crossing passes: left where few would look.
        pas=np.floor(fbm(q,.06)*9);an=(pas*2.399)%np.pi;x=q[:,0]*np.cos(an)+q[:,1]*np.sin(an)+.6*q[:,2];relief+=tooled*(abs(((x/.0042)%1)-.5)*2*.00055+.0008*(fbm(q,.02)-.5))*size;rough=rough+.12*tooled
    relief+=(speck-.5)*.00005*size
    T.flat=flat
    if T.shape:bump(T,relief,size)
    return c.clip(0,1),np.clip(rough,.12,.95),metal.clip(0,1),cover.clip(0,1)
def ornament(kind,x,y,soft):
    """A small woven figure in the unit circle: its body and its heart."""
    r=np.hypot(x,y);a=np.arctan2(x,y);S=lambda e:step(1+soft,1-soft,e);heart=step(.23+soft,.23-soft,r)
    if kind=='cross':return S(r/(.16+.84*abs(np.cos(2*a))**1.5))*step(.30-soft,.30+soft,r),heart
    if kind=='star':return S(r/(.30+.70*abs(np.cos(4*a))**2.4))*step(.27-soft,.27+soft,r),heart
    if kind=='rosette':return S(r/(.60+.40*abs(np.cos(3*a))))*step(.33-soft,.33+soft,r),heart
    if kind=='dots':return np.maximum.reduce([step(.34+soft,.34-soft,np.hypot(x-.55*np.sin(t),y-.55*np.cos(t))) for t in (0,2.094,4.189)]),0*r
    if kind=='lozenge':e=abs(x)*1.35+abs(y);return S(e)*step(.62-soft,.62+soft,e),heart
    if kind=='sprig':return np.maximum.reduce([S(np.hypot((x*np.cos(t)-(y+.75)*np.sin(t))/.17,((x*np.sin(t)+(y+.75)*np.cos(t))-l*.55)/(l*.52))) for t,l in ((0,1.6),(.55,1.35),(-.55,1.35),(1.1,.95),(-1.1,.95))]),0*r
    raise ValueError(kind)
def strew(T,K,i,c,t,flat,m,size,aa,k):
    """Ornaments strewn evenly over the cloth: each new one lies as near to the others as the spacing allows, and rather on a fold than in it."""
    s=m.get('pitch',.055)*size;R=m.get('size',.010)*size;key=(i,s,R,m.get('to'));K._sown=getattr(K,'_sown',{})
    if key not in K._sown:
        D,_,_=K.weave(i,m.get('to'),m.get('where'),m.get('above',.05)+.03);L=K.lines(i);v=K.v;n=K.S.mean(K.S.n,3);n=n/np.linalg.norm(n,axis=1)[:,None].clip(1e-9)
        ok=(K.P.argmax(1)==i)&~(D<m.get('above',.05)*size);ok[ok]&=L.tree.query(v[ok],workers=4)[0]>m.get('clear',.016)*size;deep=((K.S.mean(v,14)-v)*n).sum(1)/size
        a=np.where(ok&(deep<.0011))[0];a=np.random.default_rng(5).permutation(a)[:26000];at=[]
        if len(a):
            q=v[a];cost=np.clip(deep[a]+.0004,0,.002)*size*14;d=np.full(len(a),np.inf);j=int(np.argmin(np.linalg.norm(q-q[np.argmax((q-q.mean(0))@np.array([0,.2,1.]))],axis=1)))
            while True:
                at.append(a[j]);d=np.minimum(d,np.linalg.norm(q-q[j],axis=1));o=np.where(d>=s)[0]
                if not len(o):break
                j=o[np.argmin(d[o]+cost[o])]
        at=np.array(at,int);N=n[at];up=np.array([0,1.,0])-N*N[:,1:2];up/=np.linalg.norm(up,axis=1)[:,None].clip(1e-9);K._sown[key]=v[at],N,up,np.cross(up,N)
    P,N,up,right=K._sown[key]
    if not len(P):return c,t,flat
    d,j=cKDTree(P).query(T.p,distance_upper_bound=R*1.15,workers=4);h=np.where(np.isfinite(d)&(k>.5))[0]
    if not len(h):return c,t,flat
    j=j[h];w=T.p[h]-P[j];x,y=(w*right[j]).sum(1),(w*up[j]).sum(1);l=np.linalg.norm(w,axis=1)/np.hypot(x,y).clip(1e-9);l=np.clip(l,1,1.8);body,heart=ornament(m.get('shape','cross'),x*l/R,y*l/R,(aa[h]/R).clip(.03,.5));see=step(-.05,.25,(T.n[h]*N[j]).sum(1))*m.get('cover',.86)
    f=np.zeros(len(c));g=f.copy();f[h]=body*see;g[h]=heart*see;a,b=hexc(m['colour']),hexc(m.get('heart',m['colour']))
    return mix(glaze(c,a,f,.8),b,g*.9),np.maximum(t,np.maximum(f,g)),mix(mix(flat,a,f),b,g)
