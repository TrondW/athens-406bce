"""The marble owl on its column: carved all round, in the manner of the large owl from the Acropolis (Acr. 1347, Pentelic
marble, about .90 m, early fifth century; that piece was not measured, its feathers and paint are ours).
One block: a compact body that leans forward, legs and tail joined by the stone left between them and by the plinth.
Feathers are incised, not modelled one by one; the wing is a low step with a contour cut beside it; the eyes sit in shallow
discs under a strong brow, their paint nearly gone. Usage: python3.11 owl.py [--look]"""
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator as PC
import native as N,carve as C,pack
W,H=1024,1024;WARP=.45;Y1=.772;V1=.775;TALL=.905
fbm=C.fbm;step=C.step
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def tilt(p,c,deg):   # into the frame of a part whose long axis leans forward by deg
    q=p-np.array(c,np.float32);a=np.radians(deg);y=q[...,1]*np.cos(a)+q[...,2]*np.sin(a);z=-q[...,1]*np.sin(a)+q[...,2]*np.cos(a);return q[...,0],y,z
def ell(p,c,r,deg=0.):
    x,y,z=tilt(p,c,deg);k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-6;return k0*(k0-1)/k1
def box(p,c,h,rd,deg=0.):
    x,y,z=tilt(p,c,deg);q=np.stack([abs(x)-h[0]+rd,abs(y)-h[1]+rd,abs(z)-h[2]+rd],-1);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-rd
def rod(p,a,b,r0,r1):
    a,b=np.array(a,np.float32),np.array(b,np.float32);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
BODY=(0,.405,-.034);LEAN=15.
def field(p):
    m=p.copy();m[...,0]=abs(m[...,0])                       # both halves, before the hand made them unlike
    d=smin(ell(m,BODY,(.190,.312,.156),LEAN),ell(m,(0,.520,.036),(.176,.165,.130),10),.06);d=smin(d,ell(m,(0,.275,-.012),(.166,.185,.136),4),.07)   # a full breast, a heavy belly
    d=smin(d,ell(m,(0,.655,.030),(.150,.100,.126)),.07)                    # an owl shows no neck
    head=ell(m,(0,.773,.050),(.166,.134,.140));head=smax(head,m[...,2]*.995-m[...,1]*.10-.0905,.035);head=smax(head,m[...,1]+.10*m[...,2]-.905,.05)
    d=smin(d,head,.060)
    d=smin(d,box(m,(0,.155,-.186),(.074,.145,.021),.016,13),.045)          # tail
    d=smin(d,ell(m,(.082,.140,.016),(.060,.085,.074),6),.04)               # feathered thigh
    d=smin(d,rod(m,(.083,.120,.034),(.087,.040,.050),.046,.040),.03)
    d=smin(d,ell(m,(0,.095,-.080),(.074,.150,.100)),.035)                  # stone left standing between legs and tail
    for e in(-1,0,1):d=smin(d,smin(rod(m,(.086+e*.016,.046,.062),(.086+e*.034,.040,.118-.012*abs(e)),.0175,.0150),rod(m,(.086+e*.034,.038,.118-.012*abs(e)),(.086+e*.039,.026,.142-.012*abs(e)),.0125,.0065),.012),.012)
    d=smin(d,rod(m,(0,.806,.170),(.124,.838,.106),.020,.012),.022)         # the brows meet over the beak
    d=smin(d,smin(ell(m,(0,.784,.178),(.020,.034,.026)),ell(m,(0,.748,.190),(.0125,.036,.020),-16),.016),.012)
    return smin(d,box(m,(0,.012,-.030),(.152,.019,.198),.005),.016)
def axis(y):return np.interp(y,[-1,0,.10,.25,.40,.60,Y1],[-.040,-.040,-.052,-.045,-.034,.004,.040])
def ray(u,v):
    """From the axis outwards: level round the body, fanning up over the crown."""
    th=2*np.pi*(u-.5);a=th-WARP*np.sin(th);e=np.clip((v-V1)/(1-V1),0,1)*np.pi/2;y=np.minimum(v/V1,1)*Y1
    o=np.stack([0*y,y,axis(y)],-1);er=np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],-1);et=np.stack([np.cos(a),0*a,-np.sin(a)],-1);eu=np.stack([-np.sin(a)*np.sin(e),np.cos(e),-np.cos(a)*np.sin(e)],-1);return o.astype(np.float32),er.astype(np.float32),et,eu
