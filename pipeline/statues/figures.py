"""What each statue is made of. Lengths in metres after scaling, y up, the figure facing +z.
All casts: SMK, Royal Cast Collection, Copenhagen, public domain (see ATTRIBUTIONS.md)."""
import numpy as np
levels=[(22000,1024),(4500,512),(1500,0)]
axes={'athena_armed':[[1,0,0],[0,1,0],[0,0,1]],'dionysus_reclining':[[1,0,0],[0,1,0],[0,0,1]]}
heights={}
def tube(points,radii,seg=20):
    """A closed round bar through points: shafts, blades (flat), sceptres."""
    P=np.array(points,float);R=[r if isinstance(r,tuple) else (r,r) for r in radii];V=[];d=P[-1]-P[0];d/=np.linalg.norm(d)
    a=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]);a/=np.linalg.norm(a);b=np.cross(d,a)
    for p,(r,s) in zip(P,R):
        for j in range(seg):t=j/seg*2*np.pi;V.append(p+a*np.cos(t)*r+b*np.sin(t)*s)
    F=[]
    for i in range(len(P)-1):
        for j in range(seg):
            k=(j+1)%seg;A,B,C,D=i*seg+j,i*seg+k,i*seg+seg+k,i*seg+seg+j;F+=[[A,B,C],[A,C,D]]
    n=len(V);V+=[P[0],P[-1]];e=(len(P)-1)*seg
    for j in range(seg):k=(j+1)%seg;F+=[[n,k,j],[n+1,e+j,e+k]]
    F=np.array(F);v=np.array(V)
    c=v.mean(0);t=v[F];vol=np.einsum('ij,ij->i',t[:,0]-c,np.cross(t[:,1]-c,t[:,2]-c)).sum()
    return v.astype(np.float32),(F if vol>0 else F[:,::-1]).astype(np.int32)
def blade(hand,dir,length=.62):
    """Straight Greek sword: grip, cross guard, leaf-shaped blade."""
    h=np.array(hand,float);d=np.array(dir,float);d/=np.linalg.norm(d);at=lambda s:h+d*s
    def make():
        V,F=[],[];n=0
        for v,f in (tube([at(-.075),at(-.07),at(-.055),at(-.05),at(.06)],[.01,.022,.022,.012,.013]),tube([at(.058),at(.062),at(.078),at(.082)],[(.03,.012),(.052,.014),(.052,.014),(.03,.012)]),
          tube([at(.07),at(.16),at(.07+length*.62),at(.07+length*.86),at(.07+length)],[(.023,.0055),(.02,.0055),(.028,.0055),(.02,.005),(.002,.002)])):V.append(v);F.append(f+n);n+=len(v)
        return np.concatenate(V),np.concatenate(F)
    return {'make':make}
def rod(a,b,r=.0125,tip=None):
    """A shaft; tip adds a leaf-shaped spearhead beyond b."""
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a)
    def make():
        A=tube([a,(a+b)/2,b],[r,r,r])
        if not tip:return A
        B=tube([b-d*.03,b+d*.05,b+d*.09,b+d*(.09+tip*.35),b+d*(.09+tip)],[(r*1.3,)*2,(r*1.1,)*2,(r*.9,)*2,(.026,.007),(.001,.001)]);return np.concatenate([A[0],B[0]]),np.concatenate([A[1],B[1]+len(A[0])])
    return {'make':make}
def limb(points,radii,folds=0,seg=36):
    """A soft limb: rounded ends, a curve through the points. With folds it is a sleeve: pleats that run
    down the arm, pinched where buttons held them, and slack that gathers at the bend."""
    def make():
        P=np.array(points,float);n=len(P);t=np.linspace(0,n-1,12*(n-1)+1);i=np.clip(t.astype(int),0,n-2);u=(t-i)[:,None];g=lambda a,k:a[np.clip(k,0,n-1)]
        def curve(a):p0,p1,p2,p3=g(a,i-1),g(a,i),g(a,i+1),g(a,i+2);return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u**2+(3*p1-p0-3*p2+p3)*u**3)
        q=curve(P);r=np.maximum(curve(np.array(radii,float)[:,None])[:,0],.001);c=[]
        for k,e in ((0,1),(-1,-2)):
            d=q[k]-q[e];d/=np.linalg.norm(d);c.append([(q[k]+d*r[k]*np.sin(a)*.7,r[k]*np.cos(a)) for a in np.linspace(.25,1.5,6)])
        A=[x for x in c[0][::-1]];Z=c[1];
        C=np.array([x[0] for x in A]+list(q)+[x[0] for x in Z]);v,f=tube(C,[x[1] for x in A]+list(r)+[x[1] for x in Z],seg)
        if folds:
            m=len(C);h=np.arange(seg)/seg*2*np.pi;w=v[:m*seg].reshape(m,seg,3).copy();s=np.linspace(0,1,m)[:,None]
            ph=folds*h+1.1*np.sin(2*h+3*s)+2.2*np.sin(3*s+h);g=.075*np.sin(ph+.6*np.sin(ph))+.04*np.sin(2.3*ph+9*s)+.05*np.sin(26*s+3*np.sin(h+1)+h)*np.exp(-((s-.55)/.28)**2)-.05*np.exp(-((s%.2-.1)/.02)**2)*np.exp(-((h-1.6)/.35)**2)
            w=C[:,None]+(w-C[:,None])*(1+g*np.minimum(1,np.minimum(s,1-s)*8+.25))[...,None];v=v.copy();v[:m*seg]=w.reshape(-1,3)
        return v,f
    return {'make':make}
def ball(c,r):
    c,r=np.array(c,float),np.array(r,float)
    return {'make':lambda:ellipsoid(c,r)}
def ellipsoid(c,r,n=40,m=22):
    V=[c+[0,-r[1],0]]+[c+np.array([np.cos(a)*np.sin(b)*r[0],np.sin(a)*r[1],np.cos(a)*np.cos(b)*r[2]]) for a in np.linspace(-1,1,m)[1:-1]*np.pi/2 for b in np.arange(n)/n*2*np.pi]+[c+[0,r[1],0]];F=[]
    for j in range(n):
        k=(j+1)%n;F+=[[0,1+k,1+j],[len(V)-1,len(V)-1-n+j,len(V)-1-n+k]]
        for i in range(m-3):a,b=1+i*n+j,1+i*n+k;F+=[[a,b,b+n],[a,b+n,a+n]]
    return np.array(V),np.array(F)

