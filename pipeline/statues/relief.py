"""The parapet of Athena Nike (about 410 BCE): twelve slabs in high relief.

  python3.11 relief.py WORK [slab ...]             carve: WORK/nike-<slab>/relief.npz and look.png
  bin/blend -b --factory-startup -P relief_mesh.py -- WORK slab ...     three small meshes
  python3.11 relief.py pack WORK OUT [slab ...]    colour, maps, files for the game; =slab: its meshes only

Each slab is carved as one height field, 1.40 by 0.90 m and 15 cm deep: whole casts
turned and pressed into the depth of the slab, then arms, blown cloth, feathers,
armour and cattle laid over them. Sandal, bulls, trophies and the seated Athena are
known from the slabs in the Acropolis Museum (Akr. 972-1013; R. Carpenter, The
Sculpture of the Nike Temple Parapet, 1929; M. Brouskari, The Monuments of the
Acropolis, 1997). The poses here are our own work, not copies, and conjectural
wherever a slab is lost; so is the order.
"""
import sys,os,json,numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter,maximum_filter,median_filter,binary_closing,label
from PIL import Image
sys.dont_write_bytecode=True
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here)
import figures as F
RAW=os.path.join(here,'../../external_assets/scans/_raw/');OX=os.path.join(here,'../../external_assets/pbr/models/animals/ox_draft.glb')
P=1250;W,H=1750,1126        # pixels to the metre; the slab
# Grave reliefs for the tombs outside the Dipylon: width and height of the field in metres.
steles={'couple':(.42,.92),'sisters':(.42,.92),'mistress':(.62,.90)}
def field(name):
    global W,H,P
    P=2000 if name in steles else 1250   # faces of a hand's breadth need the finer grid
    w,h=steles.get(name,(1.40,.90));W,H=round(w*P),round(h*P)+(name not in steles);return w,h,('stele-' if name in steles else 'nike-')+name
