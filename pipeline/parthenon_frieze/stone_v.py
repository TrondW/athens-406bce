"""Block V of the east side follows the stone itself (London, British Museum 1816,0610.19; scan by Daniel Pett, CC BY 4.0,
changed: completed and recoloured). The surface of bodies and cloth is the stone's. New are, after S92 (153 to 158) and the
drawings: all faces and hair, the head and raised arm of Iris, the feet and hem of the first girl, the half stool of the second,
the lost legs of throne and stools, sceptre, spear, staff, snakes of the aegis, and the colour. The child's cloak falls lower than
on the stone, where his hip is bare: a rule of this project, not of the master's.
Outlines were traced by eye on enlarged pictures; a, b, c, d turn their points into metres on the block."""
import os
import numpy as np
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom
import carve as C,native as N
from block import *
from cast import who
def points(x0,q,h):return lambda *p:[(x0+x/q,(h-y)/q) for x,y in p]
a,b,c,d=points(0,1200,1224),points(1.28,1200,1224),points(2.45,1320,1346),points(3.25,1260,1285)
MAN,WOMAN=0xc48d66,'woman'
# (kind, colour, outline) in the order in which they cover each other; only what stands out of the ground takes part
PARTS=[
 # 28 Iris, behind Hera
 ('cloth1','rose',a((0,372),(330,352),(340,600),(330,700),(200,760),(170,1170),(0,1170))),
 ('skin',WOMAN,a((0,385),(120,392),(200,380),(245,400),(240,440),(130,436),(60,462),(0,462))),
 # 29 Hera: veil and mantle, peplos, arms
 ('cloth2','yellow',a((330,330),(420,20),(640,20),(900,20),(965,30),(960,360),(915,520),(830,560),(640,690),(660,830),(440,790),(400,1080),(330,1090),(140,1040),(60,900),(40,700),(230,590),(300,560))),
 ('cloth1','white',a((395,290),(470,255),(640,258),(700,335),(690,470),(640,590),(560,640),(430,625),(330,600),(340,480))),
 ('cloth1','white',a((60,1040),(120,985),(200,1035),(390,1075),(395,1165),(330,1170),(230,1150),(170,1170),(90,1150))),
 ('skin',WOMAN,a((470,190),(560,190),(620,262),(560,290),(470,300),(395,290),(480,240))),
 ('skin',WOMAN,a((620,262),(720,250),(850,275),(872,230),(880,110),(925,105),(945,180),(935,300),(925,345),(860,352),(760,365),(690,345),(660,300))),
 ('skin',WOMAN,a((380,175),(440,140),(430,195),(392,265),(350,335),(338,385),(360,450),(398,510),(385,570),(345,592),(310,560),(296,440),(292,360),(315,290),(345,235))),
 # her stool
 ('wood','cream',a((400,775),(660,785),(660,850),(400,850))),('wood','cream',a((332,772),(405,772),(400,1000),(415,1030),(385,1080),(384,1190),(340,1190),(345,1080),(325,1010))),
 # 30 Zeus: throne, body, mantle
 ('wood','cream',a((1050,620),(1260,470),(1310,430),(1380,480),(1360,530),(1355,740),(1395,765),(1375,1000),(1300,1010),(1290,850),(860,850),(870,1000),(870,935),(1010,915),(1010,985),(880,1050),(800,1050),(790,780),(1050,760))),
 ('skin',MAN,a((1085,310),(1120,240),(1180,190),(1285,200),(1420,265),(1535,470),(1540,520),(1490,585),(1370,590),(1365,520),(1480,515),(1380,480),(1310,435),(1262,475),(1262,612),(1185,612),(1085,545),(1000,570),(850,612),(760,600),(740,575),(920,490),(1030,370))),
 ('cloth2','madder',a((560,690),(620,640),(740,600),(830,612),(1000,565),(1080,520),(1190,612),(1262,612),(1258,690),(1210,770),(870,780),(872,840),(805,850),(810,1040),(640,1085),(440,1095),(530,960),(590,850),(690,770),(620,740))),
 ('cloth2','madder',a((1100,700),(1235,625),(1312,625),(1312,750),(1230,775),(1055,760),(1050,720))),
 # 31 the first girl
 ('cloth1','white',b((215,390),(300,370),(390,365),(430,420),(440,520),(400,560),(400,1000),(480,1215),(130,1215),(215,930),(200,650))),
 ('cloth2','rose',b((370,360),(440,390),(465,470),(410,520),(440,590),(500,600),(505,925),(430,1060),(405,1050),(415,800),(400,700),(350,745),(385,600),(400,520))),
 ('skin',WOMAN,b((270,340),(360,340),(375,385),(320,400),(262,385))),('skin',WOMAN,b((70,420),(72,300),(110,255),(135,280),(128,400),(180,400),(235,382),(262,395),(235,470),(200,490),(110,482))),('skin',WOMAN,b((395,565),(430,515),(500,490),(505,575),(440,600),(415,612))),
 ('wood','cream',b((480,500),(555,452),(580,505),(545,560),(480,578))),
 ('cushion','madder',b((85,140),(120,80),(230,55),(380,60),(445,100),(452,150),(440,172),(100,175))),('wood','cream',b((85,168),(470,160),(470,215),(330,215),(240,230),(100,235))),
 # 32 the second girl
 ('cloth1','white',b((735,390),(800,330),(880,330),(870,400),(960,560),(870,600),(760,560))),
 ('cloth2','yellow',b((700,830),(720,520),(740,400),(770,560),(860,590),(950,560),(860,380),(940,380),(1010,480),(1000,560),(1050,900),(1020,1010),(985,1090),(840,1066),(700,1110),(640,1110),(730,940),(780,860),(760,800),(735,830))),
 ('cloth1','white',b((640,1190),(700,1095),(850,1062),(990,1075),(985,1185),(860,1180),(760,1195))),('skin',WOMAN,b((625,1100),(665,1065),(730,1150),(740,1205),(700,1205))),
 ('skin',WOMAN,b((790,290),(880,290),(880,335),(800,345))),('skin',WOMAN,b((940,510),(970,470),(1000,350),(1050,330),(1060,380),(1010,470),(985,515),(950,530))),
 ('cushion','madder',b((632,110),(700,30),(820,15),(980,40),(1010,120),(990,150),(645,150))),('wood','cream',b((640,140),(1000,140),(1000,178),(640,185))),
 # 33 the priestess
 ('cloth1','rose',b((1105,300),(1240,260),(1330,235),(1400,270),(1400,1200),(1040,1200),(1110,1080),(1105,520),(1170,500),(1200,380),(1105,390))),
 ('cloth2','green',b((1320,235),(1400,245),(1450,310),(1482,560),(1480,1010),(1430,1100),(1405,1140),(1390,800),(1340,790),(1325,560),(1300,545),(1320,430))),
 ('skin',WOMAN,b((1110,440),(1200,452),(1300,430),(1322,450),(1240,500),(1130,482))),('skin',WOMAN,b((1105,302),(1200,298),(1160,330),(1105,345))),('skin',WOMAN,b((1270,225),(1345,225),(1345,250),(1275,280))),
 # 34 the priest and 35 the child, the robe between them
 ('cloth1','white',c((75,360),(100,290),(180,250),(330,260),(350,420),(370,600),(420,720),(400,1000),(385,1290),(120,1290),(60,1230),(110,960),(190,780),(180,560),(110,480))),
 ('skin',MAN,c((180,210),(300,230),(290,290),(245,300),(175,265))),('skin',MAN,c((10,1310),(15,1270),(90,1215),(115,1245),(80,1310))),('skin',MAN,c((100,1300),(130,1275),(380,1270),(420,1320),(100,1325))),
 ('robe','yellow',c((330,345),(470,250),(600,100),(660,100),(690,160),(700,240),(780,430),(840,480),(800,560),(730,640),(640,750),(480,840),(420,720),(370,560),(345,440))),
 ('skin',MAN,c((155,520),(205,460),(300,425),(335,350),(400,325),(440,350),(420,400),(380,425),(300,480),(180,535))),
 ('cloth2','rose',c((610,840),(650,720),(730,645),(810,625),(845,560),(860,420),(905,450),(925,520),(935,990),(860,1100),(830,1085),(825,870),(800,1240),(740,1230),(690,1210),(660,1170),(610,1080))),
 ('skin',MAN,c((775,400),(870,405),(885,450),(860,500),(850,545),(800,470))),('skin',MAN,c((845,520),(860,560),(820,625),(700,640),(650,600),(640,565),(700,592),(765,585),(800,520),(815,470))),
 ('skin',MAN,c((640,1325),(740,1228),(800,1235),(825,1250),(825,1325))),('skin',MAN,c((825,900),(862,960),(862,1110),(830,1165),(822,1160))),('skin',MAN,c((830,1160),(885,1240),(860,1285),(825,1300))),
 # 36 Athena
 ('wood','cream',d((100,790),(560,785),(580,870),(560,1050),(580,1070),(545,1130),(500,1120),(520,1040),(515,885),(185,885),(190,1080),(170,1265),(120,1265),(135,1080),(115,900))),
 ('cloth1','red',d((215,240),(300,270),(360,330),(410,390),(420,520),(410,560),(560,640),(400,780),(120,790),(120,740),(180,760),(140,560),(190,400))),
 ('cloth1','red',d((410,540),(560,555),(700,640),(765,700),(780,760),(850,1050),(930,1110),(840,1190),(790,1190),(770,900),(720,800),(560,795),(400,790),(380,720),(400,620))),
 ('cloth1','red',d((575,800),(780,740),(820,900),(860,1040),(940,1120),(1060,1215),(960,1190),(870,1165),(800,1230),(560,1000))),
 ('scales','green',d((392,600),(430,540),(520,535),(600,548),(700,605),(752,680),(745,760),(690,720),(640,770),(585,722),(520,772),(470,712),(415,740))),
 ('cloth1','white',d((430,1200),(510,1035),(560,1050),(575,1000),(640,1100),(690,1210),(690,1275),(540,1275))),
 ('skin',WOMAN,d((225,180),(320,185),(330,300),(380,340),(290,330),(200,260))),('skin',WOMAN,d((105,330),(150,270),(215,240),(200,330),(190,410),(155,540),(135,585),(240,740),(275,745),(280,800),(210,800),(170,765),(60,615),(58,530))),
 ('skin',WOMAN,d((790,1255),(830,1185),(880,1165),(1060,1205),(1075,1235),(1050,1265),(800,1268))),
 # 37 Hephaistos
 ('wood','cream',d((830,795),(1110,775),(1110,850),(1095,1010),(1090,1160),(1055,1160),(1020,1060),(1030,870),(830,870))),
 ('skin',MAN,d((650,330),(690,280),(760,255),(990,268),(1060,330),(1080,390),(1140,530),(1250,600),(1300,640),(1310,680),(1200,680),(1040,555),(960,545),(820,580),(730,440),(740,400),(690,520),(760,650),(800,730),(770,700),(690,680),(610,600),(615,540))),
 ('cloth2','ochre',d((720,420),(760,400),(800,560),(960,540),(1040,545),(1130,620),(1210,680),(1300,670),(1420,740),(1430,790),(1330,970),(1370,1100),(1330,1145),(1150,1110),(1100,1100),(1110,810),(1000,800),(840,795),(780,680),(700,540))),
 ('skin',MAN,d((1095,1225),(1130,1105),(1240,1110),(1255,1245),(1215,1262),(1120,1235))),('skin',MAN,d((1240,1262),(1262,1130),(1325,1130),(1440,1235),(1420,1268))),
]
# painted hems: colour, colour of the running pattern, width, line
HEMS=[('red','cream',.020,a((170,995),(230,1035),(300,1042),(385,1040))),('blue','cream',.016,a((75,1140),(170,1155),(300,1140),(390,1130))),('red','cream',.018,a((330,612),(430,640),(540,650),(620,620),(680,500))),
 ('red','cream',.018,a((640,40),(780,44),(905,46))),('red','cream',.018,a((735,600),(800,560),(905,500))),('ochre','cream',.020,a((500,1075),(620,1068),(740,1040),(860,1015))),('ochre','cream',.018,a((760,612),(900,600),(1010,575),(1090,545),(1180,610))),
 ('blue','cream',.018,b((215,712),(290,735),(350,738),(395,700))),('blue','cream',.018,b((495,620),(498,780),(496,915))),('red','cream',.018,b((690,1096),(780,1062),(880,1050),(985,1068))),('red','cream',.018,b((705,820),(735,825),(762,800))),('red','cream',.016,b((760,575),(860,590),(945,565))),
 ('madder','cream',.018,b((1470,600),(1474,800),(1468,1000))),('madder','cream',.018,b((1345,790),(1395,775),(1440,760))),('red','cream',.016,c((130,1262),(260,1270),(385,1262))),
 ('madder','cream',.018,c((345,450),(420,690),(482,828))),('madder','cream',.018,c((484,828),(640,738),(735,640))),('madder','cream',.018,c((470,262),(610,112))),('madder','cream',.018,c((640,112),(690,240),(770,420))),
 ('red','cream',.016,c((625,860),(640,960),(665,1160),(730,1225),(795,1228))),('red','cream',.016,c((918,560),(925,800),(925,980))),
 ('ochre','cream',.020,d((800,1215),(870,1140),(960,1170))),('blue','cream',.018,d((450,1185),(560,1235),(690,1245))),('red','cream',.020,d((1140,1090),(1230,1105),(1330,1120))),('red','cream',.018,d((810,585),(900,565),(1030,560),(1120,625),(1200,690)))]