# Eyes and lips of each head: the view of heads.py (yaw, x, y, half width) and, in its 644-pixel picture,
# kind, x, y, half width, half height, roll.
heads={
 'zeus_artemision':{'view':(72,-.14,1.82,.08),'marks':[('eye',235,200,60,37,0),('eye',518,193,76,39,0),('mouth',395,520,72,28,0)]},
 'athena_lemnia':{'view':(-60,.05,1.80,.08),'marks':[('eye',47,222,62,25,0),('eye',315,217,63,23,0),('mouth',182,512,78,30,0)]},
 'hermes_head':{'view':(14,0,.85,.32),'marks':[('eye',188,194,64,28,0),('eye',458,195,62,28,0),('mouth',316,505,85,38,0)]},
 'athena_promachos':{'view':(17,.03,1.66,.08),'marks':[('eye',135,208,55,22,0),('eye',383,180,55,22,6),('mouth',290,471,72,28,5)]},
 'athena_armed':{'view':(-2,-.09,1.64,.08),'marks':[('eye',178,241,55,25,0),('eye',439,241,64,25,0),('mouth',318,501,98,30,0)]},
 'caryatid':{'view':(3,-.01,1.77,.08),'marks':[('eye',187,184,70,26,0),('eye',469,188,68,26,0),('mouth',327,486,82,27,0)]},
 'citizen_seated_woman_KAS202':{'view':(-50,-.03,1.71,.12),'marks':[('eye',140,312,50,15,20),('eye',338,207,60,18,25),('mouth',360,487,72,20,22)]},
}
# --- pieces taken from the casts ---------------------------------------------------------------
capsa={'make':lambda:tube([(-.285,.0685,-.09),(-.285,.24,-.09),(-.285,.41,-.09)],[.1135,.1135,.1135],64)}   # the Roman copyist's box of scrolls by the foot
citizen={'scan':'sophocles_theatre','keep':[((-.11,1.735,-.06),(0,-1,-.5))],'minus':[capsa]}
elderly={'scan':'citizen_philosopher_KAS240','keep':[((.06,1.72,.03),(0,-1,-.45))]}
def zeus_head(to,ry,rx=0,scale=1.):return {'scan':'zeus_artemision','keep':[((-.13,1.752,.03),(.42,1,0)),((.088,1.7,0),(-1,0,0))],'about':(-.13,1.71,.03),'to':to,'ry':ry,'rx':rx,'scale':scale}
def youth_head(to,ry,rx=0,scale=1.06):return {'scan':'athena_lemnia','keep':[((-.145,1.757,.07),(-.25,1,.1))],'about':(-.145,1.755,.07),'to':to,'ry':ry,'rx':rx,'scale':scale}
def general_head(to,ry=0,rx=.12,scale=.37):return {'scan':'hermes_head','keep':[((0,.60,-.12),(0,1,.36))],'about':(0,.62,-.10),'to':to,'ry':ry,'rx':rx,'scale':scale}
D=np.array([.497,.255,-.83])
def shield(c):  # the round shield of the Aegina warrior, but not the arm inside it
    P=np.array([(.17,1.50,-.06),(.30,1.33,-.10),(.58,1.25,-.13),(.70,1.23,-.14)]);d=np.full(len(c),9.)
    for a,b in zip(P[:-1],P[1:]):t=np.clip(((c-a)@(b-a))/((b-a)@(b-a)),0,1);d=np.minimum(d,np.linalg.norm(c-a-t[:,None]*(b-a),axis=1))
    return (c@D>.60)&(c[:,1]<1.75)&(d>.075)
lunge={'top':1.13,'hem':.74,'box':(-.34,.06,-.22,.26),'low':(-.56,.30,-.32,.34),'pleats':24,'amp':.016,'flare':.06,'tilt':(-.10,0),'dip':.03}
stride={'top':1.17,'hem':.72,'box':(-.42,.30,-.4,.4),'low':(-.55,.42,-.5,.5),'pleats':26,'amp':.017,'flare':.06,'tilt':(-.12,-.05),'dip':.03}
def forearm(mirror,to,dip,scale=1.4):
    """A forearm laid forward with an open hand, from the outstretched arm of the god of Artemision."""
    k=-1 if mirror else 1
    return {'scan':'zeus_artemision','mirror':mirror,'keep':[((.64,0,0),(1,0,0))],'about':(k*.64,1.60,.1),'to':to,'ry':-k*np.pi/2,'rz':dip,'scale':scale}
def slab(x,y,z):
    def make():
        v=np.array([(a,b,c) for a in x for b in y for c in z],float);f=np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]]);return v,f
    return {'make':make}
def bowl(c,r):return {'make':lambda:tube([np.array(c)+[0,y*r,0] for y in (0,.02,.10,.22,.30,.30,.24,.14,.10)],[k*r for k in (.3,.35,.72,.94,1.,.95,.86,.55,.02)],48)}
def drum(c,r):
    c=np.array(c,float);ax=np.array([-.52,.06,.85]);ax/=np.linalg.norm(ax)
    return {'make':lambda:tube([c+ax*t for t in (-.065,-.06,.06,.065,.066)],[r*.93,r,r,r*.95,r*.93],72)}
def kantharos(c,r):
    c=np.array(c,float);return {'make':lambda:tube([c+[0,y*r,0] for y in (-.75,-.68,-.6,-.2,.0,.15,.9,1.25,1.25,.95,.3)],[k*r for k in (.5,.5,.12,.12,.3,.62,.62,.86,.80,.56,.50)],48)}
def ivy(c,rx,rz,n=26,big=1.):
    """A crown of ivy: pointed leaves in two rows round the head."""
    def leaf(i):
        def make():
            t=i*2*np.pi/n;up=.02*(1 if i%2 else -1);p=np.array(c)+[np.sin(t)*rx,up+.012*np.cos(t),np.cos(t)*rz];o=np.array([np.sin(t),0,np.cos(t)]);side=np.array([np.cos(t),0,-np.sin(t)]);d=side*.5+np.array([0,1.,0])*(1 if i%2 else -.55)+o*.35;d/=np.linalg.norm(d)
            q=np.cross(d,o);q/=np.linalg.norm(q);o2=np.cross(q,d);out=[(0,.004),(.012,.026),(.026,.019),(.036,.023),(.062,.002)];V=[]
            for a,w in out:
                for s,h in ((-1,0),(0,.007),(1,0),(0,-.006)):V.append(p+(d*a+q*w*s+o2*(h+.004))*big)
            F=[]
            for k in range(4):
                for j in range(4):m=(j+1)%4;F+=[[k*4+j,k*4+m,k*4+4+m],[k*4+j,k*4+4+m,k*4+4+j]]
            F+=[[0,2,1],[0,3,2],[16,17,18],[16,18,19]];F=np.array(F);v=np.array(V);t2=v[F]-v.mean(0);
            return v,(F if np.einsum('ij,ij->i',t2[:,0],np.cross(t2[:,1],t2[:,2])).sum()>0 else F[:,::-1])
        return {'make':make}
    return [leaf(i) for i in range(n)]