def place(p):
    """uv of a point on the skin: the way back."""
    x,y,z=p.T;top=y>Y1;zc=np.where(top,axis(Y1),axis(y));a=np.arctan2(x,z-zc);e=np.where(top,np.arctan2(y-Y1,np.hypot(x,z-zc)),0);v=np.where(top,V1+(1-V1)*e/(np.pi/2),y/Y1*V1)
    th=a.copy()
    for _ in range(12):th-=(th-WARP*np.sin(th)-a)/(1-WARP*np.cos(th))
    return th/(2*np.pi)+.5,v
def skin():
    u,v=np.meshgrid((np.arange(W)+.5)/W,1-(np.arange(H)+.5)/H);u=u.astype(np.float32);v=v.astype(np.float32);o,er,et,eu=ray(u,v);t=np.full(u.shape,.34,np.float32)
    for i in range(46):t-=np.clip(field(o+er*t[...,None]),-.05,.05)*(.9 if i<30 else .6)
    return u,v,o,er,et,eu,t.clip(.004,.4)
def slope(p):
    du=np.roll(p,-1,1)-np.roll(p,1,1);dv=np.empty_like(p);dv[1:-1]=p[:-2]-p[2:];dv[0]=p[0]-p[1];dv[-1]=p[-2]-p[-1];n=np.cross(du,dv);return n/np.linalg.norm(n,axis=-1,keepdims=True).clip(1e-12)
