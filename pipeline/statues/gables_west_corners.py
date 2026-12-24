"""The corners of the Parthenon's west gable: Kekrops with his daughter, the river god, and the two figures at the right end.

  python3.11 gables_west_corners.py WORK/gable NAME ...        NAME: W-KEKROPS W-DAUGHTER W-RIVER W-ILISSOS W-KALLIRRHOE

Order and gestures follow the drawings of 1674 and the marbles (data/history/parthenon-sculpture.json, gables, west: A, B, C, V, W).
A leans back on his left hand, his legs towards the corner (London). B sits on the ground, his weight on the left hand upon the
coils of a snake, C kneels beside him with an arm round his neck (both still in the gable until the last century). V kneels in a
short cloak, W lies and looks to the middle. Heads, most hands and all colours are lost: ours. Ours too: a mantle over the hips
of the men, who are bare on the stone, and the water of the river that fills the low corner.
"""
import sys,numpy as np
import gables as Q
from gables import B,D,R,S,T,V,unit,legs,god,girl,woman,youth,man,crag,HEAVY,rod,on_shoulder
def coils(m,c,turns=2.0,r=.155,t=.046):
    """A thick snake in rings one upon the other: the tail runs out on the ground, the neck rises before the girl and looks to the middle."""
    a=np.linspace(-.80*2*np.pi,2*np.pi*turns,150);k=np.clip(-a/(1.6*np.pi),0,1);ra=r*(1+.42*k)*(1-.03*np.clip(a,0,None)/6.28)
    q=np.column_stack([c[0]+np.cos(a)*ra,c[1]+t*(.92-.55*k)+np.clip(a,0,None)/(2*np.pi)*t*1.75,c[2]+np.sin(a)*ra*.92]);e=q[-1];up=np.array([e+[-.004,.03,.055],e+[.035,.09,.075],e+[.085,.18,.050],e+[.105,.27,.030],e+[.125,.335,.055],e+[.165,.365,.095]])
    q=S.curve(np.vstack([q[::5],up]),340);l=np.r_[0,np.linalg.norm(np.diff(q,axis=0),axis=1).cumsum()];l/=l[-1];m.add(S.sweep(q,np.interp(l,[0,.05,.16,.34,.80,.93,.965,.985,1],[.004,.014,.030,t,t,.026,.029,.022,.006]),20),'snake')
    f=unit(q[-1]-q[-12]);x=unit(np.cross([0,1.,0],f))
    for g in(-1,1):m.add(S.ball(q[-16]+x*g*.021+[0,.013,0],(.0062,.0062,.0062),10),'gold')
def KEKROPS(q):
    """B. The first king of Attica, on the ground, his weight on the left hand upon the coils of his snake; he looks to the contest."""
    m=R.Model({**god,'weight':.56,'age':.62},dict(hips=(0,.20,-.04),pelvis=(-20,2,-50),spine=(8,6,16),chest=(4,6,18),neck=(2,2,54),**legs(dict(foot=(-.44,.045,.30),yaw=-78,pitch=10,knee=(-.55,.15,1)),dict(foot=(-.62,.0,-.02),yaw=-62,knee=(-.25,1,.1))),
      armL=dict(hand=(.42,.262,.30),elbow=(.7,-.1,-.6),fingers=(.75,-.25,.6),palm=(.05,-1,.05),grip='relaxed'),armR=dict(hand=(-.44,.565,.06),elbow=(-.6,-.3,-.7),fingers=(-.8,-.45,.3),palm=(.1,-.95,.1),grip='relaxed')),
      [('lap',dict(hem=.02,**{**HEAVY,'width':2.0,'flutes':12,'twist':-.18}))],('citizen',{}),81,quick=q);coils(m,(.44,0,.26));return m
def DAUGHTER(q):
    """C. On her knees beside her father, whom she holds round the neck; her head turns to the contest."""
    m=R.Model({**girl,'weight':.52},dict(hips=(.02,.42,-.08),pelvis=(6,-3,-20),spine=(2,-7,2),chest=(0,-8,2),neck=(2,4,50),**legs(dict(foot=(.10,.07,-.44),yaw=-14,pitch=72,knee=(0,-.7,1)),dict(foot=(-.06,.07,-.46),yaw=-18,pitch=72,knee=(-.2,-.7,1))),
      armR=dict(hand=(-.66,.76,.17),elbow=(-.1,-.3,-1),fingers=(-.60,-.45,.65),palm=(-.1,-.8,-.55),grip='relaxed'),armL=dict(hand=(.015,.83,.20),elbow=(.9,-.45,-.1),fingers=(-.85,.45,.1),palm=(0,-.1,-1),grip='relaxed')),
      [('peplos',dict(width=2.5,flutes=34,overfold=.30,hem=.015,press_=14))],('bun',{}),82,quick=q);return m
