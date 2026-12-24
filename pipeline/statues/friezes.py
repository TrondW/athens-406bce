"""The frieze of the Erechtheion: figures of white Parian marble, each carved by itself with a flat back and pinned to a band
of dark Eleusinian stone. The building accounts of 408/7 BCE name some of them and what each cost (IG I3 476, 159-181,
Attic Inscriptions Online OR 181b): the one with the spear, the young man next to the breastplate, the horse and the man
appearing behind it and striking it, the chariot and the young man and the two yoked horses, the man leading the horse,
the horse and the man whipping it with the stele added afterwards, the man holding the bridle, the man leaning on the
stick by the altar, the woman whom the child has leant against. The Acropolis Museum keeps others: a woman seated on a
rock who holds a boy on her knees by shoulder and thigh (1075, and 1237 much like it), two men turned to the right with
their cloaks about the hips (1073, .49 m high), a woman kneeling at the feet of one who stands, a woman getting up from a
throne with lions' heads, and an Apollo with the navel stone. Which figure stood where nobody knows, nor the story they
told: the grouping here and the traces of colour (hair, eyes, borders) are conjectural. The boy, naked on the stone, has a cloth.

Bodies, cloth and heads come from pipeline/reliefs, whose modules are used as they are; the recipes here are the frieze's own.
RELIEFS_WORK=... python3.11 friezes.py --look NAME...   quick pictures;   friezes.py NAME...   carves for the browser;
friezes.py --atlas   the common picture for the distance."""
import os,sys,time
here=os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/friezes')
sys.path.insert(0,os.environ.get('RELIEFS_CODE',os.path.join(here,'../reliefs')))
import numpy as np
from scipy.ndimage import binary_closing,binary_opening,label
import carve as C,troupe as T,people as P,shapes as S,native as N,cast,steed
from cast import who
V=T.V;things=T.things;m,f='m','f'
boy=dict(age=.24);kid=dict(age=.1875);old=dict(age=.8,muscle=.45);slim=dict(muscle=.55,weight=.38);strong=dict(muscle=.75,weight=.48)

# --- things -------------------------------------------------------------------------------------------------
def breastplate(t):
    """A bronze corselet set upright on its block: two shells, shoulder pieces, two rows of leather flaps below."""
    v,q=S.lathe([(1e-3,.0),(.118,.0),(.126,.010),(.122,.05),(.128,.13),(.150,.23),(.156,.31),(.142,.38),(.100,.425),(.078,.445),(.074,.455),(1e-3,.45)],(0,.62,0),(0,1,0),64)
    a=np.arctan2(v[:,0],v[:,2]);h=v[:,1]-.62;v[:,0]*=1.18;v[:,2]*=.80
    chest=np.exp(-(((h-.30)/.06)**2))*(np.exp(-((a-.42)/.30)**2)+np.exp(-((a+.42)/.30)**2));belly=np.exp(-((a)/.10)**2)*np.exp(-((h-.14)/.10)**2)
    k=1+.13*chest-.05*belly;v[:,0]*=k;v[:,2]*=k;t.add((v,q),'bronze')
    for x in(-1,1):t.add(S.sweep(S.curve([(x*.105,1.055,-.070),(x*.115,1.085,-.01),(x*.105,1.040,.075),(x*.080,.955,.118)],20),[.030,.036,.034,.024],10,.42),'bronze')
    for row,(n,y,l,o) in enumerate(((18,.62,.135,.0),(18,.61,.085,.016))):
        for i in range(n):
            b=2*np.pi*(i+.5*row)/n;d=V(np.sin(b)*1.18,0,np.cos(b)*.80);r=.118+o;t.add(S.sweep(np.linspace(d*r+[0,y,0],d*(r+.014)+[0,y-l,0],5),[.018,.019,.020,.019],8,.35,up=d),'leather')
    t.add(S.box((0,.235,0),(.17,.235,.13)),'stone')
def pillar(t,h=1.02):
    """The stele that Mynnion added afterwards: a slab with a small crown on a step."""
    t.add(S.box((0,.05,0),(.19,.05,.11)),'stone');t.add(S.box((0,h/2+.05,0),(.135,h/2-.05,.055)),'stone');t.add(S.box((0,h+.02,0),(.155,.022,.070)),'stone')
    v=[];o=.155
    for z in(.066,-.066):v+=[(-o,h+.042,z),(o,h+.042,z),(0,h+.135,z)]
    v=np.array(v,float);t.add((v,np.array([[0,1,2],[3,5,4],[0,3,4],[0,4,1],[1,4,5],[1,5,2],[2,5,3],[2,3,0]])),'stone')
