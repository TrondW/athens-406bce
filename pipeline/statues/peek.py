"""Pictures of a mesh in a second, without Blender: for choosing casts, setting marks and checking colours.

  python3.11 peek.py OUT.jpg MESH[:colours] VIEW [VIEW ...]      MESH: a scan, or work/NAME/high.npz
  VIEW  yaw:x,y,half[:pitch]    x across the picture and y up, both in metres; half its height

A grid can be asked for with --grid STEP.
"""
import sys,os,ctypes,subprocess,math,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
np.seterr(all='ignore')   # Apple's matmul raises false alarms
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);sys.dont_write_bytecode=True
import figures as F
RAW=os.path.join(here,'../../external_assets/scans/_raw/')
_lib=None
def lib():
    global _lib
    if _lib is None:
        so=os.path.join(os.environ.get('STATUE_TMP','/Volumes/Loadstar/Code/athens-work/tmp/st/bin'),'peek.dylib');src=os.path.join(here,'peek.c')
        if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(src):os.makedirs(os.path.dirname(so),exist_ok=True);subprocess.run(['cc','-O3','-ffast-math','-shared','-fPIC',src,'-o',so],check=True)
        _lib=ctypes.CDLL(so)
    return _lib
def weld(t):
    """Corners of an STL that lie on one point become one."""
    q=np.round(t.reshape(-1,3)*2e5).astype(np.int64);k=q[:,0]*73856093^q[:,1]*19349663^q[:,2]*83492791
    _,i,j=np.unique(k,return_index=True,return_inverse=True);v=t.reshape(-1,3)[i];f=j.reshape(-1,3);ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);return v.astype(np.float32),f[ok].astype(np.int32)
def scan(n):
    n=n.split('~')[0]
    p=RAW+n+'.stl';p=p if os.path.exists(p) else RAW+'citizens/'+n+'.stl'
    t=np.fromfile(p,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),offset=84)['v'].astype(np.float64)
    v,f=weld(t);v=v@np.array(F.axes.get(n,[[1,0,0],[0,0,1],[0,-1,0]]),float).T;lo,hi=v.min(0),v.max(0)
    return ((v-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])*(F.heights.get(n,2.)/(hi[1]-lo[1]))).astype(np.float32),f
def normals(v,f):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros((len(v),3))
    for k in range(3):N+=np.stack([np.bincount(f[:,k],n[:,j],len(v)) for j in range(3)],1)
    return (N/np.linalg.norm(N,axis=1)[:,None].clip(1e-12)).astype(np.float32)
def shoot(v,f,view,H=900,colour=None,n=None,grid=0,wide=1.,sun=(-.55,.62,.56),raw=False):
    yaw,x,y,half,pitch=view;a,b=math.radians(yaw),math.radians(pitch);r=np.array([math.cos(a),0,-math.sin(a)]);d=np.array([math.sin(a)*math.cos(b),math.sin(b),math.cos(a)*math.cos(b)]);u=np.cross(d,r)
    k=H/(2*half);W=round(H*wide);P=np.column_stack([(v@r-x)*k+W/2,H/2-(v@u-y)*k,v@d]).astype(np.float32);n=normals(v,f) if n is None else n
    N=np.column_stack([n@r,n@u,n@d]).astype(np.float32);A=np.column_stack([N,np.ones((len(v),3)) if colour is None else colour]).astype(np.float32).copy(order='C')
    z=np.full((H,W),-1e9,np.float32);o=np.zeros((H,W,6),np.float32);tri=np.full((H,W),-1,np.int32);fp=lambda q,t:q.ctypes.data_as(ctypes.POINTER(t));f=np.ascontiguousarray(f,np.int32);P=np.ascontiguousarray(P)
    lib().raster(fp(P,ctypes.c_float),fp(f,ctypes.c_int),len(f),fp(A,ctypes.c_float),6,W,H,fp(z,ctypes.c_float),fp(o,ctypes.c_float),fp(tri,ctypes.c_int))
    hit=z>-1e8
    if raw:return hit,z,o,tri
    zz=np.where(hit,z,np.nanmin(np.where(hit,z,np.nan)) if hit.any() else 0);ao=np.ones((H,W))
    for s,w in((half*.006,.35),(half*.02,.35),(half*.06,.30)):ao-=w*np.clip((gaussian_filter(zz,s*k)-zz)/s*.55,0,1)
    l=np.array(sun)/np.linalg.norm(sun);q=o[...,:3];q=q/np.linalg.norm(q,axis=-1,keepdims=True).clip(1e-6);lam=np.clip(q@l,0,1);sky=.5+.5*q[...,1]
    im=np.where(hit[...,None],(o[...,3:]*(lam[...,None]*np.array([.80,.77,.72])*(.35+.65*ao[...,None])+ao[...,None]*(.16+.16*sky[...,None])*np.array([.93,1.,1.12]))).clip(0,1)**(1/2.2)*255,38).astype(np.uint8);im=Image.fromarray(im)
    if grid:
        g=ImageDraw.Draw(im,'RGBA');font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',13);dec=max(0,-math.floor(math.log10(grid)+1e-9))+(1 if grid*10**max(0,-math.floor(math.log10(grid)))%1>1e-6 else 0)
        X=math.ceil((x-half*wide)/grid)*grid
        while X<x+half*wide:c=(X-x)*k+W/2;g.line([c,0,c,H],fill=(255,210,60,80));g.text((c+2,H-15),f'{X:.{dec}f}',fill=(255,230,110),font=font);X+=grid
        Y=math.ceil((y-half)/grid)*grid
        while Y<y+half:c=H/2-(Y-y)*k;g.line([0,c,W,c],fill=(70,210,255,80));g.text((2,c-14),f'{Y:.{dec}f}',fill=(130,235,255),font=font);Y+=grid
    return im
def sheet(ims,cols,path):
    rows=[ims[i:i+cols] for i in range(0,len(ims),cols)];W=max(sum(i.width+4 for i in r) for r in rows);H=sum(max(i.height for i in r)+4 for r in rows);s=Image.new('RGB',(W,H));y=0
    for r in rows:
        x=0
        for i in r:s.paste(i,(x,y));x+=i.width+4
        y+=max(i.height for i in r)+4
    s.save(path,quality=90)
def view(s):
    p=s.split(':');x,y,h=map(float,p[1].split(','));return (float(p[0]),x,y,h,float(p[2]) if len(p)>2 else 0.)
if __name__=='__main__':
    a=sys.argv[1:];opt=lambda k,d:(lambda i:(a.pop(i+1),a.pop(i))[0] if i>=0 else d)(a.index(k) if k in a else -1)
    grid=float(opt('--grid',0));H=int(opt('--size',900));cols=int(opt('--cols',4));wide=float(opt('--wide',1));out,m=a[:2];col=None
    if m.endswith('.npz'):
        z=np.load(m);v,f=z['v'],z['f'] if 'f' in z else z['loop'];col=z['c'] if 'c' in z else None
    else:v,f=scan(m)
    n=normals(v,f);sheet([shoot(v,f,view(s),H,col,n,grid,wide) for s in a[2:]],cols,out)
