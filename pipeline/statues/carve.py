"""The chisel's last work on a cast: eyelids, eyeballs and lips.

A scan of 400,000 triangles has corners four millimetres apart, so an eye is ten corners wide and
its lids are blurred. Here the skin of the face is cut finer and the forms every Attic head of the
later fifth century shares are carved again, true to the scan's own places: a ball under two lids
of even thickness, the upper one passing over the lower at the outer corner, a sharp fold above it,
and a clean parting between the lips (G. M. A. Richter, The Sculpture and Sculptors of the Greeks,
1970, on eyes and mouths).

  python3.11 carve.py SCAN OUT.jpg yaw:x,y,half [...]      before and after
"""
import sys,os,math,numpy as np
np.seterr(all='ignore');sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
import areas as A
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

# Seen from yaw (and pitch), in metres of the scan. eye: middle between the corners, half width,
# height of the upper and of the lower lid's edge above and below the line of the corners, roll in
# degrees, and on which side of the picture the outer corner lies (-1 left). mouth: middle of the
# parting line, half width, height of the upper lip, of the lower lip, roll,
# drop of the corners, rise of the bow on both sides of the middle.
faces={
 # The mourning woman on her rock, known as Penelope (Copenhagen KAS202, from the Vatican relief and statue).
 'citizen_seated_woman_KAS202':{'yaw':-55,'pitch':-22,'eyes':[(-.0938,1.6148,.0205,.0070,.0060,20,-1),(-.0163,1.6553,.0198,.0072,.0062,22,1)],'mouth':(-.0140,1.5534,.0285,.0062,.0092,24.5,-.0008,.0012),'heal':.8},
 # The bearded citizen in his cloak (Lateran type; the poet's portrait).
 'sophocles_theatre':{'yaw':32,'eyes':[(-.0955,1.8588,.0158,.0050,.0066,-2,-1),(-.0323,1.8588,.0166,.0050,.0068,-4,1)],'mouth':(-.0658,1.7929,.0165,.0014,.0095,1,0,.0004),'heal':0},
 # Read from the raw scan on a five millimetre grid. The old marble's mouth hangs at the corners by wear
 # and a break at her left; it is filled and cut level (heal, mouth).
 # They stand above the visitor: from below a deep parting reads as an open mouth and a round eye as a stare. So the lips are
 # closed and full with corners that do not sink, the upper lids heavy, the gaze a little lowered.
 'caryatid':{'yaw':3,'eyes':[(-.0454,1.8040,.0167,.0046,.0043,-4.0,-1),(.0268,1.8019,.0161,.0047,.0044,-3.8,1)],'mouth':(-.0086,1.7316,.0232,.0058,.0088,0,-.0026,.0013),'heal':1.,'part':.30,'lid':1.35,'gaze':(0,-.045),'slim':.86},
 # Her two sisters, the same stone with other features: fuller lips and rounder eyes; longer eyes and a narrower mouth.
 'caryatid~b':{'yaw':3,'eyes':[(-.0454,1.8034,.0160,.0050,.0045,-1.5,-1),(.0268,1.8013,.0154,.0051,.0046,-6.0,1)],'mouth':(-.0086,1.7322,.0240,.0066,.0100,0,-.0024,.0017),'heal':1.,'part':.30,'lid':1.25,'gaze':(0,-.05),'slim':.84},
 'caryatid~c':{'yaw':3,'eyes':[(-.0460,1.8046,.0176,.0043,.0040,-7.0,-1),(.0274,1.8025,.0170,.0044,.0041,-.8,1)],'mouth':(-.0086,1.7310,.0218,.0050,.0082,0,-.0030,.0009),'heal':1.,'part':.30,'lid':1.45,'gaze':(0,-.04),'slim':.86},
}
lid_top=lambda x:np.clip(1-abs(x)**2.4,0,1)**.86
lid_low=lambda x:np.clip(1-abs(x)**2.0,0,1)
def marks(name,v):
    """The marks of a face with their frames: metres of the scan along right, up and out."""
    h=faces.get(name)
    if not h:return []
    r,u,d=A.frame(h['yaw'],h.get('pitch',0));out=[]
    def place(x,y,roll,**k):
        m=np.where((abs(v@r-x)<.004)&(abs(v@u-y)<.004))[0]
        if not len(m):raise ValueError(name+': mark off the face')
        q=v[m[np.argmax(v[m]@d)]];q=q+r*(x-q@r)+u*(y-q@u);t=math.radians(roll);R=r*math.cos(t)+u*math.sin(t)
        out.append({'at':q.tolist(),'frame':np.column_stack([R,np.cross(d,R),d]).tolist(),**k})
    for x,y,w,a,b,roll,side in h['eyes']:place(x,y,roll,kind='eye',w=w,up=a,low=b,side=side,lid=h.get('lid',1.),gaze=h.get('gaze',(0.,.06)))
    if 'mouth' in h:x,y,w,a,b,roll,drop,bow=h['mouth'];place(x,y,roll,kind='mouth',w=w,up=a,low=b,drop=drop,bow=bow,part=h.get('part',1.))
    return out
