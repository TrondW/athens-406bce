"""Which stone is skin, hair or cloth: drawn once on pictures of each cast, then found exactly.

Every area is a few polygons on the plain views of a scan (peek.py --grid). They need not touch:
what lies between them is settled by a random walk over the surface that seldom crosses a carved
hollow (L. Grady, Random Walks for Image Segmentation, IEEE PAMI 28, 2006). So a border follows
the line the sculptor cut, and it is smooth, because it is where two chances are equal.

  python3.11 areas.py SCAN OUT.jpg     shows the result in false colours from four sides
"""
import sys,os,math,hashlib,json,numpy as np
from scipy.sparse import coo_matrix,diags
np.seterr(all='ignore')
sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
views={'f':0,'r':90,'b':180,'l':-90}
def inside(poly,x,y):
    p=np.asarray(poly,float);o=np.zeros(len(x),bool)
    for (a,b),(c,d) in zip(p,np.roll(p,-1,0)):
        t=(b>y)!=(d>y);o^=t&(x<(c-a)*(y-b)/((d-b) or 1e-12)+a)
    return o
def frame(yaw,pitch=0):
    a,b=math.radians(yaw),math.radians(pitch);r=np.array([math.cos(a),0,-math.sin(a)]);d=np.array([math.sin(a)*math.cos(b),math.sin(b),math.cos(a)*math.cos(b)]);return r,np.cross(d,r),d
def smooth(x,e,deg,k):
    x=np.asarray(x,float)
    for _ in range(k):x=np.stack([np.bincount(e[:,0],x[e[:,1],i],len(x)) for i in range(x.shape[1])],1)/deg[:,None]
    return x
def hollows(v,f,n):
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);deg=np.bincount(e[:,0],minlength=len(v)).clip(1)
    a=smooth(v,e,deg,2);b=smooth(a,e,deg,12);size=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1).mean()
    d=lambda p,q,k:np.clip(-((p-q)*n).sum(1)/(k*size),0,3)
    return e,d(v,a,.10)+d(a,b,.45)          # nought on ridges and flats
def walk(v,f,n,seeds,labels,beta=5.):
    """Chance for every corner that a walk from it ends in each area."""
    e,h=hollows(v,f,n);l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
    w=np.exp(-beta*np.maximum(h[e[:,0]],h[e[:,1]])**1.3)*(l.mean()/l.clip(l.mean()*.15))+2e-4
    N=len(v);W=coo_matrix((w,(e[:,0],e[:,1])),shape=(N,N)).tocsr();L=diags(np.asarray(W.sum(1)).ravel())-W
    known=seeds>=0;u=~known;B=np.zeros((known.sum(),labels));B[np.arange(known.sum()),seeds[known]]=1
    # Islands without a seed belong to nobody: a trace on the diagonal keeps them solvable.
    A=(L[u][:,u]+diags(np.full(u.sum(),1e-7))).tocsr();b=-(L[u][:,known]@B);M=1/A.diagonal()[:,None]
    x=np.full(b.shape,1/labels);r=b-A@x;z=M*r;p=z;rz=(r*z).sum(0);full=np.linalg.norm(b,axis=0)
    for it in range(4000):   # conjugate gradients, all areas at once
        q=A@p;a=rz/(p*q).sum(0).clip(1e-300);x=x+a*p;r=r-a*q
        if it%25==24 and (np.linalg.norm(r,axis=0)<2e-4*full).all():break
        z=M*r;k=(r*z).sum(0);p=z+p*(k/rz.clip(1e-300));rz=k
    P=np.zeros((N,labels));P[known]=B;P[u]=x;return P.clip(0,1)
def seen(v,f,yaw,pitch=0,res=1400):
    """Corners that the eye meets first from this side."""
    import peek
    r,u,d=frame(yaw,pitch);a,b=v@r,v@u;c=((a.min()+a.max())/2,(b.min()+b.max())/2);half=max(np.ptp(a),np.ptp(b))/2*1.02
    hit,z,_,_=peek.shoot(v,f,(yaw,c[0],c[1],half,pitch),res,raw=True);k=res/(2*half);x=np.clip(((a-c[0])*k+res/2).astype(int),0,res-1);y=np.clip((res/2-(b-c[1])*k).astype(int),0,res-1)
    return a,b,(v@d)>z[y,x]-.006*half
def find(name,v=None,f=None,cache=None):
    """names of the areas, and the chance of each for every corner of the scan"""
    import peek,cast_areas
    spec=cast_areas.areas[name]
    if v is None:v,f=peek.scan(name)
    key=hashlib.md5((json.dumps(spec,sort_keys=True)+str(len(v))+open(os.path.abspath(__file__)).read().split('if __name__')[0]).encode()).hexdigest()[:12]
    cache=cache or os.path.join(os.environ.get('STATUE_TMP','/Volumes/Loadstar/Code/athens-work/tmp/st/bin'),'areas-'+name+'-'+key+'.npz')
    if os.path.exists(cache):z=np.load(cache);return list(z['names']),z['P'].astype(float)
    v=v.astype(float);n=peek.normals(v,f).astype(float);names=list(spec);seeds=np.full(len(v),-1);sides={}
    for i,a in enumerate(names):
        for view,poly in spec[a]:
            yaw,pitch=(views[view],0) if isinstance(view,str) else (view if isinstance(view,(tuple,list)) else (view,0))
            if (yaw,pitch) not in sides:sides[yaw,pitch]=seen(v,f,yaw,pitch)
            x,y,first=sides[yaw,pitch];m=first&inside(poly,x,y);clash=m&(seeds>=0)&(seeds!=i)
            if clash.sum()>25:print('  ',name,a,view,'overlaps',{names[j]:int(k) for j,k in zip(*np.unique(seeds[clash],return_counts=True))})
            seeds[m&~clash]=i
    P=walk(v,f,n,seeds,len(names));np.savez(cache,names=names,P=P.astype(np.float32));return names,P
palette=np.array([(.93,.66,.50),(.42,.20,.10),(.95,.72,.25),(.70,.16,.13),(.18,.33,.62),(.35,.55,.30),(.62,.40,.70),(.80,.80,.78),(.30,.70,.72),(.95,.55,.75),(.45,.45,.45),(.75,.60,.30),(.2,.2,.2)])
if __name__=='__main__':
    import peek,time
    name,out=sys.argv[1:3];t=time.time();v,f=peek.scan(name);names,P=find(name,v,f);print(names,(P.argmax(1)[:,None]==np.arange(len(names))).sum(0),round(time.time()-t,1),'s')
    q=np.sort(P,1);sure=np.clip((q[:,-1]-q[:,-2])*6,0,1);c=palette[P.argmax(1)%len(palette)]*(.35+.65*sure[:,None]);n=peek.normals(v,f)
    lo,hi=v.min(0),v.max(0);H=float(hi[1]-lo[1]);wide=max(np.ptp(v[:,0]),np.ptp(v[:,2]))/H*1.06;more=[peek.view(s) for s in sys.argv[3:]]
    if more:peek.sheet([peek.shoot(v,f,w,1100,c,n,.05,1.) for w in more],2,out)
    else:peek.sheet([peek.shoot(v,f,(y,0,(lo[1]+hi[1])/2,H*.51,0),1500,c,n,.1,max(.5,wide)) for y in (0,90,180,-90)],4,out)
