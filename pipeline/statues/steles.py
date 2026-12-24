"""Three grave reliefs for the tombs outside the Dipylon, in the deep relief of about 410 BCE.

  python3.11 steles.py OUT.jpg NAME [yaw:x,y,half[:pitch] ...]      a first look, without Blender

Each is made of whole casts: turned, an arm bent, then pressed toward the slab the way a mason
flattens a figure, little in front and much at the back. The widest outline so stands clear of the
wall and is undercut; a face keeps its two sides, and fingers and folds overlap.
The themes are the common ones of the time (the lady and her jewel box, as for Hegeso, National
Museum Athens 3624; husband and wife; two girls: C. W. Clairmont, Classical Attic Tombstones, 1993).
The compositions are ours: conjectural. Lengths in units of the field: a two-metre cast stands about .4.
"""
import math,os,sys
import numpy as np
np.seterr(all='ignore')
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def swing(v,c,axis,a):
    """Turn points about a line through c along x, y or z, each by its own angle."""
    i,j=[(1,2),(2,0),(0,1)]['xyz'.index(axis)];q=np.array(v,float);p=q-np.array(c,float);s,k=np.sin(a),np.cos(a);q[:,i]=c[i]+p[:,i]*k-p[:,j]*s;q[:,j]=c[j]+p[:,i]*s+p[:,j]*k;return q
def chain(*fs):
    def go(v):
        for f in fs:v=f(v)
        return v
    return go
def look(turn,nod=0.,c=(0,1.70,-.035)):
    """The head turned on the neck of the maiden, and bowed."""
    return lambda v:swing(swing(v,c,'x',nod*step(1.62,1.74,v[:,1])),c,'y',turn*step(1.60,1.755,v[:,1]))
work=lambda:os.environ.get('STATUE_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/work')
_skin={}
def skin(q):
    """How surely a point of the maiden is skin: from the areas found on her (ready.py)."""
    if not _skin:
        z=np.load(os.path.join(work(),'ready/caryatid.npz'));v=z['v'][:int(z['raw'])];p=z['P'][:,[str(n) for n in z['names']].index('skin')].astype(float);lo=v.min(0)-.02;n=np.ceil((v.max(0)+.02-lo)/.004).astype(int)
        i=((v-lo)/.004).astype(int);k=np.ravel_multi_index(i.T,n);c=np.bincount(k,minlength=n.prod()).reshape(n);w=np.bincount(k,p,n.prod()).reshape(n)
        for _ in range(4):                                 # into the empty cells round about
            C,W=np.zeros_like(w),np.zeros_like(w)
            for ax in range(3):
                for d in (1,-1):C+=np.roll(c,d,ax);W+=np.roll(w,d,ax)
            m=c==0;w=np.where(m,W,w);c=np.where(m,C,c)
        _skin.update(p=np.where(c>0,w/np.maximum(c,1e-9),0).astype(np.float32),lo=lo,n=n)
    i=np.clip(((np.asarray(q)-_skin['lo'])/.004).astype(int),0,_skin['n']-1);return _skin['p'][tuple(i.T)]
forearm=lambda q:(q[:,0]<-.205)&(q[:,1]<1.30)&(q[:,1]>.70)
def loosen(q):
    """Where the hanging forearm touches the cloth behind it: a seam that must go before it can move."""
    p=skin(q);return forearm(q)&(q[:,1]<1.16)&(p>.12)&(p<.62)
def elbow(a,twist=0.,out=0.):
    """Her right forearm lifted forward by a, from the elbow, and turned about its length; the cloth stays."""
    e=np.array([-.262,1.165,-.012])
    def go(v):
        y=v[:,1];arm=forearm(v)&((skin(v)>.5)|(y>1.16));w=step(1.245,1.085,y)*arm
        if twist:
            d=np.array([-.045,-.40,.115]);d/=np.linalg.norm(d);p=v-e;t=(p@d).clip(0);g=twist*step(.05,.30,t)*arm;c,s=np.cos(g)[:,None],np.sin(g)[:,None];v=e+p*c+np.cross(d,p)*s+d*(p@d)[:,None]*(1-c)
        v=swing(v,e,'x',-a*w);return swing(v,e,'y',out*w) if out else v
    return go
def press(near,far,depth,flat=.5,power=1.9):
    """Depth into the slab: a steady part and one that grows toward the eye."""
    def go(v):
        v=np.array(v,float);t=(v[:,2]-far)/(near-far);v[:,2]=depth*(flat*t+(1-flat)*np.where(t>0,np.abs(t)**power,0));return v
    return go
