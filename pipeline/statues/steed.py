"""The horse as the sculptors of the 430s and 400s cut it: small, thick-necked, the mane clipped to a standing brush, large eyes,
wide nostrils, veins over cheek and belly (the west frieze of the Parthenon, the horse of the Moon's team in the east pediment).

The body is the project's modelled horse (external_assets/pbr/models/animals/horse_standing.glb), made even on both sides, its
surface divided finer, and then cut with strokes: each stroke is a line or a spot on the horse seen from its side.
Mane, forelock, ears, eyes and tail are modelled new. The bones are those of pipeline/reliefs/people.py, so its poses fit.

  steed(neck=…, nod=…, legs=…, pitch=…, tail=…, fine=0|1|2, bridle=True)  ->  [(points, triangles, what)]
  python3.11 steed.py OUT.jpg [fine]     pictures from the sides"""
import os,sys,json,pickle,hashlib
here=os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/friezes')
sys.path.insert(0,here);sys.path.insert(0,os.environ.get('RELIEFS_CODE',os.path.join(here,'../reliefs')))
import numpy as np
import shapes as S,native as N
from scipy.sparse import coo_matrix
np.seterr(all='ignore')
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
JOINTS=None;NB=24   # trunk twice, two of the neck, the head, three of the tail, four for each leg

# --- an even body ---------------------------------------------------------------------------------------------
def weld(v,f,W):
    q=np.round(v*1e5).astype(np.int64);_,i,j=np.unique(q,axis=0,return_index=True,return_inverse=True);j=j.reshape(-1);F=j[f];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    M=coo_matrix((np.ones(len(v)),(j,np.arange(len(v)))),shape=(len(i),len(v))).tocsr();return v[i],F,M@W/np.asarray(M.sum(1))