def robe():
    """Long chiton under the cloak, straight as a column, in narrow pleats."""
    def make():
        n,rows=560,20;V=[]
        for i in range(rows):
            t=i/(rows-1);y=.06+.56*t
            for j in range(n):
                a=j/n*2*np.pi;p=26*a+1.2*np.sin(3*a);w=1+(.055*(1-.5*t))*np.sin(p+.6*np.sin(p));V.append((-.005+np.sin(a)*(.285-.12*t)*w,y,.0+np.cos(a)*(.215-.10*t)*w))
        F=[]
        for i in range(rows-1):
            for j in range(n):k=(j+1)%n;F+=[[i*n+j,i*n+k,i*n+n+k],[i*n+j,i*n+n+k,i*n+n+j]]
        m=len(V);V+=[(0,.06,0),(0,.62,0)];e=(rows-1)*n
        for j in range(n):k=(j+1)%n;F+=[[m,k,j],[m+1,e+j,e+k]]
        return np.array(V),np.array(F)
    return {'make':make}
def lion(c,k):
    """The lion beside her, turned to the visitor: lion.mjs models it as a distance field."""
    def make():
        import subprocess,tempfile,os
        with tempfile.TemporaryDirectory() as d:
            subprocess.run([*(['taskpolicy','-a'] if os.path.exists('/usr/sbin/taskpolicy') else []),'node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'lion.mjs'),d+'/lion'],check=True);b=open(d+'/lion','rb').read()
        n,m=np.frombuffer(b,np.uint32,2);return np.frombuffer(b,np.float32,n*3,8).reshape(-1,3).astype(float)*k+np.array(c),np.frombuffer(b,np.uint32,m*3,8+12*n).reshape(-1,3).astype(int)
    return [{'make':make}]
# The hanging right hands held bowls for libation: so the Roman copies that have kept their arms (Hadrian's Villa, Tivoli).
def phiale(c,r,n,deep=.31):
    """A shallow bowl with a boss, petals beaten round it; its mouth looks along n."""
    def make():
        c_,n_=np.array(c,float),np.array(n,float);n_=n_/np.linalg.norm(n_);a=np.cross(n_,[0,1,0]);a/=np.linalg.norm(a);b=np.cross(n_,a);m=144;V=[]
        out=[(.02,-deep),(.30,-deep*.98),(.55,-deep*.86),(.78,-deep*.60),(.93,-deep*.26),(1.,-.01),(1.012,.012),(1.,.024),(.975,.012)];inn=[(.91,-deep*.20),(.76,-deep*.50),(.54,-deep*.74),(.30,-deep*.84),(.205,-deep*.82),(.17,-deep*.55),(.10,-deep*.40),(.02,-deep*.36)]
        for i,(k,h) in enumerate(out+inn):
            for j in range(m):
                t=j/m*2*np.pi;petal=.020*abs(np.sin(8*t))**.7*np.exp(-((k-.58)/.20)**2)*(1 if i<len(out) else .8);V.append(c_+(a*np.cos(t)+b*np.sin(t))*k*r+n_*(h-(petal if i<len(out) else petal))*r)
        R=len(out+inn);F=[]
        for i in range(R-1):
            for j in range(m):k=(j+1)%m;F+=[[i*m+j,i*m+k,i*m+m+k],[i*m+j,i*m+m+k,i*m+m+j]]
        e=(R-1)*m;q=len(V);V+=[c_-n_*deep*r,c_-n_*deep*.36*r]
        for j in range(m):k=(j+1)%m;F+=[[q,k,j],[q+1,e+j,e+k]]
        v=np.array(V);f=np.array(F);t=v[f]-v.mean(0);return v,(f if np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()>0 else f[:,::-1])
    return {'make':make,'area':'phiale'}
def sister(seed,turn=0.,nod=0.,face=0.,jaw=0.,hair=0.,braid=(0.,0.),twist=0.,pouch=0.):
    """The six are sisters, not casts of one another: on the building faces, braids and folds differ from one to the next.
    Smooth shifts of the whole stone, a few millimetres each: turned head, broader face, fuller hair, other run of the folds."""
    S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));rng=np.random.default_rng(seed)
    def sway(wave,flat):
        K=rng.normal(size=(9,3));K/=np.linalg.norm(K,axis=1)[:,None];K*=(2*np.pi/wave*(.7+.6*rng.random(9)))[:,None];K[:,1]*=flat;P=rng.random(9)*2*np.pi;D=rng.normal(size=(9,3))*[1,.4,1]/2.1;return lambda v:np.sin(v@K.T+P)@D
    folds,locks=sway(.17,.13),sway(.055,.8);cx,cz=-.005,-.03
    def about(v,a):
        c,s=np.cos(a),np.sin(a);x,z=v[:,0]-cx,v[:,2]-cz;v[:,0],v[:,2]=cx+x*c+z*s,cz+z*c-x*s
    def go(v):
        v=np.array(v,float);y=v[:,1].copy();arm=S(.185,.245,abs(v[:,0]-cx))*S(.62,.74,y);v+=folds(v)*(.0105*S(.12,.34,y)*(1-S(1.40,1.54,y))*(1-arm))[:,None]+locks(v)*(.0020*S(1.76,1.79,y)*(1-S(1.875,1.90,y))*(1-np.exp(-((v[:,0]-cx)/.055)**4)*S(.0,.05,v[:,2])))[:,None]
        v[:,1]+=pouch*S(.92,1.10,y)*(1-S(1.16,1.36,y));front=S(-.02,.05,v[:,2]);x=v[:,0]-cx
        v[:,0]+=x*face*np.exp(-((y-1.765)/.075)**2)*front+np.where(x<0,-braid[0],braid[1])*S(1.40,1.55,y)*(1-S(1.66,1.76,y))*np.exp(-((abs(x)-.135)/.055)**2)
        v[:,1]-=jaw*np.exp(-((y-1.705)/.032)**2-(x/.06)**2)*front;w=1+hair*S(1.79,1.83,y)*(1-S(1.872,1.90,y));v[:,0]=cx+(v[:,0]-cx)*w;v[:,2]=cz+(v[:,2]-cz)*w
        about(v,twist*S(.80,1.30,y)+(turn-twist)*S(1.60,1.74,y));a=nod*S(1.62,1.74,y)*(1-S(1.875,1.93,y));c,s=np.cos(a),np.sin(a);p,q=v[:,1]-1.70,v[:,2]+.035;v[:,1],v[:,2]=1.70+p*c-q*s,-.035+q*c+p*s;return v
    return go
