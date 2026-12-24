"""Small things made all round, for shelves, stalls, doors, roofs and ships: terracottas, bronzes, herms, roof tiles, masks.
The same posed bodies and cloth as on the slabs, filled to one lump as a mould-made figure is, softened, thinned and
coloured point by point. Which type each follows and how sure it is: src/data/small-types.js.
Usage: python3.11 small.py [--look] [NAME ...]   writes assets/reliefs/small.bin (one file, unpacked thing by thing)"""
import sys,os,json,zlib,struct,hashlib,inspect,pickle,numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.spatial import cKDTree
import native as N,shapes as S,body as B,people as P,troupe as T,cast as K,meshcode as M
from troupe import V,fig,things,unit
from carve import INK,lin,srgb,fbm
m,f='m','f'
hexc=lambda k:lin(np.array([k>>16,k>>8&255,k&255])/255)
# --- one lump out of many skins ----------------------------------------------------------------------
def rays(n=44):
    i=np.arange(n)+.5;y=1-2*i/n;a=np.pi*(1+5**.5)*i;r=np.sqrt(1-y*y);d=np.column_stack([r*np.cos(a),y,r*np.sin(a)]);return np.vstack([np.eye(3),-np.eye(3),d])
def skull(p):
    """The casts are open behind and below: a skull, a jaw and a neck inside keep the air out. Placed by the head's own measure."""
    C=p['canon'].astype(float);n=min(len(C),60000);i=np.linspace(0,len(C)-1,n).astype(int);A=np.column_stack([C[i],np.ones(n)]);M=np.linalg.lstsq(A,p['v'][i],rcond=None)[0];o=[]
    for c,r in(((0,.10,-.06),(.305,.35,.40)),((0,-.16,.10),(.215,.29,.245))):v,t=S.ball(c,r,28);o.append((v,t))
    o.append(S.rod((0,-.60,-.10),(0,-.10,-.05),.185));k=np.linalg.det(M[:3])<0
    return [{**P.part(np.column_stack([v,np.ones(len(v))])@M,t[:,::-1] if k else t,'head',p.get('c'),0.,head=p['head'],canon=v.astype(np.float32)),'inner':True} for v,t in o]
class Lump:
    """What can be seen from no side at all is stone. Each side is a picture of depths; a point before the first skin on one of them is air."""
    def __init__(s,parts,cell,fill=1.,soft=.75):
        parts=parts+[q for p in parts if p['mat']=='head' and p.get('head') and not p.get('hollow') for q in skull(p)]
        s.parts=parts;s.cell=cell;s.v=np.vstack([p['v'] for p in parts]).astype(np.float64);o=np.cumsum([0]+[len(p['v']) for p in parts]);s.t=np.vstack([p['t']+a for p,a in zip(parts,o)]);s.of=np.concatenate([np.full(len(p['t']),i) for i,p in enumerate(parts)])
        s.D=rays();s.views=[];px=cell*.5
        for d in s.D:
            M=S.basis(d);x=s.v@M[:,0];y=s.v@M[:,2];z=s.v@d;lo=np.array([x.min(),y.min()])-3*px;W,H=int((x.max()-lo[0])/px)+4,int((y.max()-lo[1])/px)+4
            Z,k,_,_=N.raster(np.column_stack([(x-lo[0])/px,(y-lo[1])/px,z]),s.t,W,H,cull=False);s.views.append((M[:,0],M[:,2],d,lo,px,Z,k))
        tau=cell*.8*fill;s.lo=s.v.min(0)-4*cell;n=np.ceil((s.v.max(0)-s.lo)/cell).astype(int)+5;ax=[s.lo[i]+cell*np.arange(n[i]) for i in range(3)];F=np.full(n,1.5,np.float32)
        for a,b,d,lo,px,Z,_ in s.views:
            u=(ax[0][:,None,None]*a[0]+ax[1][None,:,None]*a[1]+ax[2][None,None,:]*a[2]-lo[0])/px;w=(ax[0][:,None,None]*b[0]+ax[1][None,:,None]*b[1]+ax[2][None,None,:]*b[2]-lo[1])/px;h=ax[0][:,None,None]*d[0]+ax[1][None,:,None]*d[1]+ax[2][None,None,:]*d[2]
            i=np.rint(u).astype(np.int32);j=np.rint(w).astype(np.int32);ok=(i>=0)&(j>=0)&(i<Z.shape[1])&(j<Z.shape[0]);q=np.full(h.shape,-9.,np.float32);q[ok]=Z[j[ok],i[ok]];np.minimum(F,np.clip((q+tau-h)/cell,-1.5,1.5).astype(np.float32),out=F)
        F=F/3+.5;s.F=gaussian_filter(F,soft);g=gaussian_filter(F,soft+.5);s.G=[np.gradient(g,axis=i) for i in range(3)];s.W=gaussian_filter(F,3.2)
    def bend(s,p):
        """How much a place stands out (1) or lies in a hollow (-1): where paint is rubbed off, and where it stays."""
        return np.clip((.5-map_coordinates(s.W,((p-s.lo)/s.cell).T,order=1,mode='nearest'))/.17,-1,1)
    def slope(s,p):
        q=((p-s.lo)/s.cell).T;n=-np.stack([map_coordinates(g,q,order=1,mode='nearest') for g in s.G],-1);return n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-9)
    def skin(s,cut=None):
        """cut(x,y,z)>0 is taken away."""
        G=s.F
        if cut is not None:
            n=G.shape;x=s.lo[0]+s.cell*np.arange(n[0])[:,None,None];y=s.lo[1]+s.cell*np.arange(n[1])[None,:,None];z=s.lo[2]+s.cell*np.arange(n[2])[None,None,:];G=np.minimum(G,np.clip(.5-cut(x,y,z)/s.cell*.5,0,1)+0*G)
        v,t=nets(G,.5);return v*s.cell+s.lo,t
    def seen(s,p,n):
        """At points p with normals n: which triangle lies there, and how open the place is."""
        best=np.full(len(p),-9.);tri=np.full(len(p),-1);light=np.zeros(len(p));full=np.zeros(len(p));q=p+n*s.cell*1.6
        for a,b,d,lo,px,Z,I in s.views:
            c=n@d;i=np.clip(np.rint((p@a-lo[0])/px).astype(int),0,Z.shape[1]-1);j=np.clip(np.rint((p@b-lo[1])/px).astype(int),0,Z.shape[0]-1);k=I[j,i];near=abs(p@d-Z[j,i])<s.cell*2.4;g=(c>best)&(k>=0)&near;best[g]=c[g];tri[g]=k[g]
            i=np.clip(np.rint((q@a-lo[0])/px).astype(int),0,Z.shape[1]-1);j=np.clip(np.rint((q@b-lo[1])/px).astype(int),0,Z.shape[0]-1);w=np.clip(c,0,1)*(1+.6*np.clip(d[1],-.8,1));light+=w*(q@d>Z[j,i]-s.cell*.2);full+=w
        return tri,light/full.clip(1e-6)
def nets(F,iso):
    """A net of quads round everything above iso (surface nets); corners in grid steps."""
    S_=F>iso;n=np.array(F.shape)-1;C=np.zeros(n,np.int8);cor=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]
    for i,j,k in cor:C+=S_[i:n[0]+i,j:n[1]+j,k:n[2]+k]
    act=np.argwhere((C>0)&(C<8));idx=np.full(n,-1,np.int64);idx[tuple(act.T)]=np.arange(len(act));acc=np.zeros((len(act),3));cnt=np.zeros(len(act))
    for ax in range(3):
        for a in(0,1):
            for b in(0,1):
                o=np.zeros(3,int);o[(ax+1)%3]=a;o[(ax+2)%3]=b;e=np.zeros(3,int);e[ax]=1;p=act+o;fa=F[tuple(p.T)];fb=F[tuple((p+e).T)];k=(fa>iso)!=(fb>iso);t=(iso-fa[k])/(fb[k]-fa[k]);acc[k]+=o+e*t[:,None];cnt[k]+=1
    v=act+acc/cnt[:,None];q=[]
    for ax in range(3):
        u,w=(ax+1)%3,(ax+2)%3;e=np.zeros(3,int);e[ax]=1;a=S_[tuple(slice(0,F.shape[i]-(i==ax)) for i in range(3))];b=S_[tuple(slice(1 if i==ax else 0,None) for i in range(3))];p=np.argwhere(a!=b);p=p[(p[:,u]>0)&(p[:,w]>0)&(p[:,u]<n[u])&(p[:,w]<n[w])];up=a[tuple(p.T)]
        g=lambda x,y:idx[tuple((p-np.eye(3,dtype=int)[u]*x-np.eye(3,dtype=int)[w]*y).T)];r=np.stack([g(1,1),g(0,1),g(0,0),g(1,0)],-1);r[~up]=r[~up][:,::-1];q.append(r)
    q=np.concatenate(q);q=q[(q>=0).all(1)];return v,np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]).astype(np.int32)
def whole(v,t,least=.03):
    """Without crumbs that hang in the air."""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    _,l=connected_components(coo_matrix((np.ones(2*len(t)),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(len(v),len(v))),False);c=np.bincount(l[t[:,0]]);t=t[c[l[t[:,0]]]>least*len(t)];u,i=np.unique(t,return_inverse=True);return v[u],i.reshape(-1,3).astype(np.int32)
def normals(v,t):
    c=v[t];e=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);n=np.zeros_like(v)
    for x in range(3):np.add.at(n,t[:,x],e)
    return n/np.linalg.norm(n,axis=1,keepdims=True).clip(1e-12)