GROUND,SKIN,HAIR,CLOTH,CLOAK,WING,COVERT,GOLD,BULL,ROCK,RED,IRON,LINE,HOOF,WHITE,IRIS,LIPS,MANTLE,TAN=range(19);WOOD=BULL
np.seterr(all='ignore')
_c={}
def cast(n):
    if n not in _c:
        p=RAW+n+'.stl';p=p if os.path.exists(p) else RAW+'citizens/'+n+'.stl'
        t=np.fromfile(p,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),offset=84)['v'].astype(float)
        v=t.reshape(-1,3)@np.array(F.axes.get(n,[[1,0,0],[0,0,1],[0,-1,0]]),float).T;lo,hi=v.min(0),v.max(0)
        _c[n]=((v-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*(2/(hi[1]-lo[1]))).reshape(-1,3,3)
    return _c[n]
def ox():
    if 'ox' not in _c:
        b=open(OX,'rb').read();n=int.from_bytes(b[12:16],'little');j=json.loads(b[20:20+n]);B=b[28+n:]
        def acc(i,c,d):
            a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(B,d,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
        p=j['meshes'][0]['primitives'][0];_c['ox']=acc(p['attributes']['POSITION'],3,np.float32).astype(float)[acc(p['indices'],1,np.uint16)[:,0]].reshape(-1,3,3)
    return _c['ox']
def spread(t,step):
    """Points close enough together to cover every pixel."""
    e=np.linalg.norm(t-np.roll(t,1,1),axis=2).max(1);k=np.ceil(e/step).clip(1,60).astype(int);out=[]
    for n in np.unique(k):
        g=[(a+1/3,b+1/3) for a in range(n) for b in range(n-a)]+[(a+2/3,b+2/3) for a in range(n-1) for b in range(n-1-a)];g=np.array(g)/n;w=np.column_stack([g,1-g.sum(1)]);out.append(np.einsum('kc,tcx->tkx',w,t[k==n]).reshape(-1,3))
    return np.concatenate(out)
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def bez(pts,n=160):
    """A curve through the points (Catmull-Rom)."""
    p=np.array(pts,float)
    if len(p)==2:p=np.array([p[0],p.mean(0),p[1]])
    q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);out=[];m=max(2,n//(len(p)-1))
    for i in range(len(p)-1):
        t=np.linspace(0,1,m,endpoint=i==len(p)-2)[:,None];a,b,c,d=q[i:i+4];out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.concatenate(out)
class Slab:
    def __init__(s,seed=1):
        s.z=np.zeros((H,W));s.m=np.zeros((H,W),np.uint8);s.r=np.random.default_rng(seed);s.tint=np.zeros((H,W),np.uint8);s.hue=0
    def px(s,x,y):return (np.asarray(x)*P+W/2),(H-1-np.asarray(y)*P)
    def lay(s,z,mat,k=0,mask=None):
        """Join a shape to the slab; k rounds the seam."""
        ok=z>-1 if mask is None else mask;over=ok&(z>s.z);mats=mat if isinstance(mat,np.ndarray) else np.full(z.shape,mat,np.uint8)
        if k:
            h=np.clip(.5+.5*(z-s.z)/k,0,1);n=z*h+s.z*(1-h)+k*h*(1-h);s.z=np.where(ok&(s.m>0),n,np.where(over,z,s.z))
        else:s.z=np.where(over,z,s.z)
        s.m=np.where(over,mats,s.m);s.tint=np.where(over,s.hue,s.tint)
    def points(s,p,mat,heal=None,whole=False):
        x,y=s.px(p[:,0],p[:,1]);i,j=np.round(y).astype(int),np.round(x).astype(int);k=(i>=0)&(i<H)&(j>=0)&(j<W);i,j,q=i[k],j[k],p[k,2]
        z=np.full(H*W,-9.);np.maximum.at(z,i*W+j,q);z=z.reshape(H,W);full=z>-9;close=binary_closing(full,iterations=2)
        z=np.where(full,z,np.where(close,maximum_filter(z,3),-9));z=np.where((z==-9)&close,maximum_filter(z,5),z);i0,i1,j0,j1=max(0,i.min()-3),i.max()+4,max(0,j.min()-3),j.max()+4;z[i0:i1,j0:j1]=np.where(z[i0:i1,j0:j1]>-9,median_filter(z[i0:i1,j0:j1],3),-9)
        # A point seen through a gap in front of it belongs to the far side.
        g=maximum_filter(z,3);z=np.where((z>-9)&(g-z>.012)&(maximum_filter(np.where(z>-9,z,-9),(3,3))>-9)&(np.minimum(np.roll(z,2,0),np.roll(z,-2,0))-z>.01),g,z)
        m=np.full(H*W,CLOTH,np.uint8);o=np.argsort(q);m[(i*W+j)[o]]=(mat[k] if isinstance(mat,np.ndarray) else np.full(len(q),mat,np.uint8))[o];m=m.reshape(H,W);miss=(~full)&(z>-9)
        if miss.any():a=distance_transform_edt(~full,return_distances=False,return_indices=True);m=np.where(miss,m[a[0],a[1]],m)
        
        if whole:   # crumbs left by a cut
            q,n=label(z>-9);c=np.bincount(q.ravel());c[0]=0;z=np.where(c[q]>.06*c.max(),z,-9)
        if heal:z,m=s.mend(z,m,*heal)
        ok=z>-9;zz=np.where(ok,z,0);w=gaussian_filter(ok*1.,.6);zz=np.where(ok,gaussian_filter(zz,.6)/w.clip(.3),-9);s.lay(zz,m)
    def body(s,name,x,h,ry,flip=1,lean=0,blow=0,z0=.03,k=.62,y=0,keep=None,paint=None,bend=None,foot=None,heal=None):
        """A cast turned by ry degrees; blow drives the skirt back, lean carries the shoulders forward."""
        t=cast(name).copy();p=t
        if keep is not None:c=t.mean(1);p=t[keep(c[:,0],c[:,1],c[:,2])]
        a=np.radians(ry);c,q=np.cos(a),np.sin(a);sc=h/(2-(foot or 0));p=spread(p,.55/P/sc)
        mat=paint(p) if paint else CLOTH
        X=p[:,0]*c+p[:,2]*q;Z=-p[:,0]*q+p[:,2]*c;Y=p[:,1]-(foot or 0);on=Y>-.004;X,Y,Z=X[on],Y[on],Z[on];mat=mat[on] if isinstance(mat,np.ndarray) else mat
        if bend:X,Y,Z=bend(X,Y,Z)
        u=Y/2;X=X+lean*2*u**1.4-blow*2*(1-u)**2.2*(.35+.65*smooth(.25,-.35,X))
        s.points(np.column_stack([x+flip*X*sc,y+Y*sc,z0+Z*sc*k]),mat,heal,True)
    def mend(s,z,m,lines,r):
        """Where the arm of a cast was taken off, carry the cloth across and fold it again."""
        seed=np.ones((H,W),bool)
        for l in lines:
            c=bez(l,500);x,y=s.px(c[:,0],c[:,1]);i,j=np.round(y).astype(int).clip(0,H-1),np.round(x).astype(int).clip(0,W-1);seed[i,j]=False
        near=distance_transform_edt(seed)/P<r;ok=z>-9;k=round(22*P/1250);grown=distance_transform_edt(~ok)<k;sil=distance_transform_edt(grown)>k
        good=ok&~near;num=np.zeros((H,W));den=np.zeros((H,W))
        for q,a in((8*P/1250,1.),(22*P/1250,.05),(60*P/1250,.002)):num+=a*gaussian_filter(np.where(good,z,0),q);den+=a*gaussian_filter(good*1.,q)
        f=num/den.clip(1e-9);hole=near&sil&(~ok|(z<f-.002));L=[];c=np.array(lines[0]);top,low=c[0][:2],c[-1][:2]
        for t in np.linspace(-1.2,1.2,8):o=t*r*.8;L.append([(top[0]+o*.6,top[1]+.02),((top[0]+low[0])/2+o,(top[1]+low[1])/2),(low[0]+o*1.25-.02,low[1]-.09)])
        d,u,i=s.strokes(L);soft=gaussian_filter(hole*1.,3);f=f+soft*(.0065*np.exp(-(d/.0042)**2)*s.r.uniform(.5,1.1,8)[i]-.0025)
        return np.where(hole,f,z),np.where(hole,CLOTH,m)
    def fill(s,q,mat,only=None):
        """Paint inside an outline given in millimetres of the slab."""
        from PIL import ImageDraw
        x,y=s.px(*(np.array(q,float).T/1000));im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon(list(zip(x,y)),fill=1);ok=(np.asarray(im)>0)&(s.m!=GROUND)
        s.m[ok if only is None else ok&np.isin(s.m,only)]=mat
    def stroke(s,q,wide,mat,only=None):
        c=bez(np.array(q,float)/1000,200);d=np.full((H,W),9.);x,y=s.px(c[:,0],c[:,1]);n=int(wide*P/1000)+2
        for a,b in zip(x,y):
            i,j=int(b),int(a);I,J=np.ogrid[i-n:i+n+1,j-n:j+n+1];v=d[i-n:i+n+1,j-n:j+n+1]
            if v.shape==(2*n+1,2*n+1):np.minimum(v,np.hypot(I-b,J-a)/P*1000,out=v)
        ok=(d<wide/2)&(s.m!=GROUND);s.m[ok if only is None else ok&np.isin(s.m,only)]=mat
    def border(s,q,on,side=0,mat=LINE,size=1.):
        """Woven border along a hem: a running key between two lines, in the cloth's own shade of blue."""
        q=np.array(q,float)/1000;c=q if len(q)>=20 else bez(q,900);L=np.linalg.norm(np.diff(c,axis=0),axis=1).sum();d,u,_=s.strokes([c]);d=d*1000/size;v=u*L*1000/size
        key=np.array([[1,1,1,1,1,0],[1,0,0,0,1,0],[1,0,1,1,1,0],[1,0,0,0,0,0],[1,1,1,1,1,1]],bool)[(((d-4.6)/1.25).astype(int)).clip(0,4),(v/1.25).astype(int)%6]
        X,Y=np.meshgrid((np.arange(W)-W/2)/P,(H-1-np.arange(H))/P);k=(u*(len(c)-1)).astype(int).clip(1,len(c)-2);t=c[k+1]-c[k-1];d=np.where(side*(t[...,0]*(Y-c[k,1])-t[...,1]*(X-c[k,0]))<0,99,d) if side else d
        s.m[(s.m==on)&(u>.002)&(u<.998)&(((d>1.8)&(d<3.1))|((d>12.2)&(d<13.5))|((d>=4.6)&(d<10.85)&key))]=mat
    def face(s,f):
        """Eye, brow and lips; hair, ribbons and an earring where the head has them."""
        if 'hair' in f:
            a=np.array(f['hair']);x,y=s.px((a[:,0].min()-4)/1000,(a[:,1].max()+4)/1000);X,Y=s.px((a[:,0].max()+6)/1000,(a[:,1].min()-45)/1000);v=s.m[int(y):int(Y),int(x):int(X)];v[np.isin(v,(HAIR,LIPS,WHITE,IRIS))]=SKIN;s.fill(f['hair'],HAIR,(SKIN,))
            for q in f['ribbon']:s.fill(q,RED,(HAIR,SKIN))
            s.stroke([f['lobe']]*2+[(f['lobe'][0],f['lobe'][1]-.6)],3.2,GOLD)
        s.fill(f['eye'],WHITE);s.stroke([f['iris']]*2+[(f['iris'][0]+.1,f['iris'][1])],3.1,IRIS,(WHITE,));s.stroke(f['lid'],.9,IRIS);s.stroke(f['brow'],1.3,HAIR,(SKIN,TAN,WHITE));s.fill(f['lips'],LIPS)
    def sweep(s,pts,radii,mat=SKIN,k=.006,flat=1.):
        """A limb: a round of changing thickness along a curve. Points are x, y, z."""
        c=bez(pts,240);t=np.linspace(0,1,len(c));r=np.interp(t,np.linspace(0,1,len(radii)),radii);z=np.full((H,W),-9.)
        for (x,y,q),R in zip(c,r):
            a,b=s.px(x,y);n=int(R*P)+2;i0,j0=int(b)-n,int(a)-n
            if i0<0 or j0<0 or i0+2*n+1>H or j0+2*n+1>W:continue
            I,J=np.ogrid[i0:i0+2*n+1,j0:j0+2*n+1];d=R*R-((I-b)**2+(J-a)**2)/P/P;w=np.where(d>0,q+np.sqrt(d.clip(0))*flat,-9);v=z[i0:i0+2*n+1,j0:j0+2*n+1];np.maximum(v,w,out=v)
        s.lay(z,mat,k)
    def strokes(s,lines,taper=True):
        """Nearest of many curves at every pixel: distance, how far along, which."""
        seed=np.ones((H,W),bool);A=np.zeros((H,W));N=np.zeros((H,W),int)
        for n,l in enumerate(lines):
            c=bez(l,900) if len(l)<20 else l;x,y=s.px(c[:,0],c[:,1]);i,j=np.round(y).astype(int),np.round(x).astype(int);k=(i>=0)&(i<H)&(j>=0)&(j<W);seed[i[k],j[k]]=False;A[i[k],j[k]]=np.linspace(0,1,len(c))[k];N[i[k],j[k]]=n
        d,(a,b)=distance_transform_edt(seed,return_indices=True);return gaussian_filter(d,1.3)/P,A[a,b],N[a,b]
    def between(s,A,B,n,jit=.35):
        a,b=bez(A,300),bez(B,300);t=(np.arange(n)+.5+s.r.uniform(-jit,jit,n))/n
        return [a+(b-a)*np.clip(q+.25/n*np.sin(np.linspace(0,1,len(a))[:,None]*s.r.uniform(2,7)+s.r.uniform(0,6)),0,1) for q in t]
    def folds(s,A,B,n,w=.004,h=.005,only=(CLOTH,CLOAK,MANTLE),fade=.18):
        """Cloth drawn tight over a limb: thin raised threads with smooth skin of cloth between."""
        L=s.between(A,B,n);d,u,i=s.strokes(L);hh=h*s.r.uniform(.45,1.15,n)[i];ww=w*s.r.uniform(.7,1.4,n)[i]
        s.z=s.z+np.where(np.isin(s.m,only),hh*np.exp(-(d/ww)**2)*smooth(0,fade,u)*smooth(1,1-fade,u),0)
    def sheet(s,A,B,zA,zB,n,h=.012,mat=CLOTH,hem=.02,edge=False,open=.4,k=0):
        """Cloth in the wind between two edges, given from where it is held to its hem."""
        a,b=bez(A,300),bez(B,300);n=int(n*1.7);L=s.between(A,B,n,.28)
        poly=np.concatenate([a,b[::-1]]);x,y=s.px(poly[:,0],poly[:,1]);from PIL import ImageDraw
        im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon(list(zip(x,y)),fill=1);d,u,i=s.strokes(L);
        inside=(np.asarray(im)>0)
        e=np.asarray([np.linalg.norm(a[q]-b[q]) for q in range(300)]);half=np.interp(u,np.linspace(0,1,300),e)/n*.55+.002
        f=np.clip(d/half,0,1.6);ridge=.5*np.sqrt(np.clip(1-(f*.92)**2,0,1))+.5*np.exp(-(f/.36)**2);al=s.r.uniform(.55,1.1,n)[i]
        t=(i+.5)/n;zz=(zA+(zB-zA)*t) if np.isscalar(zA) else np.interp(u,np.linspace(0,1,len(zA)),zA)*(1-t)+np.interp(u,np.linspace(0,1,len(zB)),zB)*t
        z=zz+h*al*(ridge-.5)*(open+(1-open)*u)
        end=1-hem*(.3+s.r.uniform(0,1.5,n)[i]+.8*(1-ridge));ok=inside&(u<end)&(u>0)
        s.lay(np.where(ok,z,-9),mat,k)
        if edge:s.m=np.where(ok&(s.z==z)&(u>end-.045)&(u<end-.012),LINE,s.m)
    def feather(s,x,y,ang,L,w,z,bow=0,tilt=.004,mat=WING):
        a=np.radians(ang);c,q=np.cos(a),np.sin(a);X,Y=s.px([x,x+c*L],[y,y+q*L]);m=int((w+abs(bow)*L)*P)+4;i0,i1=max(0,int(min(Y))-m),min(H,int(max(Y))+m);j0,j1=max(0,int(min(X))-m),min(W,int(max(X))+m)
        if i1<=i0 or j1<=j0:return
        I,J=np.mgrid[i0:i1,j0:j1];dx=(J-X[0])/P;dy=(Y[0]-I)/P;u=(dx*c+dy*q)/L;v=-dx*q+dy*c-bow*L*u*u;ww=w*np.sqrt(np.clip((1-u)/.16,0,1))*(.72+.28*smooth(0,.35,u));ok=(u>0)&(u<1)&(abs(v)<ww)
        e=v/ww.clip(1e-4);f=z+tilt*e+.0032*(1-e*e)+.0020*np.exp(-(v/.0013)**2)+.00035*np.sin((u*L-abs(v)*1.1)*2*np.pi/.0052)*(abs(v)>.002)
        Z=s.z[i0:i1,j0:j1];M=s.m[i0:i1,j0:j1];o=ok&(f>Z);Z[o]=f[o];M[o]=mat
    def wing(s,root,wrist,d0,d1,L0,L1,z=.035,n=17,zt=None,flip=1):
        """Long flight feathers, a second shorter row over them, then small scales on the arm of the wing."""
        R,Q=np.array(root,float),np.array(wrist,float);zt=z if zt is None else zt;up=1 if flip>0 else -1
        for row,(ln,wd,lift,mat,m) in enumerate(((1,.0165,0,WING,n),(.52,.0135,.009,COVERT,n),(.29,.011,.016,WING,n+3))):
            for i in range(m):
                t=i/(m-1);g=min(1,t/.55);p=R+(Q-R)*g+(0 if t<.55 else (t-.55)*.10)*np.array([np.cos(np.radians(d1)),np.sin(np.radians(d1))]);an=d0+(d1-d0)*t**1.15;L=(L0+(L1-L0)*smooth(0,.95,t))*ln*(1-.05*(t>.93));s.feather(p[0],p[1],an+s.r.uniform(-.8,.8),L,wd*(.9+.35*L1),z+lift+(zt-z)*t+.0022*(i%2)*0,bow=.10*up*(1-.5*t),tilt=.0045*up,mat=mat)
        for row in range(4):
            for i in range(13):
                t=(i+.5*(row%2))/12;p=R+(Q-R)*t;an=d0+(d1-d0)*(t*.6);o=.016+.013*(3-row);s.feather(p[0]+np.cos(np.radians(an))*o,p[1]+np.sin(np.radians(an))*o,an,.030,.0095,z+.021+row*.003,tilt=.001,mat=COVERT if row%2 else WING)
        s.sweep([(*R,z+.012),(*(R+(Q-R)*.55+[0,.006]),z+.022),(*Q,z+.020)],[.007,.009,.006],WING,k=.004)
    def hand(s,at,ang,z,grip=False,size=1.,side=1):
        a=np.radians(ang);c,q=np.cos(a),np.sin(a);f=lambda u,v:(at[0]+(u*c-v*q)*size,at[1]+(u*q+v*c)*size)
        s.sweep([(*f(0,0),z),(*f(.022,0),z+.002)],[.0105*size,.0125*size],SKIN,k=.004,flat=.7)
        for i in range(4):
            v=(-.0095+.0063*i)*side;L=(.030,.034,.032,.025)[i]
            pts=[(*f(.024,v),z+.003),(*f(.024+L*.45,v*1.1),z+.007),(*f(.024+(L*.35 if grip else L),v*1.1),z+(.0 if grip else .003))];s.sweep(pts,[.0040*size,.0037*size,.0028*size],SKIN,k=.0012)
        s.sweep([(*f(.006,-.010*side),z+.004),(*f(.024,-.019*side),z+.006),(*f(.036,-.018*side),z+.005)],[.0050*size,.0043*size,.0032*size],SKIN,k=.002)
    def arm(s,a,b,c,ang=None,z=(.075,.080,.075),grip=False,r=1.,k=.007,sleeve=0,ring=True,side=1):
        """Shoulder, elbow, wrist."""
        A,B,C=(np.array(p[:2],float) for p in(a,b,c));m1=(A+B)/2;m2=B+(C-B)*.3
        s.sweep([(*A,z[0]),(*m1,(z[0]+z[1])/2+.002),(*B,z[1])],[.0225*r,.0205*r,.0165*r],SKIN,k);s.sweep([(*B,z[1]),(*m2,z[1]*.7+z[2]*.3+.001),(*C,z[2])],[.0168*r,.0172*r,.0102*r],SKIN,.004)
        if ring:
            d=(C-B)/np.linalg.norm(C-B);n=np.array([-d[1],d[0]]);p=C-d*.012;s.sweep([(*(p-n*.010*r),z[2]+.004),(*p,z[2]+.0115*r),(*(p+n*.010*r),z[2]+.004)],[.0022]*2,GOLD,0)
        if sleeve:
            d=(B-A);q=A+d*sleeve;n=np.array([-d[1],d[0]])/np.linalg.norm(d);s.sheet([A+n*.030,q+n*.034],[A-n*.026,q-n*.050-[0,.02]],z[0]+.018,z[0]+.006,6,.010)
        if ang is None:ang=np.degrees(np.arctan2(C[1]-B[1],C[0]-B[0]))
        s.hand(C+(C-B)/np.linalg.norm(C-B)*.004,ang,z[2],grip,side=side)
    def ellipse(s,x,y,z,a,b,c,rot=0,mat=GOLD,k=0,f=None):
        X,Y=np.meshgrid((np.arange(W)-W/2)/P,(H-1-np.arange(H))/P);t=np.radians(rot);u=((X-x)*np.cos(t)+(Y-y)*np.sin(t))/a;v=(-(X-x)*np.sin(t)+(Y-y)*np.cos(t))/b;r=u*u+v*v;h=np.sqrt(np.clip(1-r,0,1))*c
        if f:h=f(u,v,np.sqrt(r))*c
        s.lay(np.where(r<1,z+h,-9),mat,k)
    # --- things -----------------------------------------------------------------------------
    def shield(s,x,y,z,r,rx=None,rot=0,sign=True):
        """A bronze hoplite shield, seen a little from the side."""
        def f(u,v,q):
            d=.35+.65*np.sqrt(np.clip(1-(q/.86)**2,0,1));rim=np.where(q>.86,.42+.10*np.cos((q-.93)/.07*np.pi/2),d)
            t=np.arctan2(v,u);star=(q<.62*(.42+.58*abs(np.cos(t*4))**1.5))&(q>.06);return rim+(.06*star if sign else 0)+.10*np.exp(-(q/.10)**2)+.04*(abs(q-.70)<.02)
        s.ellipse(x,y,z,rx or r,r,.040,rot,GOLD,0,f)
    def helmet(s,x,y,z,r,flip=1,tilt=0,crest=True):
        """Corinthian helmet in profile, facing flip."""
        g=lambda u,v:(x+flip*(u*np.cos(np.radians(tilt))-v*np.sin(np.radians(tilt)))*r,y+(u*np.sin(np.radians(tilt))+v*np.cos(np.radians(tilt)))*r)
        if crest:
            A=[g(1.05,1.10),g(.35,1.75),g(-.75,1.55),g(-1.45,.55),g(-1.75,-.75)];B=[g(.75,.75),g(.25,1.12),g(-.55,1.0),g(-1.0,.35),g(-1.15,-.55)]
            s.sheet(A,B,z+.006,z+.012,3,.004,RED,.01,False);L=[[np.array(a)*(1-t)+np.array(b)*t for a,b in((bez(B,60)[i],bez(A,60)[i]),)][0] for t in(0,) for i in range(60)];q=[(bez(B,60)[i],bez(A,60)[i]) for i in range(2,59,3)];d,u,i=s.strokes([np.linspace(a,b,60) for a,b in q]);s.z+=np.where(s.m==RED,.0022*np.exp(-(d/.0022)**2),0)*(abs(s.z-z-.009)<.02)
        s.ellipse(*g(0,.18),z,.98*r,.95*r,.8*r,0,GOLD,0);s.sweep([(*g(-.30,-.1),z+.004),(*g(-.52,-.75),z+.004),(*g(-.72,-1.05),z)],[.55*r,.40*r,.34*r],GOLD,.004,.9);s.sweep([(*g(.42,-.05),z+.002),(*g(.55,-.55),z+.002),(*g(.70,-1.02),z)],[.44*r,.32*r,.20*r],GOLD,.004,.9)
        s.sweep([(*g(.98,.30),z+.002),(*g(1.02,-.25),z)],[.09*r,.07*r],GOLD,0);X=(np.arange(W)-W/2)/P;Y=(H-1-np.arange(H))/P;X,Y=np.meshgrid(X,Y);e=g(.62,.02);q=((X-e[0])/(.26*r))**2+((Y-e[1])/(.12*r))**2;s.z=np.where(q<1,s.z-.010*np.sqrt(1-q.clip(0,1)),s.z);s.m=np.where(q<.8,IRON,s.m)
    def cuirass(s,x,y,z,w,h):
        """A bronze breastplate modelled like a body, with straps of leather below."""
        s.sweep([(x,y+h*.36,z),(x,y+h*.12,z+.006),(x,y-h*.14,z+.004),(x,y-h*.30,z)],[.36*w,.50*w,.40*w,.44*w],GOLD,.004,.55);[s.ellipse(x+q*.19*w,y+h*.17,z+.036,.20*w,.115*h,.013,q*8,GOLD,.006) for q in(-1,1)]
        mine=np.hypot((np.arange(W)-W/2)/P-x,((H-1-np.arange(H))/P-y)[:,None])<.62*h
        for l,D,B_ in(([[(x-.38*w,y-.20*h),(x-.26*w,y-.02*h),(x,y+.055*h),(x+.26*w,y-.02*h),(x+.38*w,y-.20*h)]],.0042,.0045),([[(x,y+.30*h),(x,y-.32*h)]],.0030,.0040),([[(x-.17*w,y-.07*h),(x+.17*w,y-.07*h)],[(x-.17*w,y-.17*h),(x+.17*w,y-.17*h)]],.0018,.0035)):
            d,u,i=s.strokes(l);s.z-=np.where((s.m==GOLD)&mine,D*np.exp(-(d/B_)**2),0)
        s.ellipse(x,y-h*.23,z+.045,.007,.006,.003,0,GOLD,.002);s.sweep([(x-.20*w,y+.47*h,z+.018),(x,y+.36*h,z+.040),(x+.20*w,y+.47*h,z+.018)],[.028*w]*2,GOLD,.002)
        for q in(-1,1):s.sweep([(x+q*.24*w,y+.62*h,z+.012),(x+q*.25*w,y+.40*h,z+.022)],[.075*w,.09*w],GOLD,.003)
        for row in(0,1):
            for i in range(8):
                t=(i+.5*row)/7.5-.5+.03;s.feather(x+t*.90*w,y-h*.27,-90+t*22,.40*h*(1-.14*row),.060*w,z+.040+.006*row-abs(t)**2*.10,tilt=.0008,mat=RED if row else CLOTH)
        s.sweep([(x-.43*w,y-.25*h,z+.016),(x-.22*w,y-.285*h,z+.044),(x,y-.30*h,z+.050),(x+.22*w,y-.285*h,z+.044),(x+.43*w,y-.25*h,z+.016)],[.028*w]*2,GOLD,.002)
    def rock(s,x0,x1,y,z,steps=1):
        pts=s.r.uniform(size=(26,2));X,Y=np.meshgrid((np.arange(W)-W/2)/P,(H-1-np.arange(H))/P);n=sum(gaussian_filter(s.r.normal(size=(H,W)),q)*q*a for q,a in((26,.5),(10,.18),(4,.06)))
        top=y+.012*np.sin(X*23)+.008*np.sin(X*61+1);ed=np.minimum(X-x0-.02*np.sin(Y*31),x1-X+.02*np.sin(Y*27+2));ok=(Y<top)&(ed>0)
        z_=z*np.sqrt(np.clip(np.minimum(ed,top-Y)/.03,0,1))+n*.020;s.lay(np.where(ok,z_,-9),ROCK)
    def bull(s,x,h,flip=1,rear=0,head=0,z0=.045,y=0):
        t=ox();p=spread(t,.6/P/(h/1.18));X,Y,Z=p[:,2].copy(),p[:,1].copy(),-p[:,0].copy()
        col=np.full(len(p),BULL,np.uint8);col[Y<.055]=HOOF;col[(X>.365+.10*(Y-.8))&(X<.435+.10*(Y-.8))&(Y>.60)]=RED;col[(Y>1.262)&(X>.47)]=GOLD
        # Attic cattle have no hump: bring the withers down to the line of the back.
        e=np.linspace(-.85,.47,67);b=np.digitize(X,e);top=np.array([np.max(Y[b==i],initial=.96) for i in range(68)]);top=gaussian_filter(top,.8);want=np.interp(e,[-.7,-.45,-.1,.3,.47],[1.02,1.10,1.11,1.16,1.215]);want=np.append(want,1.3);want=np.minimum(want,top);mid=np.append(e-(e[1]-e[0])/2,e[-1]);T,V=np.interp(X,mid,top),np.interp(X,mid,want);Y=np.where((Y>.80)&(X<.47),.80+(Y-.80)*(V-.80)/(T-.80).clip(.05),Y)
        horn=(Y>1.235)&(X>.47);Y=np.where(horn,1.235+(Y-1.235)*.72,Y);Z=np.where(horn,Z*.55,Z)
        # Walking legs: each swings about its joint.
        near=Z>0;fore=X>0;leg=smooth(.62,.30,Y);ff=smooth(-.12,.12,X);sw=ff*np.where(near,.20,-.10)+(1-ff)*np.where(near,-.13,.17);X+=sw*leg*(.62-Y)/.5;lift=np.where(fore&near,.10,0);Y+=lift*smooth(.40,.05,Y);X-=np.where(fore&near,.16,0)*smooth(.30,.0,Y)
        nk=smooth(.30,.72,X)*(Y>.55);a=np.radians(head)*nk;cx,cy=.40,1.0;dx,dy=X-cx,Y-cy;X=np.where(nk>0,cx+dx*np.cos(a)-dy*np.sin(a),X);Y=np.where(nk>0,cy+dx*np.sin(a)+dy*np.cos(a),Y)
        if rear:a=np.radians(rear)*smooth(-.55,.0,X);cx,cy=-.42,.55;dx,dy=X-cx,Y-cy;X,Y=np.where(a>0,cx+dx*np.cos(a)-dy*np.sin(a),X),np.where(a>0,cy+dx*np.sin(a)+dy*np.cos(a),Y)
        q=h/1.18;s.points(np.column_stack([x+flip*X*q,y+Y*q,z0+Z*q*.42]),col)
        only=s.m==BULL;soft=gaussian_filter(np.where(only,s.z,0),4)/gaussian_filter(only*1.,4).clip(.02);s.z=np.where(only&(gaussian_filter(only*1.,4)>.97),soft,s.z)
        # Skin over muscle: neck wrinkles, ribs, the line of the belly and shoulder.
        if not rear:
            f=lambda a:[(x+flip*u*q,y+v*q) for u,v in a]
            s.folds(f([(.30,1.02),(.25,.85),(.27,.66)]),f([(.44,.96),(.40,.84),(.40,.70)]),6,.007,.0022,(BULL,));s.folds(f([(-.20,.93),(-.16,.78),(-.20,.64)]),f([(.06,.93),(.10,.78),(.06,.62)]),6,.010,.0010,(BULL,));s.folds(f([(-.44,.88),(-.36,.72),(-.42,.52)]),f([(-.40,.88),(-.31,.70),(-.37,.55)]),1,.010,.0035,(BULL,))
    def look(s,path):
        z=gaussian_filter(s.z,.7);gx=np.gradient(z,axis=1)*P;gy=-np.gradient(z,axis=0)*P;n=1/np.sqrt(1+gx*gx+gy*gy);l=np.clip((-gx*-.55-gy*.62+.56)*n,0,1);ao=sum(np.clip((gaussian_filter(z,r)-z)/(r/P),0,1) for r in(4,12,30))/1.6
        pal=np.array([[70,100,150],[238,214,190],[120,66,40],[240,232,214],[214,180,140],[226,176,84],[214,156,70],[232,180,80],[170,110,66],[176,164,146],[170,62,50],[50,40,34],[60,84,150],[70,52,40],[250,244,230],[60,36,22],[180,80,64],[206,150,120],[205,160,122]],float)[s.m]
        Image.fromarray((pal*(.28+.85*l*(1-.6*ao))[...,None]).clip(0,255).astype(np.uint8)).save(path)
# --- who has which head, and where its hair is -------------------------------------------------
# Eyes and lips on a front view of each head: yaw, x, y, metres to a pixel, half the picture; then place and half size in pixels.
marks={28:((28,.02,1.81,.00025,400),(170,490,60,24),(450,515,54,24),(290,765,72,26)),0:((0,.0,1.78,.00025,400),(250,310,58,28),(520,315,54,27),(380,605,76,28)),
 -52:((-60,.05,1.80,.16/644,322),(47,222,62,25),(315,217,63,23),(182,512,78,30))}
def features(p,m,yaw):
    (ry,x0,y0,k,o),*L=marks[yaw];a=np.radians(ry);u=np.array([np.cos(a),0,-np.sin(a)]);f=np.array([np.sin(a),0,np.cos(a)]);X,F_=p@u,p@f
    for i,(px,py,w,h) in enumerate(L):
        ax,ay=x0+(px-o)*k,y0-(py-o)*k;x,y=(X-ax)/(w*k),(p[:,1]-ay)/(h*k);n=(abs(x)<1)&(abs(y)<1.2);
        if not n.any():continue
        n&=F_>F_[n].max()-.03
        if i==2:m[n&(abs(y)<1.05*(1-abs(x)**1.8))]=LIPS
        else:m[n&(abs(y)<1.05*(1-abs(x)**2.2))]=WHITE;m[n&(np.hypot(x*w,y*h)<h*.80)&(abs(y)<1-abs(x)**2.2)]=IRIS
    return m
def headpaint(cx,cy,cz,yaw,r,brow,bare=None):
    """Hair behind and above the face of a cast; the rest of the head is skin."""
    a=np.radians(yaw);f=np.array([np.sin(a),0,np.cos(a)])
    def go(p):
        m=np.full(len(p),CLOTH,np.uint8);d=p-[cx,cy,cz];q=np.linalg.norm(d,axis=1);head=(q<r)&(p[:,1]>cy-.115);front=d@f;hair=(front<.035)&(d[:,1]>-.075+.5*(front+.09))|(head&(d[:,1]>brow+.03))|(d[:,1]>brow-(.25 if yaw==28 else .55)*abs(d@np.array([f[2],0,-f[0]])));m[head]=SKIN;m[head&hair]=HAIR;features(p,m,yaw)
        if bare:m[bare(p[:,0],p[:,1],p[:,2])&~head]=SKIN
        return m
    return go
B=lambda x,a,b:(x>a)&(x<b)
heads={'hebe':('hero_woman_hebe_KAS2918',(.0,1.84,.03),28,.21,-.003,lambda x,y,z:(y>1.665)&((np.hypot(x,z-.03)<.088)|(y>1.765))),
 'wreath':('citizen_woman_peplos_KAS838',(.0,1.80,.03),0,.19,.066,lambda x,y,z:(y>1.655)&(y<1.872)&((abs(x)<.10)|(y>1.74))),
 'lemnia':('athena_lemnia',(-.14,1.84,.06),-52,.20,.035,lambda x,y,z:(y>1.70)&(x<.06))}
def without(*bars):
    def go(x,y,z):
        p=np.column_stack([x,y,z]);ok=np.ones(len(p),bool)
        for r,*q in bars:
            q=np.array(q,float)
            for a,b in zip(q,q[1:]):t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1);ok&=np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)>r
        return ok
    return go
