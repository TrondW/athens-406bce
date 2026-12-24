"""The two gables of the Parthenon, whole and painted as in 406 BCE."""
import hashlib,inspect,json,os,sys,numpy as np
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
import round as R
from round import B,D,N,P,S,T,V,unit
R.Model.oneside=True     # seen from the ground a mantle is one piece of colour with a woven edge
from scipy.ndimage import gaussian_filter
KEEP=os.environ.get('GABLE_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/gab/cache')
girl=dict(sex='female',muscle=.5,weight=.52,height=.6,bust=.42,age=.42);woman=dict(sex='female',muscle=.5,weight=.60,height=.6,bust=.52,age=.52);matron={**woman,'weight':.66,'age':.62}
god=dict(sex='male',muscle=.88,weight=.60,height=.6,age=.62);man=dict(sex='male',muscle=.82,weight=.52,height=.6,age=.52);youth=dict(sex='male',muscle=.66,weight=.46,height=.6,age=.42)
rod=dict(grip='rod');on_shoulder=T.on_shoulder;on_arm=T.on_arm
# --- things -------------------------------------------------------------------------------------------------------
def crag(lo,hi,seed=1,h=.02,rough=.05,cuts=()):
    """A rock as the marbles show it: levelled blocks, broken edges. cuts: planes (point, outward direction)."""
    lo,hi=np.asarray(lo,float),np.asarray(hi,float);b=R.Box(lo,hi,h,pad=.10);nz,ny,nx=b.d.shape;g=[b.o[k]+np.arange(n)*h for k,n in enumerate((nx,ny,nz))];Z,Y,X=np.meshgrid(g[2],g[1],g[0],indexing='ij');c,r=(lo+hi)/2,(hi-lo)/2;rng=np.random.default_rng(seed)
    noise=sum(k*(lambda q:q/q.std())(gaussian_filter(rng.normal(size=b.d.shape),s/h)) for s,k in((.16,.75),(.06,.40),(.022,.14)));step_=np.round(noise*1.6)/1.6*.55+noise*.45;q=[abs(X-c[0])-r[0]+.05,abs(Y-c[1])-r[1]+.05,abs(Z-c[2])-r[2]+.05]
    d=np.sqrt(sum(np.maximum(k,0)**2 for k in q))+np.minimum(np.maximum(np.maximum(*q[:2]),q[2]),0)-.05;top=np.clip((Y-hi[1]+.06)/.06,0,1);d=d+step_*rough*(1-.75*top)
    for p,n in cuts:n=unit(n);d=np.maximum(d,(X-p[0])*n[0]+(Y-p[1])*n[1]+(Z-p[2])*n[2]+step_*rough*.5)
    b.d=d.astype(np.float32);b.d[[0,-1]]=b.d[:,[0,-1]]=b.d[:,:,[0,-1]]=h;v,f=b.mesh();return R.polish(*R.crumbs(v,f,.05),1),R.crumbs(v,f,.05)[1]
def coffer(w,h,d,z=-.10,x=0.):
    """The chests on which Demeter and Kore sit: a frame round sunk panels (Smith 1892, 303 E, F)."""
    o=[S.box((x,h/2,z),(w-.012,h/2-.004,d-.012))];t=.035
    for sx in(-1,1):
        for sz in(-1,1):o.append(S.box((x+sx*(w-t),h/2,z+sz*(d-t)),(t,h/2,t),bevel=.06))
    for y in(t*.8,h-t*.8):
        for sz in(-1,1):o.append(S.box((x,y,z+sz*(d-t*.5)),(w-t,t*.8,t*.5),bevel=.06))
        for sx in(-1,1):o.append(S.box((x+sx*(w-t*.5),y,z),(t*.5,t*.8,d-t),bevel=.06))
    return S.join(*o)
def bolt(m,g='R',tilt=(0,0,1),s=1.):
    """The thunderbolt: two buds of flame on one grip."""
    h,_,_=m.hand(g);d=unit(V(*tilt));o=[S.sweep(np.linspace(h-d*.07*s,h+d*.07*s,7),np.array([.022,.014,.012,.014,.012,.014,.022])*s,14)];e=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);e=unit(e);u=np.cross(d,e)
    for k in(-1,1):
        a=h+d*k*.07*s;o.append(S.sweep([a+d*k*x*s for x in(0,.05,.12,.20,.27)],np.array([.016,.030,.026,.013,.002])*s,12))
        for i in range(6):q=e*np.cos(i*np.pi/3)+u*np.sin(i*np.pi/3);o.append(S.sweep(S.curve([a,a+(d*k*.04+q*.035)*s,a+(d*k*.12+q*.050)*s,a+(d*k*.19+q*.030)*s,a+(d*k*.245+q*.046)*s],18),np.interp(np.linspace(0,1,18),[0,.3,.8,1],[.010,.014,.009,.001])*s,10,.6))
    m.add(S.join(*o),'gold')
def axe(m,up=.30):
    """The double axe that split the head of Zeus (Pindar, Olympian 7, 35)."""
    a,_,_=m.hand('L');b,_,_=m.hand('R');d=unit(b-a);m.add(S.rod(a-d*.16,b+d*up,.014),'wood');c=b+d*(up-.05);u=unit(np.cross(d,[0,0,1.]));w=np.cross(d,u);o=[S.sweep([c-d*.045,c+d*.045],.026,14)]
    for k in(-1,1):o.append(S.sweep([c+u*k*x for x in(.0,.04,.09,.135,.15)],[.034,.036,.052,.080,.086],24,.22,up=w))
    m.add(S.join(*o),'bronze')
def trident(m,g='R',up=.62,down=None):
    h,_,_=m.hand(g);t=h+[0,up,0];m.add(S.rod(h-[0,h[1] if down is None else down,0],t,.012),'wood');o=[S.sweep(S.curve([t+[x*1.0,.20,0],t+[x*1.05,.10,0],t+[x*.8,.03,0],t+[0,.0,0]],16),[.004,.010,.011,.012],10) for x in(-.09,.09)];o.append(S.sweep([t-[0,.02,0],t+[0,.13,0],t+[0,.24,0]],[.014,.011,.003],10));o+=[S.sweep([t+[x,.17,0],t+[x,.19,0],t+[x,.245,0]],[.010,.022,.001],8,.35) for x in(-.09,0,.09)];m.add(S.join(*o),'gold')
def kithara(m,g='L',s=1.):
    """The big box lyre of the concert player."""
    h,_,_=m.hand(g);c=h+V(-.02,.02,.075);q=lambda x,y,z:c+V(x,y,z)*s;o=[]
    prof=[(-.105,-.30),(.105,-.30),(.135,-.22),(.150,-.10),(.140,.02),(-.140,.02),(-.150,-.10),(-.135,-.22)];n=len(prof);v=np.array([q(x*k,y+(1-k)*-.1,z) for z,k in((-.040,.93),(-.030,1.),(.030,1.),(.040,.93)) for x,y in prof]);t=S._skin(4,n);cap=[(0,i+1,i) for i in range(1,n-1)]+[(3*n,3*n+i,3*n+i+1) for i in range(1,n-1)];o.append((v,np.concatenate([t.reshape(-1,3),np.array(cap)])))
    for x in(-1,1):o.append(S.sweep(S.curve([q(x*.118,.0,0),q(x*.150,.12,.0),q(x*.100,.21,0),q(x*.112,.34,0),q(x*.112,.44,0)],26),np.array([.030,.024,.017,.018,.020])*s,12,.7));o.append(S.ball(q(x*.205,.365,0),.022*s,12))
    o.append(S.rod(q(-.205,.365,0),q(.205,.365,0),.011*s));m.add(S.join(*o),'gold');m.add(S.join(*[S.rod(q(x*.013,-.24,.046),q(x*.017,.365,.012),.0024*s,n=6) for x in range(-3,4)]),'string');m.add(S.box(q(0,-.19,.046),(.055*s,.010*s,.008*s)),'wood')
def rays(m,n=11):
    H,Rm,C=m.headH,m.headR,m.headC;o=[]
    for a in np.linspace(-1.75,1.75,n):d=V(np.sin(a),np.cos(a),0);o.append(S.sweep([C+Rm@((d*r+V(0,.08,-.10))*H) for r in(.44,.70,.98)],[.012,.010,.001],8,.6))
    m.add(S.join(*o),'gold')