def plate(y,r):
    """A level square, for what the figure carries."""
    return np.float32([[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r]]),np.int32([[0,2,1],[0,3,2]])
figures={
 # The two who killed Hipparchos, set up 477/6 by Kritios and Nesiotes. The bronzes are lost and were
 # nude; here they wear cloaks. Aristogeiton: the older man, bearded, his cloak over the arm he holds
 # out. Body and head from the god of Artemision, a bronze of the same generation.
 'aristogeiton':{'calm':.7,'parts':[{'scan':'zeus_artemision'},blade((-.985,1.885,.05),(-.35,.55,.75))],
   'dress':{'wraps':[stride],'sheets':[{'from':(.33,1.62,-.02),'to':(.70,1.62,.02),'side':(0,0,1),'length':1.5,'pleats':6,'amp':.034,'lift':.075,'shift':-.04}]}},
 # Harmodios: the young one, sword raised over his head. Body of a warrior from Aegina, c. 490-480.
 'harmodios':{'calm':.35,'parts':[{'scan':'citizen_hoplite_KAS2126','keep':[(tuple(D*.575/(D@D)),tuple(-D))],'minus':[slab((-.12,.45),(1.625,2.3),(-.40,.27))]},
    # His left arm swings back with the scabbard: the free arm of another cast.
    {'scan':'citizen_philosopher_KAS240','mirror':1,'keep':[((-.215,1.5,0),(-.5,.085,0)),((0,.7,0),(0,1,0))],'about':(.235,1.52,0),'to':(.175,1.485,-.10),'rx':.45,'ry':-1.35},youth_head((.065,1.62,.02),2.88),blade((-.115,1.775,.44),(-.62,.72,-.2))],
   'melt':[((.06,1.63,.02),(.12,.045,.12),14),((.175,1.49,-.1),(.11,.11,.11),16)],'dress':{'wraps':[lunge]}},
 'warrior':{'calm':.35,'parts':[{'scan':'citizen_hoplite_KAS2126'},rod((-.95,1.86,.57),(.75,1.70,.31),.0125,.24)],'dress':{'wraps':[lunge]}},
 # Bearded god or hero in a cloak: body of the standing poet (without the copyist's book box).
 'elder':{'parts':[citizen,zeus_head((-.105,1.712,-.040),-1.15),limb([(-.10,1.58,-.07),(-.105,1.66,-.055),(-.105,1.74,-.035),(-.105,1.79,-.03)],[.070,.067,.060,.05])],'melt':[((-.105,1.69,-.04),(.13,.07,.13),18)]},
 'young':{'parts':[citizen,youth_head((-.105,1.715,-.045),1.55),limb([(-.10,1.60,-.07),(-.105,1.68,-.055),(-.105,1.76,-.035),(-.105,1.80,-.03)],[.062,.060,.056,.05])],'melt':[((-.105,1.71,-.04),(.12,.05,.12),12)]},
 # A general, helmet pushed back: head of a fifth-century strategos.
 'general':{'parts':[elderly,general_head((.06,1.715,.045))],'melt':[((.06,1.70,.04),(.12,.05,.12),12)]},
 'seer':{'parts':[elderly,zeus_head((.06,1.705,.040),-1.75,.1),limb([(.06,1.58,.00),(.06,1.66,.02),(.06,1.74,.04),(.06,1.79,.045)],[.072,.069,.062,.05])],'melt':[((.06,1.67,.03),(.14,.07,.14),18)]},
 'athena':{'parts':[{'scan':'athena_promachos'}]},
 'aphaia':{'parts':[{'scan':'athena_armed'}]},
 # Pheidias' Lemnian Athena held her helmet in the right hand and a spear in the left.
 'lemnia':{'parts':[{'scan':'athena_lemnia'},limb([(.27,1.665,.05),(.335,1.655,.07),(.43,1.645,.085),(.455,1.645,.085)],[.050,.047,.044,.03]),
    {'scan':'athena_promachos','mirror':1,'keep':[((0,1.215,0),(0,1,0)),((-.235,0,0),(-1,0,0))],'about':(.35,1.22,-.07),'to':(.44,1.615,.085)},rod((.40,.07,.25),(.40,1.9,.25),.0125),
    limb([(-.325,1.55,-.02),(-.345,1.42,-.02),(-.36,1.29,-.01),(-.36,1.265,.005)],[.05,.048,.043,.03]),
    {'scan':'zeus_artemision','mirror':1,'keep':[((.64,0,0),(1,0,0))],'about':(-.64,1.60,.1),'to':(-.36,1.28,.01),'rx':3.1416,'ry':1.72},
    {'scan':'hermes_head','keep':[((0,1.15,0),(0,1,0))],'about':(0,1.15,0),'to':(-.33,1.315,.40),'scale':.30}],
    'melt':[((.44,1.63,.085),(.08,.08,.08),10),((-.36,1.28,.0),(.08,.08,.08),10)]},
 # The maidens who carry the south porch of the Erechtheion, 421-406 BCE, from the copy that has kept
 # its arms: the western three. The eastern three stand mirrored.
 'karyatid':{'areas':1,'loose':1,'fine':.8,'facegain':3.1,'hairgain':1.7,'roof':lambda:plate(1.997,.30),'parts':[{'scan':'caryatid'},phiale((-.292,.722,.130),.092,(-.28,-.12,.95))],'levels':[(54000,2048),(8000,512),(1800,0)],
   'care':lambda q:np.select([np.linalg.norm(q-[-.005,1.82,.0],axis=1)<.165,q[:,1]>1.92,(q[:,1]>1.41)&(q[:,1]<1.75)&(abs(q[:,0])<.215),(abs(q[:,0])>.235)&(q[:,1]<1.)&(q[:,1]>.76),(q[:,1]<.17)&(q[:,1]>.055),q[:,1]<.055],[9.,4.,4.,7.,4.,.4],1.)},
 # A girl in the festival peplos, from the best kept maiden of the Erechtheion porch, with a low crown.
 'maiden':{'parts':[{'scan':'caryatid','keep':[((0,1.915,0),(0,-1,0))]},{'make':lambda:tube([(-.06,1.89,.02),(-.06,1.905,.02),(-.06,1.955,.02),(-.06,1.965,.02),(-.06,1.965,.02)],[.105,.112,.124,.124,.118],48)}]},
 # The Mother of the Gods, seated, with drum, bowl and lion: after what is told of the statue by
 # Agorakritos (Paus. 1.3.5; Arrian, Periplus 9). Body of a seated goddess of the later fifth century,
 # head from the maidens of the Erechtheion. Arms, lion, crown and throne are ours.
 'mother':{'parts':[{'scan':'citizen_seated_hestia_KAS2118','ry':-np.pi/2},
    {'scan':'caryatid','keep':[((0,1.66,0),(0,1,0)),((0,1.90,0),(0,-1,0))],'about':(-.005,1.66,0),'to':(-.13,1.90,-.10),'scale':1.5},
    {'make':lambda:tube([(-.13,2.235,-.10),(-.13,2.26,-.10),(-.13,2.30,-.10),(-.13,2.46,-.115),(-.13,2.49,-.115),(-.13,2.49,-.115)],[.155,.172,.168,.195,.203,.19],64)},
    limb([(-.46,1.60,-.20),(-.60,1.46,-.26),(-.71,1.24,-.28),(-.71,1.10,-.10)],[.125,.118,.108,.086],9,180),forearm(1,(-.71,1.085,-.17),.05),
    limb([(.26,1.68,-.20),(.46,1.58,-.26),(.64,1.38,-.28),(.70,1.235,-.10)],[.135,.128,.112,.088],10,180),forearm(0,(.70,1.225,-.17),-.06),
    drum((.69,.80,.13),.36),slab((.60,.78),(0,.47),(.02,.22)),
    slab((-.80,.80),(0,.62),(-.72,-.06)),slab((-.82,.82),(.60,.70),(-.74,.04)),slab((-.74,.74),(.70,1.72),(-.74,-.64)),slab((-.82,.82),(1.70,1.77),(-.78,-.60)),slab((-.86,.86),(1.77,1.81),(-.81,-.57)),
    slab((-.80,-.70),(.70,.98),(-.70,-.02)),slab((.70,.80),(.70,.98),(-.70,-.02)),slab((-.84,-.60),(.96,1.02),(-.74,.10)),slab((.60,.84),(.96,1.02),(-.74,-.02)),
    slab((-.70,.62),(0,.06),(-.1,.72)),slab((-.72,.64),(.045,.06),(-.1,.74))]
    +[slab((x-.06,x+.06),(0,1.72),(-.77,-.61)) for x in (-.77,.77)]+[slab((x-.055,x+.055),(0,.62),(-.12,-.02)) for x in (-.79,.79)]+[ball((x,1.86,-.69),(.07,.075,.07)) for x in (-.77,.77)]
    +[ball((x,.33,-.018),(.035,.035,.012)) for x in (-.79,.79)]+lion((-.60,.06,.34),.62),
    'solid':1,'voxel':.0042,'coarse':.008,'levels':[(30000,1024),(6000,512),(2200,0)],'melt':[((-.13,1.90,-.10),(.17,.06,.17),16),((-.68,1.28,-.02),(.10,.08,.10),14),((.66,1.40,-.02),(.10,.08,.10),14),((-.58,1.52,-.22),(.14,.10,.14),14),((.34,1.64,-.21),(.16,.14,.14),14)]},
 # The old wooden image of Dionysos of Eleutherai, carried in the procession and dressed in cloth
 # (Paus. 1.20.3, 1.38.8; Philostratos, VS 549). Its look is unknown: a bearded god as on the vases
 # of the Lenaia, long chiton, starred cloak, ivy.
 'xoanon':{'parts':[{**citizen,'keep':citizen['keep']+[((0,.17,0),(0,1,0))]},zeus_head((-.105,1.705,-.045),-1.23,.03,1.18),limb([(-.10,1.60,-.07),(-.105,1.68,-.055),(-.105,1.76,-.035),(-.105,1.80,-.03)],[.070,.068,.064,.05]),robe(),slab((-.36,.34),(0,.06),(-.27,.27))]+ivy((-.095,1.925,-.03),.150,.172,30,1.35)
    +[rod((.31,.05,.20),(.31,2.02,.20),.014),ball((.31,2.08,.20),(.05,.085,.05))],'solid':1,'melt':[((-.105,1.71,-.04),(.13,.05,.13),10)]},
 # The god at rest, from the east pediment of the Parthenon; the cloak over his legs and the cup are ours.
 'reclining':{'voxel':.0042,'coarse':.0075,'parts':[{'scan':'dionysus_reclining'}]+ivy((.64,1.86,-.38),.245,.215,30,1.7)+[kantharos((-.10,1.17,.06),.15)],
   'dress':{'sheets':[{'from':(-1.48,1.02,.05),'to':(.36,.98,.05),'side':(0,0,1),'length':1.9,'pleats':5,'amp':.03,'lift':.08,'rows':80,'cols':80,'frames':70,'flare':0,'point':0}]},
   'levels':[(26000,1024),(5000,512),(1500,0)]},
 # The head on the street herms: bearded, long-haired, as in the time of Alkamenes. Zero is the top of the shaft.
 'herm':{'parts':[zeus_head((0,.047,-.035),-1.23,0,1.12),limb([(0,-.03,-.03),(0,.03,-.03),(0,.10,-.03),(0,.13,-.03)],[.085,.078,.072,.05])],'solid':1,'voxel':.0016,'coarse':.0028,'melt':[((0,.045,-.035),(.12,.05,.12),16)],'levels':[(14000,1024),(4000,512),(900,0)]},
 'mourner':{'parts':[{'scan':'citizen_seated_woman_KAS202'}]},
}
for _n,_k in (('karyatid-b',sister(2,turn=.095,nod=.035,face=.062,jaw=.002,hair=.045,braid=(.014,-.008),twist=.045,pouch=.020)),('karyatid-c',sister(3,turn=-.085,nod=.018,face=-.060,jaw=.008,hair=-.035,braid=(-.010,.014),twist=-.04,pouch=-.018))):
    figures[_n]={**figures['karyatid'],'parts':[{**p,'bend':_k,**({'scan':p['scan']+'~'+_n[-1]} if 'scan' in p else {})} for p in figures['karyatid']['parts']]}
