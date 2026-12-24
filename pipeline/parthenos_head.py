"""The head of the Athena Parthenos, taken from the Athena of Pheidias that survives best.

The cult image is lost. Its small Roman copies (Varvakeion, NM 129; Lenormant, NM 128) give the dress of the
head and not the quality of the face. The face here follows another Athena by the same sculptor, made a few
years before: the Lemnia (Pausanias 1.28.2), in the marble head of Bologna on the Dresden body, as cast for
the Royal Cast Collection in Copenhagen (scan of Statens Museum for Kunst, public domain, already in
external_assets/scans). A. Furtwaengler, Meisterwerke der griechischen Plastik (1893) 4-36.
That Athena bows and turns her head. It is lifted and turned to the front here, the neck following in a
smooth bend. The eyes of the marble are hollow for inlays, as those of the Parthenos were (Plato, Hipp. mai. 290b).
Conjectural: the use of this face for the Parthenos, the parted lips, where hair passes under the helmet.

  python3.11 pipeline/parthenos_head.py WORKDIR [look]     writes assets/sculpture/parthenos-head-face.bin
"""
import sys,os,math,json,numpy as np
np.seterr(all='ignore');sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(here,'statues'))
import peek,areas as A,carve as C
from scipy.ndimage import map_coordinates
step=C.step
YAW,PITCH,ROLL=-48,-17,4.6
MID=np.array([-.0351,1.8174])          # between the eyes, across and up in that frame
def frame():
    r,u,d=A.frame(YAW,PITCH);t=math.radians(ROLL);R=r*math.cos(t)+u*math.sin(t);return np.stack([R,np.cross(d,R),d])
def rot(axis,a):
    c,s=np.cos(a)[:,None],np.sin(a)[:,None];return c,s
def head():
    """Scan metres with the face to the front: origin between the eyes on the bridge of the nose."""
    v,f=peek.scan('athena_lemnia');v=v.astype(float);r,u,d=A.frame(YAW,PITCH);F=frame()
    p=(abs(v@r-MID[0])<.002)&(abs(v@u-MID[1])<.002);q=v[p];o=q[np.argmax(q@d)];w=(v-o)@F.T
    # Keep the head and its neck: the collar of the dress is left behind.
    near=(np.linalg.norm(w-[0,-.02,-.09],axis=1)<.33);k=near[f].all(1);f=f[k];i,j=np.unique(f,return_inverse=True);v,w,f=v[i],w[i],j.reshape(-1,3)
    # Below the jaw the turn of the head fades out along the neck, back to the stand of the body.
    # The rotation from body to face, as an axis and an angle.
    c=(np.trace(F)-1)/2;ang=math.acos(c);ax=np.array([F[2,1]-F[1,2],F[0,2]-F[2,0],F[1,0]-F[0,1]])/(2*math.sin(ang))
    jaw=lambda p:-(p[:,1]+.128)+.30*np.clip(-p[:,2]-.035,0,.2)      # below this line it is neck, at the back higher
    s=jaw(w);t=step(.0,.115,s)
    piv=np.array([0,-.115,-.105]);q=w-piv;a=(-ang*t);cs,sn=np.cos(a)[:,None],np.sin(a)[:,None]
    q=q*cs+np.cross(ax,q)*sn+ax*(q@ax)[:,None]*(1-cs);return q+piv,f,w