def petasos(m):T._hat(m,[(1e-3,.40),(.28,.37),(.48,.20),(.555,.05),(.90,-.02),(.915,-.045),(.53,.01),(.50,.10)],'leather',.24,-9)
def pilos(m):T._hat(m,[(.515,-.04),(.535,-.02),(.52,.02),(.45,.20),(.31,.40),(.14,.55),(1e-3,.61)],'bronze',.17,-7)
def diadem(m,h=.16,tip=-14):T._hat(m,[(.445,.0),(.452,.02),(.47,h),(.455,h+.005),(.435,.02)],'gold',.20,tip)
def crest(m,c=(0,.45,-.42),r=.55,h=.24,a0=-1.0,a1=2.35,tail=.45,area='crest',n=150):
    """The horsehair brush of a helmet on its narrow holder, and the tail down the back."""
    H,Rm,C=m.headH,m.headR,m.headC;put=lambda q:C+(np.asarray(q)*H)@Rm.T;c=V(*c);a=np.linspace(a0,a1,n);q=np.column_stack([0*a,c[1]+np.cos(a)*r,c[2]-np.sin(a)*r]);out=np.column_stack([0*a,np.cos(a),-np.sin(a)]);t_=out[-1]
    k=int(n*tail);end=q[-1]+np.outer(np.linspace(0,1,k)[1:]**1.0*tail,V(0,-1,-.10));q=np.vstack([q,end]);o2=out[-1]*(1-np.linspace(0,1,k)[1:,None])+V(0,-.15,-1)*np.linspace(0,1,k)[1:,None];out=np.vstack([out,o2/np.linalg.norm(o2,axis=1)[:,None]]);N_=len(q);s=np.linspace(0,1,N_)
    hh=h*np.interp(s,[0,.05,.5,.85,1],[.55,1,1,.85,.25]);ww=np.interp(s,[0,.05,.8,1],[.7,1,1,.35]);prof=[(-.036,0),(-.040,.22),(-.046,.50),(-.044,.80),(-.024,.985),(0,1.0),(.024,.985),(.044,.80),(.046,.50),(.040,.22),(.036,0)];v=[]
    for i in range(N_):
        w=1+.10*np.sin(i*2.1)+.07*np.sin(i*.9+1);z=1+.022*np.sin(i*1.7)+.012*np.sin(i*4.4)
        for x,y in prof:v.append(q[i]+V(x*ww[i]*w,0,0)+out[i]*y*hh[i]*z)
    m.add((put(v),S._skin(N_,len(prof))[:,::-1]),area);b=[]
    for i in range(0,N_):
        for x,y in((-.030,-.05),(-.030,.03),(.030,.03),(.030,-.05)):b.append(q[i]+V(x,0,0)+out[i]*y)
    m.add((put(b),S._skin(N_,4)[:,::-1]),'gold')
def scaly(m,rows=9,cols=46,high=.0052):
    """The aegis covered with scales that overlap like tiles, their rims gilded; its upper edge drawn in to the neck."""
    k=[i for i,x in enumerate(m.things) if x[2]=='scales'][0];v=m.things[k][0].reshape(-1,72,3);top=v[0];c=top.mean(0)
    inner=c+(top-c)*[.50,1,.50]+[0,.022,0];v=np.concatenate([inner[None],(inner*.45+top*.55+[0,.006,0])[None],v]);nv=len(v);a=np.linspace(0,nv-1,nv*12);b=np.arange(72*10)/10
    g=np.vstack([a.repeat(len(b)),np.tile(b,len(a))]);from scipy.ndimage import map_coordinates as mc;q=np.stack([mc(np.concatenate([v,v[:,:6]],1)[...,j],g,order=1,mode='nearest') for j in range(3)],-1).reshape(len(a),len(b),3)
    q=np.stack([gaussian_filter(q[...,j],(5,5),mode=('nearest','wrap')) for j in range(3)],-1);n=R.outward(q,True)
    r=np.clip((a-1.6)/(nv-1-1.6),0,1)[:,None]*rows;u=b[None]/72*cols;best=np.zeros((len(a),len(b)));rim=np.zeros_like(best)
    for back in (1,0):     # each scale hides the root of the one below
        i=np.floor(r)-back+0*u;t=r-i;s=(u+.5*(i%2))%1*2-1;edge=.92+.62*np.sqrt(np.clip(1-s*s,0,1))-.30;inside=t<edge;h=high*(.35+.65*np.clip(t/edge,0,1)**1.4)*(1-.35*s*s);h=np.where(inside&(i>=0),h+high*.5*back,0);take=h>best;best=np.where(take,h,best);rim=np.where(take,np.clip((t-(edge-.17))/.05,0,1),rim)
    q=q+n*best[...,None];K,L=q.shape[:2];f=S._skin(K,L,True,False);gold=rim.ravel()*(best.ravel()>0);x=(q.reshape(-1,3),f,'scales',{'names':['scales','gold'],'P':np.column_stack([1-gold,gold]).astype(np.float32)});m.things[k]=x
def necklace(m,area='gold',up=.55,r=.0042,beads=True):
    """A gilded string of beads where the neck meets the head (M wore one: drill holes at her neck)."""
    a,b=m.f.at['neck01'] if 'neck01' in m.f.at else m.f.at['spine01'],m.f.at['head'];c=a+(b-a)*up;ax=unit(b-a);x=unit(np.cross(ax,[0,0,1.]));z=np.cross(x,ax);o=[]
    for t in np.linspace(0,2*np.pi,48,endpoint=False):d=unit(x*np.cos(t)+z*np.sin(t));o.append(D.surface(m.d,c+d*.012-ax*.010*np.sin(t),d,.0022)[0])
    o=np.array(o);o=np.stack([gaussian_filter(o[:,j],1.6,mode='wrap') for j in range(3)],1);m.add(S.sweep(np.vstack([o,o[:1]]),r*.75,8),area)
    if beads:q=np.vstack([o,o[:1]]);l=np.r_[0,np.linalg.norm(np.diff(q,axis=0),axis=1).cumsum()];n=int(l[-1]/(r*2.3));t=np.linspace(0,l[-1],n,endpoint=False);p=np.column_stack([np.interp(t,l,q[:,j]) for j in range(3)]);m.add(S.join(*[S.ball(y-ax*r*.4,(r*1.25,r*1.35,r*1.25)) for y in p]),area)
def feathers(m):
    """The rows of a wing under names of their own: quills white, the row above them red, the small ones at the bone gold."""
    rows=['quill']*11+['covert']*12+['down']*13+['bone'];k=[i for i,x in enumerate(m.things) if x[2]=='plume'];assert len(k)==2*len(rows),len(k)
    for i,r in zip(k,rows*2):x=m.things[i];m.things[i]=(x[0],x[1],r,x[3])
def star(m,g,c,out,r,rays=8):
    """A gilded star and rim on the face of a shield."""
    n=unit(V(*out));x=unit(np.cross([0,1.,0],n));u=np.cross(n,x);P_=[]
    for k in range(rays):a=k*2*np.pi/rays+np.pi/rays;d=x*np.cos(a)+u*np.sin(a);P_.append(S.sweep(np.linspace(c+d*r*.04,c+d*r*(.60 if k%2 else .72),14),np.interp(np.linspace(0,1,14),[0,.18,1],[.018,.030,.002])*r/.40,10,.34))
    v,f=S.join(*P_);face=[y[0] for y in m.things if y[2]=='shield'][-1]-c;h,ra=face@n,np.linalg.norm(face-np.outer(face@n,n),axis=1);o=np.argsort(ra);ra,h=ra[o],np.maximum.accumulate(h[o][::-1])[::-1];w=v-c;d=w@n;v=v+np.outer(np.interp(np.linalg.norm(w-np.outer(d,n),axis=1),ra,h),n);m.add((v,f),'gold');t=np.linspace(0,2*np.pi,97);m.add(S.sweep(np.array([c+(x*np.cos(a)+u*np.sin(a))*r*.985-n*.012 for a in t]),.0125*r/.40,12),'gold')
def shield(m,g='L',r=.44,out=(0,0,1),drop=0.,area='shield'):
    a=m.f.at;c=(a['wrist.'+g]+a['lowerarm01.'+g])/2;d=unit(V(*out));k=max(.075,float((m.hand(g)[0]-c)@d)+.055);v,t=S.shield(c+d*k-V(0,drop,0),d,r);m.add((v,t),area);area=='shield' and star(m,g,c+d*k-V(0,drop,0),out,r)
def turned(x,z,h,r=.036,y0=0.,n=28):
    """A turned leg: bells and rings one above the other, as on the thrones and couches of the vases (G. Richter, Furniture, 1966, 20)."""
    q=[(.55,0),(.80,.015),(.84,.05),(.60,.075),(.44,.10),(.52,.17),(.92,.31),(1.0,.36),(.62,.385),(.46,.41),(.50,.50),(.86,.70),(.98,.76),(.60,.785),(.46,.81),(.70,.90),(.95,.955),(.95,1.0)];return S.lathe([(1e-3,y0)]+[(a*r,y0+b*(h-y0)) for a,b in q]+[(1e-3,h)],(x,0,z),n=n)