# hems and edges that weather has taken down to the ground
FILL=[d((690,1000),(850,1040),(935,1110),(880,1175),(800,1215),(700,1190)),a((100,1090),(200,1035),(395,1075),(395,1165),(110,1165)),a((560,590),(700,560),(720,600),(600,660))]
# finer folds that the weather has taken: outline of the part (by a point in it), lines that they follow, number, depth in metres
PLEATS=[(a((60,600)),[a((0,470),(0,1160)),a((200,440),(110,1150)),a((335,440),(250,760))],13,.0020),
 (a((560,400)),[a((400,300),(345,440),(335,600)),a((520,280),(470,470),(440,628)),a((630,262),(600,450),(560,638)),a((705,335),(690,450),(640,600))],17,.0019),
 (a((250,1100)),[a((110,1030),(60,1150)),a((250,1040),(210,1155)),a((390,1070),(395,1165))],15,.0019),
 (a((700,900)),[a((560,800),(520,960),(440,1095)),a((700,780),(650,930),(620,1080)),a((830,790),(820,900),(812,1040))],8,.0022),
 (a((1000,640)),[a((1262,625),(1000,585),(740,612),(600,665)),a((1258,690),(1000,690),(760,700),(640,745)),a((1210,770),(1000,775),(870,780),(700,775))],6,.0024),
 (b((310,600)),[b((215,400),(200,650),(215,735)),b((320,375),(300,560),(300,738)),b((435,400),(420,560),(395,720))],15,.0019),
 (b((300,850)),[b((215,730),(215,925)),b((310,735),(310,920)),b((400,700),(400,920))],9,.0026),
 (b((430,850)),[b((370,370),(400,520),(410,1040)),b((450,420),(505,600),(505,925))],6,.0028),
 (b((840,500)),[b((740,400),(765,570)),b((810,340),(860,600)),b((870,360),(955,565))],11,.0019),
 (b((880,800)),[b((740,590),(790,850),(690,1100)),b((860,600),(900,850),(860,1064)),b((960,560),(1040,900),(990,1080))],11,.0016),
 (b((850,1120)),[b((700,1100),(640,1190)),b((850,1064),(820,1190)),b((988,1078),(985,1185))],15,.0019),
 (b((1200,800)),[b((1110,350),(1120,700),(1045,1200)),b((1230,290),(1230,700),(1200,1200)),b((1330,240),(1330,760),(1398,1200))],15,.0015),
 (b((1420,600)),[b((1325,240),(1330,780)),b((1400,250),(1440,1090)),b((1455,320),(1485,1010))],6,.0030),
 (c((250,800)),[c((85,340),(120,700),(65,1230)),c((210,260),(240,700),(230,1290)),c((335,270),(405,740),(388,1290))],16,.0013),
 (d((300,500)),[d((200,300),(140,560),(125,790)),d((290,280),(270,560),(270,785)),d((390,370),(400,560),(410,785))],15,.0022),
 (d((720,850)),[d((580,800),(620,980),(760,1210)),d((690,770),(760,980),(870,1170)),d((785,750),(860,980),(960,1130))],8,.0022),
 (d((560,1200)),[d((510,1040),(440,1230)),d((560,1050),(570,1270)),d((580,1010),(690,1260))],15,.0019),
 (d((1220,900)),[d((1110,790),(1110,1100)),d((1270,720),(1240,1110)),d((1425,780),(1340,1140))],9,.0020)]
