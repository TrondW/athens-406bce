#!/usr/bin/env python3.11
# The steady gaits of Lykos, worked out and not copied: one stride at each speed that stands on
# the ground without sliding, falls freely in the air, asks little of its joints and lies near the
# published curves of a man of his size. Writes src/game/hero-gait-data.js.
#
#   taskpolicy -a python3.11 pipeline/hero-gait-opt.py            all of them, about two minutes on one thread
#   taskpolicy -a python3.11 pipeline/hero-gait-opt.py 1.5 4.6    only these, printed and not written
#
# A flat body of seven parts with his leg lengths. Unknown are harmonics over the stride for thigh,
# knee and foot, and for height, sway and lean of the hips. The hip points are moved by the turn and
# the list of the hips, the toes are a joint of their own: the tips hold the ground last. After
# Winter, Perry and Murray (walk) and Novacheck and Weyand (run), rounded from memory: targets, not
# evidence. The method is a least-squares version of trajectory optimisation as in Winter's and
# Srinivasan's work. No recording of a person is in it.
import base64,json,pathlib,sys,time
import numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator
np.seterr(all='ignore')
D=np.pi/180;G=9.81;M=70.;SCALE=.955
L1,L2=.3989*SCALE,.3963*SCALE;ANK,BALL,HEEL,TIP,HALF=.102*SCALE,.138*SCALE,-.055*SCALE,.068*SCALE,.088*SCALE
mS=dict(hat=.678*M,th=.1*M,sh=.0465*M,ft=.0145*M);IH=mS['hat']*.24**2*1.6;IT=mS['th']*(.323*L1)**2;IS=mS['sh']*(.302*L2)**2;HC=.30
N=96;s=np.arange(N)/N
# speed, steps a minute, share of the stride on the ground, share of it over the toe tips, thigh, knee and foot by per cent of the stride,
# lean of the trunk, turn and list of the hip line (degrees, each way)
WALK=dict(th=[(0,24),(10,20),(20,12),(30,3),(40,-5),(50,-11),(60,-9),(70,8),(80,21),(90,25)],kn=[(0,5),(5,10),(12,17),(20,15),(30,8),(40,5),(50,10),(60,37),(70,60),(73,61),(80,50),(90,18),(97,4)],ft=[(0,18),(7,2),(12,0),(35,-2),(40,-6),(50,-27),(60,-58),(65,-60),(75,-36),(85,0),(95,18)])
def walk(k,flex,swing,foot):
    # A shorter step is the same step with everything smaller.
    return dict(th=[(p,a*k) for p,a in WALK['th']],kn=[(p,a*(flex if p<=30 else 1 if p<55 else swing)) for p,a in WALK['kn']],ft=[(p,a*foot) for p,a in WALK['ft']])
