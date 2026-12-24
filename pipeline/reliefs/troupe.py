"""The people, animals and things that appear on the reliefs. Recipes only: bodies, cloth and heads come from people.py.
A recipe is fig(...): how the arms and legs go, what is worn, whose head, what the hands hold."""
import json,numpy as np
import people as P,shapes as S,dress as D,body as B
V=lambda *a:np.array(a,float);unit=B.unit
# The right arm; the left is its mirror image. Metres for somebody 1.7 tall who looks along +z, own left is +x.
ARM=dict(
 down=dict(hand=(-.27,.80,.07),fingers=(0,-1,.18),palm=(1,0,0)),
 pray=dict(hand=(-.15,1.37,.38),fingers=(.1,.95,.25),palm=(.6,-.1,.7),elbow=(-.5,-.8,0),grip='flat'),
 pray_low=dict(hand=(-.20,1.20,.42),fingers=(.0,.75,.6),palm=(.75,.35,.2),elbow=(-.5,-.8,0),grip='relaxed'),
 offer=dict(hand=(-.14,1.07,.42),fingers=(.1,.1,1),palm=(0,1,0),grip='cup'),
 give=dict(hand=(-.08,1.20,.46),fingers=(.1,.3,1),palm=(.4,.9,0),grip='pinch'),
 shake=dict(hand=(-.05,1.10,.50),fingers=(.05,.02,1),palm=(1,0,0),grip='relaxed',elbow=(-.4,-1,0)),
 staff=dict(hand=(-.36,1.42,.24),grip='rod',elbow=(-.7,-.5,-.2),fingers=(.2,.5,.8),palm=(.9,0,.2)),
 staff_low=dict(hand=(-.32,1.08,.28),grip='rod',elbow=(-.6,-.8,-.3),fingers=(.2,.2,.9),palm=(.9,0,.1)),
 carry=dict(hand=(-.29,.86,.12),grip='rod',fingers=(.1,-.9,.4),palm=(1,0,0)),
 chin=dict(hand=(-.05,1.44,.18),fingers=(.35,.9,-.1),palm=(.2,.1,-1),grip='relaxed',elbow=(-.5,-.9,.3)),
 veil=dict(hand=(-.25,1.47,.17),grip='pinch',fingers=(.2,.95,-.1),palm=(.7,0,-.7),elbow=(-.8,-.6,.1)),
 breast=dict(hand=(.03,1.21,.19),fingers=(1,.15,.1),palm=(0,0,-1),grip='fist',elbow=(-.8,-.7,.1)),
 belly=dict(hand=(.00,1.02,.24),fingers=(1,.05,.3),palm=(0,.2,-1),grip='cup',elbow=(-.8,-.6,0)),
 hip=dict(hand=(-.20,1.00,-.02),fingers=(.5,-.6,-.5),palm=(.6,0,.6),grip='relaxed',elbow=(-1,-.1,-.4)),
 high=dict(hand=(-.30,1.68,.20),grip='rod',elbow=(-.9,-.3,0),fingers=(.2,.5,.8),palm=(.9,0,.3)),
 crown=dict(hand=(-.07,1.50,.47),grip='pinch',fingers=(.2,-.2,1),palm=(.5,-.8,0),elbow=(-.8,-.4,0)),
 strike=dict(hand=(-.36,1.62,-.16),grip='rod',elbow=(-1,.1,-.4),fingers=(.1,.3,.9),palm=(.6,-.3,-.2)),
 thrust=dict(hand=(-.30,1.02,-.10),grip='rod',elbow=(-.6,.1,-1),fingers=(.1,-.3,.9),palm=(.9,0,.1)),
 shield=dict(hand=(-.14,1.18,.33),grip='fist',elbow=(-.9,-.5,.1),fingers=(.8,.1,.5),palm=(0,0,-1)),
 box=dict(hand=(-.14,1.06,.36),grip='cup',fingers=(.3,.1,1),palm=(.35,.95,0),elbow=(-.6,-.8,0)),
 oar=dict(hand=(-.12,1.02,.44),grip='rod',fingers=(.1,.1,1),palm=(0,-1,.2),elbow=(-.8,-.2,-.2)),
 up=dict(hand=(-.33,1.78,.14),fingers=(-.1,1,.1),palm=(.5,0,.8),grip='relaxed',elbow=(-.9,0,0)),
 back=dict(hand=(-.40,.98,-.30),fingers=(-.2,-.6,-.6),palm=(.5,0,.5),grip='rod',elbow=(-.8,0,-.8)),
 knee=dict(hand=(-.13,.72,.40),fingers=(.1,-.3,1),palm=(.1,-1,0),grip='relaxed'),
 lap=dict(hand=(-.07,.76,.27),fingers=(.6,-.1,.8),palm=(0,-1,0),grip='relaxed'),
 seat_offer=dict(hand=(-.12,.98,.44),fingers=(0,.1,1),palm=(0,1,0),grip='cup'),
 seat_staff=dict(hand=(-.30,1.35,.22),grip='rod',elbow=(-.7,-.5,-.2),fingers=(.2,.5,.8),palm=(.9,0,.2)),
 seat_shake=dict(hand=(-.05,1.02,.52),fingers=(.05,.05,1),palm=(1,0,0),grip='relaxed'),
 seat_pinch=dict(hand=(-.05,1.05,.38),grip='pinch',fingers=(.3,.3,.9),palm=(.8,-.3,0)),
 seat_chin=dict(hand=(-.06,1.18,.24),fingers=(.3,.9,-.2),palm=(.1,.1,-1),grip='relaxed',elbow=(-.4,-1,.6)),
 seat_veil=dict(hand=(-.23,1.22,.20),grip='pinch',fingers=(.2,.95,-.1),palm=(.7,0,-.7),elbow=(-.8,-.7,.2)))
LEG=dict(
 L=dict(hips=(.035,None,0),pelvis=(0,-4,0),spine=(0,5,0),legL=dict(foot=(.10,0,.02),yaw=8),legR=dict(foot=(-.14,0,-.12),yaw=-14,pitch=20)),
 R=dict(hips=(-.035,None,0),pelvis=(0,4,0),spine=(0,-5,0),legL=dict(foot=(.13,0,.04),yaw=16,pitch=14,knee=(.1,0,1)),legR=dict(foot=(-.09,0,.0),yaw=-6)),
 plain=dict(hips=(0,None,0),legL=dict(foot=(.09,0,.02),yaw=9),legR=dict(foot=(-.09,0,-.03),yaw=-9)),
 walk=dict(hips=(0,None,.02),legL=dict(foot=(.09,0,.27),yaw=4),legR=dict(foot=(-.09,0,-.27),yaw=-8,pitch=30)),
 stride=dict(hips=(0,None,.04),pelvis=(6,0,0),legL=dict(foot=(.10,0,.42),yaw=6),legR=dict(foot=(-.10,0,-.42),yaw=-12,pitch=32)),
 lunge=dict(hips=(0,.80,.06),pelvis=(10,0,0),legL=dict(foot=(.12,0,.46),yaw=10),legR=dict(foot=(-.12,0,-.48),yaw=-24,pitch=22)),
 sit=dict(hips=(0,.60,0),pelvis=(-8,0,0),spine=(8,0,0),legL=dict(foot=(.12,0,.42)),legR=dict(foot=(-.12,0,.30),pitch=18)),
 sit_low=dict(hips=(0,.54,0),pelvis=(-6,0,0),spine=(8,0,0),legL=dict(foot=(.11,0,.42)),legR=dict(foot=(-.11,0,.33),pitch=10)))
