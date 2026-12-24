"""Heads from the museum casts (Statens Museum for Kunst, public domain; see ATTRIBUTIONS.md), brought into one frame:
face towards +z, chin to crown one unit, so that any of them can sit on a posed body."""
import os,numpy as np
from scipy.spatial import cKDTree
import body as B,native as N
here=os.path.dirname(os.path.abspath(__file__));RAW=os.path.join(here,'../../external_assets/scans/_raw/')
UP=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
# name: cast, middle of the head, height chin to crown, yaw and pitch of the face, what of the face to fit (upper: above the beard)
HEADS={
 'fillet':('athena_lemnia',(-.131,1.856,.069),.275,-48,10,'all'),'bun':('citizens/hero_woman_hebe_KAS2918',(.009,1.846,.023),.252,33,12,'all',1),
 'braids':('citizens/citizen_woman_peplos_KAS838',(-.012,1.798,-.019),.24,0,0,'all'),'flowers':('citizens/citizen_woman_cloak_KAS252',(.236,1.853,.103),.251,8,4,'all'),
 'diadem':('citizens/citizen_woman_chiton_KAS199',(-.073,1.849,-.010),.262,38,0,'all'),'veil':('citizens/citizen_veiled_woman_KAS487',(.056,1.46,.061),1.05,10,5,'all'),
 'mourner':('citizens/citizen_seated_woman_KAS202',(0,1.82,-.05),.30,-55,25,'all'),'god':('zeus_artemision',(-.059,1.86,.095),.27,68,0,'upper'),
 'citizen':('citizens/citizen_sophocles_KAS633',(-.08,1.867,-.035),.26,12,0,'upper'),'elder':('citizens/citizen_philosopher_KAS240',(.07,1.862,.111),.27,-20,12,'upper'),
 'worker':('citizens/citizen_demosthenes_KAS629',(.038,1.864,.017),.262,-22,10,'upper'),'old':('citizens/citizen_zeno_KAS745',(0,1.44,.08),1.1,-5,0,'upper'),
 'general':('hermes_head',(.02,.97,.046),.94,14,0,'upper'),'warrior':('citizens/citizen_hoplite_KAS2126',(.115,1.745,.005),.198,90,2,'all',1),
 'youth':('citizens/citizen_standing_youth_KAS458',(-.112,1.77,-.088),.22,-40,-15,'all'),'locks':('apollo_lykeios',(-.102,1.818,-.126),.258,25,0,'all'),
 'kore':('kore_acropolis',(0,1.863,.078),.262,0,0,'all'),'silen':('citizens/citizen_father_child_KAS350',(.172,1.85,-.04),.27,40,25,'upper'),
 'athena':('athena_promachos',(.056,1.697,.055),.225,18,3,'all'),'crest':('athena_armed',(-.091,1.66,-.08),.19,0,0,'all'),'short':('dionysus_reclining',(.63,1.75,-.39),.48,-48,0,'all')}
AX={'athena_armed':np.eye(3),'dionysus_reclining':np.eye(3)}
def cast(n):
    b=open(RAW+n+'.stl','rb').read();m=(len(b)-84)//50;t=np.frombuffer(b,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),m,84)['v'].astype(float)
    v=t.reshape(-1,3)@AX.get(n,UP).T;lo,hi=v.min(0),v.max(0);return ((v-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*(2/(hi[1]-lo[1]))).reshape(-1,3,3)
def template():
    """The plain face the casts are laid on: chin at -.5, crown at +.5."""
    f=B.Figure(sex='male',muscle=.6);v=f.rest;w=B.weights_under('head');m=np.zeros(len(v),bool);m[np.unique(f.B['faces']['body'])]=True;m&=w>.5;h=v[m];top=h[:,1].max();fr=h[abs(h[:,0])<.012];nose=fr[fr[:,2].argmax()];low=fr[(fr[:,1]<nose[1]-.05)&(fr[:,2]>nose[2]-.05)];chin=low[:,1].min()
    H=top-chin;c=np.array([0,(top+chin)/2,(h[:,2].max()+h[:,2].min())/2]);return (h-c)/H,c,H
def fit(name):
    n,c,H,yaw,pitch,how=HEADS[name][:6];tight=.02 if len(HEADS[name])>6 else .14;t=cast(n);c=np.array(c,float);m=(np.linalg.norm(t.mean(1)-c,axis=1)<H*1.25);t=t[m];P=t.reshape(-1,3);T,_,_=template()
    face=T[(T[:,2]>.18)&(T[:,1]<.27)&(T[:,1]>(-.12 if how=='upper' else -.46))&(abs(T[:,0])<.26)];tree=cKDTree(P[::3 if len(P)>300000 else 1]);R=B.turn([0,1,0],yaw)@B.turn([1,0,0],pitch);s=H;o=c.copy()
    for k in range(70):
        q=face@R.T*s+o;d,i=tree.query(q,workers=2);keep=d<np.quantile(d,.55+.3*min(1,k/40));A=face[keep];Q=tree.data[i[keep]];ca,cq=A.mean(0),Q.mean(0);U,D,Vt=np.linalg.svd((Q-cq).T@(A-ca));E=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);R=U@E@Vt;s=np.clip((D*np.diag(E)).sum()/((A-ca)**2).sum(),H*(1-tight),H*(1+tight));o=cq-s*R@ca
    return t,R,s,o,np.sqrt((d[keep]**2).mean())/s
def load(name):
    p=f'{N.WORK}/head-{name}.npz'
    if os.path.exists(p):return np.load(p)['t']
    t,R,s,o,e=fit(name);q=(t.reshape(-1,3)-o)@R/s;q=q.reshape(-1,3,3);yaw=np.degrees(np.arctan2(R[0,2],R[2,2]));print(name,'yaw',yaw.round(1),'pitch',np.degrees(np.arcsin(-R[1,2])).round(1),'size',round(float(s),3),'centre',o.round(3),'misfit',round(float(e),4),len(q));np.savez(p,t=q.astype(np.float32));return q