# --- colour ------------------------------------------------------------------------------------
# regions: name and seeds (seen from front, back, right or left; across, up). parts: whole pieces.
def also(name,**k):figures[name].update(k)
red,blue,saffron,white,purple,green=0x9c2f22,0x2f4f86,0xd79a35,0xe9dfca,0x6a2440,0x4d6b3c
flesh,hair,bark,gilt=0xd9a886,0x5a2c18,0x6b3f22,0xc08a32
also('maiden',regions=[('skin',[('f',-.01,1.76),('f',-.01,1.64),('f',-.28,1.35),('f',.27,1.35),('f',-.34,1.05),('f',.31,1.05),('r',.03,1.4),('l',-.03,1.4),('f',-.11,.085),('f',.22,.085)]),
  ('hair',[('f',-.01,1.885),('f',-.15,1.56),('f',.14,1.56),('b',0,1.6),('b',0,1.5),('r',.02,1.84),('l',-.02,1.84),('f',-.10,1.85),('f',.09,1.85)]),
  ('peplos',[('f',0,1.4),('f',-.1,.6),('f',.1,.5),('b',0,1.0),('f',0,1.15),('f',-.2,.4),('b',.12,1.4),('b',-.12,1.4),('b',0,.4),('r',.0,.5),('l',0,.5),('f',.2,.7)]),('base',[('f',0,.02),('b',0,.02)]),('crown',[])],whole={'crown':[1]})