def flip(k):
    k=dict(k)
    for n in('hand','elbow','fingers','palm'):
        if n in k:k[n]=(-k[n][0],*k[n][1:])
    return k
def arm(a,g):
    if isinstance(a,str):k=ARM[a];return flip(k) if g=='L' else dict(k)
    if isinstance(a,tuple):k=flip(ARM[a[0]]) if g=='L' else dict(ARM[a[0]]);k.update(a[1]);return k   # with changes, given for that very arm
    return dict(a)
on_arm=lambda g='L',f=.55:lambda s:s.f.at['wrist.'+g]*f+s.f.at['lowerarm01.'+g]*(1-f)+[0,.055,0]
on_shoulder=lambda g='L':lambda s:D.shoulder(s.d,g,.6)+[0,.012,.03]
END=('end',dict(at=on_arm(),along=(.9,0,.45),face=(.5,0,.9)));END_S=('end',dict(at=on_shoulder(),along=(1,0,.1),face=(0,0,1),length=(.55,.35)));END_B=('end',dict(at=on_shoulder(),along=(1,0,-.1),face=(0,0,-1),length=(.75,.5)))
DRESS=dict(
 himation=[('himation',{}),END],himation_back=[('himation',{}),END_B],himation_low=[('himation',dict(hem=.12,width=2.1)),END],himation_only=[('himation',{})],
 mantle=[('tunic',dict(hem=.30)),('himation',dict(hem=.16,width=2.05)),END],
 hips=[('himation',dict(style='hips',hem=.10,apron=.34))],
 woman=[('chiton',{}),('himation',dict(style='woman',hem=.20,width=2.0)),END],
 woman_peplos=[('peplos',dict(belt=True)),('himation',dict(style='woman',hem=.26,width=1.95)),END],
 peplos=[('peplos',{})],peplos_open=[('peplos',dict(belt=False,overfold=.62))],peplos_long=[('peplos',dict(overfold=.55,width=2.5,flutes=34))],peplos_short=[('peplos',dict(overfold=.26,blouse=.09))],
 chiton=[('chiton',{})],
 tunic=[('tunic',{})],tunic_work=[('tunic',dict(width=1.6,blouse=.09))],rider=[('tunic',{}),('chlamys',{})],chlamys=[('chlamys',{})],driver=[('peplos',dict(overfold=0,width=2.0,flutes=34,hem=.08,out=.8))],huntress=[('tunic',dict(width=2.0,flutes=30,overfold=.24))],
 lap=[('lap',{}),END_S],lap_only=[('lap',{})],lap_woman=[('chiton',{}),('lap',{})],lap_peplos=[('peplos',dict(overfold=.36)),('lap',{})])
def fig(sex='m',head='citizen',R='down',L='down',legs='L',dress='himation',seed=1,neck=(4,0,0),chest=(3,0,0),body=None,hold=(),scale_head=.90,also=None,**pose):
    b=dict(sex='male',muscle=.6,weight=.5,height=.5) if sex=='m' else dict(sex='female',muscle=.5,weight=.55,height=.55);b.update(body or {})
    k=dict(legs) if isinstance(legs,dict) else dict(LEG[legs]);aR,aL=arm(R,'R'),arm(L,'L');small=np.interp(b.get('age',.5),[.1875,.5],[.755,1.])
    if small<.99:[a.update(hand=tuple(np.array(a['hand'],float)*small)) for a in(aR,aL)]
    k.update(neck=neck,chest=chest,armR=aR,armL=aL);k.update(pose)
    p=P.Person(b,k,DRESS[dress] if isinstance(dress,str) else dress,head,seed,scale_head)
    for h in hold:globals()['hold_'+h[0]](p,*h[1:])
    if also:also(p)
    return p.parts
# --- what hands hold ---------------------------------------------------------------------------------------
def hold_staff(p,g='L',up=.52,down=None,mat='wood',r=.013,lean=(0,0,0)):
    h,_,_=p.hand(g);a=h-V(*lean)*h[1];a[1]=0 if down is None else h[1]-down;p.add(S.rod(a,h+unit(h-a)*up,r,r*.95),mat)
def hold_sceptre(p,g='L',up=.62):
    h,_,_=p.hand(g);p.add(S.rod(h-[0,h[1],0],h+[0,up,0],.011),'gold');t=h+[0,up,0];p.add(S.join(S.ball(t+[0,.03,0],(.016,.030,.016)),S.ball(t,(.022,.009,.022)),*[S.ball(t+V(np.cos(a)*.018,.028,np.sin(a)*.018),(.010,.024,.010)) for a in np.arange(6)*np.pi/3]),'gold')
def hold_spear(p,g='R',up=.85,down=None,dir=None):
    h,_,_=p.hand(g);d=unit(V(*dir)) if dir is not None else V(0,1,0);dn=(h[1]/max(d[1],1e-3) if down is None else down);t=h+d*up;p.add(S.rod(h-d*dn,t,.010),'wood');p.add(S.sweep(np.linspace(t-d*.01,t+d*.19,9),[.010,.020,.026,.024,.019,.013,.007,.002],10,.35),'bronze')
def hold_phiale(p,g='R',up=.012):h,_,_=p.hand(g);p.add(S.phiale(h+[0,up,.02]),'bronze')
def hold_torch(p,g='R',up=.50,down=.35,dir=(0,1,.12)):
    h,_,_=p.hand(g);d=unit(V(*dir));e=h+d*up;p.add(S.join(*[S.rod(h-d*down+V(np.cos(a)*.008,0,np.sin(a)*.008),e+V(np.cos(a+.5)*.017,0,np.sin(a+.5)*.017),.009) for a in np.arange(6)*np.pi/3]),'wood');[p.add(S.lathe([(.020,-.006),(.026,0),(.020,.006)],h+d*y,d,20),'red') for y in(-.2,.14,.34)]
    f=[S.sweep(S.curve([e,e+V(x*.6,.05,z),e+V(x,.10,z*.6),e+V(x*.3-.01,.17+q,0)],16),[.020,.026,.018,.003],10) for x,z,q in((.018,0,.02),(-.016,.012,0),(.0,-.016,-.03))];p.add(S.join(*f),'flame',c='cinnabar')
def hold_wreath(p,g='R',r=.085,out=(0,0,1)):
    h,_,_=p.hand(g);c=h+V(0,-r*.2,0)+unit(V(*out))*r*.6;leaves(p,c,r,normal=(1,0,0))
