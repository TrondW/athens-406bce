"""East side of the Parthenon frieze, 63 figures on nine blocks, numbered as in the Acropolis Museum
(https://parthenonfrieze.gr/en/explore-the-frieze/east-frieze/). Who stands where, which way each looks, dress and gear are
from that page and A. H. Smith, Catalogue of Sculpture I (1892), 146-160; see data/history/parthenon-sculpture.json.
Faces, folds and garment colours are ours. Eros is naked on the stone; here a cloak covers his hips, by our own rule."""
from block import *
m,f='m','f';MAN=0xc48d66
big=dict(muscle=.78,weight=.55);slim=dict(muscle=.58,weight=.40);old=dict(age=.72,muscle=.5,weight=.55);full=dict(weight=.60);girl=dict(age=.33,weight=.46);lad=dict(age=.27,muscle=.55,weight=.42)
L_UP=dict(hand=(.45,1.38,-.02),elbow=(.9,-.4,-.6))

# --- gear -------------------------------------------------------------------------------------------------------
def head_stool(p,cushion='madder',tip=0.):
    """A cushioned stool carried on the head, a pad below it."""
    c=p.hp(0,.62,-.04);H=p.headH;o=[];t=T.Things();R=B.turn([0,0,1],tip)
    t.add(S.ball((0,0,0),(.075,.022,.075),22),'linen');t.add(S.box((0,.040,0),(.215,.017,.170)),'wood');t.add(S.ball((0,.082,0),(.225,.050,.180),30),'cushion',c=cushion)
    for x in(-1,1):
        for z in(-1,1):t.add(S.lathe([(.012,-.062),(.019,-.050),(.012,-.030),(.018,-.005),(.018,.03)],(x*.190,0,z*.145),n=14),'wood')
    for q in t.parts:p.parts.append({**q,'v':(q['v']@R.T+c).astype(np.float32)})
def sphinx(t,x,z,y0,h):
    """The little beast that carries the arm of the chair, sitting, her wing curled up behind."""
    a=V(x,y0,z);t.add(S.join(S.ball(a+V(0,h*.24,-.062),(.032,h*.25,.050),20),S.sweep(S.curve([a+V(0,h*.24,-.060),a+V(0,h*.40,-.030),a+V(0,h*.56,.006),a+V(0,h*.70,.012)],16),[.036,.034,.030,.018],14),S.ball(a+V(0,h*.83,.016),(.025,h*.145,.027),20),S.ball(a+V(0,h*.80,-.004),(.028,h*.16,.022),18),
     *[S.sweep(S.curve([a+V(q*.017,h*.52,.020),a+V(q*.018,h*.25,.036),a+V(q*.018,.012,.040),a+V(q*.018,.010,.062)],12),[.013,.010,.010,.009],9) for q in(-1,1)],S.box(a+V(0,.006,-.01),(.034,.007,.085))),'wood')
    for q in(-1,1):
        for k,(l,w) in enumerate(((1.,.017),(.80,.015),(.60,.013))):t.add(S.sweep(S.curve([a+V(q*(.030+.003*k),h*(.50-.05*k),-.004),a+V(q*(.040+.003*k),h*(.56-.07*k),-.050*l),a+V(q*(.040+.003*k),h*(.80-.12*k),-.088*l),a+V(q*(.034+.003*k),h*(.97-.16*k),-.070*l)],14),[w*.6,w,w,.003],9,.4,up=V(q,0,0)),'wood')
def zeus_chair(t,w=.215,d=.25,h=.50,z=-.09,back=.93):
    """Zeus alone has a chair with a back and an arm rail."""
    for x in(-1,1):
        t.add(S.lathe([(.016,0),(.026,.02),(.018,.06),(.026,.16),(.036,h*.52),(.022,h*.62),(.034,h*.70),(.022,h*.80),(.030,h)],(x*w,0,z+d),n=20),'wood');t.add(S.box((x*w,back/2,z-d),(.024,back/2,.024)),'wood');t.add(S.box((x*w,h+.235,z-.01),(.020,.017,d+.02)),'wood');sphinx(t,x*w,z+d*.70,h+.02,.20)
    t.add(S.box((0,h-.012,z),(w+.02,.024,d+.02)),'wood');t.add(S.box((0,back-.05,z-d),(w+.02,.045,.018)),'wood');t.add(S.ball((0,h+.030,z),(w*1.02,.036,d*1.05),26),'cushion')
def seat(h=.50,w=.165,d=.20,z=-.10,c='madder'):
    """The gods' stool: turned legs, a flat cushion."""
    def g(t):
        for x in(-1,1):
            for y in(-1,1):t.add(S.lathe([(.014,0),(.024,.018),(.015,.05),(.021,.14),(.033,h*.50),(.019,h*.60),(.032,h*.68),(.020,h*.76),(.027,h*.86),(.027,h)],(x*w,0,z+y*d),n=20),'wood')
        t.add(S.box((0,h-.010,z),(w+.028,.021,d+.028)),'wood');t.add(S.ball((0,h+.024,z),(w*1.05,.030,d*1.08),28),'cushion',c=c)
    return g
def crag(w=.34,d=.22,h=.10,z=.30,seed=3):return lambda t:T.rock(t,w=w,d=d,h=h,z=z,seed=seed)
def stick(p,g='R',top=.02,foot=(0,0,.12),r=.013,mat='wood'):
    """A staff from the ground to just above the hand, set off by foot."""
    h,_,_=p.hand(g);a=V(h[0]+foot[0],0,h[2]+foot[2]);u=T.unit(h-a);p.add(S.rod(a,h+u*top,r),mat)
def prop(p,g='L',foot=(.02,0,.16),r=.014):
    """The staff that a talking man leans on: its head in the armpit under a wad of cloak."""
    a=p.f.at['upperarm01.'+g]+V(0,-.11,.03);p.add(S.rod(V(a[0]+foot[0],0,a[2]+foot[2]),a,r),'wood')
def slant(p,g='R',up=.55,down=.62,dir=(0,1,.35),mat='gold',tip=True):
    h,_,_=p.hand(g);d=T.unit(V(*dir));p.add(S.rod(h-d*down,h+d*up,.011),mat)
    if tip:t=h+d*up;p.add(S.sweep(np.linspace(t-d*.01,t+d*.17,9),[.010,.020,.026,.024,.019,.013,.007,.002],10,.35),'bronze')
def trident(p,g='L',up=.24):
    h,_,_=p.hand(g);t=h+V(0,up,0);p.add(S.rod(V(h[0],0,h[2]),t,.011),'gold');p.add(S.join(S.rod(t+V(-.075,0,0),t+V(.075,0,0),.009),*[S.sweep(np.linspace(t+V(x,0,0),t+V(x,.15,0),7),[.008,.009,.012,.015,.013,.008,.002],8,.5) for x in(-.07,0,.07)]),'gold')