M=figures['mother']['parts'];nl=len(M)-len(lion((0,0,0),1))
also('mother',regions=[('skin',[('f',-.15,1.80),('f',.60,.06)]),('chiton',[('f',-.1,1.45),('f',-.3,1.5),('f',.1,1.5),('f',0,.08),('f',.35,.10),('b',0,1.5),('r',.2,1.3),('l',-.2,1.3)]),('himation',[('f',-.1,.7),('f',.15,.5),('f',-.35,.85),('f',.32,.85),('f',.1,1.0),('b',.2,1.1)]),
  ('face',[('f',-.13,2.05),('f',-.13,1.95)]),('hair',[('f',-.13,2.225),('f',-.26,2.0),('f',.01,2.0),('b',.13,2.1),('r',.02,2.18),('l',-.02,2.18)]),('crown',[]),('throne',[]),('drum',[]),('lion',[]),('sleeve',[]),('arm',[])],
  within={0:('skin','chiton','himation'),1:('face','hair')},whole={'crown':[2],'sleeve':[3,5],'arm':[4,6],'drum':[7],'throne':list(range(8,nl)),'lion':list(range(nl,len(M)))})
X=figures['xoanon']['parts']
also('xoanon',regions=[('cloak',[('f',0,1.15),('f',-.25,1.4),('f',.15,1.5),('b',0,1.2),('b',.1,.6),('f',-.1,.7),('f',.25,1.1),('r',0,1.2),('l',0,1.2)]),('chiton',[('f',-.08,1.62)]),('hand',[('f',-.07,1.47)]),('face',[('f', -0.158, 1.829), ('f', -0.052, 1.829), ('f', -0.105, 1.914), ('f', -0.105, 1.856)]),('hair',[('f', -0.105, 1.956), ('f', -0.105, 1.729), ('f', -0.137, 1.75), ('f', -0.073, 1.75), ('f', -0.163, 1.771), ('f', -0.047, 1.771), ('f', -0.126, 1.708), ('f', -0.084, 1.708), ('b', 0.105, 1.866), ('b', 0.105, 1.972), ('b', 0.105, 1.792), ('r', 0.0, 1.919), ('l', 0.0, 1.919)]),('neck',[]),('base',[]),('ivy',[]),('staff',[])],
  within={0:('cloak','chiton','hand'),1:('face','hair')},whole={'neck':[2],'chiton':[3],'base':[4],'ivy':list(range(5,35))+[len(X)-1],'staff':[len(X)-2]})
also('reclining',regions=[('skin',[('f',.62,1.70),('f',.60,1.58),('f',.55,1.3),('f',.75,1.3),('f',.65,1.0),('f',1.05,1.1),('f',.15,1.05),('b',-.65,1.3),('b',-.65,1.45)]),('hair',[('f',.64,1.95),('f',.56,1.92),('f',.72,1.92),('b',-.64,1.85),('b',-.64,1.7)]),('rock',[('f',.9,.25),('f',.3,.08),('b',-.6,.3),('b',-.95,.5),('f',.9,.6)]),('ivy',[]),('cloak',[]),('cup',[])],
  within={0:('skin','hair','rock')},whole={'ivy':list(range(1,31)),'cup':[31],'cloak':[100]})