def pleat(s,lab,parts):
    """Folds between traced lines, uneven as cloth is, dying out at the edge of the part and where a border is sewn."""
    from scipy.interpolate import LinearNDInterpolator
    t=np.linspace(0,1,40);rs=np.random.default_rng(55)
    for [(px,py)],lines,n,amp in PLEATS:
        k=lab[int(s.H-1-py*s.ppm),int(px*s.ppm)]
        if k<0:print('no part at',px,py);continue
        L=[]
        for q in lines:q=np.array(q);l=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];L.append(np.column_stack([np.interp(t*l[-1],l,q[:,0]),np.interp(t*l[-1],l,q[:,1])]))
        g=np.linspace(0,1,len(L));P=[];U=[]
        for i in range(len(L)-1):
            for v in np.linspace(0,1,7):P.append(L[i]*(1-v)+L[i+1]*v);U.append(np.column_stack([np.full(40,(i+v)/(len(L)-1)),t]))
        P,i=np.unique(np.concatenate(P).round(5),axis=0,return_index=True);U=np.concatenate(U)[i];same=[q for q,(kk,cc,_) in enumerate(parts) if kk==parts[k][0] and cc==parts[k][1]]
        m=np.isin(lab,[k]);ys,xs=np.nonzero(m);r=slice(max(0,ys.min()-2),ys.max()+3);c_=slice(max(0,xs.min()-2),xs.max()+3);m=m[r,c_];F=LinearNDInterpolator(P,U)(np.column_stack([s.x[r,c_][m],s.y[r,c_][m]]));ok=np.isfinite(F[:,0]);F=np.nan_to_num(F);u,v=F.T
        e=distance_transform_edt(m)[m]/s.ppm;f=rs.uniform(0,6.3,4);ph=2*np.pi*(n*u+.42*np.sin(u*n*1.27+f[0])+.22*np.sin(u*n*.61+v*2.2+f[1])+.16*np.sin(v*5+f[2]));w=amp*(.72+.28*np.sin(u*n*.83+v*3.1+f[3]));h=w*(1.9*(1-abs(np.sin(ph/2)))**1.25-.62)
        z=s.z[r,c_];z[m]=np.maximum(z[m]+h*ok*C.step(.002,.012,e)*(.55+.45*C.step(0,.25,v)),.004)