def feathers(p,n):
    """Height of the carving above the smooth skin, metres; and how much of it is a cut."""
    x,s,t=tilt(p,BODY,LEAN);side=np.sign(x)+(x==0);phi=np.arctan2(abs(x),t);y=p[...,1];wob=lambda k,f:(fbm(side*phi*.9+k,s*1.4+k,f)-.5)
    r=np.hypot(x,t).clip(.05);cut=np.zeros_like(x);h=np.zeros_like(x);deg=np.degrees(phi)+2.4*wob(1,.16)/.5
    front=PC([-.40,-.33,-.24,-.12,.02,.13,.19,.222,.235],[176,163,132,97,72,62,68,82,100])(s.clip(-.40,.235));back=PC([-.40,-.33,-.22,-.10,.05,.14,.19,.222,.235],[181,181,172,158,143,135,127,115,100])(s.clip(-.40,.235))
    low=(y>.105)*(s<.232);inw=np.minimum(deg-front,back-deg)*np.pi/180*r;wing=ss(inw,-.001,.007)*low
    h+=.0072*wing+.0030*ss(inw,.0,.05)*low;groove=lambda d,w:np.exp(-(d/w)**2)
    cut+=.0034*groove(inw+.0045,.0032)*low                                  # contour beside the step
    e=np.clip((deg-front)/(back-front).clip(8),0,1);lng=ss(.050-s,0,.012)*(inw>.002);sm=(inw>.002)*(1-lng)
    # Long feathers: lines that run together at the tip, each with a flat roof and here and there a shaft.
    k=e*7.6+.25*wob(3,.12)+.35*np.sin(s*5);f=k-np.floor(k);edge=np.minimum(f,1-f)*(back-front)/7.6*np.pi/180*r;cut+=lng*.0036*groove(edge,.0024);h+=lng*(.0020*(1-abs(2*f-1))-.0008)
    cut+=lng*.0012*groove((f-.5)*(back-front)/7.6*np.pi/180*r,.0013)*(np.floor(k)%2==0)
    # Coverts: rows of round-ended feathers, the last row longer.
    def scales(a,b,wa,wb,amp,w,sharp=.55):
        a=a+.10*wa*wob(5,.04)/.3;b=b+.12*wb*wob(9,.05)/.3;row=np.floor(b/wb);g=np.zeros_like(a);best=np.zeros_like(a)
        for j in(0,1):
            m=row+j;c=a/wa+.5*(m%2);q=(c-np.floor(c)-.5)*2;bot=m*wb+wb*sharp*q*q*(.72+.28*q**4);g=np.maximum(g,groove(b-bot,w)*(abs(q)<1.02))
        q=b/wb-row;return g*amp,amp*.45*(1-q)
    a=phi*side*.172
    g1,r1=scales(a,s,.026,.030,.0030,.0022);cut+=sm*g1;h+=sm*r1
    # Breast, belly and mantle: smaller scales, cut lightly, fading under the chin and towards the legs.
    body=(1-ss(inw,-.012,-.004))*low;breast=body*(phi<np.pi*.62)*ss(.675-y+.02*wob(2,.08),0,.05)*ss(y,.165,.205);g2,r2=scales(a,s,.0215,.0235,.0024,.0019,.62);cut+=breast*g2;h+=breast*r2
    mantle=body*(phi>=np.pi*.62)*(y>.16);g3,r3=scales(a,s,.030,.036,.0024,.0022,.6);cut+=mantle*g3;h+=mantle*r3
    # Trousers and tail.
    def dashes(a,b,wa,wb,amp,w,ln=.36):
        b=b+.1*wb*wob(4,.05)/.3;row=np.floor(b/wb);c=a/wa+.5*(row%2)+.16*wob(6,.03)/.3;q=(c-np.floor(c)-.5)*wa;l=abs(b/wb-row-.5);return amp*groove(q,w)*(1-ss(l,ln-.08,ln))
    leg=(abs(p[...,0])>.030)*(p[...,2]>-.075)*ss(.185-y,0,.03)*ss(y,.055,.075)*(1-ss(inw,-.012,-.004));cut+=leg*dashes(np.arctan2(p[...,0]-side*.083,p[...,2]-.02)*.045,y,.013,.034,.0022,.0019)
    tail=(p[...,2]<-.12)*(y<.215)*ss(y,.030,.045)*(1-ss(inw,-.012,-.004));q=(p[...,0]/.0265+.5)%1;cut+=tail*.0030*groove(np.minimum(q,1-q)*.0265,.0022);h+=tail*.0012*(1-abs(2*q-1))
    # Head: small strokes over crown and nape.
    face=(p[...,2]>.09)*(y>.655);X=abs(p[...,0]);ex,ey=X-.0655,y-.7825;d=np.hypot(ex,ey*1.02);nape=(y>.685)*(1-ss(p[...,2],.055,.105));hx=np.arctan2(p[...,0],p[...,2]-.03+1e-6)*.13;cut+=nape*ss(.872-y,0,.03)*dashes(np.where(y>.86,p[...,0],hx),np.where(y>.86,.86-p[...,2],y),.019,.030,.0020,.0021)*ss(.115-np.hypot(p[...,0],p[...,2]-.05)*0,0,.03)
    # Discs: dished, with a raised rim, fine rays in the outer ring, a lid round the ball.
    fr=face*ss(n[...,2],.10,.35);h+=fr*(-.0062*(1-ss(d,.028,.056))+.0052*groove(d-.0595,.0060)*(1-.55*ss(ey,.010,.040)))
    ang=np.arctan2(ey,ex);cut+=fr*.0017*(.5+.5*np.cos(ang*26+1.1*np.sin(ang*3)))**2*ss(d,.036,.041)*(1-ss(d,.050,.055))
    cut+=fr*.0032*groove(d-.0675,.0026)*(ey<.02)                                 # a cut outside the rim
    ball=np.sqrt(np.clip(1-(d/.0285)**2,0,1));h+=fr*.0118*ball;h+=fr*.0032*groove(d-.0315,.0030);cut+=fr*.0022*groove(d-.0190,.0016)
    cut+=fr*.0026*(1-ss(d,.0062,.0088))                                          # pupil, a shallow drill hole
    nost=np.hypot(X-.0085,y-.783);cut+=face*(p[...,2]>.17)*.0016*groove(nost,.0030);cut+=face*(p[...,2]>.165)*.0018*groove(X-.0215-.35*(y-.80)*0,.0020)*(abs(y-.785)<.028)
    # Chin: the ruff, two rows of short strokes.
    ruff=(p[...,2]>.03)*ss(y,.655,.668)*ss(.712-y,0,.012);cut+=ruff*dashes(np.arctan2(p[...,0],p[...,2]-.02)*.15,y,.0145,.027,.0022,.0019)
    eye=dict(d=d,fr=fr,face=face);return h,cut,wing,eye