_h=without((.082,(-.25,1.50,-.07),(-.28,1.22,-.07),(-.27,.97,.05)),(.135,(-.27,.93,.06),(-.29,.76,.06)),(.080,(.25,1.50,-.06),(.27,1.27,-.08),(.26,1.42,.08),(.25,1.52,.2)),(.17,(.22,1.54,.22),(.24,1.55,.34)))
_k=without((.080,(-.26,1.46,-.02),(-.29,1.15,-.02),(-.29,.90,.08),(-.28,.80,.11)),(.080,(.27,1.44,-.02),(.29,1.15,-.05),(.27,.95,.10),(.25,.88,.14)))
gone={'hebe0':[[(-.24,1.52,-.07),(-.28,1.22,-.07),(-.27,.95,.05),(-.28,.76,.06)],[(.24,1.52,-.06),(.27,1.27,-.08),(.26,1.42,.08)]],'kary0':[[(-.25,1.48,-.02),(-.29,1.15,-.02),(-.29,.90,.08),(-.28,.78,.11)],[(.26,1.46,-.02),(.29,1.15,-.05),(.27,.95,.10),(.25,.70,.12)]]}
bodies={ # cast, height of its plinth, parts kept, where its neck ends, its shoulders (right, left)
 'hebe':('hero_woman_hebe_KAS2918',.085,lambda x,y,z:y<1.70,(.0,1.68,.0),(-.21,1.58,-.03),(.20,1.58,-.02)),
 'hebe0':('hero_woman_hebe_KAS2918',.085,lambda x,y,z:(y<1.70)&_h(x,y,z),(.0,1.68,.0),(-.20,1.57,-.03),(.19,1.57,-.02)),
 'kary':('citizen_woman_peplos_KAS838',.06,lambda x,y,z:(y<1.665),(.0,1.66,.0),(-.23,1.50,-.02),(.23,1.50,-.02)),
 'kary0':('citizen_woman_peplos_KAS838',.06,lambda x,y,z:(y<1.665)&_k(x,y,z),(.0,1.66,.0),(-.21,1.50,-.02),(.21,1.50,-.02)),
 'weaver':('citizen_woman_cloak_KAS252',.10,lambda x,y,z:(y<1.715)&~((x>.205)&(y<1.30))&~((x>.40)&(y<1.4)),(.235,1.72,.06),(.05,1.58,.05),(.33,1.55,.02)),
 'mantle':('citizen_woman_chiton_KAS199',.075,lambda x,y,z:(y<1.68)&~((x*.469-z*.883<-.055)&(y>1.31)),(-.06,1.68,-.02),(-.20,1.56,-.02),(.17,1.57,-.02)),
 'wrap':('citizen_woman_cloak_KAS252',.10,lambda x,y,z:(y<1.715)&~((x>.205)&(y<1.30))&~((x>.40)&(y<1.4)),(.235,1.765,.06),(.05,1.58,.05),(.33,1.55,.02)),
 'veil':('citizen_woman_chiton_KAS199',.075,lambda x,y,z:(y<1.68)&~(B(x,-.26,-.03)&(y>1.44)&(z>.06)),(-.06,1.68,-.02),(-.20,1.56,-.02),(.17,1.57,-.02))}