SCALE=4.95                               # metres of the statue for one of the scan
# Strokes on the front and on both sides, in scan metres of the lifted head (across, up); areas.walk finds the borders.
SEEDS={
 'skin':[(0,[(-.050,-.012),(-.045,.018),(-.02,.036),(0,.044),(.03,.034),(.053,.010),(.060,-.02),(.058,-.06),(.04,-.11),(0,-.12),(-.04,-.105),(-.054,-.06)]),
   (90,[(.02,-.03),(.045,-.032),(.06,-.045),(.078,-.06),(.08,-.09),(.05,-.115),(.02,-.11),(.015,-.07)]),(90,[(.086,-.022),(.10,-.017),(.101,-.035),(.09,-.048),(.084,-.04)]),(90,[(.078,-.10),(.092,-.078),(.11,-.072),(.118,-.085),(.10,-.115),(.08,-.125)]),
   (-90,[(-.02,-.03),(-.045,-.032),(-.06,-.04),(-.078,-.06),(-.08,-.09),(-.05,-.115),(-.02,-.11),(-.015,-.07)]),(-90,[(-.115,-.020),(-.126,-.017),(-.124,-.038),(-.115,-.040)]),(-90,[(-.10,-.072),(-.12,-.062),(-.138,-.072),(-.13,-.10),(-.10,-.115),(-.085,-.115)])],
 'hair':[(0,[(-.09,.03),(-.06,.050),(-.03,.060),(-.007,.061),(-.007,.053),(-.03,.051),(-.052,.036),(-.072,.008)]),(0,[(.012,.061),(.04,.055),(.07,.038),(.098,.018),(.098,.0),(.086,-.003),(.070,.017),(.046,.042),(.02,.055)]),
   (90,[(.0,.055),(.02,.036),(.05,.014),(.08,.003),(.11,-.005),(.14,-.016),(.14,-.04),(.125,-.044),(.113,-.02),(.10,-.004),(.075,-.003),(.06,-.012),(.04,.005),(.02,.024)]),
   (-90,[(0,.055),(-.02,.040),(-.05,.023),(-.08,.009),(-.12,.0),(-.15,-.011),(-.15,-.03),(-.139,-.034),(-.135,-.010),(-.11,-.001),(-.09,-.010),(-.075,-.006),(-.05,.012),(-.03,.030)])],
 'cap':[(0,[(-.07,.068),(-.04,.080),(0,.086),(.05,.076),(.085,.055),(.08,.10),(.03,.13),(-.03,.13),(-.075,.10)]),(90,[(.02,.075),(.05,.052),(.10,.026),(.15,.008),(.15,.06),(.10,.10),(.04,.11)]),(-90,[(-.02,.075),(-.06,.050),(-.12,.026),(-.15,.014),(-.15,.06),(-.10,.10),(-.04,.11)])],
}
def light(v,f,n,k=72,res=560):
    """The share of the room each corner sees: depth pictures from many sides, counted."""
    i=np.arange(k)+.5;y=1-2*i/k;a=math.pi*(1+5**.5)*i;D=np.column_stack([np.cos(a)*np.sqrt(1-y*y),y,np.sin(a)*np.sqrt(1-y*y)]);o=np.zeros(len(v));w=np.zeros(len(v));half=.30;c=(v.max(0)+v.min(0))/2
    for d in D:
        yaw=math.degrees(math.atan2(d[0],d[2]));pitch=math.degrees(math.asin(d[1]));r,u,e=A.frame(yaw,pitch)
        hit,z,_,_=peek.shoot(v,f,(yaw,c@r,c@u,half,pitch),res,n=n,raw=True);q=res/(2*half);px=np.clip((v@r-c@r)*q+res/2,0,res-1.01);py=np.clip(res/2-(v@u-c@u)*q,0,res-1.01);near=z[py.astype(int),px.astype(int)]
        g=np.clip(n@d,0,1)*(1.15+.35*d[1]);o+=g*(v@d>near-.0032);w+=g
    return o/w.clip(1e-6)
