"""Everybody who appears: one line each. R and L are the arms, hold what is in the hands, also what else belongs to them.
Nobody here is ever mirrored: a cloak lies on the left shoulder, a shield on the left arm, and the right hand pours."""
import inspect,re,os
import troupe as T,people as P
from troupe import *
m,f='m','f';boy=dict(age=.24);kid=dict(age=.1875);old=dict(age=.8,muscle=.45);big=dict(muscle=.8,weight=.6);slim=dict(muscle=.55,weight=.38);stout=dict(weight=.72,muscle=.5)
RIDE=dict(hips=(0,.96,0),pelvis=(4,0,0),legL=dict(foot=(.27,.22,.14),knee=(.5,0,1),pitch=-6),legR=dict(foot=(-.27,.22,.14),knee=(-.5,0,1),pitch=-6))
DINE=dict(hips=(0,.66,0),pelvis=(-34,0,10),spine=(6,0,14),legL=dict(foot=(.02,.62,.88),pitch=-50,knee=(.3,1,0)),legR=dict(foot=(-.08,.64,.60),knee=(-.1,1,.2),pitch=-20))
CAST=dict(
 # gods and heroes
 asklepios_sit=dict(sex=m,head='god',R='seat_offer',L='seat_staff',legs='sit',dress='lap',neck=(4,0,6),chest=(6,0,8),body=big,hold=[('phiale','R')],also='staff_snake(p,"L")'),
 asklepios=dict(sex=m,head='god',R='hip',L=('staff_low',dict(hand=(.31,1.10,.22))),legs='R',dress='himation_back',neck=(10,0,0),chest=(6,4,0),body=big,also='staff_snake(p,"L")'),
 asklepios_heal=dict(sex=m,head='god',R=('offer',dict(hand=(-.08,1.02,.56),palm=(.1,-1,.1),grip='flat')),L=('offer',dict(hand=(.12,1.10,.50),palm=(-.1,-1,.1),grip='flat')),legs='walk',dress='himation_back',neck=(28,0,0),chest=(12,0,0),spine=(8,0,0),body=big),
 hygieia=dict(sex=f,head='bun',R='veil',L='offer',legs='R',dress='woman',neck=(10,0,0),hold=[('phiale','L')]),
 hygieia_lean=dict(sex=f,head='diadem',R='carry',L='offer',legs='L',dress='peplos_long',neck=(8,0,10),hold=[('jug','R')]),
 demeter=dict(sex=f,head='veil',R='offer',L='staff',legs='R',dress='woman_peplos',neck=(6,0,0),body=dict(weight=.62),hold=[('sceptre','L')],also='hat_polos(p,.26)'),
 demeter_sit=dict(sex=f,head='diadem',R='seat_offer',L='seat_staff',legs='sit',dress='lap_peplos',neck=(6,0,4),body=dict(weight=.62),hold=[('sceptre','L'),('phiale','R')]),
 kore=dict(sex=f,head='bun',R='staff',L='carry',legs='L',dress='woman',neck=(8,0,0),hold=[('torch','R'),('torch','L',.42,.40,(0,1,.25))]),
 triptolemos=dict(sex=m,head='locks',R='offer',L='breast',legs='L',dress='himation',neck=(6,0,0),body=slim),
 athena=dict(sex=f,head='athena',R=('staff',dict(hand=(-.45,1.38,-.02),elbow=(-.9,-.4,-.6))),L='hip',legs='L',dress='peplos_long',neck=(4,0,0),body=dict(muscle=.6),hold=[('spear','R',.70)],also='aegis(p)'),
 athena_shake=dict(sex=f,head='athena',R='shake',L=('staff',dict(hand=(.45,1.38,-.02),elbow=(.9,-.4,-.6))),legs='R',dress='peplos_long',neck=(8,0,0),body=dict(muscle=.6),hold=[('spear','L',.68)],also='aegis(p)'),
 athena_crown=dict(sex=f,head='athena',R='crown',L=('staff',dict(hand=(.45,1.38,-.02),elbow=(.9,-.4,-.6))),legs='L',dress='peplos',neck=(14,0,0),body=dict(muscle=.6),hold=[('spear','L',.70),('wreath','R',.10,(0,-1,.3))],also='aegis(p)'),
 athena_sit=dict(sex=f,head='athena',R='seat_shake',L='seat_staff',legs='sit_low',dress='lap_peplos',neck=(6,0,4),body=dict(muscle=.6),seed=39,hold=[('spear','L',.55)]),
 athena_mourn=dict(sex=f,head='athena',R='hip',L=('high',dict(hand=(.10,1.55,.40),elbow=(.9,-.5,.3))),legs='L',dress='peplos',neck=(30,0,0),chest=(8,0,0),body=dict(muscle=.6),hold=[('staff','L',.16,None,'wood',.012,(0,0,.22))]),
 hera=dict(sex=f,head='diadem',R='shake',L='staff',legs='L',dress='woman',neck=(6,0,0),hold=[('sceptre','L')]),
 parthenos=dict(sex=f,head='braids',R='shake',L='down',legs='plain',dress='peplos_open',neck=(2,0,0),also='hat_polos(p)'),
 artemis=dict(sex=f,head='bun',R='offer',L='staff',legs='R',dress='peplos',neck=(8,0,0),body=dict(weight=.45),hold=[('phiale','R'),('torch','L',.46,.62,(0,1,.05))]),
 artemis_hunt=dict(sex=f,head='bun',R='carry',L=('offer',dict(hand=(.12,1.10,.44),grip='rod',palm=(-.9,.1,0))),legs='stride',dress='huntress',neck=(4,0,0),body=dict(weight=.42,muscle=.6),hold=[('bow','L'),('spear','R',1.05,.75,(.0,.55,.85))]),
 apollo=dict(sex=m,head='locks',R='offer',L=('belly',dict(hand=(.12,1.10,.28))),legs='L',dress='driver',neck=(4,0,0),body=slim,hold=[('phiale','R'),('lyre','L')]),
 hermes_lead=dict(sex=m,head='short',R='back',L='offer',legs='walk',dress='rider',neck=(2,0,-30),chest=(0,0,-14),body=slim,hold=[('herald','L')],also='hat_petasos(p,True)'),
 hermes=dict(sex=m,head='fillet',R='staff_low',L=('shake',dict(hand=(.10,1.08,.44))),legs='L',dress='rider',neck=(8,0,10),body=slim,hold=[('herald','R')],also='hat_petasos(p)'),
 nymph_a=dict(sex=f,head='bun',R='back',L=('shake',dict(hand=(.16,1.00,.44))),legs='walk',dress='woman',neck=(6,0,0),seed=5),
 nymph_b=dict(sex=f,head='braids',R=('back',dict(hand=(-.34,.92,-.26))),L=('shake',dict(hand=(.18,.96,.42))),legs='walk',dress='peplos_long',neck=(10,0,8),seed=8,also='hat_polos(p,.16)'),
 nymph_c=dict(sex=f,head='flowers',R='veil',L=('shake',dict(hand=(.16,.98,.44))),legs='walk',dress='woman_peplos',neck=(4,0,0),seed=11),
 mother=dict(sex=f,head='braids',R='seat_offer',L=('seat_staff',dict(hand=(.27,1.02,.16),fingers=(.1,.9,.3),palm=(-1,0,.2))),legs='sit',dress='lap_woman',neck=(0,0,0),body=dict(weight=.6),hold=[('phiale','R'),('tambourine','L')],also='hat_polos(p,.28)'),
 zeus_sit=dict(sex=m,head='god',R='seat_offer',L='seat_staff',legs='sit',dress='lap',neck=(2,0,6),chest=(4,0,6),body=big,seed=4,hold=[('phiale','R'),('sceptre','L')]),
 herakles_door=dict(sex=m,head='elder',R=('staff_low',dict(hand=(-.30,.98,.10))),L='hip',legs='R',dress='tunic',neck=(4,0,14),seed=41,body=dict(muscle=1.,weight=.74),hold=[('club','R',.0,(-.10,-1,.05))],also='skin_of_lion(p,"L")'),
 nymph_d=dict(sex=f,head='fillet',R=('back',dict(hand=(-.32,.98,-.28))),L=('shake',dict(hand=(.16,1.04,.44))),legs='walk',dress='peplos_open',neck=(0,0,-26),chest=(-3,0,0),seed=42),
 herakles=dict(sex=m,head='elder',R='staff_low',L=('belly',dict(hand=(.24,1.08,.28))),legs='R',dress='tunic',neck=(8,0,0),body=dict(muscle=1.,weight=.72),hold=[('club','R',0,(-.05,-1,.12))],also='skin_of_lion(p,"L")'),
 theseus=dict(sex=m,head='short',R='shake',L='staff_low',legs='L',dress='rider',neck=(4,0,0),body=dict(muscle=.8),hold=[('spear','L',.95)],also='hat_petasos(p,True)'),
 dionysos=dict(sex=m,head='god',R='offer',L=('staff',dict(hand=(.45,1.38,-.02),elbow=(.9,-.4,-.6))),legs='R',dress='mantle',neck=(4,0,0),body=dict(weight=.55),hold=[('kantharos','R'),('thyrsos','L')],also='hat_wreath(p)'),
 maenad_a=dict(sex=f,head='bun',R='high',L=('back',dict(hand=(.46,.86,-.22))),legs='stride',dress=[('peplos',dict(overfold=.44,width=2.7,flutes=40)),('chlamys',{})],neck=(-24,0,0),chest=(-8,0,0),body=dict(weight=.45),hold=[('thyrsos','R',.42,.55)]),
 maenad_b=dict(sex=f,head='fillet',R='carry',L='up',legs='walk',dress=[('chiton',dict(width=3.1))],neck=(12,0,14),chest=(10,0,0),body=dict(weight=.45),seed=6,hold=[('tambourine','L')]),
 maenad_c=dict(sex=f,head='flowers',R='down',L='high',legs='stride',dress='woman',neck=(10,0,-25),seed=9,body=dict(weight=.45),hold=[('thyrsos','L',.45,.75)]),
 dancer_a=dict(sex=f,head='bun',R='up',L=('down',dict(hand=(.44,.92,.05),fingers=(.7,-.7,0))),legs=dict(hips=(0,.90,0),legL=dict(foot=(.06,.0,.10),pitch=32),legR=dict(foot=(-.08,.12,-.22),pitch=50)),dress='huntress',neck=(6,0,8),body=dict(weight=.42),also='hat_basket(p)'),
 dancer_b=dict(sex=f,head='braids',R=('down',dict(hand=(-.44,.95,.08),fingers=(-.7,-.7,0))),L='up',legs=dict(hips=(0,.90,0),legR=dict(foot=(-.06,.0,.08),pitch=34),legL=dict(foot=(.10,.14,-.20),pitch=50)),dress='huntress',neck=(10,0,-10),seed=7,body=dict(weight=.42),also='hat_basket(p)'),
 nike=dict(sex=f,head='bun',R='offer',L='carry',legs='walk',dress='peplos_long',neck=(12,0,0), seed=12,body=dict(weight=.45),hold=[('jug','R',50)],also='wings(p,.55,.25,aft=-.62)'),
 nike_kneel=dict(sex=f,head='bun',R=('offer',dict(hand=(-.16,1.20,.40))),L=('high',dict(hand=(.26,1.50,.26))),legs='stride',dress='peplos_long',neck=(6,0,0),seed=13,body=dict(weight=.45),hold=[('wreath','R',.10,(0,-1,.3))],also='wings(p,.75,.50,"red")'),
 orpheus=dict(sex=m,head='locks',R=('veil',dict(hand=(-.13,1.42,.33),palm=(.3,0,1))),L='carry',legs='R',dress='rider',neck=(8,0,20),body=slim,hold=[('lyre','L')],also='hat_thracian(p)'),
 eurydice=dict(sex=f,head='veil',R='breast',L=('shake',dict(hand=(.10,1.34,.38),fingers=(-.2,.5,1),palm=(-.3,-1,.2))),legs='R',dress='peplos_long',neck=(14,0,-12),seed=14),
 pan=dict(sex=m,head='silen',R=('chin',dict(hand=(-.07,1.03,.30),fingers=(.5,.7,-.2),palm=(.4,0,-.9))),L=('chin',dict(hand=(.07,1.03,.30),fingers=(-.5,.7,-.2),palm=(-.4,0,-.9))),legs='sit_low',dress=[('tunic',dict(hem=.62,width=1.5))],neck=(8,0,0),chest=(8,0,0),seed=37,body=dict(muscle=.7),also='(horns(p),syrinx_at_lips(p))'),
 pan_child=dict(sex=m,head='youth',R='shake',L='down',legs='walk',dress='tunic_work',seed=38,body=kid,scale_head=.86,also='horns(p)'),
 # worshippers
 man_pray=dict(sex=m,head='citizen',R='pray',L='belly',legs='L',dress='himation',seed=1),
 man_pray2=dict(sex=m,head='elder',R='pray_low',L='breast',legs='R',dress='himation_low',seed=2,body=stout),
 old_pray=dict(sex=m,head='old',R='pray',L='staff_low',legs='L',dress='mantle',neck=(12,0,0),chest=(12,0,0),seed=3,body=old,hold=[('staff','L',.10)]),
 youth_pray=dict(sex=m,head='short',R='pray',L='belly',legs='R',dress='himation',seed=6,body=slim),
 woman_pray=dict(sex=f,head='bun',R='pray',L='offer',legs='R',dress='woman',seed=3),
 woman_pray2=dict(sex=f,head='veil',R='pray_low',L='belly',legs='L',dress='woman_peplos',seed=7,body=stout),
 woman_box=dict(sex=f,head='flowers',R='box',L='box',legs='R',dress='peplos_open',seed=9,hold=[('box','LR',(.13,.06,.09))]),
 girl=dict(sex=f,head='bun',R='pray_low',L='down',legs='plain',dress='peplos_open',seed=4,body=boy,scale_head=.86),
 boy=dict(sex=m,head='short',R='pray_low',L='belly',legs='plain',dress='himation_only',seed=5,body=boy,scale_head=.86),
 boy_lead=dict(sex=m,head='short',R='carry',L=('offer',dict(hand=(.16,.96,.40),grip='rod')),legs='walk',dress='tunic_work',seed=8,body=dict(age=.30)),
 patient=dict(sex=f,head='bun',R=('lap',dict(hand=(-.05,.80,.20))),L=('down',dict(hand=(.20,.70,.18))),legs=dict(hips=(0,.62,0),pelvis=(-62,0,0),spine=(4,0,0),legL=dict(foot=(.10,.66,.86),pitch=-60),legR=dict(foot=(-.10,.66,.80),pitch=-60)),dress=[('peplos',dict(overfold=.3)),('lap',dict(floor=.55))],neck=(18,0,40),seed=5),
 # on the graves
 lady_sit=dict(sex=f,head='bun',R='seat_pinch',L='lap',legs='sit_low',dress='lap_woman',neck=(16,0,0),seed=2),
 lady_shake=dict(sex=f,head='veil',R=('seat_shake',dict(hand=(-.05,1.03,.42))),L='lap',legs='sit_low',dress='lap_woman',neck=(4,0,0),seed=6,body=dict(weight=.62)),
 lady_bird=dict(sex=f,head='flowers',R=('seat_pinch',dict(hand=(-.06,1.08,.36))),L='lap',legs='sit_low',dress='lap_peplos',neck=(12,0,0),seed=8,hold=[('bird','R',.75,90)]),
 lady_child=dict(sex=f,head='veil',R=('seat_pinch',dict(hand=(-.10,1.12,.34))),L=('seat_offer',dict(hand=(.05,.86,.28))),legs='sit_low',dress='lap_woman',neck=(18,0,0),seed=10,body=dict(age=.72,weight=.6)),
 maid_box=dict(sex=f,head='short',R='box',L='box',legs='R',dress='peplos_open',neck=(12,0,0),seed=11,body=dict(weight=.45),hold=[('box','LR',(.12,.055,.085))]),
 maid_infant=dict(sex=f,head='mourner',R=('belly',dict(hand=(-.02,1.10,.30))),L=('belly',dict(hand=(.12,1.04,.30))),legs='L',dress='chiton',neck=(14,0,0),seed=12,also='swaddled(p,V(.03,1.16,.24),(.9,.35,.05),"swathe")'),
 mourner=dict(sex=f,head='mourner',R='chin',L='belly',legs='L',dress='woman_peplos',neck=(18,0,0),seed=13),
 man_shake=dict(sex=m,head='citizen',R=('shake',dict(hand=(-.05,1.06,.38))),L='breast',legs='L',dress='himation',neck=(8,0,0),seed=7),
 father_shake=dict(sex=m,head='old',R=('shake',dict(hand=(-.05,1.06,.38))),L='staff_low',legs='R',dress='himation_low',neck=(10,0,0),chest=(8,0,0),seed=8,body=old,hold=[('staff','L',.06)]),
 soldier=dict(sex=m,head='fillet',R=('shake',dict(hand=(-.05,1.06,.38))),L=('staff',dict(hand=(.46,1.38,.02),elbow=(.9,-.4,-.5))),legs='R',dress='rider',neck=(8,0,0),seed=40,body=dict(muscle=.7),hold=[('spear','L',.62)],also='hat_pilos(p)'),
 old_lean=dict(sex=m,head='old',R=('chin',dict(hand=(-.03,1.33,.33))),L=('staff_low',dict(hand=(.10,1.06,.34))),legs=dict(hips=(.04,None,-.05),pelvis=(12,-4,0),spine=(10,4,0),legL=dict(foot=(.10,0,.0),yaw=10),legR=dict(foot=(-.02,0,.16),yaw=-20,pitch=24)),dress='himation_low',neck=(16,0,0),chest=(12,0,0),seed=9,body=old,hold=[('staff','L',.05)]),
 man_dog=dict(sex=m,head='god',R=('offer',dict(hand=(-.10,.92,.44),grip='pinch',palm=(.4,-.8,.2))),L='staff_low',legs='R',dress='himation',neck=(24,0,0),chest=(12,0,0),seed=11,body=old,hold=[('staff','L',.05)]),
 hoplite=dict(sex=m,head='general',R='carry',L='shield',legs='walk',dress='tunic',neck=(2,0,0),seed=3,body=dict(muscle=.75),hold=[('spear','R',1.15,.75,(.0,.55,.85)),('shield','L',.42,(-.32,.05,1),'star')]),
 hoplite2=dict(sex=m,head='short',R=('staff',dict(hand=(-.45,1.38,-.02),elbow=(-.9,-.4,-.6))),L='shield',legs='L',dress='rider',neck=(6,0,0),seed=5,body=dict(muscle=.7),hold=[('spear','R',.62),('shield','L',.42,None,'wreath')],also='hat_pilos(p)'),
 spearman=dict(sex=m,head='fillet',R=('staff',dict(hand=(-.45,1.38,-.02),elbow=(-.9,-.4,-.6))),L='breast',legs='L',dress='rider',neck=(8,0,0),seed=5,body=dict(muscle=.7),hold=[('spear','R',.62)],also='hat_pilos(p)'),
 warrior=dict(sex=m,head='short',R='strike',L=('shield',dict(hand=(.16,1.20,.42))),legs='lunge',dress='tunic',neck=(-4,0,0),chest=(4,0,-16),seed=4,body=dict(muscle=.8),hold=[('spear','R',.95,.55,(.10,-.16,1)),('shield','L',.42,(-.34,.05,1),'rays')],also='hat_pilos(p)'),
 fallen=dict(sex=m,head='crest',R=('up',dict(hand=(-.34,1.14,.28),elbow=(-.9,.2,.2))),L=('down',dict(hand=(.40,.42,-.22),fingers=(.4,-.9,0),grip='flat')),legs=dict(hips=(0,.40,0),pelvis=(-16,0,0),spine=(4,0,0),legL=dict(foot=(.16,0,.52),yaw=14),legR=dict(foot=(-.14,.02,-.30),pitch=60,knee=(-.4,-.3,1))),dress='tunic',neck=(-16,0,0),chest=(0,0,-14),seed=6,body=dict(muscle=.75)),
 rider=dict(sex=m,head='short',R=('staff_low',dict(hand=(-.24,1.18,.20))),L=('belly',dict(hand=(.06,1.05,.36),grip='rod')),legs=RIDE,dress=[('tunic',dict(hem=.70)),('chlamys',{})],neck=(4,0,0),seed=6,body=slim),
 rider_strike=dict(sex=m,head='short',R='strike',L=('belly',dict(hand=(.06,1.05,.36),grip='rod')),legs=RIDE,dress=[('tunic',dict(hem=.70)),('chlamys',{})],neck=(14,0,0),chest=(8,0,-10),seed=7,body=slim,hold=[('spear','R',.95,.55,(.10,-.50,1))],also='hat_petasos(p)'),
 girl_doves=dict(sex=f,head='fillet',R=('belly',dict(hand=(-.02,1.12,.28),grip='cup')),L=('offer',dict(hand=(.10,1.24,.30))),legs='R',dress='peplos_open',neck=(24,0,0),seed=2,body=dict(age=.30,weight=.45),scale_head=.86,hold=[('bird','L',.80,190),('bird','R',.72,20)]),
 girl_doll=dict(sex=f,head='bun',R='offer',L='down',legs='L',dress='peplos_open',neck=(14,0,0),seed=15,body=boy,scale_head=.86),
 child_sit=dict(sex=m,head='short',R='seat_offer',L=('down',dict(hand=(.24,.42,-.10),grip='flat')),legs=dict(hips=(0,.20,0),pelvis=(-10,0,0),spine=(8,0,0),legL=dict(foot=(.16,.06,.42),knee=(.8,.4,1)),legR=dict(foot=(-.12,.06,.52),knee=(-.4,1,.6))),dress=[('tunic',dict(hem=.10))],neck=(-16,0,0),seed=16,body=kid,scale_head=.86),
 boy_toy=dict(sex=m,head='short',R=('carry',dict(hand=(-.26,.92,.26))),L='offer',legs='R',dress='himation_only',neck=(10,0,0),seed=17,body=boy,scale_head=.86,hold=[('bird','L',.8,20)]),
 athlete=dict(sex=m,head='fillet',R='give',L='down',legs='L',dress='himation',neck=(16,0,0),seed=18,body=dict(muscle=.75,weight=.45),hold=[('strigil','R')]),
 slave_boy=dict(sex=m,head='short',R='chin',L='belly',legs='R',dress='tunic_work',neck=(8,0,0),seed=19,body=boy,scale_head=.84,hold=[('flask','L')]),
 shoemaker=dict(sex=m,head='worker',R=('seat_offer',dict(hand=(-.06,1.06,.44))),L='lap',legs='sit_low',dress='lap',neck=(8,0,0),seed=20,body=old),
 potter=dict(sex=m,head='worker',R=('seat_offer',dict(hand=(-.12,.94,.46),palm=(.6,-.2,.2))),L=('seat_offer',dict(hand=(.12,.94,.46),palm=(-.6,-.2,.2))),legs='sit_low',dress='tunic_work',neck=(24,0,0),chest=(12,0,0),seed=21,body=dict(muscle=.8)),
 sailor=dict(sex=m,head='citizen',R='seat_chin',L='lap',legs='sit_low',dress=[('tunic',dict(hem=.56))],neck=(22,0,0),chest=(14,0,0),seed=22,body=slim),
 priestess=dict(sex=f,head='diadem',R='offer',L=('carry',dict(hand=(.30,1.02,.18))),legs='R',dress='woman',neck=(6,0,0),seed=23,also='temple_key(p,"L")'),
 lady_mirror=dict(sex=f,head='bun',R='breast',L=('offer',dict(hand=(.12,1.18,.36),grip='rod',palm=(-.8,.2,.2))),legs='L',dress='woman',neck=(12,0,0),seed=24,hold=[('mirror','L')]),
 youth_bird=dict(sex=m,head='locks',R=('high',dict(hand=(-.10,1.36,.52),elbow=(-.5,-.9,.2),grip='cup',palm=(.2,1,.2))),L='belly',legs='L',dress='himation',neck=(6,0,0),seed=25,body=slim,hold=[('bird','R',.8,180)]),
 poet=dict(sex=m,head='citizen',R=('seat_offer',dict(hand=(-.02,1.06,.42))),L='lap',legs='sit_low',dress='lap',neck=(10,0,0),seed=26),
 hero_dine=dict(sex=m,head='god',R=('up',dict(hand=(-.24,1.50,.10),grip='cup')),L=('belly',dict(hand=(.26,1.00,.12),grip='cup',elbow=(.4,-.6,-1))),legs=DINE,dress=[('lap',dict(floor=.55)),END_S],neck=(4,0,16),chest=(4,0,30),seed=27,body=big,hold=[('phiale','L')]),
 dionysos_dine=dict(sex=m,head='locks',R=('up',dict(hand=(-.24,1.46,.14),grip='rod')),L=('belly',dict(hand=(.26,1.00,.12),grip='cup',elbow=(.4,-.6,-1))),legs=DINE,dress=[('lap',dict(floor=.55)),END_S],neck=(2,0,10),chest=(4,0,30),seed=28,body=slim,hold=[('phiale','L')],also='hat_wreath(p)'),
 wife_couch=dict(sex=f,head='veil',R='seat_veil',L='lap',legs=dict(hips=(0,.66,0),pelvis=(-4,0,0),spine=(6,0,0),legL=dict(foot=(.11,.16,.40)),legR=dict(foot=(-.11,.16,.36))),dress='lap_woman',neck=(4,0,0),seed=29),
 cup_boy=dict(sex=m,head='short',R='offer',L='carry',legs='L',dress='tunic_work',seed=30,body=dict(age=.30),hold=[('jug','L')]),
 actor=dict(sex=m,head='citizen',R=('offer',dict(hand=(-.16,1.00,.40))),L='breast',legs='R',dress=[('chiton',dict(width=2.6,hem=.05))],seed=31),
 actor2=dict(sex=m,head='worker',R='down',L=('offer',dict(hand=(.20,1.02,.34))),legs='L',dress=[('chiton',dict(width=2.6,hem=.05)),('himation',dict(style='hips',hem=.35,apron=.2))],seed=32,hold=[('tambourine','L')]),
 rower=dict(sex=m,head='worker',R='oar',L=('oar',dict(hand=(.12,1.02,.44))),legs='sit_low',dress=[('himation',dict(style='hips',hem=.55,apron=.2,width=1.7))],neck=(4,0,0),chest=(10,0,0),seed=33,body=dict(muscle=.85,weight=.45)),
 driver=dict(sex=m,head='fillet',R=('offer',dict(hand=(-.12,1.10,.46),grip='rod',palm=(1,0,0))),L=('offer',dict(hand=(.12,1.08,.46),grip='rod',palm=(-1,0,0))),legs='plain',dress='driver',neck=(4,0,0),chest=(10,0,0),seed=34,body=slim),
 basile=dict(sex=f,head='bun',R='offer',L='veil',legs='plain',dress='woman',neck=(2,0,0),seed=35),
 dancer_arms=dict(sex=m,head='short',R='high',L=('shield',dict(hand=(.20,1.22,.40))),legs='stride',dress='tunic',neck=(0,0,0),chest=(0,0,-10),seed=36,body=dict(muscle=.75),hold=[('spear','R',.75,.6,(.0,.25,1)),('shield','L',.42,(-.30,.10,1),'wheel')],also='hat_pilos(p)'),
)
_h=os.path.dirname(os.path.abspath(__file__));MADE=''.join(open(f'{_h}/{n}.py').read() for n in('body','dress','heads','people'))   # what every figure is made with
def recipe(name):
    k=dict(CAST[name]);src=''.join(inspect.getsource(getattr(T,'hold_'+h[0])) for h in k.get('hold',()));a=k.get('also')
    if a:src+=''.join(inspect.getsource(getattr(T,n)) for n in sorted(set(re.findall(r'\b([a-z_]+)\(',a))) if hasattr(T,n) and n!='V')
    look=lambda x:re.sub(r'<function .*? at 0x[0-9a-f]+>','',repr(x));g=k.get('legs','L');d=k.get('dress','himation');return k,name+look(k)+look([arm(k.get('R','down'),'R'),arm(k.get('L','down'),'L'),g if isinstance(g,dict) else LEG[g],DRESS[d] if isinstance(d,str) else ''])+src+inspect.getsource(T.fig)+MADE
def who(name):
    k,key=recipe(name)
    def make():
        a=k.pop('also',None);return fig(**k,also=(lambda p:eval(a,{**vars(T),'p':p})) if a else None)
    return P.cached(key,make)