# --- made pieces -------------------------------------------------------------------------------
def grid(rows,cols,at,closed=False):
    """A skin through at(i,j); rows of cols corners."""
    V=np.array([at(i,j) for i in range(rows) for j in range(cols)],float);F=[];n=cols if closed else cols-1
    for i in range(rows-1):
        for j in range(n):a,b=i*cols+j,i*cols+(j+1)%cols;F+=[[a,b,b+cols],[a,b+cols,a+cols]]
    return V,np.array(F)
def outward(v,f):
    t=v[f];c=v.mean(0);return v,(f if np.einsum('ij,ij->i',t[:,0]-c,np.cross(t[:,1]-c,t[:,2]-c)).sum()>0 else f[:,::-1])
def crown():
    """The top of her head, which on the porch is under the capital: hair drawn back from the parting."""
    def make():
        c,r=np.array([-.004,1.872,-.018]),np.array([.108,.062,.128]);m,n=26,220
        def at(i,j):
            b=(i+.02)/(m-1)*1.75;a=j/n*2*np.pi;q=np.array([np.sin(a)*np.sin(b),np.cos(b),np.cos(a)*np.sin(b)]);w=np.sin(26*a+2.2*np.sin(3*a)+3*b)+.5*np.sin(57*a+4*np.sin(2*a));part=.0045*np.exp(-(q[0]/.05)**2)*(q[2]>-.2)
            return c+r*q*(1+.018*w*np.sin(min(b,1.5)))-[0,part,0]
        return outward(*grid(m,n,at,True))
    return {'make':make,'area':'hair'}
def diadem(h=.040):
    """A low crown standing over the brow, highest in the middle."""
    def make():
        n=90;P=[]
        for k in range(4):
            row=[]
            for j in range(n):
                a=(j/(n-1)-.5)*2.9;t=max(math.cos(a/2.9*np.pi),0)**.7;e=(.112,.116,.112,.108)[k];o=.004*t*(k in(1,2));y=1.886+(0,h*t,h*t,0)[k]-.016*math.cos(a);row.append((-.004+math.sin(a)*(e+o),y+.002*(k in(1,2)),-.012+math.cos(a)*(e+.020+o)))
            P.append(row)
        P.append(P[0]);return outward(*grid(5,n,lambda i,j:P[i][j]))
    return {'make':make,'area':'crown'}