def navel(t):
    """The navel stone of Delphi under its net of wool."""
    prof=[(1e-3,.0),(.150,.0),(.160,.02),(.165,.09),(.155,.19),(.120,.28),(.070,.335),(1e-3,.355)];t.add(T.pot(prof,n=56),'stone');q=S.curve(prof[2:],40)
    for k in range(9):
        for s in(-1,1):a=k/9*2*np.pi+s*np.linspace(0,1.9,40);r=np.maximum(q[:,0],.004)+.004;t.add(S.sweep(np.column_stack([np.sin(a)*r,q[:,1],np.cos(a)*r]),.0065,6),'white')
def chest_(t,w=.24,h=.30,d=.15):
    """A clothes chest with feet and an open lid."""
    t.add(S.box((0,h/2+.05,0),(w,h/2,d)),'wood');[t.add(S.box((x*(w-.02),.025,z*(d-.02)),(.022,.05,.022)),'wood') for x in(-1,1) for z in(-1,1)];t.add(S.box((0,h+.06+d*.95,-d*1.05),(w*1.03,d*1.0,.014)),'wood');t.add(S.ball((0,h+.055,0),(w*.90,.055,d*.86),24),'cloth1')
def whip(p,g='R',end=(.2,-.35,.75)):
    """A short stock and the lash that flies from it."""
    h,_,_=p.hand(g);e=V(*end);t=h+unit_(e*[1,0,1]+[0,.55,0])*.30;p.add(S.rod(h-(t-h)*.22,t,.010),'wood');p.add(S.sweep(S.curve([t,t+V(.02,.10,.10),t+e*.55+V(0,.14,0),t+e],26),[.0075,.006,.005,.0035],8),'wood')
unit_=lambda v:v/np.linalg.norm(v)
T.whip=whip;T.unit_=unit_
def car(t,pole=2.0):T.chariot(t)
def yoke(t,y=1.30,z=.36,w=.42):t.add(S.sweep(S.curve([(-w,y-.02,z),(-w*.5,y+.05,z),(0,y,z),(w*.5,y+.05,z),(w,y-.02,z)],30),.022,10),'wood')
def stool_(t):T.stool(t,h=.46)
def seat_rock(t):T.rock(t,w=.27,d=.22,h=.50,seed=4)