def carve():
    u,v,o,er,et,eu,t=skin();p=o+er*t[...,None];n=slope(p);h,cut,wing,eye=feathers(p,n)
    # Ninety years of weather and one sack: high places are rubbed, some edges gone.
    a3=lambda f,k=0:fbm(p[...,0]*1.0+p[...,2]*.7+k+n[...,0]*.05,p[...,1]+p[...,2]*.45,f);up=np.clip(n[...,1],0,1);rub=np.clip(.66+.9*(a3(.11,3)-.5)-.42*up-.22*ss(p[...,1],.80,.90)*up,.22,1);low=1-.55*ss(.10-p[...,1],0,.08)
    cut=cut*rub*low;h=h*(.55+.45*rub);h-=cut
    chips=(p[...,2]<.15)*ss(a3(.022,11),.735,.80)*ss(abs(h-gaussian_filter(h,9)),.0012,.0032);h-=.0045*gaussian_filter(chips.astype(np.float32),1.6)
    pits=ss(a3(.0065,5),.70,.80)*ss(a3(.07,8),.45,.62);h-=.0008*pits;h+=(a3(.055,2)-.5)*.0026+(a3(.009,6)-.5)*.0007
    y=p[...,1];chis=ss(.165-y,0,.03)*(abs(p[...,0])<.045)*(p[...,2]>-.165)*(y>.03);h+=chis*.0022*(ss(fbm(p[...,0]+3,y*.8,.012),.35,.65)-.5)   # point strokes in the stone between the legs
    nose=np.hypot(p[...,0],(y-.728)*1.0);h-=.006*(1-ss(nose,.004,.016))*(p[...,2]>.17)                                                                         # the tip of the beak is lost
    q=p+n*h[...,None];n2=slope(q);nn=np.stack([(n2*et).sum(-1),(n2*eu).sum(-1),(n2*er).sum(-1)],-1);nn[...,2]=nn[...,2].clip(.03);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
    ao=np.ones_like(h)
    for d,w in((.012,.5),(.030,.7),(.07,.9),(.15,.8)):ao*=1-w*np.clip(1-(field(p+n*d)+(h*0))/d,0,1)*.75
    # Stone: Pentelic, honey-brown where rain runs, grey dust above, earth in the cuts. Of the paint little is left.
    stone=np.array([.8148,.7454,.6239]);c=np.ones(h.shape+(3,))*stone*(.93+.14*a3(.16,1))[...,None];iron=ss(a3(.13,7),.42,.75);c*=1-iron[...,None]*np.array([.03,.12,.26])*.8
    hollow=np.clip((gaussian_filter(h,(3,3),mode=('nearest','wrap'))-h)/.0016,0,1);wide=np.clip((gaussian_filter(h,14,mode=('nearest','wrap'))-h)/.006,0,1)
    def over(w,k,cover):
        nonlocal c;w=(np.clip(w,0,1)*cover)[...,None];c=c*(1-w)+np.array(k)*w
    brown=(.235,.120,.060);ochre=(.560,.330,.085);dark=(.055,.043,.035);keep=np.clip(rub*1.3-.15,0,1)*ss(a3(.045,9),.30,.62)
    over(wing*keep*(.35+.65*hollow),brown,.34);over(hollow*(1-wing)*keep,brown,.26)
    d,fr=eye['d'],eye['fr'];over(fr*(1-ss(d,.0175,.0195))*ss(a3(.012,4),.30,.50),ochre,.80);over(fr*(1-ss(d,.0080,.0098)),dark,.90);over(fr*np.exp(-((d-.0190)/.0022)**2),dark,.55);over((p[...,2]>.172)*(abs(p[...,0])<.022)*ss(a3(.02,3),.4,.6),ochre,.28)
    over(np.clip(hollow*.7+wide*.35,0,1),(.300,.215,.130),.42);over(ss(n2[...,1],.55,.95)*ss(a3(.03,12),.35,.70),(.42,.40,.35),.35);over(ss(.05-y,0,.05),(.42,.33,.22),.35)
    s=C.Slab.__new__(C.Slab);s.w,s.h=TALL,TALL;s.W,s.H=W,H;s.ppm=W/s.w;s.mask=np.ones(h.shape,bool);s.col=c.clip(0,1).astype(np.float32);s.n=nn.astype(np.float32);s.sel=np.zeros(h.shape,np.float32);s.inks={k:(1,1,1) for k in('ground','cloth1','cloth2')};s.back=.24;s.band=None
    return s,q,ao,n2