def veil(turn,nod):
    """Her mantle drawn up over the back of the head: it lies on the hair, falls from the widest place
    in folds that run from the crown to the shoulder, and goes over into the mantle on her back."""
    made={}
    def build():
        import peek
        from scipy.ndimage import gaussian_filter
        top,low,N,W=1.982,1.20,170,240;c=np.array([-.004,-.030])
        v,_=peek.scan('caryatid');v=v[(v[:,1]>low-.02)&(v[:,1]<1.87)&(abs(v[:,0])<.235)].astype(float)
        # Rows lie close over the crown, where the cloth turns fastest. Under it the hair is dressed high: an egg.
        h=(top-low)*np.linspace(0,1,N)**2.;Y=top-h;a=np.arctan2(v[:,0]-c[0],v[:,2]-c[1])%(2*np.pi);r=np.hypot(v[:,0]-c[0],v[:,2]-c[1]);R=np.zeros((N,W));i=np.clip((np.sqrt(np.clip((top-v[:,1])/(top-low),0,1))*(N-1)).round().astype(int),0,N-1);j=(a/(2*np.pi)*W).round().astype(int)%W;np.maximum.at(R,(i,j),r)
        for _ in range(3):R=np.maximum(R,np.minimum(np.roll(R,1,1),np.roll(R,-1,1)))
        R=np.where(R>0,R+.012,0);A=np.arange(W)/W*2*np.pi;q=np.sqrt(np.clip(1-np.clip(1-h/.120,0,1)**2,0,1))[:,None];R=np.maximum(R,(h<.13)[:,None]*q/np.sqrt((np.sin(A)/.141)**2+(np.cos(A)/.163)**2));R[0]=1e-4
        for q in range(W):                              # taut from the crown to the widest place
            k=0;m=np.argmax(R[:np.searchsorted(h,.16),q])
            while k<m:s=(R[k+1:m+1,q]-R[k,q])/(h[k+1:m+1]-h[k]);n=k+1+int(np.argmax(s));R[k:n+1,q]=np.interp(h[k:n+1],[h[k],h[n]],[R[k,q],R[n,q]]);k=n
        for k in range(1,N):R[k]=np.maximum(R[k],R[k-1]-.155*(h[k]-h[k-1]))   # cloth hangs; it does not follow the neck
        R=np.where(h[:,None]<.02,gaussian_filter(R,(0,3.),mode='wrap'),gaussian_filter(np.maximum(R,gaussian_filter(R,(1.5,4),mode=('nearest','wrap'))),(1.4,3.),mode=('nearest','wrap')))
        R-=.026*step(1.50,1.27,Y)[:,None]                # dives into the mantle on her back
        m=170;low_=lambda y:np.interp(y,[1.20,1.45,1.54,1.60,1.66,1.74,1.80],[2.10,1.98,1.80,1.60,1.47,1.45,1.38])     # half opening, radians from the face
        def edge(i):
            y=Y[i];d=np.interp(y,[1.80,1.86,1.92,1.982],[.031,.052,.064,.070]);k=round(W*.2);r=(R[i,k]+R[i,-k])/2;return low_(y) if y<1.79 else (math.acos(d/r) if r>d else 0.)     # an arch over the brow
        O=gaussian_filter(np.array([edge(i) for i in range(N)]),1.2,mode='nearest')
        def at(i,j,skin):
            y=Y[i];e=O[i];u=j/(m-1);b=e+(2*np.pi-2*e)*u;q=b/(2*np.pi)*W;k=int(q)%W;f=q-int(q);r=R[i,k]*(1-f)+R[i,(k+1)%W]*f;s=(top-y)/(top-low);side=min(u,1-u)*2
            d=abs(b-np.pi);fold=.0060*np.sin(13*d-9*s+.8*np.sin(3*d))*step(.05,.45,s)+.0045*np.sin(21*d-15*s+1.7)*step(.12,.6,s)+.0022*np.sin(37*d-22*s)*step(.2,.7,s)
            r+=(fold+abs(fold)*.5)*step(0,.10,side)*step(.02,.09,r)+(0,.0080)[skin]+.0045*np.exp(-(side/.03)**2)*skin
            if i==0:r=1e-4*(1+skin)
            return (c[0]+np.sin(b)*r,y+(.004+.007*skin)*math.exp(-(r/.075)**2),c[1]+np.cos(b)*r)
        o=[[at(i,j,1) for j in range(m)] for i in range(N)];w=[[at(i,j,0) for j in range(m)] for i in range(N)]
        rows=o+w[::-1];V,G=grid(len(rows),m,lambda i,j:rows[i][j]);L=len(rows);E=[]
        for i in range(N-1):                            # the two long edges, front of the cloth to its back
            a0,a1,b0,b1=i*m,(i+1)*m,(L-1-i)*m,(L-2-i)*m;z=m-1;E+=[[a0,a1,b1],[a0,b1,b0],[a0+z,b1+z,a1+z],[a0+z,b0+z,b1+z]]
        for j in range(m-1):E+=[[j,L*m-m+j,L*m-m+j+1],[j,L*m-m+j+1,j+1]]   # and the short one over the brow
        hem=np.array([[(min(j,m-1-j)/(m-1)*(2*np.pi-2*O[i])*R[i,round(W*.25)]<.017) for j in range(m)] for i in list(range(N))+list(range(N))[::-1]]).ravel()
        made['g']=outward(look(turn,nod)(V),np.concatenate([G,np.array(E)]));made['l']=(['veil','veil_edge'],np.column_stack([~hem,hem]).astype(np.float32))
    def have(k):
        # Blender's Python has neither scipy nor the scans' reader: ready.py leaves the finished cloth in a file.
        p=os.path.join(work(),'ready',f'veil{turn:+.2f}{nod:+.2f}.npz')
        if not made:
            try:build()
            except ImportError:z=np.load(p);made['g']=z['v'],z['f'];made['l']=[str(n) for n in z['names']],z['P']
            else:np.savez(p,v=made['g'][0],f=made['g'][1],names=np.array(made['l'][0]),P=made['l'][1])
        return made[k]
    return {'make':lambda:tuple(a.copy() for a in have('g')),'labels':lambda:have('l'),'ahead':lambda:have('g')}
