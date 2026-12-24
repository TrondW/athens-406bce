"""The compositions, one function each. src/data/relief-types.js names the real relief each one follows and how sure it is.
On a votive slab gods are half as tall again as mortals, something stands between them (an altar, a clear gap),
and children go in front. Metres; x from the left edge, figures stand on the ledge of the frame.
python3.11 scenes.py NAME...   cuts them;   python3.11 scenes.py --sheet OUT.jpg NAME...   only paints a quick picture."""
import sys,os,time,numpy as np
import carve as C,troupe as T,people as P,shapes as S,native as N
from cast import who
unit=C.unit
V=T.V;things=T.things;SCENES={}
def ride(who_,pitch=0.,back=-.10,up=.13):
    """Somebody on the horse of T.horse(pitch=...): sits behind the withers and leans with it."""
    a=pitch/2*180/np.pi;R=T.B.turn([1,0,0],-a);o=V(0,.80,-.12);return [{**q,'v':((q['v']+V(0,up,back)-o)@R.T+o).astype(np.float32)} for q in who(who_)]
def scene(name,w,h,frame='naiskos',ground='blue',seed=1,px=1600,back=None,**fk):
    def keep(f):
        def make():
            s=C.Slab(w,h,px/max(w,h),back or .055*max(w,h)/.9,seed,ground);{'naiskos':s.frame_naiskos,'band':s.frame_band,'plain':s.frame_plain,'pediment':s.frame_pediment,'cave':s.frame_cave,'open':lambda **k:ledge(s,**k)}[frame](**{**({} if frame=='cave' else dict(d=.058*max(w,h))),**fk});f(s);return s
        SCENES[name]=make;return f
    return keep
def ledge(s,base=.035,d=.06):
    """No frame of its own: it stands in a shrine or on a base that has one."""
    s.lay(np.where(s.y<base*s.h,d,-1).astype(np.float32),'frame',c='marble',part='base');s.floor,s.cap,s.wall=base*s.h,s.h,0
def wear(c1=None,c2=None,hair='hair',band=None,cap=None,skin='man',**k):
    """Paint of one person: c1, c2 the inner and the outer garment, each a colour or (colour, border, dots)."""
    g=lambda c:dict(c=c) if isinstance(c,str) else dict(zip(('c','border','dots'),c));p=dict(k)
    if c1:p['cloth1']=g(c1)
    if c2:p['cloth2']=g(c2)
    p['skin']=skin;p['head']=dict(c=skin,hair=hair,**({'band':band} if band else {}),**({'cap':cap} if cap else {}));return p
w_=lambda *a,**k:wear(*a,**{'skin':'woman',**k})
def put(s,name,x,scale,yaw=0,z=.012,y=None,**k):return s.put(who(name) if isinstance(name,str) else name,(x,s.floor if y is None else y),scale,yaw,z,**k)
def on(name,*seats,**k):
    """Somebody with the chair, throne or rock they sit on: one block, turned together."""
    return who(name)+[q for f in seats for q in things(f)]
def head_of(s,x,y,scale,yaw,z,name='god',horns=None,paint=None):
    """Only a head, as the river god looks out of the rock."""
    t=T.Things();v,q=P.head(name);t.parts.append(P.part(v,q,'head',None,0.,head=name,canon=v.astype(np.float32)))
    if horns:[t.add(S.sweep(S.curve([(e*.20,.36,.18),(e*.42,.46,.20),(e*.56,.62,.24),(e*.50,.80,.28)],16),[.085,.080,.055,.010],12),'horn',c='pale') for e in(-1,1)]
    return s.put(t.parts,(x,y),scale,yaw,z,paint=paint,depth=.7)
def garland(s,x0,x1,y,drop,z,c='green'):
    t=T.Things();k=np.linspace(0,1,40);q=np.column_stack([x0+(x1-x0)*k,y-drop*4*k*(1-k),0*k+z]);t.add(S.sweep(q,.011*s.size,10),'leaf',c=c);return s.put(t.parts,(0,0),1.,0,z,floor=0)
OX=dict(ox=dict(c='brown'));SHEEP=dict(wool=dict(c='cream'));RED,BLUE='cinnabar','blue'
# --- gifts to the gods -----------------------------------------------------------------------------------------
@scene('asklepios-family',.98,.62,seed=3)
def _(s):
    put(s,'hygieia',.105,.292,34,.004,paint=w_(('cream','madder'),('madder','deep'),'fair','red'))
    put(s,on('asklepios_sit',T.throne),.255,.352,60,.014,paint=wear(None,('red','ochre'),band='gold'))
    put(s,things(T.altar),.490,.215,0,.010)
    put(s,'man_pray',.640,.214,-62,.008,paint=wear(None,('white','red')));put(s,'woman_pray',.735,.206,-55,.006,paint=w_(('sky','cream'),('ochre','red')))
    put(s,'boy',.592,.214,-66,.030,paint=wear(None,('green','cream')));put(s,'girl',.690,.212,-52,.030,paint=w_(('rose','red'),None))
    put(s,'woman_box',.835,.196,-66,.010,paint=w_(('cream','blue'),None));put(s,'old_pray',.905,.206,-48,.004,paint=wear(('purple','cream'),None,'grey'))
@scene('asklepios-mother',.60,.50,seed=5,ground='red',px=1450)
def _(s):
    put(s,'asklepios',.140,.238,42,.014,paint=wear(None,('white','blue'),band='gold'));put(s,'hygieia_lean',.262,.232,-18,.004,paint=w_(('blue','cream'),None,'fair'))
    put(s,'woman_pray2',.425,.186,-60,.010,paint=w_(('cream','red'),('ochre','deep')));put(s,'boy',.372,.186,-62,.026,paint=wear(None,('white','red')));put(s,'woman_box',.508,.176,-64,.008,paint=w_(('green','cream'),None))
@scene('asklepios-healing',.92,.56,seed=7)
def _(s):
    put(s,things(lambda t:T.couch(t,w=1.0,x0=.06)),.470,.250,0,.010,paint=dict(mattress=dict(c='red'),wood=dict(c='wood')));put(s,'patient',.465,.250,-84,.030,y=s.floor,paint=w_(('cream','red'),('green','cream'),'fair'),clip=lambda x,y:y>s.floor+.25*.50)
    put(s,'asklepios_heal',.700,.276,-64,.034,paint=wear(None,('madder','cream'),band='gold'));put(s,'hygieia',.840,.278,-40,.006,paint=w_(('cream','blue'),('blue','ochre')))
    put(s,'man_pray',.108,.206,58,.008,paint=wear(None,('white','deep')));put(s,'woman_pray2',.205,.200,54,.004,paint=w_(('ochre','red'),('purple','cream')));put(s,'girl',.160,.200,60,.030,paint=w_(('rose','cream'),None))
@scene('eleusis-three',.62,.94,'plain',seed=9,ground='blue',top=.045,base=.05)
def _(s):
    put(s,'demeter',.140,.468,58,.008,paint=w_(('cream','red'),('madder','ochre'),'fair',gold='gold'));put(s,'triptolemos',.318,.352,-30,.030,paint=wear(None,('red','cream'),'fair'));put(s,'kore',.492,.462,-62,.008,paint=w_(('sky','cream'),('ochre','red'),'fair'))
@scene('demeter-kore',.86,.58,seed=11)
def _(s):
    put(s,on('demeter_sit',lambda t:t.add(S.lathe([(1e-3,0),(.30,0),(.30,.06),(.27,.08),(.27,.44),(.30,.46),(.30,.52),(1e-3,.52)],(0,0,-.08),n=60),'wicker',c='ochre')),.205,.330,58,.016,paint=w_(('cream','red'),('purple','ochre'),'fair',band='gold'))
    put(s,'kore',.085,.282,40,.004,paint=w_(('sky','cream'),('madder','cream'),'fair'));put(s,things(lambda t:T.altar(t,fire=True)),.418,.200,0,.010)
    put(s,'woman_pray',.560,.205,-60,.008,paint=w_(('cream','deep'),('red','cream')));put(s,'man_pray2',.660,.206,-56,.006,paint=wear(None,('white','ochre')));put(s,'girl',.515,.204,-64,.030,paint=w_(('ochre','red'),None));put(s,'boy_lead',.610,.200,-62,.030,paint=wear(('green','cream'),None));put(s,'woman_box',.755,.196,-64,.008,paint=w_(('rose','deep'),None))
@scene('athena-family',.94,.62,seed=13)
def _(s):
    put(s,'athena',.170,.292,52,.012,paint=w_(('red','ochre'),None,'fair',cap='bronze',scales='green'));put(s,things(T.altar),.385,.205,0,.010)
    put(s,'boy_lead',.500,.205,-62,.030,paint=wear(('ochre','red'),None));put(s,T.beast('sheep_alert',mat='wool'),.470,.215,-86,.034,paint=dict(wool=dict(c='cream')))
    put(s,'man_pray',.600,.212,-60,.006,paint=wear(None,('white','deep')));put(s,'woman_pray',.700,.204,-56,.006,paint=w_(('cream','madder'),('blue','cream')));put(s,'girl',.650,.206,-60,.032,paint=w_(('madder','cream'),None));put(s,'youth_pray',.790,.206,-54,.006,paint=wear(None,('green','cream')));put(s,'woman_box',.870,.194,-66,.012,paint=w_(('sky','cream'),None))
@scene('athena-thinking',.34,.56,'plain',seed=15,ground='blue',px=1250,top=.035,base=.05)
def _(s):
    put(s,'athena_mourn',.145,.292,58,.012,paint=w_(('red','ochre'),None,'fair',cap='bronze'));s.put([P.part(*S.box((0,.36,0),(.105,.36,.07)),'stone'),P.part(*S.box((0,.735,0),(.125,.020,.085)),'stone')],(.272,s.floor),.292,0,.010)
@scene('artemis-girls',.90,.56,seed=17)
def _(s):
    put(s,'artemis',.150,.268,44,.012,paint=w_(('ochre','red'),None,'fair',band='gold'));put(s,T.beast('goat_standing',mat='goat'),.365,.215,-88,.030,paint=dict(goat=dict(c='brown')))
    put(s,things(T.altar),.305,.180,0,.004);put(s,'girl_doll',.455,.194,-62,.016,paint=w_(('ochre','cream'),None));put(s,'girl',.530,.186,-58,.022,paint=w_(('ochre','red'),None,'fair'));put(s,'woman_pray',.620,.200,-58,.006,paint=w_(('cream','blue'),('madder','cream')));put(s,'man_pray2',.720,.206,-54,.006,paint=wear(None,('white','red')));put(s,'boy',.675,.200,-62,.030,paint=wear(None,('sky','cream')));put(s,'woman_box',.815,.192,-64,.010,paint=w_(('green','cream'),None))
