"""Greek dress on a posed body: uncut cloth, pinned and belted, hung by the solver in native.cpp.
A garment is a sheet of points [row][column]; rows run down from the upper edge, columns round the body."""
import numpy as np,functools
from scipy.ndimage import gaussian_filter1d
import native as N,body as B
unit=B.unit
ARM=('upperarm','lowerarm','wrist','finger','metacarpal')
lerp=lambda a,b,t:a+(b-a)*t
ease=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
@functools.lru_cache(None)
def _wave():
    a=np.linspace(0,6,400);x=np.linspace(0,2*np.pi,721);return a,np.array([np.sqrt(1+(k*np.pi*np.cos(x))**2).mean() for k in a])
def depth(ratio):
    """How deep pleats must be, in wavelengths, to take up ratio times the length."""
    a,r=_wave();return np.interp(ratio,r,a)
def outline(P,C,e1,e2,n=240,pad=.008):
    """The hull of points seen along the axis, walked at even pace from e1 towards e2."""
    q=np.column_stack([(P-C)@e1,(P-C)@e2]);t=np.linspace(0,2*np.pi,721)[:-1];d=np.column_stack([np.cos(t),np.sin(t)]);i=(q@d.T).argmax(0);k=[i[0]]
    for j in i[1:]:
        if j!=k[-1]:k.append(j)
    h=q[k];nrm=h/np.linalg.norm(h,axis=1,keepdims=True).clip(1e-6);h=h+nrm*pad;a=np.unwrap(np.arctan2(h[:,1],h[:,0]));a-=2*np.pi*np.round(a[0]/(2*np.pi));o=np.argsort(a);h,a=h[o],a[o]
    h=np.vstack([h,h[:1]]);a=np.append(a,a[0]+2*np.pi);g=np.linspace(a[0],a[-1],1500);H=np.column_stack([np.interp(g,a,h[:,0]),np.interp(g,a,h[:,1])])
    z=np.argmin(np.abs(np.angle(np.exp(1j*g[:-1]))));H=np.roll(H[:-1],-z,0);H=np.column_stack([gaussian_filter1d(H[:,0],12,mode='wrap'),gaussian_filter1d(H[:,1],12,mode='wrap')]);H=np.vstack([H,H[:1]])
    s=np.append(0,np.cumsum(np.linalg.norm(np.diff(H,axis=0),axis=1)));u=np.arange(n)/n*s[-1];return np.column_stack([np.interp(u,s,H[:,0]),np.interp(u,s,H[:,1])]),s[-1]
class Dress:
    def __init__(s,fig,seed=1):
        s.f=fig;s.v=fig.skin();s.t=B.tris(fig.B['faces']['body']);s.rng=np.random.default_rng(seed);s.arm={g:s._side(g) for g in 'LR'}
        s.isbody=np.zeros(len(s.v),bool);s.isbody[np.unique(fig.B['faces']['body'])]=True;s.sheets=[]
    def _side(s,g):
        W=s.f.B['W'];k=[i for i,n in enumerate(s.f.B['names']) if n.startswith(ARM) and n.endswith('.'+g)];return np.asarray(W[:,k].sum(1)).ravel()
    def points(s,arms=''):
        m=s.isbody.copy()
        for g in 'LR':
            if g not in arms:m&=s.arm[g]<.35
        return m
    def field(s,arms='LR',sheets=(),thick=.006,h=.009):
        """The solid the cloth meets: the body, with or without its arms, and garments already on it."""
        key=(arms,tuple(id(x) for x in sheets),thick)
        if getattr(s,'_key',None)==key:return s._f
        m=s.points(arms);t=s.t[m[s.t].all(1)]if arms!='LR' else s.t
        if arms!='LR':t=np.concatenate([t,s.caps(t)])
        v=s.v;f=N.body_field(v,t,h,5,.09)
        for g in sheets:
            gt=g.tris();n=len(f['d']);lo=f['o'];d=N.body_field_open(g.p.reshape(-1,3),gt,f)
            f['d']=np.minimum(f['d'],d-thick)
        s._key,s._f=key,f;return f
    def caps(s,t):
        """Close the holes that a left-out arm leaves, so that the inside stays inside."""
        e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);k=e[:,0].astype(np.int64)*(1<<24)+e[:,1];r=e[:,1].astype(np.int64)*(1<<24)+e[:,0];o=e[~np.isin(k,r)];nxt={a:b for a,b in o};out=[]
        while nxt:
            a,b=nxt.popitem();loop=[a]
            while b!=a and b in nxt:loop.append(b);b=nxt.pop(b)
            if len(loop)>2:out+= [[loop[0],loop[i+1],loop[i]] for i in range(1,len(loop)-1)]
        return np.array(out,int).reshape(-1,3)