def local(m,p):return (p-np.array(m['at']))@np.linalg.inv(np.array(m['frame'])).T
def finer(v,f,mask):
    """Cut the marked triangles in four and their neighbours to fit; keep the surface smooth."""
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);key=e[:,0].astype(np.int64)*len(v)+e[:,1];u,first,inv=np.unique(key,return_index=True,return_inverse=True);inv=inv.reshape(3,-1).T
    hit=np.zeros(len(u),bool);hit[inv[mask].ravel()]=True;new=np.full(len(u),-1);new[hit]=len(v)+np.arange(hit.sum());E=e[first[hit]]
    # The new corner lies a little off the edge, where a curved surface would pass (butterfly, light).
    n=vertex_normals(v,f);a,b=v[E[:,0]],v[E[:,1]];na,nb=n[E[:,0]],n[E[:,1]];mid=(a+b)/2;pa=a+(mid-a)-((mid-a)*na).sum(1)[:,None]*na;pb=b+(mid-b)-((mid-b)*nb).sum(1)[:,None]*nb;V=np.concatenate([v,mid*.35+.325*(pa+pb)])
    k=new[inv];c=(k>=0).sum(1);out=[f[c==0]];t,q=f[c==3],k[c==3];out+=[np.column_stack(x) for x in ((t[:,0],q[:,0],q[:,2]),(q[:,0],t[:,1],q[:,1]),(q[:,2],q[:,1],t[:,2]),(q[:,0],q[:,1],q[:,2]))]
    for s in range(3):
        m=(c==1)&(k[:,s]>=0);a,b,d=f[m,s],f[m,(s+1)%3],f[m,(s+2)%3];p=k[m,s];out+=[np.column_stack([a,p,d]),np.column_stack([p,b,d])]
        m=(c==2)&(k[:,s]<0);a,b,d=f[m,s],f[m,(s+1)%3],f[m,(s+2)%3];p,r=k[m,(s+1)%3],k[m,(s+2)%3];out+=[np.column_stack([a,b,p]),np.column_stack([a,p,r]),np.column_stack([r,p,d])]
    return V,np.concatenate(out)
def vertex_normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros((len(v),3))
    for k in range(3):N+=np.stack([np.bincount(f[:,k],n[:,j],len(v)) for j in range(3)],1)
    return N/np.linalg.norm(N,axis=1)[:,None].clip(1e-12)
def polish(v,f,mask,k):
    """Take the facets out of the marked skin without shrinking it (G. Taubin, 1995)."""
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);e=e[mask[e[:,0]]>0];deg=np.bincount(e[:,0],minlength=len(v)).clip(1)[:,None];p=v.copy()
    for i in range(2*k):
        q=np.stack([np.bincount(e[:,0],p[e[:,1],j],len(v)) for j in range(3)],1)/deg;p=p+(q-p)*(mask*(.5 if i%2==0 else -.52))[:,None]*(deg>1)
    return p