def leaves(p,c,r,normal=(1,0,0),n=26,open_=0.):
    M=S.basis(normal);a=np.linspace(open_,2*np.pi-open_,n,endpoint=open_>0);q=np.array([c+M[:,0]*np.sin(x)*r+M[:,2]*np.cos(x)*r for x in a]);o=[S.sweep(np.vstack([q,q[:1]]) if not open_ else q,.006,8)]
    for i,x in enumerate(a):
        t=unit(M[:,0]*np.cos(x)-M[:,2]*np.sin(x));rad=unit(q[i]-c)
        for s in(-1,1):o.append(S.sweep(np.linspace(q[i],q[i]+(t*.8+rad*s*.7)*r*.42,6),[.002,.013*r/.085,.010*r/.085,.001],8,.35))
    p.add(S.join(*o),'leaf')
def hold_box(p,g='L',size=(.10,.055,.075)):
    a,_,_=p.hand('L');b,_,_=p.hand('R');c=(a+b)/2 if g=='LR' else (a if g=='L' else b)+V(0,.03,.04);h=V(*size);p.add(S.box(c+[0,h[1],0],h),'wood');p.add(S.box(c+[0,h[1]*2+.008,-.0],(h[0]*1.04,.008,h[2]*1.04)),'wood');[p.add(S.box(c+[x*h[0]*.8,h[1]*.95,h[2]],(.010,h[1]*.9,.006)),'gold') for x in(-1,1)]
def hold_mirror(p,g='L'):
    h,_,_=p.hand(g);d=unit(V(0,1,.12));p.add(S.rod(h-d*.05,h+d*.10,.009),'bronze');p.add(S.lathe([(1e-4,.006),(.070,.006),(.078,.010),(.080,.0),(.078,-.010),(.070,-.006),(1e-4,-.006)],h+d*.18,(.25,.1,1),40),'bronze')
def hold_strigil(p,g='L'):h,_,_=p.hand(g);p.add(S.sweep(S.curve([h+V(0,.05,-.02),h,h+V(0,-.07,.02),h+V(0,-.14,.06),h+V(0,-.17,.13)],24),[.011,.011,.012,.016,.014,.006],10,.35),'bronze')
def hold_flask(p,g='L',drop=.10):h,_,_=p.hand(g);c=h-V(0,drop,0);p.add(S.join(S.lathe([(1e-3,-.034),(.024,-.028),(.035,0),(.026,.026),(.010,.036),(.012,.044),(.022,.048),(.020,.053),(1e-3,.053)],c,n=24),S.rod(c+[.01,.04,0],h+[.008,0,0],.003),S.rod(c+[-.01,.04,0],h+[-.008,0,0],.003)),'terracotta')
def hold_jug(p,g='R',tilt=0.):
    h,_,_=p.hand(g);u=B.turn([1,0,0],tilt)@V(0,1,0);c=h-u*.09+V(0,0,.055);p.add(S.join(S.lathe([(1e-3,-.06),(.034,-.06),(.032,-.052),(.052,-.02),(.060,.02),(.050,.055),(.026,.085),(.024,.11),(.036,.13),(.031,.132),(1e-3,.10)],c,u,30),S.sweep(S.curve([c+u*.125+V(0,0,-.03),c+u*.13+V(0,0,-.075),c+u*.03+V(0,0,-.075),c+u*.02+V(0,0,-.055)],16),.007,8)),'bronze')
def hold_kantharos(p,g='R'):
    h,_,_=p.hand(g);c=h+[0,.0,.02];p.add(S.join(S.lathe([(1e-3,-.05),(.036,-.05),(.034,-.043),(.010,-.035),(.009,-.005),(.040,.006),(.046,.03),(.058,.095),(.054,.095),(.040,.03),(1e-3,.02)],c,n=30),*[S.sweep(S.curve([c+[x*.055,.09,0],c+[x*.092,.13,0],c+[x*.094,.06,0],c+[x*.042,.012,0]],20),.005,8) for x in(-1,1)]),'bronze')
def hold_lyre(p,g='L',lean=(0,0,0)):
    h,_,_=p.hand(g);c=h+V(0,.02,.05);o=[S.ball(c-[0,.06,0],(.085,.095,.045)),S.rod(c+[-.12,.30,0],c+[.12,.30,0],.009)]
    for x in(-1,1):o.append(S.sweep(S.curve([c+[x*.055,-.0,0],c+[x*.125,.10,.01],c+[x*.105,.22,.0],c+[x*.070,.33,-.02]],18),[.013,.011,.009,.007],10))
    p.add(S.join(*o),'wood');p.add(S.join(*[S.rod(c+[x*.010,-.07,.046],c+[x*.014,.30,.008],.0022,n=6) for x in range(-3,4)]),'white',c='cream')
def hold_club(p,g='R',up=.0,dir=(0,-1,0)):
    h,_,_=p.hand(g);d=unit(V(*dir));q=np.linspace(h-d*.08,h+d*.74,24);r=np.interp(np.linspace(0,1,24),[0,.1,.5,.85,1],[.017,.018,.030,.045,.030])*(1+.10*np.sin(np.arange(24)*2.4));p.add(S.sweep(q,r,14),'wood');p.add(S.join(*[S.ball(h+d*(.18+.09*i)+V(np.cos(i*2.4)*.03,0,np.sin(i*2.4)*.03)*(.7+.1*i),.013,8) for i in range(6)]),'wood')
def hold_herald(p,g='L'):
    h,_,_=p.hand(g);t=h+[0,.24,0];o=[S.rod(h-[0,.16,0],t,.008)];o+=[S.sweep(np.array([t+[np.sin(a)*.040,.040-np.cos(a)*.040,0] for a in np.linspace(0,2*np.pi,24)]),.006,8)];o+=[S.sweep(np.array([t+[np.sin(a)*.036,.118-np.cos(a)*.036,0] for a in np.linspace(-2.4,2.4,22)]),.006,8)];p.add(S.join(*o),'bronze')
def hold_tambourine(p,g='L'):h,_,_=p.hand(g);p.add(S.lathe([(1e-4,.012),(.15,.012),(.165,.018),(.170,0),(.165,-.018),(.15,-.012),(1e-4,-.012)],h+[0,.10,.03],(.15,0,1),44),'linen')
def hold_thyrsos(p,g='L',up=.60,down=None):
    h,_,_=p.hand(g);t=h+[0,up,0];p.add(S.rod(h-[0,h[1] if down is None else down,0],t,.010),'wood');p.add(S.join(S.ball(t+[0,.03,0],(.036,.058,.036),16),*[S.ball(t+V(np.cos(i*2.4)*.030,.03+.05*np.cos(i*.45),np.sin(i*2.4)*.030),(.014,.010,.014),8) for i in range(16)]),'leaf')
def hold_bow(p,g='L'):h,_,_=p.hand(g);p.add(S.sweep(S.curve([h+[0,.46,-.04],h+[0,.38,.04],h+[0,.18,.055],h,h+[0,-.18,.055],h+[0,-.38,.04],h+[0,-.46,-.04]],40),[.005,.010,.013,.012,.013,.010,.005],10),'wood')
def hold_oar(p,g='R',dir=(.0,-.35,1),length=1.9):h,_,_=p.hand(g);d=unit(V(*dir));p.add(S.rod(h-d*.12,h+d*length,.016),'wood')
def hold_bird(p,g='L',scale=.9,yaw=0,name='pigeon_perched',up=.02):
    h,_,_=p.hand(g);animal(p,name,h+V(0,up,.03),scale,yaw,'bird')