# --- people --------------------------------------------------------------------------------------------------
UP=dict(hand=(-.45,1.38,-.02),elbow=(-.9,-.4,-.6))
mirrored=lambda k:{n:((-v[0],*v[1:]) if isinstance(v,tuple) else v) for n,v in k.items()}
cast.CAST.update(
 fr_spear=dict(sex=m,head='fillet',R=('staff',UP),L='hip',legs='L',dress='rider',neck=(6,0,0),seed=61,body=strong,hold=[('spear','R',.13)]),
 fr_plate=dict(sex=m,head='short',R=('offer',dict(hand=(-.14,1.02,.46),palm=(.1,-1,.1),grip='flat')),L='hip',legs='L',dress='tunic',neck=(24,0,0),chest=(8,0,0),seed=62,body=slim),
 fr_leader=dict(sex=m,head='short',R=('back',dict(hand=(-.40,1.10,-.34))),L=('carry',{}),legs='stride',dress='rider',neck=(2,0,-34),chest=(0,0,-14),seed=63,body=slim),
 fr_striker=dict(sex=m,head='fillet',R=('up',dict(hand=(-.38,1.62,.02),grip='rod',elbow=(-1,.1,-.3))),L=('offer',dict(hand=(.16,1.16,.42),grip='rod')),legs='lunge',dress='tunic_work',neck=(10,0,0),chest=(6,0,-14),seed=64,body=strong),
 fr_whipper=dict(sex=m,head='citizen',R=('up',dict(hand=(-.40,1.56,-.10),grip='rod',elbow=(-1,.1,-.5))),L=('offer',dict(hand=(.12,1.06,.46),grip='rod')),legs='lunge',dress='tunic',neck=(8,0,0),chest=(4,0,-18),seed=65,body=strong,also='whip(p,"R",(.10,-.30,.85))'),
 fr_bridle=dict(sex=m,head='short',R=('up',dict(hand=(-.16,1.44,.46),grip='rod',elbow=(-.8,-.6,0),fingers=(.2,.5,.9),palm=(.8,0,.2))),L=('offer',dict(hand=(.12,1.18,.46),grip='rod')),legs='walk',dress='chlamys_tunic',neck=(-4,0,0),seed=66,body=slim),
 fr_yoker=dict(sex=m,head='short',R=('up',dict(hand=(-.18,1.36,.44),grip='rod',elbow=(-.8,-.6,0))),L=('offer',dict(hand=(.14,1.24,.44),grip='rod')),legs='L',dress='tunic',neck=(10,0,0),chest=(8,0,0),seed=67,body=slim),
 fr_lean=dict(sex=m,head='citizen',R=('hip',{}),L=('staff_low',dict(hand=(.12,1.10,.32))),legs=dict(hips=(.04,None,-.05),pelvis=(10,-4,0),spine=(10,4,0),legL=dict(foot=(.10,0,.0),yaw=10),legR=dict(foot=(-.02,0,.16),yaw=-20,pitch=24)),dress='himation_low',neck=(8,0,0),chest=(8,0,0),seed=68,body=dict(muscle=.6,weight=.55),hold=[('staff','L',.02,None,'wood',.013,(.02,0,.10))]),
 fr_king=dict(sex=m,head='god',R='seat_offer',L='seat_staff',legs='sit',dress='lap',neck=(4,0,4),chest=(4,0,6),seed=69,body=dict(muscle=.75,weight=.6),hold=[('sceptre','L',.16)]),
 fr_elder=dict(sex=m,head='old',R=('seat_chin',dict(hand=(-.08,1.06,.34),elbow=(-.5,-1,.2))),L=('seat_staff',dict(hand=(.24,1.06,.30))),legs='sit_low',dress='lap',neck=(14,0,0),chest=(10,0,0),seed=70,body=old,hold=[('staff','L',.14)]),
 fr_man_a=dict(sex=m,head='citizen',R=('offer',dict(hand=(-.18,1.18,.36),fingers=(.1,.5,.9),palm=(.6,.6,0),grip='relaxed')),L=('hip',{}),legs='R',dress='himation',neck=(4,0,0),seed=71),
 fr_man_b=dict(sex=m,head='worker',R=('staff_low',dict(hand=(-.30,1.12,.26))),L=('hip',{}),legs='L',dress='himation',neck=(8,0,0),seed=72,hold=[('staff','R',.06)]),
 fr_man_c=dict(sex=m,head='citizen',R=('offer',dict(hand=(-.30,1.24,.30),fingers=(-.2,.5,.8),palm=(.5,.7,.1),grip='relaxed')),L=('carry',{}),legs='R',dress='himation_back',neck=(0,0,38),chest=(0,0,10),seed=106),
 fr_youth_a=dict(sex=m,head='fillet',R=('offer',dict(hand=(-.30,1.22,.34),fingers=(-.1,.5,.9),palm=(.5,.7,.1),grip='relaxed')),L=('carry',{}),legs='R',dress='himation',neck=(6,0,0),seed=73,body=slim),
 fr_apollo=dict(sex=m,head='fillet',also='hat_wreath(p)',R=('seat_offer',dict(hand=(-.16,.94,.40),grip='relaxed',palm=(.2,-1,0))),L=('belly',dict(hand=(.22,1.02,.24))),legs='sit',dress='lap',neck=(4,0,0),chest=(2,0,6),seed=74,body=slim,hold=[('lyre','L')]),
 fr_two_a=dict(sex=m,head='citizen',R=('hip',{}),L=('belly',{}),legs='R',dress='hips',neck=(4,0,0),seed=101,body=strong),
 fr_two_b=dict(sex=m,head='fillet',R=('offer',dict(hand=(-.24,1.10,.34),grip='relaxed',palm=(.7,.3,0))),L=('staff_low',{}),legs='L',dress='hips',neck=(8,0,0),seed=102,body=strong,hold=[('staff','L',.10)]),
 fr_nurse=dict(sex=f,head='bun',R=('seat_offer',dict(hand=(-.20,1.02,.26),fingers=(.7,.2,.6),palm=(.6,-.2,.2),grip='relaxed')),L=('seat_offer',dict(hand=(.20,.74,.40),fingers=(-.6,-.1,.6),palm=(-.5,-.6,.0),grip='relaxed')),legs='sit_low',dress='lap_woman',neck=(16,0,-14),seed=103),
 fr_lapboy=dict(sex=m,head='short',R=('seat_offer',dict(hand=(-.14,.84,.34),grip='relaxed')),L=('down',dict(hand=(.24,.52,.12),grip='relaxed')),legs=dict(hips=(0,.42,0),pelvis=(-10,0,0),spine=(8,0,0),legL=dict(foot=(.09,.06,.34)),legR=dict(foot=(-.08,.10,.36))),dress=[('tunic',dict(hem=.26,width=1.5))],neck=(-14,0,10),seed=104,body=kid,scale_head=.86),
 fr_rise=dict(sex=f,head='bun',R=('down',dict(hand=(-.34,.82,.02),fingers=(0,-.2,1),palm=(0,-1,0),grip='flat')),L=('offer',dict(hand=(.26,1.12,.34),grip='relaxed',palm=(-.3,-.8,.2))),legs=dict(hips=(0,.76,.02),pelvis=(16,0,0),spine=(2,0,0),legL=dict(foot=(.11,0,.36)),legR=dict(foot=(-.11,0,.12),pitch=16)),dress='peplos',neck=(-6,0,0),chest=(4,0,0),seed=105,body=dict(weight=.58)),
 fr_mother=dict(sex=f,head='bun',R=('offer',dict(hand=(-.24,1.00,.26),palm=(.2,-1,.2),grip='flat')),L='breast',legs='R',dress='woman',neck=(20,0,10),seed=75),
 fr_child=dict(sex=f,head='bun',R=('up',dict(hand=(-.10,1.10,.30),grip='flat',palm=(0,0,1),fingers=(.1,1,.2),elbow=(-.6,-.4,.4))),L=('up',dict(hand=(.12,1.06,.30),grip='flat',palm=(0,0,1),fingers=(-.1,1,.2),elbow=(.6,-.4,.4))),legs=dict(hips=(0,None,.02),pelvis=(12,0,0),legL=dict(foot=(.06,0,-.06),pitch=20),legR=dict(foot=(-.06,0,-.14),pitch=26)),dress='peplos_open',neck=(-22,0,0),chest=(4,0,0),seed=76,body=boy,scale_head=.86),
 fr_sit_a=dict(sex=f,head='bun',R='seat_offer',L='lap',legs='sit_low',dress='lap_woman',neck=(6,0,0),seed=77),
 fr_sit_b=dict(sex=f,head='diadem',R=('lap',{}),L=('seat_veil',{}),legs='sit_low',dress='lap_woman',neck=(4,0,0),seed=78,body=dict(weight=.6)),
 fr_sit_c=dict(sex=f,head='fillet',R=('seat_chin',{}),L='lap',legs='sit_low',dress='lap_peplos',neck=(16,0,0),chest=(8,0,0),seed=79),
 fr_sit_d=dict(sex=f,head='flowers',R=('seat_offer',dict(hand=(-.10,1.06,.40))),L=('seat_offer',dict(hand=(.12,.98,.40))),legs='sit',dress='lap_woman',neck=(8,0,0),seed=80),
 fr_stand_a=dict(sex=f,head='bun',R=('veil',dict(hand=(-.30,1.50,.16))),L=('down',dict(hand=(.32,.84,.10),grip='pinch')),legs='R',dress='woman',neck=(6,0,0),seed=81),
 fr_stand_b=dict(sex=f,head='fillet',R=('hip',{}),L=('offer',dict(hand=(.30,1.26,.28),fingers=(.2,.5,.8),palm=(-.4,.8,.1),grip='relaxed')),legs='L',dress='peplos',neck=(6,0,0),chest=(0,0,6),seed=82),
 fr_stand_c=dict(sex=f,head='flowers',R=('offer',dict(hand=(-.24,1.26,.30),fingers=(-.1,.6,.8),palm=(.5,.6,.2),grip='relaxed')),L='down',legs='R',dress='woman_peplos',neck=(4,0,0),seed=83),
 fr_stand_d=dict(sex=f,head='diadem',R=('staff',dict(hand=(-.34,1.36,.20))),L=('down',dict(hand=(.31,.84,.08))),legs='L',dress='chiton',neck=(8,0,0),seed=84,hold=[('sceptre','R',.42)]),
 fr_turn=dict(sex=f,head='bun',R=('down',dict(hand=(-.31,.86,.10),grip='pinch')),L=('up',dict(hand=(.34,1.50,.12),fingers=(.1,.9,.3),palm=(-.6,0,.6),grip='relaxed')),legs='R',dress='woman_peplos',neck=(2,0,-44),chest=(0,0,-10),seed=107),
 fr_haste=dict(sex=f,head='flowers',R=('back',dict(hand=(-.46,1.16,-.26),grip='relaxed')),L=('offer',dict(hand=(.22,1.34,.44),fingers=(.1,.4,1),palm=(-.3,.6,.2),grip='relaxed')),legs='stride',dress='peplos_long',neck=(-2,0,-20),chest=(4,0,0),seed=108,body=dict(weight=.45)),
 fr_basket=dict(sex=f,head='bun',R=('up',dict(hand=(-.24,1.80,.06),palm=(.8,0,.2),grip='cup')),L=('down',dict(hand=(.32,.84,.08),grip='pinch')),legs='L',dress='peplos_open',neck=(0,0,0),seed=109,also='hat_basket(p)'),
 fr_wreath=dict(sex=f,head='bun',R=('crown',{}),L=('carry',{}),legs='R',dress='peplos',neck=(8,0,0),seed=110,hold=[('wreath','R')]),
 fr_torch=dict(sex=f,head='fillet',R=('staff_low',dict(hand=(-.30,1.12,.30))),L=('down',dict(hand=(.30,.86,.12),grip='pinch')),legs='R',dress='woman',neck=(6,0,0),seed=111,hold=[('torch','R',.42,.42,(-.10,1,.10))]),
 fr_rest=dict(sex=f,head='flowers',R=('hip',{}),L=('offer',dict(hand=(.36,1.10,.20),grip='relaxed',palm=(0,-1,0),fingers=(.2,-.3,.9),elbow=(.9,-.5,-.2))),legs=dict(hips=(.07,None,0),pelvis=(0,-7,0),spine=(0,9,0),legL=dict(foot=(.05,0,.02),yaw=6),legR=dict(foot=(.13,0,.16),yaw=-24,pitch=26)),dress='peplos_long',neck=(6,0,0),seed=112),
 fr_embrace=dict(sex=f,head='braids',R=('up',dict(hand=(-.36,1.38,.24),grip='relaxed',fingers=(-.6,.1,.6),palm=(-.2,-1,.1),elbow=(-.8,-.3,0))),L='down',legs='L',dress='woman_peplos',neck=(12,0,0),seed=85),
 fr_kneel=dict(sex=f,head='bun',R=('offer',dict(hand=(-.12,.80,.44))),L=('offer',dict(hand=(.12,.80,.44))),legs=dict(hips=(0,.42,0),pelvis=(4,0,0),legL=dict(foot=(.12,.0,.34),yaw=6),legR=dict(foot=(-.12,.03,-.42),pitch=66,knee=(-.1,-.6,1))),dress='peplos',neck=(12,0,0),chest=(12,0,0),seed=86),
 fr_box=dict(sex=f,head='flowers',R='box',L='box',legs='R',dress='peplos_open',neck=(10,0,0),seed=87,hold=[('box','LR',(.12,.055,.085))]),
 fr_jug=dict(sex=f,head='bun',R=('offer',dict(hand=(-.16,1.10,.40),grip='rod',palm=(.9,0,.1))),L=('carry',{}),legs='L',dress='peplos',neck=(14,0,0),seed=88,hold=[('jug','R',35)]),
 fr_dance_a=dict(sex=f,head='bun',R=('back',dict(hand=(-.44,1.00,-.24),grip='relaxed')),L=('shake',dict(hand=(.20,1.02,.42))),legs='walk',dress='peplos_long',neck=(8,0,14),seed=89,body=dict(weight=.45)),
 fr_dance_b=dict(sex=f,head='flowers',R=('back',dict(hand=(-.44,1.02,-.24),grip='relaxed')),L=('shake',dict(hand=(.20,1.02,.42))),legs='stride',dress='woman',neck=(4,0,-16),seed=90,body=dict(weight=.45)),
 fr_piper=dict(sex=m,head='short',R=('offer',dict(hand=(-.05,1.36,.30),grip='rod',palm=(1,0,0))),L=('offer',dict(hand=(.05,1.36,.30),grip='rod',palm=(-1,0,0))),legs='L',dress='driver',neck=(2,0,0),seed=91,body=slim,also='pipes(p)'),
 fr_driver=dict(sex=m,head='fillet',R=('offer',dict(hand=(-.10,1.16,.48),grip='rod',palm=(1,0,0))),L=('offer',dict(hand=(.12,1.12,.48),grip='rod',palm=(-1,0,0))),legs='plain',dress='driver',neck=(0,0,0),chest=(12,0,0),seed=92,body=slim),
 fr_athena=dict(sex=f,head='athena',R=('offer',dict(hand=(-.20,1.24,.40),grip='relaxed')),L=('staff',mirrored(UP)),legs='R',dress='peplos_long',neck=(4,0,0),seed=93,body=dict(muscle=.6),hold=[('spear','L',.13)],also='aegis(p)'),
 fr_hermes=dict(sex=m,head='fillet',R='staff_low',L='hip',legs='R',dress='rider',neck=(6,0,0),seed=94,body=slim,hold=[('herald','R')]),
)
T.DRESS['chlamys_tunic']=[('tunic',{}),('chlamys',{})]
def pipes(p):
    """Two pipes at the mouth of the player."""
    c=p.hp(0,-.27,.50);R=p.headR
    for x in(-1,1):e=c+R@V(x*.075,-.17,.34);p.add(S.rod(c,e,.0085,.011),'wood')