@scene('artemis-hunting',.44,.54,'plain',seed=19,ground='green',px=1250,top=.05,base=.05)
def _(s):
    put(s,'artemis_hunt',.235,.286,60,.014,paint=w_(('red','ochre'),None,'fair',band='gold'));put(s,T.beast('dog_standing',mat='dog'),.265,.290,88,.030,paint=dict(dog=dict(c='brown')))
@scene('nymphs-cave',.96,.60,'cave',seed=21,ground='deep',wall=.095,top=.12,base=.06)
def _(s):
    f=s.floor+.010
    put(s,'nymph_b',.200,.234,56,.010,y=f,paint=w_(('rose','cream'),None,'fair'));put(s,'nymph_c',.340,.234,46,.006,y=f,paint=w_(('cream','red'),('green','cream')));put(s,'nymph_a',.475,.234,58,.012,y=f,paint=w_(('ochre','deep'),('madder','cream'),'fair'))
    put(s,'hermes_lead',.615,.238,60,.014,y=f,paint=wear(('white','red'),('red','cream'),'hair'));put(s,things(lambda t:T.rock(t,w=.24,d=.20,h=.40,seed=4)),.735,.215,0,.014,y=f)
    head_of(s,.865,.250,.130,-50,.046,'god','bull',wear(hair='grey'));put(s,'pan',.838,.135,-30,.050,y=.318,paint=wear(('brown',),None));put(s,things(lambda t:T.rock(t,w=.42,d=.22,h=.46,seed=9)),.850,.135,0,.054,y=.312);put(s,T.beast('goat_grazing',mat='goat'),.115,.125,84,.046,y=.470,paint=dict(goat=dict(c='brown')))
@scene('pan-goats',.54,.44,'cave',seed=23,ground='sky',px=1350)
def _(s):
    put(s,on('pan',lambda t:T.rock(t,seed=6)),.285,.195,-18,.016,y=s.floor+.02,paint=wear(('green','cream'),None));put(s,T.beast('goat_standing',mat='goat'),.150,.155,72,.022,paint=dict(goat=dict(c='cream')));put(s,T.beast('goat_grazing',mat='goat'),.420,.150,-80,.026,paint=dict(goat=dict(c='brown')));put(s,things(lambda t:T.rock(t,w=.9,d=.2,h=.40,seed=14)),.455,.130,0,.014,y=.225);put(s,T.beast('goat_standing',mat='goat'),.435,.080,-66,.022,y=.272,paint=dict(goat=dict(c='brown')))
@scene('acheloos',.72,.52,'cave',seed=25,ground='blue',px=1450,wall=.10,top=.13)
def _(s):
    f=s.floor+.010;put(s,T.beast('ox_draft',mat='ox'),.225,.205,82,.008,y=f,paint=dict(ox=dict(c='brown')),clip=lambda x,y:x<.322);head_of(s,.332,.300,.108,66,.030,'god','bull',wear(hair='hair'))
    put(s,'man_pray',.530,.182,-60,.010,y=f,paint=wear(None,('white','deep')));put(s,'boy',.472,.182,-64,.028,y=f,paint=wear(None,('red','cream')));put(s,'woman_pray2',.612,.176,-56,.006,y=f,paint=w_(('ochre','red'),('sky','cream')))
@scene('river-son',1.05,.57,'plain',seed=27,ground='blue',top=.06,base=.06)
def _(s):
    # A crowd of gods, some turned to each other, and in the middle a mother who brings her little son to the river.
    put(s,on('apollo',lambda t:None),.075,.266,40,.006,paint=wear(('white','red'),('red','cream'),'fair',band='gold'));put(s,'hera',.190,.258,20,.002,paint=w_(('cream','blue'),('ochre','red'),'fair',band='gold'));put(s,'artemis',.300,.256,-14,.004,paint=w_(('green','cream'),None,'fair'))
    put(s,'woman_pray',.410,.232,58,.018,paint=w_(('rose','cream'),('madder','deep')));put(s,'boy',.490,.226,62,.034,paint=wear(None,('white','red'),'fair'));put(s,'man_shake',.600,.280,-56,.022,paint=wear(None,('sky','ochre'),'hair',band='green'))
    for n,x,k,yw,z,p in(('nymph_c',.700,.256,-10,.004,w_(('cream','red'),('green','cream'),'fair')),('demeter',.795,.258,-30,.006,w_(('madder','cream'),('cream','ochre'),'fair')),('hermes',.885,.262,16,.004,wear(('white','deep'),('ochre','red')))):put(s,n,x,k,yw,z,paint=p)
    put(s,T.beast('ox_draft',mat='ox'),1.03,.165,-84,.010,paint=dict(ox=dict(c='brown')),clip=lambda x,y:x>.955);head_of(s,.962,.330,.115,-58,.030,'god','bull',wear(hair='hair'))
@scene('hero-chariot',1.12,.72,'plain',seed=29,ground='blue',top=.045,base=.05)
def _(s):
    legs=[((.75,-1.1,-.4,-.3),(.85,-1.1,-.1,-.1),(-.45,.1,.5,.2),(.35,-.9,-.4,-.2)),((-.45,.1,.5,.2),(.35,-.9,-.4,-.2),(.75,-1.1,-.4,-.3),(.85,-1.1,-.1,-.1))]
    for i,(x,z) in enumerate(((.640,.002),(.676,.010),(.712,.020),(.748,.032))):put(s,T.horse(legs=legs[i%2],pitch=.16,neck=(-.10+.05*i,-.1),tail=(.5,.4,.2)),x,.246,86-2*i,z,y=s.floor+.020*(3-i)+.03,paint=dict(horse=dict(c=('horse','pale','chestnut','cream')[i]),mane=dict(c=('dark','ochre','dark','ochre')[i])))
    put(s,things(T.chariot),.285,.262,78,.022,y=s.floor+.01,paint=dict(wood=dict(c='cinnabar')));put(s,'theseus',.315,.262,54,.014,y=s.floor+.145,paint=wear(('white','red'),('red','cream')));put(s,'basile',.232,.244,20,.020,y=s.floor+.150,paint=w_(('cream','madder'),('ochre','red'),'fair'))
    put(s,'hermes_lead',1.000,.292,52,.004,y=s.floor+.02,paint=wear(('white','deep'),('blue','cream')))
@scene('hero-feast',.96,.60,seed=31)
def _(s):
    put(s,things(lambda t:T.couch(t,w=1.10,x0=-.10)),.600,.262,0,.008,paint=dict(mattress=dict(c='red')));put(s,'hero_dine',.655,.262,-78,.026,paint=wear(None,('madder','ochre'),band='gold'),clip=lambda x,y:y>s.floor+.262*.52)
    put(s,'wife_couch',.392,.262,34,.022,paint=w_(('cream','blue'),('green','cream'),'hair'));put(s,things(T.table),.590,.250,0,.040,paint=dict(wood=dict(c='wood')));put(s,things(lambda t:T.big_snake(t,rise=.42,r=.13)),.790,.190,0,.036)
    put(s,'cup_boy',.865,.238,-40,.012,paint=wear(('white','red'),None));put(s,'man_pray',.195,.186,56,.010,paint=wear(None,('white','deep')));put(s,'woman_pray',.115,.178,60,.012,paint=w_(('ochre','red'),('sky','cream')));put(s,'boy',.250,.184,60,.030,paint=wear(None,('green','cream')))
    # A window with the head of his horse: he was a rider.
    box=np.maximum(abs(s.x-.150)/.070,abs(s.y-.462)/.058);s.lay(np.where((box<1)&(box>.84),.018,-1).astype(np.float32),'frame',c='marble',part='window');put(s,T.horse(neck=(-.05,-.1),nod=-.25),.068,.150,76,.010,y=.245,paint=dict(horse=dict(c='chestnut'),mane=dict(c='dark')),clip=lambda x,y:np.maximum(abs(x-.150)/.070,abs(y-.462)/.058)<.84)
@scene('hero-horse',.86,.62,seed=33,ground='red')
def _(s):
    put(s,T.horse(legs=((.12,-.1,0,0),(-.15,.1,0,0),(-.1,0,0,0),(.35,-.7,-.3,-.2)),neck=(-.16,-.15)),.262,.236,86,.006,paint=dict(horse=dict(c='horse'),mane=dict(c='dark')));put(s,'theseus',.215,.288,44,.030,paint=wear(('white','red'),('red','cream'),'hair'))
    put(s,things(T.altar),.545,.178,0,.010);put(s,'man_pray',.665,.194,-60,.008,paint=wear(None,('white','deep')));put(s,'boy',.612,.194,-64,.030,paint=wear(None,('ochre','red')));put(s,'woman_pray',.752,.192,-56,.006,paint=w_(('cream','blue'),('green','cream')))
@scene('hero-rider',.80,.60,seed=35,ground='blue')
def _(s):
    kw=dict(legs=((.65,-1.0,-.5,-.4),(.75,-1.15,-.2,-.1),(-.35,.2,.4,.2),(.35,-.9,-.5,-.3)),pitch=.16,neck=(-.05,-.2),tail=(.6,.4,.2));put(s,T.horse(**kw)+ride('rider',.16),.290,.238,86,.014,paint=wear(('white','red'),('red','cream'),'hair',horse=dict(c='pale'),mane=dict(c='ochre')))
    put(s,things(T.altar),.505,.185,0,.010);put(s,'woman_pray',.610,.206,-58,.010,paint=w_(('cream','deep'),('madder','cream')));put(s,'man_pray2',.700,.206,-52,.006,paint=wear(None,('white','green')))
@scene('herakles-shrine',.72,.56,seed=37,px=1450)
def _(s):
    # Four pillars on three steps, a roof laid over their tops: the shrine of Herakles as reliefs show it (Boston 96.696).
    f=s.floor;t=T.Things()
    for i in range(3):t.add(S.box((0,.045+.09*i,0),(1.02-.09*i,.045,.62-.09*i)),'stone')
    for x in(-.62,.62):
        for z in(-.34,.34):t.add(S.lathe([(.075,.27),(.070,1.85),(.10,1.90),(.10,1.95),(1e-3,1.95)],(x,0,z),n=22),'stone')
    for z in(-.34,.34):t.add(S.box((0,2.01,z),(.78,.06,.09)),'stone')
    for x in(-.62,.62):t.add(S.box((x,2.01,0),(.09,.06,.42)),'stone')
    put(s,t.parts,.515,.200,-24,.004,paint=dict(stone=dict(c='marble',cover=.3)));put(s,'herakles',.335,.268,-24,.022,paint=wear(('white','red'),None,'hair',pelt=dict(c='ochre')))
    put(s,'boy_lead',.205,.182,60,.012,paint=wear(('green','cream'),None));put(s,T.beast('ox_draft',mat='ox'),.140,.150,84,.022,paint=dict(ox=dict(c='brown')));put(s,'man_pray',.072,.190,56,.004,paint=wear(None,('white','deep')))
