"""The west gable of the Parthenon: Athena and Poseidon contend for Attica (Pausanias 1.24.5). Carved with the tools of the east (gables.py).

Known from the drawings of 1674 once given to J. Carrey and from the pieces in Athens and London (A. H. Smith, A Catalogue of Sculpture in
the British Museum 1, 1892, 304): the two spring apart, their legs cross before the axis, both lean away from it; behind each stands a
chariot with two rearing horses. Heads, colours and what the hands held are lost: ours. The originals of the men are nude; here everybody
wears at least a cloak round the hips.
  python3.11 gables_west.py WORK/gable NAME ...      python3.11 gables_west.py look PICTURE NAME ...      python3.11 gables_west.py place WORK/gable JS NAME ..."""
import json,os,sys,numpy as np
import gables as G
from gables import R,B,D,N,S,T,V,unit,rod,legs,girl,god,man,on_shoulder,on_arm,Things
def swung(m,make,g,deg):
    """What the hand holds, leaned over to the own left by deg round the hand."""
    n=len(m.things);make();h,_,_=m.hand(g);M=B.turn([0,0,1],-deg)
    for i in range(n,len(m.things)):v,*k=m.things[i];m.things[i]=((v-h)@M.T+h,*k)
def W_ATHENA(q):
    """L. Springs to the left and looks back at her rival; her open hand shows the tree she has given. The slanting aegis and the peplos survive; head, helmet and arms are ours."""
    m=R.Model({**girl,'height':.65,'muscle':.6},dict(hips=(-.02,.82,0),pelvis=(3,-8,-24),spine=(3,-9,6),chest=(0,-6,14),neck=(6,8,46),
      **legs(dict(foot=(.57,0,.09),yaw=-24,pitch=34,knee=(-.3,0,1)),dict(foot=(-.46,0,.12),yaw=-62,knee=(-1,0,.4))),
      armR=dict(hand=(-.70,1.13,.20),elbow=(-.6,-.5,-.6),fingers=(-.2,.3,.9),palm=(1,0,.1),**rod),armL=dict(hand=(.30,1.30,.22),elbow=(.3,-.9,-.3),fingers=(1,.22,.25),palm=(-.25,.75,.6),grip='relaxed')),
      [('peplos',dict(width=3.0,flutes=34,overfold=.52,over_belt=True,hem=.04,wind=(15,2,-4),steps=260,press_=14,full=1.08))],('athena',{}),105,quick=q)
    T.aegis(m);G.gorgon(m);G.scaly(m);G.necklace(m);G.crest(m);T.hold_spear(m,'R',up=.26,dir=(.03,1,-.04));return m
def W_POSEIDON(q):
    """M. Recoils to the right, the trident in his raised hand (the torso survives in Athens and London; nude there); the cloak, the head and what he holds are ours."""
    m=R.Model({**god,'weight':.56},dict(hips=(.04,.82,0),pelvis=(-1,8,24),spine=(-2,9,-6),chest=(-4,7,-12),neck=(9,-8,-46),**legs(dict(foot=(.47,0,.14),yaw=60,knee=(1,0,.4)),dict(foot=(-.58,0,-.13),yaw=24,pitch=32,knee=(.4,0,1))),
      armR=dict(hand=(-.27,1.42,.30),elbow=(-.8,-.6,0),fingers=(.2,.5,.8),palm=(.9,0,.2),**rod),armL=dict(hand=(.76,1.34,.10),elbow=(.3,-.9,-.3),fingers=(1,.42,.30),palm=(.15,-.75,.6),grip='relaxed')),
      [('himation',dict(style='hips',hem=.40,width=1.95,apron=.24,flutes=18)),
       ('sail',dict(edge=lambda s:[s.f.at['upperarm01.R']+V(-.04,.06,-.10),s.f.at['spine01']+V(0,.06,-.19),s.f.at['upperarm01.L']+V(.0,.06,-.12),s.f.at['lowerarm01.L']+V(.0,.045,-.03),s.hand('L')[0]+V(-.10,.035,-.02)],length=.86,width=1.5,wind=(-12,2,-6),pins=(0,.35,.62,.82,1)))],('god',{'mirror':True}),117,quick=q)
    swung(m,lambda:G.trident(m,'R',up=.03),'R',-6);return m