class Sheet:
    """A grid of threads."""
    def __init__(s,p,du,dv,closed=True,name='cloth'):
        s.p=np.asarray(p,float);s.nv,s.nu=s.p.shape[:2];s.du=np.broadcast_to(np.asarray(du,float),(s.nv,s.nu)).copy();s.dv=np.broadcast_to(np.asarray(dv,float),(s.nv-1,s.nu)).copy();s.closed=closed;s.name=name
        s.pin=np.zeros((s.nv,s.nu),bool);s.lead=s.p.copy();s.tether=np.full((s.nv,s.nu),-1);s.reach=np.full((s.nv,s.nu),9.)
    def tris(s,q=None):
        nv,nu=(s.nv,s.nu) if q is None else q.shape[:2];i=np.arange(nv*nu).reshape(nv,nu)
        a=i[:-1];b=i[1:];a2,b2=(np.roll(a,-1,1),np.roll(b,-1,1)) if s.closed else (a[:,1:],b[:,1:]);a,b=(a,b) if s.closed else (a[:,:-1],b[:,:-1]);return np.concatenate([np.stack([a,b,a2],-1).reshape(-1,3),np.stack([a2,b,b2],-1).reshape(-1,3)])
    def hang(s,rows=None):
        """Every point hangs from the nearest pin above it in its column."""
        l=np.vstack([np.zeros(s.nu),np.cumsum(s.dv,0)]);idx=np.arange(s.nv*s.nu).reshape(s.nv,s.nu)
        for j in range(1,s.nv):
            up=s.pin[j-1];s.tether[j]=np.where(up,idx[j-1],s.tether[j-1]);s.reach[j]=np.where(up,s.dv[j-1],np.where(s.tether[j-1]>=0,s.reach[j-1]+s.dv[j-1],9.))
        s.reach*=1.01
    def threads(s,shear=4e-6,bend=3e-5,slack=False,bendv=None):
        nv,nu=s.nv,s.nu;i=np.arange(nv*nu).reshape(nv,nu);P,R,G,K=[],[],[],[0]
        def add(a,b,r,c,sl=0):P.append(np.stack([a.ravel(),b.ravel()],1));R.append(np.broadcast_to(r,a.shape).ravel());g=np.empty((a.size,2));g[:,0]=c;g[:,1]=-1 if sl else 0;G.append(g);K.append(K[-1]+a.size)
        c=s.closed;col=np.arange(nu)
        for k in(0,1):
            j=col[(col%2==k)&(c|(col+1<nu))];add(i[:,j],i[:,(j+1)%nu],s.du[:,j],0)
        for k in(0,1):
            j=np.arange(k,nv-1,2);add(i[j],i[j+1],s.dv[j],0,slack)
        dg=np.sqrt(((s.du[:-1]+s.du[1:])/2)**2+s.dv**2)
        for k in(0,1):
            j=np.arange(k,nv-1,2);m=col if c else col[:-1]
            add(i[j][:,m],i[j+1][:,(m+1)%nu],dg[j][:,m],shear);add(i[j][:,(m+1)%nu],i[j+1][:,m],dg[j][:,m],shear)
        for k in(0,2):
            j=col[(col%4>=k)&(col%4<k+2)&(c|(col+2<nu))];add(i[:,j],i[:,(j+2)%nu],s.du[:,j]+s.du[:,(j+1)%nu],bend)
        for k in(0,2):
            j=np.arange(nv-2);j=j[(j%4>=k)&(j%4<k+2)];add(i[j],i[j+2],s.dv[j]+s.dv[j+1],bend if bendv is None else bendv)
        return np.concatenate(P),np.concatenate(R),np.concatenate(G),np.array(K)
    def settle(s,field,steps=300,dt=1/240,wind=None,shear=4e-6,bend=3e-5,slack=False,bendv=None,**k):
        P,R,G,K=s.threads(shear,bend,slack,bendv);s.hang();n=s.nv*s.nu;fo=np.zeros((n,3));fo[:,1]=-9.8
        if wind is not None:fo+=np.broadcast_to(np.asarray(wind(s) if callable(wind) else wind,float),(s.nv,s.nu,3)).reshape(-1,3)
        s.p=N.cloth(s.p.reshape(-1,3),np.where(s.pin,0,1).ravel(),s.lead.reshape(-1,3),P,R,G,K,s.tether.ravel(),s.reach.ravel(),fo,field,steps=steps,dt=dt,**k).reshape(s.nv,s.nu,3).astype(float);return s
    def fine(s,k=2):
        """The same sheet on a finer grid, by cubic curves; also its cloth coordinates in metres."""
        q=s.p;m=np.stack([np.broadcast_to(np.arange(s.nu)*s.du.max(),(s.nv,s.nu)),np.broadcast_to(np.append(0,np.cumsum(s.dv.max(1)))[:,None],(s.nv,s.nu))],-1)
        for _ in range(k-1 if k<3 else 2):
            q,m=_split(q,1,s.closed,s.nu*s.du.max(),m);q,m=_split(q,0,False,0,m)
        return q,m
def _split(q,ax,closed,turn,m):
    q=np.moveaxis(q,ax,0);m=np.moveaxis(m,ax,0);n=len(q)
    if closed:a,b,c=np.roll(q,1,0),q,np.roll(q,-1,0);d=np.roll(q,-2,0);mb,mc=m,np.roll(m,-1,0).copy();mc[-1,...,0]+=turn
    else:
        e=np.concatenate([2*q[:1]-q[1:2],q,2*q[-1:]-q[-2:-1]]);a,b,c=e[:-2],e[1:-1],e[2:];mb=m
    ev=a/8+b*.75+c/8
    if not closed:ev[0],ev[-1]=q[0],q[-1]
    out=np.empty((2*n if closed else 2*n-1,)+q.shape[1:]);om=np.empty((len(out),)+m.shape[1:]);out[::2]=ev;om[::2]=mb
    if closed:out[1::2]=(b+c)/2;om[1::2]=(mb+mc)/2
    else:out[1::2]=(q[1:]+q[:-1])/2;om[1::2]=(m[1:]+m[:-1])/2
    return np.moveaxis(out,0,ax),np.moveaxis(om,0,ax)