def animal(p,name,at,scale=1.,yaw=0,mat='dog',pitch=0):
    R=B.turn([0,1,0],yaw)@B.turn([1,0,0],pitch);b=S.beast(name)
    for v,t in b:p.add(((v@R.T)*scale+np.asarray(at,float),t),mat)
def hold_shield(p,g='L',R_=.42,out=None,device=None):
    a=p.f.at;w,e=a['wrist.'+g],a['lowerarm01.'+g];c=(w+e)/2;d=unit(V(*out)) if out is not None else unit((c-a['spine02'])*[1,0,1]);k=max(.075,float((p.hand(g)[0]-c)@d)+.055);v,t=S.shield(c+d*k,d,R_);M=S.basis(d);p.parts.append(P.part(v,t,'shield',(v-c)@M[:,[0,2]]/R_*[1,-1],0.,device=device))
def hold_child(p,g='L'):swaddled(p,p.hand(g)[0]+V(.0,.07,-.02),(.75,.30,.1))
def swaddled(p,c,axis=(1,.2,0),mat='cloth1'):
    M=S.basis(axis);v,t=S.lathe([(1e-3,-.27),(.040,-.265),(.060,-.22),(.075,-.10),(.092,.04),(.095,.10),(.070,.155),(.05,.17),(1e-3,.17)],c,axis,28);p.add((v,t),mat);v,t=P.head('short');s=.155;a=M[:,1];f=unit(V(0,.35,1)-a*(a@V(0,.35,1)));R=np.array([np.cross(a,f),a,f]).T;p.parts.append(P.part(np.asarray(c)+a*.245+(v*s)@R.T,t,'head',None,.0,head='short',canon=v.astype(np.float32)))
# --- on the head -----------------------------------------------------------------------------------------------
def _hat(p,prof,mat,lift=.0,tip=0.,n=40):
    R=p.headR@B.turn([1,0,0],tip);H=p.headH;v,t=S.lathe(np.array(prof)*H,(0,0,0),(0,1,0),n);p.add((p.headC+p.headR@V(0,lift*H,-.03*H)+v@R.T,t),mat)
def hat_polos(p,h=.34):_hat(p,[(1e-3,.0),(.37,.0),(.38,.03),(.42,h),(.40,h+.02),(1e-3,h-.02)],'gold',.33,-8)
def hat_pilos(p):_hat(p,[(.47,-.02),(.49,.0),(.47,.03),(.40,.18),(.27,.38),(.12,.52),(1e-3,.58)],'bronze',.17,-6)
def hat_petasos(p,back=False):
    if back:_hat(p,[(1e-3,.10),(.22,.09),(.34,.02),(.62,-.03),(.63,-.05),(.36,-.02),(1e-3,-.02)],'leather',-.40,-78)
    else:_hat(p,[(1e-3,.30),(.24,.27),(.40,.10),(.46,.02),(.84,-.04),(.85,-.06),(.45,-.03)],'leather',.26,-6)
def hat_thracian(p):
    R=p.headR;H=p.headH;q=[p.headC+R@(V(*x)*H) for x in((0,.10,-.05),(0,.34,-.06),(0,.56,-.06),(0,.70,.02),(0,.72,.16))];p.add(S.sweep(S.curve(q,24),np.array([.50,.47,.34,.19,.07])*H,28),'leather')
def hat_basket(p):
    _hat(p,[(1e-3,0),(.34,.0),(.40,.10),(.62,.42),(.60,.44),(.36,.12),(1e-3,.05)],'wicker',.36,-4)
def hat_crest(p,h=.30):
    R=p.headR;H=p.headH;a=np.linspace(-.35,2.5,26);o=[]
    for r,w in((.66,.055),(.66+h,.035)):o.append(np.array([p.headC+R@(V(0,.12+np.cos(x)*r,-np.sin(x)*r*.95+.05)*H) for x in a]))
    v=[];
    for i in range(len(a)):
        for s,q in((-1,0),(1,0),(1,1),(-1,1)):v.append(o[q][i]+R@V(s*(.05 if q==0 else .03)*H,0,0))
    n=len(a);t=S._skin(n,4);p.add((np.array(v),t[:,::-1]),'mane',c='cinnabar')
hat_wreath=lambda p:(lambda H:[p.add(S.join(*[S.sweep(np.linspace(q,q+d*H*.20,6),[.002,.040*H,.034*H,.002],8,.4) for a in np.linspace(-2.6,2.6,24) for s in(-1,1) for q,d in[(p.headC+p.headR@(V(np.sin(a)*.44,.235+.07*np.cos(a),np.cos(a)*.47-.04)*H),p.headR@unit(V(np.cos(a)*np.sign(-a or 1)*.8,.5*s+.1,-np.sin(a)*np.sign(-a or 1)*.8)+V(np.sin(a),0,np.cos(a))*.35))]]),'leaf')])(p.headH)
hat=lambda name,**k:lambda p:globals()['hat_'+name](p,**k)
both=lambda *f:lambda p:[g(p) for g in f]
def skin_of_lion(p,g='L'):
    """The lion's skin over the arm, paws and mane hanging down."""
    a=p.f.at;w,e=a['wrist.'+g],a['lowerarm01.'+g];q=w*.45+e*.55;ax=unit((w-e)*[1,.3,1]);out=unit(np.cross(ax,V(0,1,0)));out=out if out[2]>=0 else -out;U,VV=np.meshgrid(np.linspace(-1,1,41),np.linspace(0,1,30));o=[]
    for sd,ln in((1,.66),(-1,.52)):   # one half before the arm, one behind
        half=.135*(1-.18*VV)+.028*np.sin(VV*9+U*2)*VV+.02*(abs(U)>.8)*np.sin(VV*21);z=.052+.017*np.cos(U*8+VV*3.5)*(.35+VV)+.02*np.sin(VV*2.6);ends=ln*(1-.20*np.cos(U*np.pi*1.5)**2)
        for lay in(0,-.012):P_=q+(U*half)[...,None]*ax+(sd*(z+lay)*np.minimum(1,VV*7+.25))[...,None]*out+(.052*np.exp(-VV*9)-VV*ends)[...,None]*V(0,1,0);o.append((P_.reshape(-1,3),S._skin(30,41,False,False)[:,::(1 if (lay==0)==(sd>0) else -1)]))
        for x in(-.80,.80):
            c=q+ax*x*.115+out*sd*.075-V(0,ln*.84,0);o.append(S.sweep(S.curve([c,c-V(0,.09,0)+ax*x*.02,c-V(0,.17,0)+ax*x*.03,c-V(0,.20,-.02)+ax*x*.03],14),[.034,.024,.021,.026],12,.6));o.append(S.ball(c-V(0,.205,-.02)+ax*x*.03,(.030,.022,.034),14))
    p.add(S.join(*o),'pelt',.004,c='ochre');m=q+out*.10-V(0,.60,0)
    p.add(S.join(S.ball(m,(.066,.072,.058),22),S.ball(m+out*.050-V(0,.022,0),(.040,.034,.036),18),*[S.ball(m+ax*x*.052+V(0,.055,0)+out*.01,(.020,.022,.012),10) for x in(-1,1)],*[S.sweep(S.curve([m+ax*np.cos(b)*.050+V(0,np.sin(b)*.052,0),m+ax*np.cos(b)*.090+V(0,np.sin(b)*.086-.01,0)-out*.01,m+ax*np.cos(b+.25)*.118+V(0,np.sin(b+.25)*.105-.03,0)-out*.02],8),[.024,.020,.004],9,.7) for b in np.linspace(0,2*np.pi,17)[:-1]]),'pelt',.006,c='chestnut')