# --- colour ------------------------------------------------------------------------------------------
CLAY=hexc(0xb5714a);SLIP=hexc(0xe6dac4);BRONZE=hexc(0x7a5a30);GOLD=hexc(0xc99a3e);STONE=np.array([.8148,.7454,.6239]);WOOD=hexc(0x8a5f38)
def tint(L,p,n,tri,ao,kind,paint,seed,deep=None):
    """The colour a thing was given. How it flaked, wore and tarnished is left to the shader (src/sculpt/small-things.js),
    which can draw finer than the corners stand. Bronze and gold keep the metal; stone takes its colours thin."""
    of=np.where(tri>=0,L.of[tri],-1);c=np.empty((len(p),3));c[:]=dict(clay=SLIP,bronze=BRONZE,gold=GOLD,stone=STONE,wood=WOOD)[kind]
    if kind in('bronze','gold'):return c
    deep=deep or {'clay':.86,'stone':.40,'wood':.90}[kind]
    for i,q in enumerate(L.parts):
        k=of==i
        if not k.any():continue
        ink=paint.get(q['mat'],q.get('c') if q.get('c') in INK else None);ink=ink if ink is not None else DEFAULT.get(q['mat'])
        if q['mat']=='head':
            tr=tri[k]-np.searchsorted(L.of,i);C=q['canon'][q['t'][tr]].mean(1);bearded=q['head'] in P.BEARD
            hair=(C[:,1]>.20+.10*np.clip(abs(C[:,0])*3,0,1))|(C[:,2]<.02)|(abs(C[:,0])>.36)|((C[:,1]<-.22)&(C[:,2]<.42)&bearded)|((C[:,1]<-.33)&bearded)|bool(q.get('inner'))
            col=np.where(hair[:,None],hexc(INK[paint.get('hair','hair')]),hexc(INK[paint.get('skin','woman')]));lips=(abs(C[:,0])<.085)&(abs(C[:,1]+.20)<.030)&(C[:,2]>.30);col[lips&~hair]=hexc(INK['madder'])
            # Eyes and brows as the painter dabbed them on, softer than the corners stand.
            ax=abs(C[:,0]);eye=np.exp(-(((ax-.137)/.060)**2+((C[:,1]-.016)/.030)**2)**1.4);brow=np.exp(-(((ax-.135)/.095)**2+((C[:,1]-.092)/.020)**2)**1.4);mark=(np.maximum(.86*eye,.62*brow)*(C[:,2]>.20)*(not q.get('inner'))*(kind!='stone'))[:,None];col=col*(1-mark)+hexc(0x2e211a)*mark
        elif ink is None:continue
        else:col=np.broadcast_to(hexc(INK[ink]),(k.sum(),3))
        c[k]=c[k]*(1-deep)+col*deep
    return c
DEFAULT=dict(skin='woman',cloth1='rose',cloth2='sky',belt='red',wood='brown',bronze='yellow',gold='yellow',leaf='olive',leather='brown',wicker='ochre',cushion='red',shield='white',horse='chestnut',mane='dark',dog='white',bird='white',pelt='ochre',plume='sky',scales='green',gorgon='ochre',snake='green',linen='white',swathe='white',stone=None,crag=None,mattress='red',food='ochre',hull='brown',lion='ochre',horn='brown',flame='cinnabar',base=None)
# --- the things ----------------------------------------------------------------------------------------
who=K.who
def base(parts,h=.05,pad=.035,round_=False,mat='base',least=.0):
    """A plate under the feet: what makes the thing stand, and closes it below."""
    v=np.vstack([p['v'] for p in parts]);low=v[v[:,1]<v[:,1].min()+.16];lo,hi=low.min(0)-pad,low.max(0)+pad;c=(lo+hi)/2;r=np.maximum((hi-lo)/2,least);y=v[:,1].min()
    g=S.lathe([(1e-3,-h),(1,-h),(1,.012),(.97,.018),(1e-3,.018)],n=48) if round_ else S.box((0,0,0),(1,1,1),bevel=.03);w=g[0]*([r[0],1,r[2]] if round_ else [r[0],h/2+.009,r[2]])+[c[0],y+(0 if round_ else -h/2+.009),c[2]];return parts+[P.part(w,g[1],mat)]
def seat(name,what='throne',**k):return who(name)+things(lambda t:getattr(T,what)(t,**k))
def on_head(p,prof,mat='wicker',lift=.40,c='ochre'):T._hat(p,prof,mat,lift,-4)
JAR=[(1e-3,0),(.17,.0),(.18,.04),(.34,.30),(.40,.58),(.33,.82),(.17,.96),(.15,1.10),(.24,1.20),(.23,1.23),(1e-3,1.15)]
def figure(key,**k):return P.cached('small '+key+repr(sorted((a,b) for a,b in k.items() if a!='also'))+(inspect.getsource(k['also']) if callable(k.get('also')) else ''),lambda:fig(**k))
short=dict(hem=.62,width=1.55);fat=dict(weight=1.,muscle=.35)
COMIC=dict(sex=m,head='silen',body=fat,dress=[('tunic',dict(hem=.60,width=1.75,blouse=.12))])
def mask_on(p):   # the wide mouth and round eyes of comedy: a silen's face, broad and short, a size too large
    q,t=P.head('silen',wide=1.20,tall=.95);c,h=P.head_frame(p.f);R=p.f.R['head'];p.headR,p.headH=R,h*1.12;p.headC=p.f.at['head']+R@(c-p.f.head['head']);p.parts=[x for x in p.parts if x['mat']!='head'];p.parts.append(P.part(p.headC+(q*p.headH)@R.T,t,'head',None,0.,head='silen',canon=q.astype(np.float32)))
def protome(name,cut=.93,**k):
    ps=[dict(q) for q in name];return ps
def ears(p):T.horns(p)
def kriophoros():
    p=who('boy_lead');v=np.vstack([q['v'] for q in p]);return p
def shaft(w,d,h,y=0,z=0,mat='stone'):return P.part(*S.box((0,y+h/2,z),(w/2,h/2,d/2),bevel=.05),mat)
def bust(name,shift,sc=1.,fold='chiton'):   # head and shoulders of a figure, to stand on a shaft
    q=[p for p in who(name) if p['mat'] in('head','skin','cloth1','cloth2','gold','leaf')];return q
def statue_herm():
    """The head on the street herms as the statues made it (assets/sculpture/herm.bin): here it is struck, mended or worn down."""
    b=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/sculpture/herm.bin'),'rb').read();n=struct.unpack('<I',b[4:8])[0];l=json.loads(b[8:8+n])['levels'][0];at=8+n;q=np.frombuffer(b,'<u2',l['verts']*4,at).reshape(-1,4)[:,:3].astype(float)/65535;at+=l['verts']*16
    v=np.array(l['lo'])+(np.array(l['hi'])-l['lo'])*q;return v,np.frombuffer(b,'<u2',l['index'],at).reshape(-1,3).astype(np.int32)
def hacked(x,y,z,at=(-.035,.165,.045)):
    """How far a point lies outside the face as the blows of 415 left it: a dished break, each blow a shallow facet of its own."""
    x,y,z=x-at[0],y-at[1],z-at[2];rnd=np.random.default_rng(415);n=26;c=np.column_stack([rnd.uniform(-.09,.09,n),rnd.uniform(-.17,.10,n)]);tilt=rnd.uniform(-.30,.30,(n,2));deep=rnd.uniform(-.005,.004,n)
    face=np.full(np.broadcast(x,y,z).shape,9.)
    for (a,b),(p,q),d in zip(c,tilt,deep):face=np.minimum(face,.078+d+p*(x-a)+q*(y-b)+7*((x-a)**2+(y-b)**2))
    edge=1-np.maximum(np.abs(x)/.088,np.abs(y+.030)/.128)-.10*np.sin(x*90+y*50)*np.sin(y*70)
    return np.minimum(np.minimum(z-face,.075*edge),z-.030)
def herm_head():
    v,t=statue_herm();return [P.part(v,t,'head',None,0.,head='god',hollow=True,canon=((v-[-.035,.165,.045])/.265).astype(np.float32))]
def hekate():
    """Three maidens back to back round a pillar, in the old manner, as Alkamenes is said to have made her first."""
    one=P.cached('small hekate',lambda:fig(sex=f,head='braids',R=('down',dict(hand=(-.20,.80,.11))),L=('belly',dict(hand=(.10,1.06,.24),grip='cup')),legs='plain',dress=[('peplos',dict(belt=True,overfold=.5,width=2.2,flutes=26))],seed=77,hold=[('torch','R',.40,.62,(0,1,.0))],also=lambda p:(T.hat_polos(p,.30),p.add(S.ball(p.hand('L')[0]+[0,.035,0],(.036,.034,.036),16),'gold'))))
    return [q for a in(0,120,240) for q in P.turned(one,a,1,B.turn([0,1,0],a)@V(0,0,.10))]+[P.part(*S.lathe([(1e-3,0),(.10,0),(.10,1.55),(1e-3,1.55)],n=24),'stone')]