def spine_path(f):
    """From the neck down the back to the hips."""
    a=f.at;return np.array([a['neck01'],a['spine01'],a['spine02'],a['spine03'],(a['upperleg01.L']+a['upperleg01.R'])/2])
def warp(n,rng,amt=.35,k=9):
    """An uneven but steady walk from 0 to 1, for folds that are not all alike."""
    t=np.arange(n)/n;w=np.zeros(n)
    for j in range(2,k):w+=rng.normal()*np.sin(2*np.pi*(j*t+rng.random()))/(j*2*np.pi)
    d=1+amt*np.gradient(w,1/n);d=np.clip(d,.35,3);return np.append(0,np.cumsum(d))[:-1]/d.sum()
def tube(d,y_or_path,mask,width,flutes,pad=.008,start=(1,0,0),amp=None,seed=None,nu=288):
    """Rows of a pleated tube round the masked body: one per point of the path (from the top down)."""
    v=d.v[mask];P=np.asarray(y_or_path,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True).clip(1e-9);rows=[];w=warp(nu,d.rng);phase=2*np.pi*flutes*w
    R=[];L=[];sg=0
    for c,t in zip(P,T):
        e1=np.asarray(start,float);e1=unit(e1-t*(e1@t));e2=np.cross(e1,t);sg=sg or (-1 if e2[2]<-1e-6 else 1);e2=e2*sg   # one sign for the whole path, or the cloth turns inside out at the knee
        h=(v-c)@t;m=abs(h)<.022
        if m.sum()<12:R.append(R[-1] if R else np.zeros((nu,2)));L.append(L[-1] if L else .5)
        else:
            o,l=outline(v[m],c,e1,e2,nu,pad);R.append(o);L.append(l)
        rows.append((c,e1,e2))
    R=gaussian_filter1d(np.array(R),2.2,axis=0,mode='nearest');out=np.empty((len(P),nu,3))
    for k,(c,e1,e2) in enumerate(rows):
        o=R[k];l=np.linalg.norm(np.roll(o,-1,0)-o,axis=1).sum();ratio=max(1.,(width[k] if np.ndim(width) else width)/l);a=min(depth(ratio),1.9)*l/flutes*(1 if amp is None else amp[k] if np.ndim(amp) else amp);t=np.roll(o,-1,0)-np.roll(o,1,0);nn=np.column_stack([t[:,1],-t[:,0]]);nn/=np.linalg.norm(nn,axis=1,keepdims=True).clip(1e-9)
        if (nn*o).sum()<0:nn=-nn
        q=o+nn*(a*(.5+.5*np.sin(phase)))[:,None];out[k]=c+q[:,:1]*e1+q[:,1:]*e2
    return out

def resample(P,n,sm=0):
    P=np.asarray(P,float);l=np.append(0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)));u=np.linspace(0,l[-1],n);q=np.column_stack([np.interp(u,l,P[:,k]) for k in range(3)])
    if sm:e=q[[0,-1]].copy();q=gaussian_filter1d(q,sm,axis=0,mode='nearest');q[0],q[-1]=e
    return q,l[-1]
def leg_path(f,top,hem,n):
    """From the belt over hips and knees to the hem; hem is a height above the ground, or a share of the shin when seated."""
    a=f.at;mid=lambda b:(a[b+'.L']+a[b+'.R'])/2;h,k,an=mid('upperleg01'),mid('lowerleg01'),mid('foot');end=an+(an-k)*.0;end=an.copy();lo=k+(an-k)*np.clip((k[1]-hem)/max(.05,k[1]-an[1]),0,1.25)
    return resample([top,h+(0,.0,0),k,lo],n,n*.05)
def shoulder(d,g,out=.62):
    """The place on top of the shoulder where a pin sits."""
    f=d.f;a=f.at;p=lerp(a['neck01'],a['upperarm01.'+g],out);up=f.R['spine01']@np.array([0,1.,0]);v=d.v[d.isbody];q=v-p;k=(np.linalg.norm(q-np.outer(q@up,up),axis=1)<.02)&(abs(q@up)<.10);return p+up*((q[k]@up).max()+.006) if k.any() else p+up*.05