def loop(v,f,W):
    """Loop's smooth division of a closed net: every triangle becomes four."""
    n=len(v);e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);far=np.r_[f[:,2],f[:,0],f[:,1]];key=e[:,0].astype(np.int64)*n+e[:,1];u,first,inv=np.unique(key,return_index=True,return_inverse=True);E=e[first];m=len(u);A=np.hstack([v,W])
    opp=np.zeros((m,A.shape[1]));np.add.at(opp,inv,A[far]);cnt=np.bincount(inv,minlength=m)[:,None];mid=np.where(cnt==2,.375*(A[E[:,0]]+A[E[:,1]])+.125*opp,.5*(A[E[:,0]]+A[E[:,1]]))
    edge=(cnt[:,0]==1);deg=np.bincount(E.ravel(),minlength=n);G=coo_matrix((np.ones(2*m),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr();beta=np.where(deg==3,3/16,3/(8*np.maximum(deg,1)))[:,None];B=(1-deg[:,None]*beta)*A+beta*(G@A)
    if edge.any():
        b=np.zeros(n,bool);b[E[edge].ravel()]=True;H=coo_matrix((np.ones(2*edge.sum()),(np.r_[E[edge,0],E[edge,1]],np.r_[E[edge,1],E[edge,0]])),shape=(n,n)).tocsr();B[b]=(.75*A+.125*(H@A))[b]
    k=n+inv.reshape(3,-1).T;a,b_,c=k[:,0],k[:,1],k[:,2];F=np.vstack([np.column_stack(q) for q in((f[:,0],a,c),(a,f[:,1],b_),(c,b_,f[:,2]),(a,b_,c))]);R=np.vstack([B,mid]);return R[:,:3],F,R[:,3:]
def finer(v,f,W,mask):
    """Cut the marked triangles in four, their neighbours to fit."""
    import carve as K
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);key=e[:,0].astype(np.int64)*len(v)+e[:,1];u,first,inv=np.unique(key,return_index=True,return_inverse=True);inv=inv.reshape(3,-1).T;hit=np.zeros(len(u),bool);hit[inv[mask].ravel()]=True;E=e[first[hit]]
    V,F=K.finer(v,f,mask);return V,F,np.vstack([W,(W[E[:,0]]+W[E[:,1]])/2])
def half(v,f,W):
    """The side x>0, cut along the middle."""
    x=v[:,0].copy();x[abs(x)<1e-6]=1e-6;s=x>0;A=np.hstack([v,W]);extra=[];index={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in index:t=x[k[0]]/(x[k[0]]-x[k[1]]);p=A[k[0]]*(1-t)+A[k[1]]*t;p[0]=0;index[k]=len(v)+len(extra);extra.append(p)
        return index[k]
    out=list(map(tuple,f[s[f].all(1)]))
    for t in f[s[f].any(1)&~s[f].all(1)].tolist():
        q=[]
        for a,b in zip(t,t[1:]+t[:1]):
            if s[a]:q.append(a)
            if s[a]!=s[b]:q.append(cut(a,b))
        out+=[(q[0],q[i],q[i+1]) for i in range(1,len(q)-1)]
    A=np.vstack([A,np.array(extra)]);F=np.array(out);k=np.unique(F);new=np.full(len(A),-1);new[k]=np.arange(len(k));return A[k,:3],new[F],A[k,3:]
def even():
    """The model with its neck put straight, its left half on both sides."""
    global JOINTS
    d=json.load(open(N.WORK+'/horse.json'));JOINTS=d['joints'];v,f=S.beast('horse_standing')[0];o=np.array(d['out'][0]).reshape(len(v),-1,2);W=np.zeros((len(v),NB))
    for k in range(o.shape[1]):np.add.at(W,(np.arange(len(v)),o[:,k,0].astype(int)),o[:,k,1])
    v,f,W=weld(v,f,W);W/=W.sum(1)[:,None]
    a=np.radians(12.6)*step(.22,.46,v[:,2])*step(.88,1.02,v[:,1]);c,s=np.cos(a),np.sin(a);dz=v[:,2]-.255;x=v[:,0]*c+dz*s;z=.255-v[:,0]*s+dz*c;v=np.column_stack([x,v[:,1],np.where(a>0,z,v[:,2])]);v[:,0]=np.where(a>0,x,v[:,0])
    v,f,W=half(v,f,W);side=v[:,0]<1e-9;n=len(v);twin=np.where(side,np.arange(n),n+np.arange(n));L=W.copy();q=W[:,8:].reshape(n,4,4);L[:,8:]=q[:,[2,3,0,1]].reshape(n,16)   # the other side's legs
    V=np.vstack([v,v*[-1,1,1]]);F=np.vstack([f,twin[f][:,::-1]]);G=np.vstack([W,L]);k=np.unique(F);new=np.full(len(V),-1);new[k]=np.arange(len(k));V,F,G=V[k],new[F],G[k]
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);n=len(V);A=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr();A.data[:]=1;deg=np.asarray(A.sum(1))
    # the model's loose hair on neck and throat: the skin is drawn smooth over it
    y,z=V[:,1],V[:,2];top=np.interp(z,[.0,.1,.2,.3,.4,.5],[1.077,1.136,1.234,1.382,1.481,1.52]);m=(step(.20,.30,z)*step(.545,.50,z)*step(.86,.98,y)*step(top-.035,top-.11,y))[:,None];U=V.copy()
    for _ in range(160):U=U+m*(A@U/deg-U)*.8
    U[:,0]*=1+.16*m[:,0];V=U;y,z=V[:,1],V[:,2];m=(np.exp(-((z-.637)/.040)**2-((y-1.388)/.052)**2)*step(.018,.045,abs(V[:,0])))[:,None].clip(0,1)   # and over its eye and the lashes before it
    for _ in range(90):V=V+m*(A@V/deg-V)*.8
    
    for _ in range(5):G=.5*G+.5*(A@G/deg)   # softer joints
    return V,F,G

# --- strokes, on the horse seen from the side: (z forward, y up) ----------------------------------------------------
def curve(P,n=60):return S.curve(np.column_stack([np.asarray(P,float),np.zeros(len(P))]),n)[:,:2]
def along(q,P,n=60):
    """Distance to a smooth line through P, the place along it, and on which side."""
    c=curve(P,n);a,b=c[:-1],c[1:];d=np.full(len(q),9.);t=np.zeros(len(q));s=np.zeros(len(q))
    for i in range(len(a)):
        g=b[i]-a[i];l=max(g@g,1e-12);u=np.clip(((q-a[i])@g)/l,0,1);r=q-a[i]-u[:,None]*g;e=np.hypot(r[:,0],r[:,1]);k=e<d;d[k]=e[k];t[k]=((i+u)/len(a))[k];s[k]=np.sign(g[0]*(q[:,1]-a[i][1])-g[1]*(q[:,0]-a[i][0]))[k]
    return d,t,s
class Cut:
    def __init__(s,v,n,skip=None):s.q=v[:,[2,1]];s.v=v;s.h=np.zeros(len(v));s.out=step(.12,.55,abs(n[:,0]));s.n=n
    def near(s,P,w):lo=np.min(P,0)-4*w;hi=np.max(P,0)+4*w;return np.flatnonzero(((s.q>lo)&(s.q<hi)).all(1)&(s.out>0))
    def line(s,P,w,h,ends=(.12,.12),where=None):
        """A groove (h<0) or a ridge, thinning out to its ends."""
        k=s.near(P,w)
        if len(k):d,t,_=along(s.q[k],P);g=h*np.exp(-(d/w)**2)*step(0,ends[0]+1e-6,t)*step(0,ends[1]+1e-6,1-t);s.h[k]+=g*s.out[k]*(1 if where is None else where(s.v[k]))
    def edge(s,P,w,h,ends=(.12,.12),fall=3.):
        """A step: the left side of the line stands higher by h and slopes back over a few widths."""
        k=s.near(P,w*fall)
        if len(k):d,t,e=along(s.q[k],P);x=d*e;g=h*np.where(x>0,step(-w*.4,w*.6,x)*np.exp(-(x/(w*fall))**2),step(-w*.4,w*.6,x)-.35*np.exp(-((x+w*.7)/(w*.7))**2));s.h[k]+=g*step(0,ends[0]+1e-6,t)*step(0,ends[1]+1e-6,1-t)*s.out[k]
    def spot(s,c,r,h,tilt=0,p=2):
        c=np.asarray(c,float);r=np.broadcast_to(np.asarray(r,float),2);a=np.radians(tilt);d=s.q-c;x=(d[:,0]*np.cos(a)+d[:,1]*np.sin(a))/r[0];y=(-d[:,0]*np.sin(a)+d[:,1]*np.cos(a))/r[1];s.h+=h*np.exp(-(x*x+y*y)**(p/2))*s.out
def muscles(c):
    # shoulder blade, arm, breast
    c.line([(.10,1.06),(.19,.98),(.27,.86),(.315,.80)],.020,.008);c.line([(.045,1.03),(.10,.92),(.15,.82),(.20,.745)],.018,-.0085);c.line([(.20,1.14),(.275,1.02),(.335,.90),(.355,.82)],.020,-.0095);c.spot((.165,.86),(.055,.085),.010,-60);c.spot((.245,.80),(.045,.05),.007)
    c.line([(.14,.745),(.20,.715),(.26,.725),(.31,.75)],.014,-.007);c.spot((.34,.86),(.04,.07),.008,60)
    # neck
    c.line([(.475,1.27),(.43,1.16),(.40,1.05),(.375,.94)],.017,-.010);c.line([(.45,1.33),(.38,1.18),(.33,1.05),(.30,.96)],.030,.008);c.line([(.41,1.40),(.33,1.27),(.25,1.13),(.21,1.06)],.022,-.005);c.line([(.36,1.41),(.27,1.28),(.18,1.15)],.016,.004)
    # ribs, flank and hip
    for i,z in enumerate((-.02,-.08,-.14,-.20,-.26)):c.line([(z+.02,.98-.012*i),(z-.005,.86),(z-.045,.735+.012*i)],.013,-.0036,(.3,.3))
    c.line([(-.335,.665),(-.325,.74),(-.345,.83),(-.395,.92)],.016,-.011,(.05,.4));c.line([(-.355,.665),(-.36,.75),(-.385,.84)],.016,.010,(.05,.4));c.spot((-.33,1.00),(.05,.035),.010,-20);c.spot((-.29,.93),(.05,.045),-.009);c.line([(-.10,.655),(-.22,.675),(-.31,.70)],.014,.004)
    # thigh and gaskin
    c.line([(-.60,1.00),(-.575,.88),(-.535,.77),(-.47,.685)],.018,-.0075);c.line([(-.50,1.05),(-.47,.94),(-.455,.82),(-.44,.72)],.022,-.005);c.spot((-.44,.80),(.06,.09),.008);c.spot((-.62,.86),(.05,.10),.007);c.line([(-.415,.70),(-.47,.62),(-.525,.53),(-.56,.46)],.011,-.006);c.line([(-.585,.62),(-.578,.54),(-.59,.47)],.010,-.006);c.spot((-.36,.70),(.035,.03),.007)
    # hock, knee, sinews
    c.spot((-.585,.44),(.028,.024),.0055);c.line([(-.605,.455),(-.578,.40),(-.565,.30),(-.562,.17)],.0062,-.0062,(.1,.1));c.line([(-.545,.41),(-.545,.30),(-.543,.17)],.008,.003);c.spot((.235,.40),(.022,.028),.0055);c.line([(.21,.45),(.215,.37)],.007,-.003);c.line([(.213,.36),(.215,.26),(.217,.16)],.0062,-.0062,(.1,.1));c.line([(.25,.62),(.24,.54),(.235,.45)],.009,-.006);c.line([(.215,.64),(.212,.56),(.215,.47)],.009,-.005);c.spot((.262,.56),(.018,.07),.005,85)
    for z in(-.555,.225):c.spot((z,.135),(.022,.018),.004)
    # the hoof below its soft crown
    c.line([(-.585,.045),(-.545,.075),(-.505,.082)],.0055,.0045,(.05,.05));c.line([(.215,.045),(.255,.075),(.295,.082)],.0055,.0045,(.05,.05))
    # veins
    v=lambda P,w=.0055,h=.0042,e=(.1,.2):c.line(P,w,h,e)
    v([(.18,.70),(.10,.668),(.02,.672),(-.06,.655),(-.14,.668),(-.22,.70),(-.27,.74)],.0068,.0052);v([(-.03,.663),(-.07,.70),(-.13,.715),(-.18,.755)],.0055,.0040);v([(-.41,.76),(-.46,.70),(-.485,.62),(-.525,.55),(-.54,.46)],.0058,.0046);v([(-.47,.685),(-.50,.70),(-.53,.735)],.005,.0036)
    v([(.265,.75),(.262,.68),(.25,.60),(.243,.52),(.225,.45)],.0056,.0044);v([(.255,.64),(.235,.615),(.225,.57)],.005,.0034);v([(.36,.92),(.335,.86),(.32,.80),(.29,.755)],.006,.0044);v([(.10,.99),(.15,.93),(.165,.86),(.20,.80)],.005,.003)
def head(c):
    """Cheek, cheekbone, eye socket, nostril, mouth."""
    c.edge([(.628,1.375),(.632,1.325),(.612,1.268),(.560,1.240),(.505,1.262)],.010,.0085,(.18,.25),4.5)   # rim of the cheek
    c.line([(.500,1.395),(.480,1.340),(.487,1.285),(.515,1.250)],.013,-.0085,(.2,.2))
    c.line([(.625,1.372),(.655,1.348),(.690,1.318),(.715,1.300)],.0085,.0088,(.05,.5));c.line([(.640,1.335),(.675,1.305),(.705,1.284)],.012,-.0055,(.2,.3))   # cheekbone
    c.line([(.575,1.418),(.598,1.442),(.628,1.440),(.652,1.418)],.0095,.0105,(.2,.2));c.spot((.578,1.462),(.022,.016),-.0080,30);c.spot((.618,1.402),(.030,.019),-.0075,-18);c.spot((.668,1.385),(.020,.024),-.0045)   # brow, hollow above it, socket
    c.line([(.700,1.352),(.735,1.318),(.765,1.288)],.010,.0052,(.3,.2));c.line([(.690,1.330),(.730,1.292)],.009,-.0050,(.3,.3))   # bone of the nose
    c.spot((.779,1.268),(.026,.020),.0090,-55);c.line([(.757,1.262),(.770,1.292),(.793,1.282),(.797,1.255)],.0066,.0074,(.2,.2))   # flaring nostril
    c.line([(.806,1.214),(.782,1.216),(.757,1.222),(.733,1.236)],.0050,-.0125,(.0,.12));c.line([(.735,1.246),(.722,1.236),(.722,1.222)],.0060,.0040,(.2,.2));c.line([(.795,1.226),(.770,1.231),(.750,1.238)],.0065,.0050,(.1,.3));c.spot((.762,1.192),(.026,.013),.0060,14);c.line([(.742,1.204),(.722,1.208),(.700,1.212)],.009,-.0045,(.2,.3))   # lips and chin
    v=lambda P,w=.0042,h=.0042,e=(.12,.25):c.line(P,w,h,e)
    v([(.655,1.400),(.667,1.365),(.682,1.325),(.688,1.285),(.672,1.248)]);v([(.678,1.338),(.705,1.325),(.733,1.300)]);v([(.688,1.290),(.712,1.272),(.735,1.262)],.0040,.0034);v([(.600,1.395),(.585,1.360),(.560,1.335),(.530,1.330)],.0044,.0030);v([(.672,1.250),(.655,1.236),(.63,1.228)],.0042,.0034)
def nostril(v,n):
    """The hole itself."""
    q=v[:,[2,1]]-[.782,1.262];a=np.radians(62);x=(q[:,0]*np.cos(a)+q[:,1]*np.sin(a))/.0155;y=(-q[:,0]*np.sin(a)+q[:,1]*np.cos(a))/.0092;y=y+.30*x*x-.15;return -.0135*np.exp(-(x*x+y*y)**1.15)*step(.10,.5,abs(n[:,0])+.6*np.clip(n[:,2],0,1))*(v[:,2]>.74)

# --- what is modelled new -------------------------------------------------------------------------------------------
def tube(P,R,flat=1.,n=10,up=None):v,f=S.sweep(np.asarray(P,float),np.asarray(R,float),n,flat,up);return v,f
def eyes(v):
    """Ball, lids and corner; the ball looks out and a little forward."""
    o=[];near=abs(v[:,2]-.620)+abs(v[:,1]-1.401);s=np.abs(v[near<.022,0]).max();C=np.array([s-.0125,1.4015,.6230])
    for q in(-1,1):
        c=C*[q,1,1];o.append(S.ball(c,(.0215,.0205,.0225),28)+('eye',));F=np.array([q*.90,.02,.36]);F/=np.linalg.norm(F);U=np.array([0,1.,0]);T=np.cross(U,F);T/=np.linalg.norm(T);U=np.cross(F,T);T=T*np.sign(T[2])+U*-.20;T/=np.linalg.norm(T);U=U-T*(U@T);U/=np.linalg.norm(U)   # T forward, the front corner lower
        arc=lambda a,r,d,up:c+np.outer(np.cos(a)*r,T)+np.outer(np.sin(a)*up,U)+np.outer(d,F)
        a=np.linspace(-.12,np.pi+.10,26);o.append(tube(arc(a,.0268,.0128-.0050*np.cos(a)**2,.0175-.0040*np.cos(a)**2),np.interp(a,[-.12,.5,1.6,2.6,3.24],[.0016,.0046,.0058,.0050,.0020]),.85)+('horse',))
        o.append(tube(arc(a,.0310,.0205-.0090*np.cos(a)**2,.0125-.0040*np.cos(a)**2),np.interp(a,[-.12,.5,1.6,2.6,3.24],[.0010,.0032,.0042,.0034,.0010]),.8)+('horse',));b=np.linspace(np.pi+.05,2*np.pi-.05,22);o.append(tube(arc(b,.0262,.0125-.0040*np.cos(b)**2,.0160-.0035*np.cos(b)**2),np.interp(b,[3.19,3.9,4.7,5.5,6.23],[.0016,.0034,.0040,.0034,.0018]),.85)+('horse',))
        o.append(tube([c+T*.0215-U*.0025+F*.0075,c+T*.0270-U*.0070+F*.0065,c+T*.0330-U*.0130+F*.0030],[.0030,.0036,.0012],.8)+('horse',))
    return o
def ears(v):
    """Two pricked ears: a leaf rolled round its hollow, open to the front and side."""
    o=[]
    for q in(-1,1):
        m,k=30,22;t=np.linspace(0,1,m);root=np.array([q*.040,1.497,.533]);ax=np.array([q*.20,1.,.10]);ax/=np.linalg.norm(ax);look=np.array([q*.62,.02,.78]);look-=ax*(look@ax);look/=np.linalg.norm(look);T=np.cross(ax,look);L=.112
        w=.0245*np.sin(np.pi*np.clip(t*.86+.14,0,1))**.62*(1-.10*t)+.001;open_=np.interp(t,[0,.12,.55,1],[.25,.95,1.35,.9]);V=[]
        for shell,(gap) in enumerate((0,.0036)):   # outer and inner skin
            for i in range(m):
                a=np.linspace(open_[i],2*np.pi-open_[i],k);r=max(w[i]-gap,.0004);V.append(root+ax*(t[i]*L-gap*.4*(shell))+np.outer(np.cos(a)*r*.86,look)+np.outer(np.sin(a)*r,T)+look*(-.006*np.sin(t[i]*np.pi)-.010*t[i]**2))
        V=np.array(V).reshape(2,m,k,3);n=m*k;F=[]
        for sh in(0,1):
            for i in range(m-1):
                for j in range(k-1):
                    a,b,c,d=sh*n+i*k+j,sh*n+i*k+j+1,sh*n+(i+1)*k+j,sh*n+(i+1)*k+j+1;F+=[(a,b,c),(b,d,c)] if sh==0 else [(a,c,b),(b,c,d)]
        for i in range(m-1):
            for j,fl in((0,0),(k-1,1)):a,b,c,d=i*k+j,n+i*k+j,(i+1)*k+j,n+(i+1)*k+j;F+=[(a,c,b),(b,c,d)] if not fl else [(a,b,c),(b,d,c)]
        for j in range(k-1):
            for i,fl in((0,1),(m-1,0)):a,b,c,d=i*k+j,i*k+j+1,n+i*k+j,n+i*k+j+1;F+=[(a,b,c),(b,d,c)] if not fl else [(a,c,b),(b,c,d)]
        F=np.array(F);V=V.reshape(-1,3);n_=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);vol=(V[F[:,0]]*n_).sum()/6;c0=V.mean(0);vol=((V[F[:,0]]-c0)*n_).sum();o.append((V,F if vol>0 else F[:,::-1],'horse'))
        o.append(tube([root-ax*.022,root-ax*.002,root+ax*.012],[.0200,.0205,.0125],.95,16)+('horse',))
    return o