def palmette(c,out,up,s=.05,n=7):
    c=np.asarray(c,float);out,up=unit(out),unit(up);o=[S.ball(c,s*.24,12)]
    for a in np.linspace(-1.75,1.75,n):d=up*np.cos(a)+out*np.sin(a);l=s*(1-.22*abs(a)/1.75);o.append(S.sweep([c+d*l*x for x in(.1,.45,.8,1.)],np.array([.10,.17,.19,.04])*s,10,.5,up=np.cross(out,up)))
    return S.join(*o)
def sphinx(c,s=.21,face=(0,0,1)):
    """Seated, the wings curled up: the support of an arm rest (the throne of Zeus on the east frieze)."""
    f=unit(face);x=np.cross([0,1.,0],f);M=np.array([x,[0,1.,0],f]).T;pt=lambda a,b,d:np.asarray(c)+M@(V(a,b,d)*s);o=[S.ball(pt(0,.24,-.30),V(.17,.24,.24)*s,18),S.sweep([pt(0,.30,-.28),pt(0,.42,-.08),pt(0,.56,.06),pt(0,.70,.09)],np.array([.17,.17,.14,.075])*s,16)]
    for k in(-1,1):
        o+=[S.sweep([pt(k*.09,.52,.10),pt(k*.09,.26,.14),pt(k*.09,.05,.13),pt(k*.09,.03,.22)],np.array([.065,.050,.040,.040])*s,10),S.ball(pt(k*.15,.16,-.22),V(.08,.17,.20)*s,14),S.sweep([pt(k*.15,.04,-.26),pt(k*.15,.035,-.02)],.045*s,10)]
        for i in range(6):a=i/5;q=S.curve([pt(k*.12,.52,-.04),pt(k*(.18+.02*i),.62+.06*a,-.22-.05*a),pt(k*.17,.80+.14*(1-a),-.34-.10*a),pt(k*.13,.94+.12*(1-a)-.16*a,-.26-.20*a)],14);o.append(S.sweep(q,np.interp(np.linspace(0,1,14),[0,.3,.8,1],[.04,.05,.045,.006])*s,8,.4))
    o.append(S.sweep([pt(0,.10,-.50),pt(.10,.05,-.58),pt(.20,.10,-.48),pt(.22,.24,-.44)],np.array([.035,.03,.026,.03])*s,8));v,t=P.head('bun');h=s*.27;o.append((pt(0,.86,.11)+(v*h)@M.T,t));return S.join(*o)
def lion(c,s,face):
    l=[];T.lion(type('t',(),{'add':lambda q,vt,m,*a,**k:l.append(vt)})(),1.);v,t=S.join(*l);v=v-[0,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2];v=v*s/np.ptp(v[:,2]);f=unit(face);x=np.cross([0,1.,0],f);return np.asarray(c)+v@np.array([x,[0,1.,0],f]),t
def cushion(m,w,d,h,z,th=.045,area='cushion'):
    a=np.linspace(0,2*np.pi,72,endpoint=False);sq=lambda v,p:np.sign(v)*abs(v)**p;o=[]
    for y,k in((0,.80),(.12,.93),(.35,1.),(.60,1.),(.85,.94),(1.,.78)):o.append(np.column_stack([sq(np.cos(a),.42)*w*k,np.full(72,h+y*th+.0),z+sq(np.sin(a),.42)*d*k]))
    v=np.vstack(o+[np.array([[0,h,z],[0,h+th*1.0,z]])]);t=S._skin(6,72);n=6*72;cap=[(n,(i+1)%72,i) for i in range(72)]+[(n+1,5*72+i,5*72+(i+1)%72) for i in range(72)];m.add((v,np.concatenate([t.reshape(-1,3),np.array(cap)])),area)
def throne(m,w=.20,d=.25,h=.55,z=-.10,back=1.18,guards=True):
    """The throne of Zeus: turned legs, a frame with ivory and gold let in, sphinxes under the arm rests, palmettes on the posts."""
    for x in(-1,1):
        m.add(turned(x*w,z+d,h-.03,.054),'wood');m.add(turned(x*w,z-d,h-.03,.054),'wood');m.add(S.sweep(S.curve([(x*w,h-.03,z-d),(x*w,h+.28,z-d-.01),(x*w,back,z-d-.045)],20),np.linspace(.042,.032,20),14),'wood')
        m.add(palmette((x*w,back+.022,z-d-.047),(0,0,1),(0,1,-.12),.105),'gold')
        # Closed sides: a panel between the legs, framed in gold, with palmettes back to back.
        a,b=h*.20,h*.86;m.add(S.box((x*w,(a+b)/2,z),(.013,(b-a)/2,d*.90)),'panel')
        for y in(a,b):m.add(S.box((x*w,y,z),(.022,.013,d)),'wood');m.add(S.box((x*w,y+(.022 if y==a else -.022),z),(.0165,.0045,d*.78)),'gold')
        for k in(-1,1):m.add(S.box((x*w,(a+b)/2,z+k*d*.74),(.0165,(b-a)/2-.024,.0045)),'gold')
        for k in(-1,1):m.add(palmette((x*(w+.016),(a+b)/2+k*.012,z),(0,0,1),(0,k,0),.105),'gold')
        for k in(-1,1):m.add(S.lathe([(1e-3,.006),(.010,.007),(.013,.002),(.028,.004),(.031,0),(.028,-.004),(1e-3,-.004)],(x*(w+.016),(a+b)/2,z+k*d*.50),(x,0,0),n=20),'gold')
        m.add(S.sweep(S.curve([(x*w,h+.235,z-d+.01),(x*w,h+.25,z),(x*w,h+.245,z+d*.86),(x*w,h+.225,z+d+.03),(x*w,h+.20,z+d+.015)],24),np.interp(np.linspace(0,1,24),[0,.8,1],[.017,.020,.012]),12,1.15),'wood')
        if guards:m.add(sphinx((x*w,h+.012,z+d*.62),.235),'gold')   # not where a mantle lies over the arm rest
        for i in range(9):m.add(S.box((x*(w+.040),h-.022,z-d+.03+(i+.5)*(2*d-.06)/9),(.004,.020,.0145)),'ivory' if i%2 else 'gold')
        for y in(h*.36+.375*h/2,):pass
    m.add(S.box((0,h-.022,z),(w+.037,.033,d+.034)),'wood');m.add(S.box((0,(h+back)/2,z-d-.028),(w,(back-h)/2-.01,.016)),'panel');m.add(S.box((0,back-.03,z-d-.040),(w+.012,.030,.022)),'wood');m.add(S.box((0,back-.13,z-d-.046),(w*.80,.080,.006)),'ivory')
    for i in range(7):m.add(S.box(((i-3)*w*.29,h-.022,z+d+.036),(.0135,.020,.004)),'ivory' if i%2 else 'gold')
    cushion(m,w*.98,d*.98,h+.008,z)
def lionstool(m,z=.42,w=.20,h=.09,d=.13):
    m.add(S.box((0,h-.012,z),(w,.012,d)),'wood');m.add(S.box((0,h-.012,z),(w+.004,.005,d+.004)),'gold')
    for x in(-1,1):m.add(lion((x*w*.80,0,z),d*1.75,(0,0,1)),'gold')
def stool(m,w=.19,d=.19,h=.47,z=-.10):
    """The turned stool of the gods on the east frieze."""
    for x in(-1,1):
        for y in(-1,1):m.add(turned(x*w,z+y*d,h-.02,.050),'wood')
        m.add(S.box((x*w,h*.36,z),(.016,.018,d)),'wood')
    m.add(S.box((0,h-.026,z),(w+.040,.034,d+.046)),'wood');cushion(m,w+.030,d+.036,h+.004,z,.060)
def quiver(m,g='R'):
    f=m.f;fr=f.R['spine01'];c=f.at['spine01'];a=c+fr@V(-.02,-.16,-.175);b=c+fr@V(-.15,.26,-.150);d=unit(b-a);m.add(S.sweep([a,a+(b-a)*.1,a+(b-a)*.5,b,b+d*.012],[.022,.034,.040,.044,.040],20),'leather');e=np.cross(d,[0,0,1.]);u=np.cross(d,e);m.add(S.join(*[S.sweep([b,b+d*.10,b+d*(.13+.01*(i%3))],[.003,.006,.002],6,.5) for i in range(1)]+[S.sweep([b+e*np.cos(i*1.05)*.022+u*np.sin(i*1.05)*.022,b+d*.09+e*np.cos(i*1.05)*.026+u*np.sin(i*1.05)*.026,b+d*.135+e*np.cos(i*1.05)*.026+u*np.sin(i*1.05)*.026],[.003,.011,.003],8,.45) for i in range(6)]),'wood')