def peplos(d,width=2.3,flutes=30,overfold=.40,hem=.03,belt=True,over_belt=False,blouse=.05,pins=.085,nu=288,steps=260,arms='',waist=None,out=.62,sleeves=0,buttons=4,memory=None):
    """A woollen rectangle folded over at the top, pinned on both shoulders, belted (Boardman, Greek Sculpture: The Classical Period, 1985, 16)."""
    f=d.f;a=f.at;fr=f.R['spine01'];SL,SR=shoulder(d,'L',out),shoulder(d,'R',out);wa=waist if waist is not None else lerp(a['spine04'],a['spine03'],.6);m=d.points('')
    du=width/nu;nb=34;path,l=leg_path(f,wa,hem,120);ns=int(l/.0105);path,_=leg_path(f,wa,hem,ns);side=f.R['root']@np.array([1.,0,0]);wl=np.full(ns,width);k=np.arange(ns)*l/ns;wl=lerp(width*.52,width,ease(k/.32))
    skirt=tube(d,path,m,wl,flutes,start=side,nu=nu,amp=lerp(.32,1.,ease(k/.25)))
    # The bodice: rings up to the armpit, then the front and back run up to the pins.
    u=np.arange(nu)/nu;chest=a['spine01'];pit=(a['upperarm01.L']+a['upperarm01.R'])/2-fr@np.array([0,.09,0]);bp,bl=resample([pit,a['spine02'],wa],nb)
    body=tube(d,bp,m,lerp(width*.80,width*.52,np.linspace(0,1,nb)),flutes,start=side,nu=nu,amp=.30)
    # columns start at the body's left (+x) and walk to the front (.25), the right (.5) and the back (.75)
    ang=u*2*np.pi;front=np.cos(ang-np.pi/2);hs=pins/width*2;top=np.empty((nu,3));L=width*(.5-2*pins/width*1.0)
    def edge(v):
        x=v%1;h=pins/width*1.15;c=sleeves/width
        for lo,hi,A,Bp,sag in((.25-h,.25+h,SL,SR,.055),(.75-h,.75+h,SR,SL,.02)):
            if lo<=x<=hi:t=(x-lo)/(hi-lo);return A*(1-t)+Bp*t-np.array([0,sag*np.sin(np.pi*t),0]),0,'',0
        g='L' if (x<.25 or x>.75) else 'R';A=SL if g=='L' else SR;y=((x+.25)%1 if g=='L' else x-.25)-h;w=.5-2*h;side_=1 if (x<.25 or (g=='R' and x<.5)) else -1   # y runs from one pin round the arm to the other
        if sleeves:
            e=min(y,w-y);sh,el=a['upperarm01.'+g],a['lowerarm01.'+g];ax=unit(el-sh);upv=unit(np.array([0,1.,0])-ax*ax[1]) if abs(ax[1])<.985 else unit(fr@np.array([.6 if g=='L' else -.6,.8,0]));T=sh+upv*.058
            if e<c:
                t=e/c;p=lerp(A,T,t/.22) if t<.22 else lerp(T,el+upv*.050,(t-.22)/.78*.97);return p,t,g,side_
            t=(y-c)/(w-2*c);return el+upv*.050-ax*.01-np.array([0,.17*np.sin(np.pi*np.clip(t,0,1))**.7,0]),1,g,side_
        t=y/w;return A-np.array([0,.30*np.sin(np.pi*np.clip(t,0,1))**.7,0]),0,'',0
    E=[edge(x) for x in u];top=np.array([e[0] for e in E]);al=np.array([e[1] for e in E])
    # Rows between the edge and the armpit ring keep outside the body.
    nt=26;up=[]
    for j in range(nt):
        t=j/nt;q=top*(1-t)+body[0]*t
        if sleeves:   # the front hangs before the arm and the back behind it
            for i_,e_ in enumerate(E):
                if e_[2]:ax=unit(a['lowerarm01.'+e_[2]]-a['upperarm01.'+e_[2]]);n_=np.cross(ax,[0,1.,0]);n_=unit(n_ if np.linalg.norm(n_)>.1 else fr@np.array([0,0,1.]));n_=n_*np.sign(n_@(fr@np.array([0,0,1.]))or 1);q[i_]+=n_*e_[3]*(.012+.062*np.sin(np.pi*min(1,t*1.5)))*min(1,e_[1]*4)
        up.append(q)
    up=np.array(up);bod=np.concatenate([up,body]);P=np.concatenate([bod,skirt]);nbod=len(bod)
    dvb=np.linalg.norm(np.diff(bod,axis=0),axis=-1);real=(np.linalg.norm(top-body[0],axis=1)+bl+blouse)/(nbod-1);dv=np.concatenate([np.broadcast_to(real,(nbod-1,nu)),np.full((1,nu),l/ns),np.full((ns-1,nu),l/ns)])
    dus=np.concatenate([np.full(nt,du),lerp(du*.9,du*.62,ease(np.linspace(0,1,nb))),lerp(du*.6,du,ease(k/.30))])[:,None]
    S=Sheet(P,np.broadcast_to(dus,(len(P),nu)),dv,name='peplos');pinned=np.zeros(nu,bool)
    for x in(.25-pins/width*1.15,.25+pins/width*1.15,.75-pins/width*1.15,.75+pins/width*1.15):
        i=int(round(x*nu));S.pin[0,np.arange(i-2,i+3)%nu]=True
    if sleeves:
        for x0,q_ in((.25,-1),(.25,1),(.75,-1),(.75,1)):
            for b_ in range(1,buttons+1):S.pin[0,int(round((x0+q_*(pins/width*1.15+sleeves/width*b_/buttons))*nu))%nu]=True
    s_=S.pin[0];S.lead[0]=top if sleeves else np.where(s_[:,None],np.where((np.linalg.norm(top-SL,axis=1)<np.linalg.norm(top-SR,axis=1))[:,None],SL,SR)+(top-np.where((np.linalg.norm(top-SL,axis=1)<np.linalg.norm(top-SR,axis=1))[:,None],SL,SR))*.6,top)
    bi=nbod-1
    if belt:S.pin[bi]=True;S.lead[bi]=P[bi]
    fld=d.field('LR' if sleeves else arms);S.settle(fld,steps=steps,slack=False,skin=.007,friction=.35,floor=.004,passes=7,drag=.98,memory=memory);d.sheets.append(S);out_=[S]
    if overfold:
        no=int(overfold/.0105);O0=P[0]+(P[0]-(SL+SR)/2)*0;row=np.concatenate([up,body])[:max(3,no)];rows=[]
        base=S.p[:nbod];nrm=np.cross(np.roll(base,-1,1)-np.roll(base,1,1),np.gradient(base,axis=0));nrm/=np.linalg.norm(nrm,axis=-1,keepdims=True).clip(1e-9);cen=base.mean(1,keepdims=True);nrm*=np.sign(((base-cen)*nrm).sum(-1).mean())
        Q=np.empty((no,nu,3));t=np.arange(no)*.0105;bl_=np.vstack([np.zeros(nu),np.cumsum(np.linalg.norm(np.diff(base,axis=0),axis=-1),0)])
        for c in range(nu):
            for z in range(3):Q[:,c,z]=np.interp(t,bl_[:,c],(base+nrm*.012)[:,c,z])
            ex=np.clip(t-bl_[-1,c],0,None);Q[:,c,1]-=ex
        O=Sheet(Q,du*np.linspace(1,1,no)[:,None]*np.ones((1,nu)),.0105,name='overfold');O.pin[0]=True;O.lead[0]=S.p[0]+nrm[0]*.004;O.p[0]=O.lead[0]
        O.settle(d.field(arms,[S],.007),steps=max(160,steps*2//3),skin=.006,friction=.3,floor=.004,passes=6,drag=.98);out_.append(O)
    d.belt=S.p[bi];d.beltline=(S,bi);return out_
def surface(d,p,side,off=.012):
    """Move points out of the body along a direction until they lie on its skin."""
    fld=d.field('LR');p=np.array(p,float);side=np.asarray(side,float)
    def at(q):
        g=(q-fld['o'])/fld['h'];i=np.clip(np.round(g).astype(int),0,np.array(fld['n'])-1);return fld['d'][i[:,2],i[:,1],i[:,0]]
    p=p.reshape(-1,3);side=np.broadcast_to(side,p.shape)
    q=p+side*.35
    for _ in range(90):m=at(q)>off;q=np.where(m[:,None],q-side*np.maximum(at(q)-off,.002)[:,None],q)
    return q
def spline(P,n,closed=True):
    """A smooth closed walk through given points, at even pace."""
    P=np.asarray(P,float);m=len(P);t=np.linspace(0,m,60*m,endpoint=False);i=np.floor(t).astype(int);f=(t-i)[:,None];a,b,c,e=(P[(i+k)%m] for k in(-1,0,1,2))
    q=.5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f**2+(3*b-a-3*c+e)*f**3);q=np.vstack([q,q[:1]]);l=np.append(0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1)));u=np.arange(n)/n*l[-1];return np.column_stack([np.interp(u,l,q[:,k]) for k in range(3)]),l[-1]
