"""A mesh pressed as a walk over its skin. Every triangle hangs on an edge that is already there, so it costs one small
number; a new point is told by how far it lies from where the last two triangles would lead one to look. Where faces meet
in an edge one point has several corners (a slope for each side): the place is told once, the corners by one more number.
The reader is src/sculpt/mesh-code.js: both walk the same way, so keep them alike."""
import zlib,numpy as np
NEW,BORDER,FAR,MOST=0,255,254,40
def walk(t,point):
    """t: triangles of corners; point: which point each corner stands on. Returns the walk with everything the channels need.
    What is open lies in rings: an edge knows the one before and the one behind it, so the next point is mostly a neighbour's."""
    t=np.asarray(t,np.int64).reshape(-1,3);T=t.tolist();P=np.asarray(point,np.int64);W=P.tolist();at={}
    for i,(a,b,c) in enumerate(T):
        for x,y in((W[a],W[b]),(W[b],W[c]),(W[c],W[a])):at.setdefault((x,y),[]).append(i)
    np_=int(P.max())+1;done=[False]*len(T);new=[-1]*np_;pts=[];pref=[];ops=[];far=[];mark=[];ex=[];ey=[];eo=[];kx=[];ky=[];ko=[];pr=[];nx=[];op=[];opened={};stack=[];cursor=0;tri=[]
    mine=[-1]*len(W);seq=[];home=[];near=[];twin=[];seen=[]
    def edge(x,y,o,a,b,c):   # open for whoever has x>y
        e=len(ex);ex.append(x);ey.append(y);eo.append(o);kx.append(a);ky.append(b);ko.append(c);pr.append(e);nx.append(e);op.append(True);stack.append(e);return e
    def link(a,b):nx[a]=b;pr[b]=a
    def shut(e):op[e]=False;a,b=pr[e],nx[e];nx[a]=b;pr[b]=a
    def settle(e):   # is the other side there already? then both are done with
        q=opened.get((ey[e],ex[e]))
        while q:
            g=q.pop()
            if op[g]:shut(g);shut(e);return
        opened.setdefault((ex[e],ey[e]),[]).append(e)
    def point_(w,r):
        new[w]=len(pts);pts.append(w);pref.append(r);seen.append([]);return new[w]
    def first(w,r):
        if new[w]<0:ops.append(NEW);return point_(w,r)
        ops.append(FAR);far.append(len(pts)-1-new[w]);return new[w]
    def corner(old,p,hint,r):
        l=seen[p];k=mine[old]
        if l:
            o=([hint] if hint>=0 else [])+[c for c in reversed(l) if c!=hint]
            if k<0:mark.append(1)
            else:j=o.index(k);mark.append(0 if j==0 else j+1)
        if k<0:k=mine[old]=len(seq);seq.append(old);home.append(p);near.append(r);twin.append(l[-1] if l else -1)
        else:l.remove(k)
        l.append(k);return k
    left=len(T)
    while left:
        while stack and not op[stack[-1]]:stack.pop()
        if not stack:
            while done[cursor]:cursor+=1
            i=cursor;q=T[i];k=max(len(pts)-1,0);a=first(W[q[0]],(k,k,k));b=first(W[q[1]],(a,a,a));c=first(W[q[2]],(a,b,a))
            z=max(len(seq)-1,0);A=corner(q[0],a,-1,(z,z,z));B=corner(q[1],b,-1,(A,A,A));C=corner(q[2],c,-1,(A,B,A))
            done[i]=True;left-=1;tri.append((A,B,C));r=[edge(b,a,c,B,A,C),edge(a,c,b,A,C,B),edge(c,b,a,C,B,A)];link(r[0],r[1]);link(r[1],r[2]);link(r[2],r[0])
            for e in r:settle(e)
            continue
        e=stack.pop();x,y,o=ex[e],ey[e],eo[e];i=next((i for i in at.get((pts[x],pts[y]),()) if not done[i]),None)
        if i is None:ops.append(BORDER);shut(e);continue
        q=T[i];k=[j for j in range(3) if W[q[j]]==pts[x] and W[q[(j+1)%3]]==pts[y]][0];q=q[k:]+q[:k];w=W[q[2]];hit=-1;ahead=False
        if new[w]<0:ops.append(NEW);c=point_(w,(x,y,o))
        else:
            c=new[w];rank=0;f,g=nx[e],pr[e]
            while f!=e and rank<MOST:
                rank+=1
                if ey[f]==c:hit,ahead=f,True;break
                rank+=1
                if ex[g]==c:hit=g;break
                f,g=nx[f],pr[g]
            if hit>=0:ops.append(rank)
            else:ops.append(FAR);far.append(len(pts)-1-c)
        z=len(seq)-1;A=corner(q[0],x,kx[e],(z,z,z));B=corner(q[1],y,ky[e],(A,A,A));C=corner(q[2],c,-1,(A,B,ko[e]))
        done[i]=True;left-=1;tri.append((A,B,C));r=edge(x,c,y,A,C,B);s=edge(c,y,x,C,B,A);p,n=pr[e],nx[e];op[e]=False
        if p==e:p,n=s,r
        link(p,r);link(r,s);link(s,n)
        if hit>=0:u,v=(hit,nx[hit]) if ahead else (pr[hit],hit);link(r,v);link(u,s)
        settle(r);settle(s)
    a=lambda q,*s:np.array(q,np.int64).reshape(*s) if s else np.array(q,np.int64)
    return dict(tri=a(tri,-1,3),pts=a(pts),pref=a(pref,-1,3),seq=a(seq),near=a(near,-1,3),twin=a(twin),ops=np.array(ops,np.uint8),far=a(far),mark=np.array(mark,np.uint8))