T.pipes=pipes

# --- the stone ------------------------------------------------------------------------------------------------
class Pinned(C.Slab):
    """No ground of its own: only the figures are stone, the dark wall shows between them."""
    size=property(lambda s:1.)
STRIPS={}
def strip(name,w,seed=1,h=.58,ppm=980):
    def keep(g):
        def make():
            s=Pinned(w,h,ppm,.006,seed,'bare');s.floor,s.cap,s.wall=.004,h,0;s.nobk=True;g(s);k=binary_opening(binary_closing(s.id>=0,iterations=2),iterations=1);l,n=label(k);c=np.bincount(l.ravel());c[0]=0
            s.mask=np.isin(l,np.flatnonzero(c>.0006*ppm*ppm));return s
        STRIPS[name]=make;return g
    return keep
def bare(line=None,hair='hair',band=None,both=None,**k):
    """Marble as it is; paint only on hair and eyes and along the hems."""
    g=dict(c='marble',line='marble');a=dict(g);b=dict(g)
    if line:b['border']=line;a['border']=both or line
    p=dict(k);p.setdefault('horse',dict(c='marble'));p.setdefault('locks',dict(c=hair if hair!='grey' else 'hair'));p.setdefault('stone',dict(c='marble'));p.setdefault('wood',dict(c='marble'));p.setdefault('cushion',dict(c='madder'));p.setdefault('leather',dict(c='marble'));p.setdefault('crag',dict(c='marble'))
    p['cloth1']=a;p['cloth2']=b;p.setdefault('bronze',dict(c='gold'));p['skin']='woman';p['head']=dict(c='woman',hair=hair,**({'band':band} if band else {}));return p