def heal(v,f,M,strength,cell=.0004):
    """Breaks, wear and wrinkles of the old stone are filled: there the skin follows the calm skin round it.
    Seen from the front the face is a map of heights; in the spots the height is taken from the neighbourhood,
    twice, so that a cheek keeps its roundness. Eyes, nose and lips are not asked."""
    import peek,ctypes
    from scipy.ndimage import gaussian_filter as G,map_coordinates
    B=np.array(M[0]['frame']);E=[m for m in M if m['kind']=='eye'];L=[m for m in M if m['kind']=='mouth'][0];d=B[:,2];r=np.array(E[1]['at'])-np.array(E[0]['at']);r-=d*(r@d);r/=np.linalg.norm(r);r=r if r@B[:,0]>0 else -r;u=np.cross(d,r);B=np.column_stack([r,u,d]);c=(np.array(E[0]['at'])+np.array(E[1]['at']))/2
    q=(v-c)@B;R=.125;n=round(2*R/cell);P=np.column_stack([(q[:,0]+R)/cell,(R-q[:,1])/cell,q[:,2]]).astype(np.float32).copy(order='C');z=np.full((n,n),-1e9,np.float32);t=np.full((n,n),-1,np.int32);F_=np.ascontiguousarray(f,np.int32);fp=lambda a,k:a.ctypes.data_as(ctypes.POINTER(k))
    peek.lib().raster(fp(P,ctypes.c_float),fp(F_,ctypes.c_int),len(F_),None,0,n,n,fp(z,ctypes.c_float),None,fp(t,ctypes.c_int));ok=z>-1e8;z=np.where(ok,z,0).astype(float)
    y,x=np.mgrid[0:n,0:n];x=(x+.5)*cell-R;y=R-(y+.5)*cell;gy,gx=np.gradient(G(z,2.),cell);steep=np.hypot(gx,gy);ok&=steep<2.2;facing=step(1.35,.75,G(np.minimum(steep,3.),5.))     # not round the jaw, not on hair
    egg=lambda X,Y,a,b,soft=.35:step(1+soft,1-soft,np.hypot((x-X)/a,(y-Y)/b));mx,my,_=(np.array(L['at'])-c)@B;w=L['w'];k=w/.0245;e=[((np.array(m['at'])-c)@B,m['w'],m['side']) for m in E]
    # What must not flow into its neighbours: lips, nose, eyes.
    keep=np.maximum(egg(mx,my-.05*w,w*.88,w*.50,.10),0);top=np.mean([a[0][1] for a in e])
    keep=np.maximum(keep,step(.80*w,.66*w,abs(x-mx))*step(my+.40*w,my+.52*w,y)*step(top+.2*w,top,y))
    for (X,Y,_),W,_s in e:keep=np.maximum(keep,egg(X,Y,W*.98,W*.50,.06))
    spots=[(egg(mx,(my+top)/2,3.0*w,4.6*w,.25),.0021*k,1.),(egg(mx,my-1.38*w,1.30*w,.66*w),.0062*k,1.)]                                                          # chin
    for s_ in (-1,1):spots+=[(egg(mx+s_*1.14*w,my-.14*w,.46*w,.44*w),.0052*k,1.),(egg(mx+s_*1.75*w,my+.35*w,.75*w,1.1*w),.0066*k,.9),(egg(mx+s_*.78*w,my-.60*w,.42*w,.28*w),.0038*k,.85)]
    for (X,Y,_),W,s_ in e:spots+=[(egg(X+s_*1.42*W,Y-.02*W,.42*W,.36*W),.0040*k,.95),(egg(X-s_*1.20*W,Y-.05*W,.32*W,.32*W),.0028*k,.95),(egg(X+s_*.1*W,Y-1.12*W,1.15*W,.56*W),.0050*k,.9)]
    move=np.zeros_like(z)
    for weight,sigma,much in spots:
        a=(ok*(1-keep)).astype(float)+1e-9;g=lambda q:G(q*a,sigma/cell)/G(a,sigma/cell);base=g(z);base=base+g(z-base);m=weight*much*(1-keep*.999)*facing;move+=(base-z-move)*m
    move=G(np.where(ok,move,0),1.2)*strength
    i=[P[:,1]-.5,P[:,0]-.5];h=map_coordinates(move,i,order=1,mode='constant');near=map_coordinates(z,i,order=1,mode='constant',cval=9.);return v+(h*(abs(q[:,2]-near)<.0035))[:,None]*d