def flexbow(m,g='L',s=1.,tilt=(0,1,0)):
    h,_,_=m.hand(g);u=unit(V(*tilt));fr=unit(np.cross(u,[1,0,0]));q=[(.56,-.05),(.50,.02),(.36,.085),(.18,.075),(.05,.0),(0,-.006),(-.05,.0),(-.18,.075),(-.36,.085),(-.50,.02),(-.56,-.05)];m.add(S.sweep(S.curve([h+(u*a+fr*b)*s for a,b in q],60),np.interp(np.linspace(0,1,60),[0,.1,.35,.5,.65,.9,1],[.004,.011,.015,.013,.015,.011,.004])*s,12),'gold');m.add(S.rod(h+(u*.555-fr*.045)*s,h+(-u*.555-fr*.045)*s,.0022,n=6),'string')
def legs(L,Rr,**k):return dict(legL=L,legR=Rr,**k)
HEAVY=dict(width=2.2,flutes=11,roll=.20,twist=.24,memory=.003,steps=320)   # wool over seated knees: few deep folds that run aslant from hip to shin
def gorgon(m,r=.058):
    """The gorgon's head on the aegis: broad cheeks, staring eyes, grin and tongue, a ring of curls and small snakes."""
    fr=m.f.R['spine01'];n=unit(fr@V(0,.10,1));egg=[x for x in m.things if x[2]=='gorgon'][0];m.things=[x for x in m.things if x[2]!='gorgon'];c=egg[0].mean(0)-n*.014;x=unit(np.cross([0,1.,0],n));u=np.cross(n,x);k=90;t=np.linspace(0,np.pi/2,34);a=np.arange(k)/k*2*np.pi
    X=np.sin(t)[:,None]*np.cos(a);Y=np.sin(t)[:,None]*np.sin(a);b=lambda q,w,e,g:np.exp(-((X-q)/e)**2-((Y-w)/g)**2)
    z=.62*np.cos(t)[:,None]**.8+np.zeros_like(X);z=z+.22*b(-.34,.20,.15,.11)+.22*b(.34,.20,.15,.11)-.10*b(-.34,.20,.06,.05)-.10*b(.34,.20,.06,.05)+.20*b(0,.02,.13,.22)+.16*b(0,-.10,.20,.09)+.14*b(-.48,-.12,.18,.18)+.14*b(.48,-.12,.18,.18)-.20*b(0,-.38,.42,.075)+.17*b(0,-.52,.11,.20)-.10*b(0,.62,.5,.10)
    p=np.asarray(c)+(X[...,None]*x+Y[...,None]*u*1.04)*r+(z*r*.62)[...,None]*n;v=p.reshape(-1,3);i=(np.arange(33)[:,None]*k+np.arange(k)).ravel();j=(np.arange(33)[:,None]*k+(np.arange(k)+1)%k).ravel();m.add((v,np.concatenate([np.column_stack([i,i+k,j]),np.column_stack([j,i+k,j+k])])),'gorgon')
    m.add(S.join(*[S.ball(np.asarray(c)+(x*np.cos(q)+u*np.sin(q)*1.04)*r*1.05+n*.006,(.0085,.0085,.0085)) for q in np.linspace(-.35,np.pi+.35,19)]),'hair')
    for g in (-1,1):m.add(S.sweep(S.curve([np.asarray(c)+(x*g*.2-u*1.0)*r+n*.012,np.asarray(c)+(x*g*.75-u*1.25)*r+n*.010,np.asarray(c)+(x*g*1.15-u*.95)*r+n*.012,np.asarray(c)+(x*g*1.45-u*1.15)*r+n*.012],22),np.interp(np.linspace(0,1,22),[0,.7,.9,1],[.0055,.005,.0065,.003]),8),'gold')
class Things:
    """A piece without a person: horses, the sea."""
    def __init__(s):s.things=[]
    def add(s,vt,mat,bias=0.,**k):s.things.append((np.asarray(vt[0],float),np.asarray(vt[1],int),mat));return s
    def stone(s,h=.003):
        out=[]
        for v,f,m in s.things:q=v[f];vol=np.einsum('ij,ij->i',q[:,0]-q[:,0].mean(0),np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])).sum();out.append(dict(v=v.astype(np.float32),f=f.astype(np.int32),names=[m],P=np.ones((len(v),1),np.float32),kind='thing'))
        return out
def above(v,f,y):k=(v[f][...,1]>y).any(1);v,f=R.tidy(v,f[k])[:2];return v,f
def steed(**k):
    """The frieze's horse; it wants this folder's carve.py, whose name the relief workshop uses too."""
    old=sys.modules.get('carve');sys.modules['carve']=R.other('carve')
    try:return R.other('steed').steed(**k)
    finally:
        if old is None:sys.modules.pop('carve',None)
        else:sys.modules['carve']=old
def charger(t,at,yaw,rise,s=1.62,floor=-.05,**k):
    """One horse of a team, in metres of the gable; what lies under the floor (or the sea) is left out."""
    M=B.turn([0,1,0],yaw)@B.turn([1,0,0],-rise)
    for v,f,m in steed(scale=s,bridle=True,**k):
        v,f=above(v@M.T+np.asarray(at,float),f,floor)
        if len(f):t.add((v,f),{'horse':'horse','mane':'mane','eye':'horse-eye','strap':'strap','bit':'bit'}[m])
def SUN1(q):
    """B. Two horses of the Sun break out of the sea, one throws its head outwards over the cornice (Smith B)."""
    t=Things();charger(t,(-.62,-1.30,.52),62,34,turn=-10,nod=-.10,neck=(.10,.05),fine=0 if q else 1);charger(t,(-.40,-1.18,.22),80,38,turn=6,nod=-.30,neck=(.05,-.05),fine=0 if q else 1);return t
def SUN2(q):
    """C. The other two, further up (Smith C)."""
    t=Things();charger(t,(-.55,-1.16,.60),72,36,turn=-4,nod=-.28,neck=(.10,.0),fine=0 if q else 1);charger(t,(-.33,-1.02,.26),84,40,turn=8,nod=-.12,neck=(.12,.05),fine=0 if q else 1);return t
def MOON1(q):
    """O. The horse of the Moon, spent, its jaw over the edge of the cornice (Smith O; BM 1816,0610.98)."""
    t=Things();charger(t,(-.86,-.62,.66),66,-14,turn=-6,nod=.16,neck=(-.10,-.20),floor=-.30,fine=0 if q else 1);return t
def MOON2(q):
    """P. Three more heads sink behind it (two are still in the gable)."""
    t=Things()
    for x,y,z,a,n in((-.80,-.66,.42,74,.06),(-.58,-.74,.24,80,.20),(-1.10,-.50,.20,84,-.05)):charger(t,(x,y,z),a,-16,nod=n,neck=(-.05,-.18),fine=0 if q else 1)
    return t
def SEA(q,u0=-14.22,u1=-10.75,d=.90):
    """Small overlapping waves, as they are cut round the arms of Helios (Smith A; blue: Verri et al., Antiquity 97, 2023)."""
    h=.018 if q else .007;u=np.arange(u0,u1+h,h);z=np.arange(0,d+h,h);U,Z=np.meshgrid(u,z);top=.24*(14.3-abs(U));L=np.minimum(.13*R.step(u1,u1-1.3,U)+.004,top*.42+.004);rng=np.random.default_rng(4);w=gaussian_filter(rng.normal(size=U.shape),(.16/h,.22/h));w/=w.std()
    ph=U*4.6-Z*1.1+.30*np.sin(Z*7.5+U*2.2)+.16*w;c=(ph%1);rid=np.where(c<.72,(c/.72)**1.7,((1-c)/.28)**.8);fine_=(1-abs(np.sin(np.pi*(U*13+Z*5+.5*w))))**2;Y=L+np.minimum(.052,L*.60)*rid*(.8+.2*np.sin(Z*11+3*U))+np.minimum(.010,L*.1)*fine_
    n,m=U.shape;v=np.column_stack([U.ravel(),Y.ravel(),Z.ravel()]);i=(np.arange(n-1)[:,None]*m+np.arange(m-1)).ravel();f=np.concatenate([np.column_stack([i,i+m,i+1]),np.column_stack([i+1,i+m,i+m+1])]);e=(n-1)*m+np.arange(m);b=len(v);v=np.vstack([v,np.column_stack([u,np.full(m,-.02),np.full(m,d)])]);f=np.vstack([f,np.column_stack([e[:-1],b+np.arange(m-1),e[1:]]),np.column_stack([e[1:],b+np.arange(m-1),b+np.arange(1,m)])]);t=Things();t.add((v,f),'sea');return t