def put(s,what,x,scale,yaw=0,z=.012,y=None,paint=None,**k):
    return s.put(who(what) if isinstance(what,str) else what,(x,s.floor if y is None else y),scale,yaw,z,paint=paint or bare(),**{**dict(depth=.62),**k})
def on(name,*seats):return who(name)+[q for g in seats for q in things(g)]
def nurse():
    """She holds him by the shoulder and the thigh, he sits across her knees."""
    return on('fr_nurse',seat_rock)+P.turned(who('fr_lapboy'),-62,1.,(.04,.24,.20))
TALL,SIT=.322,.372
def horse(**k):return [P.part(v,t,{'eye':'horse','strap':'leather','bit':'bronze','mane':'locks'}.get(m,m),None,.004 if m!='horse' else 0.) for v,t,m in steed.steed(**k)]
REAR=dict(legs=((.30,-.85,-.45,-.4),(.80,-1.35,-.45,-.3),(.06,-.55,-.5,-.3),(.55,-1.50,-.60,-.3)),pitch=.42,neck=(.06,-.26),nod=-.42,tail=(-.45,-.25,-.1))
WALK=dict(legs=((.26,-.35,-.1,-.1),(.42,-.80,-.35,-.2),(-.28,.05,.25,.1),(-.18,.05,.1,.05)),neck=(.02,-.28),nod=-.42,tail=(-.12,-.05,0))
STAND=dict(legs=((.10,-.05,0,0),(0,0,0,0),(-.12,.05,.05,0),(.32,-.80,-.45,-.2)),neck=(.05,-.30),nod=-.50,tail=(-.05,0,.05))
RUN=[dict(legs=((.62,-1.0,-.4,-.3),(.72,-1.25,-.35,-.2),(-.45,.1,.5,.2),(.30,-1.0,-.5,-.3)),pitch=.16,neck=(.04,-.24),nod=-.40,tail=(-.60,-.35,-.15)),
     dict(legs=((-.40,.1,.5,.2),(.28,-.95,-.45,-.3),(.58,-.95,-.4,-.3),(.70,-1.2,-.3,-.2)),pitch=.14,neck=(-.02,-.16),nod=-.34,tail=(-.45,-.40,-.20))]