def rings(d,ys,mask,centre,n,pad=.012,start=(1,0,0),also=()):
    """Hull rings of the masked body at given heights, as points in space."""
    v=np.vstack([d.v[mask]]+[x.p.reshape(-1,3) for x in also]);out=[];last=None
    for y in ys:
        c=np.array([np.interp(y,centre[::-1,1],centre[::-1,0]),y,np.interp(y,centre[::-1,1],centre[::-1,2])]);m=abs(v[:,1]-y)<.024
        if m.sum()>12:o,_=outline(v[m],c,np.asarray(start,float),np.array([-start[2],0,start[0]],float),n,pad);last=np.column_stack([c[0]+o[:,0]*start[0]-o[:,1]*start[2],np.full(n,y),c[2]+o[:,0]*start[2]+o[:,1]*start[0]])
        out.append(last+(0,0,0))
    q=np.array(out);q[...,0]=gaussian_filter1d(q[...,0],2.5,axis=0,mode='nearest');q[...,2]=gaussian_filter1d(q[...,2],2.5,axis=0,mode='nearest');q[...,1]=np.asarray(ys)[:,None];return q
def himation(d,style='man',hem=.25,width=1.95,twist=.16,wrap='L',nu=256,flutes=17,steps=220,apron=.26,under=(),cascade=None,memory=.010,fold=.022,loop=None,turn_=0.):
    """A cloak round the body: from the left arm across the back, under or over the right arm and up to the left shoulder again
    (Boardman 1985, 16). style: man (chest and right arm bare), woman (round the hips, over the left shoulder)."""
    f=d.f;a=f.at;C=f.R['spine01'];R=f.R['root'];ex=lambda M,x,y,z:M@np.array([x,y,z],float);hipc=(a['upperleg01.L']+a['upperleg01.R'])/2;wa=lerp(a['spine04'],a['spine03'],.5);ch=a['spine01'];SL=lerp(shoulder(d,'L',.55),a['neck01'],.0)
    if loop is None:
        if style=='man':pts=[(SL,None),(ch+ex(C,.09,.0,0),ex(C,.1,0,1)),(lerp(wa,ch,.42)+ex(C,.03,0,0),ex(C,0,0,1)),(wa+ex(R,-.06,.05,0),ex(R,-.2,0,1)),(wa+ex(R,0,.03,0),ex(R,-1,0,.1)),(wa+ex(R,-.05,.07,0),ex(R,-.2,0,-1)),(lerp(wa,ch,.55)+ex(C,.03,0,0),ex(C,0,0,-1)),(ch+ex(C,.08,.06,0),ex(C,.05,0,-1))]
        elif style=='woman':pts=[(SL,None),(ch+ex(C,.10,.02,0),ex(C,.35,0,1)),(lerp(wa,ch,.45)+ex(C,.10,0,0),ex(C,.7,0,1)),(wa+ex(R,.03,.0,0),ex(R,0,0,1)),(wa+ex(R,-.06,-.05,0),ex(R,-.4,0,1)),(wa+ex(R,0,-.05,0),ex(R,-1,0,.0)),(wa+ex(R,-.05,0,0),ex(R,-.2,0,-1)),(lerp(wa,ch,.5)+ex(C,.03,0,0),ex(C,0,0,-1)),(ch+ex(C,.08,.06,0),ex(C,.05,0,-1))]
        elif style=='hips':pts=[(wa+ex(R,0,.0,0),ex(R,1,0,0)),(wa+ex(R,.06,-.02,0),ex(R,.4,0,1)),(wa+ex(R,-.04,-.05,0),ex(R,-.2,0,1)),(wa+ex(R,0,-.04,0),ex(R,-1,0,0)),(wa+ex(R,-.03,.0,0),ex(R,-.2,0,-1)),(wa+ex(R,.05,.03,0),ex(R,.3,0,-1))]
        off=.014+(.012 if under else 0);loop=np.array([p if s is None else surface(d,p,unit(s),off)[0] for p,s in pts]);loop[0]=loop[0]+(0,.008 if style!='hips' else 0,0)
    top,L=spline(loop,nu);side=unit(R@np.array([1.,0,0])*[1,0,1]);mask=d.points(wrap if style!='hips' else '')
    cen=np.array([ch+(0,.2,0),ch,wa,hipc,(a['lowerleg01.L']+a['lowerleg01.R'])/2,(a['foot.L']+a['foot.R'])/2]);hy=np.linspace(max(top[:,1].max(),.1),hem,150)
    RG=rings(d,hy,mask,cen,nu,.016,side,under);nv=int((np.median(top[:,1])-hem)/.0105)+1
    # Which way each column faces decides where on the lower rings it falls; the twist lays the folds aslant.
    def ringpos(pt,ring):return np.argmin(((ring-pt)[:,[0,2]]**2).sum(1))
    k0=[ringpos(top[i],RG[np.argmin(abs(hy-top[i,1]))]) for i in range(nu)];u0=np.unwrap(np.array(k0)/nu*2*np.pi)/(2*np.pi)
    if u0[-1]<u0[0]:top=top[::-1];u0=u0[::-1]
    u0=gaussian_filter1d(u0-np.arange(nu)/nu,8,mode='wrap')+np.arange(nu)/nu;t=np.linspace(0,1,nv);P=np.empty((nv,nu,3));w=warp(nu,d.rng,.45);S_=np.arange(nu)/nu;frontness=np.clip(np.sin(2*np.pi*u0),0,1)
    even=lambda T:lerp(u0,np.arange(nu)/nu+(u0-np.arange(nu)/nu).mean(),ease(T*1.6))
    for j,T in enumerate(t):
        y=lerp(top[:,1],hem,T);h=(hy[0]-y)/(hy[0]-hem)*(len(hy)-1);i=np.clip(h.astype(int),0,len(hy)-2);fr=(h-i)[:,None];uu=(even(T)+twist*ease(T*1.15)*(.35+.65*frontness))%1;g=uu*nu;g0=g.astype(int)%nu;gf=(g-np.floor(g))[:,None]
        A=lerp(RG[i,g0],RG[i,(g0+1)%nu],gf);Bq=lerp(RG[i+1,g0],RG[i+1,(g0+1)%nu],gf);q=lerp(A,Bq,fr);nn=RG[i,(g0+2)%nu]-RG[i,g0-2];nn=np.column_stack([-nn[:,2],0*nn[:,0],nn[:,0]]);nn/=np.linalg.norm(nn,axis=1,keepdims=True).clip(1e-9);cc=np.column_stack([np.interp(y,cen[::-1,1],cen[::-1,k]) for k in range(3)]);nn*=np.sign(((q-cc)*nn).sum(1))[:,None]
        q=q+nn*(fold*ease(T*2.2)*(1+np.sin(2*np.pi*flutes*w)))[:,None];q[:,1]=y;b=ease(T/.16)[...,None];P[j]=top*(1-b)+q*b
    lens=np.linalg.norm(np.diff(P,axis=0),axis=-1).mean(0);hw=np.linalg.norm(np.roll(P,-1,1)-P,axis=-1).mean(1);du=lerp(np.maximum(L/nu*1.02,hw[0]),width/nu,ease(t*1.8))[:,None]
    S=Sheet(P,du,np.broadcast_to(lens*1.0,(nv-1,nu)),name='himation');S.pin[0]=True;fld=d.field('LR' if wrap else '',list(under),.008);S.settle(fld,steps=steps,skin=.007,friction=.5,floor=.004,passes=7,drag=.97,memory=memory,bend=2e-5);out=[S]
    if apron:
        ln=np.asarray(apron(u0%1) if callable(apron) else apron*(.55+.45*np.sin(2*np.pi*(u0-.02))),float);ln=np.clip(gaussian_filter1d(np.broadcast_to(ln,(nu,)),6,mode='wrap'),.05,None);na=30;base=S.p;nrm=np.cross(np.roll(base,-1,1)-np.roll(base,1,1),np.gradient(base,axis=0));nrm/=np.linalg.norm(nrm,axis=-1,keepdims=True).clip(1e-9);nrm*=np.sign(((base-base.mean(1,keepdims=True))*nrm).sum(-1).mean())
        bl=np.vstack([np.zeros(nu),np.cumsum(np.linalg.norm(np.diff(base,axis=0),axis=-1),0)]);Q=np.empty((na,nu,3));tt=np.linspace(0,1,na)
        for c in range(nu):
            for z in range(3):Q[:,c,z]=np.interp(tt*ln[c],bl[:,c],(base+nrm*.012)[:,c,z])
        roll=np.sin(np.pi*np.clip(tt/.22,0,1))[:,None,None];Q=Q+nrm[:1]*.018*roll
        O=Sheet(Q,L/nu*1.10,np.broadcast_to(ln/(na-1)*1.02,(na-1,nu)),name='apron');O.pin[0]=True;O.lead[0]=O.p[0]=S.p[0]+nrm[0]*.012+np.array([0,.010,0]);O.settle(d.field('LR' if wrap else '',list(under)+[S],.007),steps=160,skin=.006,friction=.4,passes=6,drag=.975,memory=.006);out.append(O)
    d.sheets.append(S);return out