@scene('dionysos-actors',.98,.58,seed=39,ground='blue')
def _(s):
    put(s,things(lambda t:T.couch(t,w=1.05,x0=-.10)),.720,.258,0,.008,paint=dict(mattress=dict(c='purple')));put(s,'dionysos_dine',.775,.258,-78,.026,paint=wear(None,('green','ochre'),'fair'),clip=lambda x,y:y>s.floor+.258*.52);put(s,'wife_couch',.520,.252,30,.020,paint=w_(('cream','madder'),('ochre','cream'),'fair'))
    for n,x,yw,z,p in(('actor',.350,54,.010,wear(('ochre','red'),None)),('actor2',.235,40,.014,wear(('cream','blue'),('green','cream'))),('actor',.110,58,.008,wear(('madder','cream'),None,'grey'))):put(s,n,x,.232,yw,z,paint=p)
    put(s,things(lambda t:T.comic_mask(t,(0,0,0),.28,(.6,0,.8),'god')),.402,.232,20,.030,y=s.floor+.225,paint=dict(head=dict(c='woman',hair='red')));put(s,things(lambda t:T.comic_mask(t,(0,0,0),.27,(-.3,0,.9),'old')),.052,.232,20,.030,y=s.floor+.185,paint=dict(head=dict(c='man',hair='grey')))
@scene('mother-of-gods',.36,.50,'pediment',seed=41,ground='red',px=1300,top=.20,base=.05,wall=.10)
def _(s):
    put(s,on('mother',T.throne,T.footstool),.180,.250,0,.012,paint=w_(('cream','red'),('blue','ochre'),'fair',tambourine='cream'));put(s,things(T.lion),.272,.172,-10,.030)
@scene('zeus-kindly',.62,.48,seed=43,px=1450)
def _(s):
    put(s,on('zeus_sit',T.throne),.170,.268,58,.014,paint=wear(None,('white','purple'),band='gold'));put(s,things(T.altar),.330,.160,0,.008);put(s,'old_pray',.430,.166,-58,.008,paint=wear(('sky','cream'),None,'grey'));put(s,'woman_pray2',.510,.160,-54,.008,paint=w_(('cream','red'),('ochre','deep')));put(s,'boy',.392,.164,-62,.024,paint=wear(None,('red','cream')))
@scene('snake-of-zeus',.36,.54,'pediment',seed=45,ground='red',px=1250,top=.18,base=.05)
def _(s):
    put(s,things(lambda t:T.big_snake(t,coils=3,r=.27,thick=.056,rise=1.02)),.122,.262,0,.012,paint=dict(snake=dict(c='olive')));put(s,'man_pray',.258,.150,-58,.010,paint=wear(None,('white','deep')));put(s,'woman_pray',.305,.140,-52,.004,paint=w_(('ochre','red'),None))
@scene('rowers',1.00,.40,'open',seed=47,ground='deep',base=.02,d=.02)
def _(s):
    # The upper bench of a trireme behind the outrigger: oarsmen in a row, oars slanting down through the frame (Lenormant relief).
    y=s.y;h=s.h;beam=lambda a,b,d,c='wood':s.lay(np.where((y>a)&(y<b),d*(1-.30*((y-(a+b)/2)/((b-a)/2))**2),-1).astype(np.float32),'hull',c=c)
    beam(.352,.392,.036);beam(.196,.216,.040,'cinnabar');beam(.128,.142,.034);beam(.060,.074,.030)
    for i in range(6):
        x=.115+i*.152;put(s,'rower',x,.205,84,.012,y=.045,paint=wear(None,('white','red'),('hair','fair','hair','dark','grey','hair')[i]),clip=lambda X,Y:Y>.206)
        s.lay(np.where((abs(s.x-x+.062)<.0085)&(y>.05)&(y<.36),.018,-1).astype(np.float32),'hull',c='wood')
    for k,(top,c) in enumerate(((.262,'ochre'),(.180,'pale'),(.110,'ochre'))):
        for i in range(8):
            x0=-.02+i*.152+k*.045;ln=x0+.10+(top-y)*.66;d=abs(s.x-ln);s.lay(np.where((d<.0068)&(y<top)&(y>.0),(.030 if k else .046)+.005*np.sqrt(np.clip(1-(d/.0068)**2,0,1)),-1).astype(np.float32),'oar',c=c)
@scene('potter-athena',.60,.52,'plain',seed=49,ground='red',px=1400)
def _(s):
    jar=[(1e-3,0),(.05,0),(.045,.03),(.05,.06),(.12,.15),(.165,.25),(.16,.34),(.10,.42),(.078,.48),(.085,.52),(.115,.545),(.10,.55),(1e-3,.54)]
    put(s,on('potter',T.stool),.180,.262,58,.012,paint=wear(('ochre','red'),None));t=T.Things();t.add(T.pot([(1e-3,0),(.11,0),(.09,.03),(.05,.08),(.045,.30),(.06,.35),(.20,.37),(.205,.40),(1e-3,.405)]),'wood');t.add(T.pot(jar,(0,.40,0)),'terracotta',c='red');put(s,t.parts,.322,.262,0,.012)
    put(s,'athena_crown',.468,.268,-56,.010,paint=w_(('blue','cream'),None,'fair',cap='bronze'));[put(s,things(lambda t:t.add(T.pot(np.array(jar)*.56),'terracotta',c='black' if i==1 else 'red')),.050+.058*i,.25,0,.010,y=.395) for i in range(3)];s.lay(np.where((s.y>.381)&(s.y<.395)&(s.x<.215),.018,-1).astype(np.float32),'frame',c='wood')
# --- headings of public decrees --------------------------------------------------------------------------------------
@scene('decree-samos',.60,.40,'plain',seed=51,ground='blue',px=1400,top=.10,base=.09)
def _(s):
    put(s,'hera',.215,.186,58,.012,paint=w_(('cream','red'),('madder','ochre'),'fair',band='gold'));put(s,'athena_shake',.372,.190,-58,.012,paint=w_(('red','ochre'),None,'fair',cap='bronze'));put(s,things(lambda t:T.tree(t,h=1.55,seed=5,spread=.4)),.505,.180,0,.004)
@scene('decree-methone',.60,.42,'plain',seed=53,ground='deep',px=1400,top=.09,base=.09)
def _(s):
    put(s,on('athena_sit',lambda t:T.rock(t,w=.36,d=.28,h=.50,seed=12)),.190,.232,60,.014,paint=w_(('red','ochre'),('blue','cream'),'fair',cap='bronze'));put(s,'artemis_hunt',.395,.196,-56,.012,paint=w_(('ochre','red'),None,'fair'));put(s,T.beast('dog_standing',mat='dog'),.455,.200,-86,.028,paint=dict(dog=dict(c='brown')))
@scene('decree-treasurers',.66,.46,'plain',seed=55,ground='blue',px=1450,top=.08,base=.07)
def _(s):
    put(s,'athena',.165,.206,52,.012,paint=w_(('cream','red'),None,'fair',cap='bronze'));put(s,things(lambda t:T.tree(t,h=1.95,seed=3)),.330,.196,0,.006);put(s,'man_dog',.505,.212,-54,.012,paint=wear(None,('red','ochre'),'hair'))
@scene('decree-neapolis',.52,.38,'plain',seed=57,ground='red',px=1300,top=.10,base=.09)
def _(s):
    put(s,'parthenos',.165,.122,40,.012,paint=w_(('ochre','red'),None,'fair'));put(s,'athena_shake',.330,.182,-54,.012,paint=w_(('blue','cream'),None,'fair',cap='bronze'))
@scene('decree-rheitoi',.76,.46,'naiskos',seed=59,ground='blue',px=1500)
def _(s):
    for n,x,k,yw,z,p in(('demeter',.125,.222,30,.010,w_(('cream','red'),('madder','cream'),'fair')),('kore',.285,.222,-6,.006,w_(('sky','cream'),('ochre','red'),'fair')),('triptolemos',.455,.178,40,.016,wear(None,('white','red'))),('athena_shake',.605,.222,-56,.010,w_(('red','ochre'),None,'fair',cap='bronze'))):put(s,n,x,k,yw,z,paint=p)
@scene('decree-crown',.52,.40,'plain',seed=61,ground='sky',px=1350,top=.09,base=.09)
def _(s):
    put(s,'athena_crown',.190,.186,56,.012,paint=w_(('red','ochre'),None,'fair',cap='bronze'));put(s,'man_pray2',.345,.128,-58,.014,paint=wear(None,('white','deep')))
# --- on the graves ----------------------------------------------------------------------------------------------------
@scene('grave-charge',.66,1.02,'pediment',seed=63,ground='blue')
def _(s):put(s,'warrior',.300,.430,64,.020,paint=wear(('red','ochre'),None,'hair',bronze='bronze',shield=dict(c='cream',sign='red')))
@scene('grave-two-hoplites',.74,1.30,'open',seed=65,ground='red',px=1800)
def _(s):
    put(s,'hoplite',.440,.650,60,.006,paint=wear(('white','deep'),None,'hair',shield=dict(c='blue',sign='cream')));put(s,'spearman',.235,.650,44,.036,paint=wear(('ochre','red'),('red','cream'),'hair'))
@scene('grave-horseman',1.02,1.18,'pediment',seed=67,ground='blue',px=1700,top=.15)
def _(s):
    kw=dict(legs=((.55,-1.05,-.5,-.4),(1.05,-1.35,-.2,-.1),(.75,-1.15,-.5,-.4),(1.30,-1.55,-.2,-.1)),pitch=.42,neck=(.02,-.15),nod=-.45,tail=(.7,.5,.3));f=s.floor+.02
    put(s,things(lambda t:T.rock(t,w=1.1,d=.3,h=.16,seed=8)),.55,.40,0,.004);put(s,'fallen',.665,.415,-56,.018,y=f,paint=wear(('ochre','red'),None,'hair'));put(s,T.horse(**kw)+ride('rider_strike',.42,-.06,.15),.455,.430,84,.034,y=f+.015,paint=wear(('white','red'),('red','cream'),'hair',horse=dict(c='horse'),mane=dict(c='dark')))
