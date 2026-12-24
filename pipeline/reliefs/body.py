"""A human body that takes any shape and pose, for carving. Metres, y up, facing +z, the body's own left is +x.
Shape and bones: MakeHuman base mesh hm08 with its targets and default rig (CC0, see ATTRIBUTIONS.md)."""
import gzip,json,os,functools,numpy as np
from scipy import sparse
here=os.path.dirname(os.path.abspath(__file__))
DATA=os.path.join(here,'../../external_assets/mpfb2/unpacked/mpfb2_src/mpfb2-2.0.18/src/mpfb/data/')
unit=lambda a:np.asarray(a,float)/max(1e-9,np.linalg.norm(a))
def frame(d,n):
    """Rows: along d, the part of n square to it, and their cross product."""
    d=unit(d);n=np.asarray(n,float);n=n-d*(n@d)
    if np.linalg.norm(n)<1e-5:n=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0])
    n=unit(n);return np.array([d,n,np.cross(d,n)])
def turn(axis,deg):
    a=unit(axis);t=np.radians(deg);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def swing(a,b):
    """The shortest turn that takes direction a to b."""
    a,b=unit(a),unit(b);c=a@b
    if c<-.9999:return turn(np.cross(a,[1,0,0] if abs(a[0])<.9 else [0,1,0]),180)
    v=np.cross(a,b);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def quat(R):
    q=np.empty(4);t=np.trace(R)
    if t>0:s=np.sqrt(t+1)*2;q[:]=(.25*s,(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s)
    else:
        i=int(np.argmax(np.diag(R)));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(max(1e-12,1+R[i,i]-R[j,j]-R[k,k]))*2
        q[0]=(R[k,j]-R[j,k])/s;q[1+i]=.25*s;q[1+j]=(R[j,i]+R[i,j])/s;q[1+k]=(R[k,i]+R[i,k])/s
    return q/np.linalg.norm(q)
def part(R,t):
    """A share t of the turn R."""
    q=quat(R);q=q if q[0]>=0 else -q;a=2*np.arccos(np.clip(q[0],-1,1));return np.eye(3) if a<1e-6 else turn(q[1:],np.degrees(a*t))
def qmul(a,b):
    w,x,y,z=np.moveaxis(a,-1,0);W,X,Y,Z=np.moveaxis(b,-1,0);return np.stack([w*W-x*X-y*Y-z*Z,w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W],-1)
@functools.lru_cache(None)
def base():
    V,G,g=[],{},None;faces={}
    for l in open(DATA+'3dobjs/base.obj'):
        if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
        elif l[:2]=='g ':g=l[2:].strip()
        elif l[:2]=='f ':faces.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    V=np.array(V);rig=json.load(open(DATA+'rigs/standard/rig.default.json'));w=json.load(open(DATA+'rigs/standard/weights.default.json'))['weights']
    cubes={k:np.unique(np.concatenate(f)) for k,f in faces.items() if k.startswith('joint')}
    names=[];todo=list(rig)
    while todo:   # parents first
        for n in list(todo):
            if not rig[n]['parent'] or rig[n]['parent'] in names:names.append(n);todo.remove(n)
    r,c,d=[],[],[]
    for n,l in w.items():
        for i,x in l:r.append(i);c.append(names.index(n));d.append(x)
    W=sparse.csr_matrix((d,(r,c)),(len(V),len(names)));s=np.asarray(W.sum(1)).ravel();W=sparse.diags(1/np.maximum(s,1e-9))@W
    return dict(V=V,faces={k:np.array(f) for k,f in faces.items() if not k.startswith('joint')},rig=rig,cubes=cubes,names=names,W=W.tocsr(),bare=s<1e-6)
@functools.lru_cache(None)
def target(name):
    out=np.zeros_like(base()['V']);p=DATA+'targets/'+name+'.target.gz'
    if not os.path.exists(p):print('no target',name);return out
    for l in gzip.open(p,'rt'):
        if l[0]!='#' and l.strip():i,x,y,z=l.split();out[int(i)]=float(x),float(y),float(z)
    return out
def mix(x,stops):
    """Which named stops a value between 0 and 1 lies between, and how much of each."""
    for (a,n),(b,m) in zip(stops,stops[1:]):
        if x<=b:t=(x-a)/(b-a);return [(k,w) for k,w in((n,1-t),(m,t)) if w>1e-3]
    return [(stops[-1][1],1)]
@functools.lru_cache(None)
def shape(sex='male',age=.5,muscle=.6,weight=.5,height=.5,prop=.75,bust=.45,extra=()):
    B=base();v=B['V'].copy();ages=mix(age,[(0,'baby'),(.1875,'child'),(.5,'young'),(1,'old')])
    for a,wa in ages:
        v+=wa*target(f'macrodetails/caucasian-{sex}-{a}')
        for m,wm in mix(muscle,[(0,'minmuscle'),(.5,'averagemuscle'),(1,'maxmuscle')]):
            for q,wq in mix(weight,[(0,'minweight'),(.5,'averageweight'),(1,'maxweight')]):
                k=wa*wm*wq;v+=k*target(f'macrodetails/universal-{sex}-{a}-{m}-{q}')
                if abs(height-.5)>.02:v+=k*abs(height-.5)*2*target(f'macrodetails/height/{sex}-{a}-{m}-{q}-'+('max' if height>.5 else 'min')+'height')
                if abs(prop-.5)>.02 and a!='baby':v+=k*abs(prop-.5)*2*target(f'macrodetails/proportions/{sex}-{a}-{m}-{q}-'+('ideal' if prop>.5 else 'uncommon')+'proportions')
                if sex=='female' and a!='baby':
                    for c,wc in mix(bust,[(0,'mincup'),(.5,'averagecup'),(1,'maxcup')]):
                        n=f'breast/female-{a}-{m}-{q}-{c}-maxfirmness'
                        if os.path.exists(DATA+'targets/'+n+'.target.gz'):v+=k*wc*.8*target(n)
    for n,w in extra:v+=w*target(n)
    v=v*.1;v[:,1]-=v[B['cubes']['joint-ground'],1].mean();return v
@functools.lru_cache(None)
def finer(levels=1,group='body'):
    """Catmull-Clark as one sparse matrix, so that any pose is smoothed by a product."""
    q=base()['faces'][group];n=len(base()['V']);S=sparse.identity(n,format='csr')
    for _ in range(levels):
        e=np.concatenate([q[:,[k,(k+1)%4]] for k in range(4)]);key=np.sort(e,1);u,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel();m,E=len(q),len(u);one=np.ones
        Fp=sparse.csr_matrix((one(4*m)*.25,(np.repeat(np.arange(m),4),q.ravel())),(m,n));mid=sparse.csr_matrix((one(2*E)*.5,(np.repeat(np.arange(E),2),u.ravel())),(E,n))
        ef=sparse.csr_matrix((one(4*m),(inv,np.tile(np.arange(m),4))),(E,m));edge=cnt<2;D=sparse.diags
        Ep=D(np.where(edge,1.,.5))@mid+D(np.where(edge,0,.25))@ef@Fp
        val=np.bincount(q.ravel(),minlength=n).astype(float);vf=sparse.csr_matrix((one(4*m),(q.ravel(),np.repeat(np.arange(m),4))),(n,m));ve=sparse.csr_matrix((one(2*E),(u.ravel(),np.repeat(np.arange(E),2))),(n,E))
        rim=np.zeros(n,bool);rim[u[edge].ravel()]=True;used=val>0;nv=np.where(used,val,1.);inner=used&~rim
        Vp=D(np.where(inner,1/nv**2,0))@vf@Fp+D(np.where(inner,2/nv**2,0))@ve@mid+D(np.where(inner,(nv-3)/nv,0))
        be=sparse.csr_matrix((one(2*E),(u.ravel(),np.repeat(np.arange(E),2))),(n,E))@D(np.where(edge,1.,0.));Vp=Vp+D(np.where(rim,.25,0))@be@mid+D(np.where(rim,.5,np.where(used,0,1.)))
        S=sparse.vstack([Vp,Fp,Ep]).tocsr()@S;f,g=n+np.arange(m),n+m+inv.reshape(4,m)
        q=np.concatenate([np.column_stack([q[:,k],g[k],f,g[(k+3)%4]]) for k in range(4)]);n=S.shape[0]
    return S,q
def tris(q):return np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]])
GRIPS={ # curl of the three joints of the fingers, their spread, then the thumb: across the palm, curl
 'open':((6,8,6),4,(6,6)),'relaxed':((22,28,16),2,(16,14)),'cup':((34,38,24),0,(28,20)),'grip':((62,78,46),0,(44,42)),'rod':((56,84,50),0,(40,38)),'fist':((78,92,60),0,(52,52)),'flat':((2,4,2),1,(4,4)),'pinch':((44,46,26),0,(46,20)),'clasp':((40,42,26),0,(26,16))}