def inside(s,q):
    from PIL import Image,ImageDraw
    im=Image.new('L',(s.W,s.H));ImageDraw.Draw(im).polygon([(x*s.ppm,s.H-1-y*s.ppm) for x,y in q],fill=1);return np.asarray(im)>0
def surface(s,k):
    """The stone on the grid of the slab: pits of the weather closed, the facets of the scan smoothed, folds as deep as they
    were before two thousand years wore their edges."""
    z=np.load(f'{N.WORK}/stone-{k}.npz')['z'];l=gaussian_filter(z,3.4);z=gaussian_filter(z+np.clip(l-z,0,None)*(l-z<.0022)*.8,2.1);w=gaussian_filter(z,11);z=w+np.clip((z-w)*1.75,-.011,.009);return np.maximum(zoom(z,(s.H/z.shape[0],s.W/z.shape[1]),order=1),0).astype(np.float32)
def lay(s,z,parts,least=.0036):
    from scipy.ndimage import binary_opening,binary_closing
    for q in FILL:m=inside(s,q);z=np.where(m,np.maximum(z,.013),z)
    lab=np.full(z.shape,-1,np.int16);e=lambda q,n:np.hypot(*np.mgrid[-n:n+1,-n:n+1])<=n;n=max(2,int(.0035*s.ppm));solid=binary_opening(binary_closing(gaussian_filter(z,1.2)>least,e(z,n)),e(z,n))
    for n,(k,col,q) in enumerate(parts):lab[inside(s,q)&solid]=n
    for n,(k,col,q) in enumerate(parts):
        m=lab==n
        if m.any():s.id[m]=s.mat(kind='linen' if k in('robe',) else k,scale=.5,c=col,name=k);s.z[m]=np.maximum(z[m],least);s.layer[m]=0
    return lab