# --- people ---------------------------------------------------------------------------------------------------------
def ZEUS(q):
    """The lord of the gods on his throne, turned to the daughter who has just left him (conjectural; enthroned in profile on the puteal in Madrid)."""
    seat=S.box((0,.285,-.10),(.212,.285,.27));m=R.Model(god,dict(hips=(0,.665,-.03),pelvis=(-6,-2,-4),spine=(6,-4,-12),chest=(-1,-4,-22),neck=(11,-9,19),**legs(dict(foot=(.085,.10,.47),yaw=4),dict(foot=(-.09,.10,.33),yaw=-4,pitch=18)),
      armR=dict(hand=(-.25,.86,.26),elbow=(-.8,-.3,-.7),fingers=(.25,-.35,1),palm=(.3,-.9,-.1),**rod),armL=dict(hand=(.17,1.38,.35),elbow=(.7,-.8,0),fingers=(-.2,.5,.8),palm=(-.9,0,.2),**rod)),
      [('lap',dict(hem=.17,**{**HEAVY,'width':1.9,'flutes':13,'twist':.16})),('end',dict(at=on_shoulder('L'),along=(1,0,.1),face=(0,0,1),length=(.60,.38)))],'god',11,quick=q,solids=[seat])
    throne(m,.175,.25,.55,-.10,1.20,guards=False);lionstool(m,z=.42,w=.15,h=.108,d=.13);T.hold_sceptre(m,'L',up=.17);bolt(m,'R',(.25,-.25,1),1.1);return m
def ATHENA(q):
    """Born in full armour she strides away and looks back; her open hand still points to her father (conjectural; pose of the armed Athena on the puteal)."""
    m=R.Model({**girl,'height':.65,'muscle':.6},dict(hips=(.05,.84,0),pelvis=(4,3,26),spine=(4,-2,-8),chest=(1,-3,-16),neck=(9,-4,-46),**legs(dict(foot=(.46,0,.15),yaw=62,knee=(1,0,.4)),dict(foot=(-.44,0,-.10),yaw=30,pitch=38,knee=(.4,0,1))),
      armR=dict(hand=(-.53,1.40,.17),elbow=(-.3,-.9,-.3),fingers=(-1,.25,.25),palm=(.25,.75,.6),grip='relaxed'),armL=dict(hand=(.42,1.08,.12),elbow=(.7,-.3,-.7),fingers=(.3,.1,.9),palm=(-1,0,0),**rod)),
      [('peplos',dict(width=3.0,flutes=34,overfold=.52,over_belt=True,hem=.04,wind=(-15,2,-4),steps=260,press_=14,full=1.08))],('athena',{}),5,quick=q)
    T.aegis(m);gorgon(m);scaly(m);necklace(m);crest(m);T.hold_spear(m,'L',up=.54,dir=(-.10,1,-.10));shield(m,'L',.40,(.90,0,.44));return m
def HERA(q):
    """Seated in profile, her far hand holds the veil out behind her face, the bride's gesture that she has on the east frieze; the floor shows a seated figure here (Sauer)."""
    seat=S.box((0,.25,-.10),(.228,.25,.232));m=R.Model(matron,dict(hips=(0,.60,-.02),pelvis=(-4,-2,-4),spine=(5,-3,-10),chest=(2,-4,-20),neck=(8,-9,16),**legs(dict(foot=(.10,.0,.47),yaw=6),dict(foot=(-.09,0,.32),yaw=-4,pitch=20)),
      armL=dict(hand=(.34,1.42,.20),elbow=(.9,-.7,.1),fingers=(-.2,.9,.2),palm=(-.7,0,-.6),grip='pinch'),armR=dict(hand=(-.13,.76,.32),elbow=(-.9,-.3,-.4),fingers=(.45,-.25,.9),palm=(.1,-1,.1),grip='relaxed')),
      [('chiton',dict(width=2.5,flutes=46,hem=.03,press_=24,sleeves=.17,buttons=3,blouse=.04)),('lap',dict(hem=.10,**HEAVY)),
       ('sail',dict(edge=lambda s:[s.f.at['upperarm01.R']+V(.02,.10,-.13),s.headC+s.headR@(V(-.10,.36,-.46)*s.headH),s.headC+s.headR@(V(.05,.50,-.12)*s.headH),s.headC+s.headR@(V(.40,.30,-.16)*s.headH),s.hand('L')[0]+V(0,.015,0)],length=.86,width=1.3,wind=(0,0,-1.5),pins=(0,.34,.55,1),area='veil',deep=.45))],('bun',{}),21,quick=q,solids=[seat]);stool(m);diadem(m,.20);necklace(m);return m
def ARTEMIS(q):
    m=R.Model({**girl,'age':.38,'weight':.46},dict(hips=(.02,.88,.02),pelvis=(4,2,14),spine=(0,0,-6),chest=(-2,-2,-12),neck=(3,0,30),**legs(dict(foot=(.22,0,.26),yaw=30,knee=(.4,0,1)),dict(foot=(-.20,0,-.20),yaw=4,pitch=34,knee=(.1,0,1))),
      armL=dict(hand=(.38,1.18,.30),elbow=(.6,-.8,-.3),fingers=(.2,.2,1),palm=(-.9,0,.1),**rod),armR=dict(hand=(-.24,1.50,.10),elbow=(-.9,-.3,-.1),fingers=(.3,.7,-.6),palm=(.6,-.2,-.7),grip='pinch')),
      [('chiton',dict(width=2.8,flutes=46,hem=.05,overfold=.34,wind=(-6,1,-3))),],('bun',{}),41,quick=q);quiver(m);flexbow(m,'L',.95,(.10,1,-.12));return m
def NIKE(q):
    m=R.Model({**girl,'weight':.45},dict(hips=(0,1.0,0),pelvis=(34,0,-14),spine=(-6,-2,-10),chest=(-6,-4,-10),neck=(-4,-12,8),**legs(dict(foot=(.10,.36,-.52),yaw=4,pitch=62,knee=(0,0,1)),dict(foot=(-.09,.52,-.34),yaw=-4,pitch=70,knee=(0,0,1))),
      armR=dict(hand=(-.12,1.52,.56),elbow=(-.8,-.6,0),grip='pinch',fingers=(.3,.1,1),palm=(.8,-.5,0)),armL=dict(hand=(.12,1.60,.54),elbow=(.8,-.5,0),grip='pinch',fingers=(-.3,.1,1),palm=(-.8,-.5,0))),
      [('peplos',dict(width=2.2,flutes=28,overfold=.30,hem=.30,wind=(0,4,-20),steps=240))],('bun',{}),8,quick=q)
    a,_,_=m.hand('R');b,_,_=m.hand('L');T.leaves(m,(a+b)/2+V(0,.02,.04),.11,normal=(0,.75,.65),n=24);T.wings(m,up=.66,spread=.42,back=.07,aft=-.62);feathers(m);return m
def HEPHAISTOS(q):
    m=R.Model({**god,'age':.58,'muscle':.92},dict(hips=(.08,.84,-.02),pelvis=(-2,6,12),spine=(-2,8,-6),chest=(-5,6,-8),neck=(17,-6,-38),**legs(dict(foot=(.38,0,-.08),yaw=48,knee=(.7,0,.6)),dict(foot=(-.36,0,.12),yaw=-26,knee=(-.3,0,1))),
      armR=dict(hand=(-.14,1.88,-.02),elbow=(-1,.1,.2),fingers=(.4,.6,.4),palm=(.6,0,.8),**rod),armL=dict(hand=(.34,1.76,-.10),elbow=(1,.2,.2),fingers=(-.4,.6,.4),palm=(-.6,0,.8),**rod)),
      [('himation',dict(style='hips',hem=.42,width=1.9,apron=.24,flutes=18))],('citizen',{}),13,quick=q);pilos(m);axe(m);return m