def person(s,x,body,ry,h=.78,flip=1,lean=0,blow=0,head='hebe',look=None,nod=0,z0=.045,k=.50,y=0,hz=.0):
    n,foot,keep,neck,rs,ls=bodies[body];sc=h/(2-foot);a=np.radians(ry)
    def at(p,forward=0):
        X=p[0]*np.cos(a)+p[2]*np.sin(a);Z=-p[0]*np.sin(a)+p[2]*np.cos(a);Y=p[1]-foot;u=Y/2;X=X+lean*2*u**1.4-blow*2*max(0,1-u)**2.2*(.35+.65*smooth(.25,-.35,X));return np.array([x+flip*X*sc,y+Y*sc,z0+Z*sc*k+forward])
    bare={'hebe':lambda x,y,z:((abs(x)>.185)&(y>.9)&(y<1.62)&(body=='hebe'))|(y>1.63),'kary':lambda x,y,z:((abs(x)>.205)&(y>.85)&(y<1.52)&(z>-.12)&(body=='kary'))|((y>1.55)&(abs(x)<.11)),'weaver':lambda x,y,z:(y>1.695),'veil':lambda x,y,z:(y>1.64),'mantle':lambda x,y,z:(y>1.64),'wrap':lambda x,y,z:(y>1.71)}[body.rstrip('0')]
    s.body(n,x,h,ry,flip,lean,blow,z0,k,y,keep,lambda p:np.where(bare(p[:,0],p[:,1],p[:,2]),SKIN,CLOTH).astype(np.uint8),foot=foot,heal=([[at(q)[:2] for q in l] for l in gone[body] if at(l[1])[2]>z0-.01],.150*sc) if body in gone and any(at(l[1])[2]>z0-.01 for l in gone[body]) else None)
    hn,c,yaw,r,brow,hk=heads[head];look=ry if look is None else look;N=at(neck);b=np.radians(look-yaw)
    cx,cz=c[0],c[2];paint=headpaint(*c,yaw,r,brow);t=cast(hn);cc=t.mean(1);p=spread(t[hk(cc[:,0],cc[:,1],cc[:,2])],.55/P/sc);m=paint(p);m[m==CLOTH]=SKIN
    dx,dy,dz=p[:,0]-cx,p[:,1]-c[1]+(.125 if head!='wreath' else .10),p[:,2]-cz;X,Z=dx*np.cos(b)+dz*np.sin(b),-dx*np.sin(b)+dz*np.cos(b);q=np.radians(nod);X,Y=X*np.cos(q)+dy*np.sin(q),-X*np.sin(q)+dy*np.cos(q)
    s.sweep([(N[0]-flip*np.sin(np.radians(look))*.006,N[1]-.030,N[2]-.012),(N[0]+flip*(np.sin(q)*.02-np.sin(np.radians(look))*.008),N[1]+.022,N[2]-.010)],[.027,.020],SKIN,.004,.6)
    if head=='wreath':s.ellipse(N[0]+flip*np.sin(np.radians(look))*-.006,N[1]+.160*sc,N[2]+.002,.043,.030,.036,0,HAIR,.008)
    s.points(np.column_stack([N[0]+flip*X*sc*1.04,N[1]+Y*sc*1.04,N[2]+hz+Z*sc*k*1.05+.004]),m)
    return at,rs,ls
def wings(s,at,rs,ls,flip,back=1,far=1,near=1,L=.28,up=.125,z=.014):
    """Raised wings behind the shoulders, spread to the trailing side."""
    a,b=at(rs),at(ls);m=(a+b)/2;d=-flip*back
    if far:s.wing((m[0]+d*.0,m[1]-.02),(m[0]+d*.085,m[1]+up),270+d*8,(270+d*74),.20,L*1.02,z,flip=d)
    if near:s.wing((m[0]-d*.015,m[1]-.03),(m[0]-d*.10,m[1]+up*.95),270-d*8,(270-d*70),.19,L*.85,z-.004,flip=-d)
def train(s,x,y0,y1,d,w,z=.012,n=9,h=.010,mat=CLOTH):
    """The skirt streaming behind the heels, d the way the wind blows."""
    s.sheet([(x,y0),(x+d*w*.25,(y0+y1)*.5),(x+d*w*.35,y1)],[(x+d*.02,y0+.03),(x+d*w*.65,(y0+y1)*.52+.03),(x+d*w*1.15,y1+.045)],z+.012,z,n,h,mat,.03,False)
def scarf(s,a,b,d,L,z,n=6,mat=CLOAK,rise=.05,w=.10):
    """The loose end of a cloak: gathered where it is held, opening and curling in the wind."""
    a,b=np.array(a),np.array(b);c=(a+b)/2;o=(a-b)/np.linalg.norm(a-b)*.012;f=lambda t,u,v:c+o*t+np.array([d*L*u,v])
    s.sheet([f(1,0,0),f(1,.22,rise*1.2+.010),f(1,.52,rise*.75+w*.10),f(1,.80,rise*1.35+w*.22),f(1,1.02,rise*1.05+w*.12)],[f(-1,0,0),f(-1,.20,rise*.75-.012),f(-1,.46,-w*.32),f(-1,.70,-w*.42),f(-1,.86,-w*.85)],z+.006,z,n+2,.012,mat,.055,False,.75)
def rope(s,pts,r=.0042):s.sweep(pts,[r,r],RED,0)
def ground(s):
    X=(np.arange(W)-W/2)/P;s.lay(np.where(((H-1-np.arange(H))/P<.012)[:,None]&np.ones((H,W),bool),.050,-9),CLOTH)
R_=lambda p,*q:tuple(np.asarray(p[:2])+np.array(q))
def bull1(s):
    # The one behind, driving; then the bull; then the one who leads, looking back.
    train(s,-.46,.16,.02,-1,.16);at,r,l=person(s,-.45,'kary0',62,.79,1,.08,.20,'wreath',80,z0=.035);wings(s,at,r,l,1,near=0)
    at,r,l=person(s,-.45,'kary0',62,.79,1,.08,.20,'wreath',80,z0=.04);S=at(r);s.arm(S,R_(S,.075,-.10),R_(S,.20,-.075),z=(S[2],.085,.085))
    s.bull(.02,.55,1,0,-6,.050)
    train(s,.46,.18,.02,-1,.10);at,r,l=person(s,.49,'hebe0',38,.80,1,.08,.18,'hebe',-62,z0=.045,nod=6);wings(s,at,r,l,1,back=-1,far=1,near=0,L=.30)
    at,r,l=person(s,.49,'hebe0',38,.80,1,.08,.18,'hebe',-62,z0=.045,nod=6);S,T=at(r),at(l);s.arm(S,R_(S,-.045,-.12),R_(S,-.135,-.175),z=(S[2]+.004,.10,.10),grip=True);rope(s,[(.36,.44,.10),(.31,.47,.095),(.27,.50,.085)]);rope(s,[(.36,.44,.10),(.42,.40,.075),(.47,.30,.09),(.45,.20,.08)])
def bull2(s):
    s.rock(.10,.60,.09,.05);s.bull(-.24,.53,1,15,-26,.050)
    train(s,.23,.30,.12,-1,.16);at,r,l=person(s,.33,'weaver',8,.79,1,.05,.03,'wreath',-70,z0=.045,y=.03);wings(s,at,r,l,-1,near=0,L=.30,up=.06)
    at,r,l=person(s,.33,'weaver',8,.79,1,.05,.03,'wreath',-70,z0=.05,y=.03);S=at((.08,1.52,.16));s.arm(S,R_(S,-.075,-.075),R_(S,-.175,-.045),z=(S[2]+.004,.115,.105),grip=True);h=S[:2]+[-.195,-.048];rope(s,[(*h,.110),(h[0]-.05,h[1]+.015,.09),(.045,.705,.075)]);rope(s,[(*h,.110),(h[0]+.05,h[1]-.06,.09),(h[0]+.09,h[1]-.17,.10),(h[0]+.13,h[1]-.30,.10)])
    scarf(s,at((-.02,1.5,.1))[:2],at((-.05,1.25,.1))[:2],-1,.20,.03)