@scene('grave-doves',.42,.82,'plain',seed=69,ground='deep',px=1500,top=.05,base=.045)
def _(s):put(s,'girl_doves',.185,.545,58,.014,paint=w_(('cream','madder'),None,'fair'))
@scene('grave-children',.62,1.04,'pediment',seed=71,ground='blue',px=1600)
def _(s):
    put(s,'girl_doll',.255,.520,56,.014,paint=w_(('ochre','red'),None,'hair'));put(s,'child_sit',.420,.500,-50,.030,paint=wear(('white','deep'),None,'fair'));put(s,T.beast('pigeon_perched',mat='bird'),.402,.36,60,.030,y=s.floor+.455,paint=dict(bird=dict(c='pale')))
@scene('grave-athlete',.70,1.32,'pediment',seed=73,ground='red',px=1800,top=.14)
def _(s):
    put(s,'athlete',.275,.612,38,.014,paint=wear(None,('white','deep'),'hair',band='red'));put(s,'slave_boy',.545,.480,-48,.024,paint=wear(('ochre',),None,'hair'))
@scene('grave-old-man',.64,1.32,'plain',seed=75,ground='blue',px=1800,top=.055,base=.035)
def _(s):
    put(s,'old_lean',.315,.700,52,.014,paint=wear(None,('madder','cream'),'grey'));put(s,T.beast('dog_standing',mat='dog'),.420,.62,-78,.034,paint=dict(dog=dict(c='brown')))
@scene('grave-shoemaker',.68,1.06,'pediment',seed=77,ground='blue',px=1650)
def _(s):
    put(s,on('shoemaker',T.klismos),.275,.545,58,.014,paint=wear(None,('green','cream'),'hair'));put(s,things(lambda t:T.shoe(t,s=1.25,mat='wood',c='ochre')),.462,.545,8,.036,y=s.floor+.545*1.055);put(s,'girl_doll',.480,.340,-54,.022,paint=w_(('rose','cream'),None,'fair'));put(s,'girl',.120,.300,54,.030,paint=w_(('ochre','red'),None))
@scene('grave-toddler',.46,.74,'pediment',seed=79,ground='red',px=1400)
def _(s):
    put(s,'boy_toy',.205,.420,52,.014,paint=wear(None,('white','red'),'fair'));put(s,T.beast('dog_resting',mat='dog'),.320,.40,-60,.030,paint=dict(dog=dict(c='cream')));t=T.Things();T.wheel(t,(0,.07,0),.07,(0,0,1));t.add(S.rod((0,.07,.02),(-.20,.62,.02),.008),'wood');put(s,t.parts,.108,.42,0,.030,paint=dict(wood=dict(c='cinnabar')))
@scene('grave-sailor',.66,.92,'plain',seed=81,ground='blue',px=1500,top=.055,base=.05)
def _(s):
    # The man lost at sea on the bow of his ship, head in his hand (stele of Demokleides); ram, cheek timber and eye as on the ship reliefs.
    f=s.floor;P_=lambda *q:[(x,y+f) for x,y in q];L=lambda q,n=50:S.curve([(x,y+f,0) for x,y in q],n)[:,:2]
    C.drawn(s,P_((-.05,.02),(-.05,.405),(.20,.402),(.40,.425),(.452,.47),(.470,.43),(.452,.36),(.448,.30),(.470,.245),(.49,.21),(.49,.02)),.012,.030,'hull',c='wood')
    C.stroke(s,L([(.440,.42),(.470,.50),(.488,.585),(.470,.665),(.415,.700),(.372,.672),(.388,.632)]),[.034,.028,.022,.018,.014,.011,.013],.010,'hull',c='wood')
    for q,r,c in(([(-.05,.398),(.20,.394),(.40,.415),(.458,.455)],.011,'cinnabar'),([(-.05,.318),(.25,.316),(.458,.330)],.010,'wood'),([(-.05,.236),(.25,.236),(.480,.232)],.013,'wood')):C.stroke(s,L(q),r,.036,'hull',c=c)
    C.stroke(s,L([(.455,.200),(.53,.196),(.612,.192)]),[.040,.034,.026],.014,'bronze',c='bronze')
    for e in(-.016,0,.016):C.stroke(s,L([(.52,.196+e*1.25),(.622,.192+e*1.4)],20),[.006,.0075],.036,'bronze',c='bronze')
    C.drawn(s,P_((.335,.352),(.335,.402),(.392,.410),(.400,.360)),.040,.008,'hull',c='cinnabar')
    C.drawn(s,[tuple(p) for p in np.vstack([L([(.345,.285),(.385,.312),(.436,.288)],24),L([(.436,.288),(.395,.262),(.345,.285)],24)])],.0435,.006,'white',c='white');C.stroke(s,L([(.392,.2865),(.3925,.2865)],2),[.0125,.0125],.0425,'black',c='black')
    y=s.y-f;w=.105+.011*np.sin(s.x*41+.6)+.004*np.sin(s.x*97);v=(y-w)/.024;s.lay(np.where(y<w,.040+.007*(1-abs((v%1)*2-1)**1.6)-.010*np.clip(-v/5,0,1),-1).astype(np.float32),'sea',c='deep')
    put(s,'sailor',.150,.335,62,.044,y=f+.235,paint=wear(('white','red'),None,'hair'));put(s,things(lambda t:T.lone_shield(t,out=(.10,.30,1),R_=.36,device='star')),.300,.24,0,.040,y=f+.480,paint=dict(shield=dict(c='cinnabar',sign='cream')))
@scene('grave-farewell',.86,1.34,'open',seed=83,ground='blue',px=1800)
def _(s):
    put(s,on('lady_shake',T.klismos,T.footstool),.262,.690,58,.016,paint=w_(('cream','madder'),('madder','deep'),'hair'));put(s,'man_shake',.655,.680,-56,.014,paint=wear(None,('white','deep'),'hair'));put(s,'mourner',.452,.590,14,.0,paint=w_(('sky','cream'),('ochre','red'),'hair'))
@scene('grave-father',.84,1.34,'open',seed=85,ground='red',px=1800)
def _(s):
    put(s,'father_shake',.235,.690,54,.012,paint=wear(None,('white','deep'),'grey'));put(s,things(lambda t:T.lone_shield(t,out=(-.35,.12,1),R_=.42,device='star')),.700,.690,0,.004,y=s.floor+.29,paint=dict(shield=dict(c='blue',sign='cream')));put(s,'soldier',.575,.680,-50,.014,paint=wear(('ochre','red'),('red','cream'),'hair'))
@scene('grave-grandmother',.68,1.16,'pediment',seed=87,ground='blue',px=1700)
def _(s):
    put(s,on('lady_child',T.klismos,T.footstool),.300,.610,56,.014,paint=w_(('cream','deep'),('purple','cream'),'grey',cap='madder'));t=T.Things();T.swaddled(t,V(0,0,0),(.75,.45,.1),'swathe');put(s,t.parts,.425,.60,30,.040,y=s.floor+.60*.98,paint=dict(swathe=dict(c='cream'),head=dict(c='woman',hair='fair')))
@scene('grave-newborn',.86,1.34,'open',seed=89,ground='deep',px=1800)
def _(s):
    put(s,on('lady_sit',T.klismos,T.footstool),.255,.715,58,.016,paint=w_(('cream','red'),('green','cream'),'hair',band='red'));put(s,'maid_infant',.620,.650,-52,.012,paint=w_(('ochre','red'),None,'hair',swathe='cream'))
@scene('grave-priestess',.58,1.30,'pediment',seed=91,ground='red',px=1800,top=.14)
def _(s):put(s,'priestess',.268,.590,34,.014,paint=w_(('cream','deep'),('madder','ochre'),'hair',band='gold'))
@scene('grave-cat',.72,1.24,'plain',seed=93,ground='blue',px=1750,top=.09,base=.04)
def _(s):
    put(s,'youth_bird',.265,.640,50,.014,paint=wear(None,('white','red'),'fair'));put(s,things(lambda t:(t.add(S.box((0,.36,0),(.13,.36,.12)),'stone'),t.add(S.box((0,.735,0),(.155,.02,.14)),'stone'))),.600,.52,-10,.010);put(s,T.beast('cat_resting',mat='cat'),.600,.62,-64,.016,y=s.floor+.52*.755,paint=dict(cat=dict(c='grey')));put(s,'slave_boy',.475,.350,-36,.034,paint=wear(('ochre',),None,'hair'))
@scene('grave-mirror',.46,1.06,'plain',seed=95,ground='deep',px=1650,top=.07,base=.045)
def _(s):put(s,'lady_mirror',.200,.545,48,.014,paint=w_(('sky','cream'),('ochre','red'),'fair',band='red'))
@scene('grave-poet',.70,1.02,'plain',seed=97,ground='red',px=1600,top=.075,base=.05)
def _(s):
    put(s,on('poet',T.klismos,T.footstool),.250,.545,58,.014,paint=wear(None,('white','purple'),'grey'))
    for (x,y),n,h,yw in(((.560,.60),'old','grey',-50),((.565,.36),'god','red',-46)):put(s,things(lambda t:T.comic_mask(t,(0,0,0),.30,(0,0,1),n)),x,.42,yw,.020,y=y,paint=dict(head=dict(c='woman' if n=='god' else 'man',hair=h)))
    s.lay(np.where((s.x>.49)&((abs(s.y-.505)<.008)|(abs(s.y-.262)<.008)),.024,-1).astype(np.float32),'frame',c='marble');put(s,things(lambda t:T.comic_mask(t,(0,0,0),.27,(0,0,1),'worker')),.398,.42,40,.034,y=s.floor+.545*1.16,paint=dict(head=dict(c='man',hair='black')))
@scene('grave-seated-bird',.72,1.10,'pediment',seed=99,ground='blue',px=1700)
def _(s):
    put(s,on('lady_bird',T.klismos,T.footstool),.280,.580,56,.014,paint=w_(('ochre','red'),('sky','cream'),'fair',bird='pale'));put(s,'maid_box',.590,.372,-52,.010,paint=w_(('cream',),None,'hair'))
def vase_field(s,cx,y0,h,prof,z):
    """A vase standing out from the slab like half a pot: profile (radius, height) in parts of its own height."""
    p=S.curve(prof,200);p=p[np.maximum.accumulate(p[:,1])<=p[:,1]+1e-9];r=np.interp((s.y-y0)/h,p[:,1],p[:,0],left=0,right=0)*h;d=abs(s.x-cx);return np.where(d<r,z*np.sqrt(np.clip(1-(d/np.maximum(r,1e-6))**2,0,1))**.8+.006,-1).astype(np.float32),r