def RIVER(q):
    """A. The river god starts up on his left arm, his legs towards the corner."""
    m=R.Model({**god,'age':.48,'weight':.52},dict(hips=(-.04,.17,-.02),pelvis=(-34,4,-66),spine=(12,12,24),chest=(4,10,26),neck=(-8,-8,50),**legs(dict(foot=(-.92,.04,.20),yaw=-84,pitch=22,knee=(-.4,.5,1)),dict(foot=(-.70,.0,-.04),yaw=-76,knee=(-.2,1,.1))),
      armL=dict(hand=(.47,.100,.20),elbow=(.6,-.1,-.8),fingers=(.8,.05,.6),palm=(0,-1,0),grip='relaxed'),armR=dict(hand=(-.42,.52,.10),elbow=(-.6,-.3,-.7),fingers=(-.8,-.5,.2),palm=(.1,-.95,.1),grip='relaxed')),
      [('lap',dict(hem=.02,**{**HEAVY,'width':2.0,'flutes':13,'twist':.16}))],('fillet',{}),83,quick=q);return m
def ILISSOS(q):
    """V. A man on one knee in a short cloak, who looks up to the contest."""
    m=R.Model({**youth,'weight':.5},dict(hips=(0,.44,-.02),pelvis=(6,2,-34),spine=(4,2,6),chest=(2,2,8),neck=(-4,0,-22),**legs(dict(foot=(.12,.07,-.40),yaw=-26,pitch=70,knee=(0,-.7,1)),dict(foot=(-.34,0,.22),yaw=-48,knee=(-.4,.8,.6))),
      armR=dict(hand=(-.30,.56,.26),elbow=(-.9,-.2,-.4),fingers=(-.3,-.4,.9),palm=(.1,-1,.1),grip='relaxed'),armL=dict(hand=(.17,.47,.19),elbow=(1,-.1,-.3),fingers=(-.45,-.75,.35),palm=(-.2,-.2,-1),grip='relaxed')),
      [('tunic',dict(width=1.8,flutes=28,hem=.24)),('chlamys',dict(pin='R',length=.80,width=1.4))],('fillet',{'mirror':True}),84,quick=q);return m
def KALLIRRHOE(q):
    """W. The spring lies in the right corner and lifts herself on her arm to look back to the middle."""
    m=R.Model({**woman,'age':.46},dict(hips=(.04,.17,-.02),pelvis=(-34,-4,66),spine=(12,-12,-24),chest=(4,-10,-26),neck=(-8,8,-50),**legs(dict(foot=(.92,.05,.04),yaw=84,pitch=24,knee=(.4,.8,.3)),dict(foot=(.84,.04,.22),yaw=76,pitch=22,knee=(.4,.5,1))),
      armR=dict(hand=(-.47,.100,.20),elbow=(-.6,-.1,-.8),fingers=(-.8,.05,.6),palm=(0,-1,0),grip='relaxed'),armL=dict(hand=(.34,.46,.22),elbow=(.6,-.3,-.7),fingers=(.8,-.5,.3),palm=(-.1,-.95,.1),grip='relaxed')),
      [('chiton',dict(width=2.6,flutes=44,hem=.02,press_=22,sleeves=.15,buttons=3)),('lap',dict(hem=.02,width=2.3,flutes=14,roll=.18))],('bun',{'mirror':True}),85,quick=q);return m
Q.ALL.update({'W-KEKROPS':KEKROPS,'W-DAUGHTER':DAUGHTER,'W-RIVER':RIVER,'W-ILISSOS':ILISSOS,'W-KALLIRRHOE':KALLIRRHOE})
Q.PLACE.update({'W-KEKROPS':(-8.95,0,.42,0,1.20),'W-DAUGHTER':(-8.16,0,.22,0,1.20),'W-RIVER':(-10.75,0,.42,0,1.20),'W-ILISSOS':(8.60,0,.40,0,1.15),'W-KALLIRRHOE':(10.55,0,.42,0,1.18)})
if __name__=='__main__':
    import os
    for n in sys.argv[2:]:Q.stone(n,sys.argv[1],int(os.environ.get('QUICK','0')))