def sandal(s):
    # Known from Akr. 973: she stands on one leg, bends, and reaches for the strap of the raised foot.
    x=-.30;q=lambda X,Y,Z:(x+X,Y,Z)
    s.wing((x-.02,.60),(x-.13,.72),262,176,.20,.36,.012,flip=-1);s.wing((x+.03,.60),(x+.11,.74),282,356,.18,.30,.010,flip=1)
    s.sheet([(x-.03,.47),(x-.09,.30),(x-.06,.02)],[(x-.10,.50),(x-.20,.30),(x-.25,.05)],.030,.020,9,.013,CLOAK,.04);s.sheet([(x+.10,.42),(x+.085,.25),(x+.10,.02)],[(x+.02,.42),(x-.02,.25),(x-.05,.015)],.030,.040,9,.012,CLOTH,.03)
    s.sweep([q(-.005,.44,.055),q(.028,.25,.066),q(-.005,.065,.048)],[.062,.050,.040,.030,.021],CLOTH,.010,.9);s.sweep([q(-.008,.045,.050),q(.018,.026,.056),q(.060,.018,.052)],[.018,.017,.009],SKIN,.004)
    s.sweep([q(.0,.45,.060),q(.09,.475,.085),q(.170,.455,.100)],[.066,.058,.046,.038],CLOTH,.012,.9);s.sweep([q(.170,.455,.095),q(.150,.36,.088),q(.105,.275,.080)],[.037,.034,.026,.018],CLOTH,.008,.9);s.sweep([q(.105,.270,.082),q(.120,.243,.088),q(.165,.222,.086)],[.017,.016,.009],SKIN,.004)
    s.sweep([q(-.012,.45,.055),q(.005,.55,.070),q(.055,.645,.075)],[.068,.056,.062,.050],CLOTH,.012,.85);[s.ellipse(x+a,b,.108,.026,.027,.020,-20,CLOTH,.010) for a,b in((.075,.590),(.030,.603))]
    s.sweep([q(.055,.665,.075),q(.085,.705,.080)],[.026,.021],SKIN,.006)
    hn,c,yaw,r,brow,hk=heads['hebe'];sc=.80/1.915;t=cast(hn);cc=t.mean(1);p=spread(t[(cc[:,1]>1.735)&((np.hypot(cc[:,0],cc[:,2]-.03)<.088)|(cc[:,1]>1.765))],.5/P/sc);m=headpaint(*c,yaw,r,brow)(p);m[m==CLOTH]=SKIN;b=np.radians(62-yaw);dx,dy,dz=p[:,0]-c[0],p[:,1]-1.72,p[:,2]-c[2];X,Z=dx*np.cos(b)+dz*np.sin(b),-dx*np.sin(b)+dz*np.cos(b);g=np.radians(26);X,Y=X*np.cos(g)+dy*np.sin(g),-X*np.sin(g)+dy*np.cos(g);s.points(np.column_stack([x+.075+X*sc,.685+Y*sc,.075+Z*sc*.6]),m)
    s.folds([(x-.05,.47),(x-.03,.30),(x-.045,.06)],[(x+.06,.42),(x+.075,.25),(x+.035,.06)],9,.0038,.0075);s.folds([(x+.02,.50),(x+.10,.525),(x+.19,.49)],[(x+.0,.41),(x+.09,.415),(x+.15,.40)],6,.0040,.0075);s.folds([(x+.12,.44),(x+.105,.34),(x+.08,.27)],[(x+.205,.45),(x+.185,.36),(x+.13,.265)],6,.0034,.0065)
    s.folds([(x+.005,.655),(x-.04,.56),(x-.065,.45)],[(x+.10,.64),(x+.085,.56),(x+.055,.46)],11,.0032,.0065);s.folds([(x+.0,.66),(x+.05,.60),(x+.10,.645)],[(x-.02,.60),(x+.04,.52),(x+.10,.58)],4,.0034,.0055)
    # The cloak rolled round the hips.
    s.sheet([(x-.105,.50),(x-.02,.455),(x+.10,.50),(x+.20,.485)],[(x-.10,.445),(x+.0,.385),(x+.10,.415),(x+.19,.41)],[.085,.115,.135,.130],[.070,.10,.115,.120],6,.012,CLOAK,.0,False,.9,.004)
    s.arm(q(-.015,.640,.095),q(-.105,.560,.075),q(-.085,.475,.085),z=(.085,.080,.090),grip=True,sleeve=.45);s.arm(q(.085,.645,.10),q(.155,.520,.125),q(.128,.325,.125),z=(.100,.128,.122),sleeve=.35)
    s.sweep([q(.118,.250,.100),q(.128,.270,.118),q(.140,.262,.115)],[.0028]*2,RED,0);s.sweep([q(.130,.238,.102),q(.155,.250,.104),q(.160,.232,.096)],[.0024]*2,RED,0)
    train(s,.36,.20,.02,1,.16);at,r,l=person(s,.36,'hebe0',55,.80,-1,.08,.20,'wreath',70,z0=.04);wings(s,at,r,l,-1);at,r,l=person(s,.36,'hebe0',55,.80,-1,.08,.20,'wreath',70,z0=.045);S,T=at(r),at(l);s.arm(S,R_(S,-.05,-.13),R_(S,-.14,-.09),z=(S[2]+.005,.105,.10));s.shield(.20,.50,.055,.135,.10,8);s.arm(S,R_(S,-.05,-.13),R_(S,-.10,-.07),z=(S[2]+.005,.108,.112))
def athena1(s):
    x=-.30;n='citizen_seated_hestia_KAS2118';sc=.60/2
    s.shield(x-.20,.17,.020,.165,.135,10);s.rock(x-.20,x+.03,.215,.06)
    s.sweep([(x+.24,.02,.030),(x+.20,.86,.030)],[.0062,.0055],GOLD,0)
    f=lambda ry:s.body(n,x,.60,ry,1,0,0,.050,.36,.0,lambda X,Y,Z:~((Y<.66)&(X<-.10)),lambda p:np.where(p[:,1]>1.86,SKIN,CLOTH).astype(np.uint8),foot=0)
    f(-28);a=np.radians(-28);g=lambda p:(x+(p[0]*np.cos(a)+p[2]*np.sin(a))*sc,p[1]*sc,.060+(-p[0]*np.sin(a)+p[2]*np.cos(a))*sc*.36)
    s.rock(x-.19,x-.02,.20,.075)
    N=g((-.16,1.90,.0));head_(s,'lemnia',N[0],N[1],N[2],62,.375,.55,nod=0);s.helmet(N[0]+.010,N[1]+.085,N[2]+.012,.050,1,14)
    S=g((-.30,1.62,.30));s.arm(S,R_(S,.10,-.07),(x+.215,.46),z=(S[2],.120,.055),r=.92,grip=True,ang=60)
    scarf(s,g((-.45,1.4,0))[:2],g((-.45,1.1,0))[:2],-1,.16,.03)
    # A Nike comes to her with a helmet.
    train(s,.36,.20,.02,1,.18);at,r,l=person(s,.35,'kary0',60,.80,-1,.08,.20,'hebe',76,z0=.04);wings(s,at,r,l,-1);at,r,l=person(s,.35,'kary0',60,.80,-1,.08,.20,'hebe',76,z0=.045);S=at(r);s.helmet(.115,.545,.070,.048,-1);s.arm(S,R_(S,-.045,-.125),R_(S,-.155,-.105),z=(S[2]+.005,.105,.100),ang=165)
    scarf(s,at((-.2,1.3,-.1))[:2],at((-.2,1.0,-.1))[:2],1,.20,.03)
def head_(s,head,x,y,z,look,sc,k=.55,nod=0,flip=1):
    hn,c,yaw,r,brow,hk=heads[head];t=cast(hn);cc=t.mean(1);p=spread(t[hk(cc[:,0],cc[:,1],cc[:,2])],.5/P/sc);m=headpaint(*c,yaw,r,brow)(p);m[m==CLOTH]=SKIN;b=np.radians(look-yaw);dx,dy,dz=p[:,0]-c[0],p[:,1]-c[1]+(.125 if head!='wreath' else .10),p[:,2]-c[2];X,Z=dx*np.cos(b)+dz*np.sin(b),-dx*np.sin(b)+dz*np.cos(b);g=np.radians(nod);X,Y=X*np.cos(g)+dy*np.sin(g),-X*np.sin(g)+dy*np.cos(g);s.points(np.column_stack([x+flip*X*sc,y+Y*sc,z+Z*sc*k]),m)
def athena2(s):
    # Athena on a rock, chin lifted, spear in hand; two Nikai have brought a trophy's shield.
    x=.34;n='citizen_seated_hestia_KAS202';h=.72;sc=h/(2-.155)
    keep=lambda X,Y,Z:~(((Y>1.60)&(X<.10)&(X>-.35))|((Y>1.42)&(X<-.10))|((Y>1.12)&(X<-.17))|(Y>1.66));s.sweep([(x-.235,.02,.035),(x-.20,.88,.035)],[.0062,.0055],GOLD,0)
    s.body(n,x,h,8,1,0,0,.060,.44,0,keep,lambda p:np.where((p[:,0]>-.05)&(p[:,1]<.72)&(p[:,1]>.155)&~((p[:,0]<.06)&(p[:,1]<.45)),ROCK,np.where((p[:,1]<.36)|((p[:,0]>.40)&(p[:,1]<1.12)),SKIN,CLOTH)).astype(np.uint8),foot=.155)
    g=lambda p:(x+p[0]*sc,(p[1]-.155)*sc,.060+p[2]*sc*.44);N=g((.02,1.60,.05));s.sweep([(N[0]+.045,N[1]-.045,.085),(N[0]+.012,N[1]-.005,.078),(N[0]-.004,N[1]+.03,.075)],[.046,.036,.028],SKIN,.006,.6);head_(s,'lemnia',N[0],N[1],N[2]+.01,-66,.395,.6);s.helmet(N[0]-.010,N[1]+.088,N[2]+.02,.052,-1,-12)
    S=g((-.10,1.46,.22));s.arm(S,R_(S,-.07,-.085),R_(S,-.135,.015),z=(S[2],.115,.06),r=.95,grip=True,ang=110,sleeve=.4)
    s.shield(x+.21,.15,.075,.15,.10,-8)
    train(s,-.12,.2,.02,-1,.15);at,r,l=person(s,-.10,'hebe0',50,.80,1,.05,.17,'hebe',72,z0=.035);wings(s,at,r,l,1,near=0,L=.27)
    at,r,l=person(s,-.10,'hebe0',50,.80,1,.05,.17,'hebe',72,z0=.04);S=at(r);s.arm(S,R_(S,.035,-.135),R_(S,.125,-.10),z=(S[2]+.004,.105,.10));T=at(l)
    train(s,-.47,.2,.02,-1,.15);at,r,l=person(s,-.47,'veil',-160,.79,1,.03,.06,'wreath',70,z0=.045);wings(s,at,r,l,1,near=0,L=.22);S=at(l);s.arm(R_(S,.0,0),R_(S,.09,-.09),R_(S,.19,-.02),z=(.085,.095,.075));scarf(s,at((-.2,1.4,0))[:2],at((-.2,1.1,0))[:2],-1,.14,.03)
def post(s,x):s.sweep([(x,.02,.030),(x+.004,.45,.032),(x-.004,.86,.030)],[.017,.015,.013],BULL,0);s.sweep([(x-.15,.665,.030),(x+.15,.675,.030)],[.010,.010],BULL,.003)
def trophy1(s):
    post(s,0);s.shield(.135,.50,.040,.125,.085,-6);s.cuirass(0,.555,.050,.20,.23);s.helmet(0,.775,.045,.060,1);[s.sweep([(a,.33,.040),(a+.004,.23,.046),(a,.13,.038)],[.020,.025,.013],GOLD,0,.8) for a in(-.035,.032)];[s.sweep([(a-.010,.315,.056),(a,.337,.062),(a+.011,.315,.056)],[.0035]*2,GOLD,.002) for a in(-.035,.032)]
    for f,b,h,ry,ln in((1,'kary0','wreath',62,.03),(-1,'hebe0','hebe',48,.05)):
        x=-.38*f;train(s,x,.2,.02,-f,.17);at,r,l=person(s,x,b,ry,.79,f,ln+.02,.18,h,78,z0=.04,nod=-6);wings(s,at,r,l,f);at,r,l=person(s,x,b,ry,.79,f,ln+.02,.18,h,78,z0=.045,nod=-6);S=at(r);T=at(l)
        if f>0:s.arm(S,R_(S,.105,.02),R_(S,.215,.135),z=(S[2]+.004,.095,.075));s.arm((S[0]+.02,S[1]-.01),R_(S,.10,-.11),R_(S,.205,-.115),z=(S[2],.105,.09))
        else:s.arm(S,R_(S,-.075,-.09),R_(S,-.165,-.02),z=(S[2]+.004,.11,.095))
def trophy2(s):
    # Persian spoils: soft cap, sleeved tunic, wicker shield, bow case.
    x0=.30;post(s,x0)
    s.sheet([(x0-.050,.50),(x0-.085,.40),(x0-.115,.285)],[(x0+.050,.50),(x0+.085,.40),(x0+.110,.285)],.078,.078,9,.013,RED,.01,True,.8)
    s.sweep([(x0,.645,.045),(x0,.56,.050),(x0,.475,.046)],[.050,.062,.052],RED,0,.6);s.folds([(x0-.05,.64),(x0-.045,.55),(x0-.05,.48)],[(x0+.05,.64),(x0+.045,.55),(x0+.05,.48)],8,.0035,.005,(RED,))
    for a in(-1,1):s.sweep([(x0+a*.040,.650,.050),(x0+a*.115,.640,.045),(x0+a*.150,.56,.040),(x0+a*.155,.50,.036)],[.026,.021,.019,.014],RED,.006,.7);s.folds([(x0+a*.06,.67),(x0+a*.14,.65),(x0+a*.175,.55)],[(x0+a*.06,.62),(x0+a*.115,.61),(x0+a*.135,.53)],3,.003,.004,(RED,))
    s.sweep([(x0-.052,.49,.072),(x0,.480,.086),(x0+.052,.49,.072)],[.006]*2,GOLD,0)
    s.sweep([(x0,.735,.045),(x0+.004,.80,.050),(x0+.035,.845,.050)],[.040,.042,.020],CLOAK,0,.9);s.sheet([(x0-.036,.76),(x0-.05,.70)],[(x0+.03,.74),(x0+.045,.69)],.055,.055,4,.006,CLOAK,.02,False)
    s.ellipse(x0+.20,.24,.022,.085,.20,.030,-8,ROCK,0,lambda u,v,q:np.where(q>.92,1.15,.75+.22*np.cos(v*52)*np.sign(np.cos(u*24))));s.sweep([(x0-.115,.03,.020),(x0-.100,.17,.030),(x0-.082,.26,.030)],[.018,.030,.026],BULL,0,.6);s.sweep([(x0-.095,.22,.035),(x0-.055,.30,.035),(x0-.060,.37,.030),(x0-.035,.41,.030)],[.006,.007,.004],ROCK,0);s.folds([(x0-.14,.05),(x0-.128,.24)],[(x0-.085,.05),(x0-.06,.24)],4,.0025,.003,(BULL,))
    train(s,-.02,.2,.02,-1,.15);at,r,l=person(s,-.03,'kary0',58,.79,1,.08,.18,'hebe',80,z0=.035,nod=-4);wings(s,at,r,l,1,near=0,L=.28);at,r,l=person(s,-.03,'kary0',58,.79,1,.08,.18,'hebe',80,z0=.045,nod=-4);S=at(r);s.arm(S,R_(S,.10,.015),R_(S,.205,.10),z=(S[2]+.004,.095,.08));s.arm((S[0]+.015,S[1]-.015),R_(S,.075,-.125),R_(S,.165,-.135),z=(S[2],.105,.085))
    train(s,-.45,.2,.02,-1,.16);at,r,l=person(s,-.45,'weaver',20,.79,1,.0,.04,'wreath',40,z0=.045);wings(s,at,r,l,1,near=0,L=.25,up=.09);at,r,l=person(s,-.45,'weaver',20,.79,1,.0,.04,'wreath',40,z0=.05);scarf(s,at((.2,1.0,.05))[:2],at((.2,.75,.05))[:2],1,.13,.05)