def crest(v):
    """The line of the neck's top from the poll to the withers."""
    k=(abs(v[:,0])<.03)&(v[:,1]>1.04);z,y=v[k,2],v[k,1];Z=np.linspace(.055,.505,60);Y=np.array([y[abs(z-q)<.012].max() if (abs(z-q)<.012).any() else np.nan for q in Z]);ok=~np.isnan(Y);Y=np.interp(Z,Z[ok],Y[ok])
    from scipy.ndimage import gaussian_filter1d
    return np.column_stack([gaussian_filter1d(Z,1.5),gaussian_filter1d(Y,1.5)])[::-1]   # from the poll down
def mane(v,rng):
    """Clipped to a brush: a fin along the crest, on it two rows of locks side by side, their tips a little uneven."""
    c=crest(v);g=np.gradient(c,axis=0);l=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];L=l[-1];at=lambda s:np.array([np.interp(s,l,c[:,0]),np.interp(s,l,c[:,1])]);tan=lambda s:(lambda a:a/np.linalg.norm(a))(at(min(s+.02,L))-at(max(s-.02,0)));tall=lambda s:.066*step(-.03,.10,s)*(.42+.58*step(0,.16,L-s))+.006
    o=[];s=np.linspace(0,L,40);P=np.array([np.r_[0,(at(q)+np.array([-tan(q)[1],tan(q)[0]])*(tall(q)*.30-.012))[::-1]] for q in s]);up=lambda q:np.array([-tan(q)[1],tan(q)[0]])
    if up(L/2)[1]<0:up=lambda q:-np.array([-tan(q)[1],tan(q)[0]])
    P=np.array([np.r_[0.,(at(q)+up(q)*(tall(q)*.30-.012))[::-1]] for q in s])
    n=len(s);ring=16;V=[]
    for i,q in enumerate(s):
        a=np.linspace(0,2*np.pi,ring,endpoint=False);u=up(q);b=np.r_[0,u[::-1]];V.append(P[i]+np.outer(np.cos(a)*(tall(q)*.60+.012),b)+np.outer(np.sin(a)*(.0165-.006*np.cos(a)),[1,0,0]))
    V=np.vstack(V+[P[:1],P[-1:]]);F=[]
    for i in range(n-1):
        for j in range(ring):a,b=i*ring+j,i*ring+(j+1)%ring;F+=[(a,b,a+ring),(b,b+ring,a+ring)]
    F+=[(n*ring,(j+1)%ring,j) for j in range(ring)]+[(n*ring+1,(n-1)*ring+j,(n-1)*ring+(j+1)%ring) for j in range(ring)];F=np.array(F);nn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);F=F if ((V[F[:,0]]-V.mean(0))*nn).sum()>0 else F[:,::-1];o.append((V,F,'mane'))
    pitch=.0165;m=int(L/pitch)
    for side in(-1,1):
        for i in range(m+1):
            q=min(L,(i+(.5 if side>0 else 0)+rng.uniform(-.12,.12))*pitch);u,t=up(q),tan(q);h=tall(q)*rng.uniform(.95,1.06)+.003;b=at(q)-u*.014;lean=-rng.uniform(.05,.26);k=np.linspace(0,1,9);w=np.interp(k,[0,.2,.55,.85,1],[.0070,.0100,.0112,.0098,.0040])
            pts=np.column_stack([side*np.interp(k,[0,.3,1],[.0125,.0130,.0045]),b[1]+u[1]*(h+.014)*k-t[1]*(h*lean*k**1.6)*-1,b[0]+u[0]*(h+.014)*k-t[0]*(h*lean*k**1.6)*-1]);o.append(tube(pts,w,.72,8,up=np.array([1.,0,0]))+('mane',))
    # the lock between the ears, combed forward over the brow
    b=np.array([0,1.512,.522])
    for i,(x,l_,r) in enumerate(((0,.088,.0115),(.012,.074,.0095),(-.012,.078,.0095),(.022,.056,.0075),(-.022,.054,.0075))):
        k=np.linspace(0,1,12);pts=np.column_stack([x*(1+.35*k)+.0035*np.sin(k*7+i),b[1]+.018*np.sin(np.pi*np.minimum(k*1.6,1))-.055*k**1.7*(l_/.088),b[2]+l_*k*.98]);o.append(tube(pts,np.interp(k,[0,.3,.7,1],[r*.7,r,r*.8,.0015]),.7,10)+('mane',))
    return o
