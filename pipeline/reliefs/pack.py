"""Writes a carved slab for the browser.
NAME.bin          near and middle mesh, pressed (meshcode.py): place, slope, how open the spot is, how far its own slope counts
NAME-colour.ktx2  paint; alpha tells which garment or ground may be dyed anew (0 fixed, 85 ground, 170 first cloth, 255 second)
NAME-normal.ktx2  slope in the space of the slab: across in red, up in alpha (two plain slices keep it sharp at a third of the size)
and a tile for the one picture that serves all of them far away."""
import json,os,subprocess,tempfile,zlib,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
import native as N,carve as C,meshcode
SIZES=[(w,h) for w in(512,640,768,896,1024,1152,1280,1536) for h in(512,640,768,896,1024,1152,1280,1536,1792,2048)]
TILE=192
STEPS=4095   # places on a net of a quarter of a millimetre
def resize(a,w,h):
    im=[np.asarray(Image.fromarray(a[...,k].astype(np.float32),'F').resize((w,h),Image.LANCZOS if a.shape[1]>w else Image.BICUBIC)) for k in range(a.shape[-1])];return np.stack(im,-1)
def grow(a,ok):
    i=distance_transform_edt(~ok,return_distances=False,return_indices=True);return a[tuple(i)]   # colours go on past the outline
def ktx(img,path,linear,extra,tmp):
    p=os.path.join(tmp,'t.png');Image.fromarray(img).save(p);subprocess.run(['basisu',p,'-ktx2','-mipmap','-mip_smallest','8','-output_file',path,'-no_multithreading']+(['-linear','-mip_linear'] if linear else ['-mip_srgb'])+extra,check=True,stdout=subprocess.DEVNULL)
def encode(s,w,h):
    ok=s.mask;c=(C.srgb(resize(grow(s.col,ok),w,h).clip(0,1))*255+.5).clip(0,255).astype(np.uint8);m=resize(grow(s.n,ok),w,h);m/=np.linalg.norm(m,axis=-1,keepdims=True).clip(1e-6)
    sel=np.asarray(Image.fromarray((grow(s.sel[...,None],ok)[...,0]*255+.5).astype(np.uint8)).resize((w,h),Image.NEAREST));q=((m[...,:2]*.5+.5)*255+.5).clip(0,255).astype(np.uint8);return np.dstack([c,sel]),np.dstack([q[...,0]]*3+[q[...,1]])