def calm(v,f,M,soft,skin,raw):
    """Where the finder saw skin, the flat faces of the scan are rubbed down as with emery; hair, eyes, lips and the wings of the nose keep their edges."""
    from scipy.spatial import cKDTree
    s=np.ones(len(v));s[:len(raw)]=skin;s[len(raw):]=skin[cKDTree(raw).query(v[len(raw):],workers=4)[1]];m=soft*step(.55,.92,s)
    for k in M:
        x,y,z=(local(k,v)/k['w']).T
        if k['kind']=='eye':m=m*step(.82,1.10,np.hypot(x,y*1.7))
        else:m=m*step(.76,1.0,np.hypot(x,y*1.9))*(1-.7*step(1.15,.75,np.hypot(x/.95,(y-.95)/.55)))
    v=polish(v,f,m,44)
    # The lips are cut anew on an even bed.
    k=[q for q in M if q['kind']=='mouth'][0];x,y,z=(local(k,v)/k['w']).T;return polish(v,f,soft*step(1.5,1.1,np.hypot(x,(y+.05)*1.7))*step(.8,.5,abs(z)),16)
def face(name,v,f,levels=2,skin=None):
    """The scan with its face carved again. New corners come last, so nothing else is renumbered."""
    raw=v;M=marks(name,v)
    if not M:return v,f,M
    v=v.astype(float);at=np.array([m['at'] for m in M]);w=max(m['w'] for m in M);c=at.mean(0);R=max(np.linalg.norm(at-c,axis=1).max()+w*1.7,w*3)
    out=np.array(M[0]['frame'])[:,2]
    near=lambda p,k=1.:(np.linalg.norm(p-c-((p-c)@out)[:,None]*out,axis=1)<R*k)&((p-c)@out>-R*.75)
    for i in range(levels):v,f=finer(v,f,near(v[f].mean(1),1.35 if i==0 else 1.))
    for m in M:
        q=local(m,v[f].mean(1));W=m['w'];v,f=finer(v,f,(abs(q[:,0])<W*1.3)&(q[:,1]<m['up']+W*.45)&(q[:,1]>-m['low']-W*.35)&(abs(q[:,2])<W*1.2))
    d=np.linalg.norm(v-c-((v-c)@out)[:,None]*out,axis=1);soft=step(1.2,.85,d/R)*((v-c)@out>-R*.75);v=polish(v,f,soft,9)
    if skin is not None and faces[name].get('heal',1):v=calm(v,f,M,soft,skin,raw)
    if faces[name].get('heal',1):v=polish(heal(v,f,M,faces[name].get('heal',1)),f,soft,4)
    n=vertex_normals(v,f)
    for m in M:
        F=np.array(m['frame']);q=local(m,v);x,y,z=q.T;W=m['w'];front=(n@F[:,2]>-.15)&(abs(z)<W*1.3)
        if m['kind']=='eye':v=eye(v,m,q,F,front)
        else:v=mouth(v,m,q,F,front)
    return v,f,M
