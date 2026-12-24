"""Finish of a painted marble relief: integrate(height, labels, palette, ppm, seed=1, ours=None, setting='frieze', size=1).
height: metres above the ground, row 0 at the top. labels: HxW int, -1 the ground. ppm: pixels per metre (600-800 for a frieze). ours: 0..1, restored areas.
Returns albedo (sRGB), occlusion (1 open, 0 closed), roughness, height (use this one: feet of contours rounded, tool marks cut) and labels (settled borders).
palette: {label: dict(kind, colour, strength, hem)}, a list, or the carver's JSON; only kind is needed. colour: a name in PIGMENT, 0xRRGGBB or (r,g,b).
 kinds: cloth1 cloth2 robe linen cushion leather | face skin head hair locks beard | eye iris brow lips (drawn on top) | wood gold bronze scales wing feather leaf | bare stone crag frame.
 strength 0..1 overrides STRENGTH; hem=0 switches the woven border off, a colour name sets it. palette[-1]=dict(colour='blue'|'red'|None, strength=1) is the ground.
Frieze and metopes: setting='frieze', size=1. The metopes: palette[-1] colour 'red' if you follow a red ground (conjectural).
Grave stelai in the open: setting='stele' (paint thinner, ridges bare, honey patina), size=1. Erechtheion frieze: 'frieze', and palette[-1]=dict(colour=None): its ground is dark Eleusinian stone.
Votive reliefs: 'stele' or 'frieze' with size = figure height in m / 0.95 (about 0.3), so that folds, hems and marks shrink with the figures; ppm at least 700/size.
Terracotta plaques: setting='terracotta' (clay under pale slip, no veins, hardly any tool marks), size 0.15-0.3, palette[-1] colour None or 'red'.
A colour border is only as good as its label: it moves at most 12 mm*size to a crease. Evidence: blue ground and blue, purple, white on garments, Verri and others,
Antiquity 97 (2023), cited after the brief, not opened; which garment had which colour, hems, faces, strength and wear in 406 BCE: conjectural."""
import json,numpy as np
from scipy import ndimage as nd
F=np.float32
lin=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,None)**(1/2.4)-.055)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G=lambda a,s:nd.gaussian_filter(a.astype(F),s,mode='nearest',truncate=3.) if s>.25 else a.astype(F)

# Pigment at full thickness on white marble. Egyptian blue in the ground is measured; the rest is the usual Attic range.
PIGMENT=dict(blue=0x2c5284,deep=0x1d3f70,red=0x9c3a22,cinnabar=0xb03a26,madder=0x7c2b38,rose=0xb0604e,purple=0x71374a,ochre=0xa56a2a,yellow=0xc68d34,green=0x4f7a58,olive=0x6f7340,
 white=0xf4efe4,cream=0xe9d9b4,brown=0x6b4226,man=0xa8653c,woman=0xe3b98f,hair=0x47260f,fair=0x8a5522,grey=0x9d9484,dark=0x241812,wood=0xb0803f,gold=0xc99a44,bronze=0xa8752f,marble=0xece6da,stone=0xe4dac6,black=0x261f1a)
# A second, deeper pigment glazed into the hollows of the first (madder under red, azurite under green): conjectural.
HOLLOW=dict(red=0x5e2226,cinnabar=0x6a2424,madder=0x451a2c,rose=0x7a3338,purple=0x401c30,ochre=0x5f3c1c,yellow=0x8d5a22,green=0x274b4c,white=0xa9a698,cream=0xa88a5c,man=0x74432a,woman=0xb87a56,wood=0x7a5228)
# How much of the full strength is left, by the kind of thing: conjectural, chosen so that the marble always shows.
STRENGTH=dict(face=.46,cloth1=.52,cloth2=.60,robe=.56,skin=.46,head=.46,hair=.72,locks=.72,beard=.72,wood=.34,cushion=.60,linen=.35,gold=.84,bronze=.84,leaf=.55,scales=.62,lips=.62,brow=.62,eye=.55,iris=.92,frame=.05,bare=.0,stone=.05,crag=.10,leather=.55,wing=.45,feather=.45)
PALE=('white','cream','marble','stone')            # these are hardly more than a tint
HEM=dict(white='red',cream='red',yellow='purple',ochre='red',rose='red',madder='ochre',green='ochre',red='deep',purple='ochre',blue='ochre')   # conjectural
ROUGH=dict(face=.60,skin=.60,head=.60,hair=.62,gold=.30,bronze=.34,eye=.40,iris=.35,lips=.45)
FINE=('eye','iris','lips','brow')                         # drawn by the painter's hand, not found by the chisel
CLOTH=('cloth1','cloth2','robe')