def tail_locks(rng):
    """Hair of the tail in long waving locks about the line of its bones, which end at half its length."""
    line=np.array([(.985,-.655),(.985,-.70),(.955,-.745),(.88,-.785),(.76,-.805),(.62,-.815),(.48,-.815),(.34,-.805),(.21,-.79)]);o=[];C=S.curve(np.column_stack([np.zeros(len(line)),line]),60);rad=lambda k:np.interp(k,[0,.10,.30,.60,.85,1],[.020,.026,.040,.050,.036,.010])
    for i in range(15):
        a=i*2.399;r0=.30+.70*((i+.5)/15)**.5;end=1-.30*rng.random()*(r0>.5);k=np.linspace(0,end,46);P=np.column_stack([np.interp(k,np.linspace(0,1,60),C[:,j]) for j in range(3)]);w=rad(k)*r0*.80;ph=rng.uniform(0,6);tw=a+.9*k+.25*np.sin(k*9+ph);P[:,0]+=np.cos(tw)*w*.92+.006*np.sin(k*17+ph)*k;P[:,2]+=np.sin(tw)*w+.006*np.cos(k*15+ph)*k
        o.append(tube(P,np.interp(k/end,[0,.12,.5,.85,1],[.0085,.0125,.0165,.0105,.0012])*(1.12-.35*r0),.8,10)+('mane',))
    return o