def meshes(q,ao,near=15000,middle=2600):
    """The skin as a net of points, thinned; its uv found again from the place of each point."""
    j=np.unique(np.r_[np.linspace(0,H-1,620).round().astype(int)]);i=np.linspace(0,W,561).round().astype(int)[:-1];g=q[j][:,i];h,w=g.shape[:2];top=np.array([[0,g[0,:,1].max(),g[0,:,2].mean()]],np.float32);v=np.r_[g.reshape(-1,3),top,[[0,-.004,-.030]]].astype(np.float32);k=np.arange(h*w).reshape(h,w);r=np.roll(k,-1,1)
    t=np.concatenate([np.stack([k[1:],r[1:],k[:-1]],-1).reshape(-1,3),np.stack([r[1:],r[:-1],k[:-1]],-1).reshape(-1,3),np.stack([k[0],r[0],np.full(w,h*w)],-1),np.stack([r[-1],k[-1],np.full(w,h*w+1)],-1)]).astype(np.int32)
    care=1+2.4*((v[:,2]>.09)&(v[:,1]>.66))+.8*(v[:,1]>.6)+1.5*(v[:,1]<.045);out=[];ui,vi=(np.arange(W)+.5)/W,None
    for goal in(near,middle):
        a,b=N.simplify(v,t,goal,care=care.astype(np.float32));U,V=place(a);c=a[b];e=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);n=np.zeros_like(a)
        for x in range(3):np.add.at(n,b[:,x],e)
        n/=np.linalg.norm(n,axis=1,keepdims=True).clip(1e-12);iy=np.clip(((1-V)*H).astype(int),0,H-1);ix=np.clip((U*W).astype(int),0,W-1);A=gaussian_filter(ao,3,mode=('nearest','wrap'))[iy,ix]
        # Triangles over the seam at the back get points of their own, one turn on.
        x=U[b];x[(V[b]>.985)]=np.nan;wide=(np.nanmax(x,1)-np.nanmin(x,1))>.5;extra={};b=b.copy();src=list(range(len(a)));UU=list(U)
        for f in np.where(wide)[0]:
            for c3 in range(3):
                p=b[f,c3]
                if UU[p]<.5:
                    if p not in extra:extra[p]=len(src);src.append(p);UU.append(UU[p]+1)
                    b[f,c3]=extra[p]
        src=np.array(src);UU=np.array(UU);out.append(dict(v=a[src],n=n[src],uv=np.column_stack([(UU+.1)/1.2,V[src]]),own=np.zeros(len(src),np.float32),ao=A[src].astype(np.float32),t=b.astype(np.int32)))
    return out
if __name__=='__main__':
    s,q,ao,n=carve();out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/reliefs')
    if '--look' in sys.argv:   # the map laid flat, lit from the upper left, and the outline
        L=C.unit((-.45,.55,.70));lit=np.clip(s.n@L,0,1);im=(C.srgb(np.clip(s.col*(1.5*lit+.55)[...,None]*ao[...,None]*.62,0,1))*255).astype(np.uint8);Image.fromarray(im).save(N.WORK+'/look-owl.png');print('look',q.reshape(-1,3).min(0),q.reshape(-1,3).max(0));sys.exit()
    M=meshes(q,ao)
    for m in M:m['v']=m['v']+np.array([s.w/2,0,0],np.float32)
    s.round=[V1,WARP];pack.save(s,M,'owl',out,texels=1e9,q=200)