def mirror():
    """A girl in a peplos carries the disc; two winged boys fly beside her (type of about 460 to 430, handed down)."""
    p=P.cached('small mirror girl',lambda:fig(sex=f,head='bun',R=('offer',dict(hand=(-.24,1.06,.30))),L=('down',dict(hand=(.27,.80,.09))),legs='L',dress='peplos',seed=78,hold=[('bird','R',.8,30)]))
    top=max(q['v'][:,1].max() for q in p);o=list(p);o+=things(lambda t:(t.add(S.box((0,top+.05,-.01),(.30,.045,.05),bevel=.3),'bronze'),[t.add(S.ball((x*.30,top+.06,-.01),(.075,.085,.05),20),'bronze') for x in(-1,1)],
        t.add(S.lathe([(1e-3,.022),(.60,.022),(.655,.040),(.69,.022),(.69,-.022),(.655,-.040),(.60,-.018),(1e-3,-.018)],(0,top+.76,-.01),(0,0,1),96),'bronze'),[t.add(S.ball((np.sin(a)*.70,top+.76+np.cos(a)*.70,-.01),(.034,.034,.022),12),'bronze') for a in np.linspace(-2.6,2.6,27)],
        t.add(S.lathe([(1e-3,-.16),(.26,-.16),(.28,-.13),(.20,-.10),(.21,-.05),(.27,-.03),(.26,.012),(1e-3,.012)],(0,0,0),n=48),'bronze'),[t.add(S.sweep(S.curve([(np.sin(a)*.20,-.12,np.cos(a)*.20),(np.sin(a)*.33,-.16,np.cos(a)*.33),(np.sin(a)*.36,-.27,np.cos(a)*.36)],12),[.05,.045,.055],12),'bronze') for a in(np.pi/3,np.pi,5*np.pi/3)]))
    for x in(-1,1):   # the little ones, in short shirts
        e=P.cached(f'small eros {x}',lambda:fig(sex=m,head='short',R='up' if x<0 else 'down',L='down' if x<0 else 'up',legs='walk',dress=[('tunic',dict(hem=.52,width=1.5))],seed=80+x,body=dict(age=.1875),scale_head=.9,also=lambda p:T.wings(p,.60,.60)));o+=P.turned(e,-62*x,.42,(x*.60,top-.36,.03),tilt=0)
    return o
def hydria(anim='siren'):
    """The water jar of bronze with a winged siren under the upright handle and small heads where the others spring."""
    body=T.pot([(1e-3,0),(.105,0),(.112,.012),(.070,.030),(.072,.045),(.140,.12),(.186,.24),(.190,.31),(.165,.375),(.100,.412),(.070,.44),(.066,.49),(.082,.525),(.112,.538),(.110,.550),(.070,.545),(1e-3,.52)]);o=[P.part(*body,'bronze')]
    o+=[P.part(*S.sweep(S.curve([(x*.182,.285,0),(x*.235,.305,0),(x*.245,.345,0),(x*.178,.352,0)],24),[.012,.010,.010,.013],10),'bronze') for x in(-1,1)];o+=[P.part(*S.ball((x*.186,y,0),(.016,.020,.030),14),'bronze') for x in(-1,1) for y in(.284,.352)]
    o.append(P.part(*S.sweep(S.curve([(0,.350,-.178),(0,.44,-.215),(0,.535,-.190),(0,.565,-.130),(0,.548,-.098)],30),[.015,.012,.012,.013,.017],12,.8),'bronze'))
    v,t=P.head('bun');o.append(P.part(v*[.062,.062,-.062]*[1,1,1]+[0,.318,-.188],t[:,::-1],'head',None,0.,head='bun',canon=v.astype(np.float32)))   # her face
    o+=[P.part(*S.sweep(S.curve([(x*.012,.285,-.186),(x*.060,.300,-.182),(x*.090,.335,-.160),(x*.096,.372,-.138)],18),[.012,.022,.018,.004],10,.35),'bronze') for x in(-1,1)];o.append(P.part(*S.lathe([(1e-3,-.004),(.030,-.002),(.034,.004),(1e-3,.010)],(0,.262,-.184),(0,.2,-1),24),'bronze'));return o
def lion_spout():
    """Lion's head of the gutter: blunt muzzle, open mouth, two rows of flame locks (compare the Parthenon's)."""
    L=things(lambda t:T.lion(t));h=V(0,.39,.24);o=[]
    for q in L:
        k=q['v'][q['t']].mean(1);keep=np.linalg.norm((k-h)*[1,1,.9],axis=1)<.235;o.append({**q,'t':q['t'][keep]})
    return [q for q in o if len(q['t'])]+[P.part(*S.lathe([(1e-3,-.03),(.200,-.03),(.200,.0),(1e-3,.0)],h+V(0,-.02,-.10),(0,-.12,1),48),'stone'),P.part(*S.lathe([(.060,0),(.072,.0),(.070,.10),(.056,.10)],h+V(0,-.090,.10),(0,-.45,1),24),'lion')]
def plate(prof,n=60,z=-.02,th=.035):   # an upright shield-shaped plate: half widths by height
    y=np.array([a for a,_ in prof]);w=np.array([b for _,b in prof]);yy=np.linspace(y[0],y[-1],n);ww=np.interp(yy,y,w);v=np.concatenate([np.column_stack([s*ww,yy,np.full(n,z+d)]) for d in(0,th) for s in(-1,1)]);i=np.arange(n-1);q=lambda a,b,c,d:np.concatenate([np.stack([a,b,c],-1),np.stack([a,c,d],-1)])
    A,B_,C,D=i,i+n,i+2*n,i+3*n;t=[q(C,D,D+1,C+1),q(A+1,B_+1,B_,A),q(A,C,C+1,A+1),q(B_+1,D+1,D,B_)];e=[[0,n,3*n],[0,3*n,2*n],[n-1,3*n-1,4*n-1],[n-1,4*n-1,2*n-1]];return v,np.concatenate(t+[np.array(e)])
def leaf_plate(k=9,r=.30,c=V(0,.0,0),wide=1.35,fat=.055,mats=('cloth1','cloth2')):
    o=[]
    for i,a in enumerate(np.linspace(-1.32,1.32,k)):
        d=V(np.sin(a),np.cos(a),0);l=r*(1-.10*abs(a)/1.3);q=S.curve([c+d*r*.18,c+d*l*.55+V(0,0,.020),c+d*l*.88+V(0,0,.016),c+d*l+V(np.sign(a)*.0,0,.028)],18);o.append(P.part(*S.sweep(q,np.interp(np.linspace(0,1,18),[0,.30,.70,.88,1],[.012,fat*.42,fat*.95,fat*.98,fat*.42]),14,.34,up=(0,0,1)),mats[i%2]))
    return o
def antefix(kind):
    if kind=='palmette':
        o=[P.part(*plate([(0,.165),(.12,.165),(.16,.200),(.20,.330),(.28,.345),(.36,.300),(.44,.215),(.50,.110),(.53,.02)]),'plate')]+leaf_plate(9,.345,V(0,.17,.014),fat=.052);o.append(P.part(*S.ball((0,.19,.022),(.045,.050,.026),20),'gold'))
        for x in(-1,1):a=np.linspace(0,4.4*np.pi/2*1.35,60);r=.052*(1-.72*a/a[-1]);o.append(P.part(*S.sweep(np.column_stack([x*(.075+np.sin(a)*r*1.0),.075+np.cos(a)*r*1.0,np.full(60,.022)]),.012,8),'cloth2'));o.append(P.part(*S.sweep(S.curve([(x*.075,.128,.022),(x*.03,.135,.022),(x*.022,.17,.022)],14),.011,8),'cloth2'))
        return o
    if kind=='satyr':
        o=[dict(q,v=q['v']*[1.02,1.0,.72]+[0,-.030,.012]) for q in face('silen')]+[P.part(*plate([(0,.15),(.10,.17),(.22,.215),(.36,.215),(.46,.16),(.52,.06)]),'plate')]
        return o+[dict(q,v=q['v']*[1,1,.8]+[0,0,-.018]) for q in leaf_plate(11,.30,V(0,.235,.0),fat=.040)]
    # The gorgon: round face, wide mouth with tusks and tongue, hair in pearls, small snakes.
    o=[P.part(*S.ball((0,.235,.0),(.172,.176,.078),40),'face'),P.part(*plate([(0,.14),(.08,.165),(.20,.205),(.34,.200),(.44,.135),(.475,.03)]),'plate')]
    o+=[P.part(*S.ball((x*.066,.268,.070),(.030,.027,.018),18),'eye') for x in(-1,1)]+[P.part(*S.ball((x*.066,.268,.087),(.010,.010,.006),12),'black') for x in(-1,1)]
    o+=[P.part(*S.sweep(S.curve([(x*.018,.300,.082),(x*.062,.318,.076),(x*.112,.292,.058)],16),[.006,.012,.005],8),'hairlock') for x in(-1,1)];o+=[P.part(*S.sweep(S.curve([(0,.300,.078),(0,.255,.094),(0,.228,.100)],14),[.014,.018,.026],12,.8),'face')]+[P.part(*S.ball((x*.022,.226,.090),(.016,.013,.013),12),'face') for x in(-1,1)]
    o+=[P.part(*S.sweep(S.curve([(-.098,.200,.056),(-.050,.176,.076),(0,.168,.080),(.050,.176,.076),(.098,.200,.056)],30),[.012,.026,.029,.026,.012],14,.45),'mouth'),P.part(*S.sweep(S.curve([(-.080,.196,.066),(-.045,.181,.084),(0,.177,.089),(.045,.181,.084),(.080,.196,.066)],30),.0085,8),'tusk'),P.part(*S.sweep(S.curve([(-.110,.212,.050),(-.052,.194,.080),(0,.189,.087),(.052,.194,.080),(.110,.212,.050)],30),.0085,8),'lip'),P.part(*S.sweep(S.curve([(-.105,.196,.050),(-.052,.156,.077),(0,.146,.083),(.052,.156,.077),(.105,.196,.050)],30),.0085,8),'lip')]
    o+=[P.part(*S.sweep(S.curve([(0,.170,.088),(0,.135,.096),(0,.098,.076)],16),[.020,.026,.012],12,.45),'tongue')]+[P.part(*S.sweep(S.curve([(x*.052,.160+.0*d,.086),(x*.056,.160+d*.030,.092)],8),[.009,.002],8),'tusk') for x in(-1,1) for d in(-1,1)]
    o+=[P.part(*S.ball((np.sin(a)*.158,.262+np.cos(a)*.142,.036),(.021,.021,.020),12),'hairlock') for a in np.linspace(-1.75,1.75,15)]+[P.part(*S.ball((np.sin(a)*.128,.262+np.cos(a)*.112,.058),(.016,.016,.014),10),'hairlock') for a in np.linspace(-1.35,1.35,13)]
    for i,a in enumerate(np.linspace(-1.5,1.5,8)):
        d=V(np.sin(a),np.cos(a),0);w=V(d[1],-d[0],0)*(1 if i%2 else -1);c=V(0,.255,.022);o.append(P.part(*S.sweep(S.curve([c+d*.15,c+d*.185+w*.022,c+d*.212-w*.014,c+d*.238+w*.010+V(0,0,.014)],20),[.010,.011,.010,.013],10),'snake'))
    return o