def tack(v):
    """Bridle of straps with a bronze bit: cheekpiece, browband, noseband, throat strap (Xenophon, On Horsemanship 5-7, and the bronze pins once fixed in the marble)."""
    o=[]
    def skin(P,lift=.0025):
        q=curve(P,26);out=[]
        for z,y in q:
            d=np.hypot(v[:,2]-z,v[:,1]-y);k=d<.012
            out.append((np.abs(v[k,0]).max() if k.any() else np.nan))
        x=np.array(out);i=np.arange(len(x));ok=~np.isnan(x);return np.column_stack([np.interp(i,i[ok],x[ok])+lift,q[:,1],q[:,0]])
    for q in(-1,1):
        for P in([(.520,1.508),(.560,1.445),(.640,1.335),(.722,1.243)],[(.555,1.452),(.600,1.475),(.632,1.478)],[(.735,1.330),(.712,1.285),(.690,1.232)],[(.518,1.480),(.497,1.380),(.505,1.290),(.530,1.243)]):
            s=skin(P)*[q,1,1];o.append(tube(s,np.full(len(s),.0052),.38,8,up=np.array([q*1.,0,0]))+('strap',))
        b=np.array([q*(np.abs(v[np.hypot(v[:,2]-.722,v[:,1]-1.240)<.012,0]).max()+.004),1.240,.722]);o.append(S.lathe([(1e-3,-.004),(.0125,-.003),(.0150,0),(.0125,.003),(1e-3,.0055)],b,(q*1.,0,0),20)+('bit',))
        o.append(tube([b+[0,.024,.010],b,b+[0,-.026,-.010]],[.0034,.0046,.0034],1.,8)+('bit',))
        for c in([.640,1.335],[.555,1.452]):
            x=np.abs(v[np.hypot(v[:,2]-c[0],v[:,1]-c[1])<.012,0]).max();o.append(S.lathe([(1e-3,-.003),(.0088,-.002),(.0088,.002),(1e-3,.0055)],(q*(x+.003),c[1],c[0]),(q*1.,0,0),16)+('bit',))
    return o