def branch(p,g='L',n=11,l=.31):
    """A bough of laurel, bronze on the stone."""
    h,_,_=p.hand(g);q=S.curve([h-V(0,.12,0),h,h+V(.03,l*.55,.02),h+V(.0,l,.0)],24);o=[S.sweep(q,[.008,.007,.005,.003],8)]
    for i in range(n):
        c=q[4+int(i*19/n)];s=1 if i%2 else -1;d=T.unit(V(s*.75,.75,.15));o.append(S.sweep(np.linspace(c,c+d*.095,6),[.002,.016,.019,.012,.006,.001],8,.35))
    p.add(S.join(*o),'gold')
def torch(p,g='L',up=.25,down=.40,dir=(0,1,-.22)):
    """A long torch of thin split staves, tied three times; its flame stays under the edge of the block."""
    h,_,_=p.hand(g);d=T.unit(V(*dir));e=h+d*up;a=np.arange(6)*np.pi/3
    p.add(S.join(*[S.rod(h-d*down+V(np.cos(x)*.004,0,np.sin(x)*.004),e+V(np.cos(x+.5)*.011,0,np.sin(x+.5)*.011),.006) for x in a]),'wood');[p.add(S.lathe([(.013,-.006),(.018,0),(.013,.006)],h+d*y,d,20),'red') for y in(-.2,.10,.21)]
    p.add(S.join(*[S.sweep(S.curve([e,e+V(x*.6,.05,z),e+V(x,.09,z*.6),e+V(x*.3-.01,.13+q,0)],16),[.014,.019,.013,.003],10) for x,z,q in((.014,0,.02),(-.013,.010,0),(.0,-.013,-.03))]),'flame',c='cinnabar')
def snakes(p,g='L'):
    """The aegis lies in folds across her lap, its snakes curl along the hem and about the wrist."""
    a=p.f.at;q=np.vstack([x.p.reshape(-1,3) for y in p.sheets.values() for x in y]);nu,nv=54,26;u=np.linspace(-1,1,nu);t=np.linspace(0,1,nv);G=np.empty((nv,nu,3))
    for j,x in enumerate(t):
        for i,k in enumerate(u):
            X=k*.205;Z=.10+.19*x+.014*np.sin(k*7);n=(abs(q[:,0]-X)<.022)&(abs(q[:,2]-Z)<.022)&(q[:,1]>.40);G[j,i]=(X*1.06,np.quantile(q[n,1],.95) if n.sum()>3 else .66,Z)
    from scipy.ndimage import gaussian_filter
    G[...,1]=gaussian_filter(G[...,1],1.6,mode='nearest')+.020+.008*np.sin(u*13+t[:,None]*3);k=P_sheet(G,'scales','aegis');k.pop('name');k['c']='green';k['bias']=.012;p.parts.append(k)
    for line,side in((G[:,0],-1.),(G[:,-1],1.),(G[-1],0.)):
        for i in range(3,len(line)-2,8 if side==0 else 6):
            e=line[i];d=T.unit(V(side,-.55,0) if side else V(0,-.7,.7));w=V(0,.3,1) if side else V(1,0,0);p.add(S.sweep(S.curve([e,e+d*.030+w*.012,e+d*.055-w*.010,e+d*.082+w*.008,e+d*.092+w*.030],16),[.010,.011,.010,.009,.004],8),'snake',.018)
    h,_,_=p.hand(g);w=a['wrist.'+g];p.add(S.sweep(np.array([w*.75+h*.25+V(np.cos(x)*.036,np.sin(x)*.036+.004,(x-3)*.010) for x in np.linspace(0,8.2,40)]),[.006,.009,.009,.010,.004],8),'snake',.012)
def veil_out(p,g='L',drop=.60):
    """She draws the himation from her head out to one side: from the hood to the hand, then it falls in straight folds behind the arm."""
    p.wear_veil(front=.10,length=.50);h,_,_=p.hand(g);k=1 if g=='L' else -1;C0=p.hp(k*.26,.40,-.10);nu,nv=80,60;u=np.linspace(0,1,nu);t=np.linspace(0,1,nv)[:,None]
    top=S.curve([C0,C0*.55+h*.45-V(0,.030,.045),h+V(-k*.03,.012,-.012),h+V(k*.055,-.030,-.020)],nu);ln=np.interp(u,[0,.35,.75,1],[.34,drop*.92,drop,drop*.80])+.012*np.sin(u*38);fold=np.sin(2*np.pi*(u*5.2+.22*np.sin(u*9)));G=top[None]-(ln*t)[...,None]*V(0,1,0)+((.004+.026*np.clip(t*2.2,0,1))*fold)[...,None]*V(.15*k,0,1)-(t*.05)[...,None]*V(0,0,1);G[...,0]-=k*.05*(t*u)
    p.parts.append(P_sheet(G,'cloth2','veil'))