def face(kind,tilt=0):
    """A mask's face, built up as the modeller does it: brow, cheeks, nose, lips, then hair in strands. About .40 high, middle at y .24."""
    o=[];put=lambda q,mat:o.append(P.part(*q,mat));S2=lambda pts,r,mat,flat=1.,n=22,seg=12:put(S.sweep(S.curve([V(*p) for p in pts],n),np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r),seg,flat),mat)
    old,silen,girl=kind=='old',kind=='silen',kind=='girl';put(S.ball((0,.245,-.035),(.136 if girl else .150,.185,.115 if girl else .122),56),'face');put(S.ball((0,.330 if not old else .345,-.045),(.134,.112,.118),44),'face')
    for x in(-1,1):   # cheeks, brows, lids
        put(S.ball((x*(.062 if girl else .078),.205,.048),(.042 if girl else .050,.044 if girl else .040,.032 if girl else .040),26),'face')
        if girl:S2([(x*.020,.300,.074),(x*.058,.312,.066),(x*.102,.296,.036)],[.006,.011,.005],'face',.7);S2([(x*.018,.306,.079),(x*.058,.319,.070),(x*.104,.301,.037)],[.003,.0050,.003],'hairlock')
        elif old:S2([(x*.018,.285+.012*(x>0),.090),(x*.060,.330+.022*(x>0),.082),(x*.118,.292+.010*(x>0),.036)],[.013,.024,.010],'face',.85);S2([(x*.020,.292+.012*(x>0),.103),(x*.062,.338+.022*(x>0),.097),(x*.122,.298+.010*(x>0),.046)],[.006,.0115,.005],'hairlock',.8)
        else:S2([(x*.014,.292,.094),(x*.060,.318,.090),(x*.118,.286,.040)],[.016,.027,.011],'face',.85);S2([(x*.018,.302,.109),(x*.062,.330,.103),(x*.120,.293,.050)],[.006,.0120,.005],'hairlock',.8)
        e=(x*(.052 if girl else .058),.272 if girl else .270,.062 if girl else .066);put(S.ball(e,(.025,.0165 if girl else .020,.018),24),'eye');put(S.ball((e[0],e[1],e[2]+.0165),(.0085,.0085,.0050),14),'black')
        S2([(e[0]-.028,e[1]-.002,e[2]+.004),(e[0],e[1]+(.020 if girl else .024),e[2]+.013),(e[0]+.028,e[1]-.002,e[2]+.004)],[.003,.0052,.003],'face');S2([(e[0]-.027,e[1]-.002,e[2]+.004),(e[0],e[1]-(.017 if girl else .021),e[2]+.013),(e[0]+.027,e[1]-.002,e[2]+.004)],[.003,.0046,.003],'face')
    if girl:S2([(0,.300,.070),(0,.262,.090),(0,.228,.104)],[.010,.0125,.017],'face',.9);[put(S.ball((x*.013,.224,.094),(.010,.009,.010),12),'face') for x in(-1,1)]
    else:S2([(0,.296,.088),(0,.262,.104 if old else .094),(0,.232,.126 if old else .116)],[.014,.017,.024],'face',.95);[put(S.ball((x*.023,.226,.104),(.018,.014,.015),14),'face') for x in(-1,1)]
    # The mouth: a wide funnel for the old man, open for the silen, just parted for the girl.
    w,h,y,z,r=(.034,.015,.166,.076,.0075) if girl else (.074,.040,.150,.070,.0150) if old else (.058,.030,.152,.074,.0130);a=np.linspace(0,2*np.pi,49);ring=np.column_stack([np.cos(a)*w,y+np.sin(a)*h+(.012 if girl else .016)*(np.cos(a)**2-.5)*(0 if girl else -1),z+.022-.55*(np.cos(a)*w)**2/.05]);put(S.sweep(ring,r,12),'mouth')
    if girl:put(S.ball((0,.118,.026),(.062,.040,.046),28),'face')
    # Hair and beard, strand by strand.
    if girl:
        for x in(-1,1):
            for i in range(7):k=i/6;S2([(x*.004,.392-.012*k,.052-.050*k),(x*(.060+.030*k),.372-.014*k,.050-.052*k),(x*(.112+.026*k),.318-.030*k,.016-.030*k),(x*(.128+.020*k),.235,-.010-.030*k),(x*(.120+.018*k),.140-.020*k,-.008-.030*k),(x*(.124+.014*k),.075+.02*k,-.006-.03*k)],[.012,.016,.018,.017,.015,.007],'hairlock',.8,30,10)
        put(S.ball((0,.352,-.066),(.146,.104,.128),36),'hairlock');S2([(-.118,.360,.012),(-.062,.402,.036),(0,.412,.044),(.062,.402,.036),(.118,.360,.012)],[.008,.012,.014,.012,.008],'gold',.6)
    else:
        n=17 if old else 19
        for i,b in enumerate(np.linspace(-1.28,1.28,n)):   # beard: a wedge of waved locks
            q=abs(b)/1.28;x0,y0=np.sin(b)*.120,.150-.052*np.cos(b);l=(.125 if old else .135)*(1-.42*q);wv=.010*(1 if i%2 else -1);S2([(x0,y0+.020,.070-.075*q),(x0*1.02+wv,y0-l*.35,.074-.078*q),(x0*.94-wv,y0-l*.70,.060-.070*q),(x0*.80,y0-l,.046-.060*q)],[.014,.0165,.0135,.004],'hairlock',.75)
        for x in(-1,1):S2([(x*.004,.200,.112),(x*.044,.192,.104),(x*.088,.160,.070),(x*.098,.118,.052)],[.008,.0125,.011,.004],'hairlock',.75)
        for x in(-1,1):   # what is left of the hair, over the ears
            for i in range(6):S2([(x*(.126+.004*i),.330-.022*i,-.010-.012*i),(x*(.156+.002*i),.306-.024*i,-.004-.012*i),(x*(.150),.268-.026*i,.004-.012*i)],[.010,.016,.005],'hairlock',.8,14)
        if silen:
            for x in(-1,1):S2([(x*.135,.290,-.010),(x*.190,.330,.012),(x*.232,.392,.004)],[.016,.036,.004],'face',.40,18)
            for i,b in enumerate(np.linspace(-1.30,1.30,11)):   # a wreath of ivy
                c=V(np.sin(b)*.148,.330+.085*np.cos(b),.020+.030*np.cos(b));d=V(np.sin(b),np.cos(b),.35);S2([c-d*.030,c,c+d*.050],[.006,.024,.004],'leaf',.35,12)
            [put(S.ball((x*.018,.424+.012*abs(x),.062),(.013,.013,.013),12),'berry') for x in(-1,0,1)]
    return o
def mask(kind):return face(kind)
def open_mask(kind):
    """What the actor looks and speaks through."""
    w,h,y,z=dict(girl=(.029,.0095,.1665,.09),old=(.062,.028,.148,.08),silen=(.046,.019,.152,.09))[kind];e=.052 if kind=='girl' else .058
    def cut(x,yy,zz):
        m=(1-np.sqrt((x/w)**2+((yy-y)/h)**2))*h;m=np.minimum(m,zz-.0);p=np.maximum(.0075-np.sqrt((x-e)**2+(yy-(.272 if kind=='girl' else .270))**2),.0075-np.sqrt((x+e)**2+(yy-(.272 if kind=='girl' else .270))**2));back=(1-np.sqrt((x/.118)**2+((yy-.255)/.150)**2+((zz+.075)/.100)**2))*.10
        return np.maximum(np.maximum(m,np.maximum(p,back)),-.075-zz)
    return cut