LOUTRO=[(.085,0),(.090,.018),(.050,.040),(.040,.055),(.062,.090),(.112,.170),(.150,.270),(.160,.360),(.140,.450),(.085,.520),(.050,.560),(.040,.630),(.038,.760),(.050,.840),(.085,.890),(.120,.915),(.122,.930)]
@scene('grave-loutrophoros',.62,1.42,'plain',seed=101,ground='bare',px=1800,top=.035,base=.03,back=.09)
def _(s):
    cx,y0,h=.31,s.floor+.01,1.27;z,r=vase_field(s,cx,y0,h,LOUTRO,.060);s.lay(z,'vase',c='marble')
    for e in(-1,1):t=T.Things();t.add(S.sweep(S.curve([(e*.098,.500*h,0),(e*.128,.56*h,0),(e*.118,.66*h,0),(e*.105,.78*h,0),(e*.118,.86*h,0),(e*.100,.900*h,0)],40),[.010,.013,.012,.010,.008],10),'vase',c='marble');put(s,t.parts,cx,1.,0,.012,y=y0)
    b=dict(floor=.0);top=s.z.copy();q=C.Slab(s.w,s.h,s.ppm,s.back,7,'bare');q.floor=y0+h*.198;put(q,'father_shake',cx-.080,.180,52,.0,paint=wear(None,('white','deep'),'grey'),**b);put(q,'soldier',cx+.028,.180,-50,.0,paint=wear(('ochre','red'),('red','cream'),'hair'),**b);put(q,'mourner',cx+.120,.166,-44,-.004,paint=w_(('cream','red'),('madder','cream')),**b)
    k=(q.id>=0)&(z>0);n=len(s.mats);s.mats+=q.mats;s.z=np.where(k,top+np.clip(q.z,.0,.02)*1.1,s.z).astype(np.float32);s.id=np.where(k,q.id+n,s.id).astype(np.int16);s.uv[k]=q.uv[k]
    yy=(s.y-y0)/h
    for a,b_,c,num in((.185,.198,'red',0),(.455,.468,'red',0)):m=(yy>a)&(yy<b_)&(z>0);i=s.mat(kind='stripe',scale=1,c=c);s.id[m]=i
    m=(yy>.468)&(yy<.525)&(z>0);u=np.arcsin(np.clip((s.x-cx)/np.maximum(r,1e-4),-1,1))*7;i=s.mat(kind='stripe',scale=1,c='deep');s.id[m&(abs((u%1)-.5)<.30)&(yy<.475+.045*(1-abs((u%1)-.5)*2)**.5)]=i;m=(yy>.12)&(yy<.18)&(z>0);i=s.mat(kind='stripe',scale=1,c='red');s.id[m&(abs((u%1)-.5)<.28*(1-(yy-.12)/.07))]=i
def palmette(s,cx,cy,r,z,c1,c2,n=9,down=False):
    """A fan of petals over two scrolls."""
    x=s.x-cx;y=(s.y-cy)*(-1 if down else 1);a=np.arctan2(x,y);q=np.hypot(x,y);wa=np.pi*.86;k=np.floor((a+wa)/(2*wa)*n).clip(0,n-1);u=(a+wa)/(2*wa)*n-k-.5;R_=r*(1-.34*(abs(k-(n-1)/2)/((n-1)/2))**1.6);t=q/R_;half=.40*np.sqrt(np.clip(1-((t-.70)/.31)**2,0,1))*(t>.70)+.40*np.clip(t/.70,0,1)**.55*(t<=.70);m=(abs(a)<wa)&(t<1.0)&(t>.16)&(abs(u)<half);h=z*(.55+.45*np.cos(u/np.maximum(half,.02)*np.pi/2)**.6)*(.55+.45*t)
    for i in range(2):s.lay(np.where(m&(k%2==i),h,-1).astype(np.float32),'petal',c=(c1,c2)[i])
    s.lay(np.where(q<r*.20,z*np.sqrt(np.clip(1-(q/(r*.2))**2,0,1))+.002,-1).astype(np.float32),'petal',c='gold')
def scroll(s,cx,cy,r,z,c,turn=1,start=0.):
    x=(s.x-cx)*turn;y=s.y-cy;q=np.hypot(x,y);a=np.arctan2(y,x)-start;w=q/r;ph=(w*2.6-a/(2*np.pi))%1;m=(q<r)&(q>r*.10)&(abs(ph-.5)<.30);s.lay(np.where(m|(q<r*.12),z*(.6+.4*np.cos((ph-.5)/.30*np.pi/2)),-1).astype(np.float32),'petal',c=c)
def rosette(s,cx,cy,r,z,c1,c2,n=8):
    a=np.arctan2(s.x-cx,s.y-cy);q=np.hypot(s.x-cx,s.y-cy)/r;k=np.floor(a/(2*np.pi)*n)%n;u=(a/(2*np.pi)*n)%1-.5;m=(q<1-.22*abs(u*2)**2)&(q>.2)&(abs(u)<.44)
    for i in range(2):s.lay(np.where(m&(k%2==i),z*(1-abs(u))*(.7+.3*q),-1).astype(np.float32),'petal',c=(c1,c2)[i])
    s.lay(np.where(q<.24,z*1.1,-1).astype(np.float32),'petal',c='gold')
@scene('grave-palmette',.46,1.90,'open',seed=103,ground='bare',px=1900,base=.02,d=.012,back=.10)
def _(s):
    h=1.42;c=s.w/2;x,y=s.x,s.y;top=h+.02+.42*np.sqrt(np.clip(1-((x-c)/(c*1.02))**2,0,1));s.mask&=y<top;s.lay(np.where((y>h)&(y<h+.022),.020,-1).astype(np.float32),'frame',c='marble',part='epistyle');g=(y>h+.022)&(y<top);i=s.mat(kind='field',scale=1,c='deep',cover=.88);s.id[g&(s.id<0)]=i
    palmette(s,c,h+.17,.265,.026,'cinnabar','ochre',11);scroll(s,c-.105,h+.095,.082,.022,'cream',1,.6);scroll(s,c+.105,h+.095,.082,.022,'cream',-1,.6);palmette(s,c,h+.075,.050,.018,'green','cream',5,True)
    for e in(-1,1):rosette(s,c+e*.105,1.12,.068,.022,'cinnabar','cream')
    for yy,cl in((1.30,'deep'),(1.235,'cinnabar')):i=s.mat(kind='stripe',scale=1,c=cl);s.id[(abs(y-yy)<.009)&(s.id<0)]=i
    s.band=(c,1.268,.40,.030)
    # A wool band painted round the shaft, its ends hanging.
    i=s.mat(kind='stripe',scale=1,c='madder',cover=.75);m=(abs(y-(.80+.030*np.sin(x*9)))<.016)|((abs(x-(c-.05-.02*np.sin(y*16)))<.010)&(y<.80)&(y>.52))|((abs(x-(c+.03+.02*np.sin(y*14+1)))<.010)&(y<.80)&(y>.58));s.id[m&(s.id<0)]=i
@scene('grave-painted',.56,1.06,'pediment',seed=105,ground='bare',px=1700,top=.14,d=.03,back=.09)
def _(s):
    # Only colour on a smooth stone, no carving: thin figures as on the painted stelai (R. Posamentir, Bemalte attische Grabstelen, 2006).
    put(s,on('lady_sit',T.klismos),.225,.500,56,0.,depth=.015,detail=.02,floor=.0002,paint=w_(('sky','red'),('madder','deep'),'hair',band='red'));put(s,'girl',.425,.440,-56,.0,depth=.015,detail=.02,floor=.0002,paint=w_(('ochre','red'),None,'hair'))
# --- bases, altars, temple walls ---------------------------------------------------------------------------------------
@scene('maenads',1.10,.74,'plain',seed=107,ground='bare',px=1700,top=.05,base=.05)
def _(s):
    for n,x,yw,p in(('maenad_a',.215,-52,w_(('ochre','red'),('red','cream'),'fair')),('maenad_b',.545,50,w_(('cream','blue'),None,'hair')),('maenad_c',.880,50,w_(('sky','cream'),('madder','cream'),'fair'))):put(s,n,x,.384,yw,.012,paint=p)
@scene('basket-dancers',.86,.78,'plain',seed=109,ground='blue',px=1600,top=.05,base=.05)
def _(s):
    put(s,'dancer_a',.250,.372,40,.014,paint=w_(('ochre','red'),None,'fair'));put(s,'dancer_b',.620,.372,-40,.014,paint=w_(('red','ochre'),None,'hair'))
@scene('nike-tripod',.86,1.02,'plain',seed=111,ground='blue',px=1700,top=.05,base=.045)
def _(s):
    t=T.Things()
    for a in(0,2.1,4.2):t.add(S.sweep(S.curve([(np.sin(a)*.21,0,np.cos(a)*.21),(np.sin(a)*.20,.55,np.cos(a)*.20),(np.sin(a)*.19,1.05,np.cos(a)*.19)],20),[.024,.018,.020],8),'bronze')
    t.add(S.lathe([(1e-3,.82),(.12,.84),(.20,.94),(.22,1.05),(.24,1.07),(.21,1.08),(1e-3,1.0)],n=40),'bronze')
    for a in(0,2.1,4.2):M=S.basis((np.sin(a),0,np.cos(a)));c=V(np.sin(a)*.20,1.19,np.cos(a)*.20);t.add(S.sweep(np.array([c+M[:,0]*np.cos(q)*.10+V(0,1,0)*np.sin(q)*.10 for q in np.linspace(0,2*np.pi,33)]),.014,8),'bronze')
    put(s,things(lambda t:T.altar(t,w=.30,h=.20,d=.26)),.430,.44,0,.006,paint=dict(food=dict(c='stone')));put(s,t.parts,.430,.44,12,.016,y=s.floor+.44*.24);put(s,'nike',.170,.462,56,.014,paint=w_(('cream','red'),None,'fair'));put(s,'dionysos',.680,.470,-50,.012,paint=wear(('green','cream'),('red','ochre'),'hair'))
@scene('orpheus',.98,1.16,'plain',seed=113,ground='blue',px=1750,top=.04,base=.04)
def _(s):
    put(s,'hermes',.215,.610,36,.012,paint=wear(('white','red'),('ochre','red'),'hair'));put(s,'eurydice',.470,.600,34,.010,paint=w_(('cream','madder'),None,'fair'));put(s,'orpheus',.755,.612,-46,.014,paint=wear(('white','deep'),('red','cream'),'fair'))
@scene('nike-bull',1.02,.92,'plain',seed=115,ground='blue',px=1700,top=.045,base=.045)
def _(s):
    put(s,T.beast('ox_draft',mat='ox'),.615,.420,84,.010,paint=dict(ox=dict(c='brown')));put(s,'nike',.830,.430,-46,.004,paint=w_(('madder','cream'),None,'fair'));put(s,'nike_kneel',.330,.440,54,.030,paint=w_(('cream','blue'),None,'fair'))