GAITS={
 .5:dict(cad=70,duty=.67,roll=.07,lean=1,turn=2.2,list=3.0,**walk(.62,.45,.80,.68)),
 .8:dict(cad=88,duty=.65,roll=.07,lean=1.5,turn=3,list=3.6,**walk(.74,.55,.88,.78)),
 1.1:dict(cad=102,duty=.63,roll=.07,lean=2,turn=3.8,list=4.2,**walk(.87,.75,.95,.89)),
 1.5:dict(cad=118,duty=.61,roll=.07,lean=2.5,turn=4.8,list=4.8,**walk(1,1,1,1)),
 2.0:dict(cad=138,duty=.575,roll=.07,lean=4,turn=6,list=5.2,**walk(1.16,1.25,1.05,1.06)),
 2.4:dict(cad=151,duty=.545,roll=.065,lean=5.5,turn=7,list=5.4,**walk(1.27,1.4,1.08,1.1)),
 # running
 # an easy trot: short light steps, the feet low, little up and down
 -2.0:dict(cad=160,duty=.45,roll=.04,lean=3.5,turn=5,list=4,th=[(0,21),(10,17),(20,8),(30,-4),(45,-15),(52,-9),(62,5),(72,17),(82,25),(91,24)],kn=[(0,14),(15,36),(20,35),(30,26),(45,19),(53,42),(62,62),(69,67),(77,57),(86,30),(94,14)],ft=[(0,10),(6,0),(20,-1),(29,-12),(42,-48),(50,-68),(60,-62),(70,-36),(80,-8),(90,9)]),
 -2.4:dict(cad=164,duty=.42,roll=.04,lean=4.5,turn=6,list=4,th=[(0,24),(10,20),(20,9),(30,-6),(42,-18),(51,-10),(61,6),(71,20),(81,28),(91,27)],kn=[(0,14),(15,39),(20,38),(30,27),(42,18),(52,45),(61,68),(68,74),(76,64),(86,35),(94,15)],ft=[(0,10),(6,0),(20,-1),(30,-12),(42,-50),(52,-70),(62,-62),(72,-34),(82,-8),(91,8)]),
 -3.2:dict(cad=164,duty=.35,roll=.035,lean=6.5,turn=7,list=4,th=[(0,27),(10,21),(20,6),(30,-15),(36,-22),(50,-9),(60,11),(70,28),(80,36),(90,34)],kn=[(0,14),(13,42),(20,38),(29,22),(35,18),(50,60),(60,85),(66,90),(75,74),(85,38),(94,14)],ft=[(0,9),(6,0),(17,-2),(25,-15),(35,-53),(48,-82),(56,-80),(70,-46),(80,-13),(90,7)]),
 -4.6:dict(cad=172,duty=.30,roll=.03,lean=8.5,turn=8.5,list=4,th=[(0,30),(10,22),(20,2),(31,-25),(40,-22),(50,-4),(60,18),(70,34),(80,42),(90,38)],kn=[(0,15),(12,43),(20,37),(31,18),(40,40),(50,75),(60,95),(65,96),(75,75),(85,38),(94,14)],ft=[(0,8),(6,0),(15,-2),(22,-18),(31,-55),(40,-85),(50,-95),(60,-85),(70,-50),(80,-15),(90,6)]),
 # the knee comes high, the foot down under a bent knee that gives; the push is long and even
 -6.5:dict(cad=204,duty=.255,roll=.03,lean=14,turn=10,list=3.2,shape=.6,flat=3.2,th=[(0,33),(8,25),(16,7),(25,-24),(34,-26),(44,-4),(55,28),(66,54),(75,64),(84,59),(93,44)],kn=[(0,29),(9,45),(16,42),(25,20),(36,54),(46,90),(56,108),(65,108),(76,88),(86,54),(94,31)],ft=[(0,1),(5,-3),(12,-8),(18,-28),(25,-58),(35,-88),(46,-100),(57,-86),(68,-42),(80,-6),(90,5)]),
}
def ref(k):
    a=np.array([(x-100,y) for x,y in k]+k+[(x+100,y) for x,y in k],float);return PchipInterpolator(a[:,0],a[:,1])(s*100)*D
def basis(T,hs):
    w=2*np.pi*np.array(hs)/T;t=s*T;c=np.cos(np.outer(t,w));n=np.sin(np.outer(t,w));o=np.ones((N,1));z=0*o
    return np.hstack([o,c,n]),np.hstack([z,-n*w,c*w]),np.hstack([z,-c*w*w,-n*w*w])
def girdle(g,T):
    """How far turn and list move the hip of the leg whose stride this is: ahead and up, with two time derivatives."""
    w=2*np.pi/T;t=s*T;lag=(.15 if g['duty']>.5 else g['duty']/2)*T;a,b=HALF*np.sin(g['turn']*D),HALF*np.sin(g['list']*D)
    return [np.array([a*np.cos(w*t),b*np.cos(w*(t-lag))]),np.array([-a*w*np.sin(w*t),-b*w*np.sin(w*(t-lag))]),np.array([-a*w*w*np.cos(w*t),-b*w*w*np.cos(w*(t-lag))])]