def mould():
    """Half a mould: a thick block of clay with a gorgon for the edge of a roof pressed into it, left for right as moulds are."""
    return antefix('gorgon')
def stern():
    """The fan of the stern (aphlaston): boards that spring from the keel, curl inwards and end in one line, a round shield tied on."""
    o=[]
    for i in range(5):
        k=i/4;q=S.curve([(0,0,.0-.05*i),(0,.38,-.16-.10*i),(0,.88,-.14-.115*i),(0,1.36+.02*i,.16-.115*i),(0,1.58+.05*i,.60-.10*i),(0,1.50+.10*i,.96-.08*i)],60);o.append(P.part(*S.sweep(q,np.interp(np.linspace(0,1,60),[0,.5,.85,1],[.060,.050,.036,.012]),12,.6,up=(1,0,0)),'wood'))
    o.append(P.part(*S.shield((0,.80,-.52),(0,.10,-1),.30),'bronze'));o.append(P.part(*S.rod((0,.52,-.10),(0,.78,-.50),.03),'wood'));return o
def eye():
    """Marble eye of a warship: a disc, iris and pupil painted and set off by fine grooves (sets found in the shipsheds at Zea)."""
    d=lambda *p:S.lathe(list(p),(0,0,0),(0,0,1),72)
    return [P.part(*d((.098,.012),(.104,.028),(.20,.026),(.215,.016),(.215,-.02),(1e-3,-.02),(1e-3,.0)),'white'),P.part(*d((.048,.012),(.052,.031),(.090,.030),(.096,.012)),'iris'),P.part(*d((1e-3,.036),(.040,.034),(.045,.012),(1e-3,.0)),'black')]
def tortoise(t):
    t.add(S.ball((0,.115,0),(.150,.105,.190),30),'shell',c='brown');t.add(S.ball((0,.080,0),(.158,.040,.200),30),'skin2',c='ochre');t.add(S.ball((0,.115,.235),(.042,.040,.056),16),'skin2',c='ochre');t.add(S.rod((0,.09,.16),(0,.11,.22),.034),'skin2',c='ochre');[t.add(S.ball((x*.125,.036,z),(.040,.038,.056),14),'skin2',c='ochre') for x in(-1,1) for z in(-.12,.13)]
    [t.add(S.sweep(np.array([(np.cos(a)*r*.150,.115+.108*np.sqrt(max(0,1-r*r)),np.sin(a)*r*.190) for a in np.linspace(0,2*np.pi,25)]),.006,6),'hairlock',c='dark') for r in(.45,.80)]
def toy_horse(t):
    [t.parts.append(q) for q in P.turned(T.horse(neck=(.10,.05),nod=-.2,legs=((0,0,0,0),)*4),0,1,(0,.16,0))];t.add(S.box((0,.13,0),(.20,.030,.62),bevel=.1),'wood');[t.add(S.rod((-.27,.13,z),(.27,.13,z),.022),'wood') for z in(-.42,.42)];[t.add(S.lathe([(1e-3,-.03),(.13,-.03),(.13,.03),(1e-3,.03)],(x*.26,.13,z),(1,0,0),30),'wheel',c='red') for x in(-1,1) for z in(-.42,.42)]
def porter(p):mask_on(p);T._hat(p,[(1e-3,0),(.40,.0),(.62,.30),(.66,.42),(.60,.44),(1e-3,.36)],'wicker',.34,-2)
def comic_club(p):mask_on(p);p.add(S.sweep(np.linspace(p.hand('R')[0]-[0,.0,0],p.hand('R')[0]+[-.05,-.66,.10],20),[.022,.026,.040,.055,.040],14),'wood')
def jar_on_head(p):T._hat(p,np.array(JAR)*[1.0,.95],'jar',.46,-2)
def ram_on(p):
    a=p.f.at;c=(a['upperarm01.L']+a['upperarm01.R'])/2 if 'upperarm01.L' in a else a['spine01']+[0,.16,0];b=S.beast('sheep_alert');R=B.turn([0,1,0],90)
    for v,t in b:p.add(((v*[1,.92,1])@R.T*.60+c+V(0,-.10,-.13),t),'dog')
def dough(t):
    t.add(S.box((0,.52,.44),(.30,.035,.20),bevel=.2),'wood');[t.add(S.box((x*.24,.26,.44+z),(.028,.26,.028)),'wood') for x in(-1,1) for z in(-.14,.14)];t.add(S.ball((0,.585,.44),(.17,.060,.10),22),'food',c='cream')
A=lambda name,mat='clayskin',**k:T.beast(name,mat,**k)
def cock(t):
    """A cock on two stout legs, comb and wattles, tail in an arch: a lover's gift and a child's toy."""
    B_=lambda c,r,mat='bird',n=26:t.add(S.ball(V(*c),r,n),mat);W=lambda pts,r,mat='bird',flat=1.,n=22:t.add(S.sweep(S.curve([V(*p) for p in pts],n),np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r),14,flat),mat)
    B_((0,.40,0),(.150,.150,.215));W([(0,.42,.12),(0,.56,.205),(0,.70,.225),(0,.775,.235)],[.120,.090,.062,.056]);B_((0,.790,.245),(.052,.056,.064));W([(0,.785,.290),(0,.778,.335),(0,.760,.352)],[.024,.018,.005],'horn')
    for i,z in enumerate((.300,.268,.232,.196)):W([(0,.830,z),(0,.885+.012*(i in(1,2)),z-.006)],[.018,.008],'comb',.55,10)
    for x in(-1,1):W([(x*.016,.758,.292),(x*.020,.706,.288)],[.012,.017],'comb',.6,10);W([(x*.120,.47,.10),(x*.160,.42,-.03),(x*.130,.36,-.21)],[.040,.075,.012],'wing',.45);W([(x*.066,.30,.02),(x*.070,.17,.03),(x*.066,.03,.02)],[.052,.026,.024],'horn');[W([(x*.066,.026,.02),(x*.066+q*.040,.014,.095-abs(q)*.02)],[.020,.010],'horn',1,8) for q in(-1,0,1)]
    for i,(a,l) in enumerate(((.20,.36),(.55,.42),(.90,.44),(1.25,.40),(1.62,.30))):W([(0,.45,-.15),(.012*(i%2*2-1),.45+l*.62*np.sin(a)+.05,-.15-l*.55*np.cos(a*.75)-.05),(.016*(i%2*2-1),.45+l*.80*np.sin(a)-.06,-.15-l*1.02*np.cos(a*.72)-.10)],[.050,.052,.012],'wing' if i%2 else 'tailf',.40)
def dove(t):
    """A dove on a low cone, its wings laid close: gift to Aphrodite and to Demeter."""
    W=lambda pts,r,mat='bird',flat=1.,n=26:t.add(S.sweep(S.curve([V(*p) for p in pts],n),np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r),16,flat),mat)
    t.add(S.lathe([(1e-3,0),(.15,0),(.145,.035),(.085,.10),(.070,.20),(1e-3,.22)],(0,0,0),n=40),'base');t.add(S.ball(V(0,.335,0),(.140,.135,.215),30),'bird');W([(0,.36,.12),(0,.47,.190),(0,.555,.205)],[.105,.070,.056]);t.add(S.ball(V(0,.580,.215),(.054,.054,.062),22),'bird');W([(0,.578,.262),(0,.565,.305)],[.018,.005],'horn',1,10)
    W([(0,.33,-.14),(0,.335,-.30),(0,.325,-.44)],[.085,.080,.070],'wing',.34)
    for x in(-1,1):W([(x*.105,.40,.12),(x*.150,.385,-.02),(x*.115,.360,-.22),(x*.055,.350,-.36)],[.030,.070,.062,.012],'wing',.40);t.add(S.ball(V(x*.044,.590,.236),(.010,.010,.010),10),'black')
NYM=dict(skin='woman',hair='hair')
def owned(f_,**k):return dict(make=f_,**k)
def solid_throne(t,w=.30,h=.52,back=1.30):
    """The seat of a mould-made goddess: one closed block with a high back and two ears."""
    t.add(S.box((0,h/2,-.10),(w,h/2,.27),bevel=.05),'wood');t.add(S.box((0,back/2,-.36),(w,back/2,.045),bevel=.2),'wood');[t.add(S.box((x*w*.93,h+.12,-.12),(.035,.13,.24),bevel=.3),'wood') for x in(-1,1)];[t.add(S.ball((x*w*.98,back-.05,-.34),(.075,.085,.055),20),'wood') for x in(-1,1)];t.add(S.box((0,.06,.36),(w*.92,.06,.17),bevel=.1),'wood')