def eye(v,m,q,F,front):
    x,y,z=q.T;W,H,L=m['w'],m['up'],m['low'];s=m['side'];X=x/W
    # The surface as scanned, with the ball fitted through what lies in the opening.
    top=H*lid_top(X);low=-L*lid_low(X);o=front&(abs(X)<.86)&(y<top*.92)&(y>low*.92)
    B=np.column_stack([np.ones(o.sum()),x[o],y[o],-(x[o]**2+y[o]**2)/(2*W)]);k=np.linalg.lstsq(B.T@B+np.diag([0,0,0,1e-6]),B.T@z[o],rcond=None)[0];k[3]=np.clip(k[3],.55,.95)   # 1 = a ball as wide as the opening
    rest=z[o]-(k[1]*x[o]+k[2]*y[o]-(x[o]**2+y[o]**2)*k[3]/(2*W));k[0]=np.quantile(rest,.6)
    xe=np.clip(x,-1.08*W,1.08*W);ball=k[0]+k[1]*xe+k[2]*y-(xe**2+y**2)*k[3]/(2*W)
    # Lids: a fold of skin of even thickness that follows the ball, cut off square at its edge.
    T=.00105*(W/.017);over=np.clip(1+.55*np.exp(-((X*s-1.05)/.16)**2),1,2)
    up=y-H*lid_top(np.clip(X,-1.2,1.2)*np.where(X*s>0,.90,1.));dn=-L*lid_low(X)-y        # beyond the edge above and below; the upper lid runs on past the outer corner
    wide=.0052*(W/.017)*(1-.45*np.clip(abs(X),0,1)**2);tb=T*(1.25-.45*np.clip(abs(X),0,1.1)**2)*m.get('lid',1.)
    edge=.00028*(W/.017)
    open_=step(1.06,.94,abs(X));run=np.maximum(open_,step(1.17,1.04,X*s)*(X*s>0))     # no slit beyond the inner corner
    end=step(.90,1.10,abs(X));tb=tb*(1-end)+T*.85*end                                   # both lids are one skin beyond the corners
    zu=ball+tb*(1-run*(1-step(-edge,edge,up)))*(1-.10*step(wide*.3,wide,up)*(1-end));zl=ball+T*(.80+.05*end)*(1-np.where(X*s>0,run,open_)*(1-step(-edge,edge,dn)))     # both close at the same place
    # The skin goes over from the lid into the face as scanned.
    outside=np.where(y>0,step(wide*.62,wide*1.25,up),step(.0016,.0052,dn*(.017/W)));side_=step(1.02,1.42,abs(X));keep=np.maximum(outside,side_)
    inside_=(up<0)&(dn<0)&(abs(X)<1.);new=np.where(inside_,ball,np.where(up>=dn,zu,zl))
    fold=.00095*(W/.017)*np.exp(-((up-wide*1.02)/(.00075*(W/.017)))**2)*step(1.12,.75,abs(X))*(up>0)
    crease=.00035*(W/.017)*np.exp(-((dn-.0042*(W/.017))/(.0014*(W/.017)))**2)*step(.95,.55,abs(X))*(dn>0)
    # The inner corner has its small red flesh; the line between the lids is deep there.
    tear=.0008*(W/.017)*np.exp(-(((X*s+.97)/.10)**2+((y+.0004)/(.0012*(W/.017)))**2))
    z2=new*(1-keep)+z*keep-fold-crease-tear
    # The brow's bone stays above the fold: never push skin forward beyond the scan by more than the lid.
    reach=front&(abs(X)<1.45)&(y<H+wide*2.2)&(y>-L-.0065*(W/.017));z2=np.where(reach,z2,z);return v+(z2-z)[:,None]*F[:,2]
def parting(m,x):
    """Height of the line between the lips: the upper one hangs a little in the middle."""
    X=np.clip(x/m['w'],-1.3,1.3);return m['bow']*np.exp(-((abs(X)-.44)/.27)**2)-m['bow']*np.exp(-(.44/.27)**2)-m['drop']*abs(X)**2.2
def slim(v,skin,k,sides=((-.40,-.16),(.16,.40)),y0=.93,y1=1.47):
    """Arms without swelling: the bare arm drawn in towards its own middle, most above the elbow and at the wrist.
    k is what is left of the breadth of the upper arm; shoulder and hand stay as they are."""
    v=v.copy();y=v[:,1];S=lambda a,b,x:step(a,b,x)
    for a,b in sides:
        m=(skin>.55)&(v[:,0]>a)&(v[:,0]<b)&(y>y0-.03)&(y<y1+.03);q=v[m];ys=np.arange(y0-.02,y1+.02,.015);C=[]
        for h in ys:
            r=q[abs(q[:,1]-h)<.012]
            C.append([(np.quantile(r[:,0],.03)+np.quantile(r[:,0],.97))/2,(np.quantile(r[:,2],.03)+np.quantile(r[:,2],.97))/2] if len(r)>30 else [np.nan,np.nan])
        C=np.array(C);ok=~np.isnan(C[:,0])
        if ok.sum()<5:continue
        C=np.column_stack([np.convolve(np.pad(np.interp(ys,ys[ok],C[ok,j]),4,mode='edge'),np.ones(9)/9,'valid') for j in (0,1)])
        cx,cz=np.interp(y,ys,C[:,0]),np.interp(y,ys,C[:,1]);t=np.interp(y,[y0,.97,1.06,1.13,1.19,1.30,1.40,y1],[1,k+.02,k+.05,k+.04,k+.06,k,k+.06,1.])
        w=S(.35,.75,skin)*(v[:,0]>a-.03)*(v[:,0]<b+.03);t=1+(t-1)*w;v[:,0]=cx+(v[:,0]-cx)*t;v[:,2]=cz+(v[:,2]-cz)*t
    return v