def W_OLIVE(q):
    """The tree that Athena gave, on its rock between the two, and the snake that lives there (a stump with a coil of it was found; the crown is ours)."""
    t=Things();t.add(G.crag((-.40,-.02,-.13),(.36,.24,.17),31,h=.012 if q else .006,rough=.07),'rock');rng=np.random.default_rng(12);tips,trunk=[],[]
    def grow(p,d,l,r,n):
        o=[np.array(p,float)];e=unit(d)
        for i in range(6):e=unit(e+rng.normal(0,.15,3)*[1,.5,.25]+[0,.05,0]);o.append(o[-1]+e*l/6)
        c=S.curve(o,34);k=np.linspace(0,1,len(c));t.add(S.sweep(c,(r*(1-.42*k))*(1+.09*np.sin(k*19+r*90)),20,.92),'wood');t.add(S.ball(c[-1],(r*.60,)*3,14),'wood');trunk.append(c)
        if n<=1:tips.append((c,e))
        if n==0:return
        for a in(-1,0,1):grow(o[-1],unit(e+V(a*.72+rng.normal(0,.10),.25,rng.normal(0,.12))),l*.56,r*.58,n-1)
    grow((.02,.18,0),(.06,1,.0),.92,.115,2);leaves,fruit=[],[]
    for c,e in tips:
        for i in range(16 if q else 54):
            k=rng.integers(4,len(c));p=c[k]+rng.normal(0,.02,3)*[1,1,.5];s=(-1)**i;d=unit(e*.7+np.array([s*.8,.25,rng.normal(0,.35)])+rng.normal(0,.35,3)*[1,1,.6]);z=rng.uniform(.8,1.15);leaves.append(S.sweep(S.curve([p,p+d*.06*z+V(0,.010,.004),p+d*.12*z,p+d*.17*z-V(0,.010,0)],8),[.003,.013,.017,.017,.014,.010,.005,.001],8,.32))
            if i%7==0:fruit.append(S.ball(p+d*.05+V(0,-.03,.025),(.013,.019,.013),10))
    t.add(S.join(*leaves),'leaf');t.add(S.join(*fruit),'olive')
    c=trunk[0];n=120;a=np.linspace(0,1,n);m=np.interp(a,[0,.15,1],[0,.04,.94])*(len(c)-1);x=np.stack([np.interp(m,np.arange(len(c)),c[:,j]) for j in range(3)],1);w=np.interp(a*2.7,[0,2.7],[0,2.7])*2*np.pi+2.4;r=.115*(1-.42*m/(len(c)-1))+.026;r=r+np.interp(a,[0,.15],[.13,0]);body=x+np.column_stack([np.sin(w)*r,np.zeros(n),np.cos(w)*r*.95]);body[:,1]+=np.interp(a,[0,.15],[.065,0]);e=body[-1];body=np.vstack([body,e+V(.06,.05,.05),e+V(.13,.09,.08),e+V(.20,.08,.10)]);k=np.linspace(0,1,260)
    t.add(S.sweep(S.curve(body,260),np.interp(k,[0,.12,.55,.93,.955,.98,1],[.004,.020,.030,.022,.031,.026,.006]),16,.92),'snake');return t
REAR=dict(neck=(.06,-.26),nod=-.42,tail=(-.45,-.25,-.1));PAW=(((.30,-.85,-.45,-.4),(.80,-1.35,-.45,-.3),(.06,-.55,-.5,-.3),(.55,-1.50,-.60,-.3)),((.10,-.60,-.45,-.35),(.60,-1.50,-.55,-.3),(.34,-.90,-.45,-.4),(.86,-1.25,-.40,-.3)))
def horse(t,at,yaw,rise,s,**k):
    """A rearing horse whose lowest hoof stands on the shelf at that place."""
    M=B.turn([0,1,0],yaw)@B.turn([1,0,0],-rise);p=[(v@M.T,f,m) for v,f,m in G.steed(scale=s,bridle=True,**k)];hoof=[v for v,f,m in p if m=='horse'][0];low=hoof[hoof[:,1]<hoof[:,1].min()+.03].mean(0);d=np.asarray(at,float)-[low[0],hoof[:,1].min(),low[2]]
    for v,f,m in p:t.add((v+d,f),{'horse':'horse','mane':'mane','eye':'horse-eye','strap':'strap','bit':'bit'}[m])
def team(q,side):
    """Two rearing horses, one behind the other, turned to the middle; only small pieces of them are left, the drawing of 1674 shows the left pair."""
    t=Things();f=0 if q else 1
    horse(t,(-side*.62,0,-.16),side*84,34,1.42,turn=side*5,fine=f,**{**REAR,'legs':PAW[1],'nod':-.34,'neck':(.10,-.20)});horse(t,(-side*.95,0,.17),side*78,27,1.42,turn=side*14,fine=f,**{**REAR,'legs':PAW[0]});return t