def wings(p,up=.55,spread=.62,c='blue',back=.09,aft=-.34):
    """Two wings: small scales on the arm of the wing, then two rows of quills (Nike, Boreads, sirens)."""
    fr=p.f.R['spine01'];o=p.f.at['spine01']
    for s in(-1,1):
        r=o+fr@V(s*.07,.04,-back);ax=unit(fr@V(s*spread,up,aft));dn=unit(fr@V(s*.30,-1,-.12));arm=S.curve([r,r+ax*.16+V(0,.05,0),r+ax*.34+V(0,.03,0),r+ax*.46-V(0,.03,0)],24);nrm=unit(np.cross(ax,dn));nrm=nrm if nrm[2]>0 else -nrm
        for row,(n,l0,l1,wd,col,off) in enumerate(((11,.62,.80,.034,c,0.),(12,.36,.44,.028,'red',.012),(13,.19,.22,.022,'ochre',.022))):
            for i in range(n):
                k=i/(n-1);a=arm[int(k*23)];d=unit(dn*(1-.62*k**1.6)+ax*(.10+.72*k**1.6));l=(l0+(l1-l0)*k)*(1 if row else (.72+.28*np.sin(np.pi*min(1,k*1.05+.25))));q=S.curve([a,a+d*l*.35+nrm*.010,a+d*l*.75+nrm*.006,a+d*l],12);p.add(S.sweep(q,wd*np.interp(np.linspace(0,1,12),[0,.15,.7,.92,1],[.45,.85,1,.72,.08]),10,.22,up=nrm),'plume',off+.004*(i%2),c=col)
        p.add(S.sweep(arm,[.030,.034,.028,.012],12,.7),'plume',.03,c='ochre')
def horns(p,kind='goat'):
    """Pan's little horns or the river god's bull's horns, with the ears of the beast."""
    R=p.headR;s=p.headH
    for x in(-1,1):
        q=[(x*.15,.30,.26),(x*.20,.48,.24),(x*.21,.66,.14),(x*.17,.80,.00)] if kind=='goat' else [(x*.20,.30,.22),(x*.42,.40,.26),(x*.56,.56,.30),(x*.52,.74,.34)];p.add(S.sweep(S.curve([p.hp(*c) for c in q],16),np.array([.055,.050,.036,.006] if kind=='goat' else [.075,.070,.045,.008])*s,10),'horn',c='cream')
        e=[(x*.36,.10,.02),(x*.52,.16,.04),(x*.64,.12,.05),(x*.72,.02,.04)];p.add(S.sweep(S.curve([p.hp(*c) for c in e],12),np.array([.03,.075,.06,.006])*s,9,.4),'pelt',c='man')