def body(q,qd,qdd,gd):
    H=N//2;ro=lambda a:np.roll(a,-H)
    def seg(ang,angd,angdd,l):
        S,C=np.sin(ang),np.cos(ang);return np.array([l*S,-l*C]),np.array([l*C*angd,l*S*angd]),np.array([l*(C*angdd-S*angd**2),l*(S*angdd+C*angd**2)])
    hip=[np.array([a[0],a[1]]) for a in (q,qd,qdd)];hat=seg(-q[2]+np.pi,-qd[2],-qdd[2],HC);legs=[];parts=[(mS['hat'],hip[0]+hat[0],hip[2]+hat[2],IH*(-qdd[2]))]
    for n,f in enumerate((lambda a:a,ro)):
        t=[f(a[3]) for a in (q,qd,qdd)];k=[f(a[4]) for a in (q,qd,qdd)];sh=[t[i]-k[i] for i in range(3)];fo=[f(a[5]) for a in (q,qd,qdd)];hp=[hip[i]+np.array([f(gd[i][0]),f(gd[i][1])]) for i in range(3)]
        a=seg(*t,L1);b=seg(*sh,L2);kne=[hp[i]+a[i] for i in range(3)];ank=[kne[i]+b[i] for i in range(3)];tc=[hp[i]+.433*a[i] for i in range(3)];sc=[kne[i]+.433*b[i] for i in range(3)]
        parts+=[(mS['th'],tc[0],tc[2],IT*t[2]),(mS['sh'],sc[0],sc[2],IS*sh[2]),(mS['ft'],ank[0],ank[2],0*t[2])]
        C,S=np.cos(fo[0]),np.sin(fo[0]);pt=lambda X:ank[0]+np.array([X*C+ANK*S,X*S-ANK*C]);legs.append(dict(hip=hp,kne=kne,ank=ank,tc=tc,sc=sc,t=t,sh=sh,foot=fo[0],heel=pt(HEEL),ball=pt(BALL)))
    com=sum(m*c for m,c,_,_ in parts)/M;F=sum(m*a for m,_,a,_ in parts)+np.array([0*s,M*G+0*s]);mom=sum(m*(c[0]*(a[1]+G)-c[1]*a[0])+I for m,c,a,I in parts);return com,F,mom,legs
X=lambda r,h:r[0]*h[1]-r[1]*h[0]
def moments(l,f,cop):
    a,k,h=l['ank'],l['kne'],l['hip'];gr=np.array([0*cop,-G+0*cop]);fa=f+mS['ft']*(gr-a[2]);ta=X(np.array([cop,0*cop])-a[0],f)
    fk=fa+mS['sh']*(gr-l['sc'][2]);tk=ta+X(a[0]-k[0],fa)+X(l['sc'][0]-k[0],mS['sh']*(gr-l['sc'][2]))-IS*l['sh'][2];return ta,tk,tk+X(k[0]-h[0],fk)+X(l['tc'][0]-h[0],mS['th']*(gr-l['tc'][2]))-IT*l['t'][2]