def hems(s,lines):
    from scipy.spatial import cKDTree
    cl=np.isin(s.id,[i for i,m in enumerate(s.mats) if m.get('name') in('cloth1','cloth2','robe')])
    for col,line,w,q in lines:
        q=np.array(q);t=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];u=np.arange(0,t[-1],.001);P=np.column_stack([np.interp(u,t,q[:,0]),np.interp(u,t,q[:,1])]);x0,x1=[int(e*s.ppm) for e in(q[:,0].min()-w,q[:,0].max()+w)];y0,y1=[int(s.H-1-e*s.ppm) for e in(q[:,1].max()+w,q[:,1].min()-w)];r=slice(max(0,y0),y1);k=slice(max(0,x0),x1)
        D,i=cKDTree(P).query(np.column_stack([s.x[r,k].ravel(),s.y[r,k].ravel()]),distance_upper_bound=w*.5);D=D.reshape(s.x[r,k].shape);i=np.minimum(i,len(u)-1).reshape(D.shape);m=(D<w*.5)&cl[r,k];J=s.id[r,k];J[m]=s.mat(kind='linen',scale=.5,c=col,name='hem',cover=.86);m&=(D<w*.24)&(abs(((u[i]/(w*1.05))%1)-.5)<.27);J[m]=s.mat(kind='linen',scale=.5,c=line,name='hem',cover=.86)
