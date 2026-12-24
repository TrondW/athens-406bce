"""NOT IN THE CITY: the measure of block V, who stands where and how, for the carvers of its new figures (carved.py packs those).
Block V of the east side on the whole surface of the stone, its ground included (London, British Museum 1816,0610.19; scan by
Daniel Pett, CC BY 4.0, changed: breaks filled, lost contours brought back, worn faces read anew).
One field of heights, a thousand points a metre, nothing cut out and nothing laid on. Where the stone still has its folds they
are the stone's. Gaps close softly; a lost contour is grown out of the ground with the depth of its neighbours; missing cloth
comes from another place of the same block. `ours` says how much of every spot is our work: all of it is conjectural.
The child's cloak falls over his hip, which is bare on the stone: a rule of this project."""
import os,sys,json
import numpy as np
from scipy.ndimage import gaussian_filter,median_filter,map_coordinates,distance_transform_edt,binary_erosion,binary_dilation,watershed_ift
P=1000;TOP=1.02;WIDE=4.42;step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
class Stone:
    def __init__(s,path):
        z=np.load(path)['z'].astype(np.float32);s.raw=z;s.faces=[];s.hairs=[];s.marks=[];s.chins=[];s.H,s.W=z.shape;s.z=gaussian_filter(median_filter(z,5),.7);s.ours=np.zeros_like(z);s.Y,s.X=np.mgrid[0:s.H,0:s.W].astype(np.float32);s.X=(s.X+.5)/P;s.Y=(s.H-.5-s.Y)/P
        # slight waves and marks of the tool, from the quietest ground of the stone
        g=s.z[s.r(.10,.95,3.186,3.280)];g=np.clip(g-gaussian_filter(g,14),-.0012,.0012);t=np.hstack([g,g[:,::-1]]);t=np.vstack([t,t[::-1]]);s.skin=np.tile(t,(s.H//t.shape[0]+1,s.W//t.shape[1]+1))[:s.H,:s.W];g=(abs(s.z)<.0028)&(s.Y<.99)&(s.Y>.03);g=binary_erosion(g,iterations=4).astype(np.float32);a=b=0
        for r,w in((14,1.),(40,.03),(120,.001)):a=a+w*gaussian_filter(g*s.z,r);b=b+w*gaussian_filter(g,r)
        s.level=(a/np.maximum(b,1e-9)).astype(np.float32);s.skin=s.skin+s.level-.0006
    def r(s,y0,y1,x0,x1):return slice(int(round((TOP-y1)*P)),int(round((TOP-y0)*P))),slice(int(round(x0*P)),int(round(x1*P)))
    def area(s,q,soft=.006):
        from PIL import Image,ImageDraw
        im=Image.new('L',(s.W,s.H));ImageDraw.Draw(im).polygon([(x*P,(TOP-y)*P) for x,y in q],fill=1);m=np.asarray(im).astype(np.float32);return step(.18,.82,gaussian_filter(m,soft*P)) if soft else m
    def mark(s,m):s.ours=np.maximum(s.ours,np.clip(m,0,1))
    def ground(s,q,soft=.007):
        """a break becomes ground again, with its waves"""
        m=s.area(q,soft);s.z=(s.z*(1-m)+(s.skin+.0006)*m).astype(np.float32);s.mark(m)
    def join(s,b,k=.006,where=None):
        """soft union: what is new grows out of what is there"""
        a=s.z;h=np.clip(.5+.5*(b-a)/k,0,1);n=a*(1-h)+b*h+k*h*(1-h);
        if where is not None:n=a+(n-a)*where
        s.mark(np.clip((n-a)/.002,0,1));s.z=n.astype(np.float32)
    def limb(s,p,r,h,k=.007,square=2.,rough=.35):
        """a rounded length: middle line, half widths, heights above the ground; it sinks into the ground at its edge"""
        p=np.array(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];u=np.linspace(0,t[-1],max(12,int(t[-1]*3000)));from scipy.interpolate import PchipInterpolator as I
        q=np.column_stack([I(t,p[:,0])(u),I(t,p[:,1])(u)]) if len(p)>2 else np.column_stack([np.interp(u,t,p[:,0]),np.interp(u,t,p[:,1])]);r=np.interp(u,np.linspace(0,t[-1],len(np.atleast_1d(r))),np.atleast_1d(r));h=np.interp(u,np.linspace(0,t[-1],len(np.atleast_1d(h))),np.atleast_1d(h))
        m=r.max()+.02;b=s.r(max(0,q[:,1].min()-m),min(TOP,q[:,1].max()+m),max(0,q[:,0].min()-m),min(WIDE,q[:,0].max()+m));from scipy.spatial import cKDTree
        X,Y=s.X[b],s.Y[b];d,i=cKDTree(q).query(np.column_stack([X.ravel(),Y.ravel()]));e=(d/r[i]).reshape(X.shape);H=h[i].reshape(X.shape);f=np.where(e<1,H*np.clip(1-e**square,0,1)**.62,-(e-1)*H*2.2);B=np.full(s.z.shape,-1.,np.float32);B[b]=f+rough*s.skin[b];s.join(B,k)
    def graft(s,src,to,mirror=False,wide=1.,tall=1.,lift=0.,gain=1.,soft=.010,replace=False,k=.006,field=None):
        """a passage of the stone set in another place: src=(x0,x1,y0,y1), to=(x,y) of its middle"""
        x0,x1,y0,y1=src;cx,cy=(x0+x1)/2,(y0+y1)/2;w,h=(x1-x0)*wide,(y1-y0)*tall;b=s.r(max(0,to[1]-h/2),min(TOP,to[1]+h/2),max(0,to[0]-w/2),min(WIDE,to[0]+w/2));X,Y=s.X[b],s.Y[b];u=(X-to[0])/wide*(-1 if mirror else 1)+cx;v=(Y-to[1])/tall+cy
        f=map_coordinates(s.z if field is None else field,[(TOP-v)*P-.5,u*P-.5],order=1,mode='nearest')*gain+lift;e=np.minimum(np.minimum(X-(to[0]-w/2),to[0]+w/2-X) if True else 9,np.minimum(Y-(to[1]-h/2),to[1]+h/2-Y));m=np.zeros(s.z.shape,np.float32);m[b]=step(0,soft,e);B=np.full(s.z.shape,-1.,np.float32);B[b]=f
        if replace:s.z=np.where(m>0,s.z*(1-m)+B*m,s.z).astype(np.float32);s.mark(m)
        else:s.join(np.where(m>0,B,-1),k,where=m)
    def body(s,q,H,soft=.004,power=2.6,round_=.62):
        """a rounded mass inside an outline: highest in the middle, sinking into the ground at the edge"""
        from PIL import Image,ImageDraw
        im=Image.new('L',(s.W,s.H));ImageDraw.Draw(im).polygon([(x*P,(TOP-y)*P) for x,y in q],fill=1);m=np.asarray(im)>0;e=distance_transform_edt(m)/P;w=np.zeros_like(e);r=np.flatnonzero(m.any(1))
        for i in r:w[i]=max(e[i].max(),.004)
        w=gaussian_filter(w,(9,0));u=np.clip(e/np.maximum(w,.004),0,1);return gaussian_filter(H*(1-(1-np.clip(e/.028,0,1))**2.2)*(.80+.20*u),1.6).astype(np.float32),m
    def folds(s,src,to,mirror=False,wide=1.,tall=1.,low=11.):
        """only the folds of a passage of the stone, without the mass under them, laid out over the whole field"""
        x0,x1,y0,y1=src;b=s.r(y0,y1,x0,x1);f=s.z[b];d=f-gaussian_filter(f,low,mode='nearest');u=(s.X-to[0])/wide*(-1 if mirror else 1)+(x1-x0)/2;v=(to[1]-s.Y)/tall+(y1-y0)/2
        return map_coordinates(d,[v*P,u*P],order=1,mode='mirror').astype(np.float32)
    def blend(s,f,m):
        """seamless: the new passage takes the level of the stone round it"""
        D=s.z-f;out=((m<.03)&(m>=0)&(s.near(m)>0)).astype(np.float32);num=den=0
        for g,w in((5,1.),(12,.2),(26,.03)):num=num+w*gaussian_filter(D*out,g);den=den+w*gaussian_filter(out,g)
        s.z=(s.z*(1-m)+(f+np.where(den>1e-7,num/np.maximum(den,1e-7),0)*0.9)*m).astype(np.float32);s.mark(m)
    def near(s,m,r=9):return binary_dilation(m>.03,iterations=r)
    def face(s,brow,chin,yaw,mirror=False,top=.046,gain=.46,beard=0.,whole=False,wide=1.,front=.044):
        """A face of the Parthenon itself: the Lapith of south metope 31 (scan by Ryan Baumann, CC BY 4.0), turned, made as large as
        the head on the stone and pressed into the depth of the frieze. brow and chin say where it sits; the skull, the hair and the
        neck stay those of the stone. beard: how far above the chin the stone's own beard takes over."""
        import native as N
        L=np.load(LAPITH);v,t=L['v'].astype(float),L['t'];C=np.array([1.005,1.10,.09]);a=np.deg2rad(yaw);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);w=np.einsum('ij,nj->ni',R,v-C)
        px=lambda x,y,z:R@(np.array([.825+x/1500,1.31-y/1500,z])-C)
        g,c=px(178,318,.150),px(228,447,.135);M=-1. if mirror else 1.;w[:,0]*=M;g[0]*=M;c[0]*=M
        A=np.array(brow)-np.array(chin);B=(g-c)[:2];k=np.hypot(*A)/np.hypot(*B);th=np.arctan2(A[1],A[0])-np.arctan2(B[1],B[0]);r=k*np.array([[np.cos(th),-np.sin(th)],[np.sin(th),np.cos(th)]])
        q=np.einsum('ij,nj->ni',r,(w[:,:2]-c[:2])*[wide,1])+np.array(chin);T=t[:,::-1] if mirror else t
        x0,x1,y0,y1=chin[0]-.16,chin[0]+.16,chin[1]-.08,min(chin[1]+.22,TOP);b=s.r(y0,y1,x0,x1);h_,w_=s.z[b].shape;n=3
        z=N.raster(np.column_stack([(q[:,0]-x0)*P*n,(y1-q[:,1])*P*n,w[:,2]*k+1]).astype(np.float32),T.astype(np.int32),w_*n,h_*n,cull=False)[0]
        # outline of the face: hairline, temple, ear, jaw, and far out in front of the profile
        E=[(150,236,.150),(212,240,.155),(268,262,.150),(292,300,.135),(296,345,.125),(280,402,.120),(250,440,.125),(222,462,.125)] if not whole else [(150,150,.12),(330,150,.09),(395,250,.05),(385,360,.05),(330,430,.08),(222,466,.12)]
        if beard:E=E[:4]+[(282,345,.125),(246,378,.140),(226,392,.150),(200,396,.155)]
        o=[px(*e) for e in E];f=R@np.array([-np.sin(np.deg2rad(32)),0,np.cos(np.deg2rad(32))]);o=o+[o[-1]+f*.014/max(k,.1),px(196,418,.15)+f*front/max(k,.1),px(180,340,.15)+f*front/max(k,.1),o[0]+f*front*.7/max(k,.1)];o=np.array(o);o[:,0]*=M;o=np.einsum('ij,nj->ni',r,(o[:,:2]-c[:2])*[wide,1])+np.array(chin)
        m=s.area([tuple(e) for e in o],.0045);hit=z>.4;z=z-1;cheek=np.quantile(z[hit&(np.repeat(np.repeat(m[b],n,0),n,1)>.6)],.93);H=np.where(hit,top+gain*(z-cheek),.0008);sm=gaussian_filter(hit.astype(np.float32),7);H=np.where(hit,H,0);H=gaussian_filter(H.astype(np.float32),2.4)/np.maximum(gaussian_filter(hit.astype(np.float32),2.4),.05);H=np.where((sm>.5),np.maximum(H,.012),-.006);hit=sm>.5;H=gaussian_filter(H,2.4).reshape(h_,n,w_,n).mean((1,3));solid=gaussian_filter(hit.astype(np.float32),2).reshape(h_,n,w_,n).mean((1,3))
        g0=np.where(s.z<.0045,s.z,s.skin+.0006);F=g0.copy();F[b]=np.maximum(H,g0[b]);S=np.zeros_like(s.z);S[b]=solid
        w2=np.array([px(*e) for e in((140,40,.12),(430,40,.06),(500,300,.04),(400,322,.05),(335,362,.09),(282,392,.12),(240,440,.13),(120,460,.15),(60,240,.15))]);w2[:,0]*=M;w2=np.einsum('ij,nj->ni',r,(w2[:,:2]-c[:2])*[wide,1])+np.array(chin);m2=s.area([tuple(e) for e in w2],.013)*step(.25,.8,gaussian_filter(S,3.5));G=gaussian_filter(F,2.2)-.0012;h=np.clip(.5+.5*(G-s.z)/.007,0,1);j=s.z*(1-h)+G*h+.007*h*(1-h);s.mark(m2*np.clip((j-s.z)/.002,0,1));s.z=(s.z+(j-s.z)*m2).astype(np.float32)
        D=(s.z-F)*S;out=(s.near(m,7)&(m<.05)&(S>.9)&(s.z>.012)).astype(np.float32);num=den=0
        for g_,w_ in((5,1.),(11,.2),(24,.03)):num=num+w_*gaussian_filter(D*out,g_);den=den+w_*gaussian_filter(out,g_)
        off=np.where(den>1e-6,num/np.maximum(den,1e-6),0);fade=np.exp(-(distance_transform_edt(m>.05)/P/.016)**2);F=F+np.clip(off,-.016,.012)*fade*S
        s.z=(s.z*(1-m)+F*m).astype(np.float32);s.mark(m);K=[px(*e) for e in((146,244,.150),(180,226,.158),(236,240,.156),(278,275,.146),(294,322,.128),(298,362,.115))];K=np.array(K);K[:,0]*=M;s.line=np.einsum('ij,nj->ni',r,(K[:,:2]-c[:2])*[wide,1])+np.array(chin);to=lambda *L:[(np.array([(r@((px(*e)*[M*wide,1,1])[:2]-np.array([c[0]*wide,c[1]])))+np.array(chin) for e in L])).tolist()]
        lip=0x9c4a3c;ink_=0x2c1f18;s.marks.append([('brow',to((176,306,.158),(192,298,.158),(212,296,.157),(234,302,.150))[0],.0011*k/.8,ink_,.55),('lid',to((186,322,.153),(196,315,.155),(208,315,.154),(219,321,.149))[0],.0010*k/.8,ink_,.8),('white',to((191,321,.154),(212,321,.152))[0],.0019*k/.8,0xf0e8da,.75),('eye',to((201,320.5,.154))[0],.0019*k/.8,0x3a2415,.95),('lips',to((192,408,.152),(204,405,.155),(217,410,.149))[0],.0017*k/.8,lip,.7)])
        s.size=k;s.inner=s.area([tuple(e) for e in (np.array(o)-np.array(o).mean(0))*.86+np.array(o).mean(0)],.004);return m
    def heal(s,q,soft=.002,skin=.5,calm=0):
        """closes a gap from its own edges, as a skin would"""
        from scipy.sparse import coo_matrix;from scipy.sparse.linalg import spsolve
        m=s.area(q,0)>0;i=np.argwhere(m);a,b=np.maximum(i.min(0)-2,0),i.max(0)+3;sl=slice(a[0],b[0]),slice(a[1],b[1]);M=m[sl];M[0]=M[-1]=False;M[:,0]=M[:,-1]=False;z=s.z[sl].astype(float);n=np.full(M.shape,-1);n[M]=np.arange(M.sum());y,x=np.nonzero(M);k=n[y,x];rhs=np.zeros(len(k));ro,co,va=[k],[k],[np.zeros(len(k))]
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            yy,xx=np.clip(y+dy,0,M.shape[0]-1),np.clip(x+dx,0,M.shape[1]-1);j=n[yy,xx];g=j>=0;ro.append(k[g]);co.append(j[g]);va.append(-np.ones(g.sum()));va[0]+=1;rhs+=np.where(g,0,z[yy,xx])
        u=spsolve(coo_matrix((np.concatenate(va),(np.concatenate(ro),np.concatenate(co)))).tocsr(),rhs);z[M]=u;f=np.clip(distance_transform_edt(M)/6,0,1);s.z[sl]=(z+(s.skin-s.level+.0006)[sl]*f*skin).astype(np.float32);s.mark(s.area(q,soft))
        if calm:w=s.area(q,.007);s.z=(s.z*(1-w)+gaussian_filter(s.z,(4,3))*w).astype(np.float32)
    def hair(s,q,crown,skip=None,depth=.0010,width=.0062,wave=.35,seed=4):
        """strands that run from the crown to the edge of the hair, wavy, of uneven breadth; the mass stays that of the stone"""
        m=s.area(q,.004)*step(.012,.018,gaussian_filter(s.z,2));m=m*(1-(skip if skip is not None else 0));i=np.argwhere(m>.01);a,b=i.min(0),i.max(0)+1;sl=slice(a[0],b[0]),slice(a[1],b[1]);X,Y=s.X[sl]-crown[0],s.Y[sl]-crown[1];r=np.hypot(X,Y);th=np.arctan2(Y,X)+wave*np.sin(r/.011*2)*.12
        g=np.random.default_rng(seed);u=th/(2*np.pi)*2*np.pi*.055/width;tab=gaussian_filter(g.standard_normal(4096),1.);tab/=tab.std();tw=gaussian_filter(g.standard_normal((40,4096)),(3,1.));tw/=tw.std()
        o=map_coordinates(tw,[np.clip(r/.004,0,39),(u*5+2048)],order=1,mode='wrap');s.hairs.append(m>.35);s.z[sl]+=(np.tanh(o)*depth*np.clip((r-.004)/.030,0,1)*m[sl]).astype(np.float32);s.mark(m*.4)
    def locks(s,q,flow,depth=.0011,width=.0065,seed=3):
        """hair and beard: strands along a flow that is given in degrees at places (x,y,degrees)"""
        m=s.area(q,.006);p=np.array(flow,float);W=np.exp(-((s.X[...,None]-p[:,0])**2+(s.Y[...,None]-p[:,1])**2)/(2*.022**2))+1e-9 if False else None
        i=np.argwhere(m>.01);a,b=i.min(0),i.max(0)+1;sl=slice(a[0],b[0]),slice(a[1],b[1]);X,Y=s.X[sl],s.Y[sl];w=np.exp(-((X[...,None]-p[:,0])**2+(Y[...,None]-p[:,1])**2)/(2*.02**2))+1e-9;t=np.deg2rad(p[:,2])*2;A=np.arctan2((w*np.sin(t)).sum(-1),(w*np.cos(t)).sum(-1))/2
        r=np.random.default_rng(seed);n=gaussian_filter(r.standard_normal(X.shape),width*P*.33);n/=n.std();o=0;c=0
        for k in np.linspace(-1,1,21):
            x,y=X.copy(),Y.copy()
            for _ in range(5):
                th=map_coordinates(A,[np.clip((s.Y[a[0],0]-y)*P,0,X.shape[0]-1),np.clip((x-s.X[0,a[1]])*P,0,X.shape[1]-1)],order=0);x=x+np.cos(th)*k*.0032;y=y+np.sin(th)*k*.0032
            g=np.exp(-k*k*2);o=o+g*map_coordinates(n,[(s.Y[a[0],0]-y)*P,(x-s.X[0,a[1]])*P],order=1,mode='mirror');c+=g
        o=o/c;o/=o.std();s.z[sl]+=(np.tanh(o*1.1)*depth*m[sl]).astype(np.float32);s.mark(m*.5)
LAPITH=os.path.join(os.environ.get('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/parthenon/work'),'lapith2.npz')
def mend(s):
    q=s
    # edges of the scan
    border(q);i=int(.014*P);q.z[:i]=q.z[i:2*i][::-1];border(q);q.mark((q.Y>TOP-.02)*1.)
    q.ground([(4.375,-.02),(4.45,-.02),(4.45,.84),(4.375,.84)]);q.ground([(4.135,1.05),(4.280,.878),(4.345,.785),(4.46,.74),(4.46,1.05)],.010)
    # the crack between the two halves of the stone: closed from both sides, row by row
    q.ground([(2.178,.805),(2.240,.805),(2.240,1.05),(2.168,1.05),(2.168,.94),(2.178,.93)],.005);q.ground([(2.168,.592),(2.232,.592),(2.243,.50),(2.231,.42),(2.214,.33),(2.205,.20),(2.206,.075),(2.165,.075)],.0045)
    q.heal([(2.184,.562),(2.2265,.562),(2.2265,.835),(2.184,.835)],calm=1);q.heal([(2.196,-.02),(2.222,-.02),(2.222,.088),(2.196,.088)])
    # below the throne: the ground is broken away up to a hand's breadth
    q.ground([(.785,.196),(.842,.200),(.852,.318),(1.060,.318),(1.074,.180),(1.150,.186),(1.172,.165),(1.385,.150),(1.372,-.02),(.722,-.02),(.722,.040),(.772,.066),(.782,.150)],.009)
    q.ground([(.733,.252),(.800,.252),(.842,.262),(.866,.30),(.866,.317),(.733,.317)],.004)
    q.limb([(1.107,.262),(1.108,.150),(1.107,.120),(1.108,.060),(1.108,.012)],[.026,.026,.017,.015,.015],[.028,.029,.022,.021,.019],square=5,k=.012,rough=1.)
    iris(q)
    # cushion and stool of the second girl: the right half is lost, the left half answers it
    q.ground([(2.060,.868),(2.115,.868),(2.128,.905),(2.182,.905),(2.182,1.05),(2.06,1.05)],.008);l=q.z.copy();a=int(1.985*P);r=q.r(.858,1.005,1.985,2.172);n=r[1].stop-r[1].start;w=step(.858,.868,q.Y[r])*step(1.005,.995,q.Y[r])*step(2.172,2.160,q.X[r]);q.z[r]=q.z[r]*(1-w)+l[r[0],a-n:a][:,::-1]*w;q.ours[r]=np.maximum(q.ours[r],w);b=q.r(.872,1.0,1.955,2.015);w=np.exp(-((q.X[b]-1.985)/.012)**2);q.z[b]=q.z[b]*(1-w)+gaussian_filter(q.z,(3,9))[b]*w
    # the raised forearm of the first girl: over the trace that is left on the ground
    q.limb([(1.425,.656),(1.392,.652),(1.366,.658),(1.351,.685),(1.346,.730),(1.351,.780),(1.361,.818),(1.378,.848)],[.014,.017,.0185,.0180,.0165,.0130,.0105,.0115],[.016,.022,.0235,.021,.018,.0155,.0155,.019],square=2.8,k=.012,rough=1.4)
    # her skirt below the knee, worn to the ground: her own mass, and folds as the priestess has them
    f,m=q.body([(1.474,.300),(1.468,.235),(1.448,.180),(1.424,.110),(1.405,.060),(1.414,.034),(1.450,.028),(1.560,.034),(1.660,.028),(1.684,.040),(1.692,.120),(1.690,.300)],.030)
    f=f+q.folds((2.232,2.462,.020,.285),(1.560,.150),mirror=True,wide=1.10,low=13)*np.clip(f/.018,0,1)*1.1;w=step(.305,.215,q.Y)*gaussian_filter(m.astype(np.float32),2);n=np.maximum(f,0)+q.skin*(1-np.clip(f/.01,0,1));q.ground([(1.33,.20),(1.40,.13),(1.70,.15),(1.76,.11),(1.76,.012),(1.33,.012)],.012);q.z=(q.z*(1-w)+n*w).astype(np.float32);q.mark(w)
    q.limb([(1.520,.040),(1.480,.026),(1.440,.016),(1.424,.014)],[.012,.013,.010,.006],[.024,.026,.022,.017],k=.010,rough=1.);q.limb([(1.610,.044),(1.622,.028),(1.632,.016),(1.634,.010)],[.013,.015,.015,.010],[.026,.030,.030,.024],k=.010,rough=1.)
    # the cloak of the child over his hip: cloth stretched from its front fall to its back fall, with the folds of the front
    o=[(3.022,.540),(3.060,.552),(3.098,.545),(3.108,.42),(3.106,.285),(3.060,.250),(3.030,.262),(3.026,.40)];q.heal(o,skin=0);m=q.area(o,.008);q.z=(q.z+m*(.0035+1.5*q.folds((2.950,3.030,.27,.53),(3.066,.40),low=9))).astype(np.float32)
    # a step of the scan down the back of the second girl
    q.heal([(1.832,.622),(1.858,.622),(1.858,.656),(1.832,.656)]);q.heal([(2.256,.902),(2.273,.902),(2.273,.924),(2.256,.924)]);b=q.r(.44,.76,1.935,2.025);z=q.z[b];w=np.exp(-((q.X[b]-1.981)/.017)**2)*step(.745,.70,q.Y[b])*step(.46,.54,q.Y[b]);q.z[b]=z*(1-w)+(gaussian_filter(q.z,(9,17))+.35*(q.z-gaussian_filter(q.z,(1,7))))[b]*w
    b=q.r(.13,.21,1.06,1.16);w=np.exp(-((q.Y[b]-.172)/.012)**2);q.z[b]=q.z[b]*(1-w)+gaussian_filter(q.z,(8,1))[b]*w
    heads(q);border(q);bronze(q)
def border(q):
    """what reaches the upper edge rounds off just below it"""
    f=step(1.0135,.997,q.Y);g=q.skin+.0006;q.z=(g+(q.z-g)*np.where(q.z>g+.002,f,1)).astype(np.float32)
def heads(q):
    F=[]
    for brow,chin,yaw,mir,o,n in(((.500,.884),(.486,.808),-20,True,dict(top=.050,front=.070),6),                  # Hera, turned to Zeus
     ((.922,.930),(.937,.851),-46,False,dict(top=.052,beard=1),5),           # Zeus
     ((1.494,.777),(1.511,.713),-18,False,dict(top=.044),6),                 # the first girl
     ((2.030,.808),(2.012,.744),-46,True,dict(top=.044),6),                  # the second girl
     ((2.298,.888),(2.328,.824),-46,False,dict(top=.046),6),                 # the priestess
     ((2.714,.898),(2.684,.826),-46,True,dict(top=.050),5),                  # the priest
     ((3.040,.776),(3.056,.716),-42,False,dict(top=.038,wide=1.08,front=.022),5),      # the child
     ((3.560,.906),(3.542,.830),-46,True,dict(top=.050),6),                  # Athena
     ((3.834,.904),(3.850,.823),-24,False,dict(top=.052,beard=1),5)):q.faces.append(q.face(brow,chin,yaw,mir,**o)>.5);q.chins.append(chin);F.append(q.inner)
    ell=lambda x,y,a,b:[(x+a*np.cos(t),y+b*np.sin(t)) for t in np.linspace(0,2*np.pi,40)]
    for f,(x,y,a,b),c,n in zip(F,((.462,.935,.100,.080),(1.000,.950,.100,.090),(1.540,.800,.072,.060),(1.985,.815,.078,.068),(2.350,.905,.090,.062),(2.665,.910,.095,.074),(3.082,.785,.074,.062),(3.490,.935,.100,.076),(3.900,.945,.112,.082)),((.440,.990),(1.050,.985),(1.570,.842),(1.945,.858),(2.400,.932),(2.615,.955),(3.122,.812),(3.440,.975),(3.935,.990)),range(9)):q.hair(ell(x,y,a,b),c,f,seed=n+3)
    q.hair([(.922,.858),(.962,.872),(.990,.880),(.985,.835),(.955,.800),(.920,.800)],(.975,.905),F[1],depth=.0012,width=.0045,seed=21);q.hair([(3.818,.842),(3.870,.850),(3.915,.862),(3.915,.815),(3.880,.782),(3.830,.795)],(3.872,.905),F[8],depth=.0012,width=.0045,seed=22)
def iris(q):
    # lower left corner: the hem of Iris goes on to the ground line
    q.ground([(-.02,-.02),(.17,-.02),(.17,.070),(.09,.082),(-.02,.075)],.010);f,m=q.body([(-.03,.13),(.150,.13),(.165,.018),(-.03,.018)],.020);f=f+q.folds((.02,.16,.085,.190),(.07,.07),low=10);w=step(.115,.060,q.Y)*gaussian_filter(m.astype(np.float32),3);q.z=(q.z*(1-w)+f*w).astype(np.float32);q.mark(w)
    q.ground([(-.02,.735),(.045,.728),(.075,.760),(.135,.800),(.175,.838),(.325,.868),(.338,.905),(.352,.985),(.300,1.05),(-.02,1.05)],.008)
    f,m=q.body([(.030,.690),(.034,.760),(.064,.800),(.118,.818),(.180,.826),(.236,.836),(.262,.800),(.252,.690)],.032);f=f+q.folds((.150,.250,.690,.815),(.105,.75),mirror=True,low=9)*np.clip(f/.02,0,1);w=np.where(q.X<.150,1,step(.200,.150,q.X))*m;q.join(np.where(w>0,f,-1),.012,where=gaussian_filter(w.astype(np.float32),3))
    q.limb([(.150,.800),(.152,.835),(.156,.862)],[.027,.022,.023],[.032,.030,.032],k=.012,rough=1.)      # neck
    q.face((.186,.905),(.176,.842),-20,True,top=.046,whole=True);q.faces.append(q.area([(.158,.925),(.200,.930),(.225,.90),(.200,.835),(.160,.838),(.152,.88)],.003)>.5);q.chins.append((.176,.842));q.hair([(.150+.075*np.cos(a),.925+.072*np.sin(a)) for a in np.linspace(0,6.283,40)],(.140,.955),q.area([(.150,.930),(.195,.935),(.215,.90),(.200,.835),(.160,.840),(.148,.88)],.005),seed=9)
    q.limb([(.222,.812),(.285,.838),(.334,.868)],[.024,.021,.0165],[.027,.026,.023],k=.012,rough=1.);q.limb([(.334,.868),(.310,.902),(.262,.930)],[.0165,.015,.011],[.023,.024,.025],k=.010,rough=1.);q.limb([(.262,.930),(.236,.938),(.214,.932)],[.013,.014,.009],[.029,.032,.032],k=.008,rough=1.)
    q.limb([(.196,.934),(.226,.922),(.244,.905)],[.012,.015,.010],[.030,.034,.030],k=.008,rough=1.)      # the knot of hair she holds
    # wing: feathers that lie over one another and sink into the ground at their tips
    F=np.full(q.z.shape,-1.,np.float32)
    for i,(x,y) in enumerate(((-.05,.822),(-.05,.850),(-.05,.876),(-.046,.914),(-.034,.950),(-.010,.982),(.022,.996),(.052,.985))):
        a,b=np.array((.088,.790)),np.array((x,y));u=np.clip(((q.X-a[0])*(b-a)[0]+(q.Y-a[1])*(b-a)[1])/((b-a)@(b-a)),0,1);d=((q.X-a[0])*-(b-a)[1]+(q.Y-a[1])*(b-a)[0])/np.hypot(*(b-a));e=np.hypot(q.X-a[0]-u*(b-a)[0],q.Y-a[1]-u*(b-a)[1]);w=.012+.010*np.sin(np.pi*np.clip(u*.9,0,1));h=(.0155-.0065*u)*(1-np.clip(e/w,0,1)**3)+.0016*(d/w)-.0012*np.exp(-(d/.0014)**2);F=np.maximum(F,np.where(e<w,h,-1))
    q.join(gaussian_filter(F,.8),.004)
def bronze(q):
    """sceptre and spear were of bronze, let into the ground: they pass behind the figures"""
    for p in(((.655,.512),(.703,.990)),((3.385,.300),(3.668,.985))):
        a,b=np.array(p[0]),np.array(p[1]);d=(b-a)/np.hypot(*(b-a));e=abs((q.X-a[0])*-d[1]+(q.Y-a[1])*d[0]);u=(q.X-a[0])*d[0]+(q.Y-a[1])*d[1];on=(u>0)*(u<np.hypot(*(b-a)));low=gaussian_filter(q.z,3);h=low+.0042*np.sqrt(np.clip(1-(e/.0038)**2,0,1));w=on*(e<.0038)*step(.021,.016,low);q.z=np.where(w>0,q.z*(1-w)+np.maximum(h,q.z)*w,q.z).astype(np.float32);q.mark(w)
def labels(s):
    """what every spot is: outlines drawn by hand only say where a thing lies; its border then runs where the surface has a crease"""
    import stone_v as V
    class G:pass
    g=G();g.H,g.W,g.ppm=s.H,s.W,P;names=[dict(kind=k,colour=str(c)) for k,c,_ in V.PARTS];rough=np.full(s.z.shape,-1,np.int32)
    for n,(k,c,q) in enumerate(V.PARTS):rough[V.inside(g,q)]=n
    more=[('skin','woman',[(1.330,.66),(1.372,.64),(1.395,.67),(1.365,.70),(1.365,.79),(1.392,.850),(1.372,.866),(1.340,.80),(1.326,.72)]),('skin','woman',[(.225,.80),(.29,.82),(.352,.866),(.325,.915),(.250,.945),(.205,.945),(.205,.925),(.25,.905),(.31,.868),(.23,.835)]),('skin','woman',[(.126,.812),(.176,.812),(.178,.850),(.128,.855)]),('wing','white',[(-.01,.775),(.075,.775),(.098,.80),(.072,1.0),(-.01,1.01)]),('cloth1','rose',[(.03,.69),(.255,.69),(.262,.80),(.235,.825),(.18,.815),(.12,.812),(.06,.79),(.03,.75)])]
    for k,c,q in more:
        m=s.area(q,0)>0
        if k=='cloth1':m&=(rough<0)|(s.Y>.735)
        rough[m]=len(names);names.append(dict(kind=k,colour=c))
    lev=s.level;top=s.z-lev;fig=top>.0026;fig=binary_dilation(binary_erosion(fig,iterations=2),iterations=2);mk=np.zeros(rough.shape,np.int32)
    for n in range(len(names)):
        m=(rough==n)&fig
        for it in(8,5,3,1):
            e=binary_erosion(m,iterations=it)
            if e.sum()>max(60,.12*m.sum()):break
        mk[e]=n+1
    z3=gaussian_filter(s.z,1.5);gy,gx=np.gradient(z3*P);c=np.clip(gaussian_filter(s.z,5)-z3,0,.004)/.004;cost=np.clip(40000*c+14000*np.clip(np.hypot(gx,gy)/2.5,0,1),0,60000).astype(np.uint16);mk[~fig]=0
    lab=watershed_ift(cost,mk,structure=np.ones((3,3)))-1;lab=np.where(fig,lab,-1)
    keep=np.isin(lab,[i for i,q in enumerate(names) if q['kind'] in('cushion','wood')])
    tint=['fair','dark','dark','fair','dark','dark','grey','brown','fair','brown']      # Iris, Hera, Zeus, two girls, priestess, priest, child, Athena, Hephaistos
    for i,m in enumerate(s.hairs):
        w=i if i<10 else(2 if i==10 else 9);lim=s.chins[w][1]+(.014 if i<10 else -1);m=binary_dilation(m,iterations=14 if i<10 else 7)&fig&~keep&(s.Y>lim)&~np.isin(lab,[n for n,q in enumerate(names) if q['kind'] in('robe','wing')])
        if w==1:m&=(s.X>.418)&(s.X<.535)
        lab[m]=len(names);names.append(dict(kind='hair',colour=tint[w]))
    for i,m in enumerate(s.faces):
        if i in(2,9):continue
        lab[m&fig]=len(names);names.append(dict(kind='face',colour='man' if i in(6,) else 'woman'))
    for i,h in((2,10),(9,11)):
        lab[s.faces[i]&fig&~(s.hairs[h])]=len(names);names.append(dict(kind='face',colour='man'))
    # calm the borders: every spot goes to what prevails round it
    best=np.zeros(lab.shape,np.float32);out=lab.copy()
    for n in range(len(names)):
        i=np.argwhere(lab==n)
        if not len(i):continue
        a,b=np.maximum(i.min(0)-9,0),i.max(0)+10;sl=slice(a[0],b[0]),slice(a[1],b[1]);g=gaussian_filter((lab[sl]==n).astype(np.float32),2.6);u=g>best[sl];best[sl]=np.where(u,g,best[sl]);out[sl]=np.where(u,n,out[sl])
    return np.where(fig,out,-1).astype(np.int16),names
def save(s,out,parts=None,names=None):
    np.savez_compressed(out,z=s.z.astype(np.float32),stone=s.raw,part=parts,ours=s.ours.astype(np.float32),parts=json.dumps(names),ppm=P)
if __name__=='__main__':
    q=Stone(os.path.join(os.path.dirname(LAPITH),'stone-e5.npz'));mend(q);lab,names=labels(q);save(q,sys.argv[1],lab,names)