def POSEIDON(q):
    """Seated in profile to the left on the stool of the gods: the floor shows a seated figure behind Hephaistos (Sauer)."""
    seat=S.box((0,.25,-.10),(.228,.25,.232));m=R.Model({**god,'weight':.56},dict(hips=(0,.60,-.02),pelvis=(-1,2,6),spine=(9,4,12),chest=(5,4,18),neck=(7,9,-18),**legs(dict(foot=(.09,0,.36),yaw=5,pitch=14),dict(foot=(-.09,0,.48),yaw=-6)),
      armR=dict(hand=(-.24,1.32,.38),elbow=(-.7,-.8,0),fingers=(.2,.5,.8),palm=(.9,0,.2),**rod),armL=dict(hand=(.27,.70,.14),elbow=(.8,-.1,-.7),fingers=(.1,-.4,1),palm=(0,-1,.1),grip='relaxed')),
      [('lap',dict(hem=.10,**{**HEAVY,'width':1.9,'flutes':13,'twist':-.16})),('end',dict(at=on_shoulder('L'),along=(.2,0,-1),face=(1,0,.2),length=(.85,.60),width=.70))],('god',{'mirror':True}),17,quick=q,solids=[seat]);stool(m);trident(m,'R',up=.22);return m
def ARES(q):
    """One foot on a rock, forearm on the thigh, the weight on his spear."""
    block=crag((-.27,0,.08),(-.01,.30,.44),9);m=R.Model(man,dict(hips=(.05,.89,-.06),pelvis=(12,-4,-10),spine=(10,2,-4),chest=(6,0,-6),neck=(-10,0,-24),**legs(dict(foot=(.11,0,-.06),yaw=18),dict(foot=(-.14,.30,.28),yaw=-12)),
      armR=dict(hand=(-.02,.96,.44),elbow=(-1,-.4,.2),fingers=(.8,-.4,.4),palm=(0,-.9,.3),grip='relaxed'),armL=dict(hand=(.38,1.46,.34),elbow=(.8,-.6,-.1),fingers=(-.2,.5,.8),palm=(-.9,0,.2),**rod)),
      [('tunic',dict(width=1.9,flutes=30,hem=.50)),('chlamys',dict(pin='R',length=1.0,width=1.5))],('general',{}),19,quick=q,solids=[block]);m.add(block,'rock');T.hold_spear(m,'L',up=.20,dir=(-.08,1,-.04));v,t=S.shield((.42,.44,-.10),unit(V(.55,.12,1)),.43);m.add((v,t),'shield');return m
def HERMES(q):
    m=R.Model(youth,dict(hips=(-.04,.86,.0),pelvis=(5,-3,-28),spine=(3,2,8),chest=(2,3,20),neck=(8,4,50),**legs(dict(foot=(.40,0,-.10),yaw=-34,pitch=36,knee=(-.4,0,1)),dict(foot=(-.42,0,.16),yaw=-64,knee=(-1,0,.4))),
      armR=dict(hand=(-.335,.915,.20),elbow=(-.7,-.3,-.6),fingers=(-.45,-.55,.70),palm=(.10,.72,.69),grip='relaxed'),armL=dict(hand=(.40,1.02,.16),elbow=(.7,-.6,-.4),fingers=(.2,.2,.9),palm=(-.9,0,.1),**rod)),
      [('tunic',dict(width=1.8,flutes=28,hem=.52,wind=(8,1,-3))),('chlamys',dict(pin='R',length=.95,width=1.5,wind=(12,2,-7)))],('fillet',{}),23,quick=q);petasos(m);T.hold_herald(m,'L');return m
def APOLLO(q):
    m=R.Model({**youth,'weight':.5},dict(**T.LEG['R'],chest=(-3,0,4),neck=(4,0,34),armR=dict(hand=(-.30,.98,.24),elbow=(-.7,-.6,-.5),fingers=(.3,.1,.9),palm=(.5,-.8,0),grip='pinch'),armL=dict(hand=(.28,1.22,.16),elbow=(.7,-.8,-.2),fingers=(-.1,.9,.3),palm=(-.3,0,1),grip='relaxed')),
      [('peplos',dict(width=2.7,flutes=38,overfold=.42,hem=.03,over_belt=True)),('end',dict(at=on_shoulder('R'),along=(1,0,-.1),face=(0,0,-1),length=(1.15,.8))),('end',dict(at=on_shoulder('L'),along=(1,0,-.1),face=(0,0,-1),length=(1.15,.8)))],('fillet',{'mirror':True}),29,quick=q);T.hat_wreath(m);kithara(m,'L');return m
def IRIS(q):
    m=R.Model(girl,dict(hips=(.03,.82,.02),pelvis=(6,3,34),spine=(0,-2,-10),chest=(-3,-3,-16),neck=(4,0,34),**legs(dict(foot=(.46,0,.17),yaw=66,knee=(1,0,.4)),dict(foot=(-.42,0,-.12),yaw=44,pitch=38,knee=(.5,0,1))),
      armL=dict(hand=(.52,1.22,.22),elbow=(.5,-.8,-.3),fingers=(.8,.3,.4),palm=(0,-.4,.9),**rod),armR=dict(hand=(-.46,1.44,.0),elbow=(-.4,-.9,-.2),grip='grip',fingers=(-.3,.8,.2),palm=(.4,0,1))),
      [('chiton',dict(width=2.8,flutes=44,hem=.10,sleeves=0,wind=(-13,2,-4),steps=240)),('sail',dict(edge=lambda s:[s.hand('R')[0]+V(0,.02,0),s.f.at['lowerarm01.R']+V(0,.02,-.10),s.f.at['spine01']+V(.02,-.02,-.20),s.f.at['upperarm01.L']+V(.04,-.10,-.14)],length=.8,width=1.4,wind=(-14,3,-6),pins=(0,1)))],('bun',{}),31,quick=q)
    T.wings(m,up=.62,spread=.46,back=.08,aft=-.52);T.hold_herald(m,'L');return m
def G(q):
    """Survives without head and arms (Smith G): hastens left, looks to Demeter and Kore; her mantle blows out behind her in both hands."""
    m=R.Model({**girl,'age':.40},dict(hips=(-.03,.80,.02),pelvis=(4,-3,-34),spine=(0,2,14),chest=(-2,5,18),neck=(3,0,-46),**legs(dict(foot=(.43,0,-.12),yaw=-44,pitch=36,knee=(-.5,0,1)),dict(foot=(-.47,0,.17),yaw=-66,knee=(-1,0,.45))),
      armL=dict(hand=(.54,1.52,-.05),elbow=(.35,-.9,-.3),grip='grip',fingers=(.35,.8,.2),palm=(-.4,0,1)),armR=dict(hand=(-.44,1.05,.12),elbow=(-.5,-.6,-.7),grip='grip',fingers=(-.7,.1,.5),palm=(.2,-.9,.3))),
      [('peplos',dict(width=2.6,flutes=30,overfold=.36,hem=.05,wind=(13,2,-5),press_=18,steps=240,full=1.10)),('sail',dict(edge=lambda s:[s.hand('R')[0]+V(0,.01,0),s.f.at['lowerarm01.R']+V(-.02,-.02,-.12),s.f.at['spine01']+V(-.05,-.10,-.24),s.f.at['upperarm01.L']+V(.02,-.02,-.20),s.f.at['lowerarm01.L']+V(.02,.0,-.12),s.hand('L')[0]+V(0,.02,0)],length=.90,width=1.8,wind=(13,3,-7)))],('fillet',{}),3,quick=q);return m
def HELIOS(q):
    """A. Rises from the sea with his arms stretched to the reins; what is lost: the head, the hands (Smith A; BM 1816,0610.94)."""
    m=R.Model({**youth,'muscle':.80,'weight':.52},dict(hips=(0,.90,0),pelvis=(12,0,0),spine=(4,0,-4),chest=(-4,0,-6),neck=(-10,0,-14),**legs(dict(foot=(.10,0,.10)),dict(foot=(-.10,0,-.10))),
      armR=dict(hand=(-.17,1.50,.66),elbow=(-.6,-.8,0),fingers=(.1,.1,1),palm=(.9,-.3,0),**rod),armL=dict(hand=(.15,1.42,.68),elbow=(.6,-.8,0),fingers=(-.1,.1,1),palm=(-.9,-.3,0),**rod)),[],('fillet',{}),51,quick=q);rays(m);v,f,w=m.skin;k=(v[f][...,1]>1.02).any(1);m.skin=(v,f[k],w);return m
def KORE(q):
    """E. On a chest beside her mother, whom she leans to and lays an arm on (Smith E: head and hands lost)."""
    seat=S.box((0,.20,-.10),(.21,.20,.20));m=R.Model({**girl,'weight':.54},dict(hips=(0,.505,-.03),pelvis=(-4,2,4),spine=(6,5,16),chest=(2,5,18),neck=(4,2,30),**legs(dict(foot=(.10,0,.40),yaw=8),dict(foot=(-.10,0,.24),yaw=-6,pitch=20)),
      armL=dict(hand=(.60,1.13,-.03),elbow=(.5,-.3,-.9),fingers=(.9,-.1,.35),palm=(.1,-1,.1),grip='relaxed'),armR=dict(hand=(-.05,.70,.34),elbow=(-.8,-.5,-.3),fingers=(.5,-.3,.8),palm=(.1,-1,.1),grip='relaxed')),
      [('peplos',dict(width=2.5,flutes=34,overfold=.30,hem=.03,press_=14)),('lap',dict(hem=.10,width=2.3,flutes=17,roll=.18))],('bun',{}),61,quick=q,solids=[seat]);m.add(coffer(.21,.40,.20),'chest');cushion(m,.205,.195,.40,-.10,.035);return m
