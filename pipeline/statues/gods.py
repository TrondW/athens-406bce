"""The middle of the Parthenon's east gable: the birth of Athena, as statues of this workshop.

Shape and place: gables.py (python3.11 gables.py WORK/gable NAME ...), carved in the gable's own metres, the origin of each
figure on the shelf at the wall, on his own axis. Colours here. All of this middle is lost since antiquity: who stands here
and in which colours is conjectural (the reasons in gables.py). What colour the surviving marbles kept: Egyptian blue on the
water, the belt of Iris and the ground, a little Han-free white and one purple (G. Verri and others, Antiquity 97, 2023).
Scheme: deep blue ground; two reds, ochre, and much white with woven borders; gold only on what was metal.
"""
import os,json,numpy as np
WORK=os.environ.get('STATUE_WORK','/Volumes/Loadstar/Code/athens-work/tmp/st/work')
row=('KORE','DEMETER','G','ARTEMIS','HERA','HERMES','ZEUS','NIKE','ATHENA','HEPHAISTOS','POSEIDON','ARES','IRIS','DIONE','APHRODITE')
path=lambda n:os.path.join(WORK,'gable',n+'.npz')
def around(name):
    """What stands round him and throws shade: wall, shelf, the sloping cornice over them all, and his neighbours."""
    def make():
        z=np.load(path(name));u=float(z['u']);h,s,d,half=z['field'];V,F,n=[],[],0
        def put(v,f):
            nonlocal n;V.append(np.asarray(v,np.float32));F.append(np.asarray(f,np.int32)+n);n+=len(V[-1])
        w=.03;box=lambda a,b,c,e:put([a,b,c,e],[[0,1,2],[0,2,3]])
        box((-half-u,-.0,w),(half-u,0,w),(half-u,h+.3,w),(-half-u,h+.3,w));box((-half-u,0,w),(half-u,0,w),(half-u,0,d),(-half-u,0,d))
        for k in(-1,1):box((-u,h,w),(k*half-u,0,w),(k*half-u,0,d),(-u,h,d))
        for o in row:
            if o==name or not os.path.exists(path(o)):continue
            q=np.load(path(o))
            if 'lv' in q and abs(float(q['u'])-u)<4:put(q['lv']+np.float32([float(q['u'])-u,0,0]),q['lf'])
        return np.concatenate(V),np.concatenate(F)
    return make
def figure(name,size=1.5):
    get=lambda k:np.load(path(name))[k]
    part={'make':lambda:(get('v'),get('f')),'labels':lambda:([str(x) for x in get('names')],get('P')),'marks':lambda:json.loads(str(get('marks')))}
    return {'areas':1,'loose':1,'fine':.8,'size':size,'facegain':2.6,'hairgain':1.6,'facefine':24,'floor':-.72,'crisp':.35,'covers':.70,'stand':around(name),'parts':[part],'levels':[(24000,768),(5200,512),(2450,0)]}
figures={'gable-'+n.lower():figure(n) for n in row if os.path.exists(path(n))}

# --- colours -------------------------------------------------------------------------------------------------------------
madder,redochre,ochre,white,blue,ink=0x7d2723,0xa8452f,0xcf963f,0xf5eddc,0x27497f,0x1f355c
gold=lambda c=0xdca63f:{'kind':'metal','colour':c,'rough':.36}
wood=lambda c=0x5d3620:{'colour':c,'cover':.93,'opaque':.6,'rough':.55}
man=lambda c=0xa35e38:{'kind':'skin','colour':c,'cover':.58,'opaque':.45,'rough':.42,'rouge':.12}
woman=lambda c=0xe3a878:{'kind':'skin','colour':c,'cover':.34,'opaque':.30,'rough':.40,'rouge':.16}
hair=lambda a=0x5a3320,b=0x966240,c=0x1e0e07:{'kind':'hair','colour':a,'light':b,'deep':c,'cover':.94,'opaque':.6,'rough':.62}
deep={madder:0x451a2c,redochre:0x5e2226,ochre:0x8d5a22,white:0xa39c8c,0xb87a35:0x74461d}   # what lies in the hollows of each: madder under red, umber under ochre (conjectural)
def cloth(name,colour,cover,ground,key=None,figure=0xf3e6c8,line=None,sown=None,hem=.022,opaque=.40):
    """A garment and its woven edge: the edge has its own name (round.py), the figures of the weave run along it."""
    a={'colour':colour,'cover':cover,'opaque':opaque,'rough':.60,'stroke':.35,**({'deep':deep[colour]} if colour in deep else {})};b={'colour':ground,'cover':.93,'opaque':.6,'rough':.60}
    if key:b['hems']=[{'to':(name,),'width':hem*.62,'from':hem*.10,'pattern':key,'colour':figure,'cover':.95}]
    if line:a['hems']=[{'to':(name+'-hem',),'width':.0045,'from':.004,'colour':line,'cover':.92}]
    if sown:a['strewn']=[{'shape':sown[0],'colour':sown[1],'heart':sown[2],'to':(name+'-hem','skin'),'pitch':sown[3],'size':sown[4],'above':.055}]
    return {name:a,name+'-hem':b}