def aegis(p):
    """Athena's scaly collar with the gorgon's head."""
    d=p.d;f=p.f;a=f.at;fr=f.R['spine01'];ch=a['spine01'];nu,nv=72,14;loop=[]
    top=[D.shoulder(d,'L',.30),ch+fr@V(.05,.13,.10),ch+fr@V(-.05,.13,.10),D.shoulder(d,'R',.30),ch+fr@V(-.06,.15,-.12),ch+fr@V(.06,.15,-.12)];q,_=D.spline(np.array(top),nu);c=q.mean(0);u=(q-c)*[1,0,1];u/=np.linalg.norm(u,axis=1,keepdims=True);v=[]
    tr=d.v[d.points('')];pts=np.vstack([tr]+[x.p.reshape(-1,3) for y in p.sheets.values() for x in y]);from scipy.spatial import cKDTree;pts=pts[cKDTree(tr).query(pts)[0]<.045];pts=pts[(pts[:,1]>ch[1]-.14)&(pts[:,1]<ch[1]+.2)&(abs(pts[:,0]-ch[0])<.24)]
    for j in range(nv):
        t=j/(nv-1);y=q[:,1]-t*(.17+.05*np.cos(np.arange(nu)/nu*4*np.pi));r=np.linalg.norm((q-c)*[1,0,1],axis=1)*(1-t)+t*.0;o=[]
        for i in range(nu):
            s=(pts-np.array([c[0],y[i],c[2]]));k=(abs(s[:,1])<.03)&((s@u[i])>0);s2=s[k];l=np.linalg.norm(s2-np.outer(s2@u[i],u[i]),axis=1)<.035;R0=(s2@u[i])[l].max()+.014 if l.any() else r[i];o.append(max(R0,r[i]*.9))
        o=np.convolve(np.r_[o[-3:],o,o[:3]],np.ones(7)/7,'valid')[:nu];v.append(np.column_stack([c[0]+u[:,0]*o,y,c[2]+u[:,2]*o]))
    p.add((np.concatenate(v),S._skin(nv,nu,True,False)),'scales',.03,c='green');e=np.array(v[-1]);p.add(S.join(*[S.sweep(S.curve([e[i],e[i]+u[i]*.03+[0,-.015,0],e[i]+u[i]*.035+[.012,-.045,0],e[i]+u[i]*.01+[.0,-.055,0]],12),[.006,.007,.005,.002],7) for i in range(0,nu,4)]),'snake',.03)
    m=v[7][nu//4] if False else v[8][int(np.argmin([(-(x-c)@(fr@V(0,0,1))) for x in v[8]]))];p.add(S.join(S.ball(m+[0,0,.012],(.045,.050,.022),20)),'gorgon',.032,c='gold')
# --- animals, seats, things on the ground ------------------------------------------------------------------------
class Things:
    """A bag of parts without a body."""
    def __init__(s):s.parts=[]
    def add(s,vt,mat,bias=0.,**k):s.parts.append(P.part(*vt,mat,None,bias,**k));return s
def things(f):t=Things();f(t);return t.parts
def beast(name,mat='dog',**k):return things(lambda t:animal(t,name,(0,0,0),mat=mat,**k))
def klismos(t,w=.24,d=.23,h=.46,z=-.10):
    """The light chair with curved legs and a leaning back (G. Richter, The Furniture of the Greeks, 1966, 33)."""
    for x in(-1,1):
        t.add(S.sweep(S.curve([(x*w,h,z+d),(x*w,h*.62,z+d*1.02),(x*w,h*.28,z+d*1.18),(x*w*1.02,0,z+d*1.62)],22),[.022,.024,.022,.017],12,.8),'wood');t.add(S.sweep(S.curve([(x*w,h,z-d),(x*w,h*.62,z-d*1.02),(x*w,h*.28,z-d*1.18),(x*w*1.02,0,z-d*1.62)],22),[.022,.024,.022,.017],12,.8),'wood');t.add(S.sweep(S.curve([(x*w,h-.02,z-d),(x*w,h+.20,z-d*1.12),(x*w,h+.42,z-d*1.42),(x*w*.96,h+.50,z-d*1.66)],22),[.020,.018,.016,.016],12,.8),'wood');t.add(S.box((x*w,h,z),(.018,.022,d+.02)),'wood')
    t.add(S.box((0,h,z+d),(w,.020,.016)),'wood');t.add(S.box((0,h,z-d),(w,.020,.016)),'wood');a=np.linspace(-1,1,17);v=[];
    for x in a:
        for y,o in((h+.42,0),(h+.56,-.03)):
            for q in(0,.018):v.append((x*w*1.12,y,z-d*(1.50+.22*(1-x*x))+o-q))
    v=np.array(v).reshape(17,4,3)[:,[0,1,3,2]].reshape(-1,3);t.add((v,S._skin(17,4)),'wood');cushion(t,w,d,h,z)
def cushion(t,w,d,h,z,mat='cushion',c='red'):q=np.array(S.box((0,0,0),(1,1,1),bevel=.4)[0]);t.add(S.ball((0,h+.030,z),(w*1.10,.040,d*1.12),28),mat,c=c)
def stool(t,w=.25,d=.21,h=.46,z=-.10):
    for x in(-1,1):
        for y in(-1,1):t.add(S.lathe([(.012,0),(.020,.02),(.014,.05),(.022,.16),(.030,h*.55),(.020,h*.70),(.026,h*.74),(.020,h*.78),(.022,h-.03),(.024,h)],(x*w,0,z+y*d),n=18),'wood')
    t.add(S.box((0,h,z),(w+.03,.022,d+.03)),'wood');cushion(t,w,d,h,z)
def throne(t,w=.29,d=.26,h=.54,z=-.10,back=1.12):
    for x in(-1,1):
        t.add(S.box((x*w,h/2,z+d),(.032,h/2,.030)),'wood');t.add(S.box((x*w,back/2,z-d),(.032,back/2,.030)),'wood');t.add(S.box((x*w,h+.25,z),(.026,.020,d)),'wood');t.add(S.box((x*w,h+.12,z+d-.02),(.018,.12,.018)),'wood');t.add(S.box((x*w,h*.45,z),(.012,.03,d)),'wood');t.add(S.ball((x*w,back+.035,z-d),.036,14),'gold')
        for y in(.35,.62):t.add(S.lathe([(1e-3,0),(.030,.0),(.030,.012),(1e-3,.012)],(x*(w+.030),h*y,z+d),(x,0,0),18),'gold')
    t.add(S.box((0,h-.02,z),(w,.028,d)),'wood');t.add(S.box((0,back-.14,z-d),(w,.13,.014)),'wood');cushion(t,w*.95,d,h,z)
def rock(t,w=.30,d=.26,h=.52,z=-.08,seed=1):
    """A boulder: a few lumps under one top; its breaks are cut when the slab is finished."""
    rng=np.random.default_rng(seed)
    for i in range(7):c=V(rng.uniform(-.55,.55)*w,h*rng.uniform(.25,.60),z+rng.uniform(-.5,.4)*d);r=V(w*rng.uniform(.5,.8),h*rng.uniform(.34,.48),d*rng.uniform(.6,.9));v,q=S.ball(c,r,44);v[:,1]=np.clip(v[:,1],0,h);t.add((v,q),'crag',c='stone')
def footstool(t,z=.42,w=.20,h=.09,d=.13):t.add(S.box((0,h,z),(w,.014,d)),'wood');[t.add(S.box((x*w*.8,h*.5,z+y*d*.75),(.018,h*.5,.018)),'wood') for x in(-1,1) for y in(-1,1)]
def altar(t,w=.24,h=.72,d=.20,fire=False):
    t.add(S.box((0,.045,0),(w*1.18,.045,d*1.18)),'stone');t.add(S.box((0,.12,0),(w*1.06,.03,d*1.06)),'stone');t.add(S.box((0,h/2+.06,0),(w,h/2-.06,d)),'stone');t.add(S.box((0,h-.02,0),(w*1.10,.03,d*1.10)),'stone');t.add(S.box((0,h+.03,0),(w*1.2,.03,d*1.2)),'stone')
    for x in(-1,1):t.add(S.lathe([(1e-3,-d*1.15),(.045,-d*1.15),(.045,d*1.15),(1e-3,d*1.15)],(x*w*1.05,h+.075,0),(0,0,1),24),'stone')
    if fire:t.add(S.join(*[S.sweep(S.curve([(x,h+.05,z),(x*.8+.01,h+.14,z),(x*.4-.01,h+.24+q,z*.4)],14),[.035,.030,.003],10) for x,z,q in((0,0,.06),(.06,.03,0),(-.06,-.02,.02))]),'flame',c='cinnabar')
    else:t.add(S.join(*[S.ball((x,h+.09,z),(.040,.030,.040),14) for x,z in((-.09,0),(0,.03),(.09,-.02),(.02,-.07))]),'food')
def table(t,w=.36,d=.18,h=.42,z=0):
    t.add(S.box((0,h,z),(w,.018,d)),'wood');[t.add(S.sweep(S.curve([(x*w*.9,h,z+y*d*.6),(x*w*.95,h*.6,z+y*d*.75),(x*w*.8,h*.25,z+y*d*.7),(x*w*.92,0,z+y*d*.8)],18),[.022,.020,.014,.020],10),'wood') for x,y in((-1,1),(1,1),(1,-1),(-1,-1))]
    t.add(S.join(*[S.lathe([(1e-3,0),(.05,0),(.01,.10),(1e-3,.10)],(x,h+.018,z+.02),n=18) for x in(-.22,-.06)],*[S.ball((x,h+.045,z+y),(.034,.028,.034),12) for x,y in((.08,.03),(.14,-.02),(.21,.04),(.27,0))]),'food')
def couch(t,w=1.02,d=.36,h=.52,z=0,x0=0):
    for x in(-1,1):t.add(S.box((x0+x*w,h*.60 if x>0 else h*.5,z+d),(.055,h*.60 if x>0 else h*.5,.035)),'wood');t.add(S.lathe([(1e-3,0),(.034,0),(.034,.012),(1e-3,.012)],(x0+x*w,h*.82,z+d+.035),(0,0,1),20),'gold');t.add(S.lathe([(1e-3,0),(.020,0),(.020,.012),(1e-3,.012)],(x0+x*w,h*.45,z+d+.035),(0,0,1),18),'gold')
    t.add(S.box((x0,h-.06,z+d-.01),(w,.045,.020)),'wood');t.add(S.box((x0,h-.0,z),(w,.045,d)),'mattress',c='red')
def big_snake(t,at=(0,0,0),coils=3,r=.16,thick=.048,rise=.75,face=1,beard=True):
    """The great bearded snake: heavy loops on the ground, neck raised in a long curve towards those who pray (Zeus Meilichios)."""
    a=np.linspace(0,coils*2*np.pi,240);u=a/a[-1];q=np.column_stack([-face*np.cos(a)*r*(1-.30*u)*(1+.10*np.sin(a*.5)),thick*.9+thick*1.72*coils*u**1.05+.012*np.sin(a*1.5),np.sin(a)*r*.62*(1-.30*u)]);e=q[-1]
    top=S.curve([e,e+V(face*.05,.045,.03),e+V(face*.02,rise*.24,.03),e+V(-face*.085,rise*.46,.03),e+V(-face*.035,rise*.70,.03),e+V(face*.045,rise*.86,.03),e+V(face*.10,rise*.985,.03),e+V(face*.175,rise*.985,.03),e+V(face*.235,rise*.955,.03)],160)
    q=np.vstack([q,top[1:]]);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];n=420;g=np.linspace(0,l[-1],n);q=np.column_stack([np.interp(g,l,q[:,k]) for k in range(3)]);tail=q[-26:].copy()
    from scipy.ndimage import gaussian_filter1d
    q=gaussian_filter1d(q,6,axis=0,mode='nearest');q[-20:]=tail[-20:];b=(l[-1]-g)/thick;rr=thick*np.interp(g/l[-1],[0,.05,.20,.62,.80,1],[.10,.45,.90,1,.74,.60]);rr=np.where(b<2.6,thick*np.interp(b,[0,.12,.45,1.05,1.7,2.6],[.10,.30,.52,.78,.72,.60]),rr);v,f=S.sweep(q,rr,56);t.add((v+np.asarray(at),f),'snake');h=q[-1]+np.asarray(at)
    if beard:c=h+V(-face*.050,-.012,.004);t.add(S.sweep(S.curve([c,c+V(-face*.002,-.035,0),c+V(-face*.018,-.085,0)],16),[.024,.017,.002],16),'snake')
    t.add(S.ball(h+V(-face*.046,.013,.026),.0085,14),'black');t.add(S.sweep(S.curve([h+V(-face*.030,.020,.021),h+V(-face*.050,.030,.022),h+V(-face*.068,.027,.020)],10),[.003,.006,.003],8),'snake')