def libation(s):
    train(s,-.36,.2,.02,-1,.18);at,r,l=person(s,-.35,'hebe',48,.80,1,.055,.20,'hebe',80,z0=.04);wings(s,at,r,l,1);person(s,-.35,'hebe',48,.80,1,.055,.20,'hebe',80,z0=.05)
    # An incense stand between them.
    x=.02;s.ellipse(x,.03,.030,.055,.018,.03);s.sweep([(x,.03,.045),(x,.30,.045),(x,.50,.045)],[.008,.006,.007],GOLD,0);[s.ellipse(x,y,.045,.016,.007,.016) for y in(.14,.27,.40)];s.ellipse(x,.515,.045,.042,.020,.030);s.ellipse(x,.545,.045,.034,.030,.026,0,GOLD,0,lambda u,v,q:np.sqrt(np.clip(1-q*q,0,1))*(.86+.14*np.cos(u*26)))
    train(s,.38,.2,.02,1,.18);at,r,l=person(s,.38,'kary0',52,.79,-1,.055,.20,'wreath',74,z0=.04);wings(s,at,r,l,-1);at,r,l=person(s,.38,'kary0',52,.79,-1,.055,.20,'wreath',74,z0=.05);S=at(r);s.arm(S,R_(S,-.075,-.105),R_(S,-.185,-.055),z=(S[2]+.004,.11,.095));s.arm((S[0]+.03,S[1]-.02),R_(S,.04,-.15),R_(S,-.055,-.20),z=(S[2],.09,.105),grip=True)
def haste(s):
    for i,(x,b,h,ry,hr) in enumerate(((-.34,'hebe0','wreath',62,84),(.33,'kary0','hebe',50,-40))):
        train(s,x-.02,.24,.02,-1,.23,n=11);scarf(s,(x+.02,.58),(x-.0,.44),-1,.30,.022,8,CLOAK,.06,.14);at,r,l=person(s,x,b,ry,.80,1,.13,.28,h,hr,z0=.035);wings(s,at,r,l,1,L=.33,near=i);at,r,l=person(s,x,b,ry,.80,1,.13,.28,h,hr,z0=.05);S,T=at(r),at(l)
        s.folds([(x+.02,.44),(x-.02,.28),(x-.12,.04)],[(x+.08,.42),(x+.05,.24),(x-.02,.03)],6,.004,.006)
        if i==0:s.arm(S,R_(S,.06,-.12),R_(S,.165,-.085),z=(S[2]+.004,.105,.10));s.sweep([(x+.20,.40,.105),(x+.215,.58,.105),(x+.225,.72,.100)],[.0045]*2,GOLD,0);[s.feather(x+.215+.002*k,.56+k*.022,90+q*38,.052,.0055,.098,tilt=.001,mat=GOLD) for k in range(7) for q in(-1,1)]
        else:s.arm(S,R_(S,-.075,-.075),R_(S,-.05,.045),z=(S[2]+.004,.11,.10),grip=True);s.arm((T[0]-.01,T[1]),R_(T,.09,-.055),R_(T,.185,.015),z=(.075,.085,.075))
def spoils(s):
    train(s,-.36,.2,.02,-1,.18);at,r,l=person(s,-.36,'kary0',40,.79,1,.055,.20,'hebe',66,z0=.04);wings(s,at,r,l,1);at,r,l=person(s,-.36,'kary0',40,.79,1,.055,.20,'hebe',66,z0=.045);S,T=at(r),at(l);s.shield(-.215,.44,.070,.145,.115,6);s.arm(S,R_(S,.02,-.145),R_(S,.11,-.215),z=(S[2]+.004,.12,.115))
    train(s,.32,.2,.02,-1,.17);at,r,l=person(s,.33,'hebe0',-50,.80,-1,.02,.03,'wreath',-74,z0=.04);wings(s,at,r,l,1,L=.30);at,r,l=person(s,.33,'hebe0',-50,.80,-1,.02,.03,'wreath',-74,z0=.045);S=at(l);s.arm(S,R_(S,.075,-.11),R_(S,.185,-.07),z=(S[2]+.004,.11,.10),ang=20)
    [s.sweep([(.56+a,.545,.092+b),(.565+a,.49,.10+b),(.557+a,.42,.092+b)],[.020,.023,.013],GOLD,0,.8) for a,b in((0,0),(.032,-.008))];scarf(s,at((-.1,1.3,0))[:2],at((-.1,1.05,0))[:2],-1,.18,.03)
def turning(s):
    # One seen from behind, one from in front, a long fillet held between them.
    train(s,-.35,.2,.02,-1,.16);at,r,l=person(s,-.34,'hebe0',150,.80,1,.03,.07,'hebe',98,z0=.040);S,T=at(r),at(l);m=(S+T)/2
    s.wing((m[0]-.02,m[1]-.02),(m[0]-.10,m[1]+.09),262,182,.22,.32,.062,flip=-1);s.wing((m[0]+.03,m[1]-.02),(m[0]+.085,m[1]+.09),278,345,.20,.24,.060,flip=1);head_(s,'hebe',m[0]+.01,m[1]+.045,.050,98,.42,.6)
    s.arm(R_(m,.07,-.0),R_(m,.15,-.085),R_(m,.245,-.02),z=(.075,.08,.075))
    train(s,.36,.2,.02,1,.17);at,r,l=person(s,.35,'weaver',-12,.79,-1,.0,.05,'wreath',18,z0=.04);wings(s,at,r,l,-1,L=.31);at,r,l=person(s,.35,'weaver',-12,.79,-1,.0,.05,'wreath',18,z0=.05);S=at((.12,1.5,.18));s.arm(S,R_(S,-.075,-.075),R_(S,-.17,-.02),z=(.10,.115,.10))
    c=[(-.085,.60,.088),(.0,.545,.080),(.10,.60,.100)];s.sweep(c,[.006,.007,.006],RED,0,.8);s.sheet([(-.095,.59),(-.115,.50),(-.09,.42)],[(-.078,.59),(-.09,.50),(-.065,.41)],.075,.075,2,.006,RED,.03,False);s.sheet([(.10,.59),(.085,.50),(.11,.41)],[(.12,.59),(.11,.50),(.135,.42)],.085,.085,2,.006,RED,.03,False)
def crest(s):
    train(s,-.33,.2,.02,-1,.18);at,r,l=person(s,-.34,'kary0',15,.80,1,.04,.18,'lemnia',38,z0=.035);wings(s,at,r,l,1,L=.34);at,r,l=person(s,-.34,'kary0',15,.80,1,.04,.18,'lemnia',38,z0=.045,nod=8);S,T=at(r),at(l);s.arm(S,R_(S,-.02,-.135),R_(S,.075,-.115),z=(S[2],.09,.115));s.helmet(-.215,.535,.115-.03,.052,1);s.arm(T,R_(T,.045,-.12),R_(T,-.0,-.135),z=(T[2],.095,.12),ang=160)
    train(s,.36,.2,.02,1,.17);at,r,l=person(s,.36,'hebe0',44,.80,-1,.06,.18,'hebe',62,z0=.04);wings(s,at,r,l,-1);at,r,l=person(s,.36,'hebe0',44,.80,-1,.06,.18,'hebe',62,z0=.045);S,T=at(r),at(l);s.sweep([(.155,.02,.075),(.165,.50,.100),(.175,.86,.085)],[.0058,.0055,.005],GOLD,0);s.feather(.175,.835,88,.06,.010,.080,tilt=0,mat=GOLD);s.arm(S,R_(S,-.05,-.125),R_(S,-.135,-.05),z=(S[2]+.004,.11,.105),grip=True,ang=95)
    scarf(s,at((-.2,1.35,-.1))[:2],at((-.2,1.05,-.1))[:2],1,.18,.03)
def inside(p,q):
    """Which points lie in the closed outline q."""
    r=np.zeros(len(p),bool)
    for(ax,ay),(bx,by) in zip(q,np.roll(q,-1,0)):
        if ay!=by:r^=((ay>p[:,1])!=(by>p[:,1]))&(p[:,0]<(bx-ax)*(p[:,1]-ay)/(by-ay)+ax)
    return r
# Outlines traced on the carved man, seen from his side: millimetres forward and up.
citizen={k:np.array(q,float)/1000 for k,q in dict(
    neck=[(-165,1785),(-161,1770),(-154,1748),(-124,1693),(-91,1642),(-54,1600),(28,1515),(5,1600),(-1,1682),(-60,1763),(-70,1812),(-143,1812)],
    hand=[(28,1515),(61,1541),(72,1545),(94,1543),(97,1525),(134,1514),(138,1473),(131,1425),(105,1420),(97,1425),(61,1477)],
    hair=[(-230,2050),(90,2050),(90,1722),(15,1689),(-3,1687),(-56,1684),(-60,1726),(-80,1744),(-80,1800),(-88,1803),(-143,1775),(-165,1783),(-230,1800)],
    face=[(80,1940),(41,1934),(34,1928),(4,1923),(-12,1919),(-12,1899),(-29,1877),(-32,1844),(-34,1822),(-10,1814),(-3,1800),(12,1799),(20,1803),(34,1807),(80,1803)],
    ear=[(-93,1851),(-89,1862),(-78,1868),(-67,1866),(-62,1852),(-64,1830),(-68,1815),(-76,1809),(-83,1820),(-90,1836)],
    hem=[(-90,194),(-28,208),(43,244),(131,294),(202,347),(249,388),(270,403)]).items()}
# Traced on the finished carvings, in millimetres of the slab; his from the middle of his body.
his={'eye':[(-0.8,740.7),(5.0,742.2),(7.5,741.2),(6.5,737.7),(1.7,737.8)],
 'iris':(4.8,739.9),
 'lid':[(-2.1,740.7),(5.0,742.3),(9.6,744.6)],
 'brow':[(-4.2,747.1),(4.2,749.3),(13.8,749.5)],
 'lips':[(10.4,711.7),(13.8,715.4),(15.4,710.0),(14.2,704.6),(10.8,705.4)]}