def cut(s,q,down=0.,to=-1):
    """Take a worn part off, down to the ground or to the cloth behind."""
    m=inside(s,q)&((s.id>=0) if to>=0 else True);s.id[m]=to;s.layer[m]=-9;s.z[m]=down;return m
def head(s,name,x,level,yaw,area,z=.012,size=None,paint=None,keep=('head','leaf','gold'),neck=None,**k):
    """A whole head for a worn one, where and how it looked on the stone."""
    q=[p for p in who(name) if p['mat'] in keep and p['v'][:,1].min()>.55*p['v'][:,1].max()];cy=crown(q);foot=min(float(p['v'][:,1].min()) for p in q if p['mat']=='head');sc=size/(cy-foot);clip=None
    if area:
        m=inside(s,area);clip=lambda X,Y:m[np.round(s.H-1-Y*s.ppm).astype(int).clip(0,s.H-1),np.round(X*s.ppm).astype(int).clip(0,s.W-1)]
    mid=np.mean([p['v'][:,[0,2]].mean(0) for p in q if p['mat']=='head'],0);yy=np.deg2rad(yaw);off=(mid[0]*np.cos(yy)+mid[1]*np.sin(yy))*sc
    if neck:C.stroke(s,np.array([(x+neck[0],min(y for _,y in area)+.050),(x+neck[1],min(y for _,y in area)+.016)]),[.024,.022],.009,'skin',c=(paint or {}).get('skin',{}).get('c',WOMAN))
    z0,i0=s.z.copy(),s.id.copy();s.put(q,(x-off,level-cy*sc),sc,yaw,z,paint=paint,**{**dict(depth=.22,detail=.55,lean=0,blur=.05,clip=clip),**k})
    if area:   # over three centimetres the neck of the stone turns into the new one
        low=min(y for _,y in area);t=C.step(low+.002,low+.034,s.y+.45*np.clip((s.x-x)*np.sign(yaw)-.012,0,.08));had=(i0>=0)&(s.z!=z0);s.z[had]=(z0+(s.z-z0)*t)[had];back=had&(t<.55);s.id[back]=i0[back]

def rod(s,p,q,r=.0065,z0=.034,kind='gold',c='gold',**k):C.stroke(s,np.linspace(p,q,24),r,z0,kind,c=c,**k)
def leg(s,x,y0,y1,z0=.004,w=.017,**k):
    """A turned leg: swelling, ring, thin waist, foot."""
    t=np.linspace(0,1,40);R=w*np.interp(t,[0,.30,.36,.40,.46,.60,.72,.78,.84,.95,1],[1.,.80,.62,1.05,.62,.95,.70,1.1,.55,.62,.85]);C.stroke(s,np.column_stack([np.full(40,x),np.linspace(y1,y0,40)]),R,z0,'linen',flat=1.6,c='cream',**k)