@scene('nike-wreath',.74,1.14,'open',seed=117,ground='blue',px=1700,base=.05)
def _(s):put(s,'nike_kneel',.360,.560,30,.014,paint=w_(('cream','red'),None,'fair'))
@scene('armed-dancers',1.10,.68,'plain',seed=119,ground='red',px=1650,top=.055,base=.05)
def _(s):
    for i,(x,z,c,d) in enumerate(((.200,.010,'white','blue'),(.455,.016,'ochre','cinnabar'),(.710,.010,'white','green'),(.945,.016,'red','deep'))):put(s,'dancer_arms',x,.335,58,z,paint=wear((c,'red' if c!='red' else 'ochre'),None,('hair','fair','hair','dark')[i],shield=dict(c=d,sign='cream')))
@scene('horse-race',1.16,.62,'plain',seed=121,ground='blue',px=1700,top=.055,base=.055)
def _(s):
    kw=[dict(legs=((.75,-1.2,-.5,-.4),(1.05,-1.2,-.2,-.1),(-.55,.1,.5,.2),(.60,-1.3,-.5,-.3)),pitch=.14,neck=(-.10,-.2),tail=(.6,.4,.2)),dict(legs=((-.45,.1,.5,.2),(.75,-1.3,-.4,-.2),(.75,-1.1,-.4,-.3),(-.35,-.1,.4,.2)),pitch=.06,neck=(-.02,-.25),tail=(.5,.4,.2))]
    for i,(x,z) in enumerate(((.265,.012),(.640,.012),(.955,.012))):put(s,T.horse(**kw[i%2])+ride('rider',(.14,.06)[i%2]),x,.246,86,z,paint=wear(('white','red'),(('red','blue','ochre')[i],'cream'),('hair','fair','hair')[i],horse=dict(c=('chestnut','pale','horse')[i]),mane=dict(c=('dark','ochre','dark')[i])))
# --- by house doors, wells, altars and boundaries -----------------------------------------------------------------------
@scene('well-dancers',.9006,.69,'band',seed=131,ground='blue',px=1750,top=.105,base=.065,d=.040,eggs=17,back=.045)
def _(s):
    # Nymphs hand in hand round a well: six such pieces close the ring (bend: metres from the drum's axis to the ground).
    s.bend=.86;s.joined=True;f=s.floor-.003;d=s.w/4;a=.098
    P_=[w_(('cream','red'),('green','cream')),w_(('rose','cream'),None,'fair'),w_(('white','red'),None,'hair',band='red'),w_(('ochre','deep'),('madder','cream'),'fair')]
    for i,(n,yw) in enumerate((('nymph_c',50),('nymph_b',57),('nymph_d',52),('nymph_a',58))):
        for o in(0,)+((s.w,) if i==0 else (-s.w,) if i==3 else ()):put(s,n,a+d*i+o,.322,yw,.014+.005*(i%2),y=f,paint=P_[i])
OXHEAD,OXCHIN,OXSIZE=.36,.84,.37
def ox_head(t,mat='ox'):
    """Only the head of the draught ox, seen from the front."""
    front=max(v[:,2].max() for v,f in S.beast('ox_draft'))
    for v,f in S.beast('ox_draft'):
        k=v[:,2]>front-OXHEAD;j=k[f].all(1)
        if j.any():u,q=np.unique(f[j],return_inverse=True);t.add((v[u]-V(0,OXCHIN,front-OXHEAD),q.reshape(-1,3)),mat)
@scene('altar-oxen',.92,.46,'band',seed=133,ground='bare',px=1800,top=.17,base=.11,d=.046,eggs=13,egg='cinnabar',dart='deep',back=.05)
def _(s):
    # Heads of the victims, wool about their horns, and laurel hung from one to the next: what was nailed up at altars, in stone.
    s.joined=True;w=s.w/2;rng=np.random.default_rng(5);y0=s.floor+.205
    for i in(-1,0,1,2):
        a=V(w*(i+.5)+.070,y0,0);b=V(w*(i+1.5)-.070,y0,0);k=np.linspace(0,1,60);q=a+(b-a)*k[:,None]-V(0,1,0)*(.118*4*k*(1-k))[:,None];r=.010+.013*np.sin(np.pi*k)**.7;t=T.Things();t.add(S.sweep(q,r,14),'leaf',c='olive');o=[]
        for j in range(150):
            m=rng.integers(1,59);d=unit(q[min(59,m+1)]-q[m-1]);n=V(-d[1],d[0],0);e=rng.uniform(-1.25,1.25);c=q[m]+(n*np.sin(e)+V(0,0,1)*np.cos(e))*r[m]*.92;g=unit(d*(1 if m<30 else -1)*-1+n*np.sin(e)*.9+V(0,0,.35));o.append(S.sweep(np.linspace(c,c+g*.034,6),[.002,.0078,.0088,.0060,.0010],8,.34))
        t.add(S.join(*o),'leaf',.002,c='green');t.add(S.join(*[S.ball(q[m]+V(rng.uniform(-.008,.008),rng.uniform(-.010,.010),r[m]*1.02),.0062,10) for m in range(8,54,5)]),'berry',.004,c='cinnabar');put(s,t.parts,0,1.,0,.020,y=0,depth=.9)
        # A dish in each swag.
        c=(w*(i+1),y0+.030);t=T.Things();v,f=S.phiale((0,0,0),.036,(0,0,1));t.add((v,f),'gold',c='gold');t.add(S.ball((0,0,.010),(.011,.011,.008),14),'gold',.002,c='gold');put(s,t.parts,c[0],1.,0,.014,y=c[1],depth=.9)
        for e in(-1,1):
            x=w*(i+.5)+e*.074;C.stroke(s,S.curve([(x,y0+.010),(x+e*.006,y0-.030),(x-e*.004,y0-.075),(x+e*.007,y0-.118)],24),[.0042,.0050,.0060,.0030],.012,'belt',.8,c='madder');[C.stroke(s,[(x+e*.004,y0-.085-.012*j),(x+e*.004,y0-.092-.012*j)],[.0068,.0062],.014,'belt',.7,c='madder') for j in range(2)]
    for i in range(2):
        t=T.Things();ox_head(t);put(s,t.parts,w*(i+.5),OXSIZE,0,.030,y=s.floor+.050,depth=.50,detail=.9,paint=dict(ox=dict(c='cream' if i else 'brown')))
def owl(t,yaw=62,n=1):
    """The marble owl of owl.py, its body turned aside and its face to us, as on the coins."""
    import owl as O
    u,v,o,er,et,eu,q=O.skin();p=o+er*q[...,None];m=O.slope(p);h,cut,wing,eye=O.feathers(p,m);p=p+m*(h-1.5*cut)[...,None];g=p[::n,::n].astype(float);H_,W_=g.shape[:2];y=g[...,1];a=np.radians(yaw)*(1-C.step(.56,.74,y));z=g[...,2]+.03;x=g[...,0];g=np.stack([x*np.cos(a)+z*np.sin(a),y,z*np.cos(a)-x*np.sin(a)],-1)
    k=np.arange(H_*W_).reshape(H_,W_);r=np.roll(k,-1,1);f=np.concatenate([np.stack([k[1:],r[1:],k[:-1]],-1).reshape(-1,3),np.stack([r[1:],r[:-1],k[:-1]],-1).reshape(-1,3)]);j=y.ravel()>.036
    w=wing[::n,::n].ravel()>.5;d=eye['d'][::n,::n].ravel();fc=(eye['fr'][::n,::n].ravel()>.4);tri=j[f].all(1)
    for name,sel in(('eyeball',fc&(d<.0205)&(d>.0085)),('pupil',fc&(d<=.0085)),('wing',w),('owl',None)):
        s_=sel[f].all(1) if sel is not None else ~((fc&(d<.0205))[f].all(1)|w[f].all(1));t.add((g.reshape(-1,3),f[tri&s_]),name,c=dict(eyeball='yellow',pupil='black',wing='brown',owl='pale')[name])
@scene('owl-olive',.42,.56,'plain',seed=135,ground='blue',px=1500,top=.075,base=.075,d=.044)
def _(s):
    # Athena's bird and her tree, a small thank-offering: the owl of the Athenian coins, cut deep.
    t=T.Things();rng=np.random.default_rng(3);q=S.curve([(.070,.515,.004),(.082,.445,.010),(.066,.370,.014),(.078,.300,.012),(.064,.240,.006)],60);t.add(S.sweep(q,[.0034,.0052,.0060,.0056,.0040],10),'wood',c='brown');o=[]
    for i,k in enumerate(np.linspace(.12,.98,9)):
        c=q[int(k*59)];e=1 if i%2 else -1;d=unit(V(e*.95,-.42+.25*rng.uniform(-1,1),.35));l=.052+.012*rng.uniform();o.append(S.sweep(np.linspace(c,c+d*l,9),[.0015,.0082,.0104,.0090,.0052,.0008],10,.40))
    t.add(S.join(*o),'leaf',c='green')
    for i,k in enumerate((.30,.55,.76)):c=q[int(k*59)]+V((.022,-.020,.020)[i],-.030,.012);t.add(S.rod(q[int(k*59)],c+V(0,.010,0),.0018),'wood',c='brown');t.add(S.ball(c,(.0095,.0135,.0095),16),'berry',c='purple')
    put(s,t.parts,0,1.,0,.014,y=0,depth=.9)
    t=T.Things();owl(t);put(s,t.parts,.235,.462,0,.034,y=s.floor-.017*.462-.004,depth=.62,detail=1.,blur=.07)