def without(parts,*mats):return [p for p in parts if p['mat'] not in mats]
def nike():return figure('nike whole',sex=f,head='bun',R=('offer',dict(hand=(-.20,1.12,.40))),L=('down',dict(hand=(.28,.92,.14))),legs='walk',dress='peplos_open',neck=(8,0,0),seed=96,body=dict(weight=.45),also=lambda p:(T.wings(p,.62,.42,aft=-.46),T.hat_basket(p) if 0 else None,p.add(S.lathe([(.052,-.008),(.066,-.008),(.066,.008),(.052,.008)],p.hand('R')[0]+[0,.02,.05],(0,.9,.4),30),'gold')))
THINGS={
 # terracottas: gifts, toys, keepsakes
 'tc-goddess':owned(lambda:base(figure('goddess sits',sex=f,head='braids',R=('seat_offer',dict(hand=(-.13,.79,.36),fingers=(.1,-.2,1),palm=(0,-1,0),grip='relaxed')),L=('breast',dict(hand=(-.01,1.12,.22),elbow=(.7,-.8,.1))),legs='sit',dress='lap_woman',neck=(0,0,0),body=dict(weight=.6),seed=95,also=lambda p:(T.hat_polos(p,.24),p.add(S.ball(p.hand('L')[0]+[-.02,.03,.03],.038,16),'food')))+things(solid_throne)),tall=.165,paint=dict(cloth1='white',cloth2='madder',wood='ochre',gold='sky',food='red')),
 'tc-mother':owned(lambda:base(who('mother')+things(solid_throne)),tall=.155,paint=dict(cloth1='white',cloth2='sky',wood='red')),
 'tc-kore':owned(lambda:base(figure('kore',sex=f,head='braids',R=('breast',dict(hand=(-.02,1.20,.20))),L=('down',dict(hand=(.25,.82,.12))),legs='plain',dress='peplos_open',seed=81,also=lambda p:(T.hat_polos(p,.24),p.add(S.ball(p.hand('R')[0]+[.01,.02,.03],.034,16),'food')))),tall=.205,paint=dict(cloth1='red',gold='white')),
 'tc-hydria':owned(lambda:base(figure('hydriaphoros',sex=f,head='bun',R=('up',dict(hand=(-.21,1.80,.06),elbow=(-1,-.1,.3))),L=('down',dict(hand=(.26,.80,.10))),legs='R',dress='peplos_open',seed=82,also=jar_on_head)),tall=.215,paint=dict(cloth1='white',jar='ochre')),
 'tc-dancer':owned(lambda:base(who('maenad_b'),round_=True),tall=.175,paint=dict(cloth1='rose')),
 'tc-cloaked':owned(lambda:base(who('basile')),tall=.190,paint=dict(cloth1='white',cloth2='rose')),
 'tc-lady-box':owned(lambda:base(who('woman_box')),tall=.185,paint=dict(cloth1='sky')),
 'tc-nurse':owned(lambda:base(figure('nurse',sex=f,head='mourner',R=('belly',dict(hand=(-.02,1.08,.32))),L=('belly',dict(hand=(.12,1.02,.32))),legs='plain',dress='chiton',neck=(22,0,0),chest=(12,0,0),body=dict(age=.85,weight=.95,muscle=.4),seed=83,also=lambda p:T.swaddled(p,V(.03,1.14,.27),(.9,.35,.05),'swathe'))),tall=.125,paint=dict(cloth1='ochre',swathe='white')),
 'tc-slave':owned(lambda:base(P.turned(figure('comic slave',**{**COMIC,'legs':'sit_low'},R='seat_chin',L='lap',neck=(6,0,8),chest=(14,0,0),seed=84,also=mask_on),0,1,(0,0,0))+things(lambda t:t.add(S.box((0,.25,-.10),(.26,.25,.20),bevel=.05),'stone'))),tall=.105,paint=dict(skin='man',cloth1='yellow',hair='dark',stone='white')),
 'tc-porter':owned(lambda:base(figure('comic porter',**COMIC,R=('up',dict(hand=(-.27,1.74,.10))),L='hip',legs='walk',neck=(2,0,0),seed=85,also=porter)),tall=.135,paint=dict(skin='man',cloth1='white',hair='dark')),
 'tc-comic-herakles':owned(lambda:base(figure('comic herakles',**COMIC,R='staff_low',L='hip',legs='L',neck=(-4,0,0),seed=86,also=comic_club)),tall=.120,paint=dict(skin='man',cloth1='red',hair='dark')),
 'tc-silen':owned(lambda:base(figure('silen sits',sex=m,head='silen',R=('seat_offer',dict(hand=(-.10,1.02,.36))),L='lap',legs='sit_low',dress=[('lap',{})],neck=(-6,0,10),body=dict(weight=.95,muscle=.4),seed=87,hold=[('kantharos','R')],also=ears)+things(lambda t:T.rock(t))),tall=.115,paint=dict(skin='man',cloth2='rose',crag='white')),
 'tc-pan':owned(lambda:base(seat('pan','rock')),tall=.120,paint=dict(skin='man',cloth1='ochre',crag='white')),
 'tc-ram-bearer':owned(lambda:base(figure('ram bearer',sex=m,head='fillet',R=('up',dict(hand=(-.17,1.36,.20),elbow=(-.7,-.8,.1))),L=('up',dict(hand=(.17,1.36,.20),elbow=(.7,-.8,.1))),legs='L',dress=[('tunic',dict(hem=.56,width=1.6))],neck=(4,0,0),seed=88,body=dict(muscle=.7),also=ram_on)),tall=.180,paint=dict(skin='man',cloth1='red')),
 'tc-rider':owned(lambda:base(P.turned(who('rider'),0,1,(0,.62,-.10))+T.horse(neck=(.05,.05),nod=-.45,legs=((0,0,0,0),(.5,-.9,.0,0),(0,0,0,0),(0,0,0,0))),pad=.05),tall=.170,paint=dict(skin='man',cloth1='white',cloth2='sky')),
 'tc-toy-horse':owned(lambda:things(toy_horse),tall=.125,paint=dict(horse='white',mane='red')),
 'tc-child':owned(lambda:base(figure('child sits',sex=m,head='short',R='seat_offer',L=('down',dict(hand=(.24,.42,-.10),grip='flat')),legs=dict(hips=(0,.20,0),pelvis=(-10,0,0),spine=(8,0,0),legL=dict(foot=(.16,.06,.42),knee=(.8,.4,1)),legR=dict(foot=(-.12,.06,.52),knee=(-.4,1,.6))),dress=[('tunic',dict(hem=.02,width=1.25))],neck=(-10,0,0),seed=18,body=dict(age=.1875),scale_head=.92)),tall=.080,paint=dict(skin='man',cloth1='white')),
 'tc-doll':owned(lambda:figure('doll',sex=f,head='bun',R=('down',dict(hand=(-.26,.80,.10))),L=('down',dict(hand=(.26,.80,.10))),legs='R',dress='peplos_open',seed=82,also=lambda p:(T.hat_polos(p,.14),p.add((lambda q:(q[0]*[1,1,.66],q[1]))(S.lathe([(1e-3,.02),(.175,.02),(.160,.35),(.150,.75),(.15,.95),(1e-3,1.0)],n=40)),'cloth1'))),tall=.165,paint=dict(cloth1='red',gold='ochre')),
 'tc-baker':owned(lambda:base(P.turned(figure('baker',sex=f,head='flowers',R=('offer',dict(hand=(-.08,.68,.44),palm=(.2,-1,0))),L=('offer',dict(hand=(.08,.68,.44),palm=(-.2,-1,0))),legs='plain',dress='peplos',neck=(24,0,0),chest=(26,0,0),spine=(16,0,0),pelvis=(18,0,0),seed=90),0,1)+things(dough)),tall=.125,paint=dict(cloth1='ochre',food='white')),
 'tc-dog':owned(lambda:base(A('dog_standing','dog')),tall=.075),
 'tc-cock':owned(lambda:base(things(cock),h=.05,pad=.06),tall=.090,paint=dict(bird='white',wing='red',tailf='sky',comb='red',horn='ochre')),
 'tc-dove':owned(lambda:things(dove),tall=.085,paint=dict(bird='white',wing='sky',horn='ochre',black='dark',base='red')),
 'tc-sheep':owned(lambda:base(A('sheep_alert','dog')),tall=.080),
 'tc-goat':owned(lambda:base(A('goat_standing','goat')),tall=.085,paint=dict(goat='brown')),
 'tc-ox':owned(lambda:base(A('ox_draft','ox')),tall=.085,paint=dict(ox='chestnut')),
 'tc-donkey':owned(lambda:base(A('donkey_laden','ass')),tall=.105,paint=dict(ass='grey')),
 'tc-tortoise':owned(lambda:things(tortoise),tall=.045),
 'tc-protome':owned(lambda:figure('protome',sex=f,head='braids',R=('breast',dict(hand=(-.09,1.22,.21),elbow=(-.5,-.9,.1))),L=('breast',dict(hand=(.09,1.22,.21),elbow=(.5,-.9,.1))),legs='plain',dress='peplos_open',seed=91,also=lambda p:(T.hat_polos(p,.20),[p.add(S.ball(p.hand(g)[0]+[0,.03,.03],.026,14),'food') for g in 'RL'])),tall=.240,paint=dict(cloth1='red',gold='sky',food='red'),cut=lambda x,y,z:np.maximum(1.02-y,-.035-z)),
 'tc-protome-veil':owned(lambda:figure('protome veil',sex=f,head='veil',R=('breast',dict(hand=(-.04,1.20,.20))),L=('belly',dict(hand=(.10,1.10,.20))),legs='plain',dress='woman',seed=92,also=lambda p:T.hat_polos(p,.16)),tall=.225,paint=dict(cloth1='white',cloth2='madder',gold='ochre'),cut=lambda x,y,z:np.maximum(1.00-y,-.045-z)),
 'tc-mask-old':owned(lambda:mask('old'),tall=.220,cell=.0042,soft=.8,paint=dict(face='man',eye='white',black='black',hairlock='white',mouth='red'),cut=open_mask('old')),
 'tc-mask-silen':owned(lambda:mask('silen'),tall=.230,cell=.0042,soft=.8,paint=dict(face='brown',eye='white',black='black',hairlock='dark',mouth='red',leaf='olive',berry='madder'),cut=open_mask('silen')),
 'tc-mask-girl':owned(lambda:mask('girl'),tall=.210,cell=.0042,soft=.8,paint=dict(face='cream',eye='white',black='black',hairlock='brown',mouth='red',gold='ochre'),cut=open_mask('girl')),
 'tc-mould':owned(mould,tall=.240,mould=True,cell=.0044,paint={}),
 # bronzes: small gifts and fittings
 'br-athena':owned(lambda:base(figure('promachos',sex=f,head='athena',R='strike',L=('shield',dict(hand=(.16,1.20,.40))),legs='stride',dress='peplos',seed=93,body=dict(muscle=.6),hold=[('spear','R',.70,.55,(.0,.02,1)),('shield','L',.36,(-.2,.05,1),'gorgon')],also=lambda p:(T.aegis(p),T.hat_crest(p)))),tall=.230,kind='bronze'),
 'br-herakles':owned(lambda:base(who('herakles')),tall=.165,kind='bronze'),
 'br-hermes':owned(lambda:base(who('hermes')),tall=.170,kind='bronze'),
 'br-apollo':owned(lambda:base(who('apollo')),tall=.180,kind='bronze'),
 'br-nike':owned(lambda:base(nike(),round_=True),tall=.190,kind='bronze'),
 'br-dancer':owned(lambda:base(who('dancer_a'),round_=True),tall=.150,kind='bronze'),
 'br-diner':owned(lambda:who('hero_dine')+things(lambda t:T.couch(t,w=.90,d=.30)),tall=.095,kind='bronze'),
 'br-horse':owned(lambda:base(T.horse(neck=(.10,.10),nod=-.5,legs=((0,0,0,0),(0,0,0,0),(-.15,.1,0,0),(.55,-1.0,.0,0)))),tall=.130,kind='bronze'),
 'br-ox':owned(lambda:base(A('ox_draft','ox')),tall=.085,kind='bronze'),
 'br-goat':owned(lambda:base(A('goat_standing','ox')),tall=.080,kind='bronze'),
 'br-mirror':owned(mirror,tall=.400,kind='bronze'),
 'br-hydria':owned(hydria,tall=.460,kind='bronze',cell=.0042),
 'gl-palladion':owned(lambda:base(figure('palladion',sex=f,head='athena',R='strike',L=('shield',dict(hand=(.18,1.16,.34))),legs='plain',dress=[('peplos',dict(belt=True,overfold=.55,width=2.0,flutes=22))],seed=94,hold=[('spear','R',.60,.40,(.0,.05,1)),('shield','L',.34,(0,.0,1),'gorgon')],also=lambda p:T.hat_crest(p))),tall=.620,kind='gold'),
 # stone and clay at doors, on roofs, on ships
 # heads alone, for the pillars that stand in the streets already (their whole heads are the statues' own)
 'mb-head-struck':owned(herm_head,tall=.394,kind='stone',cell=.0030,fine=1.1,struck=(-.035,.165,.045),cut=lambda x,y,z:np.maximum(-.022-y,hacked(x,y,z))),
 'mb-head-mended':owned(herm_head,tall=.394,kind='stone',cell=.0030,fine=1.1,mended=(-.035,.165,.045),cut=lambda x,y,z:-.022-y),
 'mb-head-old':owned(herm_head,tall=.394,kind='stone',cell=.0030,fine=1.1,soft=2.3,cut=lambda x,y,z:-.022-y),
 'mb-hekate':owned(lambda:base(hekate(),round_=True,h=.09),tall=.80,kind='stone',cell=.0095,fine=1.8),
 'rf-gorgon':owned(lambda:antefix('gorgon'),tall=.225,kind='clay',cell=.0042,paint=dict(face='cream',eye='white',hairlock='dark',mouth='red',lip='madder',tongue='red',tusk='white',snake='green',plate='deep',black='black')),
 'rf-satyr':owned(lambda:antefix('satyr'),tall=.235,kind='clay',cell=.0044,paint=dict(face='brown',eye='white',black='black',hairlock='dark',mouth='red',leaf='olive',berry='madder',plate='deep',cloth1='red',cloth2='cream')),
 'rf-palmette':owned(lambda:antefix('palmette'),tall=.230,kind='clay',cell=.0048,paint=dict(plate='deep',cloth1='cream',cloth2='red',gold='ochre')),
 'sh-stern':owned(stern,tall=1.90,kind='wood',cell=.012,paint=dict(wood='cinnabar',bronze='yellow')),
 'sh-eye':owned(eye,tall=.44,kind='stone',deep=.9,cell=.0034,paint=dict(white='white',iris='red',black='black')),
}
def build(name):
    o=THINGS[name];parts=o['make']();kind=o.get('kind','clay');v=np.vstack([p['v'] for p in parts]);span=np.ptp(v,0).max();cell=o.get('cell') or max(.0058,span/310);seed=int(hashlib.sha1(name.encode()).hexdigest()[:6],16)%997
    L=Lump(parts,cell,soft=o.get('soft',1.25 if kind=='clay' else .8));v,t=L.skin(o.get('cut'))
    if o.get('mould'):
        # The front of the figure pressed into a block of clay: the block less the figure, open towards the eye, which looks into it.
        n=L.F.shape;x=L.lo[0]+cell*np.arange(n[0])[:,None,None];y=L.lo[1]+cell*np.arange(n[1])[None,:,None];z=L.lo[2]+cell*np.arange(n[2])[None,None,:];mid=float(np.median(v[:,2]))-.02;cx=v[:,0].mean();h=v[:,1].max();q=np.sqrt(((x-cx)/(np.ptp(v[:,0])*.5+.13))**4+((y-h*.5)/(h*.5+.10))**4+((z-mid)/(np.abs(v[:,2]-mid).max()+.10))**4)
        pad=int(.16/cell);G=np.pad(L.F,pad);lo=L.lo-pad*cell;n=G.shape;x=lo[0]+cell*np.arange(n[0])[:,None,None];y=lo[1]+cell*np.arange(n[1])[None,:,None];z=lo[2]+cell*np.arange(n[2])[None,None,:]
        q=(((x-cx)/(np.ptp(v[:,0])*.5+.10))**4+((y-h*.5)/(h*.5+.09))**4+((z-mid)/(v[:,2].max()-mid+.09))**4)**.25;block=np.clip(.5+(1-q)*.30/cell*.5,0,1)*np.clip(.5+(z-mid)/cell*.5,0,1);G=np.minimum(block,1-G);vv,t=nets(gaussian_filter(G.astype(np.float32),.7),.5);v=vv*cell+lo
        v=(v-[cx,0,mid])*[-1,1,-1]+[cx,0,0]   # it lies open: turned round so that the hollow looks to the eye
    v,t=whole(v,t)
    if o.get('struck'):   # the face hacked off in one night of 415
        front=abs(hacked(*v.T))<.0016
    if o.get('mended'):   # or a new front let in: sharp still, whiter, and a joint all round it
        c=np.array(o['mended']);r=v-c;d=np.maximum(abs(r[:,0])/.070,abs(r[:,1]+.018)/.092);front=(r[:,2]>.012)&(d<1);edge=(r[:,2]>.0)&(abs(d-1)<.055);v[edge,2]-=.0045
    n=normals(v,t);k=L.slope(v) if not o.get('mould') and not o.get('cut') else n;n=np.where(((n*k).sum(1)>.5)[:,None],k,n);n=unit_rows(n);tri,ao=L.seen(v,n) if not o.get('mould') else (np.full(len(v),-1),np.clip(1-.0*v[:,0],0,1))
    bend=L.bend(v) if not o.get('mould') else np.clip((v[:,2]-np.percentile(v[:,2],60))/np.ptp(v[:,2])*4,-1,1)
    if o.get('struck'):   # the hacked face lies inside the old one: its light and slope are its own, not those of the lost flesh
        n[front]=normals(v,t)[front];ao[front]=.9;bend[front]=0;tri[front]=-1
    if o.get('mould'):ao=np.clip(.55+.5*(v[:,2]-v[:,2].min())/np.ptp(v[:,2]),.35,1)
    col=tint(L,v,n,tri,ao,kind,o.get('paint',{}),seed,o.get('deep'))
    if o.get('mould'):col[:]=hexc(0xb77f58)   # bare clay, fired hard
    if o.get('mended'):g=.55*(front&(n[:,2]>-.2))[:,None];col=col*(1-g)+hexc(0xe6decc)*g;ao=np.where(edge,ao*.45,ao)
    if o.get('struck'):g=.70*(front&(n[:,2]>.1))[:,None];col=col*(1-g)+hexc(0xd9cfba)*g
    head=np.zeros(len(v))
    for p in parts:
        if p['mat']=='head':c=p['v'].mean(0);head=np.maximum(head,np.exp(-(np.linalg.norm(v-c,axis=1)/(np.ptp(p['v'][:,1])*.62))**4))
    if o.get('mould'):head*=0
    # In its own measure: foot at nought, one high, the middle of the foot under the origin.
    v=v.copy();y0=v[:,1].min();H=np.ptp(v[:,1]);foot=v[v[:,1]<y0+.12*H];mid=(foot.min(0)+foot.max(0))/2;w=(v-[mid[0],y0,mid[2]])/H;care=(1+1.6*head).astype(np.float32);tree=cKDTree(v);out=[]
    k=o.get('fine',1.)
    e=v[t];area=np.linalg.norm(np.cross(e[:,1]-e[:,0],e[:,2]-e[:,0]),axis=1).sum()/2
    for goal in(int(5200*k),int(1300*k),int(300*min(k,1.4))):
        a,b=N.simplify((v-v.mean(0))/H,t,goal,care=care);a=a*H+v.mean(0);a,b,fn=corners(a,b)
        # Slope and colour of a point: the mean of the skin round it that looks the same way, as wide as the net is coarse.
        r=np.sqrt(area/len(b))*.62;j=tree.query(a,k=min(160,max(8,int(np.pi*r*r/(area/len(v))))),distance_upper_bound=max(r,cell*1.3))[1];ok=j<len(v);j=np.where(ok,j,0);g=ok*np.clip(((n[j]*fn[:,None]).sum(-1)-.55)/.45,0,1)**2;g[:,0]+=1e-4*ok[:,0];s=g.sum(1,keepdims=True)
        bad=s[:,0]<=1e-3;nn=unit_rows((n[j]*g[...,None]).sum(1)+fn*s*.25);nn[bad]=fn[bad];cc=(col[j]*g[...,None]).sum(1)/s.clip(1e-9);i=tree.query(a)[1];cc[bad]=col[i[bad]];op=(ao[j]*g).sum(1)/s[:,0].clip(1e-9);op[bad]=ao[i[bad]];bd=(bend[j]*g).sum(1)/s[:,0].clip(1e-9);bd[bad]=bend[i[bad]];out.append(((a-[mid[0],y0,mid[2]])/H,nn,np.column_stack([cc,op,bd]),b))
    return dict(name=name,kind=kind,tall=o['tall'],levels=out,size=(np.ptp(w,0)).round(4).tolist(),lo=w.min(0).round(4).tolist())