def pigment(c):
    if isinstance(c,str):c=PIGMENT[c] if c in PIGMENT else int(c)
    if np.ndim(c):return lin(np.asarray(c,float))
    return lin(np.array([c>>16&255,c>>8&255,c&255])/255)
def palette_of(p):
    """Whatever the carver hands over, as {label: dict}."""
    if isinstance(p,(str,bytes)) or (isinstance(p,np.ndarray) and p.ndim==0):p=json.loads(str(p))
    return dict(p) if isinstance(p,dict) else dict(enumerate(p))

# --- tools ---------------------------------------------------------------------------------------------------
def noise(shape,sy,sx,rng):
    """Smooth noise of unit spread, grains sy by sx pixels large; made coarse and drawn out, so that large grains cost nothing."""
    f,g=max(1,int(sy/2.2)),max(1,int(sx/2.2));h,w=shape;a=rng.standard_normal((h//f+7,w//g+7)).astype(F);a=nd.gaussian_filter(a,(sy/f,sx/g),mode='wrap')
    if f>1 or g>1:y=(np.arange(h)+.5)/f+2;x=(np.arange(w)+.5)/g+2;a=nd.map_coordinates(a,np.meshgrid(y,x,indexing='ij'),order=1).astype(F)
    a=a[:h,:w];return (a-a.mean())/(a.std()+1e-9)
def shifts(r):y,x=np.mgrid[-r:r+1,-r:r+1];k=np.hypot(y,x)<=r+.3;return list(zip(y[k],x[k]))
def ball(z,R,ppm,fill=True):
    """Roll a ball of radius R over the surface (fill) or under it: hollow corners, or sharp edges, become round and nothing else changes."""
    q=R*ppm;r=int(q)
    if r<1:return z
    s=1 if fill else -1;h,w=z.shape
    def roll(a,up):
        p=np.pad(a,r,mode='edge');o=np.full(a.shape,-9. if up else 9.,F);f=np.maximum if up else np.minimum
        for y,x in shifts(r):f(o,p[r+y:r+y+h,r+x:r+x+w]+(1 if up else -1)*F((np.sqrt(max(q*q-y*y-x*x,0))-q)/ppm),out=o)
        return o
    return s*roll(roll(s*z,True),False)
def horizon(z,ppm,az,radii,marks=()):
    """Steepest rise towards one side, seen from every point; also as it stood after the radii in marks."""
    dx,dy=np.cos(az),-np.sin(az);t=np.zeros_like(z);h,w=z.shape;m=max(int(max(radii))+1,1);p=np.pad(z,m,mode='edge');out=[]
    for r in radii:
        a,b=int(round(dy*r)),int(round(dx*r));d=np.hypot(a,b)
        if d>0:np.maximum(t,(p[m+a:m+a+h,m+b:m+b+w]-z)*F(ppm/d),out=t)
        if r in marks:out.append(t.copy())
    return out or t
def occlusion(z,ppm,n=8):
    """Open sky left at three scales: 5 mm for the contour, 2 cm for folds and fingers, 8 cm for whole figures."""
    q=[sorted({max(1.,ppm*r) for r in s}) for s in((.0016,.003,.005),(.009,.014,.020),(.032,.052,.080))];R=[r for s in q for r in s];M=[s[-1] for s in q];a=[0,0,0]
    for i in range(n):
        for j,t in enumerate(horizon(z,ppm,2*np.pi*(i+.5)/n,R,M)):a[j]=a[j]+1/(1+t*t)/n
    return a
def settle(lab,z,ppm,pal,reach=.012):
    """Colour borders follow the stone. Every part keeps only its core; from the cores all grow at once, quickly over open
    surface, slowly through creases and over steps, so that they meet in the nearest fold or contour."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    H,W=lab.shape;m=reach*ppm;core=np.zeros(lab.shape,bool)
    for k,box in enumerate(nd.find_objects(lab+2)):
        if box is None:continue
        g=int(m)+2;b=tuple(slice(max(0,s.start-g),s.stop+g) for s in box);d=nd.distance_transform_edt(np.pad(lab[b]==k-1,1,mode='edge'))[1:-1,1:-1];w=min(m,8/760*ppm) if k==1 else m
        core[b]|=d>np.minimum(w,.62*nd.maximum_filter(d,size=int(2*m)+1))*1.
    a=G(z,max(.7,.0016*ppm));hollow=np.clip(nd.laplace(G(z,max(.8,.0022*ppm)))*ppm*max(1,ppm/400),0,None);gy,gx=np.gradient(a*ppm);cost=1+26*np.clip(hollow/.35,0,1)+7*np.clip(np.hypot(gx,gy)/1.2,0,1);cost=cost*np.exp(.30*noise(lab.shape,.005*ppm,.005*ppm,np.random.default_rng(7)))
    near=nd.binary_dilation(core,iterations=1);todo=~core;use=todo|(nd.binary_dilation(todo,iterations=1));idx=np.full(lab.shape,-1,np.int64);n=int(use.sum());idx[use]=np.arange(n);I=[];J=[];V=[]
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        A=(slice(0,H-dy),slice(max(0,-dx),W-max(0,dx)));B=(slice(dy,H),slice(max(0,dx),W-max(0,-dx)));k=(idx[A]>=0)&(idx[B]>=0);I.append(idx[A][k]);J.append(idx[B][k]);V.append(((cost[A]+cost[B])*.5*np.hypot(dy,dx))[k])
    seeds=idx[core&use];M=coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(n,n)).tocsr();_,_,src=dijkstra(M,directed=False,indices=seeds,min_only=True,return_predecessors=True);flat=lab[use];new=np.where(src>=0,flat[np.clip(src,0,n-1)],flat);out=lab.copy();out[use]=new
    return out
def smooth(lab,s,big=1e9):
    """A hand draws no staircase: every point goes to the part that has most of its neighbourhood."""
    best=np.zeros(lab.shape,F);out=lab.copy()
    for k,box in enumerate(nd.find_objects(lab+2)):
        if box is None:continue
        g=int(5.4*s)+2;b=tuple(slice(max(0,q.start-g),q.stop+g) for q in box);m=lab[b]==k-1;v=G(m,s*(1.8 if m.sum()>big and k>1 else 1));m=v>best[b];best[b][m]=v[m];out[b][m]=k-1
    return out
def grain(noise_,vx,vy,n,s=1.6):
    """Draw noise out along a field of directions: the way of the brush, the way of the chisel."""
    H,W=noise_.shape;y0,x0=np.mgrid[:H,:W].astype(F);o=noise_.copy();T=1.
    for sg in(1,-1):
        y,x=y0.copy(),x0.copy();px,py=vx,vy
        for i in range(n):
            x+=sg*s*px;y+=sg*s*py;w=.5+.5*np.cos(np.pi*(i+1)/(n+1));o+=w*nd.map_coordinates(noise_,[y,x],order=1,mode='nearest').astype(F);T+=w
            if i%2:   # follow the bend, keep the sense
                iy,ix=np.clip(y+.5,0,H-1).astype(np.int32),np.clip(x+.5,0,W-1).astype(np.int32);qx,qy=vx[iy,ix],vy[iy,ix];f=np.sign(qx*px+qy*py)+(qx*px+qy*py==0);px,py=qx*f,qy*f
    return (o-o.mean())/(o.std()+1e-9)

# --- the finish ----------------------------------------------------------------------------------------------
SETTING=dict(   # paint: how much colour is left; dirt: dust and wax; tool: chisel marks; rub: paint lost from ridges; body: colour of the stone or clay; vein: 0 for clay
 frieze=dict(paint=1.,dirt=1.,tool=1.,rub=1.,body=(.918,.888,.832),vein=1.),          # under a roof, some thirty years
 stele=dict(paint=.72,dirt=.7,tool=.8,rub=1.7,body=(.905,.872,.808),vein=1.2),        # in the open: rain and sun thin the paint, honey patina
 terracotta=dict(paint=1.1,dirt=.8,tool=.25,rub=1.3,body=(.835,.700,.560),vein=0.))    # fired clay under a thin pale slip; paint matt and fuller
def integrate(height,labels,palette,ppm,seed=1,ours=None,setting='frieze',size=1.):
    A=dict(SETTING['frieze'],**(SETTING[setting] if isinstance(setting,str) else setting))
    full=float(size);ppm=float(ppm)*size;height=np.asarray(height,F)/F(size);rng=np.random.default_rng(seed);pal=palette_of(palette);z=np.nan_to_num(np.asarray(height,F),nan=0.);z=np.where(z<-.02,0,z);lab=np.asarray(labels).astype(np.int32).copy();H,W=z.shape;S=(H,W);mm=ppm/1000
    ours=np.zeros(S,F) if ours is None else np.clip(np.asarray(ours,F),0,1);N=lambda a,b=None:noise(S,a*mm,(b or a)*mm,rng)
    kind=lambda k:pal.get(k,{}).get('kind','bare');fine={}
    # what the hand drew (eyes, lips) lies on the part around it; what stands out but has no name is bare stone
    for k in [k for k in pal if kind(k) in FINE]:
        m=lab==k
        if m.any():fine[k]=G(m,max(.45,.55*mm));lab[m]=-7
    if fine:i=nd.distance_transform_edt(lab==-7,return_distances=False,return_indices=True);lab=lab[tuple(i)]
    lab[lab<0]=-1;up=nd.binary_opening((lab<0)&(G(z,2*mm)>.009),iterations=max(1,int(5*mm)))
    if up.any():free=max([*pal,int(lab.max())])+1;pal[free]=dict(kind='bare',colour='marble');lab[up]=free
    # chinks that the outlines left between two parts are no ground: they stand high, or are smaller than a thumb
    c,n=nd.label(lab<0);size=np.bincount(c.ravel(),minlength=n+1);mean=nd.sum_labels(z,c,np.arange(n+1))/np.maximum(size,1);chink=(lab<0)&(((size<9e-4*ppm*ppm)&(mean>.0025))[c]|(z>.0075)|((size<1.2e-4*ppm*ppm)[c]))
    if chink.any():lab[chink]=-7;i=nd.distance_transform_edt((lab==-7)|(lab==-1),return_distances=False,return_indices=True);near=z[tuple(i)];new=lab[tuple(i)];fill=(lab==-7)&(new>=0);z=np.where(fill,np.maximum(z,G(near,2*mm)-.0035),z).astype(F);lab=np.where(lab==-7,new,lab)
    lab=smooth(settle(lab,z,ppm,pal),1.7*mm,(70*mm)**2);ground=lab<0;g=G(ground,.8)

    # 1  the stone. Hollow corners are as round as the chisel that cut them, edges a little rubbed; the ground sinks towards the
    #    figures, as it does on the block; tool marks and waves in one hand over ground, stone and restored parts.
    lo=G(z,3.4*mm);z=z+(1-g)*.45*np.clip(z-lo,-.0022,.0016)-(1-g)*.25*np.clip(G(z,9*mm)-lo,0,.002)   # folds a little deeper than nature has them, for eyes twelve metres below
    z=ball(z,.0034,ppm,True);z=ball(z,.0014,ppm,False);far=nd.distance_transform_edt(ground).astype(F)/ppm;z=z-g*.0014*np.exp(-(far/.014)**2)*step(0,.003,far)
    steep=np.hypot(*np.gradient(G(z,.7)*ppm));k=G(step(.9,2.4,steep),.8);z=z*(1-k)+G(nd.median_filter(z,size=3),1.15*mm/.76)*k   # and no staircase down a contour
    b=G(z,1.6*mm)-G(z,14*mm);gy,gx=np.gradient(b*ppm);w=4.5*mm;Jx,Jy,Jq=G(gx*gx,w),G(gy*gy,w),G(gx*gy,w);th=.5*np.arctan2(2*Jq,Jx-Jy)+np.pi/2;sure=step(.25,.75,np.hypot(Jx-Jy,2*Jq)/(Jx+Jy+1e-5))   # sure: here are folds that all run one way
    phi=.45*N(90)+1.05;vx=np.where(ground,np.cos(phi),np.cos(th)).astype(F);vy=np.where(ground,np.sin(phi),np.sin(th)).astype(F)   # ground: the strokes of the flat chisel turn slowly
    draw=grain(noise(S,.95*mm+.25,.95*mm+.25,rng),vx,vy,max(3,int(11*mm)),max(1.,1.5*mm/.76));broad=grain(noise(S,2.6*mm,2.6*mm,rng),vx,vy,max(3,int(9*mm)),max(1.2,2.2*mm/.76))
    draw=draw*np.where(ground,.8,.25+.75*sure);broad=broad*np.where(ground,.8,.15+.85*sure);wave=.6*N(15)+.4*N(7);z=z+A['tool']*(g*(.00008*draw+.00012*broad+(.00012+.00016*ours)*wave)+(1-g)*(.000036*draw+.00002*N(1.2)+ours*(.00006*broad+.00011*wave)))
    a5,a20,a80=occlusion(z,ppm);occ=np.clip(a5**.40*a20**.45*a80**.55,0,1)
    fig=(~ground).astype(F);own=lambda q,s:np.where(ground,G(q*(1-fig),s)/np.maximum(1-G(fig,s),.02),G(q*fig,s)/np.maximum(G(fig,s),.02))   # a figure is measured against itself: its outline is no ridge, or paint would leave a white halo there
    f1,f2,f3=(np.clip((own(z,s*mm)-z)/d,-1,1) for s,d in((2.2,.0006),(6,.0022),(18,.0070)));hollow=np.clip(.45*f1+.55*f2+.25*f3,-1,1);foot=np.exp(-(far/.0045)**2);hollow=np.where(ground,np.maximum(hollow,.75*foot),hollow);f1=np.where(ground,np.maximum(f1,foot),f1);ny=np.gradient(G(z,1.2*mm)*ppm,axis=0);up=np.clip(ny/np.sqrt(1+steep**2),-1,1)   # >0: looks upwards

    # 2  Pentelic marble: white, faintly warm, with slanting grey-green veins of mica, and honey where the iron has come out
    y,x=np.mgrid[:H,:W].astype(F);y/=ppm;x/=ppm;t=y*.97+x*.17+.012*N(90)+.0035*N(22);vein=.55*np.sin(t*2*np.pi/.083+1.3*N(120))+.45*np.sin(t*2*np.pi/.031+2.1*N(60));vein=step(.45,1.,vein)*step(-.4,1.2,N(110,220));warm=step(-1.2,2.,N(130)+.35*N(30)+.8*hollow*(1-.9*fig*(far<=0)*np.exp(-(nd.distance_transform_edt(~ground)/mm/7)**2)))
    vein=vein*A['vein'];base=lin(np.array(A['body']));stone=np.log(base)[None,None]+(-.17*vein)[...,None]*np.array([1.,.86,.84])+(-.17*warm)[...,None]*np.array([.12,.42,1.])+(.022*N(1.3)+.028*N(9)+.03*N(60))[...,None]

    # 3  glazes. Light goes through the pigment to the stone and back, so thickness works on the logarithm of the colour: thin paint
    #    is a tint with marble in it, only thick paint is the pigment. It lies in the hollows and is rubbed off the ridges.
    thick=np.exp(.085*draw+.075*broad+.15*N(28)+.17*N(75)+.05*N(3));thick*=np.clip(1+.62*np.clip(hollow,0,1)-.55*np.clip(-hollow,0,1),.2,1.8);thick*=np.clip(1-.42*A['rub']*step(.10,1.,-f1)*step(.0,1.2,.6+N(6)),.05,1);thick*=np.clip(1-.16*A['rub']*np.clip(up,0,1),.2,1)*A['paint'];pit=(np.clip(hollow,0,1)**.8*.75).astype(F);rim=np.exp(-(nd.distance_transform_edt(~ground)/mm/7)**2).astype(F)*fig   # rim: the last 5 mm of a figure, where dust would only draw an outline
    K=np.zeros((H,W,3),F);rough=np.zeros(S,F);gild=np.zeros(S,F);seen=nd.find_objects(lab+1);tall=G(z,1.2*mm)
    for k,box in enumerate(seen):
        if box is None:continue
        p=pal.get(k,dict(kind='bare'));kd=p.get('kind','bare');col=p.get('colour') if p.get('colour') is not None else dict(skin='man',face='woman',hair='hair',gold='gold',wood='wood').get(kd,'marble');name=col if isinstance(col,str) else ('man' if kd in('skin','head','face') else '');col='hair' if kd in('hair','beard','locks') and name=='dark' else col
        q=int(5*mm)+3;b=tuple(slice(max(0,s.start-q),s.stop+q) for s in box);m=lab[b]==k;soft=G(m,max(.6,(2.2 if kd in('hair','locks','beard') else 1.2)*mm));col='wood' if kd=='wood' and name in PALE else col;name='wood' if kd=='wood' else name;amount=p.get('strength',STRENGTH.get(kd,.40)*(.55 if name in PALE and kd not in('eye','cushion') else 1.));P=np.log(np.clip(pigment(col),.004,1))-np.log(base);P=np.minimum(P,.02);D=HOLLOW.get(name);T=thick[b]*rng.uniform(.92,1.10)
        if kd in('hair','gold','bronze'):T=(.72+.28*T if kd!='hair' else .30+.70*T)*(1+.12*np.clip(hollow[b],-1,1))
        w=(soft*amount*np.clip(T,0,1.7))[...,None]
        if D is not None:v=(pit[b]*(1-.8*rim[b]))[...,None];P=P*(1-v)+np.minimum(np.log(pigment(D))-np.log(base),.02)*v
        K[b]+=w*P
        if kd=='face':   # umber where the chisel cut deep: lids, nostril, the line of the mouth; a little red on the cheek. Conjectural
            u=soft*step(.18,.75,.6*f1[b]+.5*f2[b])*(1-rim[b]);K[b]+=(u*.40*A['paint'])[...,None]*(np.log(pigment('hair'))-np.log(base))
        rough[b]+=soft*ROUGH.get(kd,.82)
        if kd in('gold','bronze'):gild[b]+=soft
        
        if kd=='scales':   # the aegis: scales in three colours and a gilded rim, conjectural
            c=.017;Y,X=y[b]/c*1.35,x[b]/c;r=np.floor(Y);u=X+.5*(r%2);d=np.hypot((u%1-.5)*1.7,Y%1-.2);h=np.floor(u)*7+r*3;s=soft*step(.72,.45,d)*thick[b];K[b]+=(s*.17*(h%3==0))[...,None]*(np.log(pigment('ochre'))-np.log(base))+(s*.20*(h%3==1))[...,None]*(np.log(pigment('deep'))-np.log(base));z[b]+=m*.0011*(step(.85,.30,d)-.5)
        if kd in CLOTH and p.get('hem',1):   # woven border: only where cloth ends of itself and hangs free, along its own edge
            hem=p.get('hem') if isinstance(p.get('hem'),(str,int)) and p.get('hem')!=1 else HEM.get(name,'red');M=np.pad(G(m,3.2*mm)>.5,1);d,(iy,ix)=nd.distance_transform_edt(M,return_indices=True);d=d[1:-1,1:-1]/mm;iy=np.clip(iy[1:-1,1:-1]-1,0,m.shape[0]-1);ix=np.clip(ix[1:-1,1:-1]-1,0,m.shape[1]-1)
            e=G(m,5*mm);ey,ex=np.gradient(e);l=np.hypot(ey,ex)+1e-9;down=-ey/l;s=G(m,1.);nb=lab[b];zz=tall[b];oy=np.clip(iy-(ey/l*3*mm).astype(int),0,m.shape[0]-1);ox=np.clip(ix-(ex/l*3*mm).astype(int),0,m.shape[1]-1);drop=G(np.where(m,zz,0),3*mm)/np.maximum(G(m,3*mm),.05)-zz[oy,ox]
            ok=step(.30,.70,down) if kd!='robe' else np.ones_like(d);ok=np.maximum(ok,.0 if kd!='cloth2' else .8*step(.004,.009,drop)*step(-.55,-.1,down));other=nb[oy,ox];ok=ok*step(-.001,.0015,drop)*~np.isin(other,[j for j in pal if kind(j) in('wood','gold','bronze','hair','cushion')])
            ring=(m&(d<max(2.6,1.6/mm))).astype(F);e=G(ok*ring,16*mm)/np.maximum(G(ring,16*mm),1e-4);e=step(.42,.72,e);dd=d+.45*N(30)[b]+1.2*f2[b];lines=step(.4,2.,dd)*step(4.6,3.2,dd)*.45+step(5.0,6.8,dd)*step(13.4,11.4,dd)*.72
            s=lines*e*soft*np.clip(thick[b],.25,1.35)*(1-.45*step(.5,1.6,steep[b]));K[b]+=(s*.50*(1-.6*rim[b])*A['paint'])[...,None]*(np.log(pigment(hem))-np.log(base))
    # the ground: blue laid on in several goes, deeper where the brush went round the figures, thin where the wall swells
    gp=pal.get(-1,{});gc=gp.get('colour','blue');gs=gp.get('strength',1.)*A['paint'];gs,gc=(0.,'marble') if gc in(None,'marble','bare') else (gs,gc)
    near=np.exp(-far/.020)*.50+np.exp(-far/.080)*.40;cloud=np.exp(.055*N(48)+.09*N(170)+.04*N(14)+.05*N(5));cloud*=np.clip(1-.26*A['rub']*step(.9,2.6,.7*N(5)+.5*N(34)+.5*draw),.2,1);T=(.46+.40*near)*cloud*np.exp(.055*draw+.045*broad+.04*N(2.5))*np.clip(1+.55*hollow,.45,1.6)
    P=np.log(pigment(gc))-np.log(base);P2=np.log(pigment(HOLLOW.get(gc,'deep')))-np.log(base);mix=np.clip(near,0,1)[...,None];K+=(gs*g*np.clip(T,.10,1.2))[...,None]*(P*(1-mix)+P2*mix)+(.05*g*step(-.5,1.5,N(200,320)))[...,None]*(np.log(pigment('stone'))-np.log(base)-.25);rough+=g*.85
    for k,m in fine.items():p=pal[k];K=K*(1-.55*m[...,None])+(m*p.get('strength',STRENGTH[kind(k)]))[...,None]*(np.log(np.clip(pigment(p.get('colour') if p.get('colour') is not None else 'dark'),.004,1))-np.log(base));rough=rough*(1-m)+m*ROUGH.get(kind(k),.6)
    # 4  thirty years: brown dust and old wax in the deepest hollows, a breath of dust on what looks up
    deep=step(.80,.34,a5*.5+a20*.5)*(.65+.35*step(-1,1,N(12)));dust=.50*deep*(1-.80*rim)*(1-.75*g)+.10*np.clip(f2,0,1)*(1-g)+.07*np.clip(f1,0,1)*(1-g)*(1-rim)+.07*step(.25,.9,up)*step(-1,1.5,N(20));dust=dust*A['dirt']*(1-.85*rim);K+=dust[...,None]*(np.log(pigment(0x6a5238))-np.log(base))*.85
    out=np.exp(stone+K);out=out+(gild*step(.2,-.8,hollow)*.05)[...,None]*np.array([1,.8,.4])
    rough=np.clip(rough+.10*dust-.05*np.clip(-f1,0,1),.25,.95)
    return dict(albedo=np.clip(srgb(np.clip(out,0,1)),0,1).astype(F),occlusion=occ.astype(F),roughness=rough.astype(F),height=(z*F(full)).astype(F),labels=lab)