def lips(m,X):
    """Height of the red of the upper lip and depth of the lower, across the mouth."""
    a=np.clip(abs(X),0,1);return m['up']*(1-a**1.9)**.92*(1-.20*np.exp(-(X/.15)**2)),m['low']*(1-a**2)**1.12
def mouth(v,m,q,F,front):
    """Two full forms with a clean line between them: the upper lip a flat wing on each side of its drop, the lower a
    cushion that is deepest in the middle third; the corners sink into the cheek."""
    x,y,z=q.T;W=m['w'];s=W/.0245;X=x/W;A=abs(X);d=y-parting(m,x);up,low=lips(m,X);a,b=np.clip(d/up.clip(1e-5),0,1),np.clip(-d/low.clip(1e-5),0,1);end=step(1.02,.70,A)
    form=np.where(d>0,.0008*np.sin(np.pi*a**.75)*(1-.25*np.exp(-(X/.10)**2)),.0013*np.sin(np.pi*b**.72)*np.exp(-(X/.62)**2))*s*end
    deep=(.0014*np.exp(-(d/(.00058*s))**2)+.0012*np.exp(-(d/(.0017*s))**2))*s*step(1.05,.80,A)
    deep=deep*m.get('part',1.);pit=(.4+.6*m.get('part',1.))*.0009*s*np.exp(-(((A-.97)/.12)**2+(d/(.0027*s))**2))
    rim=.00032*s*np.exp(-((d-up-.0002*s)/(.0008*s))**2)*end+.00022*s*np.exp(-((d+low)/(.0009*s))**2)*step(.75,.45,A)
    under=.0011*s*np.exp(-((d+low+.0022*s)/(.0024*s))**2)*step(.80,.20,A);groove=.0005*s*np.exp(-(X/.13)**2)*np.exp(-((d-up-.0045*s)/(.0035*s))**2)
    return v+(np.where(front&(A<1.3)&(abs(d)<.02*s),form-deep-pit+rim-under-groove,0))[:,None]*F[:,2]
hash1=lambda i,k=0.:np.mod(np.sin(i*12.9898+k*78.233)*43758.5453,1)
def strokes(t,pitch):
    """Hairs side by side across t: how close to the middle of one, and its number."""
    u=t/pitch;i=np.floor(u);return 1-abs(u-i-.5)*2,i