def cascade(d,at,along,face,width=.62,gather=.145,length=(.80,.42),pleats=5,nu=96,steps=150,arms='LR',under=(),lean=0.,seed=0):
    """The end of a cloak thrown over arm or shoulder: folded like a fan, so its slanting hem falls in steps."""
    at,along,face=np.asarray(at,float),unit(along),unit(face);u=np.linspace(0,1,nu);ph=u*pleats*2;tri=2*abs(ph/2-np.floor(ph/2+.5));walk=u-.5;x=walk*gather*.72+(tri-.5)*gather*.52;z=.006+.030*(1-u)+.004*np.sin(ph*np.pi)
    top=at+x[:,None]*along+z[:,None]*face;ln=lerp(length[0],length[1],u)+.012*np.sin(7*u);nv=int(max(length)/.0105);t=np.linspace(0,1,nv)[:,None];sp=1+.9*t;P=np.empty((nv,nu,3))
    for j in range(nv):P[j]=at+(x*sp[j]+lean*t[j]*ln)[:,None]*along+(z*(1+1.1*t[j]))[:,None]*face-np.outer(ln*t[j],[0,1,0])
    S=Sheet(P,width/(nu-1),np.broadcast_to(ln/(nv-1),(nv-1,nu)),closed=False,name='end');S.pin[0]=True;S.lead[0]=P[0];S.settle(d.field(arms,list(under),.007),steps=steps,skin=.006,friction=.3,floor=.004,passes=6,drag=.97,memory=.012,bend=1.2e-5);return S