face=dict(age=.10,size=1.5,dust=.16,rain=.10,brow=0x2c160c,lips=0xa8503e,lipcoat=.72,parting=0x5a241a,part=.5,lid=.30)
def coat(eyes,**k):
    paint=k.pop('paint');return {'kind':'painted','eyes':eyes,'paint':paint,**face,**k}
ivory={'colour':0xf0e2c2,'cover':.75,'opaque':.6,'rough':.42};cushion={'colour':redochre,'cover':.9,'opaque':.55,'rough':.7}
finishes={
 'gable-zeus:painted':coat(0x3c2413,paint={'skin':man(),'hair':hair(0x4b2c1d,0x80553a),'band':gold(),'wood':wood(),'gold':gold(),'ivory':ivory,'panel':{'colour':0x23375a,'cover':.86,'opaque':.55,'rough':.5},'cushion':{**cushion,'colour':blue},
   **cloth('mantle',madder,.80,ink,'meander',0xe9c77c,line=0xe0b45c,sown=('star',0xd9a441,0xf3e2b4,.105,.0125))}),
 'gable-athena:painted':coat(0x5f7f8c,paint={'skin':woman(),'hair':hair(0x8a5228,0xc08c4c,0x3a1c0c),'cap':gold(0xd9a444),'crest':{'colour':redochre,'cover':.95,'opaque':.6,'rough':.7},
   'belt':{'colour':madder,'cover':.92},'scales':{'colour':0x35606e,'cover':.93,'opaque':.6,'rough':.5},'snake':{'colour':0x6f7f3c,'cover':.92,'rough':.5},'gorgon':{'colour':0xefdcb8,'cover':.75,'rough':.5},
   'gold':gold(),'wood':wood(0x7a4c2a),'bronze':gold(0xb87a3a),'shield':{'colour':madder,'cover':.95,'opaque':.6,'rough':.5},
   **cloth('peplos',white,.42,blue,'meander',line=madder,sown=('cross',blue,redochre,.095,.0105))}),
 'gable-nike:painted':coat(0x5a3a1e,paint={'skin':woman(),'hair':hair(0x7a4524,0xb07c44,0x34180c),'belt':{'colour':blue,'cover':.92},'leaf':gold(),
   'quill':{'colour':0xf6efdf,'cover':.80,'opaque':.6,'rough':.6},'covert':{'colour':redochre,'cover':.92,'opaque':.6,'rough':.6},'down':{'colour':ochre,'cover':.92,'opaque':.6,'rough':.6},'bone':{'colour':ochre,'cover':.92,'opaque':.6,'rough':.6},
   **cloth('peplos',ochre,.66,madder,'waves',line=0xf3e6c8)}),
 'gable-hera:painted':coat(0x4a2f18,paint={'skin':woman(),'hair':hair(0x6d3f22,0xa87542,0x2a130a),'cap':gold(),'gold':gold(),'belt':{'colour':madder,'cover':.92},'wood':wood(0x6b4226),'cushion':{**cushion,'colour':blue},
   **cloth('chiton',white,.40,madder,'tongues'),**cloth('mantle',ochre,.70,blue,'palmettes',line=madder),**cloth('veil',redochre,.76,0xe0b45c,'teeth',madder)}),
 'gable-poseidon:painted':coat(0x3d5a66,paint={'skin':man(0x9c5a38),'hair':hair(0x3f2719,0x76523c),'band':{'colour':0x6f8a4a,'cover':.92,'rough':.55},'wood':wood(0x5d3a24),'gold':gold(0xc98f42),'cushion':{**cushion},
   **cloth('mantle',white,.50,blue,'waves',line=blue)}),
 'gable-hephaistos:painted':coat(0x3a2413,paint={'skin':man(0x96532f),'hair':hair(0x35211a,0x6a4a38),'cap':{'colour':0xb07a48,'cover':.88,'rough':.8},'bronze':gold(0xb8803c),'wood':wood(0x7a4c2a),
   **cloth('mantle',0xb87a35,.72,madder,'battlement',line=madder)}),
 'gable-hermes:painted':coat(0x4a3018,paint={'skin':man(0xab6640),'hair':hair(0x5e3820,0x9a6a40),'band':gold(),'belt':{'colour':madder,'cover':.92},'leather':{'colour':0xa9713a,'cover':.9,'rough':.7},'bronze':gold(0xc98f42),'gold':gold(),
   **cloth('chiton',white,.48,redochre,'battlement'),**cloth('mantle',redochre,.76,0xf0e2c2,'waves',madder)}),
 # Farther out stand the figures that survive (E, F, G, L, M in the British Museum): poses and cloth follow them, heads and hands are restored.
 'gable-kore:painted':coat(0x4a3018,paint={'skin':woman(),'hair':hair(0x7a4524,0xb07c44,0x34180c),'belt':{'colour':blue,'cover':.92},'chest':wood(0x7a4c2a),'cushion':{**cushion,'colour':ochre},
   **cloth('peplos',white,.42,blue,'waves',line=blue),**cloth('mantle',redochre,.78,0xe0b45c,'teeth',madder)}),
 'gable-demeter:painted':coat(0x4a3a20,paint={'skin':woman(),'hair':hair(0x6d3f22,0xa87542,0x2a130a),'band':gold(),'belt':{'colour':madder,'cover':.92},'chest':wood(0x6b4226),'cushion':{**cushion},
   **cloth('peplos',ochre,.62,madder,'tongues'),**cloth('mantle',0x35568c,.80,0xe0b45c,'meander',ink),'cap':{'colour':white,'cover':.50,'opaque':.4,'rough':.6}}),
 'gable-g:painted':coat(0x5a3a1e,paint={'skin':woman(),'hair':hair(0x7a4524,0xb07c44,0x34180c),'band':gold(),'belt':{'colour':madder,'cover':.92},
   **cloth('peplos',white,.42,redochre,'meander',line=redochre),**cloth('mantle',madder,.80,0xe0b45c,'waves',madder)}),
 'gable-artemis:painted':coat(0x5f7f8c,paint={'skin':woman(),'hair':hair(0x8a5228,0xc08c4c,0x3a1c0c),'belt':{'colour':blue,'cover':.92},'leather':{'colour':0xa9713a,'cover':.9,'rough':.7},'gold':gold(),'string':{'colour':0xe9dcc0,'cover':.9},'wood':wood(),
   **cloth('chiton',ochre,.64,blue,'battlement',line=blue)}),
 'gable-dione:painted':coat(0x4a2f18,paint={'skin':woman(),'hair':hair(0x6d3f22,0xa87542,0x2a130a),'band':gold(),'belt':{'colour':madder,'cover':.92},'rock':{'colour':0xcdbf9f,'cover':.45,'rough':.8},
   **cloth('chiton',white,.42,blue,'tongues'),**cloth('mantle',ochre,.70,madder,'palmettes',line=madder),'cap':{'colour':ochre,'cover':.62,'opaque':.4,'rough':.6}}),
 'gable-aphrodite:painted':coat(0x5f7f8c,paint={'skin':woman(),'hair':hair(0x8a5228,0xc08c4c,0x3a1c0c),'gold':gold(),'belt':{'colour':madder,'cover':.92},'rock':{'colour':0xcdbf9f,'cover':.45,'rough':.8},
   **cloth('chiton',white,.40,madder,'waves',line=madder),**cloth('mantle',madder,.80,blue,'battlement',line=0xe0b45c)}),
}