def box(c,size,ry=0.,lid=1.15,area='box'):
    """A small chest with its lid thrown back."""
    def make():
        V,F=[],[];n=0;w,h,d=size;t=.006
        def add(x,y,z,hinge=None):
            nonlocal n
            v=np.array([(a,b,g) for a in x for b in y for g in z],float)
            if hinge is not None:v=swing(v,(0,h,-d/2),'x',np.full(8,-hinge))
            V.append(v);F.append(np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])+n);n+=8
        add((-w/2,w/2),(0,t),(-d/2,d/2))
        for s in (-1,1):add((s*w/2-t/2,s*w/2+t/2),(0,h),(-d/2,d/2));add((-w/2,w/2),(0,h),(s*d/2-t/2,s*d/2+t/2))
        add((-w/2-.004,w/2+.004),(h,h+.010),(-d/2-.002,d/2+.004),lid);add((-w/2-.006,w/2+.006),(-.008,.006),(-d/2-.006,d/2+.006))
        v=np.concatenate(V);f=np.concatenate(F);v=swing(v,(0,0,0),'y',np.full(len(v),ry))+np.array(c);return v,f
    return {'make':make,'area':area}
def slab(x,y,z,area,cell=None,rough=0.):
    """A block; cell divides its front so that hidden parts of it can go."""
    def make():
        nx=max(1,round((x[1]-x[0])/cell)) if cell else 1;ny=max(1,round((y[1]-y[0])/cell)) if cell else 1
        v,f=grid(ny+1,nx+1,lambda i,j:(x[0]+(x[1]-x[0])*j/nx,y[0]+(y[1]-y[0])*i/ny,z[1]));n=len(v)
        b=np.array([(x[0],y[0],z[0]),(x[1],y[0],z[0]),(x[1],y[1],z[0]),(x[0],y[1],z[0])],float);e=[[n,n+2,n+1],[n,n+3,n+2]]
        row=lambda i:[i*(nx+1)+j for j in range(nx+1)];col=lambda j:[i*(nx+1)+j for i in range(ny+1)]
        for line,p,q,flip in ((row(0),n,n+1,1),(row(ny),n+3,n+2,0),(col(0),n,n+3,0),(col(nx),n+1,n+2,1)):
            g=[]
            for a,c in zip(line[:-1],line[1:]):g.append([p,a,c])
            g.append([p,line[-1],q]);e+=[t[::-1] if not flip else t for t in g]
        return np.concatenate([v,b]),np.concatenate([f,np.array(e)])
    return {'make':make,'area':area}
def turned(points,area,n=40,ry=0.):
    """A lathe-turned bar: (y, radius) on an axis at x, z."""
    x,z,prof=points
    def make():
        P=[(prof[0][0],1e-4)]+list(prof)+[(prof[-1][0],1e-4)];return outward(*grid(len(P),n,lambda i,j:(x+math.sin(j/n*2*np.pi)*P[i][1],P[i][0],z+math.cos(j/n*2*np.pi)*P[i][1]),True))
    return {'make':make,'area':area}
def pillow(c,r,area,n=80,m=30,p=2.8):
    """A stuffed cushion: a rounded block that sags under her."""
    def make():
        def at(i,j):
            b=(i/(m-1)-.5)*np.pi*.998;a=j/n*2*np.pi;s=lambda q:np.sign(q)*abs(q)**(2/p);k=s(np.cos(b));return (c[0]+r[0]*k*s(np.sin(a)),c[1]+r[1]*np.sign(np.sin(b))*abs(np.sin(b))**.8,c[2]+r[2]*k*s(np.cos(a)))
        return outward(*grid(m,n,at,True))
    return {'make':make,'area':area}
def inside(poly):
    """Whether points lie in a polygon."""
    P=np.array(poly,float)
    def go(x,y):
        w=np.zeros(len(x),bool)
        for (a,b),(c,d) in zip(P,np.roll(P,-1,0)):
            m=(b>y)!=(d>y);w^=m&(x<(c-a)*(y-b)/((d-b) if d!=b else 1e-9)+a)
        return w
    return go
# --- the figures -------------------------------------------------------------------------------
def maiden(at,ry,scale,pose=(),warp=None,mirror=0,drop=True,**k):
    """The maiden of the porch without capital and plinth."""
    b=chain(*pose) if pose else None;p={'scan':'caryatid','keep':[((0,1.887,0),(0,-1,.12)),((0,.052,0),(0,1,0))],'about':(0,.055,0),'to':at,'ry':ry,'scale':scale,'warp':warp,'mirror':mirror,**k}
    if b:p['bend']=b
    if any(f.__qualname__.startswith('elbow') for f in pose):p['drop']=loosen
    return p