# Close groups with air between them: who belongs together overlaps, one behind the other.
BACK,FORE=dict(z=.004,depth=.46),dict(z=.032,depth=.66)
@strip('frieze-spear',1.66,seed=201)
def _(s):
    put(s,'fr_man_c',.330,TALL,128,**BACK,paint=bare('green','hair'));put(s,on('fr_elder',stool_),.225,SIT,64,.020,paint=bare('blue','grey'));put(s,'fr_spear',.500,TALL,-36,.018,paint=bare('red','fair'))
    put(s,'fr_stand_b',1.165,TALL,-30,**BACK,paint=bare('madder','fair'));put(s,things(breastplate),1.040,.300,18,.018,paint=bare(bronze=dict(c='gold'),leather=dict(c='red')));put(s,'fr_plate',.870,TALL,58,.026,paint=bare('blue','hair'));put(s,'fr_man_b',1.300,TALL,-50,**FORE,paint=bare('green','hair'))
@strip('frieze-yoke',2.12,seed=202)
def _(s):
    put(s,horse(**STAND),1.090,.268,84,.004,y=.012);put(s,horse(**WALK),1.050,.268,88,.034);put(s,things(T.chariot),.395,.262,82,.012,paint=bare(wood=dict(c='marble')));put(s,'fr_yoker',.640,.312,66,.052,paint=bare('red','fair'))
    put(s,'fr_driver',.360,.248,80,.018,y=.140,paint=bare('blue','hair','gold'));put(s,'fr_bridle',1.475,TALL,-72,.040,paint=bare('blue','hair'));put(s,'fr_torch',1.850,TALL,-52,**BACK,paint=bare('madder','hair'));put(s,'fr_jug',1.745,TALL,-40,.024,paint=bare('red','fair'))