def corners(v,t,crease=.5):
    """Where faces meet in an edge sharper than sixty degrees the point is there twice, once for each side."""
    c=v[t];f=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);l=np.linalg.norm(f,axis=1,keepdims=True).clip(1e-15);u=f/l;at=[[] for _ in v]
    for i,q in enumerate(t):
        for k in range(3):at[q[k]].append((i,k))
    nt=np.empty_like(t);nv=[];nn=[]
    for p,q in enumerate(at):
        left=list(q)
        while left:
            s=max(left,key=lambda z:l[z[0],0]);g=[z for z in left if u[z[0]]@u[s[0]]>crease] or [s];m=sum(f[z[0]] for z in g);m=m/np.linalg.norm(m).clip(1e-15);g=[z for z in left if u[z[0]]@m>crease-.06] or g;m=sum(f[z[0]] for z in g)
            for z in g:nt[z[0],z[1]]=len(nv)
            nv.append(v[p]);nn.append(m/np.linalg.norm(m).clip(1e-15));left=[z for z in left if z not in g]
    return np.array(nv),nt,np.array(nn)
unit_rows=lambda a:a/np.linalg.norm(a,axis=1,keepdims=True).clip(1e-9)
def press(o):
    """Every grade as a walk over its skin (meshcode.py); the reader is src/sculpt/small-things.js."""
    steps=2047 if o['tall']>.55 else 1023;head=dict(name=o['name'],kind=o['kind'],tall=o['tall'],size=o['size'],levels=[]);body=[]
    for v,n,c,t in o['levels']:
        lo,hi=v.min(0),v.max(0);q=np.rint((v-lo)/(hi-lo)*steps).astype(np.int64);t=np.asarray(t);a=q[t];flat=(a[:,0]==a[:,1]).all(1)|(a[:,1]==a[:,2]).all(1)|(a[:,2]==a[:,0]).all(1);t=t[~flat]
        g=M.eight(unit_rows(n));k=np.rint(srgb(np.clip(c[:,:3],0,1))*255).astype(np.int64);w=np.rint(np.clip(c[:,3],0,1)*127).astype(np.int64);r=np.rint(np.clip(c[:,4],-1,1)*63+63).astype(np.int64)
        h,b,_,_=M.press(t,q,[('mean',g[:,0]),('mean',g[:,1]),('twin',k[:,0]),('twin',k[:,1]),('twin',k[:,2]),('twin',w),('twin',r)]);body.append(b)
        head['levels'].append({**h,'steps':steps,'lo':[round(float(x),5) for x in lo],'hi':[round(float(x),5) for x in hi]})
    return head,b''.join(body)