def chiton(d,**k):
    """Linen, wide and finely pleated, buttoned along the upper arms."""
    return peplos(d,**{**dict(width=2.9,flutes=48,overfold=0,hem=.02,pins=.085,sleeves=.40,out=.5,blouse=.07),**k})
def lap(d,hem=None,width=2.0,flutes=15,top=None,steps=200,under=(),twist=.10,fold=.028,nu=256,seat=None,memory=.012,roll=.16,sag=0.,floor=.004):
    """The cloak of a seated figure: round the waist, over the thighs and down to the shins."""
    f=d.f;a=f.at;wa=top if top is not None else lerp(a['spine05'],a['spine04'],.7);kn=(a['lowerleg01.L']+a['lowerleg01.R'])/2;an=(a['foot.L']+a['foot.R'])/2;hem=an[1]+.10 if hem is None else hem;path,l=leg_path(f,wa,hem,150);n=int(l/.0105);path,_=leg_path(f,wa,hem,n);side=f.R['root']@np.array([1.,0,0]);m=d.points('');k=np.arange(n)/(n-1)
    keep=d.v;d.v=np.vstack([d.v]+[x.p.reshape(-1,3) for x in under]);mm=np.concatenate([m]+[np.ones(x.p.size//3,bool) for x in under]);P=tube(d,path,mm,lerp(width*.75,width,ease(k*3)),flutes,pad=.014,start=side,nu=nu,amp=lerp(.35,.75,ease(k*3)));d.v=keep
    ax=f.R['spine05']@np.array([0,1.,0]);h=(P-wa)@ax-.015;P=P-(.012*np.logaddexp(0,h/.012))[...,None]*ax   # it is held at the waist: nothing starts higher than that
    # Folds run aslant from hip to shin.
    for j in range(n):
        s=twist*nu*k[j];i=int(s);P[j]=lerp(np.roll(P[j],-i,0),np.roll(P[j],-i-1,0),s-i)
    ln=np.linalg.norm(np.diff(P,axis=0),axis=-1);S=Sheet(P,np.broadcast_to(lerp(width*.62,width,ease(k*3.5))[:,None]/nu,(n,nu)),np.clip(gaussian_filter1d(ln,3,axis=1,mode='wrap'),.006,.06),name='himation');S.pin[0]=True;S.settle(d.field('',list(under),.008),steps=steps,skin=.008,friction=.55,floor=floor,passes=7,drag=.97,memory=memory,bend=2e-5);d.sheets.append(S);out=[S]
    if roll:   # the thick turned edge about the waist
        base=S.p;nn=base-base.mean(1,keepdims=True);nn/=np.linalg.norm(nn,axis=-1,keepdims=True).clip(1e-9);r=np.arange(18)/17;bl=np.vstack([np.zeros(nu),np.cumsum(np.linalg.norm(np.diff(base,axis=0),axis=-1),0)]);Q=np.empty((18,nu,3));u=np.arange(nu)/nu;L=roll*(.7+.5*np.sin(2*np.pi*(u*2+.1))**2)
        for c in range(nu):
            for z in range(3):Q[:,c,z]=np.interp(r*L[c],bl[:,c],(base+nn*.014)[:,c,z])
        Q+=nn[:1]*(.026*np.sin(np.pi*r).clip(0)[:,None]**.8*(1+.35*np.sin(2*np.pi*(u*23+.3*np.sin(9*u))))[None])[...,None];O=Sheet(Q,np.linalg.norm(np.roll(Q[0],-1,0)-Q[0],axis=1).mean()*1.1,np.broadcast_to(L/17*1.1,(17,nu)),name='roll');O.pin[0]=True;O.settle(d.field('',list(under)+[S],.007),steps=120,skin=.006,friction=.5,floor=floor,passes=6,drag=.97,memory=.02);out.append(O)
    return out
def chlamys(d,pin='R',length=.95,width=1.35,under=(),wind=None,steps=240,memory=.004,nu=132,back=.0):
    """The short cloak of riders, travellers and youths, pinned on the right shoulder, open on that side."""
    f=d.f;a=f.at;fr=f.R['spine01'];o='L' if pin=='R' else 'R';SP,SO=shoulder(d,pin,.55),shoulder(d,o,.72);k=1 if pin=='R' else -1;ex=lambda x,y,z:fr@np.array([x*k,y,z],float);ch=a['spine01']
    loop=[SP+ex(0,.004,.012),surface(d,ch+ex(-.02,.07,0),unit(ex(0,0,1)),.014)[0],surface(d,ch+ex(.08,.07,0),unit(ex(.2,0,1)),.014)[0],SO+ex(.02,.0,.03),SO+ex(.02,0,-.03),surface(d,ch+ex(.05,.09,0),unit(ex(.1,0,-1)),.014)[0],surface(d,ch+ex(-.06,.09,0),unit(ex(-.1,0,-1)),.014)[0],SP+ex(0,.004,-.012)]
    L,_=resample(loop,nu,4);u=np.linspace(0,1,nu);nv=int(length/.0105);out=(L-(ch+ex(0,.05,0)))*[1,0,1];out/=np.linalg.norm(out,axis=1,keepdims=True).clip(1e-6);ln=length*(1-.16*np.cos(2*np.pi*u)**2);P=np.empty((nv,nu,3));w=warp(nu,d.rng,.4);fl=np.sin(2*np.pi*11*w)
    for j in range(nv):
        t=j/(nv-1);sh=np.interp(t,[0,.16,.35,1],[0,.055,.085,.13]);P[j]=L+out*(sh+.022*ease(t*3)*(1+fl))[:,None]-np.outer(ln*t,[0,1,0])+(ex(.10,0,0)*ease(t*2)*.5 if o in 'LR' else 0)
    S=Sheet(P,np.broadcast_to(lerp(np.linalg.norm(np.diff(L,axis=0),axis=1).mean()*1.05,width/nu,ease(np.arange(nv)/nv*3))[:,None],(nv,nu)),np.broadcast_to(ln/(nv-1),(nv-1,nu)),closed=False,name='chlamys');S.pin[0]=True;S.settle(d.field('LR',list(under),.007),steps=steps,wind=wind,skin=.007,friction=.4,floor=.004,passes=7,drag=.975,memory=memory,bend=2e-5);d.sheets.append(S);return S
def veil(p,length=.62,width=.95,steps=220,front=.18,nu=132,under=()):
    """The cloak drawn over the back of the head, falling on the shoulders."""
    d=p.d;H=p.headH;C,R=p.headC,p.headR;nv=int(length/.0105);u=np.linspace(-1,1,nu);a=u*np.pi*.62
    # a hood: from an arch over the brow backwards and down
    arch=np.column_stack([np.sin(a)*.52,.12+np.cos(a)*.50,np.full(nu,front)-.10*abs(np.sin(a))]);P=np.empty((nv,nu,3));t=np.linspace(0,1,nv)
    for j,T in enumerate(t):
        b=ease(T*2.2);q=arch.copy();q[:,2]=front-.92*np.sin(min(1,T*2.4)*np.pi/2);q[:,1]=arch[:,1]*(1-.25*b)-.0-1.9*max(0,T-.30);q[:,0]*=1+.45*b;P[j]=C+(q*H)@R.T if T<.42 else P[j-1]-np.array([0,length/nv*1.0,0])
    S=Sheet(P,width/nu,length/(nv-1),closed=False,name='veil');k=abs(u)<.5;S.pin[0]=k
    v=d.v.copy();W=B.weights_under('head')>.5;d2=d;hd=d.v.copy();d.v=np.where(W[:,None],C+(d.v-C)*1.13,d.v);d._key=None;fld=d.field('LR',list(under)+d.sheets[-2:],.008);d.v=hd;d._key=None
    S.settle(fld,steps=steps,skin=.010,friction=.6,passes=7,drag=.97,memory=.004,bend=2e-5);return S