def staff_snake(p,g='L'):
    """Asklepios' staff with the snake winding up."""
    h,_,_=p.hand(g);hold_staff(p,g,.10,r=.016);a=np.linspace(0,3.2*2*np.pi,70);k=a/a[-1];y=np.linspace(.12,h[1]-.10,70);q=np.column_stack([h[0]+np.cos(a)*.030,y,h[2]+np.sin(a)*.030]);q=np.vstack([q,q[-1]+[.05,.03,.03],q[-1]+[.09,.02,.05]]);p.add(S.sweep(q,.013*np.interp(np.linspace(0,1,len(q)),[0,.1,.9,.97,1],[.3,1,.9,1.2,.4]),12),'snake')
def krater(t,at=(0,0,0),s=1.):t.add(S.lathe(np.array([(1e-3,0),(.10,0),(.10,.02),(.045,.05),(.05,.08),(.13,.14),(.17,.24),(.165,.34),(.16,.40),(.20,.43),(.19,.44),(.15,.40),(1e-3,.36)])*s,at,n=44),'bronze');[t.add(S.sweep(S.curve(np.array([(x*.13,.16,0),(x*.22,.20,0),(x*.225,.32,0),(x*.17,.38,0)])*s+at,16),.012*s,8),'bronze') for x in(-1,1)]
def basket(t,at=(0,0,0),r=.10,h=.22):t.add(S.lathe([(1e-3,0),(r*.6,0),(r*.65,h*.4),(r,h),(r*.94,h),(r*.55,h*.4),(1e-3,.02)],at,n=36),'wicker',c='ochre')
def tree(t,h=1.9,seed=3,spread=.55,leaf=1.,mat='leaf'):
    """An olive: twisted trunk, boughs, sprays of narrow leaves."""
    rng=np.random.default_rng(seed);b=[]
    def grow(p,d,l,r,n):
        q=[p];e=d
        for i in range(5):e=unit(e+rng.normal(0,.22,3)*[1,.5,.6]+[0,.05,0]);q.append(q[-1]+e*l/5)
        t.add(S.sweep(S.curve(q,18),np.linspace(r,r*.55,6),12),'wood')
        if n==0:b.append((q,e));return
        for s in range(3 if n==2 else 3):grow(q[-1 if s else -2],unit(e+V((s-1)*.95+rng.normal(0,.2),.25,rng.normal(0,.35))),l*.62,r*.55,n-1)
    grow(V(0,0,0),V(.12,1,0),h*.46,.055,2);o=[]
    for q,e in b:
        for i in range(26):
            c=q[rng.integers(2,6)]+rng.normal(0,.055,3)*[1.6,1.4,.8];d=unit(e*.5+rng.normal(0,1,3)*[1,.8,.5]);o.append(S.sweep(np.linspace(c,c+d*.085*leaf,5),[.002,.015*leaf,.011*leaf,.001],6,.35))
    t.add(S.join(*o),mat)
def prow(t,s=1.):
    """The bow of a trireme with ram, eye and cheek timbers."""
    x=np.linspace(0,1,40);top=lambda u:.62+.06*u+.55*np.clip(u-.72,0,1)**1.4*3.2;v=[];n=14
    for u in x:
        w=.26*(1-u**2.2)+.012
        for k in range(n):
            a=k/(n-1);y=.10+(top(u)-.10)*a;b=w*np.sin(np.clip(a*1.25+.25,0,1)*np.pi/2);v.append((u*1.05,y,b))
    v=np.array(v).reshape(40,n,3);bk=v.copy();bk[...,2]*=-1;F=lambda a:(a.reshape(-1,3)*s,S._skin(40,n,False,False));t.add(F(v),'hull',c='wood');q=F(bk);t.add((q[0],q[1][:,::-1]),'hull',c='wood');t.add(S.sweep(np.array([(u*1.05,top(u)+.01,.0) for u in x])*s,.030*s,12),'hull',c='cinnabar');t.add(S.sweep(np.array([(u*1.02,.40+.06*u,.265*(1-u**2.2)+.018) for u in x])*s,.022*s,10),'hull',c='cinnabar');t.add(S.sweep(S.curve(np.array([(1.0,1.02,0),(1.10,1.22,0),(1.06,1.44,0),(.94,1.50,0)])*s,20),[.045*s,.040*s,.034*s,.015*s],12),'hull',c='wood')
    r=np.array([(.98,.17,0),(1.22,.16,0),(1.42,.155,0)])*s;t.add(S.sweep(S.curve(r,16),[.07*s,.055*s,.040*s],14,1.1),'bronze');[t.add(S.box(np.array((1.40,.155+y,0))*s,np.array((.035,.010,.05))*s),'bronze') for y in(-.035,0,.035)];t.add(S.lathe(np.array([(1e-3,.012),(.050,.010),(.062,0),(1e-3,-.005)])*s,np.array((.80,.52,.115))*s,(.45,0,1),26),'white',c='white');t.add(S.lathe(np.array([(1e-3,.016),(.024,.013),(.026,0),(1e-3,-.005)])*s,np.array((.80,.52,.118))*s,(.45,0,1),20),'black')