def goon(s,y,x0,x1,b0,b1,foot=.045,part='cloth1',c='white'):
    """Folds that are worn away below this height go on to the hem as they come down."""
    f=s.ppm;r=int(s.H-1-y*f);z=gaussian_filter(s.z[r-int(.02*f):r+1].mean(0),1.0);m=(s.y<=y)&(s.y>=foot+.006*np.sin(s.x*95));t=(y-s.y)/(y-foot);l,h=x0+(b0-x0)*t,x1+(b1-x1)*t;u=(s.x-l)/(h-l);m&=(u>0)&(u<1);X=(x0+u*(x1-x0))*f;row=gaussian_filter(s.z[r],1.0);k=C.step(0,.18,t);q=np.interp(X,np.arange(s.W),row)*(1-k)+np.interp(X,np.arange(s.W),z)*k;ph=2*np.pi*(u*7.4+.35*np.sin(u*9+1)+.10*np.sin(t*3));q=q*(1-.25*t)+C.step(0,.5,t)*(.0080*(1.25*abs(np.sin(ph/2))**.8-.75)+.004*np.sin(np.pi*u));e=np.sqrt(np.clip(np.minimum(u,1-u)/.06,0,1));s.z[m]=(q+((.006+(q-.006)*e)-q)*C.step(0,.12,t))[m];s.id[m]=s.mat(kind=part,scale=.5,c=c,name=part);s.layer[m]=0