def cached(name):
    src=open(__file__).read();i=src.find(" '"+name+"':");line=src[i:src.find('\n',i)];core=''.join(inspect.getsource(x) for x in(Lump,skull,corners,nets,tint,build,base))+repr(DEFAULT);o=THINGS[name]['make'];key=hashlib.sha1((line+core+helpers(line)+K.MADE).encode()).hexdigest()[:14];p=f'{N.WORK}/small-{name}-{key}.pkl'
    if os.path.exists(p):return pickle.load(open(p,'rb'))
    q=build(name);pickle.dump(q,open(p+'.tmp','wb'));os.replace(p+'.tmp',p);return q
def tried(name):
    try:return cached(name)
    except Exception:import traceback;print('FAIL',name,traceback.format_exc()[-900:],flush=True)
def helpers(line):
    import re
    return ''.join(inspect.getsource(globals()[n]) for n in sorted(set(re.findall(r'[A-Za-z_]+',line))) if n in globals() and inspect.isfunction(globals()[n]) and globals()[n].__module__==__name__ and n not in('owned','base'))
def on_pillar(o):
    """A herm's head sits on its pillar: its origin is the pillar's axis, found by the crown, which no blow has touched."""
    s=statue_herm()[0];H=o['tall'];a=o['levels'][0][0];k=a[a[:,1]*H-.022>.25][:,[0,2]]*H;c=s[s[:,1]>.25][:,[0,2]];d=((c.min(0)+c.max(0))-(k.min(0)+k.max(0)))/2/H
    o['levels']=[(v+[d[0],0,d[1]],*rest) for v,*rest in o['levels']];print(o['name'],'moved',d.round(3));return o
def picture(o,yaw,W=300,H=360,level=0):
    v,n,c,t=o['levels'][level];R=B.turn([1,0,0],8)@B.turn([0,1,0],yaw);s=.86*min(H,W/max(.3,np.hypot(o['size'][0],o['size'][2])));p=v@R.T;z,i,a,b=N.raster(np.column_stack([W/2+p[:,0]*s,H*.95-p[:,1]*s,p[:,2]]),t,W,H,cull=False);k=i>=0;im=np.ones((H,W,3))*.62;q=t[i[k]];w=np.stack([a[k],b[k],1-a[k]-b[k]],-1)[...,None]
    nn=unit_rows((n[q]*w).sum(1))@R.T;cc=(c[q]*w).sum(1);cc=cc[:,:3]*(.40+.60*cc[:,3:4]);L=unit(V(-.45,.65,.65));l=np.clip(nn@L,0,1);col=cc*(1.45*l+.42+.12*nn[:,1])[:,None]
    if o['kind'] in('bronze','gold'):col+=.55*(np.clip(nn@unit(L+V(0,0,1)),0,1)**22)[:,None]*(cc/cc.max(1,keepdims=True).clip(.05))
    im[k]=srgb(np.clip(col,0,1));return (im*255).astype(np.uint8)
if __name__=='__main__':
    from PIL import Image,ImageDraw
    names=[a for a in sys.argv[1:] if a[0]!='-'] or list(THINGS);jobs=int(os.environ.get('SMALL_JOBS','4'))
    with ProcessPoolExecutor(jobs) as ex:made=[m for m in ex.map(tried,names) if m]
    made=[on_pillar(o) if o['name'].startswith('mb-head') else o for o in made]
    for o in made:
        if o['name']=='tc-mould':
            for l in o['levels']:l[2][:,4]=-.4   # bare clay has no paint to lose
    for o in made:print(o['name'],o['kind'],o['tall'],[len(l[3]) for l in o['levels']],o['size'],flush=True)
    if '--look' in sys.argv:
        rows=[]
        for o in made:
            im=np.hstack([picture(o,-25),picture(o,150),picture(o,-25,150,180,1).repeat(2,0).repeat(2,1)]);q=Image.fromarray(im);ImageDraw.Draw(q).text((6,4),o['name'],fill=(20,20,20));rows.append(np.array(q))
        while len(rows)%3:rows.append(np.full_like(rows[0],160))
        Image.fromarray(np.vstack([np.hstack(rows[i:i+3]) for i in range(0,len(rows),3)])).save(N.WORK+'/small.jpg',quality=88);print('look',N.WORK+'/small.jpg')
    if len(names)==len(THINGS):
        heads,blob,at=[],[],0
        for o in made:
            h,b=press(o);z=zlib.compress(b,9)[2:-4];z=zlib.compressobj(9,zlib.DEFLATED,-15);z=z.compress(b)+z.flush();h['at']=at;h['bytes']=len(z);at+=len(z);heads.append(h);blob.append(z)
        j=json.dumps(heads,separators=(',',':')).encode();j+=b' '*(-len(j)%4);out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/reliefs/small.bin');open(out,'wb').write(b'SMAL'+struct.pack('<I',len(j))+j+b''.join(blob));print('small.bin',(8+len(j)+at)//1024,'KB',len(heads),'things')