def solve(key,start=None):
    g=GAITS[key];K=8 if g['duty']>.5 else 10;v=abs(key);T=120/g['cad'];duty,roll=g['duty'],g['roll'];walks=duty>.5;rt,rk,rf=(ref(g[k]) for k in ('th','kn','ft'));B=basis(T,range(1,K+1));E=basis(T,[2,4,6]);nb=B[0].shape[1];ne=E[0].shape[1];gd=girdle(g,T);trav=v*T*s
    fit=lambda r:np.linalg.lstsq(B[0],r,rcond=None)[0]
    heel=s<(.12 if walks else .03);ball=(s>=(.07 if walks else .05))&(s<duty-roll-.001);tips=(s>=duty-roll-.001)&(s<=duty+1e-6);sw=s>duty
    up=np.where(sw,np.sin(np.pi*(s-duty)/(1-duty)),0)
    def unpack(z):
        e=z[:3*ne].reshape(3,ne);b=z[3*ne:].reshape(3,nb);return [[A@e[i] for i in range(3)]+[Q@b[i] for i in range(3)] for A,Q in zip(E,B)]
    flat=1/np.mean(np.sin(np.pi*(np.arange(400)+.5)/400)**g.get('shape',1)) # so that it bears his weight, whatever its shape
    c0=.8*duty;late=np.where(s<c0,1.5,1.) if not walks else np.where((s>.24)&(s<.48),2.2,1.);land=np.where((s>.93)|(s<.04),g.get('flat',1.8),1.)
    def parts(z):
        q,qd,qdd=unpack(z);com,F,mom,legs=body(q,qd,qdd,gd);l=legs[0];W=M*G;o={}
        x0=np.concatenate([(l['heel'][0]+trav)[heel],(l['ball'][0]+trav)[ball]-(BALL-HEEL)]);mid=x0.mean();o['slip']=x0-mid;o['ground']=np.concatenate([l['heel'][1][heel],l['ball'][1][ball]])
        # Over the tips: they stay where they were, the ball comes up behind them.
        bx=(l['ball'][0]+trav)[tips]-(BALL-HEEL)-mid;by=l['ball'][1][tips];o['tips']=np.hypot(TIP-bx,by)-TIP;o['toes']=np.concatenate([np.minimum(0,by),np.maximum(0,by-.62*TIP)])
        # A toe that hangs loose is bent up by a sixth of a right angle against the foot.
        tx=l['ball'][1]+TIP*np.sin(l['foot']+15*D);low=.012 if walks else .02;o['clear']=np.concatenate([np.minimum(0,p[sw]-h*up[sw]) for p,h in ((l['heel'][1],low+.01),(l['ball'][1],low),(tx,low))]+[np.minimum(0,l['heel'][1][~sw])])
        w=[];two=max(0,duty-.5)
        for i in range(2):
            u=(s+.5*i)%1;a=np.ones(N)*(u<duty)
            if two>0:a=np.where(u<two,.5-.5*np.cos(np.pi*u/two),np.where((u>.5)&(u<duty),.5+.5*np.cos(np.pi*(u-.5)/two),a))
            w.append(a)
        sup=(w[0]+w[1])>1e-6;tot=np.maximum(w[0]+w[1],1e-6);cop=mom/np.maximum(F[1],.15*W);fly=~sup
        o['fly']=np.concatenate([F[0][fly],F[1][fly]])/W if fly.any() else np.zeros(1);o['push']=np.concatenate([np.minimum(0,F[1]/W-.05)[sup],np.maximum(0,np.abs(F[0])-.5*np.maximum(F[1],0))[sup]/W]);ff=[F*(w[i]/tot)*sup for i in range(2)]
        if not walks:sh=sum(np.where(u<duty,flat*(.5/duty)*np.sin(np.pi*np.minimum(u,duty)/duty)**g.get('shape',1),0) for u in (s,(s+.5)%1))
        else:
            deep=np.clip((v-.4)/1.1,.15,1.5);h=PchipInterpolator([-.01,.03,.14,.30,.44,.53,.64],1+deep*np.array([0,0,.18,-.28,.12,0,.18]))(np.where(s%.5<.03,s%.5+.5,s%.5));sh=h/h.mean()
        o['shape']=F[1]/W-sh;lo=[np.where(l_['heel'][1]<.01,l_['heel'][0],l_['ball'][0]-.03) for l_ in legs];hi=[l_['ball'][0]+.06 for l_ in legs];c=[np.clip(cop,lo[i],hi[i]) for i in range(2)]
        o['roll']=np.where(sup,mom-sum(c[i]*ff[i][1] for i in range(2)),mom)/(W*.1);tau=moments(legs[0],ff[0],c[0]);o['tau']=np.concatenate(tau)/(W*.855);o['rate']=np.concatenate([np.gradient(t) for t in tau])/(W*.855)
        o['track']=np.concatenate([(q[3]-rt)/(4*D),(q[4]-rk)/(5*D)*late,(q[5]-rf)/(6*D)*land]);o['trunk']=(q[2]-g['lean']*D)/(2*D);o['knee']=np.minimum(0,q[4]-4.5*D)/D;return o,(q,com,F,l,tau)
    WT=dict(slip=1/.0011,ground=1/.0009,tips=1/.0015,toes=1/.004,clear=1/.004,fly=1/.02,push=1/.03,roll=1/.6,shape=1/.12,tau=2.2,rate=4.,track=.7,trunk=.5,knee=1.5)
    if walks:WT['shape']=1/.2;WT['track']=1.
    res=lambda z:np.concatenate([WT[k]*a for k,a in parts(z)[0].items()])
    if start is None:
        z0=np.concatenate([np.zeros(3*ne),fit(rt),fit(rk),fit(rf)]);z0[2*ne]=g['lean']*D;l=body(*unpack(z0),gd)[3];low=np.min([np.minimum(a['heel'][1],a['ball'][1]) for a in l],0);z0[ne:2*ne]=np.linalg.lstsq(E[0],-low,rcond=None)[0]
    else:z0=start.copy()
    r=least_squares(res,z0,x_scale='jac',max_nfev=220);return r,parts(r.x),dict(g=g,v=v,T=T,duty=duty,trav=trav,walks=walks)