def zig(a):return ((a<<1)^(a>>31)).astype(np.uint32)
def planes(a,wide):
    a=a.astype(np.uint32);o=[(a&255).astype(np.uint8).tobytes()]
    if wide:o.append((a>>8&255).astype(np.uint8).tobytes())
    return o
def eight(n):
    """A slope folded onto a square (octahedron), two numbers from 0 to 254."""
    n=n/np.abs(n).sum(1,keepdims=True).clip(1e-12);k=n[:,2]<0;p=n[:,:2].copy();s=np.where(n[:,:2]>=0,1.,-1.);p[k]=((1-np.abs(n[:,1::-1]))*s)[k];return np.rint((p*.5+.5)*254).astype(np.int64)
def press(t,place,channels):
    """place: whole numbers for every corner (corners at one place are one point). channels: (how, whole numbers per corner):
    how is one of mean (between the ends of the edge it hangs on), twin (the same, but a further corner is like its twin),
    like (as the first end, or its twin). Wide ones (two bytes) are written with a capital. Returns header, body, order of corners, triangles."""
    place=np.asarray(place,np.int64);_,at,point=np.unique(place,axis=0,return_index=True,return_inverse=True);point=point.reshape(-1);w=walk(t,point);r=w['pref'];q=place[at][w['pts']]
    body=[w['ops'].tobytes()]+planes(w['far'],True)+planes(w['far']>>16,False)+[w['mark'].tobytes()]
    for k in range(place.shape[1]):d=q[:,k]-(q[r[:,0],k]+q[r[:,1],k]-q[r[:,2],k]);d[0]=q[0,k];body+=planes(zig(d),True)
    n,tw=w['near'],w['twin'];again=tw>=0
    for how,v in channels:
        v=np.asarray(v,np.int64)[w['seq']];kind=how.lower();g=v[n[:,0]] if kind=='like' else (v[n[:,0]]+v[n[:,1]])>>1
        if kind!='mean':g=np.where(again,v[tw],g)
        g[0]=0;d=v-g;body+=planes(zig(d),True) if how[0].isupper() else planes(d&255,False)
    return dict(points=len(w['pts']),verts=len(w['seq']),index=3*len(w['tri']),walk=[len(w['ops']),len(w['far']),len(w['mark'])]),b''.join(body),w['seq'],w['tri']