def with_(parts,at,ry,scale,warp,bend=None,mirror=0,about=(0,.055,0)):
    """Made pieces that go along with a cast."""
    return [{**p,'about':about,'to':at,'ry':ry,'scale':scale,'warp':warp,'mirror':mirror,**({'bend':bend} if bend else {})} for p in parts]
rock=inside([(-.03,.712),(.05,.700),(.2,.703),(.42,.735),(.50,.745),(.66,.72),(.68,.05),(.045,.05),(.045,.3),(.052,.45),(.02,.5),(.004,.56),(-.004,.60),(-.045,.66)])
def lady(q):
    """Rock and plinth of the mourning woman."""
    return rock(q[:,0],q[:,1])|(q[:,1]<.147)
def field(w,h,wall):
    """The ground of the relief and the ledge the figures stand on."""
    return [slab((-w/2,w/2),(0,h),(wall-.004,wall),'ground',.0042)]
def back(wall):
    r=4.
    return lambda:(np.float32([[-r,-r,wall-.0015],[r,-r,wall-.0015],[r,r,wall-.0015],[-r,r,wall-.0015]]),np.int32([[0,1,2],[0,2,3]]))
LARGE=2.5      # everything is built as large as the casts, so that one measure serves all statues
def enlarge(spec,wall):
    for p in spec['parts']:
        w=p.get('warp');p['warp']=(lambda v,w=w:(w(v) if w else np.array(v,float))*LARGE)
    plate=wall*LARGE+.002;spec['care']=lambda q:np.where(q[:,2]<plate,.02,1.);r=6.;z=wall*LARGE-.004;spec['stand']=lambda:(np.float32([[-r,-r,z],[r,-r,z],[r,r,z],[-r,r,z]]),np.int32([[0,1,2],[0,2,3]]));spec.update(areas=1,loose=1,fine=.8);return spec
def own(who):
    """Each figure's hair and cloth under its own name, to be coloured apart."""
    return {n:n+who for n in ('hair','band','chiton','himation','peplos','skirt','mantle')}|{'capital':'hair'+who,'rock':'himation'+who}
def mistress():
    P=press(.20,-.20,.150);S=.405;A=(.058,.0555,.0);g=lambda *p:with_(p,A,0,S,P,about=(0,.147,0));wall=.012
    # She is the old statue type of the woman in thought; the rock became a stool with a cushion.
    she={'scan':'citizen_seated_woman_KAS202','drop':lady,'about':(0,.147,0),'to':A,'ry':-.10,'scale':S,'warp':P,'least':.02,'as':own('1'),'look':{'head':0}}
    leg=lambda x,z:turned((x,z,[(.055,.020),(.075,.026),(.10,.017),(.16,.029),(.24,.036),(.30,.022),(.312,.034),(.336,.034),(.352,.022),(.42,.036),(.50,.042),(.545,.030),(.56,.040),(.60,.040)]),'seat')
    seat=[pillow((.275,.664,.0),(.315,.070,.33),'cushion'),slab((-.02,.57),(.560,.606),(-.31,.31),'seat')]+[leg(x,z) for x in (.075,.525) for z in (-.27,.27)]
    stool=[slab((-.50,.01),(.115,.147),(-.24,.24),'seat')]+[slab((x-.035,x+.035),(.055,.118),(z-.035,z+.035),'seat') for x in (-.45,-.05) for z in (-.19,.19)]
    # The girl holds out the box on her far hand and gathers her mantle with the near one.
    B=(-.212,.018,-.030);R=1.0;T=.372;turn=look(-.14,.10);pose=(turn,elbow(2.12,1.2))
    girl=[maiden(B,R,T,pose,P,1,**{'as':own('2'),'look':{'head':1}})]+with_([{**crown(),'area':'hair2'}],B,R,T,P,turn,1)+with_([box((-.262,1.355,.225),(.135,.066,.165),0.)],B,R,T,P,None,1)
    return enlarge({'parts':[she]+g(*seat)+g(*stool)+girl+[slab((-.31,.31),(0,.018),(wall-.004,.150),'ledge',.02)]+field(.62,.90,wall),'levels':[(46000,2048),(9000,1024),(1700,0)]},wall)
def prop(q):
    """The copyist's marble post behind the citizen's leg."""
    return (abs(q[:,0]-.12)<.055)&(abs(q[:,2]+.104)<.06)&(q[:,1]<.215)&(q[:,1]>.0)