hers={'couple':{'hair':[(57.9,688.4),(62.7,671.7),(74.3,669.6),(84.8,664.5),(104.2,653.3),(111.7,649.3),(119.2,649.6),(122.9,655.5),(124.4,660.8),(129.7,662.0),(136.4,658.5),(138.0,652.5),(133.8,635.8),(152.8,633.1),(159.6,657.0),(170.0,657.0),(183.5,676.5),(183.5,715.3),(159.6,735.5),(140.1,730.3),(114.7,731.0),(77.3,717.6)],
 'ribbon':[[(59.4,676.5),(77.3,674.7),(98.3,673.3),(117.7,670.8),(126.4,676.9),(136.4,672.0),(152.8,670.5),(158.1,664.5),(138.6,656.3),(135.6,658.5),(129.7,662.0),(120.7,662.7),(104.2,666.7),(84.8,669.7),(74.3,669.6),(59.4,671.7)],[(89.6,708.6),(94.1,707.8),(128.5,678.7),(124.4,675.7)]],
 'eye':[(79.1,651.3),(83.3,652.5),(89.0,651.3),(91.1,650.6),(87.5,648.7),(83.3,647.8),(80.0,649.0)],
 'iris':(82.4,650.3),
 'lid':[(77.0,651.9),(83.3,653.4),(91.5,650.9)],
 'brow':[(70.8,655.2),(77.3,657.6),(87.1,657.3),(93.5,654.6)],
 'lips':[(76.6,623.8),(79.6,624.4),(87.1,623.8),(87.5,621.9),(84.1,618.9),(79.6,618.5),(78.1,621.9)],
 'lobe':(127.0,637.3)},
 'sisters':{'hair':[(-96.6,752.7),(-54.7,752.7),(-30.8,740.7),(-3.9,725.0),(14.0,707.8),(17.8,689.9),(12.5,680.2),(0.6,679.4),(-20.3,673.5),(-32.3,669.7),(-38.3,665.2),(-42.0,664.5),(-44.3,669.0),(-45.8,675.0),(-48.0,682.4),(-53.2,686.2),(-59.2,683.9),(-62.9,678.0),(-62.9,670.5),(-68.8,666.7),(-69.1,655.2),(-86.1,655.2),(-85.4,676.5),(-96.6,682.4)],
 'ribbon':[[(-82.4,688.4),(-79.4,690.2),(-59.2,690.7),(-43.5,692.2),(-23.3,689.9),(10.3,689.9),(17.0,688.7),(15.5,680.9),(-0.2,679.4),(-23.3,686.6),(-47.2,686.6),(-56.2,686.9),(-66.7,685.4),(-83.1,682.4)],[(-47.2,701.9),(-6.1,721.0),(-2.4,717.6),(-12.9,717.6),(-39.8,701.1),(-45.8,692.2),(-53.2,692.2)]],
 'eye':[(-16.2,661.2),(-11.4,663.0),(-5.7,663.3),(-8.1,659.4),(-12.9,658.5)],
 'iris':(-9.7,661.2),
 'lid':[(-17.7,662.0),(-12.1,663.6),(-4.6,664.1)],
 'brow':[(-20.0,665.4),(-11.4,667.5),(-0.9,666.9)],
 'lips':[(-24.1,635.4),(-18.1,636.1),(-10.6,633.9),(-11.4,631.3),(-18.1,628.6),(-23.3,631.6)],
 'lobe':(-53.2,660.3)},
 'mistress':{'hair':[(-219.0,626.0),(-179.0,627.0),(-158.0,621.0),(-138.0,612.0),(-120.0,602.0),(-113.0,584.0),(-116.0,577.0),(-120.0,572.0),(-130.0,570.0),(-145.0,563.0),(-155.0,558.0),(-161.0,554.5),(-164.0,551.0),(-167.0,554.0),(-167.0,559.0),(-170.0,561.5),(-172.0,568.5),(-179.0,570.0),(-184.0,564.0),(-183.0,553.0),(-185.0,550.5),(-194.0,549.5),(-201.0,554.0),(-200.0,559.0),(-212.0,560.0),(-218.0,580.0)],
 'ribbon':[[(-188.0,573.0),(-170.0,576.0),(-150.0,576.2),(-120.0,578.0),(-114.0,578.5),(-115.0,572.0),(-129.0,571.5),(-150.0,574.0),(-165.0,572.0),(-173.0,569.5),(-187.0,567.5),(-198.0,566.5),(-200.0,569.0)],[(-177.0,582.0),(-166.0,590.0),(-149.0,607.0),(-142.0,608.5),(-145.0,604.5),(-157.0,596.0),(-169.0,583.0),(-171.0,578.0),(-179.0,577.0)]],
 'eye':[(-142.0,554.2),(-138.1,555.1),(-134.4,555.5),(-136.1,551.6),(-140.0,551.9)],
 'iris':(-137.6,553.6),
 'lid':[(-143.1,554.2),(-138.1,555.2),(-133.8,555.9)],
 'brow':[(-147.2,557.2),(-140.0,558.2),(-130.0,559.2)],
 'lips':[(-143.8,526.9),(-140.0,529.8),(-135.6,528.2),(-134.4,525.1),(-138.1,523.6),(-141.9,523.2)],
 'lobe':(-173.8,546.0)}}
hem={'couple':[(-7,185),(6,180),(35,169),(62,158),(99,149),(129,143),(141,155),(153,138),(172,119)],
 'sisters':[(-208,201),(-193,203),(-169,210),(-127,223),(-84,248),(-54,272),(-33,296),(-24,307)],
 'mistress':[(-144,54),(-107,43),(-59,39),(-10,51),(38,76),(101,112)]}
wrap={'couple':[(-20,900),(-7,185),(6,180),(35,169),(62,158),(99,149),(129,143),(141,155),(153,138),(172,119),(210,900)],
 'sisters':[(-215,900),(-208,201),(-193,203),(-169,210),(-127,223),(-84,248),(-54,272),(-33,296),(-24,307),(-16,272),(4,263),(60,440),(60,900)],
 'mistress':[(-259,218),(-241,258),(-204,288),(-156,303),(-101,288),(-65,318),(-41,331),(38,300),(90,273),(104,234),(101,112),(38,76),(-10,51),(-59,39),(-107,43),(-144,54),(-168,118),(-195,179),(-259,185)]}
shoulder={'couple':[(81.1,603.2),(103.0,604.7),(106.5,612.2),(109.9,622.3),(117.7,623.4),(131.9,620.4),(147.6,621.2),(171.5,601.7),(174.5,550.9),(77.3,550.9)],
 'sisters':[(-108.5,612.9),(-90.6,616.4),(14.0,618.9),(23.0,616.7),(32.0,595.7),(32.0,550.9),(-108.5,550.9)],
 'mistress':[(-192,546),(-247,512),(-222,488),(-180,476),(-144,476),(-119,488),(-141,518)]}
def dress(s,name):
    """The woman's coloured mantle with its border, the ribbons in her hair, her face."""
    # Two are wrapped to the neck; the seated wife's dress is cut round below the collar bone.
    if name=='mistress':s.fill(shoulder[name],SKIN,(CLOTH,))
    else:s.fill(shoulder[name],MANTLE,(CLOTH,SKIN))
    s.fill(wrap[name],MANTLE,(CLOTH,));s.border(hem[name],MANTLE);s.face(hers[name])
def man(s,x,h=.80,flip=1,ry=60,z0=.040,k=.46):
    """A bearded citizen in his cloak; the scroll case and base of the cast are left out."""
    n='citizen_sophocles_KAS633';foot=.075;sc=h/(2-foot);a=np.radians(ry);at=lambda p:np.array([x+flip*(p[0]*np.cos(a)+p[2]*np.sin(a))*sc,(p[1]-foot)*sc,z0+(-p[0]*np.sin(a)+p[2]*np.cos(a))*sc*k])
    def paint(p):
        y=p[:,1];X=p[:,0]*np.cos(a)+p[:,2]*np.sin(a);m=np.full(len(p),CLOAK,np.uint8);v=np.column_stack([X,y])
        for part in('neck','hand','hair','face','ear'):m[inside(v,citizen[part])]=HAIR if part=='hair' else TAN
        m[(X>-.09)&(y<np.interp(X,*citizen['hem'].T))]=TAN
        return m
    q=lambda X,y:(x+flip*X*sc,(y-foot)*sc);s.sheet([q(-.188,.52),q(-.170,.34),q(-.118,.215)],[q(-.02,.52),q(-.03,.33),q(-.04,.20)],.034,.052,4,.008,CLOAK,.01)
    s.body(n,x,h,ry,flip,0,0,z0,k,0,lambda X,Y,Z:~((Y<.42)&(X*np.cos(a)+Z*np.sin(a)<-.088)),paint,foot=foot)
    f=lambda l:[(1000*x+flip*u,v) for u,v in l];s.face({k:f([q])[0] if k=='iris' else f(q) for k,q in his.items()})
    mm=lambda l:[(1000*x+flip*u*1000*sc,(v-foot)*1000*sc) for u,v in l];s.border(mm(citizen['hem']),CLOAK);s.border(mm([(-.154,1.748),(-.124,1.693),(-.091,1.642),(-.054,1.600),(.028,1.515),(.061,1.477),(.097,1.425)]),CLOAK,-flip)
    return at
def clasp(s,x,y,z,u=1.):
    """Two right hands held: the fingers of the one close over the back of the other."""
    s.sweep([(x-.030*u,y-.004*u,z),(x,y,z+.004),(x+.028*u,y+.002*u,z)],[.0110*u,.0140*u,.0110*u],SKIN,.003,.7)
    for i in range(4):s.sweep([(x+(.020-.0085*i)*u,y+.013*u,z+.003),(x+(.014-.0085*i)*u,y+.003*u,z+.0125),(x+(.009-.0085*i)*u,y-.009*u,z+.008)],[.0042*u,.0042*u,.0032*u],SKIN,.0010)
    s.sweep([(x+.022*u,y+.008*u,z+.006),(x+.004*u,y+.016*u,z+.009),(x-.013*u,y+.015*u,z+.006)],[.0048*u,.0046*u,.0036*u],SKIN,.0014);s.sweep([(x-.022*u,y-.010*u,z+.004),(x+.002*u,y-.014*u,z+.006),(x+.018*u,y-.012*u,z+.003)],[.0045*u,.0042*u,.0034*u],SKIN,.0014)
def offer(s,A,B,C,z,r=.85,mat=CLOTH,n=7,far=.35,skin=SKIN):
    """An arm held out to be taken. The upper arm and `far` of the forearm lie under cloth (mat), or are bare."""
    A,B,C=(np.array(p,float) for p in(A,B,C));Q=B+(C-B)*far;zq=z[1]+(z[2]-z[1])*far;side=np.sign(C[0]-B[0])
    s.sweep([(*B,z[1]-.002),(*(B+(C-B)*.3+[0,.002]),z[1]+(z[2]-z[1])*.3),(*C,z[2])],[.0165*r,.0178*r,.0098*r],skin,.004)
    if mat is None:s.sweep([(*A,z[0]-.006),(*((A+B)/2-[side*.003,0]),(z[0]+z[1])/2),(*B,z[1])],[.021*r,.0205*r,.0165*r],SKIN,.010);return
    s.sweep([(*A,z[0]-.036),(*((A+B)/2-[side*.004,.002]),(z[0]+z[1])/2-.008),(*B,z[1]-.004),(*Q,zq-.004)],[.030*r,.032*r,.027*r,.0225*r],mat,.018)
    # Folds run round the elbow; the edge of the cloth makes a roll over the forearm.
    u=np.array([side*.026,0]);n+=3;s.folds([A-u,(A+B)/2-u*1.05,B-u*.6-[0,.016]],[A+u*.8,(A+B)/2+u*.9,B+u*.7+[0,.022]],n,.0042,.0066,(mat,),.30)
    c=np.array([-(C-B)[1],(C-B)[0]])/np.linalg.norm(C-B)*side;s.sweep([(*(Q-c*.021*r),zq+.004),(*Q,zq+.0215*r),(*(Q+c*.021*r),zq+.004)],[.0036]*3,mat,.002)
def couple(s):
    # Husband and wife stand and take hands.
    man(s,-.095,.80,1,58,.034);w,r,l=person(s,.105,'mantle',-62,.745,1,0,0,'hebe',-74,nod=6,z0=.032,k=.46);C=(.016,.487)
    offer(s,(.112,.560),(.098,.487),(C[0]+.022,C[1]),(.066,.082,.090),.86,MANTLE,6,.40);offer(s,(-.098,.560),(-.070,.462),(C[0]-.022,C[1]),(.070,.086,.090),.92,CLOAK,7,.30,TAN);clasp(s,*C,.092)
def sisters(s):
    # A woman in her cloak takes leave of an older man.
    man(s,.095,.80,-1,58,.034);w,r,l=person(s,-.105,'wrap',58,.725,1,0,0,'hebe',72,nod=4,z0=.032,k=.46);C=(-.018,.487)
    # The cast's body ends in a level cut: round the shoulders, and roll the edge of the cloak over.
    top=lambda x:.6170-.024*smooth(-.022,.026,x)-.016*smooth(-.060,-.100,x);X,Y=np.meshgrid((np.arange(W)-W/2)/P,(H-1-np.arange(H))/P);cut=((s.m==CLOTH)|((s.m==SKIN)&(Y<.6185)&((X<-.071)|(X>-.019))))&(X<.045)&(Y>top(X))&(Y<.625);s.z[cut]=0;s.m[cut]=GROUND
    e=[];
    for x in np.linspace(-.093,.022,9):j,i=s.px(x,top(x)-.006);e.append((x,top(x)-.0035,max(.03,float(s.z[int(i),int(j)])-.0035)))
    s.sweep(e,[.0035,.0055,.0060,.0055,.0040],CLOTH,.002)
    offer(s,(-.112,.575),(-.098,.482),(C[0]-.022,C[1]),(.066,.082,.090),.86,MANTLE,6,.35);offer(s,(.098,.560),(.070,.462),(C[0]+.022,C[1]),(.070,.086,.090),.92,CLOAK,7,.30,TAN);clasp(s,*C,.092)