@strip('frieze-strike',1.42,seed=203)
def _(s):
    put(s,'fr_striker',.560,.325,74,.004,paint=bare('red','hair'));put(s,horse(**REAR),.800,.236,84,.030);put(s,'fr_haste',.200,TALL,-62,.010,paint=bare('blue','fair'));put(s,'fr_youth_a',1.225,TALL,-60,**BACK,paint=bare('madder','fair'));put(s,'fr_man_a',1.115,TALL,-54,.022,paint=bare('green','hair'))
@strip('frieze-lead',1.86,seed=204)
def _(s):
    put(s,'fr_youth_a',.290,TALL,58,**BACK,paint=bare('blue','hair'));put(s,horse(**WALK),.700,.268,88,.016);put(s,'fr_leader',1.055,TALL,72,.038,paint=bare('red','fair'));put(s,'fr_man_b',1.560,TALL,-44,**BACK,paint=bare('blue','hair'));put(s,'fr_stand_a',1.420,TALL,-28,.024,paint=bare('madder','fair'))
@strip('frieze-whip',1.74,seed=205)
def _(s):
    put(s,things(pillar),.165,.330,8,.006);put(s,'fr_whipper',.480,TALL,72,.024,paint=bare('blue','hair'));put(s,horse(**RUN[0]),1.000,.262,86,.012);put(s,'fr_haste',1.545,TALL,62,**BACK,paint=bare('madder','fair'));put(s,'fr_spear',1.420,TALL,-54,.026,paint=bare('red','fair'))
@strip('frieze-altar',1.62,seed=206)
def _(s):
    put(s,'fr_lean',.300,TALL,60,.016,paint=bare('blue','grey'));put(s,things(T.altar),.560,.300,14,.010);put(s,'fr_box',.850,TALL,-48,**BACK,paint=bare('blue','hair'));put(s,'fr_jug',.745,TALL,-54,.030,paint=bare('red','fair'))
    put(s,'fr_basket',1.300,TALL,-44,**BACK,paint=bare('madder','fair'));put(s,'fr_man_a',1.190,TALL,-60,.022,paint=bare('madder','hair'))
@strip('frieze-child',1.62,seed=207)
def _(s):
    put(s,on('fr_sit_c',T.klismos),.235,SIT,58,.012,paint=bare('green','hair'));put(s,'fr_stand_d',.860,TALL,-40,**BACK,paint=bare('madder','fair'));put(s,'fr_mother',.620,TALL,22,.010,paint=bare('blue','hair'));put(s,'fr_child',.755,.300,-68,.036,paint=bare('red','fair'))
    put(s,'fr_rest',1.430,TALL,-34,**BACK,paint=bare('blue','fair'));put(s,nurse(),1.265,SIT,-48,.020,paint=bare('red','hair'))
@strip('frieze-seated',1.72,seed=208)
def _(s):
    put(s,on('fr_sit_b',T.throne),.240,SIT,52,.012,paint=bare('red','fair','gold'));put(s,'fr_stand_a',.780,TALL,-36,**BACK,paint=bare('madder','fair'));put(s,on('fr_sit_d',seat_rock),.620,SIT,-50,.022,paint=bare('blue','hair'))
    put(s,'fr_stand_b',1.390,TALL,-38,**BACK,paint=bare('blue','fair'));put(s,'fr_embrace',1.260,TALL,40,.022,paint=bare('green','hair'));put(s,'fr_turn',1.125,TALL,150,.006,paint=bare('madder','fair'))
@strip('frieze-apollo',1.76,seed=209)
def _(s):
    put(s,'fr_wreath',.310,TALL,58,**BACK,paint=bare('blue','hair'));put(s,on('fr_apollo',T.throne),.480,SIT,54,.022,paint=bare('red','fair','gold'));put(s,things(navel),.820,.330,0,.012);put(s,'fr_hermes',.985,TALL,-46,.024,paint=bare('green','hair'))
    put(s,'fr_stand_c',1.580,TALL,-52,**BACK,paint=bare('madder','hair'));put(s,on('fr_rise',T.throne),1.430,.335,-56,.020,paint=bare('madder','fair','gold'))