@block('pf-e5',4.42,seed=305)
def _(s):
    z=surface(s,'e5');box=lambda x,y,w=.13,f=-1:[(x+f*w,y-.022),(x-f*.045,y-.022),(x-f*.060,y+.008),(x-f*w,y+.045),(x-f*w,1.02),(x+f*w,1.02)]
    # Iris: head, shoulders, raised arm and wings are new, from the waist down she is the stone's
    s.put(who('e28'),(.150,.012),.578,-6,.004,paint=ink('rose','blue','fair','white'),depth=.17,detail=.5,lean=.012,blur=.05,clip=lambda X,Y:(Y>.690)&(X<.400))
    # the feet of Zeus, under his hem
    s.put([p for p in who('e30') if p['mat']=='skin'],(.800,.012),.69,-62,.006,paint=ink('madder',skin=MAN),depth=.17,detail=.5,blur=.05,clip=lambda X,Y:(Y<.20)&(X<.82)&(X>.28))
    # the cloak of the child falls over his hip
    hip=inside(s,c((778,640),(835,575),(900,560),(905,880),(850,930),(770,900)));k=gaussian_filter(hip.astype(np.float32),.012*s.ppm);u=(s.x-3.05)*.9+(s.y-.55)*.30;z=np.where(k>.01,z+k*(.0065*np.sin(2*np.pi*(u/.021+.25*np.sin(s.y*31)))+.0025*np.sin(2*np.pi*u/.0125)+.004-.20*(z-.034).clip(0)),z).astype(np.float32)
    pleat(s,lay(s,z,PARTS),PARTS);hems(s,HEMS)
    # heads
    cut(s,a((470,60),(560,46),(640,66),(668,150),(650,238),(560,252),(490,238),(462,150)),.016,s.mat(kind='cloth2',scale=.5,c='yellow',name='cloth2'))
    H=lambda *q,**k:head(s,*q,**k)
    H('e32',.470,.990,44,a((440,20),(690,20),(690,262),(625,288),(520,288),(462,250),(440,150)),size=.182,z=.028,paint=ink('white','red','fair','yellow','gold'))
    H('e30',.988,.985,-62,box(.99,.795,.16),size=.175/.225*.29,z=.026,paint=ink('madder','ochre','hair','madder','gold',MAN))
    H('e31',1.533,.848,-12,[(1.490,.700),(1.572,.700),(1.585,.742),(1.66,.742),(1.66,1.02),(1.40,1.02),(1.40,.742),(1.478,.742)],size=.142/.225*.25,z=.024,paint=ink('white','blue','fair','rose'))
    H('e32',1.982,.872,-40,box(1.98,.728),neck=(.010,.0),size=.140/.225*.25,z=.024,paint=ink('white','red','hair','yellow'))
    H('e33',2.346,.955,-34,box(2.346,.800),neck=(.012,.012),size=.150/.225*.27,z=.026,paint=ink('white','madder','hair','green'))
    H('e34',2.662,.985,52,box(2.662,.815,.13,1),neck=(-.018,-.030),size=.165/.225*.29,z=.026,paint=ink('white','red','grey',skin=MAN))
    H('e35',3.092,.832,-58,box(3.083,.700),neck=(.010,.0),size=.128/.225*.27,z=.022,paint=ink('rose','red','fair',skin=MAN))
    H('e36',3.490,.985,62,box(3.49,.830,.15,1),neck=(-.010,-.020),size=.170/.225*.27,z=.026,paint=ink('white','blue','fair','red','gold'))
    H('e37',3.895,.985,54,box(3.895,.785,.16,1),size=.172/.225*.29,z=.026,paint=ink('ochre','red','hair','ochre',None,MAN))
    # stools on the heads
    for x0,x1,y,tip in((1.352,1.664,.862,0),(1.812,2.150,.884,0)):
        m=inside(s,[(x0-.03,y-.012),(x1+.03,y-.012),(x1+.03,1.02),(x0-.03,1.02)]);s.id[m]=-1;s.z[m]=0;s.layer[m]=-9
        C.drawn(s,[(x0-.004,y),(x1+.004,y),(x1+.004,y+.026),(x0-.004,y+.026)],.030,.006,'linen',c='cream');t=np.linspace(0,2*np.pi,60);C.drawn(s,list(zip((x0+x1)/2+(x1-x0)*.515*np.sign(np.cos(t))*abs(np.cos(t))**.55,y+.064+.044*np.sign(np.sin(t))*abs(np.sin(t))**.8)),.012,.040,'cushion',c='madder')
        leg(s,x0+.022,y-.085,y,.020,.013);leg(s,x1-.022,y-(.085 if x1<2 else .27),y,.012 if x1<2 else .010,.013)
    # the first girl: worn from the knee down; the box in her hand
    goon(s,.262,1.470,1.650,1.415,1.690,.046);hems(s,[('blue','cream',.018,[(1.420,.062),(1.50,.056),(1.60,.058),(1.685,.062)])])
    s.put(who('e31'),(1.545,.012),.49,8,.010,paint=ink('white'),depth=.17,detail=.5,clip=lambda X,Y:Y<.052)
    # seats: what is lost of the legs
    leg(s,.318,.012,.36);leg(s,1.108,.012,.36,.010);leg(s,.697,.10,.36);leg(s,3.372,.012,.36,.008);leg(s,3.680,.18,.36);leg(s,4.093,.012,.34,.008)
    # the priestess' hand at the stool
    cut(s,[(2.170,.640),(2.236,.640),(2.236,.728),(2.170,.728)])
    C.stroke(s,np.array([(2.325,.752),(2.270,.754),(2.215,.752),(2.180,.748),(2.158,.742)]),[.022,.020,.015,.012,.015],.014,'skin',c=WOMAN)
    # bronze: sceptre, spear; the knotted stick
    rod(s,(.565,.225),(.700,.985));rod(s,(3.372,.245),(3.672,.945),r=.0060,z0=.046);C.drawn(s,[(3.662,.936),(3.680,.929),(3.700,.968),(3.704,1.005),(3.678,.976)],.044,.008,'gold',c='gold')
    C.stroke(s,np.array([(3.800,.640),(3.850,.520),(3.915,.380),(3.965,.240),(4.010,.130),(4.045,.014)]),[.010,.008,.010,.008,.010,.007],.010,'linen',c='brown')
    snakes(s)
def snakes(s):
    """Snakes along the edge of the aegis, one about the wrist."""
    rim=np.array(d((400,610),(415,735),(470,716),(520,776),(585,726),(640,774),(690,724),(742,764),(752,690)));t=np.r_[0,np.cumsum(np.hypot(*np.diff(rim,axis=0).T))]
    for i,u in enumerate(np.linspace(.02,t[-1]-.01,11)):
        p=np.array([np.interp(u,t,rim[:,0]),np.interp(u,t,rim[:,1])]);v=np.linspace(0,1,18);q=np.column_stack([p[0]+.010*np.sin(v*7+i)+(.012 if i%2 else -.006)*v,p[1]-.040*v+.012*np.sin(v*5+i*2)*v]);C.stroke(s,q,[.0052,.0050,.0045,.0050,.0018],.043,'linen',c='olive')