also('herm',regions=[('skin', [('f', -0.1, 0.175), ('f', -0.02, 0.18), ('f', -0.06, 0.245), ('f', -0.06, 0.17), ('f', -0.1, 0.205), ('f', -0.02, 0.205), ('f', 0.03, 0.18), ('f', -0.115, 0.19), ('f', 0, -0.03), ('f', 0.05, -0.02), ('b', 0, 0.02), ('r', 0.03, 0.0), ('l', -0.03, 0.0)]), ('hair', [('f', -0.13, 0.28), ('f', -0.09, 0.285), ('f', -0.05, 0.28), ('f', 0, 0.275), ('f', 0.035, 0.262), ('f', 0.06, 0.245), ('f', -0.14, 0.25), ('f', -0.105, 0.125), ('f', -0.085, 0.137), ('f', -0.035, 0.137), ('f', -0.06, 0.08), ('f', -0.1, 0.08), ('f', -0.02, 0.08), ('f', 0.02, 0.12), ('f', 0.045, 0.12), ('f', -0.125, 0.12), ('f', -0.06, 0.02), ('f', 0, 0.04), ('b', 0, 0.2), ('b', 0, 0.3), ('r', 0, 0.25), ('l', 0, 0.25), ('b', 0, 0.13), ('r', 0.06, 0.1), ('l', -0.06, 0.1)])])
painted=lambda age,**r:{'kind':'painted','age':age,'paint':r}
finishes={
 'maiden:saffron':painted(.35,skin={'colour':flesh,'rough':.48},hair={'colour':hair,'rough':.55},peplos={'colour':saffron,'border':red,'width':.05},crown={'colour':gilt,'rough':.4}),
 'maiden:white':painted(.45,skin={'colour':flesh,'rough':.48},hair={'colour':0x3b2117,'rough':.55},peplos={'colour':0xe6dcc6,'border':blue,'width':.045,'ground':0xc9a04a},crown={'colour':red}),
 'mother:marble':painted(.28,skin={'colour':flesh,'rough':.48},face={'colour':flesh,'rough':.46},arm={'colour':flesh,'rough':.48},hair={'colour':hair,'rough':.55},chiton={'colour':0xe9d9b2,'border':red,'width':.04},sleeve={'colour':0xe9d9b2},himation={'colour':purple,'border':saffron,'ground':0x4a162b,'width':.06,'dot':0xd9b25a},
   crown={'colour':gilt,'rough':.38},drum={'colour':0xdcc79b,'border':red,'width':.05},lion={'colour':0xc48a42},throne={'colour':0xd8cbb0,'cover':.35}),
 'xoanon:dressed':painted(.12,face={'colour':0x7a3b1e,'rough':.42},hand={'colour':0x7a3b1e,'rough':.42},neck={'colour':0x7a3b1e},hair={'colour':0x17110f,'rough':.5},cloak={'colour':0x5c1a34,'border':gilt,'ground':0x2c0c1c,'width':.055,'dot':0xe0b04c,'pitch':.075,'rough':.86},chiton={'colour':saffron,'rough':.86,'border':purple,'width':.06},ivy={'colour':0x2f4f25,'rough':.5},staff={'colour':bark},base={'colour':0x4d2f1c}),
 'reclining:marble':painted(.35,skin={'colour':flesh,'rough':.5},hair={'colour':hair},ivy={'colour':green},cloak={'colour':purple,'border':saffron,'width':.05,'dot':0xd9b25a},cup={'colour':gilt,'rough':.35},rock={'colour':0xcdbf9f,'cover':.4}),
 'herm:marble':painted(.45,skin={'colour':0xe2bd98,'cover':.62,'rough':.5},hair={'colour':0x7c3a22,'cover':.86,'rough':.6}),
}
# Thin coats on bright stone (polychromy.py): cover is how thick, hems are bands laid along the borders
# of an area (from its edge inward, in metres of a two-metre figure).
def coated(age=.2,**k):
    paint=k.pop('paint');return {'kind':'painted','age':age,'paint':paint,**k}
low=lambda y:(lambda q:q[:,1]<y)
high=lambda y:(lambda q:q[:,1]>y)
skin_f={'kind':'skin','colour':0xe8b591,'cover':.20,'opaque':.30,'rough':.37,'rouge':.17}
skin_m={'kind':'skin','colour':0xb06a42,'cover':.52,'opaque':.35,'rough':.42,'rouge':.10}
auburn={'kind':'hair','colour':0x80492a,'light':0xb98450,'deep':0x34180d,'cover':.92,'opaque':.55,'rough':.64}
brown={'kind':'hair','colour':0x5c3722,'light':0x946640,'deep':0x1f0f08,'cover':.94,'opaque':.58,'rough':.64}
def maiden(robe,wash,band,key,line,strewn,mantle,edge,edgekey,hair,eyes,brow,ivory=0xf1e6cd):
    """Robe, mantle, hair and eyes of a maiden of the porch. band: colour of the woven hem, key: its pattern in the pale of the wool."""
    foot=dict(to=('base','sandal','skin'),where=low(.3));fall=dict(to=('skirt','mantle'),where=low(1.30));shape,ink,heart=strewn;cloth={'colour':robe,'cover':wash,'opaque':.42,'rough':.50}
    def hem(place,w,f=.0006):return [{**place,'width':w*.12,'from':f,'colour':line},{**place,'width':w,'from':f+w*.17,'pattern':key,'colour':ivory,'ground':band,'cover':.88},{**place,'width':w*.09,'from':f+w*1.24,'colour':line}]
    seeds=lambda to,where,above:[{'shape':shape,'colour':ink,'heart':heart,'to':to,'where':where,'pitch':.078,'size':.0098,'above':above}]
    # The skin: a thin warm wax, ochre with a little madder, over the marble; our reading. Lips closed, their parting only a soft line.
    return coated(.18,eyes=eyes,brow=brow,lips=0xb4604a,lipcoat=.62,lipdeep=0x9a4738,parting=0x74382a,part=.34,lid=.26,lidtone=0xa86c50,paint={'skin':{**skin_f,'colour':0xdf9c68,'cover':.44,'rouge':.12},'hair':hair,
      'peplos':{**cloth,'hems':hem(fall,.024)+[{'to':('skin','hair'),'where':high(1.45),'width':.0085,'from':.0006,'colour':band}],'strewn':seeds(fall['to'],fall['where'],.055)},
      'skirt':{**cloth,'hems':hem(foot,.040),'strewn':seeds(foot['to'],foot['where'],.085)},
      'phiale':{'kind':'metal','colour':0xd8a94c,'rough':.34},
      'mantle':{'colour':mantle,'cover':.66,'opaque':.36,'rough':.56,'hems':[{'to':('peplos','skirt','skin'),'width':.017,'from':.0006,'pattern':edgekey,'colour':ivory,'ground':edge,'cover':.86},{'to':('peplos','skirt','skin'),'width':.0022,'from':.0205,'colour':edge,'cover':.7}],
        'strewn':[{'shape':'sprig','colour':edge,'to':('peplos','skirt','skin'),'pitch':.115,'size':.0135,'above':.045,'cover':.66}]},
      'capital':{'kind':'hollow','colour':0xa5382a,'cover':.75,'where':lambda q:np.clip((q[:,1]-1.925)/.012,0,1)},'sandal':{'colour':0x8d3f24,'cover':.72,'rough':.6},'base':{'kind':'bare','tool':.5}})