def mistress(s):
    # The wife sits, as on the stelai of the years after 420; her husband stands before her.
    x=-.115;n='citizen_seated_hestia_KAS2118';h=.555;sc=h/2;man(s,.190,.80,-1,58,.034)
    # Her chair, a klismos, from the side: curved leg, rail and a leaning back. The cloth hides the rest.
    s.sweep([(x-.105,.186,.026),(x-.130,.10,.030),(x-.180,.012,.026)],[.0125,.011,.009],WOOD,.002);s.sweep([(x-.022,.186,.046),(x-.006,.10,.050),(x+.030,.012,.046)],[.0125,.011,.009],WOOD,.002)
    s.sweep([(x-.125,.186,.034),(x+.02,.186,.044)],[.0125,.0125],WOOD,.002);s.sweep([(x-.112,.186,.020),(x-.128,.30,.020),(x-.172,.43,.020)],[.012,.010,.009],WOOD,.002)
    a=np.radians(-28);s.body(n,x,h,-28,1,0,0,.050,.36,.0,lambda X,Y,Z:~((Y<.66)&(X<-.10)),lambda p:np.where(p[:,1]>1.86,SKIN,CLOTH).astype(np.uint8),foot=0)
    g=lambda p:(x+(p[0]*np.cos(a)+p[2]*np.sin(a))*sc,p[1]*sc,.060+(-p[0]*np.sin(a)+p[2]*np.cos(a))*sc*.36);N=g((-.16,1.90,.0));head_(s,'hebe',N[0],N[1],N[2],66,.350,.55,nod=-6)
    # The cast is broken behind her elbow: calm the break and fold it as cloth.
    X,Y=np.meshgrid((np.arange(W)-W/2)/P,(H-1-np.arange(H))/P);t=smooth(1,.75,np.hypot((X+.279)/.040,(Y-.375)/.055))*(s.z>.004);w=gaussian_filter((s.z>.004)*1.,14);s.z=s.z*(1-t)+t*gaussian_filter(s.z,14)/w.clip(.3);s.folds([(-.305,.43),(-.300,.37),(-.302,.32)],[(-.250,.43),(-.256,.37),(-.252,.32)],6,.0040,.0050,fade=.3)
    C=(.062,.440);S=g((-.30,1.60,.30));offer(s,S[:2],(S[0]+.050,S[1]-.100),(C[0]-.022,C[1]),(S[2]+.006,.098,.096),.90,CLOTH,7,.22);offer(s,(.190,.560),(.150,.452),(C[0]+.022,C[1]),(.070,.090,.096),.92,CLOAK,7,.28,TAN);clasp(s,*C,.098)
    s.sweep([(-.055,.032,.040),(.070,.032,.040)],[.011,.011],WOOD,0);[s.sweep([(q,.030,.040),(q+.004*d,.008,.040)],[.010,.008],WOOD,.002) for q,d in((-.045,-1),(.060,1))]   # her footstool
slabs=dict(couple=couple,sisters=sisters,mistress=mistress,bull1=bull1,bull2=bull2,sandal=sandal,athena1=athena1,athena2=athena2,trophy1=trophy1,trophy2=trophy2,libation=libation,haste=haste,spoils=spoils,turning=turning,crest=crest)
def carve(name,work):
    _,_,tag=field(name);s=Slab((list(slabs).index(name)-len(steles))%50+3);slabs[name](s);ground(s);s.z=np.clip(s.z,0,.142)
    if name in steles:dress(s,name)
    d=f'{work}/{tag}';os.makedirs(d,exist_ok=True);s.look(d+'/look.png');np.savez(d+'/relief.npz',z=s.z.astype(np.float32),m=s.m,P=P);print(name,round(float(s.z.max()),3),flush=True)
# --- colour ------------------------------------------------------------------------------------
def pack(name,work,out,maps=True):
    """Blue ground, white marble dress with a coloured cloak, gilded wings: restrained, a little worn.
    Blue and red survive on Attic reliefs of these years (V. Brinkmann, Gods in Color, 2007); the wings' gold is a guess."""
    import tempfile,paint as Pt
    wide,high,tag=field(name);d=f'{work}/{tag}';q=np.load(d+'/relief.npz');z=q['z'][::-1].astype(float);m=q['m'][::-1];r=np.random.default_rng(len(name)*7+3)
    noise=lambda a:(lambda n:(n-n.mean())/n.std())(gaussian_filter(r.normal(size=z.shape),a*P/1250));q=float(P/1250);hexc=lambda h:((np.array([h>>16&255,h>>8&255,h&255])/255+.055)/1.055)**2.4
    cloak={'bull1':0x9c4a3c,'bull2':0xc2913f,'sandal':0xc79a4a,'athena1':0x8e3f3a,'athena2':0x5f7fa6,'trophy1':0xc79a4a,'trophy2':0x5f7fa6,'libation':0xc79a4a,'haste':0xa8503f,'spoils':0x5f7fa6,'turning':0xc79a4a,'crest':0x9c4a3c,'couple':0x9c5140,'sisters':0xbd9150,'mistress':0x964a40}[name];second={'couple':0xc9a566,'sisters':0xb0705f,'mistress':0x8aa08c}.get(name,0xc9a566)
    pal=np.array([hexc(h) for h in(0x3f648f,0xeed6bd,0x6b3a22,0xece3d2,cloak,0xd9a441,0xc98f34,0xdca646,0x9a5c36,0xa39885,0x96362c,0x1d1a18,0x35557f,0x3a2a20,0xf6efe2,0x35200f,0xb0503e,second,0xcf9f78)]);c=pal[m]
    # Soften the seams between colours by less than a millimetre.
    c=np.stack([gaussian_filter(c[...,k],.8) for k in range(3)],-1)
    zs=gaussian_filter(z,.6);cur=lambda a:(zs-gaussian_filter(zs,a*q))*1250/a;fine,mid=cur(3),cur(10);marble=hexc(0xeae0cd)
    gold=np.isin(m,(WING,COVERT,GOLD));base=np.isin(m,(GROUND,))
    # Four summers old in 406: only the sharpest edges have lost a little.
    wear=np.clip(.10*np.clip(fine,0,1)+.05*np.clip(noise(26)-.8,0,1),0,.16)*np.where(np.isin(m,(SKIN,TAN)),.2,1)
    if name in steles:
        # Older and lower than the parapet, in reach of rain and hands: thin colour, bare on the ridges, the blue brushed on unevenly.
        thin=np.zeros(z.shape);dyed=np.isin(m,(CLOAK,MANTLE,LINE,RED));thin[dyed]=.20;thin+=dyed*(.42*np.clip(fine*1.3,0,1)+.22*np.clip(mid*.8,0,1)+.10*np.clip(noise(14),-1,2));thin+=(m==HAIR)*(.05+.30*np.clip(fine*1.2,0,1))
        # Not at the outline: worn edges there would draw a pale rim round every figure.
        k=int(4*q)|1;thin*=np.where(gaussian_filter(((maximum_filter(z,k)+maximum_filter(-z,k))>.012)*1.,1.5*q)>.15,.25,1);thin[m==LINE]*=.25
        up=np.linspace(1,0,z.shape[0])[:,None];strokes=sum(gaussian_filter(r.normal(size=z.shape),(a*q,b*q))*np.sqrt(a*b)*q*3.5 for a,b in((5,16),(14,6)));thin+=base*(.17+.030*noise(60)+.022*noise(15)+.012*strokes+.02*noise(3)+.14*up**3);wear=np.clip(np.maximum(wear,thin),0,.80)
    c=c*(1-wear[...,None])+marble*wear[...,None]
    c*=(1+.035*noise(60)+.02*noise(5))[...,None];c[base]*=(1+.05*noise(18)[base])[...,None]
    # How open each place is to the sky.
    ao=1-np.clip(sum(w*np.clip((gaussian_filter(zs,a*q)-zs)*1250/a*1.25,0,1) for a,w in((4,.30),(12,.35),(32,.40),(80,.30))),0,.80)
    shade=.44+.56*ao;tint=np.array([1.,.93,.86]);c=c*(shade[...,None]**(2-tint));dust=np.clip(-fine*1.2,0,.55);c=c*(1-dust[...,None]*np.array([.45,.52,.60]))
    gx,gy=np.gradient(gaussian_filter(z,.7),axis=1)*P,np.gradient(gaussian_filter(z,.7),axis=0)*P;n=np.dstack([-gx,-gy,np.ones_like(z)]);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    rough=np.where(gold,.36,np.where(np.isin(m,(SKIN,CLOTH,TAN)),.55,.68))+.03*noise(6)+.25*(1-ao)+.12*wear;metal=np.where(gold,.82*(1-.6*wear)*(.55+.45*ao),0)
    # The steep sides are only a few pixels wide on the map: carry the figure's own look 5 mm out over them, or they smear into the blue.
    look=np.dstack([z,c,n,ao,rough,metal])
    if name in steles:
        # The last millimetre before a drop already has some of the ground in it: take the colour from just inside.
        w=int(4*q)|1;drop=z+maximum_filter(-z,w)>.010;a=distance_transform_edt(drop,return_distances=False,return_indices=True);into=look[a[0],a[1]];same=drop&(abs(into[...,0]-z)<.022);look[same,1:]=into[same,1:]
    for _ in range(max(1,round(.005*P))):
        for ax,by in((0,1),(0,-1),(1,1),(1,-1)):
            o=np.roll(look,by,ax);higher=o[...,0]-look[...,0]>.010;higher[(slice(None),)*ax+(0 if by>0 else -1,)]=False;look[higher]=o[higher]
    if name in steles:
        # Seen from the side the edges are walls: plain colour of the part behind them, no lips or borders drawn out, turned outwards.
        plain=(~np.isin(m,(GROUND,LIPS,IRIS,WHITE,LINE,RED,GOLD)))*1.;blur=np.stack([gaussian_filter(c[...,k]*plain,5*q) for k in range(3)],-1)/gaussian_filter(plain,5*q).clip(1e-4)[...,None]
        wall=(look[...,0]-z>.010)|drop;soft=gaussian_filter(wall*1.,.7)[...,None]*.9;look[...,1:4]=look[...,1:4]*(1-soft)+blur*.80*soft
        h=gaussian_filter(look[...,0],2*q);side_=np.dstack([-np.gradient(h,axis=1),-np.gradient(h,axis=0)])*P*.6;side_=np.dstack([side_,np.full(z.shape,.55)]);side_/=np.linalg.norm(side_,axis=-1,keepdims=True);k=(look[...,0]-z>.010)[...,None]*.8;look[...,4:7]=look[...,4:7]*(1-k)+side_*k
    c,n,ao,rough,metal=look[...,1:4],look[...,4:7],look[...,7],look[...,8],look[...,9]
    def shrink(a,w,h):return np.stack([np.asarray(Image.fromarray(a[...,k].astype(np.float32)).resize((w,h),Image.BOX if w<700 else Image.LANCZOS)) for k in range(3)],-1)
    head={'levels':[]};blobs=[];b8=lambda a:np.round(a.clip(0,1)*255).astype(np.uint8);far=None
    for i in range(3):
        e=np.load(f'{d}/mesh{i}.npz');v,f=e['v'].copy(),e['f'];v[:,2]*=.58 if name in steles else 1;u,t=v[:,0]/wide+.5,v[:,1]/high;I,J=(t*(H-1)).round().astype(int).clip(0,H-1),(u*(W-1)).round().astype(int).clip(0,W-1)
        g=np.zeros_like(v);k=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);[np.add.at(g,f[:,a],k) for a in range(3)];g/=np.linalg.norm(g,axis=1,keepdims=True).clip(1e-12)
        if i<2:
            M,b,_=Pt.pack(v,g,np.round(np.column_stack([u,t]).clip(0,1)*65535).astype(np.uint16),f);head['levels'].append(M);blobs.append(b)
        else:
            M,b,od=Pt.pack(v,g,None,f);soft=np.stack([gaussian_filter(c[...,k],5) for k in range(3)],-1);col=np.column_stack([b8(Pt.srgb(soft[I,J].clip(0,1))),b8(gaussian_filter(ao,4)[I,J])])
            if name in steles:flat=v[:,2]<.004;col[flat]=np.r_[b8(Pt.srgb(np.median(c[base],0))),225]
            col=col[od];M.update(rough=.6,metal=0.,name=f'{tag}-painted');Pt.container({'levels':[M]},[b,col.tobytes()],d+'/far-painted.bin')
    Pt.container(head,blobs,f'{out}/{tag}.bin')
    # Grave stones are cut shallower than the parapet; their pictures keep the light of the full depth.
    # The maps lie flat over the slab, whatever the mesh: a new mesh needs no new maps.
    if not maps:print('packed the meshes of',name,flush=True);return
    with tempfile.TemporaryDirectory() as tmp:
        for lv,w,h in(('near',1024,660),('middle',512,328)) if name not in steles else (('near',*((720,1576) if wide<.5 else (1056,1532))),('middle',*((240,524) if wide<.5 else (352,512)))):
            N=shrink(n,w,h);N/=np.linalg.norm(N,axis=-1,keepdims=True);Pt.ktx(b8(N*.5+.5),f'{out}/{tag}-{lv}-normal.ktx2',True,2.2 if name in steles else 1.2,tmp)
            C=b8(Pt.srgb(shrink(c,w,h).clip(0,1)));Pt.ktx(C,f'{out}/{tag}-painted-{lv}-colour.ktx2',False,0,tmp);Pt.ktx(b8(shrink(np.dstack([ao,rough,metal]),w//2,h//2)),f'{out}/{tag}-painted-{lv}-orm.ktx2',True,3. if name in steles else 1.5,tmp)
            if lv=='near':Image.fromarray(C[::-1]).save(d+'/colour.png')
    print('packed',name,flush=True)
if __name__=='__main__':
    a=sys.argv[1:]
    if a[0]=='pack':
        import paint as Pt
        for n in a[3:] or list(slabs):pack(n.lstrip('='),a[1],a[2],n[0]!='=')
        Pt.gather(a[1],a[2])
    else:
        for n in a[1:] or list(slabs):carve(n,a[0])