class Figure:
    """A body in a pose. Give hands and feet places to reach; elbows and knees follow a hint."""
    def __init__(s,**k):
        s.rest=shape(**k);B=base();s.B=B;s.ix={n:i for i,n in enumerate(B['names'])};s.head,s.tail={},{}
        for n in B['names']:
            for e,o in(('head',s.head),('tail',s.tail)):
                b=B['rig'][n][e];t=b['strategy'];o[n]=s.rest[B['cubes'][b['cube_name']]].mean(0) if t=='CUBE' else s.rest[b['vertex_index']] if t=='VERTEX' else s.rest[b['vertex_indices']].mean(0)
        s.R={n:np.eye(3) for n in B['names']};s.at={}
        s.tall=s.head['head'][1]
        s.kids={n:[m for m in B['names'] if B['rig'][m]['parent']==n] for n in B['names']}
    def _carry(s,root):
        """Bones that nobody turned follow their parent."""
        for c in s.kids[root]:
            s.at[c]=s.at[root]+s.R[root]@(s.head[c]-s.head[root])
            if c not in s.set:s.R[c]=s.R[root]
            s._carry(c)
    def pose(s,hips=(0,None,0),pelvis=(0,0,0),spine=(0,0,0),chest=(0,0,0),neck=(0,0,0),armL=None,armR=None,legL=None,legR=None,sit=None):
        """pelvis, spine, chest, neck: degrees of (forward, to the own left, turned to the own left)."""
        s.set=set(s.B['names'][:1]);H,R=s.head,s.R
        e=lambda a:turn([0,1,0],a[2])@turn([1,0,0],a[0])@turn([0,0,1],-a[1])
        P=e(pelvis);y=hips[1] if hips[1] is not None else H['root'][1]
        R['root']=P;s.at['root']=np.array([hips[0],y,hips[2]])+P@(H['root']-(H['upperleg01.L']+H['upperleg01.R'])/2)*1.
        base_=s.at['root']
        for j,n in enumerate(('spine05','spine04','spine03')):R[n]=P@e(np.array(spine)*(j+1)/3);s.set.add(n)
        for j,n in enumerate(('spine02','spine01')):R[n]=R['spine03']@e(np.array(chest)*(j+1)/2);s.set.add(n)
        for j,n in enumerate(('neck01','neck02','neck03','head')):R[n]=R['spine01']@e(np.array(neck)*(j+1)/4);s.set.add(n)
        s._carry('root')
        for side,a in(('L',armL),('R',armR)):
            if a:s._arm(side,**a)
        for side,a in(('L',legL),('R',legR)):
            if a:s._leg(side,**a)
        return s
    def _two(s,A,T,a,b,hint):
        d=T-A;l=np.linalg.norm(d);m=(a+b)*.998
        if l>m:T=A+d*m/l;l=m;d=T-A
        l=max(l,abs(a-b)*1.02+1e-4);u=unit(d);x=(a*a-b*b+l*l)/(2*l);h=np.sqrt(max(0,a*a-x*x));n=np.asarray(hint,float);n=n-u*(n@u);return A+u*x+unit(n)*h,T
    def _arm(s,g,hand,elbow=None,fingers=None,palm=None,grip='relaxed',shrug=0,reach=.35,curl=1.):
        H,R=s.head,s.R;k=1 if g=='L' else -1;C,U,E,W='clavicle.'+g,'upperarm01.'+g,'lowerarm01.'+g,'wrist.'+g;chest=R['spine01']
        hand=np.asarray(hand,float);a,b=np.linalg.norm(H[E]-H[U]),np.linalg.norm(H[W]-H[E])
        # The collar bone gives a little towards the hand.
        S=s.at[U];want=hand-S;rest=chest@(H[E]-H[U]);q=part(swing(rest,want),.18*reach/.35) if np.linalg.norm(want)>.05 else np.eye(3);q=turn(chest@np.array([0,0,1.]),k*shrug)@q
        R[C]=q@chest;R['shoulder01.'+g]=part(q,1.)@R[C]@np.linalg.inv(q)@q;s.set|={C,'shoulder01.'+g};s._carry(C);S=s.at[U]
        hint=np.asarray(elbow,float) if elbow is not None else chest@np.array([k*.55,-.55,-.6])
        J,T=s._two(S,hand,a,b,hint);r0,r1=H[E]-H[U],H[W]-H[E];n0=np.cross(r0,r1);d0,d1=J-S,T-J;n1=np.cross(d0,d1)
        if np.linalg.norm(n1)<1e-3*a:n1=np.cross(d0,-np.asarray(hint));
        full=frame(d0,n1).T@frame(r0,n0);s0=swing(R['shoulder01.'+g]@r0,d0)@R['shoulder01.'+g];rel=full@s0.T
        R[U]=part(rel,.45)@s0;R['upperarm02.'+g]=full;low=frame(d1,n1).T@frame(r1,n0);R[E]=low;s.set|={U,'upperarm02.'+g,E,'lowerarm02.'+g,W}
        # The hand: where the fingers point and where the palm looks.
        m=H['finger3-1.'+g]-H[W];ac=H['finger2-1.'+g]-H['finger5-1.'+g];pn=np.cross(m,ac);tip=s.tail['finger3-3.'+g]-H['finger3-1.'+g];pn=pn if tip@pn>0 else -pn
        if fingers is None and palm is None:Rh=low
        else:
            f=np.asarray(fingers if fingers is not None else d1,float);p=np.asarray(palm if palm is not None else low@pn,float);Rh=frame(f,p).T@frame(m,pn)
        rel=Rh@low.T;t=unit(d1);qr=quat(rel);qr=qr if qr[0]>=0 else -qr;ang=2*np.arctan2(qr[1:]@t,qr[0]);R['lowerarm02.'+g]=turn(t,np.degrees(ang)*.62)@low;R[E]=turn(t,np.degrees(ang)*.18)@low;R[W]=Rh
        c,sp,th=GRIPS[grip] if isinstance(grip,str) else grip;axis=unit(np.cross(m,pn))
        for i in range(2,6):
            x=np.eye(3);o=(3.5-i)*sp
            for j in range(3):
                x=x@turn(axis,c[j]*curl*(1+.06*(i-3.)))@(turn(pn,-k*o) if j==0 else np.eye(3));R[f'finger{i}-{j+1}.{g}']=Rh@x;s.set.add(f'finger{i}-{j+1}.{g}')
        x=turn(m,-k*th[0]*1.0)@turn(np.cross(m,pn),th[0]*.55)
        for j in range(3):
            x=x@turn(np.cross(s.tail[f'finger1-3.{g}']-H[f'finger1-1.{g}'],ac),-th[1]*(.4 if j==0 else 1.)*.8);R[f'finger1-{j+1}.{g}']=Rh@x;s.set.add(f'finger1-{j+1}.{g}')
        s._carry(C)
    def _leg(s,g,foot,knee=(0,0,1),yaw=0,pitch=0,toe=None,roll=0):
        """foot: the ankle's place on the ground (x, height of the sole at the heel, z); pitch lifts the heel."""
        H,R=s.head,s.R;U,K,A='upperleg01.'+g,'lowerleg01.'+g,'foot.'+g;low=H[A][1];F_=turn([0,1,0],yaw)@turn([1,0,0],pitch)@turn([0,0,1],roll)
        toe_=H['toe1-1.'+g];foot=np.asarray(foot,float)
        # A lifted heel turns about the ball of the foot.
        ball=np.array([H[A][0],0,toe_[2]]);off=F_@(H[A]-ball);T=np.array([foot[0],foot[1],foot[2]])+turn([0,1,0],yaw)@(ball-[H[A][0],0,H[A][2]])+off
        a,b=np.linalg.norm(H[K]-H[U]),np.linalg.norm(H[A]-H[K]);S=s.at[U];J,T=s._two(S,T,a,b,knee);r0,r1=H[K]-H[U],H[A]-H[K];side=np.array([1.,0,0]);d0,d1=J-S,T-J;n1=np.cross(d1,d0)
        n1=n1 if np.linalg.norm(n1)>1e-3*a*b else np.cross(np.asarray(knee,float),-d0);n1=n1 if n1@(R['root']@side)>0 else -n1
        full=frame(d0,n1).T@frame(r0,side);s0=swing(R['root']@r0,d0)@R['root'];rel=full@s0.T;R[U]=part(rel,.5)@s0;R['upperleg02.'+g]=full
        R[K]=R['lowerleg02.'+g]=frame(d1,n1).T@frame(r1,side);R[A]=F_;s.set|={U,'upperleg02.'+g,K,'lowerleg02.'+g,A};t=F_@turn([1,0,0],-(pitch if toe is None else toe)) if pitch>0 else F_
        for i in range(1,6):
            for j in range(1,4):
                n=f'toe{i}-{j}.{g}'
                if n in s.ix and j==1:R[n]=t;s.set.add(n)
        s._carry('upperleg01.'+g);s.at[A]=T;s._carry(U)
    def skin(s,W=None):
        """Every point carried by its bones (dual quaternions: no pinched joints)."""
        B=s.B;W=B['W'] if W is None else W;n=len(B['names']);q=np.array([quat(s.R[m]) for m in B['names']]);t=np.array([s.at[m]-s.R[m]@s.head[m] for m in B['names']])
        ref=q[s.ix['spine03']];q=np.where((q@ref)[:,None]<0,-q,q);d=.5*qmul(np.column_stack([np.zeros(n),t]),q);C=W.tocoo();lead=np.asarray(W.argmax(1)).ravel()
        sg=np.where(np.einsum('ij,ij->i',q[C.col],q[lead[C.row]])<0,-1.,1.);M=sparse.csr_matrix((C.data*sg,(C.row,C.col)),W.shape);Q,D=M@q,M@d;l=np.linalg.norm(Q,axis=1,keepdims=True).clip(1e-9);Q/=l;D/=l
        v=s.rest;w,r=Q[:,:1],Q[:,1:];p=v+2*np.cross(r,np.cross(r,v)+w*v);T=2*(w*D[:,1:]-D[:,:1]*r+np.cross(r,D[:,1:]));return p+T
    def joint(s,n):return s.at[n].copy()
    def end(s,n):return s.at[n]+s.R[n]@(s.tail[n]-s.head[n])
def weights_of(*names):
    """How much of each point belongs to bones whose name starts with one of these."""
    B=base();k=[i for i,n in enumerate(B['names']) if n.startswith(names)];return np.asarray(B['W'][:,k].sum(1)).ravel()
def weights_under(root):
    """How much of each point is carried by a bone or anything that hangs from it."""
    B_=base();rig=B_['rig'];under=lambda n:n==root or (bool(rig[n]['parent']) and under(rig[n]['parent']));k=[i for i,n in enumerate(B_['names']) if under(n)];return np.asarray(B_['W'][:,k].sum(1)).ravel()
