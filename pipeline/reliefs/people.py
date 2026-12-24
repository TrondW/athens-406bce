"""Whole figures for the reliefs: a posed body, a head from the casts, dress, and what the hands hold.
A figure is a list of parts {v,t,mat,uv,bias}; mat tells the painter what it is, bias lets cloth lie over skin."""
import hashlib,json,os,pickle,numpy as np
import body as B,dress as D,heads as H,shapes as S,native as N
unit=B.unit;HEADS=H.HEADS;BEARD={'god','citizen','elder','worker','old','general','silen'}
def part(v,t,mat,uv=None,bias=0.,**k):return dict(v=np.asarray(v,np.float32),t=np.asarray(t,np.int32),mat=mat,uv=None if uv is None else np.asarray(uv,np.float32),bias=bias,**k)
def cloth(s,mat,bias,fine=2,**k):
    q,m=s.fine(fine);t=s.tris(q);return part(q.reshape(-1,3),t,mat,m.reshape(-1,2),bias,size=(s.nu*s.du.max(),float(np.cumsum(s.dv.max(1))[-1])),**k)
# --- heads ---------------------------------------------------------------------------------------------
CUT={'flowers':[((-.6,-.9,.30),(.6,-.37,.8)),((-.7,-.9,-.05),(-.10,-.45,.8)),((-.7,-1.2,-1.),(.7,-.60,.8))],'diadem':[((-.7,-1.2,-.12),(-.29,.16,.7)),((-.8,-1.3,-.1),(.0,-.52,.7))],'mourner':[((-.9,-.9,-.02),(-.37,.35,.9)),((-.8,-1.2,.1),(-.2,-.52,.9))],
 'braids':[((-1,.40,-1),(1,2,1))],'silen':[((-.9,-1.3,.15),(.8,-.62,1.2)),((-.9,-1.2,-.1),(-.32,-.25,.9))],'warrior':[((.18,-.6,-.2),(1.2,.5,1.2)),((-1,-1.2,.5),(1.2,1,1.4))],'locks':[((-1.2,.62,-1.2),(1.2,2,.9)),((-1.2,-.4,-1.2),(1.2,.6,-.30)),((.52,.30,-1.2),(1.2,2,1.))],'crest':[((-1.2,-.9,-.05),(-.42,-.2,1.))]}
LONG={'veil','diadem','mourner','kore','braids','athena','crest'}
# Casts with a hole or a stranger's arm on one side get their sound half twice; a battered or cut-off face is lent from a whole one.
HALF={'diadem','veil','mourner','locks','silen'}
TRIM={'locks':lambda c:((abs(c[:,0])>.55)&(c[:,1]>.10))|((c[:,1]>.57)&(abs(c[:,0])>.10))|(c[:,1]>.70),'silen':lambda c:(c[:,1]<-.62)&(abs(c[:,0])>.20)}
LEND={'short':('fillet',lambda c:(abs(c[:,0])<.33)&(c[:,1]<.175)&(c[:,1]>-.56)&(c[:,2]>.02),lambda c:(abs(c[:,0])<.29)&(c[:,1]<.135)&(c[:,1]>-.6)&(c[:,2]>.05)),
 'flowers':('bun',lambda c:(abs(c[:,0])<.27)&(c[:,1]<-.31)&(c[:,2]>-.02),lambda c:(abs(c[:,0])<.24)&(c[:,1]<-.35)&(c[:,2]>.05))}