# Letters as Attic masons cut them about 500: strokes in a square of 1 by 1.
ATTIC=dict(H=[[(0,0),(0,1)],[(.72,0),(.72,1)],[(0,.52),(.72,.52)]],O=[[(.40+.40*np.sin(a),.48+.42*np.cos(a)) for a in np.linspace(0,2*np.pi,25)]],R=[[(0,0),(0,1),(.46,.94),(.60,.74),(.44,.54),(0,.47)]],S=[[(.62,.98),(.04,.70),(.60,.36),(.02,.04)]],E=[[(0,0),(0,1)],[(0,1),(.56,.90)],[(0,.56),(.50,.47)],[(0,.10),(.56,0)]],I=[[(.10,0),(.10,1)]],M=[[(0,0),(.06,1),(.42,.40),(.76,.98),(.80,.10)]],T=[[(.38,0),(.38,1)],[(0,1),(.76,1)]],A=[[(0,0),(.40,1),(.78,0)],[(.12,.34),(.66,.44)]],G=[[(0,0),(.34,1),(.68,.18)]])
WIDE=dict(H=.86,O=.90,R=.74,S=.74,E=.70,I=.30,M=.96,T=.84,A=.90,G=.78)
def letters(s,word,at,high,along=(1,0),deep=.0042,wide=.0030,gap=.16,c='cinnabar'):
    """Cut words: a V-shaped groove along every stroke. along: the way the line runs."""
    u=np.asarray(along,float);v=V(-u[1],u[0]);p=np.asarray(at,float).copy();g=np.zeros_like(s.z);rng=np.random.default_rng(len(word)+7)
    for ch in word:
        if ch==' ':p+=u*high*.42;continue
        k=high*rng.uniform(.94,1.05);o=p+v*rng.uniform(-.03,.03)*high
        for line in ATTIC[ch]:
            q=np.array([o+u*x*k+v*y*k for x,y in line])
            for a,b in zip(q[:-1],q[1:]):
                e=wide*1.3;m=slice(max(0,int((s.H-1)-(max(a[1],b[1])+e)*s.ppm)),int((s.H-1)-(min(a[1],b[1])-e)*s.ppm)+2),slice(max(0,int((min(a[0],b[0])-e)*s.ppm)),int((max(a[0],b[0])+e)*s.ppm)+2);X,Y=s.x[m],s.y[m];d=b-a;f=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/max(d@d,1e-12),0,1);r=np.hypot(X-a[0]-f*d[0],Y-a[1]-f*d[1]);g[m]=np.maximum(g[m],np.clip(1-r/wide,0,1))
        p=p+u*k*(WIDE[ch]+gap)
    s.z-=(deep*np.minimum(g*1.35,1)).astype(np.float32)
    if c:i=s.mat(kind='letters',scale=1,c=c);s.id[g>.30]=i
@scene('horos-agora',.34,.86,'open',seed=137,ground='bare',px=1500,base=.0,d=0.,back=.10)
def _(s):
    # The stones that say I am the boundary of the Agora: smooth edges, the middle left as the point struck it, and the words
    # along the top and down the right side (Agora I 5510, I 7039, about 500; letters and size after the first).
    x,y,w,h=s.x,s.y,s.w,s.h;top=h-.012*(((x-w*.45)/(w*.5))**2)-.006*C.noise2(x,y*0+1,.05);s.mask&=y<top;rng=np.random.default_rng(137)
    # The dressed border is broad above and to the right, where the words run, and hardly there on the left. It dies away towards the foot.
    wob=.016*(C.noise2(x+3,y,.07)-.5)+.009*(C.noise2(x,y+2,.022)-.5);e=np.minimum(np.minimum(x+.026,w-x-.010*(y<h-.09)),h-y-.012);u=C.step(-.004,.011,e-.043-wob)*C.step(.03,.17,y-.07+.09*C.noise2(x,y*0+4,.09))
    # Short strokes of the point, most of them falling from the right, one across another; between them the stone as it broke.
    pit=np.zeros_like(s.z);p=s.ppm;H_,W_=pit.shape
    for _ in range(760):
        cx,cy=rng.uniform(0,w),rng.uniform(.03,h);t=rng.normal(.95,.28);a_,b_=rng.uniform(.0045,.0105),rng.uniform(.0014,.0026);r=int(2.2*a_*p);i,j=int(cx*p),int(H_-1-cy*p);r0,r1,c0,c1=max(0,j-r),min(H_,j+r+1),max(0,i-r),min(W_,i+r+1)
        if r1<=r0 or c1<=c0:continue
        X,Y=x[r0:r1,c0:c1]-cx,y[r0:r1,c0:c1]-cy;U,V_=X*np.cos(t)+Y*np.sin(t),Y*np.cos(t)-X*np.sin(t);d_=rng.uniform(.0009,.0024)*np.exp(-(U/a_)**2-(V_/b_)**2);pit[r0:r1,c0:c1]=np.maximum(pit[r0:r1,c0:c1],d_)+.35*np.minimum(pit[r0:r1,c0:c1],d_)
    rough_=-.0042-pit+.0060*(C.fbm(x,y,.075)-.5)*2+.0022*(C.noise2(x+7,y,.018)-.5)*2;s.z=(s.z*(1-u)+rough_*u).astype(np.float32);under=C.step(.13,.03,y);s.z-=(under*.004*C.fbm(x+2,y,.03)).astype(np.float32)
    letters(s,'HOROS EIMI',(.012,h-.050),.0300,gap=.13);letters(s,'TES AGORAS',(w-.050,h-.066),.0300,(0,-1),gap=.17);s.band=None
@scene('door-herakles',.38,.58,'naiskos',seed=139,ground='red',px=1500,wall=.075,top=.10,base=.05,d=.050)
def _(s):
    # The good guardian of the house: Herakles resting on his club.
    put(s,'herakles_door',.186,.268,14,.022,paint=wear(('ochre','red'),None,'dark'))
# --- workshops ------------------------------------------------------------------------------------------------------------
@scene('half-finished',.90,.62,'plain',seed=123,ground='bare',px=1500,top=.06,base=.06)
def _(s):
    s.unpainted=True;put(s,'demeter',.175,.282,54,.012);put(s,'kore',.335,.282,44,.010);put(s,things(T.altar),.490,.200,0,.010);put(s,'man_pray',.625,.214,-58,.012);put(s,'woman_pray',.735,.206,-54,.010);put(s,'girl',.690,.206,-60,.026)
    rough(s,lambda x,y:C.step(.40,.66,x+.10*(y-.3)+.05*(C.soft(x,y,.09)-.5)))
def rough(s,how):
    """Part of the work is not done: the figures still stand in the block, the point has only gone round them."""
    u=how(s.x,s.y).astype(np.float32);z=s.z;block=.052*s.size/.9;q=max(1,int(.012*s.size*s.ppm));big=C._blur(np.maximum(z,0),.018*s.size*s.ppm,6);coarse=np.minimum(block,big*1.05+.010)
    # Strokes of the point lie side by side in patches, each patch as the mason stood to it.
    x,y=s.x,s.y;q=s.size;warp=.022*q*(C.soft(x,y,.05*q)-.5);turn=C.noise2(x+3,y,.11*q);out=np.zeros_like(z)
    for i,a in enumerate((.35,.75,1.15)):
        ca,sa=np.cos(a),np.sin(a);v=(x*ca+y*sa+warp)/(.0105*q);w=(y*ca-x*sa)/(.034*q)+.61*np.floor(v)+1.7*C._r[(np.floor(v).astype(int)*7)&255,i];g=np.clip(1-(abs(v%1-.5)*2)**1.7,0,1)*np.clip(1-(abs(w%1-.5)*2.05)**3,0,1);out=np.where((turn>(0,.40,.60)[i]),g,out)
    coarse=coarse-.0042*q*out*(.55+.45*C.soft(x,y,.02*q)*1.4)-.0016*q*C.noise2(x,y,.005*q)
    s.z=(z*(1-u)+coarse*u).astype(np.float32);m=u>.55;i=s.mat(kind='bare',scale=1,c='marble',cover=.0);s.id[m]=i;s.raw=u
@scene('sign-shoes',.46,.36,'plain',seed=125,ground='ochre',px=1250,top=.06,base=.05,d=.034)
def _(s):
    # A high boot with its laces, a sandal, and over them the round knife and the awl.
    t=T.Things();at=V(.115,0,0);T.shoe(t,at,high=.105,s=1.0,c='brown');q=lambda k:at+V(-.036-.006*k,.075+.125*k,0)
    for i in range(6):
        k=i/5;c=q(k);w=.040+.006*k
        for e in(-1,1):t.add(S.sweep(S.curve([c+[.030,0,.030*e],c+[.040,.008,0],c+[.030,.020,-.030*e]],12),.0032,8),'belt',.004,c='cream')
    t.add(S.lathe([(.0455,0),(.049,.004),(.050,.016),(.046,.020)],q(1.)+[0,.004,0],n=48),'leather',.003,c='cream');t.add(S.sweep(S.curve([q(.95)+[.036,0,.02],q(.7)+[.058,-.01,.03],q(.45)+[.048,-.01,.034]],14),[.004,.003,.002],8),'belt',.006,c='cream')
    put(s,t.parts,0,1.,0,.020,y=s.floor+.002,depth=.62)
    t=T.Things();b=V(.320,0,0);t.add(S.sweep(S.curve([(-.092,.012,0),(-.060,.016,0),(-.01,.014,0),(.045,.012,0),(.098,.017,0)],50)+b,np.interp(np.linspace(0,1,50),[0,.06,.3,.7,.92,1],[.006,.028,.024,.036,.026,.008]),40,.95),'leather',c='cinnabar');t.add(S.box(b+V(.0,.004,0),(.100,.0045,.036),bevel=.3),'leather',c='dark')
    for x0,h,x1 in((-.066,.080,-.030),(-.036,.058,.0),(.030,.044,.050),(.052,.036,.070)):t.add(S.sweep(S.curve([b+[x0,.018,.030],b+[(x0+x1)/2-.004,h,.012],b+[x1,.016,-.020]],18),.0052,8,.5),'belt',.004,c='red')
    t.add(S.sweep(S.curve([b+[-.074,.030,.02],b+[-.082,.062,.0],b+[-.060,.088,.0],b+[-.036,.074,.012],b+[-.026,.056,.014]],24),.0060,8,.5),'belt',.005,c='red');put(s,t.parts,0,1.,0,.020,y=s.floor+.002,depth=.62)
    # The leather knife: a half moon of iron with a wooden grip; beside it the awl.
    k=np.linspace(-1.12,1.12,34);c=(.300,.232);R_=.062;out=[(c[0]+np.sin(x)*R_,c[1]-np.cos(x)*R_+.030) for x in k]+[(c[0]+np.sin(x)*R_*.62,c[1]-np.cos(x)*R_*.42+.036) for x in k[::-1]];C.drawn(s,out,.010,.006,'iron',c='iron')
    t=T.Things();t.add(S.rod((c[0],c[1]+.010,.012),(c[0],c[1]+.026,.012),.0065),'iron');t.add(S.sweep(S.curve([(c[0],c[1]+.024,.014),(c[0],c[1]+.046,.014),(c[0],c[1]+.076,.014)],20),[.0085,.0125,.0105,.0130,.004],14),'wood');t.add(S.sweep(S.curve([(.402,.292,.012),(.402,.262,.014),(.402,.246,.012)],16),[.005,.0125,.0085,.006],14),'wood');t.add(S.rod((.402,.246,.012),(.402,.196,.010),.0030,.0010),'iron');put(s,t.parts,0,1.,0,.014,y=0,depth=.8)