if __name__=='__main__':
    from scipy.spatial import cKDTree
    work=sys.argv[1];os.makedirs(work,exist_ok=True);v,f,w=head();n=peek.normals(v,f).astype(float)
    # Clear of the dress: a short neck, its root under the aegis.
    ax=np.array([0,0,-.105]);R=np.hypot(v[:,0],v[:,2]+.105);bad=(v[:,1]<-.172)|((v[:,1]<-.116)&(R>.0775)&((v[:,2]<-.060)|(v[:,1]<-.138)));k=~bad[f].any(1);f=f[k]
    # Only the largest piece.
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]);_,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),len(v))),directed=False);big=np.bincount(lab[f[:,0]]).argmax();f=f[lab[f[:,0]]==big]
    i,j=np.unique(f,return_inverse=True);v,f=v[i],j.reshape(-1,3);n=peek.normals(v,f).astype(float)
    names=list(SEEDS);seeds=np.full(len(v),-1)
    for q,a in enumerate(names):
        for yaw,poly in SEEDS[a]:
            x,y,first=A.seen(v,f,yaw);m=first&A.inside(poly,x,y)&(seeds<0);seeds[m]=q
    P=A.walk(v,f,n,seeds,len(names));print(dict(zip(names,(P.argmax(1)[:,None]==np.arange(len(names))).sum(0))))
    # Finer skin where lids, lips and the border of the hair need it.
    raw=v.copy();mid=lambda:v[f].mean(1);S=P[:,0]
    def grow(mask):
        global v,f,P
        V,G=C.finer(v,f,mask);d,ii=cKDTree(v).query(V[len(v):],k=2);P=np.concatenate([P,P[ii].mean(1)]);v,f=V,G
    c=mid();grow((c[:,2]>-.055)&(c[:,1]>-.125)&(c[:,1]<.045)&(abs(c[:,0])<.062)&(P[f][:,:,0].max(1)>.3))
    c=mid();eye=(np.hypot((abs(c[:,0])-.0364)/1.5,c[:,1])<.0165);lip=(np.hypot(c[:,0]/1.6,c[:,1]+.0745)<.017);grow((c[:,2]>-.05)&(eye|lip)|((P[f][:,:,0].min(1)<.7)&(P[f][:,:,0].max(1)>.3)))
    calm=step(.6,.95,P[:,0])*(1-step(.030,.020,np.hypot((abs(v[:,0])-.0364),v[:,1]*1.4)))*(1-step(.030,.022,np.hypot(v[:,0],(v[:,1]+.0745)*1.6)));v=C.polish(v,f,calm,10)
    # The marble was made to be seen turned: one side of the face lies deeper. To the front both sides are even.
    v[:,2]-=.12*v[:,0]*step(-.150,-.110,v[:,1])
    # The mouth: a clean parting where the scan has its own, lips a breath apart.
    xs=np.arange(-.0165,.0166,.0015);ys=[]
    for x0 in xs:
        c=(abs(v[:,0]-x0)<.0011)&(v[:,1]>-.0865)&(v[:,1]<-.0655)&(v[:,2]>-.05);yy,zz=v[c,1],v[c,2];k=np.polyfit(yy,zz,2);ys.append(np.average(yy,weights=np.exp((np.polyval(k,yy)-zz)/.00045)*(abs(yy+.0745-.05*0)<.0062)))
    ys=np.array(ys);roll,y0=np.polyfit(xs,ys,1);print('parting',np.round(ys,4),'roll',round(math.degrees(math.atan(roll)),2),round(y0,4))
    t=math.atan(roll);F=np.array([[math.cos(t),-math.sin(t),0],[math.sin(t),math.cos(t),0],[0,0,1]]);a=(abs(v[:,0])<.003)&(abs(v[:,1]-y0)<.003);at=np.median(v[a][:,2])
    m={'at':[0.,float(y0),float(at)],'frame':F.tolist(),'w':.0232,'up':.0066,'low':.0100,'drop':.0002,'bow':.0006,'kind':'mouth'}
    N=C.vertex_normals(v,f);q=C.local(m,v);u=C.mouth(v,m,q,F,(N[:,2]>-.15)&(abs(q[:,2])<.03));v=v+(u-v)*.55
    # A calmer nose: the restored tip of the marble is broad.
    x,y,z=v.T;s=step(-.066,-.056,y)*step(.006,-.018,y)*step(-.034,-.016,z)*step(.036,.020,abs(x));v[:,0]*=1-.15*s
    # Slender neck.
    s=step(-.105,-.145,v[:,1])*step(-.02,-.045,v[:,2]);nk=v-[0,0,-.100];v=v-np.column_stack([nk[:,0],0*x,nk[:,2]])*(.19*s)[:,None]
    N=C.vertex_normals(v,f);ao=light(v.astype(np.float32),f,N);print('light',np.quantile(ao,[.01,.1,.5,.9]))
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);deg=np.bincount(e[:,0],minlength=len(v)).clip(1);P=A.smooth(P,e,deg,14)
    drop=P[:,2]>.55;k=~drop[f].all(1);f=f[k];i,j=np.unique(f,return_inverse=True);v,f,P,ao,N=v[i],j.reshape(-1,3),P[i],ao[i],N[i]
    X=C.local(m,v);d=X[:,1]-C.parting(m,X[:,0]);up,low=C.lips(m,X[:,0]/m['w']);near=(abs(X[:,2])<.03)&(abs(X[:,0])<m['w']);L=near*np.where(d>0,step(up+.0006,up-.0010,d),step(low+.0008,low-.0018,-d))*step(1.,.6,abs(X[:,0])/m['w']);part=near*np.exp(-(d/.0009)**2)*step(1.,.7,abs(X[:,0])/m['w'])
    x,y,z=v.T;t=abs(x)-.0364;c=y-(.0125+.0035*np.cos(t*70)-.12*np.clip(t,0,1));brow=np.exp(-(c/.0014)**2)*step(-.024,-.016,t)*step(.030,.012,t)*(N[:,2]>0)
    skin=step(.46,.54,P[:,0]);kind=skin*(1+np.maximum(.95*L,.0*brow));lit=np.clip(ao*1.12,0,1)*(1-.45*part)*(1-.12*brow)
    lit=np.where(skin>.5,.30+.70*lit,lit**1.25)
    out=os.path.join(here,'../assets/sculpture/parthenos-head-face.bin');p=np.round(v*SCALE*3000).astype('<i2');b=np.zeros(len(v),dtype=[('p','<i2',3),('k','u1'),('a','u1')]);b['p']=p;b['k']=np.round(kind*100).clip(0,255);b['a']=np.round(lit*255).clip(0,255)
    open(out,'wb').write(bytes.fromhex('50484631')+np.array([len(v),len(f)],'<u4').tobytes()+b.tobytes()+f.astype('<u4').tobytes());print(len(v),len(f),os.path.getsize(out))
    for X0 in (-.0364,.0364):
        for dx,dy in ((0,.009),(0,.0),(0,-.009),(-.018,0),(.018,0)):
            g=(np.hypot(x-X0-dx,y-dy)<.0022)&(N[:,2]>.1);print('eye',X0,dx,dy,np.round(np.quantile(z[g],[0,.5,1]),4) if g.any() else None)
    col=np.where(skin[:,None]>.5,[.85,.76,.62],[.75,.50,.16])*(1-.5*L[:,None])*lit[:,None]
    np.savez(os.path.join(work,'head1.npz'),v=v.astype(np.float32),f=f.astype(np.int32),c=col.astype(np.float32))