# --- all of it at rest, then posed ----------------------------------------------------------------------------------
_rest={}
def outward(v,f):
    v=np.asarray(v,float);a,b,c=(v[f[:,i]]-v.mean(0) for i in range(3));return f if np.einsum('ij,ij->i',a,np.cross(b,c)).sum()>0 else f[:,::-1]
def rest(fine=1):
    if fine in _rest:return _rest[fine]
    key=hashlib.sha1((open(os.path.abspath(__file__)).read()+str(fine)).encode()).hexdigest()[:14];p=f'{N.WORK}/steed-{key}.pkl'
    global JOINTS
    if os.path.exists(p):JOINTS,o=pickle.load(open(p,'rb'));_rest[fine]=o;return o
    import carve as K
    v,f,W=even()
    # the ears of the model shrink into the skull, its tail into the new one
    e=(v[:,1]>1.505)&(v[:,2]>.50)&(v[:,2]<.62);v[e,1]=1.500+(v[e,1]-1.505)*.04;v[e,0]*=.72;t=(v[:,2]<-.690)&(v[:,1]<.995);zc=np.interp(v[:,1],[.20,.50,.76,.88,.955,.99],[-.79,-.815,-.805,-.785,-.74,-.70]);k=step(.0,.03,-.690-v[t,2]);v[t,0]*=1-.72*k;v[t,2]+=k*(zc[t]+(v[t,2]+.79).clip(-.05,.05)*.25-v[t,2])
    for _ in range(2):v,f,W=loop(v,f,W)
    for r in range(fine):
        m=v[f].mean(1);h=(m[:,2]>.47)&(m[:,1]>1.14) if r<2 else (m[:,2]>.56)&(m[:,1]>1.14);v,f,W=finer(v,f,W,h if fine<3 else np.ones(len(f),bool))
    n=K.vertex_normals(v,f);c=Cut(v,n);muscles(c);head(c);h=c.h+nostril(v,n);v=v+n*h[:,None]
    rng=np.random.default_rng(4);parts=[(v,f,'horse',W)]
    from scipy.spatial import cKDTree
    T=cKDTree(v);near=lambda p,k=6:(lambda d,i:(W[i]*(1/(d+1e-4))[...,None]).sum(1)/(1/(d+1e-4)).sum(1)[:,None])(*T.query(p,k))
    for q in eyes(v)+ears(v)+tack(v):parts.append((q[0],q[1],q[2],np.eye(NB)[np.full(len(q[0]),4)]))
    for q in mane(v,rng):parts.append((q[0],q[1],q[2],near(q[0]*[0,1,1],10)))
    for q in tail_locks(rng):
        y=q[0][:,1];w=np.zeros((len(y),NB));a=step(.99,.94,y);b=step(.84,.70,y);d=step(.58,.44,y);w[:,0]=1-a;w[:,5]=a*(1-b);w[:,6]=a*b*(1-d);w[:,7]=a*b*d;parts.append((q[0],q[1],q[2],w))
    parts=[(a.astype(np.float32),np.ascontiguousarray(outward(a,np.asarray(b)),np.int32),m,w.astype(np.float32)) for a,b,m,w in parts];pickle.dump((JOINTS,parts),open(p+'.part','wb'));os.replace(p+'.part',p);_rest[fine]=parts;return parts