@strip('frieze-women',1.60,seed=210)
def _(s):
    for n,x,yw,c,h,k in(('fr_embrace',.290,28,'blue','fair',BACK),('fr_stand_a',.165,40,'red','hair',dict(z=.020)),('fr_stand_c',.425,-34,'green','hair',FORE),('fr_turn',1.000,-150,'madder','fair',BACK),('fr_stand_d',.880,34,'red','hair',dict(z=.022)),('fr_haste',1.330,-66,'blue','fair',dict(z=.010))):put(s,n,x,TALL,yw,**k,paint=bare(c,h))
@strip('frieze-pair',1.72,seed=211)
def _(s):
    put(s,horse(**RUN[1]),1.200,.258,85,.004,y=.014);put(s,horse(**RUN[0]),1.150,.258,87,.032);put(s,things(T.chariot),.480,.258,80,.014);put(s,'fr_driver',.440,.248,82,.020,y=.138,paint=bare('red','fair','gold'))
@strip('frieze-four',1.76,seed=212)
def _(s):
    for i,(x,z) in enumerate(((1.115,.002),(1.155,.014),(1.195,.028),(1.235,.044))):put(s,horse(**RUN[i%2]),x,.250,86-2*i,z,y=.016*(3-i)+.004,paint=bare(hair=('hair','fair','hair','fair')[i]))
    put(s,things(T.chariot),.455,.262,78,.022);put(s,'fr_athena',.365,.232,66,.016,y=.140,paint=bare('blue','hair','gold'));put(s,'fr_driver',.520,.244,82,.030,y=.140,paint=bare('red','fair'))
@strip('frieze-gifts',1.72,seed=213)
def _(s):
    put(s,'fr_athena',.200,TALL,46,.010,paint=bare('blue','hair','gold'));put(s,things(chest_),.480,.330,16,.010,paint=bare(cloth1=dict(c='marble')));put(s,'fr_stand_b',.830,TALL,-34,**BACK,paint=bare('madder','hair'));put(s,'fr_kneel',.690,.372,-66,.028,paint=bare('red','fair'))
    put(s,'fr_basket',1.355,TALL,-52,**BACK,paint=bare('blue','hair'));put(s,'fr_box',1.230,TALL,-48,.024,paint=bare('green','fair'))
@strip('frieze-king',1.70,seed=214)
def _(s):
    put(s,'fr_wreath',.120,TALL,54,**BACK,paint=bare('madder','fair'));put(s,on('fr_king',T.throne),.270,.366,58,.020,paint=bare('red','hair','gold'));put(s,'fr_hermes',.600,TALL,-40,.016,paint=bare('blue','fair'))
    put(s,'fr_two_a',1.050,TALL,58,**BACK,paint=bare('green','hair'));put(s,'fr_two_b',1.180,TALL,52,.026,paint=bare('madder','fair'));put(s,'fr_lean',1.450,TALL,-58,.014,paint=bare('red','grey'))
@strip('frieze-dance',1.72,seed=215)
def _(s):
    put(s,'fr_piper',.150,TALL,48,.010,paint=bare('red','hair'))
    for n,x,yw,c,h,z in(('fr_dance_a',.480,56,'blue','fair',.006),('fr_dance_b',.765,52,'madder','hair',.024),('fr_dance_a',1.050,60,'green','hair',.006),('fr_dance_b',1.335,46,'red','fair',.024)):put(s,n,x,TALL,yw,z,paint=bare(c,h))

if __name__=='__main__':
    from PIL import Image
    a=sys.argv[1:];out=os.path.join(here,'../../assets/reliefs')
    if a and a[0]=='--atlas':
        import pack;pack.atlas([n for n in STRIPS if os.path.exists(f'{N.WORK}/tile-{n}.npz')],out,sheet='friezes')
        # From afar the picture lies on the dark wall itself: a thicker block would show its pale rim from below.
        import json;p=f'{out}/friezes.json';d=json.load(open(p));[v['size'].__setitem__(3,.002) for v in d.values()];json.dump(d,open(p,'w'),separators=(',',':'))
    else:
        quick=bool(a) and a[0]=='--look';names=(a[1:] if quick else a) or list(STRIPS)
        for n in names:
            t=time.time()
            try:
                s=STRIPS[n]();C.finish(s);Image.fromarray(C.look(s)).save(f'{N.WORK}/look-{n}.png')
                if not quick:import pack;M=C.mesh(s,near=int(13000*s.w),middle=int(3400*s.w),grid=.0019);pack.save(s,M,n,out,texels=.80e6)
                print(n,s.W,s.H,'%.0f s'%(time.time()-t),flush=True)
            except Exception:
                import traceback;print('FAIL',n,traceback.format_exc()[-1500:],flush=True)