def wheel(t,c=(0,.42,0),r=.42,ax=(1,0,0)):
    M=S.basis(ax);t.add(S.sweep(np.array([np.asarray(c)+M[:,0]*np.cos(a)*r+M[:,2]*np.sin(a)*r for a in np.linspace(0,2*np.pi,49)]),.024,10),'wood');t.add(S.lathe([(1e-3,-.06),(.05,-.06),(.05,.06),(1e-3,.06)],c,ax,20),'bronze');[t.add(S.rod(np.asarray(c),np.asarray(c)+(M[:,0]*np.cos(a)+M[:,2]*np.sin(a))*r,.022,.016),'wood') for a in np.arange(4)*np.pi/2+.4]
def chariot(t):
    """The light racing car: two wheels of four spokes, a railed floor."""
    for x in(-.42,.42):wheel(t,(x,.42,0))
    t.add(S.rod((-.48,.42,0),(.48,.42,0),.022),'wood');t.add(S.box((0,.52,.02),(.32,.025,.30)),'wood');t.add(S.rod((0,.50,.2),(0,.92,2.1),.022),'wood')
    for y,k in((.98,1.),(.78,.98)):t.add(S.sweep(S.curve([(-.32*k,y-.26*(k<1)-.0,-.30),(-.33*k,y,-.10),(-.28*k,y+.04,.24),(0,y+.06,.33),(.28*k,y+.04,.24),(.33*k,y,-.10),(.32*k,y-.26*(k<1),-.30)],36),.016,10),'wood')
    [t.add(S.rod((x,.54,z),(x,.98,z),.012),'wood') for x,z in((-.31,-.05),(.31,-.05),(-.2,.30),(.2,.30))]
def syrinx(t,c,s=1.):[t.add(S.rod(np.asarray(c)+V((i-3)*.017*s,0,0),np.asarray(c)+V((i-3)*.017*s,-(.13-.008*i)*s,0),.0085*s),'wood') for i in range(7)]
def comic_mask(t,c=(0,0,0),s=.26,face=(0,0,1),name='silen',beard=True):
    v,q=P.head(name,wide=1.1);k=v[q].mean(1)[:,2]>-.10;R=S.basis((0,1,0));f=unit(V(*face));M=np.array([np.cross(V(0,1,0),f),V(0,1,0),f]).T;t.parts.append(P.part(np.asarray(c)+(v*s)@M.T,q[k],'head',None,0.,head=name,canon=v.astype(np.float32)))
def horse(**k):
    """The horse of the sculptors (pipeline/statues/steed.py), on the same bones: veins, clipped mane, bridle."""
    import sys,os
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../statues')
    if d not in sys.path:sys.path.append(d)
    os.environ.setdefault('RELIEFS_CODE',os.path.dirname(os.path.abspath(__file__)))
    import steed
    return [P.part(v,t,{'eye':'black','strap':'leather','bit':'bronze'}.get(m,m),None,0. if m=='horse' else .004) for v,t,m in steed.steed(**k)]
def temple_key(p,g='L'):
    """The great bent key of a temple, carried on the shoulder: the sign of a priestess (J. B. Connelly, Portrait of a Priestess, 2007, 92)."""
    h,_,_=p.hand(g);p.add(S.sweep(S.curve([h+V(0,-.10,.02),h+V(0,.12,.0),h+V(0,.32,-.01),h+V(0,.40,.06),h+V(0,.40,.17),h+V(0,.33,.20)],30),.010,10),'bronze')
def syrinx_at_lips(p):
    """Seven reeds, held to the mouth."""
    c=p.hp(0,-.30,.50);r=p.headR;t=Things();syrinx(t,(0,0,0),1.25)
    for q in t.parts:p.add((q['v']@r.T+c,q['t']),'wood')
def pot(prof,at=(0,0,0),axis=(0,1,0),n=72):
    """Thrown on the wheel: a smooth line through the given points."""
    return S.lathe(np.maximum(S.curve(prof,110),[1e-4,-9]),at,axis,n)
def lone_shield(t,c=(0,0,0),out=(0,0,1),R_=.42,device='star'):
    """A shield that leans or hangs, with its owner's sign."""
    c=np.asarray(c,float);d=unit(V(*out));v,q=S.shield(c,d,R_);a=unit(np.cross(V(0,1,0),d));b=np.cross(d,a);t.parts.append(P.part(v,q,'shield',np.column_stack([(v-c)@a,(v-c)@b])/R_,0.,device=device))
def lion(t,scale=1.):
    """A lion lying down as the stone carvers made them, from hounds and hearsay (compare the cemetery's lions): blunt broad
    face, and behind it a collar of flame-shaped locks laid one row over the next."""
    b=S.beast('dog_resting');v=np.vstack([q[0] for q in b]);h=V(0,.39,.24);k=.115
    for w,f in b:
        w=w.astype(float).copy();g=np.clip((w[:,1]-.29)/.07,0,1)*np.clip((w[:,2]-.10)/.08,0,1);g=(g*g*(3-2*g))[:,None];w=w*(1-g)+(h+(w-h)*[1.42,1.18,.98])*g;t.add((w*scale,f),'lion')
    ax=unit(V(0,-.12,1));up=unit(np.cross(ax,V(1,0,0)))*-1;sd=V(1,0,0)
    if up[1]<0:up=-up
    for j,(s0,R0,n) in enumerate(((-.62,1.24,17),(-.36,1.22,16),(-.12,1.08,15),(.08,.90,13))):
        for i in range(n):
            a=2*np.pi*(i+.5*(j%2))/n;rad=lambda e:sd*np.cos(a+e)+up*np.sin(a+e)*1.06;o=h+V(0,-.035,-.02);q=[o+ax*k*s0+rad(0)*k*R0*.80,o+ax*k*(s0-.30)+rad(.10)*k*(R0+.12),o+ax*k*(s0-.72)+rad(.26)*k*(R0+.10),o+ax*k*(s0-1.05)+rad(.20)*k*(R0-.02)];t.add(S.sweep(np.array(S.curve(q,18))*scale,np.interp(np.linspace(0,1,18),[0,.2,.55,.85,1],[.12,.30,.27,.13,.02])*k*scale,12,.62,up=rad(.1)),'horn',c='brown')
def shoe(t,at=(0,0,0),high=.0,s=1.,mat='leather',c='brown'):
    """A shoe or boot in side view, toe to +x; also the wooden last of a shoemaker."""
    at=np.asarray(at,float);q=S.curve([(-.070,.032,0),(-.045,.030,0),(.0,.030,0),(.050,.027,0),(.095,.022,0),(.128,.016,0)],60)*s+at;r=np.interp(np.linspace(0,1,60),[0,.08,.3,.55,.8,1],[.012,.030,.033,.031,.026,.008])*s;t.add(S.sweep(q,r,48,.95),mat,c=c)
    u=S.curve([(-.036,.040,0),(-.040,.075,0),(-.042,.10+high,0)],40)*s+at;t.add(S.sweep(u,np.interp(np.linspace(0,1,40),[0,.5,1],[.036,.031,.036+.05*high])*s,48),mat,c=c);t.add(S.box(np.array((.030,.004,0))*s+at,np.array((.105,.005,.030))*s,bevel=.3),mat,c='dark')