def _crumbs(t,least=.02):
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    k=np.round(t.reshape(-1,3)*2e4).astype(np.int64);_,i=np.unique(k,axis=0,return_inverse=True);i=i.reshape(-1,3);n=i.max()+1;_,l=connected_components(coo_matrix((np.ones(2*len(i)),(np.r_[i[:,0],i[:,1]],np.r_[i[:,1],i[:,2]])),(n,n)),False);c=np.bincount(l[i[:,0]]);return t[c[l[i[:,0]]]>least*len(t)]
# What the fit left over, read off against the plain face by eye: shift in x, y, z, then roll, yaw and pitch in degrees.
FIX={'bun':(0,.208,0,0,0,0),'flowers':(0,.03,0,0,0,0),'diadem':(.045,.05,.03,-9,0,0),'mourner':(.065,.05,.04,-10,0,0),'locks':(.01,.09,0,0,0,0),'kore':(-.05,.09,.03,0,0,0),'youth':(-.02,.09,.05,0,-25,0),
 'athena':(.09,.01,0,-11,8,0),'silen':(.06,.18,0,-6,0,-8),'god':(0,.02,0,0,0,0),'elder':(0,.03,0,0,0,0),'general':(0,.03,-.05,0,0,0)}
def _head(name):
    t=H.load(name).astype(float);c=t.mean(1);k=np.ones(len(t),bool)
    for lo,hi in CUT.get(name,[]):k&=~((c>lo)&(c<hi)).all(1)
    t=t[k]
    if name in FIX:x,y,z,r,w,q=FIX[name];t=t@(B.turn([0,0,1],r)@B.turn([0,1,0],w)@B.turn([1,0,0],q)).T+[x,y,z]
    c=t.mean(1);keep=np.linalg.norm(c*[1,.8,1],axis=1)<(1.35 if name in('crest','general','athena','warrior') else 1.05)
    if name in LONG:keep&=(c[:,1]-.25*c[:,2]>-.80)&(np.hypot(c[:,0],c[:,2])<(.62 if name!='mourner' else .58))|(c[:,1]>-.35)
    else:keep&=(c[:,1]+.35*c[:,2]>-.50)|((c[:,2]>.10)&(c[:,1]>-.86)&(abs(c[:,0])<.24) if name in BEARD else False)
    if name in HALF:keep&=c[:,0]>-.012
    if name in TRIM:keep&=~TRIM[name](c)
    t=t[keep]
    if name in HALF:t=np.concatenate([t,t[:,::-1]*[-1,1,1]])
    t=_crumbs(t)
    if name in LEND:
        o,take,leave=LEND[name];q=_head(o);t=np.concatenate([t[~leave(t.mean(1))],q[take(q.mean(1))]])
    return t
_heads={}
def head(name,mirror=False,wide=1.,tall=1.):
    if name not in _heads:_heads[name]=_head(name)
    t=_heads[name]*[wide,tall,1]
    if mirror:t=t[:,::-1]*[-1,1,1]
    return t.reshape(-1,3),np.arange(3*len(t)).reshape(-1,3)
def head_frame(f):
    v=f.rest;w=B.weights_under('head');m=np.zeros(len(v),bool);m[np.unique(f.B['faces']['body'])]=True;m&=w>.5;h=v[m];top=h[:,1].max();fr=h[abs(h[:,0])<.012];nose=fr[fr[:,2].argmax()];chin=fr[(fr[:,1]<nose[1]-.04)&(fr[:,2]>nose[2]-.06)][:,1].min();s=top-chin
    return np.array([0,(top+chin)/2,(h[:,2].max()+h[:,2].min())/2]),s