def bones(neck,nod,legs,pitch,tail):
    """As pipeline/reliefs/people.py horse(): turns in the plane of the horse."""
    J=JOINTS;POLL,N1,N2=(1.44,.52),(1.0,.24),(1.22,.39);TA=[(.98,-.69),(.76,-.775),(.50,-.80)]
    def about(p,a):
        c,s=np.cos(a),np.sin(a);M=np.eye(3);M[0,0],M[0,1],M[1,0],M[1,1]=c,s,-s,c;q=np.array([p[0],p[1]]);M[:2,2]=q-M[:2,:2]@q;return M
    T=about((.80,-.12),pitch);M=[T,T];n1=T@about(N1,neck[0]);n2=n1@about(N2,neck[1]);M+=[n1,n2,n2@about(POLL,nod)];k=T
    for p,a in zip(TA,tail):k=k@about(p,a);M.append(k)
    for i,l in enumerate(legs):
        j=J['hind' if i%2==0 else 'fore'];k=T
        for p,a in zip(('S','E','K','F'),l):k=k@about(j[p],a);M.append(k)
    return np.array(M)
def steed(neck=(-.05,-.15),nod=-.25,legs=((0,0,0,0),)*4,pitch=0.,tail=(.3,.2,.1),fine=1,bridle=True,turn=0.,scale=1.2):
    """turn: the head looks aside by so many degrees (+ to its left)."""
    P=rest(fine);M=bones(neck,nod,legs,pitch,tail);o=[]
    for v,f,m,W in P:
        if m in('strap','bit') and not bridle:continue
        x=v.astype(float)
        if turn:a=np.radians(turn)*step(.20,.62,x[:,2])*step(.88,1.05,x[:,1]);c,s=np.cos(a),np.sin(a);dz=x[:,2]-.26;x=np.column_stack([x[:,0]*c+dz*s,x[:,1],.26-x[:,0]*s+dz*c])
        q=np.column_stack([x[:,1],x[:,2],np.ones(len(x))]);r=np.einsum('nk,kij,nj->ni',W,M,q);o.append((np.column_stack([x[:,0],r[:,0],r[:,1]])*scale,f,m))
    return o