def rows(p,c):
    """What the game reads: hips and one foot over its flat print, in metres of his resting body."""
    o,(q,com,F,l,tau)=p;a=l['foot'];S=SCALE;ank=l['ank'][0]/S;An,Ba,He,Ti=.102,.138,-.055,.068
    piv=np.where(a>0,He,Ba);dz=piv-(piv*np.cos(a)-An*np.sin(a))*1;dy=-(piv*np.sin(a)+An*np.cos(a)) # ankle over the pivot, see ankleAt in hero-gait.js
    ax=piv-piv*np.cos(a)-An*np.sin(a);ay=-piv*np.sin(a)+An*np.cos(a)
    ball=l['ball'][1]/S;on=(s<=c['duty']+1e-6)&(s>=c['duty']-c['g']['roll']-.001);tip=np.where(on,np.arcsin(np.clip(ball/Ti,0,.99)),0)
    z=ank[0]-ax-Ti*(1-np.cos(tip));h=ank[1]-ay-Ti*np.sin(tip);h=np.where(s<=c['duty']+1e-6,0,h)
    return dict(y=q[1]/S,sway=(q[0]-q[0].mean())/S,z=(z-q[0].mean()/S),h=h,a=a,tip=tip,thigh=q[3],knee=q[4])
def report(key,r,p,c,dt):
    o,(q,com,F,l,tau)=p;fly=np.abs(o['fly']).max();at=lambda x,pc:x[int(round(pc/100*N))%N]/D;d=c['duty']*100
    tr=o['track'].reshape(3,N)*np.array([[4],[5],[6]]);bad=[]
    out=f"{key:5}: {dt:4.1f} s, {r.nfev:3} rounds, slip {100*np.ptp(o['slip']):.2f} cm, off the ground {100*np.abs(o['ground']).max():.2f}, tips {100*np.abs(o['tips']).max():.2f}, flight {fly:.3f}, force {F[1].min()/M/G:.2f} to {F[1].max()/M/G:.2f}, hips up and down {100*np.ptp(q[1]):.1f} cm, knee: landing {at(q[4],0):.0f}, most in stance {q[4][s<.3].max()/D:.0f}, straightest {q[4][(s>.05)&(s<c['duty'])].min()/D:.0f}, toe-off {at(q[4],d):.0f}, swing {q[4].max()/D:.0f}; thigh {q[3].min()/D:.0f} to {q[3].max()/D:.0f}, landing {at(q[3],0):.0f}; foot {at(q[5],0):.0f} at landing, {at(q[5],d):.0f} at toe-off, moments {[round(float(np.abs(t).max()/M),1) for t in tau]}"
    if 100*np.ptp(o['slip'])>1:bad.append('slides')
    if fly>.06:bad.append('is held up in flight')
    if q[4].min()/D<3.4:bad.append('locks a knee')
    print(out+('   *** '+', '.join(bad) if bad else ''));return bad
if __name__=='__main__':
    want=[float(a) for a in sys.argv[1:]];done={};bad=[];last=None
    for key in GAITS:
        if want and key not in want:continue
        t=time.time();tries=[solve(key)]
        if last is not None and (last[0]>0)==(key>0):tries.append(solve(key,last[1]))
        r,p,c=min(tries,key=lambda x:x[0].cost);last=(key,r.x);bad+=[(key,b) for b in report(key,r,p,c,time.time()-t)];done[key]=(rows(p,c),c)
    if want:sys.exit(0)
    if bad:sys.exit('not written: '+str(bad))
    names=['y','sway','z','h','a','tip'];unit=[20000,20000,20000,20000,10000,10000];raw=[];table=[]
    for key,(w,c) in done.items():
        g=c['g'];table.append(dict(v=round(c['v']/SCALE,4),runs=not c['walks'],step=round(c['v']*c['T']/2/SCALE,4),duty=c['duty'],roll=g['roll'],turn=round(g['turn']*D,4),list=round(g['list']*D,4),lean=round(g['lean']*D,4)))
        raw.append(np.stack([np.round(w[n][::2]*u) for n,u in zip(names,unit)],1).astype('<i2').tobytes())
    out=pathlib.Path(__file__).resolve().parent.parent/'src/game/hero-gait-data.js'
    out.write_text('// Written by pipeline/hero-gait-opt.py: do not change by hand. One stride at each speed, 48 rows from the landing of the foot:\n// height and sway of the hips; the foot over its flat print: ahead, high, pitch; how far the toes themselves have come up.\n'
      f"export const UNITS={json.dumps(unit)};\nexport const STRIDES={json.dumps(table).replace('}, ','},'+chr(10))};\nexport const ROWS='{base64.b64encode(b''.join(raw)).decode()}';\n");print('written',out,out.stat().st_size,'bytes')