def DEMETER(q):
    """F. Turns with lifted arm to the running girl (Smith F: head, hands and feet lost)."""
    seat=S.box((0,.235,-.10),(.21,.235,.20));m=R.Model(woman,dict(hips=(0,.575,-.03),pelvis=(-2,-2,10),spine=(4,-2,12),chest=(-2,-3,14),neck=(-4,0,36),**legs(dict(foot=(.12,.0,.38),yaw=10),dict(foot=(-.10,0,.26),yaw=-6,pitch=16)),
      armL=dict(hand=(.57,1.38,.20),elbow=(.5,-.8,-.3),fingers=(.7,.6,.35),palm=(.2,-.5,.85),grip='relaxed'),armR=dict(hand=(-.12,.80,.36),elbow=(-.8,-.5,-.3),fingers=(.4,-.2,.9),palm=(.2,-1,.1),grip='relaxed')),
      [('peplos',dict(width=2.6,flutes=36,overfold=.32,hem=.03,press_=14)),('lap',dict(hem=.10,width=2.4,flutes=18,roll=.20))],('veil',{}),62,quick=q,solids=[seat]);m.add(coffer(.21,.47,.20),'chest');cushion(m,.205,.195,.47,-.10,.035);return m
def DIONE(q):
    """L. Bends over the girl in her lap, her feet drawn back as if to rise, and draws her dress up on the shoulder (Smith L: head, right hand, left arm lost)."""
    seat=crag((-.25,0,-.34),(.24,.42,.10),21,rough=.035);m=R.Model({**woman,'weight':.58},dict(hips=(0,.52,-.05),pelvis=(12,3,6),spine=(8,4,8),chest=(4,3,8),neck=(8,2,20),**legs(dict(foot=(.13,0,.20),yaw=10,pitch=16),dict(foot=(-.10,0,.08),yaw=-4,pitch=34)),
      armR=dict(hand=(-.19,1.20,.32),elbow=(-.9,-.5,-.1),fingers=(.1,.7,-.7),palm=(.4,-.4,-.8),grip='pinch'),armL=dict(hand=(.44,.78,.36),elbow=(.8,-.4,-.4),fingers=(.6,-.3,.7),palm=(-.2,-1,.1),grip='relaxed')),
      [('chiton',dict(width=2.5,flutes=46,hem=.03,press_=24,sleeves=.17,buttons=3,blouse=.04)),('lap',dict(hem=.08,width=2.2,flutes=11,roll=.20,twist=.24,memory=.003,steps=320))],('veil',{}),63,quick=q,solids=[seat]);m.add(seat,'rock');return m
def APHRODITE(q):
    """M. Lies back in her companion's lap, one arm on it; thin linen slips from the right shoulder, a woven cloak winds about the legs (Smith M: head, hands and feet lost)."""
    bed=crag((-.62,0,-.24),(1.02,.30,.30),22,rough=.03);m=R.Model({**woman,'age':.46,'bust':.56},dict(hips=(.10,.44,.0),pelvis=(-30,-6,66),spine=(10,-14,-26),chest=(4,-12,-28),neck=(2,-4,34),**legs(dict(foot=(.98,.40,.14),yaw=84,pitch=26,knee=(.3,1,.35)),dict(foot=(.90,.36,.26),yaw=76,pitch=24,knee=(.3,1,.5))),
      armR=dict(hand=(-.52,.80,.32),elbow=(-.6,-.7,-.4),fingers=(-.2,-.2,1),palm=(.1,-1,.0),grip='relaxed'),armL=dict(hand=(.40,.66,.32),elbow=(.7,-.2,-.7),fingers=(.8,-.4,.4),palm=(0,-1,.2),grip='relaxed')),
      [('chiton',dict(width=3.0,flutes=52,hem=.40,press_=22)),('lap',dict(hem=.36,width=2.6,flutes=18,roll=.20))],('bun',{}),64,quick=q,solids=[bed]);m.add(bed,'rock');return m
def SELENE(q):
    """N. Drives her team down below the edge of the world; two bands cross on her breast (Smith N: head and arms lost)."""
    m=R.Model({**girl,'weight':.5},dict(hips=(0,.90,0),pelvis=(16,0,0),spine=(4,0,-6),chest=(0,0,-8),neck=(-4,0,-12),**legs(dict(foot=(.10,0,.12)),dict(foot=(-.10,0,-.12))),
      armR=dict(hand=(-.19,1.12,.60),elbow=(-.7,-.7,-.2),fingers=(.1,.0,1),palm=(.9,-.3,0),**rod),armL=dict(hand=(.17,1.20,.62),elbow=(.7,-.7,-.2),fingers=(-.1,.0,1),palm=(-.9,-.3,0),**rod)),
      [('peplos',dict(width=2.3,flutes=32,overfold=0,hem=.10,press_=16)),('sail',dict(edge=lambda s:[s.f.at['lowerarm01.R']+V(-.03,.0,-.06),s.f.at['upperarm01.R']+V(-.08,.04,-.16),s.f.at['spine01']+V(0,.18,-.34),s.f.at['upperarm01.L']+V(.08,.04,-.16),s.f.at['lowerarm01.L']+V(.03,.0,-.06)],length=.55,width=1.5,wind=(0,3,-12),pins=(0,1)))],('bun',{}),71,quick=q);return m
MODELS=[SEA,SUN1,SUN2,MOON1,MOON2,HELIOS,KORE,DEMETER,DIONE,APHRODITE,SELENE,ZEUS,ATHENA,HERA,ARTEMIS,NIKE,HEPHAISTOS,POSEIDON,ARES,HERMES,APOLLO,IRIS,G];ALL={f.__name__:f for f in MODELS}
def figure(name,quick=1,h=None):
    """The parts of a figure in its own metres (1.7 m tall, looks along +z), kept on disk."""
    fn=ALL[name];h=h or (.008 if quick else .003);key=hashlib.sha1((inspect.getsource(fn)+str((quick,h,VERSION))).encode()).hexdigest()[:10];p=os.path.join(KEEP,f'{name}-{key}.npz')
    if not os.path.exists(p):
        m=fn(quick);ps=m.stone(h);os.makedirs(KEEP,exist_ok=True);o={}
        for i,x in enumerate(ps):
            for a in('v','f','P'):o[f'{a}{i}']=x[a]
        o['about']=json.dumps([dict(names=x['names'],kind=x['kind'],marks=x.get('marks',[])) for x in ps]);np.savez(p[:-4]+f'.{os.getpid()}.npz',**o);os.replace(p[:-4]+f'.{os.getpid()}.npz',p)
    z=np.load(p);return [dict(a,v=z[f'v{i}'],f=z[f'f{i}'],P=z[f'P{i}']) for i,a in enumerate(json.loads(str(z['about'])))]
VERSION=11
# --- into the workshop of the statues ------------------------------------------------------------------------------------
# Place in the gable in metres: from the axis, above the floor, off the wall, turn, size against a person of 1.7 m.
PLACE=dict(HERA=(-3.28,0,.46,70,1.56),HERMES=(-2.22,0,.20,0,1.44),ZEUS=(-1.12,0,.455,84,1.97),NIKE=(.30,1.70,.24,62,.80),ATHENA=(1.10,0,.42,0,1.62),HEPHAISTOS=(2.44,0,.26,0,1.36),POSEIDON=(3.82,0,.46,-74,1.50),
 KORE=(-7.95,0,.44,-34,1.22),DEMETER=(-7.05,0,.38,-22,1.20),G=(-5.50,0,.44,0,1.26),ARTEMIS=(-4.46,0,.36,18,1.26),
 ARES=(4.95,0,.36,-26,1.30),DIONE=(7.95,0,.40,34,1.18),APHRODITE=(9.05,0,.46,4,1.22),IRIS=(5.95,0,.42,0,1.20),SELENE=(11.0,-1.20,.40,72,1.22))