class Person:
    """body, pose: see body.py. dress: list of (garment, options). head: name or (name, options)."""
    def __init__(s,body=None,pose=None,dress=(),head='citizen',seed=1,scale_head=.90):
        s.f=f=B.Figure(**(body or {}));f.pose(**(pose or {}));s.d=D.Dress(f,seed);s.parts=[];s.at=f.at;s.sheets={}
        W=B.weights_under('head');S1,q=B.finer(1);S2,q2=B.finer(2);w2=np.asarray(S2@W).ravel();v=S2@s.d.v;t=B.tris(q2);s.parts.append(part(v,t[(w2[t]<.5).any(1)],'skin'))
        n,o=(head,{}) if isinstance(head,str) else head;o=dict(o);s.headname=n
        if n:
            c,h=head_frame(f);v,t=globals()['head'](n,**o);R=f.R['head'];s.headR,s.headH=R,h*scale_head;s.headC=f.at['head']+R@(c-f.head['head']);s.parts.append(part(s.headC+(v*s.headH)@R.T,t,'head',v[:,:2] if False else None,.0,head=n,canon=v.astype(np.float32)))
        for g,k in dress:getattr(s,'wear_'+g)(**k)
    def hp(s,x,y,z):
        """A place on the head: chin to crown is one unit, the face looks along z."""
        return s.headC+s.headR@(np.array([x,y,z],float)*s.headH)
    def hand(s,g,out=0.):
        """The middle of the closed hand, and the direction across the palm."""
        a=s.f.at;p=(a['finger3-1.'+g]+a['finger2-1.'+g]+a['finger4-1.'+g])/3;w=a['wrist.'+g];R=s.f.R['wrist.'+g];H_=s.f.head;m=H_['finger3-1.'+g]-H_['wrist.'+g];ac=H_['finger2-1.'+g]-H_['finger5-1.'+g];pn=np.cross(m,ac);tip=s.f.tail['finger3-3.'+g]-H_['finger3-1.'+g];pn=pn if tip@pn>0 else -pn;pn=unit(R@pn);ac=unit(R@ac);return p*.8+w*.2+pn*(.032+out),ac,pn
    def add(s,vt,mat,bias=0.,**k):s.parts.append(part(*vt,mat,None,bias,**k));return s
    # --- garments ---
    def wear_peplos(s,mat='cloth1',**k):
        o=D.peplos(s.d,**k)
        for i,x in enumerate(o):s.parts.append(cloth(x,mat,.012+.004*i,name=x.name))
        s.sheets['under']=o
        if k.get('belt',True):s.belt(mat='belt')
    def wear_chiton(s,mat='cloth1',**k):
        o=D.chiton(s.d,**k);[s.parts.append(cloth(x,mat,.012,name='chiton',crinkle=1)) for x in o];s.sheets['under']=o;s.belt()
    def wear_himation(s,style='man',mat='cloth2',**k):
        u=s.sheets.get('under',[]);o=D.himation(s.d,style,under=u,**k);s.sheets['over']=o
        for i,x in enumerate(o):s.parts.append(cloth(x,mat,.042+.006*i,name=x.name))
    def wear_lap(s,mat='cloth2',**k):
        o=D.lap(s.d,under=s.sheets.get('under',[]),**k);s.sheets['over']=o
        for i,x in enumerate(o):s.parts.append(cloth(x,mat,.022+.004*i,name='himation'))
    def wear_end(s,at,along,face,mat='cloth2',**k):
        a=s.f.at;p=np.array(at(s) if callable(at) else at,float);o=D.cascade(s.d,p,along,face,under=[x for q in s.sheets.values() for x in q][:3],**k);s.parts.append(cloth(o,mat,.052,name='end'))
    def wear_chlamys(s,mat='cloth2',**k):o=D.chlamys(s.d,under=s.sheets.get('under',[]),**k);s.parts.append(cloth(o,mat,.024,name='chlamys'))
    def wear_tunic(s,mat='cloth1',**k):
        k={**dict(width=1.75,flutes=26,overfold=0,hem=s.f.at['lowerleg01.L'][1]+.09,pins=.09,blouse=.07,out=.8),**k};o=D.peplos(s.d,**k);[s.parts.append(cloth(x,mat,.012,name='tunic')) for x in o];s.sheets['under']=o;s.belt()
    def wear_veil(s,mat='cloth2',**k):o=D.veil(s,**k);s.parts.append(cloth(o,mat,.030,name='veil'))
    def belt(s,mat='belt'):
        if getattr(s.d,'belt',None) is None:return
        P=s.d.belt;c=P.mean(0);q=c+(P-c)*1.02;k=np.argsort(np.arctan2(q[:,2]-c[2],q[:,0]-c[0]));q=q[k];from_=np.vstack([q[-20:],q,q[:20]]);
        from scipy.ndimage import gaussian_filter1d
        q=gaussian_filter1d(from_,9,axis=0)[20:-20][::4];q=np.vstack([q,q[:1]]);s.parts.append(part(*S.sweep(q,.014,10,.6),mat,None,.016))
    def out(s):return s.parts