def W_TEAM_LEFT(q):return team(q,1)   # cut 3 (the store knows a figure by these lines)
def W_TEAM_RIGHT(q):return team(q,-1)   # cut 3
MODELS=[W_ATHENA,W_POSEIDON,W_OLIVE,W_TEAM_LEFT,W_TEAM_RIGHT];G.ALL.update({f.__name__.replace('_','-'):f for f in MODELS})
# From the axis (seen from the west, + to the right), above the floor, off the wall, turn, size against a person of 1.7 m.
G.PLACE.update({'W-ATHENA':(-.94,0,.44,0,1.76),'W-POSEIDON':(.95,0,.40,0,1.80),'W-OLIVE':(.0,0,.20,0,1.46),'W-TEAM-LEFT':(-3.50,0,.42,0,1.),'W-TEAM-RIGHT':(3.76,0,.42,0,1.)})
PAINT=dict(rock=(150,135,110),snake=(60,110,150),olive=(50,40,55),mane=(150,95,50),strap=(120,40,35),bit=(214,164,70),skin=(214,160,118),hair=(80,48,30),peplos=(238,228,205),mantle=(120,44,40),gold=(214,164,70),cap=(214,164,70),wood=(100,62,40),scales=(55,98,110),leaf=(110,130,70),horse=(205,190,170),bronze=(190,130,70))
def look(out,names,quick=1,wide=1500,over=(-3.0,3.0)):
    """The figures at their places, plain light from upper left: to judge poses before anything is carved finely."""
    from PIL import Image
    g=G.field();V_,F_,C_,n=[],[],[],0
    for nm in names:
        u,y,w,yaw,sc=G.PLACE[nm];o=os.path.join(os.environ.get('STATUE_WORK','.'),'gable',nm+'.npz')
        for p in R.placed(G.figure(nm,quick),yaw,sc,(u,y,w)):
            c=np.array([PAINT.get(a.replace('-hem',''),(200,190,170)) for a in p['names']],float);V_.append(p['v']);F_.append(p['f']+n);C_.append((p['P']@c)/p['P'].sum(1)[:,None].clip(1e-6));n+=len(p['v'])
    v=np.concatenate(V_).astype(float);f=np.concatenate(F_);c=np.concatenate(C_);k=wide/(over[1]-over[0]);h=int(3.6*k);q=np.column_stack([(v[:,0]-over[0])*k,h-(v[:,1]+.08)*k,v[:,2]]);z,i,a,b=N.raster(q,f,wide,h,cull=False)
    nn=R.normals(v,f);m=i>=0;im=np.full((h,wide,3),(28,48,84),float);t=f[i[m]];nn=nn[t].mean(1);nn/=np.linalg.norm(nn,axis=1)[:,None].clip(1e-9);nn*=np.sign(nn[:,2:3]+1e-9);s=np.clip(nn@unit(V(-.5,.65,.6)),0,1)*.75+.30;im[m]=c[t].mean(1)*s[:,None]
    x=np.arange(wide)/k+over[0];top=h-(g['height']-g['slope']*abs(x)+.08)*k;im[np.arange(h)[:,None]<top[None]]=(225,215,195);Image.fromarray(im.clip(0,255).astype(np.uint8)).save(out,quality=92);print('look',out,flush=True)
def stone(name,out,quick=0):
    G.stone(name,out,quick)
    if name=='W-ATHENA':   # as in the east: the woven band only along the lower hem
        p=f'{out}/{name}.npz';z=dict(np.load(p));names=[str(x) for x in z['names']];P_=z['P'];i,j=names.index('peplos-hem'),names.index('peplos');k=z['v'][:,1]>.62;P_[k,j]=np.maximum(P_[k,j],P_[k,i]);P_[k,i]=0;z['P']=P_;np.savez(p,**z)
if __name__=='__main__':
    if sys.argv[1]=='look':look(sys.argv[2],sys.argv[3:],int(os.environ.get('QUICK','1')))
    elif sys.argv[1]=='place':G.place(sys.argv[2],sys.argv[3],sys.argv[4:])
    else:
        for n_ in sys.argv[2:]:stone(n_,sys.argv[1],int(os.environ.get('QUICK','0')))