def grip(joint='bit',side=1,**pose):
    """Where the reins leave the bit."""
    M=bones(pose.get('neck',(-.05,-.15)),pose.get('nod',-.25),pose.get('legs',((0,0,0,0),)*4),pose.get('pitch',0.),pose.get('tail',(.3,.2,.1)));rest(pose.get('fine',1));q=M[4]@np.array([1.240,.722,1.]);return np.array([side*.075,q[0],q[1]])*1.2
if __name__=='__main__':
    import peek,time
    out=sys.argv[1];fine=int(sys.argv[2]) if len(sys.argv)>2 else 1;t=time.time();rest(fine);print('rest %.1f s'%(time.time()-t))
    def one(P,view,H,wide,grid=0):
        n=np.cumsum([0]+[len(p[0]) for p in P]);v=np.vstack([p[0] for p in P]).astype(np.float32);f=np.vstack([p[1]+k for p,k in zip(P,n)]).astype(np.int32);col=np.vstack([np.tile({'horse':[1,1,1],'mane':[.92,.78,.58],'eye':[.75,.72,.70],'strap':[.80,.50,.42],'bit':[.85,.70,.35]}[p[2]],(len(p[0]),1)) for p in P]).astype(np.float32);return peek.shoot(v,f,view,H,col,None,grid,wide)
    A=steed(neck=(0,0),nod=0,tail=(0,0,0),scale=1.);print(sum(len(p[1]) for p in A),'triangles',len(A),'parts')
    B=steed(neck=(-.05,-.15),nod=-.45,pitch=.16,legs=((.62,-1.0,-.4,-.3),(.72,-1.25,-.35,-.2),(-.45,.1,.5,.2),(.30,-1.0,-.5,-.3)),tail=(-.55,-.35,-.15),scale=1.)
    G=one(A,(-90,.625,1.40,.055,0),900,1.2)
    peek.sheet([one(A,(-90,0,.86,.86,0),900,1.2),one(B,(-90,.02,.86,.86,0),900,1.2),one(A,(-90,.64,1.38,.24,0),900,1.2,.05),one(A,(-50,.36,1.38,.24,8),900,1.2),G,one(A,(-35,.33,1.40,.075,0),900,1.2)],2,out)