def couple(capsa=None):
    """He stands in his cloak, hand on the hip; she draws near and lifts her hand to speak."""
    P=press(.165,-.165,.066);S=.392;wall=.007
    A=(.070,.016,.012);B=(-.112,.016,-.018)
    he={'scan':'sophocles_theatre','keep':[((0,.0705,0),(0,1,0))],'minus':[capsa or __import__('figures').capsa],'drop':prop,'about':(0,.0705,0),'to':A,'ry':-1.13,'scale':S,'warp':P,'as':{**own('4'),'skin':'skin4','base':'skin4','sandal':'sandal4'},'look':{'head':0}}
    turn=look(-.10,.12);pose=(turn,elbow(2.25,.6,.35))
    she=[maiden(B,1.16,S*.985,pose,P,1,**{'as':own('3'),'look':{'head':1}})]+with_([{**crown(),'area':'hair3'}],B,1.16,S*.985,P,turn,1)+with_([veil(-.10,.12)],B,1.16,S*.985,P,None,1)
    return enlarge({'parts':[he]+she+[slab((-.21,.21),(0,.016),(wall-.004,.066),'ledge',.02)]+field(.42,.92,wall),'levels':[(44000,2048),(8000,512),(1500,0)]},wall)
def sisters():
    P=press(.175,-.175,.068);wall=.007;A=(-.100,.016,.0);B=(.112,.016,-.01);S,T=.405,.345
    a=(look(-.12,.13),elbow(1.95,.6));b=(look(.06,-.10),)
    one=[maiden(A,.95,S,a,P,1,**{'as':own('5'),'look':{'head':0}})]+with_([{**crown(),'area':'hair5'},diadem()],A,.95,S,P,a[0],1);two=[maiden(B,-1.05,T,b,P,1,**{'as':own('6'),'look':{'head':1}})]+with_([{**crown(),'area':'hair6'}],B,-1.05,T,P,b[0],1)
    return enlarge({'parts':one+two+[slab((-.21,.21),(0,.016),(wall-.004,.066),'ledge',.02)]+field(.42,.92,wall),'levels':[(42000,2048),(8000,512),(1500,0)]},wall)
made={'stele-mistress':mistress,'stele-couple':couple,'stele-sisters':sisters}
# --- a first look ------------------------------------------------------------------------------
def assemble(spec,raw=True):
    """The parts put together roughly: cuts are left open."""
    import peek,place as B
    V,G,C,n=[],[],[],0;hue={'ground':(.35,.45,.58),'ledge':(.8,.78,.74),'seat':(.62,.45,.30),'cushion':(.7,.35,.3),'box':(.7,.5,.3),'crown':(.9,.7,.3),'veil':(.85,.8,.7)}
    for p in spec['parts']:
        v,f=peek.scan(p['scan']) if 'scan' in p else p['make']();m=v[f].mean(1);k=np.ones(len(f),bool)
        for a,b in p.get('keep',[]):k&=((m-np.array(a,float))@np.array(b,float))>0
        if 'drop' in p:k&=~p['drop'](m)
        for c in p.get('minus',[]):
            w,_=c['make']();lo,hi=w.min(0),w.max(0);x=(lo+hi)/2;k&=~((np.hypot(m[:,0]-x[0],m[:,2]-x[2])<(hi[0]-lo[0])/2)&(m[:,1]<hi[1]))
        v=B.placer(p)(v);f=f[k];f=f[:,::-1] if p.get('mirror') else f;V.append(v);G.append(f+n);C.append(np.tile(hue.get(p.get('area'),(.92,.90,.86)),(len(v),1)));n+=len(v)
    return np.concatenate(V).astype(np.float32),np.concatenate(G).astype(np.int32),np.concatenate(C)
if __name__=='__main__':
    sys.dont_write_bytecode=True;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
    import peek
    out,name=sys.argv[1:3];s=made[name]();v,f,c=assemble(s);h=v[:,1].max();views=[peek.view(a) for a in sys.argv[3:]] or [(0,0,1.15,1.2,0),(35,0,1.15,1.2,0),(-55,0,1.15,1.2,0)]
    peek.sheet([peek.shoot(v,f,q,1100,c,None,0,.75) for q in views],4,out);print(name,len(f),'depth',round(float(v[:,2].max()),3),v.min(0).round(3),v.max(0).round(3))