FORWARD=dict(HEPHAISTOS=.13)   # metres nearer to the edge of the shelf: his raised elbow has to pass before Athena's shield, not through it
def field(_=[]):
    if not _:
        import subprocess;_.append(json.loads(subprocess.run([*(['taskpolicy','-a'] if os.path.exists('/usr/sbin/taskpolicy') else []),'node',os.path.join(here,'gable-field.mjs')],capture_output=True,text=True,check=True).stdout))
    return _[0]
def fitted(v,u,name,rise=0.,free=.055,least=.035,over=.14):
    """Room for a god in the gable: clear of the sloping cornice, whole between the wall and the edge of the shelf. The shelf is .90 m
    deep and the gods in the middle are twice life size, so the side that nobody sees is carved flatter, as the marbles are. Returns
    the change as a function of points and of frames, and says what it did."""
    g=field();room=lambda k:(g['height']-g['slope']*np.abs(u+k*v[:,0])-(rise+k*(v[:,1]-rise))).min();k=1.
    if room(1.)<free:
        a,b=.6,1.
        for _ in range(30):m=(a+b)/2;a,b=(m,b) if room(m)>=free else (a,m)
        k=a
    w=PLACE[name][2];t=k*v[:,2]-w;low=(k*(v[:,1]-rise)+rise)<.12;far,near,toe=t.min(),t.max(),(t[low].max() if low.any() else -9.);best=None
    for b in np.arange(1.,.59,-.02):
        for at in np.arange(.26,w+.12,.02):
            a=min(1.,(at-least)/-far);miss=max(0,at+b*near-g['depth']-over)+max(0,at+b*toe-g['depth']+.03);q=2.2*b+a-30*miss
            if best is None or q>best[0]:best=(q,a,b,at)
    _,a,b,at=best;x=np.linspace(far-.05,near+.05,4000);e=np.clip((x+.18)/.36,0,1);d=a+(b-a)*e*e*(3-2*e);y=np.r_[0,np.cumsum((d[1:]+d[:-1])/2*np.diff(x))];y-=np.interp(0,x,y);y+=max(at,least-np.interp(far,x,y))+FORWARD.get(name,0)
    def to(q):return np.column_stack([q[:,0]*k,(q[:,1]-rise)*k+rise,np.interp(q[:,2]*k-w,x,y)])
    def turn(q,M):return np.diag([k,k,k*np.interp(q[2]*k-w,x,d)])@M
    z=to(v);print(name,'size x',round(k,3),'room under the cornice',round(float(room(k)),3),'| depth x',round(a,2),'at the wall',round(b,2),'in front; from',round(float(z[:,2].min()),3),'to',round(float(z[:,2].max()),3),'on the shelf to',round(float(z[low,2].max()) if low.any() else 0,3),'of',round(g['depth'],3),'| across',(u+np.array([z[:,0].min(),z[:,0].max()])).round(2),'high',round(float(z[:,1].max()),3),flush=True);return to,turn
def stone(name,out,quick=0,goal=620000):
    """One god as a finished stone in gable metres, his own place at the origin: OUT/NAME.npz with v, f, names, P and marks."""
    u,y,w,yaw,sc=PLACE[name];p=figure(name,quick,None)
    p=R.placed(p,yaw,sc,(0,y,w));p=R.seen(p,1500,-.72);n=sum(len(q['f']) for q in p);o=[]
    for q in p:
        if q['kind']=='cloth' and len(q['f'])>40000 and n>goal:
            most=sum(len(x['f']) for x in p if x['kind']=='cloth');v,f=N.simplify(q['v'],q['f'],max(30000,int(len(q['f'])*(goal-(n-most))/most)))[:2];from scipy.spatial import cKDTree
            q={**q,'v':np.asarray(v,np.float32),'f':np.asarray(f,np.int32),'P':q['P'][cKDTree(q['v']).query(v,workers=4)[1]]}
        o.append(q)
    names=list(dict.fromkeys(a for q in o for a in q['names']));at=np.cumsum([0]+[len(q['v']) for q in o]);P_=np.zeros((at[-1],len(names)),np.float32)
    for q,a in zip(o,at):
        for i,nm in enumerate(q['names']):P_[a:a+len(q['v']),names.index(nm)]=np.maximum(P_[a:a+len(q['v']),names.index(nm)],q['P'][:,i])
    V_=np.concatenate([q['v'] for q in o]).astype(float);to,turn=fitted(V_,u,name,rise=y)
    if name=='ATHENA':   # the woven band only along the lower hem: on the crumpled edge of the overfold it broke up into blots
        i,j=names.index('peplos-hem'),names.index('peplos');k=V_[:,1]>.62;P_[k,j]=np.maximum(P_[k,j],P_[k,i]);P_[k,i]=0
    for q in o:q['marks']=[{**m,'at':to(np.array(m['at'])[None])[0].tolist(),'frame':turn(np.array(m['at']),np.array(m['frame'])).tolist()} for m in q.get('marks',[])]
    os.makedirs(out,exist_ok=True);np.savez(f'{out}/{name}.npz',v=to(V_).astype(np.float32),f=np.concatenate([q['f']+a for q,a in zip(o,at)]).astype(np.int32),names=np.array(names,dtype='U24'),P=P_,u=u,field=np.array([field()[x] for x in ('height','slope','depth','half')]),**rough(to(V_),np.concatenate([q['f']+a for q,a in zip(o,at)])),marks=json.dumps([m for q in o for m in q.get('marks',[])]));print(name,'stone',sum(len(q['f']) for q in o),names,flush=True)
def rough(v,f,goal=16000):
    """A plain shape of the same god: it throws shade on its neighbours and on the wall."""
    a,b=N.simplify(v,f,goal)[:2];return dict(lv=np.asarray(a,np.float32),lf=np.asarray(b,np.int32))
def load(name,out):z=np.load(f'{out}/{name}.npz');return z['v'],z['f'],[str(x) for x in z['names']],z['P'],json.loads(str(z['marks']))
def place(out,js,names,wide=10.4,nx=416,ny=52):
    """What the page needs to know: who stands where, and how much of the sky the painted wall behind them still sees."""
    import base64,stone as S_
    g=field();h,s,half,d=g['height'],g['slope'],g['half'],g['depth'];x=np.linspace(-wide,wide,nx);y=np.linspace(0,h,ny);X,Y=np.meshgrid(x,y);v=np.column_stack([X.ravel(),Y.ravel(),np.full(X.size,.03)]);i=np.arange(nx*ny).reshape(ny,nx);q=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);f=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
    V_,F_,n=[],[],0
    def put(a,b):
        nonlocal n;V_.append(np.asarray(a,np.float32));F_.append(np.asarray(b,np.int32)+n);n+=len(V_[-1])
    box=lambda *a:put(a,[[0,1,2],[0,2,3]]);box((-half,0,0),(half,0,0),(half,0,d),(-half,0,d))
    for k in(-1,1):box((0,h,0),(k*half,0,0),(k*half,0,d),(0,h,d))
    for m in names:z=np.load(f'{out}/{m}.npz');put(z['lv']+np.float32([PLACE[m][0],0,0]),z['lf'])
    reach=lambda m:(lambda z:[round(PLACE[m][0]+float(z['v'][:,0].min()),2),round(PLACE[m][0]+float(z['v'][:,0].max()),2)])(np.load(f'{out}/{m}.npz'))
    a=S_.occlusion(v,f,np.tile(np.float32([0,0,1]),(len(v),1)),extra=(np.concatenate(V_),np.concatenate(F_)))[0].reshape(ny,nx);a=gaussian_filter(a,.7);b=np.round(np.clip(a,0,1)*255).astype(np.uint8)
    open(js,'w').write("""// Written by pipeline/statues/gables.py: the middle of the Parthenon's east gable, the birth of Athena.
// gods: figure of the statue gallery, its place on the shelf, and the stretch it takes, metres from the axis (seen from the east, + to the right).
// All of this middle is lost since antiquity; who stood here, and how, is conjectural (reasons in gables.py).
export const gods=%s;
// How much sky the painted wall behind them sees: rows from the shelf upwards, 255 open. It makes the figures stand
// before the wall and not on a picture of it.
export const shade={wide:%s,nx:%d,ny:%d,data:'%s'};
"""%(json.dumps([['gable-'+m.lower(),PLACE[m][0],*reach(m)] for m in names]).replace('"',"'"),wide,nx,ny,base64.b64encode(b.tobytes()).decode()));print('placed',names,'wall sees',round(float(a.min()),2),round(float(np.median(a)),2),os.path.getsize(js),flush=True)
if __name__=='__main__':
    if sys.argv[1]=='place':place(sys.argv[2],sys.argv[3],sys.argv[4:])
    else:
        for n_ in sys.argv[2:]:stone(n_,sys.argv[1],int(os.environ.get('QUICK','0')))