finishes.update({
 # Six maidens in one porch, three robes: colour on them is not attested, so all of this is conjectural. The manner is that of
 # the women on Attic vases of the same years (Meidias Painter, London E224, about 410 BCE): pale thin robes, a woven band at each
 # hem, stars, crosses and rosettes strewn between; pigments as found on the Parthenon and the Acropolis (Egyptian blue, red and
 # yellow ochre, madder).
 'karyatid:white':maiden(robe=0xf0dfbd,wash=.30,band=blue,key='meander',line=red,strewn=('cross',red,blue),mantle=0xd48f34,edge=red,edgekey='waves',hair={**auburn},eyes=0x8a5a2c,brow=0x5a3019),
 'karyatid-b:sky':maiden(robe=0x9fbfd2,wash=.48,band=red,key='waves',line=blue,strewn=('star',blue,0xd9a441),mantle=0xb5625f,edge=blue,edgekey='tongues',hair={**brown},eyes=0x5e3a1e,brow=0x3c2114),
 'karyatid-c:honey':maiden(robe=0xe6b862,wash=.46,band=0x6d3042,key='palmettes',line=blue,strewn=('rosette',0x9b3a2a,blue),mantle=0x7fa07c,edge=0x6d3042,edgekey='meander',hair={**auburn,'colour':0x8f5a26,'light':0xcf9a52,'deep':0x3f1f0d},eyes=0x6f5a34,brow=0x5c3a1c),
})
# The three grave reliefs outside the Dipylon (steles.py). A blue ground, women pale and the man tanned as on every painted
# Attic grave monument; which garment had which colour is not known for any of them: conjectural.
import steles
figures.update({k:f() for k,f in steles.made.items()})
# The birth of Athena in the Parthenon's east gable (gables.py carves, gods.py paints).
import gods
figures.update(gods.figures)
# The corners of the west gable (gables_west_corners.py carves, gods_west_corners.py paints).
import gods_west_corners
figures.update(gods_west_corners.figures)
# Its middle: Athena, Poseidon, the olive tree and the two teams (gables_west.py carves, gods_west.py paints).
import gods_west
figures.update(gods_west.figures)
def named(who,look,drop=('capital','base','sandal','skin')):
    """The same clothes for the figure that goes by this number."""
    m=steles.own(who);n=lambda x:m.get(x,x)
    def turn(v):
        v=dict(v)
        for k in ('hems','strewn'):
            if k in v:v[k]=[{**h,**({'to':tuple(n(x) for x in h['to'])} if 'to' in h else {})} for h in v[k]]
        return v
    return {n(k):turn(v) for k,v in look.items() if k not in drop}
def hem(to,w,band,key,ivory=0xf1e6cd,line=None,f=.0006):
    h=[{'to':to,'width':w,'from':f,'pattern':key,'colour':ivory,'ground':band,'cover':.88}]
    return h+([{'to':to,'width':w*.11,'from':f+w*1.2,'colour':line}] if line else [])
stone={'ground':{'colour':0x5f86b4,'cover':.62,'opaque':.46,'rough':.66},'ledge':{'kind':'bare','tool':.35},'base':{'kind':'bare'},'sandal':{'colour':0x8d3f24,'cover':.72,'rough':.6}}
def peplos(where_to,robe,wash,band,key,line,strewn,mantle,edge,edgekey,hair):
    """Overfold, skirt and mantle of a maiden in relief: here the hems are found by what they border on, not by height."""
    k=maiden(robe,wash,band,key,line,strewn,mantle,edge,edgekey,hair,0,0)['paint']
    for n in ('peplos','skirt'):
        for h in k[n]['hems']+k[n]['strewn']:h.pop('where',None)
    k['skirt']['hems']=[h for h in k['skirt']['hems']];return named(where_to,k)
finishes.update({
 'stele-mistress:painted':coated(.20,eyes=0x6b4522,brow=0x4a2a16,paint={**stone,'skin':{**skin_f,'cover':.24},
   'hair1':{**auburn},'band1':{'colour':0x9b3a2a,'cover':.85},'chiton1':{'colour':0xf0dfb4,'cover':.34,'opaque':.42,'rough':.52,'hems':hem(('skin','sandal'),.016,0x6d3042,'waves')},
   'himation1':{'colour':0xa6483c,'cover':.56,'opaque':.34,'rough':.58,'hems':hem(('chiton1','skin','hair1','band1'),.026,0x2f4f86,'meander',line=0xd9a441),'strewn':[{'shape':'star','colour':0xe3b65c,'heart':0xf1e6cd,'to':('chiton1','skin','hair1'),'pitch':.092,'size':.0105,'above':.055}]},
   **peplos('2',0xf6ecd8,.18,0x2f4f86,'teeth',0x9c2f22,('dots',0x9c2f22,0x9c2f22),0xd9a94e,0x2f4f86,'tongues',{**brown}),
   'seat':{'colour':0x8a5630,'cover':.80,'opaque':.5,'rough':.6},'cushion':{'colour':0x3d6480,'cover':.78,'opaque':.45,'rough':.7},'box':{'colour':0xb07a38,'cover':.85,'opaque':.5,'rough':.5}}),
 'stele-couple:painted':coated(.20,eyes=0x5e3a1e,brow=0x3c2114,paint={**stone,'skin':{**skin_f,'cover':.24},'skin4':{**skin_m},'sandal4':{'colour':0x6b3a22,'cover':.75,'rough':.6},
   'hair4':{**brown,'colour':0x6a5a4c,'light':0xb7a893,'deep':0x2b1e16},'band4':{'colour':0xe9dfca,'cover':.8},
   'himation4':{'colour':0xf3ead6,'cover':.30,'opaque':.40,'rough':.55,'hems':hem(('skin4',),.030,0x6a2440,'battlement',line=0x6a2440)},
   **peplos('3',0xe9c98a,.38,0x9c2f22,'meander',0x2f4f86,('cross',0x9c2f22,0xf1e6cd),0x8c3a50,0xd9a441,'waves',{**auburn}),
   'veil':{'colour':0x8c3a50,'cover':.50,'opaque':.30,'rough':.56},'veil_edge':{'colour':0xd9a441,'cover':.85,'rough':.56}}),
 'stele-sisters:painted':coated(.20,eyes=0x7a5228,brow=0x55301a,paint={**stone,'skin':{**skin_f,'cover':.24},
   **peplos('5',0xc2d4da,.36,0x9c2f22,'palmettes',0x2f4f86,('rosette',0x2f4f86,0xd9a441),0xd08f72,0x2f4f86,'meander',{**auburn,'colour':0x8f5a26,'light':0xcf9a52,'deep':0x3f1f0d}),'crown':{'colour':0xd9a441,'cover':.9,'rough':.45},
   **peplos('6',0xf4e3c0,.30,0x2f4f86,'waves',0x9c2f22,('cross',0x2f4f86,0x9c2f22),0xa9bfa4,0x9c2f22,'tongues',{**brown})}),
})
finishes.update(gods.finishes)
finishes.update(gods_west_corners.finishes)
finishes.update(gods_west.finishes)
def finish(name,which):return finishes.get(name+':'+which) or {'bronze':{'kind':'bronze'}}[which]