def painted_face(M,p):
    """How much of each place is white, iris, pupil, lash, lid, tear, brow, lip and parting. The finest brush: no line
    has one breadth from end to end. Brow and lashes are laid hair by hair (as on the Treu head, Rome, 2nd century AD:
    G. Verri, T. Opper, T. Deviese, BM Technical Research Bulletin 4, 2010; that early painters did the same is likely, not known)."""
    o={k:np.zeros(len(p)) for k in ('white','iris','ring','pupil','lash','lid','tear','brow','lips','lip2','parting')}
    put=lambda k,w:np.maximum(o[k],w,out=o[k])
    for m in M:
        q=local(m,p);x,y,z=q.T;W=m['w'];X=x/W;k=W/.017;near=abs(z)<W*1.25;fine=.00020*k
        if m['kind']=='eye':
            H,L,s=m['up'],m['low'],m['side'];up=y-H*lid_top(X);dn=-L*lid_low(X)-y;w=step(fine,-fine,np.maximum(up,dn))*(abs(X)<1.01)*near;t=X*s     # t: from the nose (-1) to the temple (1)
            g=m.get('gaze',(0.,.06));r=np.hypot(x-g[0]*W,(y-g[1]*W));R=.0066*k
            put('white',w);put('iris',w*step(R+fine,R-fine,r));put('ring',w*step(R*1.03,R*.95,r)*step(R*.70,R*.90,r));put('pupil',w*step(.0027*k+fine,.0027*k-fine,r))
            # The upper line swells from a hair's breadth at the nose to its full width past the middle and runs out beyond the corner.
            line=np.where(t>0,H*lid_top(X*.92),H*lid_top(X));e=y-line+.00022*k;b=(.00030+.00105*step(-1.0,.55,t)*step(1.20,.72,t))*k
            put('lash',near*step(-1.02,-.90,t)*step(1.17,1.05,t)*step(-.00022*k,.00010*k,e)*step(b+.0003*k,b-.0002*k,e))
            f,i=strokes(x*s+(.10-.55*t)*e*.9,.00105*k);l=(.0010+.0015*step(-.6,.75,t)*(.7+.6*hash1(i,s)))*k
            put('lash',near*step(-.85,-.55,t)*step(1.10,.98,t)*(e>0)*.62*step(l,l*.35,e)*step(.05,.75,f*(1-.45*np.clip(e/l,0,1))))
            put('lash',near*(abs(X)<.99)*(.30+.34*step(-.2,.85,t))*step(.00075*k,.00020*k,abs(dn-.00015*k)))
            f,i=strokes(x*s-.45*t*dn,.00125*k);l=.0011*k*(.6+.7*hash1(i,3.+s));put('lash',near*step(-.35,.15,t)*step(1.0,.9,t)*(dn>0)*.34*step(l,l*.3,dn)*step(.2,.8,f))
            put('lid',near*(abs(X)<1.08)*(up>0)*(1-step(.0040*k,.0072*k,up))*(.55+.45*step(-.8,.7,t)));put('tear',w*step(.17,.06,np.hypot((t+.95),(y+.0004*k)/(.012*k))))
            # The brow follows the edge of the bone: full above the inner corner, thinning to a hair at the temple.
            c=y-(.0174+.0031*np.cos((t-.10)*1.22))*k+.0034*k*np.clip(t-.10,0,2)**1.6;th=(.00038+.00168*step(-1.34,-.62,t)*step(1.72,-.30,t)**.85)*k
            lean=.45+1.7*step(-1.1,.9,t);g=np.zeros(len(p))
            for pitch,shift in ((.00092,.0),(.00066,.37)):f,i=strokes(x*s-lean*c+.0005*k*np.sin(c/(.0011*k)+shift*9)+shift*.001*k,pitch*k);j=hash1(i,7.+s+shift);g=np.maximum(g,step(.10,.95,f*(.55+.6*hash1(i,11.+shift)))*step(1.15,.45,abs(c+th*(j-.5)*.5)/(th*(.62+.55*j)))*(.55+.45*hash1(i,17.+shift)))
            put('brow',near*step(-1.27,-1.0,t)*step(1.66,1.20,t)*np.maximum(.58*np.exp(-(c/(th*.80))**2),.95*g))
        else:
            d=y-parting(m,x);s=W/.0245;A=abs(X);up,low=lips(m,X);soft=.0009*s
            a=near*(A<1.)*np.where(d>0,step(up+soft*.4,up-soft*1.4,d),step(low+soft*.8,low-soft*2.2,-d))*step(1.0,.50,A)*(.80+.20*np.exp(-(d/(.003*s))**2))     # the brush lifts towards edge and corner
            put('lips',a);put('lip2',a*np.exp(-(d/(.0028*s))**2));put('parting',near*step(1.0,.74,A)*np.exp(-(d/(.00060*s))**2))
    return o
if __name__=='__main__':
    import peek
    name,out=sys.argv[1:3];v,f=peek.scan(name);V,G,M=face(name,v,f);ims=[]
    o=painted_face(M,V);c=np.tile([.80,.74,.66],(len(V),1))
    for k,h in (('lid',(.72,.58,.50)),('lips',(.62,.33,.26)),('lip2',(.52,.22,.17)),('parting',(.28,.10,.08)),('white',(.90,.88,.84)),('iris',(.35,.20,.10)),('ring',(.12,.07,.04)),('pupil',(.02,.02,.02)),('tear',(.70,.32,.28)),('lash',(.08,.05,.04)),('brow',(.20,.12,.08))):c=c+(np.array(h)-c)*o[k][:,None]
    big=int(os.environ.get('SIZE','700'))
    for s in sys.argv[3:]:
        w=peek.view(s);ims+=([] if 'ONLY' in os.environ else [peek.shoot(v,f,w,big,None,None,.01,1.5)])+[peek.shoot(V,G,w,big,None,None,0,1.5)]+([] if 'ONLY' in os.environ else [peek.shoot(V,G,w,big,c,None,0,1.5)])
    peek.sheet(ims,3,out);print(len(f),'->',len(G))