def cached(key,make):
    """Figures take seconds to dress: keep them until their recipe or this code changes."""
    h=hashlib.sha1((key+''.join(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),n)).read() for n in('body.py','dress.py','native.cpp','people.py','heads.py','shapes.py'))).encode()).hexdigest()[:16];p=f'{N.WORK}/fig-{h}.pkl'
    if os.path.exists(p):return pickle.load(open(p,'rb'))
    o=make();pickle.dump(o,open(p+f'.{os.getpid()}','wb'));os.replace(p+f'.{os.getpid()}',p);return o
def turned(parts,yaw=0,scale=1.,at=(0,0,0),mirror=False,tilt=0.):
    """Place a figure: turned to the viewer's right by yaw degrees, scaled, moved, or its mirror image."""
    R=B.turn([1,0,0],tilt)@B.turn([0,1,0],yaw);o=[]
    for p in parts:
        v=p['v'].astype(float)@R.T;t=p['t']
        if mirror:v=v*[-1,1,1];t=t[:,::-1]
        o.append({**p,'v':(v*scale+np.asarray(at,float)).astype(np.float32),'t':t,'bias':p['bias']*scale})
    return o
# --- the horse -------------------------------------------------------------------------------------------
_h=None
def horse(neck=(-.25,-.2),nod=-.35,legs=((.5,-.9,-.6,-.5),(0,0,0,0),(.0,.0,0,0),(-.2,.3,.2,0)),pitch=0.,tail=(.3,.2,.1),mane=True):
    """The scanned horse on the bones of src/game/horse-body.js. legs: near hind, near fore, off hind, off fore, each a turn of
    upper leg, lower leg, cannon and hoof (radians, forward is +). It looks along +z."""
    global _h
    if _h is None:
        p=N.WORK+'/horse.json'
        _h=json.load(open(p));_h['m']=S.beast('horse_standing')
    J=_h['joints'];POLL,N1,N2=(1.44,.52),(1.0,.24),(1.22,.39);TA=[(.98,-.69),(.76,-.775),(.50,-.80)]
    def about(p,a):   # a turn in the plane of y and z about a point; + lifts what lies in front
        c,s=np.cos(a),np.sin(a);M=np.eye(3);M[0,0],M[0,1],M[1,0],M[1,1]=c,s,-s,c;q=np.array([p[0],p[1]]);M[:2,2]=q-M[:2,:2]@q;return M
    T=about((.80,-.12),pitch);M=[T,T];n1=T@about(N1,neck[0]);n2=n1@about(N2,neck[1]);M+=[n1,n2,n2@about(POLL,nod)];k=T
    for p,a in zip(TA,tail):k=k@about(p,a);M.append(k)
    for i,l in enumerate(legs):
        j=J['hind' if i%2==0 else 'fore'];k=T
        for p,a in zip(('S','E','K','F'),l):k=k@about(j[p],a);M.append(k)
    M=np.array(M);o=[]
    for (v,t),w,mat in zip(_h['m'],_h['out'],('horse','horse','horse','mane')):
        w=np.array(w).reshape(len(v),-1,2);q=np.column_stack([v[:,1],v[:,2],np.ones(len(v))]);r=np.einsum('nkij,nj->nki',M[w[...,0].astype(int)],q);r=(r*w[...,1:2]).sum(1);o.append((np.column_stack([v[:,0],r[:,0],r[:,1]])*1.2,t,mat))
    return o