def P_sheet(G,mat,name,thick=.006):
    """A cloth given as a grid of points, both faces."""
    nv,nu=G.shape[:2];t=S._skin(nv,nu,False,False);uv=np.stack(np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv)),-1).reshape(-1,2);w=float(np.linalg.norm(np.diff(G[nv//2],axis=0),axis=1).sum());l=float(np.linalg.norm(np.diff(G[:,nu//2],axis=0),axis=1).sum())
    v=G.reshape(-1,3);return P.part(np.vstack([v,v-[0,0,thick]]),np.vstack([t,t[:,::-1]+len(v)]),mat,np.vstack([uv,uv])*[w,l],.004,size=(w,l),name=name)
def robe(p,yaw=52,corner=(.70,1.20,.16)):
    """The robe of Athena between priest and child: folded lengthwise over the upper edge and twice across, the near half still
    coming down (S92, 155). It hangs from both his hands and from the corner the child grips. Saffron with a dark hem is the
    robe of the poets (Euripides, Hekabe 466 to 474); on the stone it is plain, and the pattern here is conjectural."""
    M=B.turn([0,1,0],-yaw);loc=lambda x,y,z:M@V(x,y,z);R,_,_=p.hand('R');L,_,_=p.hand('L');pin=[R+loc(0,.01,-.012),L+loc(0,.005,-.012),loc(*corner)];l=[0]+list(np.cumsum([np.linalg.norm(pin[1]-pin[0]),np.linalg.norm(pin[2]-pin[1])]));under=[]
    for lay,(k,off,sl) in enumerate(((1.,0.,1.09),(.56,.030,1.13))):
        nu=120;u=np.linspace(0,1,nu);at=u*l[-1];ln=np.interp(at,[l[0],l[1],l[2]],[.62,.74,.30])*k+(.03*np.sin(u*5) if lay else 0);nv=int(.74*k/.0125);t=np.linspace(0,1,nv)[:,None]
        top=np.column_stack([np.interp(at,l,[q[i] for q in pin]) for i in range(3)])+loc(0,.004*lay,off);wob=.020*np.sin(2*np.pi*(u*4.5+.3*lay))+.010*np.sin(2*np.pi*(u*10.3+.2));P_=top[None]-(ln*t)[...,None]*V(0,1,0)+(wob*np.minimum(1,t*3+.1))[...,None]*loc(0,0,1)
        q=D.Sheet(P_,l[-1]*sl/(nu-1),np.broadcast_to(ln/(nv-1),(nv-1,nu)),closed=False,name='end')
        for x in l:i=int(round(x/l[-1]*(nu-1)));w=slice(max(0,i-2),min(nu,i+3));q.pin[0,w]=True;q.lead[0,w]=P_[0,w]
        q.settle(p.d.field('LR',[x for y in p.sheets.values() for x in y][:2]+under,.007),steps=190,skin=.006,friction=.3,floor=.004,passes=7,drag=.97,memory=.004,bend=1.6e-5);under.append(q);p.parts.append(P.cloth(q,'robe_cloth',.012+.010*lay,name='end'))
for g in(head_stool,stick,prop,slant,trident,branch,torch,snakes,veil_out,robe):setattr(T,g.__name__,g)
T.DRESS.update(
 priest=[('chiton',dict(width=2.5,flutes=36,sleeves=.22,buttons=2,belt=False,hem=.05,over_belt=False))],
 lap_bare=[('lap',dict(roll=.20,flutes=17)),],lap_end=[('lap',dict(roll=.20)),T.END_S],
 slip=[('chiton',dict(width=2.7,sleeves=.30)),('lap',dict(roll=.18))],
 low_mantle=[('himation',dict(style='hips',hem=.09,apron=.30,width=2.05)),T.END],low_only=[('himation',dict(style='hips',hem=.10,apron=.26))])

# --- the gods ----------------------------------------------------------------------------------------------------
SIT=dict(hips=(0,.60,0),pelvis=(-8,0,0),spine=(8,0,0));sit=lambda **k:{**SIT,**k}
cast.CAST.update(
 e28=dict(sex=f,head='bun',R=('belly',dict(hand=(-.04,1.02,.22))),L=('veil',dict(hand=(.17,1.60,.06),fingers=(-.4,.7,-.3),palm=(-.8,0,.1),elbow=(.9,-.2,.1))),legs='L',dress='peplos',neck=(6,0,-38),seed=328,body=dict(weight=.45),also='wings(p,.42,.30,"ochre",aft=-.80)'),
 e29=dict(sex=f,head='diadem',R=('seat_pinch',dict(hand=(-.20,1.16,.26),elbow=(-.6,-1,.0))),L=('seat_veil',dict(hand=(.44,1.24,.10),elbow=(.8,-.6,-.2),fingers=(.1,.9,.1),palm=(-.4,0,.9))),legs=sit(legL=dict(foot=(.12,0,.40)),legR=dict(foot=(-.12,0,.27),pitch=20)),dress='lap_peplos',neck=(2,0,52),chest=(2,0,14),seed=329,body=full,also='veil_out(p,"L")'),
 e30=dict(sex=m,head='god',R=('seat_offer',dict(hand=(-.13,.90,.44),grip='rod',palm=(.8,-.2,.1))),L=dict(hand=(.34,1.02,-.02),elbow=(.9,.1,-.7),fingers=(-.7,-.3,.6),palm=(-.2,-.9,0),grip='relaxed'),legs=sit(pelvis=(-14,0,0),legL=dict(foot=(.13,0,.56),pitch=0),legR=dict(foot=(-.12,0,.34),pitch=14)),dress='lap_bare',neck=(4,0,-4),chest=(-2,0,10),seed=330,body=big,also='slant(p,"R",.62,.85,(0,1,.32),tip=False)'),
 e31=dict(sex=f,head='braids',R=('up',dict(hand=(-.24,1.62,.02),grip='relaxed',fingers=(.3,.9,0),palm=(.8,.2,0),elbow=(-.9,-.3,0))),L=('offer',dict(hand=(.24,1.14,.30),grip='flat')),legs='R',dress='woman',neck=(2,0,0),seed=331,body=girl,hold=[('box','L',(.085,.035,.060))],also='head_stool(p,"red",-3)'),
 e32=dict(sex=f,head='bun',R=('up',dict(hand=(-.21,1.66,.10),grip='relaxed',fingers=(.2,.9,.1),palm=(.8,.2,0),elbow=(-.9,-.3,.1))),L='breast',legs='walk',dress='woman',neck=(2,0,0),seed=332,body=girl,also='head_stool(p,"red",2)'),
 e33=dict(sex=f,head='flowers',R=('up',dict(hand=(-.18,1.52,.40),grip='relaxed',fingers=(0,.8,.5),palm=(.2,.9,.2),elbow=(-.7,-.7,.1))),L='breast',legs='L',dress='woman',neck=(2,0,0),seed=333,body=full),
 e34=dict(sex=m,head='elder',R=('give',dict(hand=(-.12,1.30,.42),grip='pinch',palm=(.5,-.7,.1))),L=('give',dict(hand=(.21,1.52,.42),grip='pinch',palm=(-.5,-.5,.3),elbow=(.7,-.5,.1))),legs='L',dress='priest',neck=(18,0,0),chest=(6,0,0),seed=334,body=old,also='(hat_wreath(p),robe(p))'),
 e35=dict(sex=m,head='short',R=('give',dict(hand=(-.12,1.24,.40),grip='pinch')),L=('give',dict(hand=(.13,1.16,.40),grip='pinch')),legs='L',dress='himation',neck=(-8,0,0),seed=335,body=lad),
 e36=dict(sex=f,head='fillet',R=('seat_offer',dict(hand=(-.24,.80,.14),fingers=(.1,-.2,1),palm=(.6,-.6,0),grip='rod',elbow=(-.6,-.2,-.9))),L=('lap',dict(hand=(.09,.78,.30))),legs=sit(legL=dict(foot=(.11,0,.50)),legR=dict(foot=(-.11,.02,.16),pitch=34)),dress='lap_peplos',neck=(4,0,0),seed=336,body=dict(weight=.5,muscle=.6),also='(snakes(p),slant(p,"R",.60,.10,(0,1,.80)))'),
 e37=dict(sex=m,head='citizen',R=('seat_offer',dict(hand=(-.22,.98,.20),fingers=(.4,-.4,.8),palm=(.3,-.9,0),grip='rod',elbow=(-.9,-.1,-.6))),L=('lap',dict(hand=(.10,.76,.36))),legs=sit(legL=dict(foot=(.12,0,.46)),legR=dict(foot=(-.12,.0,.34),yaw=-26,roll=12,pitch=16)),dress='lap_end',neck=(4,0,-58),chest=(4,0,-16),seed=337,body=big,also='prop(p,"R",(-.02,0,.36),.016)'),
)
# --- mortals: the two trains of maidens, the marshals, the men who lean and talk ----------------------------------
def dish(p,g='R'):
    """The bowl with a boss, hanging from the fingers, its inside to the eye."""
    h,_,_=p.hand(g);k=-1 if g=='R' else 1;c=h+V(k*.022,-.080,.018);p.add(S.lathe([(1e-4,.020),(.018,.022),(.030,.004),(.070,.006),(.104,.030),(.112,.046),(.106,.046),(.094,.024),(.060,-.008),(1e-4,-.008)],c,(k*1.,.10,.22),44),'bronze')
def pillar_stand(p,g='R',up=.40,down=.52,lean=(0,0,.02)):
    """What two maidens carry between them: a tall stand, narrower upwards, a double ring and an eye at the top, ribbons."""
    h,_,_=p.hand(g);d=T.unit(V(lean[0],1,lean[2]));b=h-d*down;l=up+down;p.add(S.lathe([(1e-3,0),(.070,.0),(.074,.018),(.066,.034),(.054,.050),(.030,l-.09),(.044,l-.080),(.044,l-.060),(.032,l-.052),(.042,l-.040),(.040,l-.022),(.022,l-.012),(1e-3,l)],b,d,34),'bronze')
    a=np.linspace(0,2*np.pi,22);t=b+d*(l+.026);p.add(S.sweep(np.array([t+V(np.cos(x)*.024,np.sin(x)*.028,0) for x in a]),.006,8),'bronze')
    for s in(-1,1):p.add(S.sweep(S.curve([b+d*(l-.05)+V(s*.03,0,.02),b+d*(l-.14)+V(s*.060,0,.035),b+d*(l-.25)+V(s*.045,0,.04),b+d*(l-.36)+V(s*.070,0,.035)],22),[.010,.015,.014,.017],8,.25,up=V(0,0,1)),'ribbon',c='red')
def censer(t,h=1.44,y=.07):
    """The incense stand: round foot, jointed shaft, a cup under a cover like a beehive with its little holes."""
    t.add(S.lathe([(1e-3,y),(.100,y),(.104,y+.018),(.080,y+.034),(.040,y+.055),(.022,y+.09),(.020,y+.30),(.034,y+.32),(.034,y+.345),(.020,y+.365),(.018,y+.62),(.034,y+.64),(.034,y+.665),(.018,y+.685),(.017,h-.44),(.040,h-.42),(.076,h-.385),(.098,h-.335),(.104,h-.32),(.100,h-.31),(.094,h-.25),(.078,h-.17),(.052,h-.09),(.022,h-.045),(.016,h-.03),(.024,h-.012),(1e-3,h+.01)],n=44),'bronze')
    for r,yy,n in((.095,-.27,9),(.083,-.20,8),(.066,-.135,6)):t.add(S.join(*[S.ball((np.sin(a)*r,h+yy,np.cos(a)*r),(.009,.012,.009),10) for a in np.linspace(0,2*np.pi,n,endpoint=False)]),'black')
def kanoun(p):
    """The basket for the barley: a flat tray with three upright handles."""
    a,_,_=p.hand('L');b,_,_=p.hand('R');c=(a+b)/2+V(0,.035,.05);p.add(S.lathe([(1e-3,0),(.11,.0),(.165,.026),(.178,.045),(.170,.046),(.105,.014),(1e-3,.012)],c,n=44),'wicker',c='ochre')
    for q in(0,2.1,4.2):
        o=c+V(np.sin(q)*.160,.035,np.cos(q)*.160);w=V(np.cos(q),0,-np.sin(q))*.055;p.add(S.sweep(S.curve([o-w,o-w*1.15+V(0,.09,0),o+V(0,.145,0),o+w*1.15+V(0,.09,0),o+w],22),.0085,8),'gold')
def shade(p,g='L',r=.36):
    """The parasol that Eros holds over his mother: shaft from the lowered hand past the shoulder, ribs under the cloth."""
    h,_,_=p.hand(g);t=p.hp(.35,1.10,-1.05);d=T.unit(t-h);p.add(S.rod(h-d*.12,t,.012),'gold');e=T.unit(d+V(-.10,.25,.45));v,q=S.lathe([(1e-3,.085),(r*.35,.070),(r*.70,.030),(r,-.040),(r*.985,-.050),(r*.68,.018),(r*.33,.056),(1e-3,.070)],t,e,64);a=np.arctan2((v-t)@S.basis(e)[:,0],(v-t)@S.basis(e)[:,2]);v=v+np.outer(.012*abs(np.cos(a*4)),e);p.add((v,q),'canopy',c='madder')
def back_mantle(p,length=1.02,wide=.21,mat='cloth2'):
    """The small mantle of the leading maidens: pinned on both shoulders, it falls down the back to the calves."""
    from scipy.ndimage import gaussian_filter
    q=np.vstack([p.d.v]+[x.p.reshape(-1,3) for y in p.sheets.values() for x in y]);A,Bb=D.shoulder(p.d,'L',.62),D.shoulder(p.d,'R',.62);nu,nv=60,84;u=np.linspace(-1,1,nu);t=np.linspace(0,1,nv);P=np.empty((nv,nu,3));top=(A+Bb)/2;last=None
    for j,x in enumerate(t):
        y=top[1]+.010-length*x;w=wide*(1+.18*x)
        for i,k in enumerate(u):
            X=top[0]+k*w;n=(abs(q[:,0]-X)<.035)&(abs(q[:,1]-y)<.030);P[j,i]=(X,y-(.03*(1-abs(k))*(1-x)),q[n,2].min() if n.any() else (P[j-1,i,2] if j else top[2]-.05))
        if last is not None:P[j,:,2]=np.minimum(P[j,:,2],last+.0025)
        last=P[j,:,2].copy()
    P[...,2]=gaussian_filter(P[...,2],(3,3),mode='nearest')-.016-.020*(1+np.sin(2*np.pi*(u*3.6+.35*t[:,None]*u)))*np.clip(t[:,None]*3+.15,0,1);p.parts.append(P_sheet(P,mat,'veil',.008))
for g in(dish,pillar_stand,kanoun,shade,back_mantle):setattr(T,g.__name__,g)
T.DRESS.update(
 w_plain=[('chiton',dict(width=2.7,flutes=42)),('himation',dict(style='woman',hem=.24,width=2.0,flutes=15)),T.END],
 w_long=[('chiton',{}),('himation',dict(style='woman',hem=.12,width=2.1,flutes=19,twist=.22)),T.END_B],
 w_wrap=[('chiton',dict(width=2.8,flutes=44)),('himation',dict(style='man',hem=.22,width=2.05,twist=.20)),T.END],
 w_short=[('chiton',dict(width=3.0,flutes=52)),('himation',dict(style='woman',hem=.42,width=1.85,apron=.34)),T.END_S],
 p_wool=[('peplos',dict(width=2.35,flutes=26,overfold=.44))],p_deep=[('peplos',dict(width=2.6,flutes=30,overfold=.58,blouse=.07))],p_over=[('peplos',dict(width=2.4,flutes=24,overfold=.50,belt=True,sleeves=.16,buttons=2))],
 p_him=[('peplos',dict(flutes=26)),('himation',dict(style='woman',hem=.30,width=1.95,twist=.12)),T.END],
 m_low=[('himation',dict(style='man',hem=.10,width=2.05,flutes=19)),T.END],m_back=[('himation',dict(style='man',hem=.13,width=2.1,twist=.20)),T.END_B],m_deep=[('himation',dict(style='man',hem=.09,width=2.2,flutes=21,apron=.34)),T.END],
 m_hips=[('himation',dict(style='hips',hem=.10,apron=.34,width=2.0)),T.END],boy_hips=[('himation',dict(style='hips',hem=.34,apron=.16,width=1.7))])
pace=lambda a=.17,l='L':dict(hips=(0,None,.01),legL=dict(foot=(.09,0,a if l=='L' else -a),yaw=4,pitch=0 if l=='L' else 24),legR=dict(foot=(-.09,0,-a if l=='L' else a),yaw=-7,pitch=24 if l=='L' else 0))
DOWN={'R':dict(hand=(-.275,.86,.10),fingers=(0,-1,.25),palm=(1,0,0),grip='relaxed'),'L':dict(hand=(.275,.86,.10),fingers=(0,-1,.25),palm=(-1,0,0),grip='relaxed')}
def maiden(n,head,dress,R,L,legs,neck=(8,0,0),body=None,also=None,**k):cast.CAST[f'e{n}']=dict(sex=f,head=head,R=R,L=L,legs=legs,dress=dress,neck=neck,seed=300+n,body=body or dict(weight=.42+.17*((n*7)%5)/4,muscle=.5),**({'also':also} if also else {}),**k)
bowl=('carry',dict(hand=(-.285,.88,.13)));jug=lambda x=-.27,y=.92,z=.20:('carry',dict(hand=(x,y,z),fingers=(.1,-.5,.9)))
# 2 to 17 walk to the right: the right arm is near the eye
maiden(2,'braids','w_plain',bowl,DOWN['L'],pace(.18),(10,0,6),also='dish(p)');maiden(3,'bun','p_him',('carry',dict(hand=(-.30,.90,.08))),'breast',pace(.14,'R'),(6,0,0),also='dish(p)')
maiden(4,'flowers','w_long',('carry',dict(hand=(-.28,.86,.17))),'belly',pace(.20),(12,0,-10),also='dish(p)');maiden(5,'diadem','w_wrap',bowl,'breast',pace(.12,'R'),(8,0,14),also='dish(p)')
maiden(6,'kore','p_deep',('carry',dict(hand=(-.29,.89,.11))),('hip',{}),pace(.17),(5,0,0),also='dish(p)')
maiden(7,'bun','p_wool',jug(),DOWN['L'],pace(.17,'R'),(9,0,0),hold=[('jug','R',8)]);maiden(8,'flowers','w_plain',jug(-.25,.96,.24),'breast',pace(.20),(6,0,10),hold=[('jug','R',14)])
maiden(9,'braids','w_short',jug(-.28,.90,.16),'belly',pace(.13,'R'),(12,0,-8),hold=[('jug','R',4)]);maiden(10,'diadem','w_long',jug(-.26,.94,.22),DOWN['L'],pace(.22),(8,0,0),hold=[('jug','R',10)])
maiden(11,'bun','w_wrap',jug(-.27,.90,.18),'breast',pace(.15,'R'),(4,0,8),hold=[('jug','R',6)])
maiden(12,'kore','p_over',DOWN['R'],('offer',dict(hand=(.22,1.06,.36),grip='rod',palm=(-.9,.1,.1))),pace(.12),(10,0,-6));maiden(13,'flowers','p_deep',('offer',dict(hand=(-.24,1.00,.34),grip='rod',palm=(.9,.1,.1))),'belly',pace(.17,'R'),(8,0,0),also='pillar_stand(p)')
maiden(14,'braids','p_wool',DOWN['R'],('offer',dict(hand=(.22,1.08,.36),grip='rod',palm=(-.9,.1,.1))),pace(.15,'R'),(7,0,12),also='back_mantle(p)');maiden(15,'diadem','p_him',('offer',dict(hand=(-.24,1.02,.34),grip='rod',palm=(.9,.1,.1))),DOWN['L'],pace(.18),(10,0,0),also='pillar_stand(p)')
maiden(16,'fillet','p_deep',DOWN['R'],DOWN['L'],pace(.16),(14,0,-4),also='back_mantle(p)');maiden(17,'bun','p_wool',('down',dict(hand=(-.27,.84,.05))),'breast',pace(.13,'R'),(10,0,0),also='back_mantle(p,.96)')
# 50 to 63 walk to the left: the left arm is near the eye
maiden(50,'braids','p_deep',DOWN['R'],DOWN['L'],pace(.10),(12,0,0),also='back_mantle(p)');maiden(51,'kore','p_wool',DOWN['R'],('down',dict(hand=(.26,.84,.12))),pace(.13,'R'),(16,0,6),also='back_mantle(p)')
maiden(53,'flowers','p_over','breast',DOWN['L'],pace(.12,'R'),(9,0,-8),also='back_mantle(p,.98)');maiden(54,'fillet','p_deep',DOWN['R'],('belly',dict(hand=(.06,1.00,.22))),pace(.09),(13,0,0),also='back_mantle(p)')
maiden(55,'bun','w_plain',('carry',dict(hand=(-.20,.90,.26),palm=(.3,0,-1))),DOWN['L'],pace(.18),(8,0,0),also='dish(p)');maiden(56,'diadem','w_short','breast',('offer',dict(hand=(.30,1.10,.32),grip='rod',palm=(-.8,.1,.3))),'R',(4,0,12))
maiden(57,'flowers','w_long',('offer',dict(hand=(-.12,1.04,.40),grip='rod',palm=(.9,.1,0))),'breast',pace(.19),(8,0,0));maiden(58,'braids','w_wrap',jug(-.22,.94,.28),DOWN['L'],pace(.14,'R'),(11,0,6),hold=[('jug','R',10)])
maiden(59,'kore','w_plain',jug(-.20,.92,.30),'breast',pace(.20),(6,0,0),hold=[('jug','R',14)]);maiden(60,'bun','w_long',('carry',dict(hand=(-.20,.90,.30),palm=(.3,0,-1))),'breast',pace(.12,'R'),(9,0,-8),also='dish(p)')
maiden(61,'diadem','w_wrap',('carry',dict(hand=(-.18,.88,.30),palm=(.3,0,-1))),DOWN['L'],pace(.17),(13,0,0),also='dish(p)');maiden(62,'veil','p_him',('carry',dict(hand=(-.20,.90,.28),palm=(.3,0,-1))),DOWN['L'],pace(.16,'R'),(7,0,0),also='dish(p)')
maiden(63,'fillet','p_deep',('carry',dict(hand=(-.20,.89,.29),palm=(.3,0,-1))),('breast',{}),pace(.19),(10,0,0),also='dish(p)')
def man(n,head,dress,R,L,legs,neck=(8,0,0),body=None,also=None,**k):cast.CAST[f'e{n}']=dict(sex=m,head=head,R=R,L=L,legs=legs,dress=dress,neck=neck,seed=300+n,body=body or dict(muscle=.66,weight=.50),**({'also':also} if also else {}),**k)
crossed=lambda s=1,lean=12:dict(hips=(.03*s,None,-.05),pelvis=(lean*.8,-4*s,0),spine=(lean*.8,5*s,0),legL=dict(foot=(.09,0,0) if s>0 else (.03,0,.17),yaw=8 if s>0 else 20,pitch=0 if s>0 else 26),legR=dict(foot=(-.03,0,.17) if s>0 else (-.09,0,0),yaw=-20 if s>0 else -8,pitch=26 if s>0 else 0))
rest=lambda s=1,lean=8:dict(hips=(.03*s,None,-.03),pelvis=(lean*.7,-4*s,0),spine=(lean*.7,5*s,0),legL=dict(foot=(.10,0,-.02) if s>0 else (.12,0,-.16),yaw=10,pitch=0 if s>0 else 26),legR=dict(foot=(-.13,0,-.16) if s>0 else (-.10,0,-.02),yaw=-14,pitch=26 if s>0 else 0))
man(1,'fillet','m_hips',('up',dict(hand=(-.40,1.66,.10),grip='relaxed',fingers=(-.3,.9,.2),palm=(.2,.1,.9),elbow=(-1,-.1,0))),('carry',dict(hand=(.30,1.02,.20),grip='relaxed')),dict(hips=(.05,None,0),pelvis=(0,-5,0),spine=(0,6,0),legL=dict(foot=(.10,0,.0),yaw=8),legR=dict(foot=(-.27,0,.02),yaw=-26,pitch=18)),(2,0,-54),big)
man(18,'citizen','m_low',('offer',dict(hand=(-.20,1.18,.42),grip='relaxed',palm=(.5,.8,0))),('staff_low',dict(hand=(.33,1.02,.20))),rest(1,3),(6,0,0),big,also='stick(p,"L",.48,(.0,0,.12),.011,"gold")')
man(19,'short','m_back',('hip',{}),('belly',dict(hand=(.08,1.04,.30))),crossed(-1,10),(8,0,0),slim,also='prop(p,"R",(-.04,0,.20))')
man(20,'elder','m_low',DOWN['R'],('belly',dict(hand=(.10,1.10,.26))),rest(-1,6),(6,0,0),big,also='prop(p,"L",(.02,0,.26))')
man(21,'fillet','m_hips',('belly',dict(hand=(-.06,1.02,.28))),('carry',dict(hand=(.28,.92,.10),grip='relaxed')),rest(1,8),(12,0,0),slim,also='prop(p,"R",(-.02,0,.28))')
man(22,'short','m_deep',('breast',dict(hand=(.05,1.24,.22),grip='pinch')),('offer',dict(hand=(.24,1.02,.32),grip='relaxed',palm=(-.3,.7,0))),crossed(1,8),(8,0,0),slim,also='prop(p,"L",(.05,0,.30))')
man(23,'god','m_back',('belly',dict(hand=(-.10,1.06,.30))),'breast',rest(-1,4),(10,0,0),big,also='stick(p,"R",.14,(.0,0,.14))')
man(43,'citizen','m_low',('belly',dict(hand=(-.02,1.14,.30),grip='relaxed')),('chin',dict(hand=(.05,1.30,.30),grip='relaxed')),crossed(1,20),(2,0,0),big,also='prop(p,"R",(-.02,0,.34))')
man(44,'fillet','m_hips',('hip',{}),('staff_low',dict(hand=(.20,1.14,.34))),crossed(-1,8),(6,0,0),slim,also='stick(p,"L",.10,(.0,0,.10))')
man(45,'elder','m_deep',dict(hand=(-.40,1.34,.16),fingers=(-.7,.1,.5),palm=(0,-1,.1),elbow=(-.8,-.3,-.2),grip='relaxed'),('belly',dict(hand=(.06,1.02,.26))),rest(1,2),(6,0,0),big)
man(46,'citizen','m_low','belly',('hip',{}),rest(-1,8),(10,0,0),dict(muscle=.6,weight=.6),also='prop(p,"R",(.0,0,.28))')
man(47,'worker','m_back',('up',dict(hand=(-.30,1.66,.26),grip='relaxed',fingers=(0,.9,.4),palm=(.4,0,-.8),elbow=(-.9,-.3,0))),DOWN['L'],pace(.14,'R'),(-16,0,0),None)
man(48,'locks','m_deep','breast',('carry',dict(hand=(.29,.96,.18),grip='relaxed')),'L',(8,0,0),slim)
man(49,'citizen','m_low',('offer',dict(hand=(-.13,1.16,.44),grip='flat')),('offer',dict(hand=(.13,1.16,.44),grip='flat')),rest(-1,4),(8,0,0),old,also='kanoun(p)')
man(52,'short','m_back',('carry',dict(hand=(-.29,.88,.14))),('offer',dict(hand=(.22,1.20,.46),fingers=(-.1,.1,1),palm=(-.3,-.9,0),grip='relaxed')),'R',(6,0,8),None,hold=[('wreath','R',.085,(0,-1,.2))])

# --- the gods of the two outer groups -------------------------------------------------------------------------------
cast.CAST.update(
 e24=dict(sex=m,head='fillet',R=('seat_offer',dict(hand=(-.12,.86,.46),grip='rod',palm=(.8,-.2,.1))),L=('lap',dict(hand=(.13,.80,.30))),legs=sit(pelvis=(-4,0,0),legL=dict(foot=(.12,0,.62)),legR=dict(foot=(-.12,0,.26),pitch=20)),dress='lap_end',neck=(2,0,4),seed=324,body=slim,hold=[('herald','R')],also='sun_hat(p)'),
 e25=dict(sex=m,head='locks',R=dict(hand=(-.50,1.36,.02),elbow=(-.8,-.5,-.4),fingers=(-.8,-.3,.4),palm=(0,-1,.1),grip='relaxed'),L=('up',dict(hand=(.46,1.17,.16),grip='rod',elbow=(.7,-.9,0),palm=(-.8,0,.4))),legs=dict(hips=(0,.60,0),pelvis=(-10,0,34),spine=(8,0,-24),legL=dict(foot=(.40,0,.36),knee=(.7,0,1)),legR=dict(foot=(.14,0,.38),knee=(.4,0,1),pitch=14)),dress='lap_bare',neck=(2,0,-62),seed=325,body=slim,hold=[('thyrsos','L',.16)]),
 e26=dict(sex=f,head='veil',R=('seat_chin',dict(hand=(-.03,1.20,.26))),L=('seat_offer',dict(hand=(.24,.92,.34),grip='rod',palm=(-.8,.1,.1))),legs=sit(pelvis=(2,0,0),legL=dict(foot=(.11,0,.44)),legR=dict(foot=(-.11,0,.34),pitch=10)),dress='lap_peplos',neck=(14,0,0),chest=(10,0,0),seed=326,body=dict(weight=.62),also='torch(p,"L")'),
 e27=dict(sex=m,head='fillet',R=('knee',dict(hand=(-.10,.79,.475),fingers=(.8,-.2,.3),palm=(.1,0,-1),grip='cup',elbow=(-.8,-.6,0))),L=('knee',dict(hand=(-.03,.75,.485),fingers=(-.8,-.2,.3),palm=(-.1,0,-1),grip='cup',elbow=(.8,-.6,0))),legs=dict(hips=(0,.60,0),pelvis=(-20,0,0),spine=(18,0,0),legL=dict(foot=(.12,0,.44)),legR=dict(foot=(-.04,.35,.50),knee=(-.1,1,.5),pitch=20)),dress='lap_bare',neck=(-4,0,0),chest=(10,0,0),seed=327,body=big,also='long_spear(p)'),
 e38=dict(sex=m,head='god',R=dict(hand=(-.30,.66,-.02),fingers=(0,-1,.2),palm=(1,0,0),grip='relaxed'),L=('up',dict(hand=(.44,1.12,.26),grip='rod',elbow=(.6,-1,0),palm=(-.9,0,.2))),legs=sit(legL=dict(foot=(.12,0,.52)),legR=dict(foot=(-.12,0,.32),pitch=16)),dress='lap_bare',neck=(6,0,0),seed=338,body=big,also='trident(p,"L",.175)'),
 e39=dict(sex=m,head='locks',R=('lap',dict(hand=(-.05,.80,.28),grip='pinch')),L=('up',dict(hand=(.44,1.10,.26),grip='rod',elbow=(.6,-1,0),palm=(-.8,0,.4))),legs=sit(legL=dict(foot=(.13,0,.50)),legR=dict(foot=(-.12,0,.28),pitch=22)),dress='lap_end',neck=(2,0,-68),chest=(2,0,-16),seed=339,body=slim,also='(branch(p,"L"),hat_wreath(p))'),
 e40=dict(sex=f,head='bun',R=('breast',dict(hand=(-.15,1.09,.17),grip='pinch')),L=('seat_offer',dict(hand=(.26,1.02,.34),grip='relaxed',palm=(-.4,-.8,0))),legs=sit(legL=dict(foot=(.11,0,.46)),legR=dict(foot=(-.11,0,.30),pitch=18)),dress='slip',neck=(3,0,0),seed=340,body=dict(weight=.5)),
 e41=dict(sex=f,head='flowers',R=dict(hand=(-.36,.88,.16),fingers=(-.7,-.2,.6),palm=(0,-1,0),elbow=(-.6,-.7,-.4),grip='relaxed'),L=dict(hand=(.34,.985,.52),fingers=(.1,.05,1),palm=(-.3,-.9,0),elbow=(.8,-.5,0),grip='relaxed'),legs=sit(legL=dict(foot=(.12,0,.48)),legR=dict(foot=(-.12,0,.36),pitch=12)),dress='lap_woman',neck=(6,0,6),seed=341,body=dict(weight=.56),also='wear_hood(p)'),
 e42=dict(sex=m,head='short',R=dict(hand=(-.30,.86,-.02),fingers=(-.3,-.8,.3),palm=(0,-.6,-.8),grip='relaxed'),L=('carry',dict(hand=(.26,.88,.14))),legs=dict(hips=(-.03,None,-.06),pelvis=(-6,4,0),spine=(-4,-5,0),legL=dict(foot=(.12,0,.16),yaw=16),legR=dict(foot=(-.07,0,-.02),yaw=-6)),dress='boy_hips',neck=(4,0,16),seed=342,body=dict(age=.30,muscle=.6,weight=.42),also='(wings(p,.62,.30,"ochre",aft=-.75),shade(p))'),
)
def sun_hat(p):
    """His broad hat lies on his knees."""
    a=p.f.at;c=(a['lowerleg01.L']+a['lowerleg01.R'])/2+V(0,.095,-.06);v,q=S.lathe([(1e-3,.110),(.060,.105),(.098,.060),(.104,.014),(.190,.000),(.196,-.010),(.100,-.002),(1e-3,-.002)],c,(.05,1,.18),44);p.add((v,q),'leather',.012,c='brown')
def long_spear(p):
    """Painted behind the shoulder, only its butt cut in the stone (S92); here it is one shaft of bronze."""
    a=p.f.at['foot.L'];h=p.f.at['upperarm01.L'];b=V(a[0]+.05,.02,a[2]-.10);t=V(h[0]+.03,h[1]+.02,h[2]+.02);d=T.unit(t-b);p.add(S.rod(b,t+d*.46,.011),'gold');e=t+d*.46;p.add(S.sweep(np.linspace(e-d*.01,e+d*.16,9),[.010,.020,.026,.024,.019,.013,.007,.002],10,.35),'bronze')
def wear_hood(p):p.wear_veil(front=.12,length=.52)
for g in(sun_hat,long_spear,wear_hood):setattr(T,g.__name__,g)

W=lambda c='white',l='red',h='hair',o=None,**k:ink(c,l,h,o,**k)
M=lambda c='white',l='red',h='hair',g=None,**k:ink(c,l,h,c,g,MAN,**k)
@block('pf-e1',.62,seed=301)
def _(s):put(s,'e1',.420,yaw=4,z=.012,paint=M('ochre','red','hair'))
@block('pf-e2',1.22,seed=302)
def _(s):
    for n,x,yw,z,p in((2,.125,60,.006,W('white','red','fair','rose')),(3,.375,56,.010,W('yellow','madder','hair','white')),(4,.590,64,.014,W('white','green','fair','green')),(5,.835,52,.009,W('white','ochre','hair','madder')),(6,1.075,62,.013,W('rose','red','fair'))):put(s,f'e{n}',x,yaw=yw,z=z,paint=p)
@block('pf-e3',3.24,seed=303)
def _(s):
    for n,x,yw,z,p in((7,.105,60,.006,W('green','ochre','hair')),(8,.325,54,.010,W('white','red','fair','ochre')),(9,.560,64,.013,W('white','madder','hair','rose')),(10,.800,58,.008,W('cream','red','fair','white')),(11,1.020,62,.012,W('white','green','hair','madder')),
      (12,1.265,56,.006,W('ochre','red','fair')),(13,1.480,62,.013,W('white','madder','hair')),(14,1.755,54,.007,W('rose','red','fair','white')),(15,1.990,60,.014,W('yellow','red','hair','green')),(16,2.255,64,.010,W('white','red','fair','madder')),(17,2.440,58,.004,W('cream','green','hair','ochre'))):put(s,f'e{n}',x,yaw=yw,z=z,paint=p)
    put(s,'e18',2.780,yaw=-40,z=.010,paint=M('madder','ochre','hair'));put(s,'e19',3.055,yaw=-34,z=.014,paint=M('white','red','fair'))
@block('pf-e4',3.45,seed=304,ppm=1000)
def _(s):   # four heroes, then Hermes, Dionysos, Demeter, Ares
    if elsewhere(s,'iv'):
        put(s,'e20',.160,yaw=46,z=.010,paint=M('white','red','grey'));put(s,'e21',.445,yaw=-34,z=.012,paint=M('ochre','madder','fair'));put(s,'e22',.730,yaw=30,z=.012,paint=M('white','green','hair'));put(s,'e23',1.005,yaw=-54,z=.006,paint=M('madder','ochre','hair'));return
    put(s,'e20',.195,yaw=46,z=.010,paint=M('white','red','grey'));put(s,'e21',.550,yaw=-34,z=.012,paint=M('ochre','madder','fair'));put(s,'e22',.885,yaw=30,z=.012,paint=M('white','green','hair'));put(s,'e23',1.215,yaw=-54,z=.006,paint=M('madder','ochre','hair'))
    put(s,on('e26',seat(.50)),2.680,yaw=-46,z=.006,paint=ink('white','madder','hair','rose'));put(s,on('e27',seat(.50)),3.250,yaw=-64,z=.012,paint=M('ochre','red','hair',cushion=dict(c='green')))
    put(s,on('e25',seat(.50)),2.095,yaw=20,z=.012,paint=M('green','red','fair'));put(s,on('e24',seat(.50,c='green')),1.800,yaw=-62,z=.022,paint=M('red','ochre','hair'))
@block('pf-e6',4.43,seed=306,ppm=1000)
def _(s):   # Poseidon, Apollo, Artemis, Aphrodite with Eros, then six heroes
    put(s,'e45',3.060,yaw=34,z=.006,paint=M('white','red','grey'));put(s,'e44',2.790,yaw=44,z=.012,paint=M('green','ochre','fair'));put(s,'e43',2.475,yaw=52,z=.010,paint=M('ochre','red','hair'));put(s,'e46',3.350,yaw=-46,z=.012,paint=M('madder','ochre','hair'))
    put(s,'e47',3.835,yaw=-50,z=.010,paint=M('white','green','hair'));put(s,'e48',4.200,yaw=48,z=.010,paint=M('rose','red','fair'))
    if elsewhere(s,'vi'):return
    put(s,on('e38',seat(.50,c='green')),.185,yaw=62,z=.008,paint=M('rose','red','hair','gold'));put(s,on('e39',seat(.50)),.585,yaw=46,z=.016,paint=M('white','red','fair'));put(s,on('e40',seat(.50)),1.055,yaw=60,z=.022,paint=ink('white','ochre','fair','ochre'))
    put(s,'e42',1.925,.855,yaw=38,z=.010,paint=ink('madder','ochre','fair','madder',None,MAN));put(s,on('e41',seat(.50,c='green',d=.12)),1.445,yaw=42,z=.030,paint=ink('white','red','hair','rose'))
@block('pf-e7',2.09,seed=307)
def _(s):
    put(s,'e50',.420,yaw=-52,z=.005,paint=W('ochre','red','hair','white'));put(s,'e49',.140,yaw=50,z=.012,paint=M('white','red','grey'));put(s,'e51',.605,yaw=-56,z=.012,paint=W('white','madder','fair','rose'))
    put(s,'e52',.880,yaw=34,z=.011,paint=M('green','ochre','hair'));put(s,'e53',1.190,yaw=-50,z=.005,paint=W('white','green','fair','madder'));put(s,'e54',1.365,yaw=-58,z=.012,paint=W('rose','red','hair','cream'))
    put(s,'e55',1.660,yaw=-60,z=.008,paint=W('white','ochre','fair','green'));put(s,'e56',1.930,yaw=36,z=.010,paint=W('cream','madder','hair','ochre'))
@block('pf-e8',1.60,seed=308)
def _(s):
    put(s,things(censer),.118,yaw=0,z=.012,scale=.60);put(s,'e57',.345,yaw=-58,z=.010,paint=W('white','red','hair','madder'))
    for n,x,yw,z,p in((58,.615,-54,.012,W('white','green','fair','ochre')),(59,.885,-62,.008,W('rose','red','hair','white')),(60,1.175,-56,.012,W('white','madder','fair','green')),(61,1.455,-60,.007,W('cream','red','hair','rose'))):put(s,f'e{n}',x,yaw=yw,z=z,paint=p)
@block('pf-e9',.70,seed=309)
def _(s):put(s,'e62',.165,yaw=-60,z=.008,paint=W('ochre','red','fair','white'));put(s,'e63',.495,yaw=-54,z=.012,paint=W('white','madder','hair'))