@scene('sign-wine',.46,.42,'plain',seed=127,ground='deep',px=1250,top=.055,base=.05,d=.034)
def _(s):
    # The cup of Dionysos between a bunch of grapes and the jug: wine is poured here.
    t=T.Things();c=V(.215,0,0);t.add(S.lathe(S.curve([(1e-3,0),(.052,0),(.050,.010),(.016,.024),(.011,.040),(.011,.070),(.018,.082),(.060,.096),(.066,.118),(.069,.160),(.080,.236),(.074,.236),(.062,.160),(1e-3,.110)],120).clip([1e-4,-1]),c,n=80),'bronze',c='bronze')
    for x in(-1,1):t.add(S.sweep(S.curve([c+[x*.074,.226,0],c+[x*.096,.262,0],c+[x*.126,.258,0],c+[x*.128,.200,0],c+[x*.106,.140,0],c+[x*.064,.108,0]],40),[.0075,.0070,.0062,.0062,.0070,.0080],12,.7),'bronze',c='bronze');t.add(S.ball(c+[x*.112,.268,0],(.012,.007,.012),12),'bronze',c='bronze')
    for y in(.100,.232):t.add(S.lathe([(.070 if y<.2 else .0815,-.003),(.074 if y<.2 else .0845,0),(.070 if y<.2 else .0815,.003)],c+[0,y,0],n=80),'bronze',c='bronze')
    put(s,t.parts,0,1.,0,.024,y=s.floor,depth=.55)
    rng=np.random.default_rng(12);t=T.Things();g=V(.388,.180,0)
    for i in range(54):
        v=rng.uniform();r=(1-v)**.55*.044*(1.05 if v>.1 else .8);a=rng.uniform(0,2*np.pi);t.add(S.ball(g+[np.sin(a)*r,-v*.128+.012,np.cos(a)*r*.75],.0125+.002*rng.uniform(),14),'berry',c='purple' if i%7 else 'madder')
    t.add(S.sweep(S.curve([g+[0,.012,0],g+[.004,.040,.004],g+[-.012,.075,.0],g+[-.060,.105,0],g+[-.130,.118,0],g+[-.230,.106,0],g+[-.330,.122,0]],60),[.0050,.0058,.0070,.0075,.0068,.0060,.0040],10),'wood',c='brown')
    for x,y,a,k in((-.075,.082,.5,1.),(-.185,.090,-.3,.86),(.030,.066,-.9,.80),(-.300,.098,.2,.74)):
        pts=[]
        for w in np.linspace(0,2*np.pi,90,endpoint=False):
            r=.050*k*(.60+.40*abs(np.cos(2.5*(w)))**.7)*(1-.45*np.exp(-((w-np.pi)/.30)**2));pts.append((g[0]+x+np.sin(w+a)*r,g[1]+y+np.cos(w+a)*r))
        C.drawn(s,pts,.012+.004*k,.006,'leaf',c='green');[C.stroke(s,[(g[0]+x,g[1]+y),(g[0]+x+np.sin(a+j*1.257)*.042*k,g[1]+y+np.cos(a+j*1.257)*.042*k)],[.0022,.0008],.0185+.004*k,'leaf',c='olive') for j in(-1,0,1,2,-2)]
    put(s,t.parts,0,1.,0,.020,y=0,depth=.62)
    t=T.Things();c=V(.066,0,0);t.add(S.lathe(S.curve([(1e-3,0),(.034,0),(.033,.006),(.052,.040),(.056,.075),(.046,.112),(.024,.138),(.021,.160),(.034,.178),(.030,.180),(1e-3,.150)],100).clip([1e-4,-1]),c,n=64),'terracotta',c='black');t.add(S.sweep(S.curve([c+[-.028,.176,0],c+[-.050,.200,0],c+[-.064,.160,0],c+[-.052,.110,0]],24),.0060,10),'terracotta',c='black');t.add(S.lathe([(.0565,-.012),(.0585,0),(.0565,.012)],c+[0,.075,0],n=64),'terracotta',.001,c='red');put(s,t.parts,0,1.,0,.018,y=s.floor,depth=.55)
@scene('sign-smith',.46,.42,'plain',seed=129,ground='green',px=1250,top=.055,base=.05,d=.034)
def _(s):
    # Anvil on its block, hammer and tongs, and what is made with them: a helmet and a jug hung on the wall.
    t=T.Things();c=V(.230,0,0);w=S.curve([(.070,0),(.074,.03),(.068,.07),(.070,.110),(.066,.116)],40);t.add(S.lathe([(1e-3,0)]+list(w)+[(1e-3,.116)],c,n=40),'wood',c='wood');[t.add(S.lathe([(.0715,-.006),(.0755,-.004),(.0755,.004),(.0715,.006)],c+[0,y,0],n=48),'iron',.001,c='iron') for y in(.030,.088)]
    t.add(S.box(c+V(0,.138,0),(.036,.026,.034),bevel=.2),'iron');t.add(S.box(c+V(0,.176,0),(.074,.017,.038),bevel=.16),'iron');t.add(S.sweep(S.curve([c+[.070,.178,0],c+[.100,.180,0],c+[.126,.186,0]],16),[.016,.012,.003],12),'iron')
    t.add(S.lathe(S.curve([(1e-3,0),(.020,.003),(.030,.020),(.026,.036),(.030,.044)],40).clip([1e-4,-1]),c+[-.030,.194,.004],n=40),'bronze',c='gold');put(s,t.parts,0,1.,0,.022,y=s.floor,depth=.6)
    t=T.Things();a=V(.350,.330,.014);b=V(.402,.075,.018);t.add(S.sweep(np.linspace(a,b,24),[.0085,.0078,.0088,.0105],12),'wood',c='wood');d=unit(a-b);n=V(-d[1],d[0],0);M=np.column_stack([n,d,V(0,0,1)]);t.add(S.box(a-d*.018,(.046,.017,.018),M,.18),'iron');t.add(S.box(a-d*.018+n*.044,(.010,.021,.022),M,.3),'iron');put(s,t.parts,0,1.,0,.016,y=0,depth=.8)
    t=T.Things()
    for e in(-1,1):t.add(S.sweep(S.curve([(.076+e*.026,.062,.012),(.076+e*.020,.150,.012),(.076+e*.006,.215,.012+.006*e),(.076-e*.020,.250,.012),(.076-e*.024,.285,.012),(.076-e*.004,.316,.012)],40),[.0070,.0075,.0085,.0100,.0080,.0055],12),'iron')
    t.add(S.ball((.076,.219,.022),(.010,.010,.006),14),'iron',c='bronze');put(s,t.parts,0,1.,0,.014,y=0,depth=.8)
    t=T.Things();h=V(.196,.268,0);t.add(S.lathe(S.curve([(.056,0),(.060,.004),(.052,.012),(.045,.040),(.030,.076),(.010,.098),(1e-3,.102)],60).clip([1e-4,-1]),h,n=64),'bronze',c='bronze');t.add(S.ball(h+[0,.104,0],.0065,12),'bronze',c='bronze');j=V(.292,.252,0);t.add(S.lathe(S.curve([(1e-3,0),(.018,0),(.018,.006),(.031,.030),(.033,.052),(.022,.076),(.014,.088),(.015,.100),(.024,.112),(.020,.113),(1e-3,.095)],80).clip([1e-4,-1]),j,n=56),'bronze',c='gold');t.add(S.sweep(S.curve([j+[.018,.110,0],j+[.036,.124,0],j+[.044,.090,0],j+[.033,.058,0]],20),.0042,9),'bronze',c='gold');put(s,t.parts,0,1.,0,.016,y=0,depth=.6)
@scene('sign-armourer',.46,.40,'plain',seed=127,ground='red',px=1150,top=.05,base=.05)
def _(s):
    put(s,things(lambda t:T.lone_shield(t,out=(.12,.05,1),R_=.42,device='owl')),.165,.30,0,.010,y=.205,paint=dict(shield=dict(c='deep',sign='cream')));t=T.Things();v,q=P.head('general');t.parts.append(P.part(v,q,'bronze',None,0.));put(s,t.parts,.345,.105,-42,.020,y=.215,paint=dict(bronze=dict(c='bronze')))
OUT=os.environ.get('RELIEFS_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/reliefs')   # elsewhere for trial pieces
def cut(names):
    """From the scene to the files: carve, paint, thin out, press."""
    import pack
    for n in names:
        t=time.time();s=SCENES[n]();C.finish(s);k=2 if s.size>.9 else 1 if s.size>.6 else 0;M=C.mesh(s,near=(11500,15000,18500)[k]);from PIL import Image;Image.fromarray(C.look(s)).save(f'{N.WORK}/look-{n}.png');pack.save(s,M,n,OUT,texels=(.48e6,.68e6,.95e6)[k]);print('   ',n,'%.0f s'%(time.time()-t),flush=True)
if __name__=='__main__':
    a=sys.argv[1:]
    if a and a[0]=='--look':
        from PIL import Image
        for n in a[1:] or SCENES:
            t=time.time()
            try:s=SCENES[n]();C.finish(s);Image.fromarray(C.look(s)).save(f'{N.WORK}/look-{n}.png');print(n,s.W,s.H,'%.0f s'%(time.time()-t),flush=True)
            except Exception:import traceback;print('FAIL',n,traceback.format_exc()[-1200:],flush=True)
    elif a and a[0]=='--atlas':
        import pack;pack.atlas([n for n in SCENES if os.path.exists(f'{N.WORK}/tile-{n}.npz')],OUT,whole={'owl':[.39,.891,.237,.210]} if os.path.exists(OUT+'/owl.bin') else {})
    elif a and a[0]=='--take':
        # Pieces cut elsewhere and approved (their names in passed.txt of the work folder) come home; then the list and the far sheet are made anew.
        import pack,shutil;home=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/reliefs');t=time.time()
        for n in open(N.WORK+'/passed.txt').read().split():
            for e in('.bin','-colour.ktx2','-normal.ktx2'):
                if os.path.exists(f'{N.WORK}/cut2/{n}{e}'):shutil.copyfile(f'{N.WORK}/cut2/{n}{e}',f'{home}/{n}{e}')
        pack.atlas([n for n in SCENES if os.path.exists(f'{N.WORK}/tile-{n}.npz') and os.path.exists(f'{home}/{n}.bin')],home,whole={'owl':[.39,.891,.237,.210]} if os.path.exists(home+'/owl.bin') else {});print('taken in %.0f s'%(time.time()-t),flush=True)
    else:cut(a or list(SCENES))
