"""The west gable of the Parthenon, the contest for Attica, as statues of this workshop: shape in gables_west.py, colours here.

Every colour of the west is conjectural but for the blue ground and traces of blue on cloth (G. Verri and others, Antiquity 97, 2023);
the scheme is that of the east (gods.py), so that the two gables look as if one painter had done both.
"""
import glob,os,json,numpy as np
import gods as E
from gods import gold,wood,man,woman,hair,cloth,coat,cushion,madder,redochre,ochre,white,blue,ink
row=('W-ATHENA','W-POSEIDON','W-OLIVE','W-TEAM-LEFT','W-TEAM-RIGHT')
def around(name):
    """What stands round him and throws shade: wall, shelf, cornice, and the neighbours that are carved already."""
    def make():
        z=np.load(E.path(name));u=float(z['u']);h,s,d,half=z['field'];V,F,n=[],[],0
        def put(v,f):
            nonlocal n;V.append(np.asarray(v,np.float32));F.append(np.asarray(f,np.int32)+n);n+=len(V[-1])
        w=.03;box=lambda a,b,c,e:put([a,b,c,e],[[0,1,2],[0,2,3]])
        box((-half-u,-.0,w),(half-u,0,w),(half-u,h+.3,w),(-half-u,h+.3,w));box((-half-u,0,w),(half-u,0,w),(half-u,0,d),(-half-u,0,d))
        for k in(-1,1):box((-u,h,w),(k*half-u,0,w),(k*half-u,0,d),(-u,h,d))
        for p in sorted(glob.glob(os.path.join(E.WORK,'gable','W-*.npz'))):
            if os.path.basename(p)[:-4]==name:continue
            q=np.load(p)
            if 'lv' in q and abs(float(q['u'])-u)<4:put(q['lv']+np.float32([float(q['u'])-u,0,0]),q['lf'])
        return np.concatenate(V),np.concatenate(F)
    return make
figures={'gable-'+n.lower():{**E.figure(n),'stand':around(n)} for n in row if os.path.exists(E.path(n))}
if 'gable-w-olive' in figures:figures['gable-w-olive']['levels']=[(24000,768),(10000,512),(5600,0)]   # hundreds of leaves: with fewer corners the crown would go bald far away
finishes={
 'gable-w-athena:painted':coat(0x5f7f8c,paint={'skin':woman(),'hair':hair(0x8a5228,0xc08c4c,0x3a1c0c),'cap':gold(0xd9a444),'crest':{'colour':redochre,'cover':.95,'opaque':.6,'rough':.7},
   'belt':{'colour':madder,'cover':.92},'scales':{'colour':0x35606e,'cover':.93,'opaque':.6,'rough':.5},'snake':{'colour':0x6f7f3c,'cover':.92,'rough':.5},'gorgon':{'colour':0xefdcb8,'cover':.75,'rough':.5},
   'gold':gold(),'wood':wood(0x7a4c2a),'bronze':gold(0xb87a3a),**cloth('peplos',white,.42,blue,'meander',line=madder,sown=('cross',blue,redochre,.095,.0105))}),
 'gable-w-poseidon:painted':coat(0x3d5a66,paint={'skin':man(0x9c5a38),'hair':hair(0x3f2719,0x76523c),'band':{'colour':0x6f8a4a,'cover':.92,'rough':.55},'wood':wood(0x5d3a24),'gold':gold(0xc98f42),
   **cloth('mantle',redochre,.80,blue,'waves',line=0xe0b45c)}),
 'gable-w-olive:painted':coat(0x2a160c,paint={'wood':wood(0x6d4a30),'leaf':{'colour':0x5f7a45,'cover':.90,'opaque':.6,'rough':.55},'olive':{'colour':0x2f2433,'cover':.92,'rough':.4},'snake':{'colour':0x2c6a93,'cover':.90,'opaque':.6,'rough':.45},'rock':{'colour':0x9a8a72,'cover':.55,'rough':.75}}),
 'gable-w-team-left:painted':coat(0x2a160c,paint={'horse':{'colour':0xf1e6d0,'cover':.55,'opaque':.45,'rough':.45},'mane':{'colour':0xb9803a,'cover':.90,'opaque':.6,'rough':.6},'horse-eye':{'colour':0x2a160c,'cover':.95,'opaque':.8,'rough':.25},'strap':{'colour':madder,'cover':.92,'rough':.55},'bit':gold(),'wood':wood(),'gold':gold()}),
 'gable-w-team-right:painted':coat(0x2a160c,paint={'horse':{'colour':0x8a4a28,'cover':.80,'opaque':.5,'rough':.42},'mane':{'colour':0x2c170d,'cover':.92,'opaque':.6,'rough':.6},'horse-eye':{'colour':0x180d07,'cover':.95,'opaque':.8,'rough':.25},'strap':{'colour':blue,'cover':.92,'rough':.55},'bit':gold(),'wood':wood(),'gold':gold()}),
}
