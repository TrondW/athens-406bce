"""Colours of the figures in the corners of the west gable (gables_west_corners.py carves them).

The marbles kept a little blue (G. Verri and others, Antiquity 97, 2023: the belt of Iris, the ground). The snake is blue because
blue is reported from Kekrops too; that detail still has to be checked in the article. Everything else is conjectural and follows
the gods of the east (gods.py): two reds, ochre and white with woven borders."""
import glob,json,os,numpy as np
import gods as E
from gods import cloth,coat,gold,hair,man,woman,madder,redochre,ochre,white,blue,ink
def around(name):
    """Wall, shelf, cornice and the neighbours of the same gable throw shade on him."""
    def make():
        z=np.load(E.path(name));u=float(z['u']);h,s,d,half=z['field'];V,F,n=[],[],0
        def put(v,f):
            nonlocal n;V.append(np.asarray(v,np.float32));F.append(np.asarray(f,np.int32)+n);n+=len(V[-1])
        w=.03;box=lambda a,b,c,e:put([a,b,c,e],[[0,1,2],[0,2,3]])
        box((-half-u,-.0,w),(half-u,0,w),(half-u,h+.3,w),(-half-u,h+.3,w));box((-half-u,0,w),(half-u,0,w),(half-u,0,d),(-half-u,0,d))
        for k in(-1,1):box((-u,h,w),(k*half-u,0,w),(k*half-u,0,d),(-u,h,d))
        for p in sorted(glob.glob(os.path.join(E.WORK,'gable','W*.npz'))):
            if os.path.basename(p)[:-4]==name:continue
            q=np.load(p)
            if 'lv' in q and abs(float(q['u'])-u)<3:put(q['lv']+np.float32([float(q['u'])-u,0,0]),q['lf'])
        return np.concatenate(V),np.concatenate(F)
    return make
row=('W-KEKROPS','W-DAUGHTER','W-RIVER','W-ILISSOS','W-KALLIRRHOE')
def figure(name):return {**E.figure(name),'stand':around(name)}
figures={'gable-'+n.lower():figure(n) for n in row if os.path.exists(E.path(n))}
finishes={
 'gable-w-kekrops:painted':coat(0x3c2413,paint={'skin':man(),'hair':hair(0x4b2c1d,0x80553a),'gold':gold(),'snake':{'colour':0x2c6a93,'cover':.90,'opaque':.6,'rough':.45},
   **cloth('mantle',madder,.80,ink,'meander',0xe9c77c,line=0xe0b45c)}),
 'gable-w-daughter:painted':coat(0x5a3a1e,paint={'skin':woman(),'hair':hair(0x7a4524,0xb07c44,0x34180c),'belt':{'colour':madder,'cover':.92},
   **cloth('peplos',white,.42,blue,'waves',line=madder,sown=('cross',blue,redochre,.085,.0095))}),
 'gable-w-river:painted':coat(0x3d5a66,paint={'skin':man(0x9c5a38),'hair':hair(0x3f2719,0x76523c),'band':{'colour':0x6f8a4a,'cover':.92,'rough':.55},
   **cloth('mantle',ochre,.66,blue,'waves',line=0xf3e6c8)}),
 'gable-w-ilissos:painted':coat(0x4a3018,paint={'skin':man(0xab6640),'hair':hair(0x5e3820,0x9a6a40),'band':gold(),'belt':{'colour':madder,'cover':.92},
   **cloth('chiton',white,.48,redochre,'battlement'),**cloth('mantle',0xb87a35,.72,madder,'waves',line=madder)}),
 'gable-w-kallirrhoe:painted':coat(0x5f7f8c,paint={'skin':woman(),'hair':hair(0x8a5228,0xc08c4c,0x3a1c0c),'belt':{'colour':madder,'cover':.92},
   **cloth('chiton',white,.40,blue,'tongues'),**cloth('mantle',redochre,.76,0xe0b45c,'waves',madder)}),
}
