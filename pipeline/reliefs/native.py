"""Builds native.cpp once and offers its functions to numpy."""
import ctypes as C,hashlib,os,subprocess,numpy as np
here=os.path.dirname(os.path.abspath(__file__))
WORK=os.environ.get('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/reliefs')
def _load():
    src=here+'/native.cpp';code=open(src,'rb').read();so=f'{WORK}/native-{hashlib.sha1(code).hexdigest()[:10]}.so';os.makedirs(WORK,exist_ok=True)
    if not os.path.exists(so):
        tmp=so+f'.{os.getpid()}';subprocess.run(['clang++','-O3','-march=native','-ffast-math','-std=c++17','-shared','-fPIC','-o',tmp,src],check=True);os.replace(tmp,so)
    return C.CDLL(so)
_l=_load();fp=C.POINTER(C.c_float);ip=C.POINTER(C.c_int32);lp=C.POINTER(C.c_long)
F=lambda a:np.ascontiguousarray(a,np.float32);I=lambda a:np.ascontiguousarray(a,np.int32);L=lambda a:np.ascontiguousarray(a,np.int64)
f=lambda a:a.ctypes.data_as(fp);i=lambda a:a.ctypes.data_as(ip);l=lambda a:a.ctypes.data_as(lp)
def raster(v,t,W,H,cull=True,ceil=None,gap=0.):
    """Depth (-9 where empty), triangle and two weights at every pixel."""
    v,t=F(v),I(t);z=np.full((H,W),-9,np.float32);n=np.full((H,W),-1,np.int32);a=np.zeros((H,W),np.float32);b=a.copy();ce=None if ceil is None else F(ceil)
    _l.raster(f(v),i(t),C.c_long(len(t)),W,H,int(cull),None if ce is None else f(ce),C.c_float(gap),f(z),i(n),f(a),f(b));return z,n,a,b
def body_field(v,t,h=.008,band=5,pad=.05):
    v,t=F(v),I(t);lo=v.min(0)-pad;n=np.ceil((v.max(0)+pad-lo)/h).astype(int)+1;out=np.empty(n[::-1],np.float32);o=F(lo)
    _l.body_field(f(v),i(t),C.c_long(len(t)),f(o),C.c_float(h),int(n[0]),int(n[1]),int(n[2]),band,f(out));return dict(d=out,o=o,h=h,n=I(n))
def cloth(p,inv,lead,pair,rest,give,group,tether,reach,force,field,skin=.004,friction=.5,floor=0.,steps=300,dt=1/300,passes=8,drag=.985,selfd=0.,every=4,memory=None):
    M=None if memory is None else F(np.broadcast_to(np.asarray(memory,float).ravel() if np.ndim(memory) else memory,(len(p),)));p=F(p).copy();a=[F(inv),F(lead),I(pair),F(rest),F(give),L(group),I(tether),F(reach),F(force)]
    _l.cloth(f(p),f(a[0]),f(a[1]),C.c_long(len(p)),i(a[2]),f(a[3]),f(a[4]),l(a[5]),len(group)-1,i(a[6]),f(a[7]),f(a[8]),f(field['d']),f(field['o']),C.c_float(field['h']),i(field['n']),
        C.c_float(skin),C.c_float(friction),C.c_float(floor),steps,C.c_float(dt),passes,C.c_float(drag),C.c_float(selfd),every,None if memory is None else f(M));return p
def body_field_open(v,t,like):
    """Unsigned distance to a sheet, on the grid of another field."""
    v,t=F(v),I(t);out=np.empty_like(like['d']);n=like['n']
    _l.sheet_field(f(v),i(t),C.c_long(len(t)),f(like['o']),C.c_float(like['h']),int(n[0]),int(n[1]),int(n[2]),2,f(out));return out
def stone(low,under,top,step,px,back,dz):
    low,under,top=F(low),F(under),F(top);H,W=low.shape;_l.stone.restype=C.c_long;_l.stone_faces.restype=C.c_long
    n=_l.stone(f(low),f(under),f(top),W,H,step,C.c_float(px),C.c_float(back),C.c_float(dz));m=_l.stone_faces();v=np.empty((n,3),np.float32);t=np.empty((m,3),np.int32);_l.stone_take(f(v),i(t));return v,t
def simplify(v,t,goal,most=1e9,care=None):
    """Closest shape with about goal triangles; care: weight of each point."""
    v,t=F(v).copy(),I(t).copy();_l.simplify.restype=C.c_long;w=None if care is None else F(care);n=_l.simplify(f(v),C.c_long(len(v)),i(t),C.c_long(len(t)),C.c_long(goal),C.c_double(most),None if w is None else f(w));t=t[:n];u,k=np.unique(t,return_inverse=True);return v[u],k.reshape(-1,3).astype(np.int32)
def open_sky(z,px,dirs=12,steps=11,grow=1.62):
    z=F(z);o=np.empty_like(z);_l.open_sky(f(z),z.shape[1],z.shape[0],C.c_float(px),dirs,steps,C.c_float(grow),f(o));return o