def save(s,levels,name,out,texels=1.05e6,q=190):
    os.makedirs(out,exist_ok=True);a=s.w/s.h;area=min(texels,(s.w*s.ppm)*(s.h*s.ppm));size=min(SIZES,key=lambda z:abs(np.log((z[0]/z[1])/a))*1.3+abs(np.log(z[0]*z[1]/area)));c,m=encode(s,*size)
    with tempfile.TemporaryDirectory(dir=N.WORK) as t:ktx(c,f'{out}/{name}-colour.ktx2',False,['-q',str(q),'-comp_level','1'],t);ktx(m,f'{out}/{name}-normal.ktx2',True,['-q','195','-comp_level','1','-no_selector_rdo'],t)
    body=[];lv=[]
    for M in levels:
        v,n,uv,own,tri=M['v'],M['n'],M['uv'],M['own'],M['t'];tri,o=order(tri,len(v));v,n,uv,own,ao=v[o]-[s.w/2,0,0],n[o],uv[o],own[o],M['ao'][o];lo,hi=v.min(0),v.max(0);P=np.round((v-lo)/(hi-lo)*STEPS).astype(int);flat=np.stack([(P[:,0]/STEPS*(hi[0]-lo[0])+lo[0])/s.w+.5,(P[:,1]/STEPS*(hi[1]-lo[1])+lo[1])/s.h],1)
        U=np.round((uv.clip(0,1)-flat)*8192).astype(int);h,b=walked(tri,P,U,n,np.round(own*127),np.round(ao.clip(0,1)*127));body.append(b);lv.append(dict(**h,steps=STEPS,lo=lo.round(5).tolist(),hi=hi.round(5).tolist()))
    k=s.inks;all_round=dict(round=s.round) if getattr(s,'round',None) else {};bent=dict(bend=round(s.bend,4)) if getattr(s,'bend',None) else {}
    if getattr(s,'one',None):bent['one']=1   # painted as a glaze, figure and ground one stone (carve.one_stone): the page need not thin the paint
    head=dict(w=round(s.w,4),h=round(s.h,4),back=round(s.back,4),**all_round,**bent,ink=[[round(float(z),4) for z in k[x]] for x in('ground','cloth1','cloth2')],levels=lv);h=json.dumps(head,separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(f'{out}/{name}.bin','wb').write(b'RELG'+np.uint32(len(h)).tobytes()+h+zlib.compress(b''.join(body),9))
    if not all_round:tile(s,name,head)
    b=[os.path.getsize(f'{out}/{name}{e}') for e in('.bin','-colour.ktx2','-normal.ktx2')];print(name,size,'%.0f KB'%(sum(b)/1e3),[x//1000 for x in b],[l['index']//3 for l in lv],flush=True);return sum(b)
def walked(tri,P,U,n,own,ao):
    """Place, place in the picture (steps of 1/8192 from where it would lie seen from the front), slope, own slope or not, openness."""
    q=P[tri];flat=(q[:,0]==q[:,1]).all(1)|(q[:,1]==q[:,2]).all(1)|(q[:,2]==q[:,0]).all(1);g=meshcode.eight(np.asarray(n,float));i=lambda a:np.asarray(a).astype(np.int64)
    return meshcode.press(tri[~flat],P,[('Twin',i(U[:,0])),('Twin',i(U[:,1])),('mean',g[:,0]),('mean',g[:,1]),('like',i(own)),('twin',i(ao))])[:2]
def band(s):
    """Where an inscription has room: middle, height above the foot, how far it stands out, width and height of the letters."""
    if s.band is None:return [0,0,0,0,0]
    x,y,w,h=s.band;Y=int(np.clip(s.H-1-y*s.ppm,0,s.H-1));r=s.z[max(0,Y-4):Y+5,int((x-w*.4)*s.ppm):int((x+w*.4)*s.ppm)];return [x-s.w/2,y,float(np.quantile(r,.9)),w,h]
def tile(s,name,head):
    c,m=encode(s,TILE,TILE);k=np.asarray(Image.fromarray((s.mask*255).astype(np.uint8)).resize((TILE,TILE),Image.BOX));m=np.where(k[...,None]>127,m,0);np.savez(f'{N.WORK}/tile-{name}.npz',c=c,m=m,w=s.w,h=s.h,back=s.back,front=float(np.quantile(s.z[s.mask],.80)),lum=[float(np.dot(z,[.2126,.7152,.0722])) for z in head['ink']],band=band(s),bend=head.get('bend',0),one=head.get('one',0))
def small(a,n,colour):   # channel by channel: a picture with alpha would lose its colour where alpha is nought
    f=lambda k:np.asarray(Image.fromarray(a[...,k]).resize((n,n),Image.NEAREST if colour and k==3 else Image.LANCZOS if colour else Image.BILINEAR));return np.dstack([f(k) for k in range(4)])
def atlas(names,out,sheet='reliefs',whole={}):
    """All slabs small on one sheet; the edge of each tile repeats so that its neighbours do not show. sheet names the list."""
    across=int(np.ceil(np.sqrt(len(names)*1.1)));down=-(-len(names)//across);T=TILE;c=np.zeros((down*T,across*T,4),np.uint8);m=np.full_like(c,128);info={}
    for i,n in enumerate(names):
        d=np.load(f'{N.WORK}/tile-{n}.npz');y,x=(i//across)*T,(i%across)*T;b=4
        for a,k in((c,'c'),(m,'m')):a[y:y+T,x:x+T]=np.pad(small(d[k],T-2*b,k=='c'),((b,b),(b,b),(0,0)),'edge')
        info[n]=dict(at=[round((x+b)/c.shape[1],5),round(1-(y+T-b)/c.shape[0],5),round((T-2*b)/c.shape[1],5),round((T-2*b)/c.shape[0],5)],size=[round(float(d['w']),4),round(float(d['h']),4),round(float(d['back']),4),round(float(d['front']),4)],lum=[round(float(z),4) for z in d['lum']],band=[round(float(z),4) for z in d['band']],**(dict(bend=round(float(d['bend']),4)) if 'bend' in d.files and d['bend'] else {}),**(dict(one=1) if header(f'{out}/{n}.bin').get('one') else {}))
    for n,size in whole.items():info[n]=dict(at=[0,0,0,0],size=size,lum=[1,1,1],band=[0]*5,round=1)   # carved all round: no flat picture, its middle mesh serves far away
    with tempfile.TemporaryDirectory(dir=N.WORK) as t:ktx(c,f'{out}/far-{sheet}-colour.ktx2',False,['-q','230','-comp_level','1'],t);ktx(m,f'{out}/far-{sheet}-normal.ktx2',True,['-q','230','-comp_level','1','-no_selector_rdo'],t)
    json.dump(info,open(f'{out}/{sheet}.json','w'),separators=(',',':'));print('atlas',c.shape,[os.path.getsize(f'{out}/{f}')//1000 for f in(f'far-{sheet}-colour.ktx2',f'far-{sheet}-normal.ktx2',f'{sheet}.json')])
    if sheet=='reliefs':ready(info)
def header(path):
    b=open(path,'rb').read(65536);n=int(np.frombuffer(b[4:8],np.uint32)[0]);return json.loads(b[8:8+n])
def ready(info):
    """src/data/relief-cut.js: the slabs that may be shown."""
    import re
    p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/data/relief-cut.js');s=open(p,encoding='utf-8').read();n=sorted(k for k,v in info.items() if v.get('one'));open(p,'w',encoding='utf-8').write(re.sub(r"new Set\(\[.*?\]\)","new Set(["+','.join(f"'{k}'" for k in n)+"])",s,count=1,flags=re.S));print(len(n),'slabs of the new cut:',' '.join(n))
def order(tri,n):
    """Walk the triangles for the vertex cache, points in order of use."""
    adj=[[] for _ in range(n)]
    for t,(a,b,c) in enumerate(tri.tolist()):adj[a].append(t);adj[b].append(t);adj[c].append(t)
    done=[False]*len(tri);q=[];T=tri.tolist()
    for s in range(len(T)):
        if done[s]:continue
        q.append(s);done[s]=True;h=len(q)-1
        while h<len(q):
            t=q[h];h+=1
            for v in T[t]:
                for w in adj[v]:
                    if not done[w]:done[w]=True;q.append(w)
    tri=tri[q];m=np.full(n,-1);u,first=np.unique(tri.reshape(-1),return_index=True);m[u[np.argsort(first)]]=np.arange(len(u));o=np.argsort(np.where(m<0,1<<30,m))[:len(u)];return m[tri],o
