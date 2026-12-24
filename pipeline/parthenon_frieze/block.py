"""Blocks of the Parthenon frieze: 1.02 m high, cut about 6 cm deep at the top and 3 cm at the foot (A. H. Smith,
Catalogue of Sculpture I, 1892, 146), so that heads stand out over the steep view from the floor.
Bodies, cloth, heads and the chisel come from pipeline/reliefs, whose modules are used as they are; here is only what this
frieze has of its own: the level of the heads, the front plane that nobody breaks through, and paint that is a generation old
and stood under a roof. RELIEFS_WORK=... python3.11 block.py --look NAME...   quick pictures;   NAME...   carves for the
browser;   --atlas   the common picture for the distance."""
import os,sys,time,json
here=os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('RELIEFS_WORK','/Volumes/Loadstar/Code/athens-work/tmp/parthenon/work')
sys.path.insert(1,os.path.join(here,'../reliefs'));sys.path.append(os.path.join(here,'../statues'))   # the statues have a dress.py of their own: the reliefs' comes first
import numpy as np
import carve as C,troupe as T,people as P,shapes as S,native as N,body as B,dress as D,cast
from cast import who
V=T.V;things=T.things;HIGH=1.02;FOOT=.020;LEVEL=.985   # height of the block, the ledge they stand on, the level of the heads
STONE='marble'

class Block(C.Slab):
    """The ground is part of the block and blue; whoever stands farther forward is cut over the others."""
    size=property(lambda s:1.15);west=False
    def kind_free(s):return np.zeros(s.z.shape,bool)   # contours are carved as they are, never cut back by the workshop: on a rounded edge its undercut took hold here and there and left the walls crumpled
BLOCKS={}
# The wall is 21.184 m from corner to corner (friezeSeat). Block V is as long as the stone, 4.42 m; the others, estimated from
# photographs, came to 17.35 m, so their spaces are drawn together by 3.4 in a hundred. The figures keep their shape.
CLOSE=(21.184-4.42)/17.35
def block(name,w,seed=1,ppm=760):
    def keep(g):
        def make(k=1.):
            c=1. if name in('pf-e5','pf-w2') else CLOSE;s=Block(round(w*c,3),HIGH,ppm*k,.055,seed,'blue');s.floor,s.cap,s.wall,s.close=FOOT,HIGH,0,c
            s.lay(np.where(s.y<FOOT,.030,-1).astype(np.float32),'frame',c=STONE);g(s)
            if not getattr(s,'asis',0):crumbs(s);plane(s)
            return s
        BLOCKS[name]=make;return g   # a later recipe of the same name takes the place of the earlier one
    return keep
def plane(s,low=.040,top=.054,soft=.008):
    """The old face of the block: what stood nearest to the carver ends in one plane, farther from the ground at the top.
    Measured on the scan of block V of the east side: 4.1 cm at the foot, 5.0 at half height, 5.3 at the heads."""
    lim=low+(top-low)*np.clip(s.y/HIGH,0,1);s.z=np.where(s.id>=0,lim-soft*np.logaddexp(0,(lim-s.z)/soft)+soft*np.log(2)*0,s.z).astype(np.float32)
def crumbs(s,least=1.5e-3):
    """Curls and corners of cloth that hang on nothing fall off."""
    from scipy.ndimage import label
    l,n=label(s.id>=0);c=np.bincount(l.ravel());k=(c<least*s.ppm**2)[l]&(l>0);s.id[k]=-1;s.z[k]=0
def crown(parts):
    """How high the skull reaches, without hat or basket."""
    return max(float(p['v'][:,1].max()) for p in parts if p['mat']=='head')
def put(s,what,x,level=LEVEL,yaw=0,z=.010,paint=None,y=FOOT,scale=None,**k):
    """what stands at x with its crown at this level."""
    q=who(what) if isinstance(what,str) else what;scale=scale or (level-y)/crown(q)
    s.put(q,(x*s.close,y),scale,yaw,z,paint=paint or ink(),**{**dict(depth=.17,detail=.50,lean=.012,blur=.05),**k});return scale
def on(name,*more):
    """A figure with its seat."""
    return who(name)+[q for g in more for q in things(g)]
def ink(cloth=None,line='red',hair='hair',over=None,band=None,skin='woman',**k):
    """Dress white or dyed, a coloured border, hair, eyes and lips; men a little browner than women. The blue ground and the
    blue in the folds are measured (Verri et al. 2023); which garment had which colour is conjectural."""
    a=dict(c=cloth or 'cream',border=line,line=line,bw=.026);b=dict(c=over or cloth or 'cream',border=line,line=line,bw=.026)   # a plain woven stripe: ruled dashes looked laid on
    p=dict(k);p['cloth1'],p['cloth2']=a,b;p['skin']=dict(c=skin);p['head']=dict(c=skin,hair=hair,**({'band':band} if band else {}))
    p.setdefault('linen',dict(c=cloth or 'cream'));p.setdefault('locks',dict(c=hair));p.setdefault('bronze',dict(c='gold'));p.setdefault('wood',dict(c='cream'));p.setdefault('stone',dict(c='marble'));p.setdefault('crag',dict(c='marble'));p.setdefault('cushion',dict(c='madder'));p.setdefault('leather',dict(c='brown'));return p
# Fillet on top and ledge below, millimetres from the edge, as on block V: the same moulding runs through all nine blocks.
TOP=[40]*9+[37.4,32.6]+[30]*7+[29.4,27.7,24.4];LOW=[38.5]*14+[38.2,37.3,35.7,33.4,30.2]
def moulding(s):
    rows=np.arange(s.H)/s.ppm*1e3;d=rows[:,None];up=np.where(d<21,np.interp(d,np.arange(21),TOP),0)*1e-3;e=(s.H-1-np.arange(s.H))[:,None]/s.ppm*1e3;low=np.where(e<20,np.interp(e,np.arange(19),LOW),0)*1e-3;m=np.maximum(up,low)
    s.frame=np.broadcast_to(m>0,s.z.shape)&((s.id<0)|(s.id==0)|(m>=s.z));s.z=np.where(s.frame,m,np.where(s.id==0,0,s.z)).astype(np.float32);s.id[(s.id==0)&~s.frame]=-1;s.id[s.frame]=0   # the first material is the ledge
def elsewhere(s,n):
    """Is there a file with the gods of this block? PARTHENON_IV=FILE and PARTHENON_VI=FILE come first."""
    for f in(os.environ.get('PARTHENON_'+n.upper(),''),f'/Volumes/Loadstar/Code/athens-work/reports/parthenon-east/carved/{n}-carved.npz'):
        if f and os.path.exists(f):s.carved_file=f;return True
def set_in(s,f):
    """Figures carved elsewhere take their place in the block: file f holds the metres `span` of it. The ground runs through."""
    import carved
    d=np.load(f,allow_pickle=False);a,b=[round(float(v)*s.ppm) for v in d['span']];b=min(b,s.W);H,W=s.H,b-a;c=np.s_[:,a:b];z=carved.fit(d['z'],H,W).astype(np.float32);part=carved.fit(d['part'],H,W,True).astype(np.int32);fr=carved.fit(d['frame'],H,W,True)>0
    if not np.isfinite(z).all() or not .02<z.max()<.075 or abs(d['z'].shape[1]/d['z'].shape[0]-W/H)>.02:raise SystemExit(f'{f}: heights or shape out of bounds')
    left=(s.id[c]>0).mean(0).max()
    if left>.02:print('a figure of ours reaches into the span: %.0f of 100 of a column'%(left*100))
    g=(part<0)&~fr;flat=z[g].std()<8e-4;wave=np.where(s.id[c]<0,s.z[c],0);z=np.where(fr,z,z+(np.where(g,wave,C._blur(wave,.012*s.ppm,2)) if flat else 0))   # a ground left flat gets the marks and the unevenness of the block round it
    if not flat:   # two dressed grounds meet over six centimetres
        x=np.arange(s.W);e=np.clip(np.minimum(abs(x-a),abs(x-b))/(.06*s.ppm),0,1);e=e*e*(3-2*e);s.z=np.where(s.id<0,s.z*np.where((x<a)|(x>=b),e,1)[None],s.z).astype(np.float32)
    names=json.loads(str(d['parts']));k=np.array([s.mat(kind=carved.KIND.get(q.get('kind'),'cloth1'),scale=.5,c='marble',inset=1) for q in names]+[-1]);s.z[c]=z;s.id[c]=np.where(fr,0,k[np.clip(part,-1,len(names)-1)]).astype(s.id.dtype);s.frame[c]=fr
    s.inset=(c,part,names,{q:carved.fit(d[q],H,W).astype(np.float32)/255 for q in('eye','iris','brow','lip') if q in d.files});print('set in:',f,'metres %.2f to %.2f'%(a/s.ppm,b/s.ppm),flush=True)
def deeper(s,part):
    """The forms turn as they do on the original, measured on the scan of block V: three centimetres of climb from the contour, not five millimetres."""
    from deepen import deepen
    s.z=deepen(s.z,part,s.ppm,keep=s.frame.astype(np.float32)).astype(np.float32)
def place_light(s,much=1.):
    """The light of the place, thrown up by floor and steps, laid over the paint from the true heights: deep folds and the ground behind an
    edge lie in shade, whatever leans to the light is bright. East in the morning from the left, west in the afternoon from the right.
    The engine shades by itself too: our own layer is cut to four tenths."""
    from porchlight import porch_light,_light
    side=22. if s.west else 158.;L,free=porch_light(s.z,s.ppm,light=lambda a,b:_light(a,b,side));s.col=np.clip(s.col*(1.1*L**much)[...,None],0,1).astype(np.float32);s.ao=np.clip(1-(1-free)*.4,0,1).astype(np.float32);print('light of the place: %.2f %.2f %.2f'%tuple(np.quantile(L,[.02,.5,.98])),flush=True)
def finish(s):
    import paint
    if hasattr(s,'painter'):return s.painter(s)
    C.crisp(s);C.one_stone(s);moulding(s)
    if hasattr(s,'carved_file'):set_in(s,s.carved_file)
    part,P,extra=paint.parts(s)
    if hasattr(s,'inset'):
        c,q,names,x=s.inset;part[c]=np.where(q>=0,q+len(P),-1);P=P+names
        for k in extra:
            if k in x:extra[k][c]=x[k]
    deeper(s,part);s.n=C.normals(s)
    s.col=paint.beards(C.lin(paint.painted(s.z,part,P,extra,s.frame,s.ppm,s.seed)),s.z,part,P,extra,s.ppm);return inked(s)
BLUE=0x7b8f9d   # the ground of all blocks in the middle, whoever painted them, before the light of the place is laid over it
def inked(s):
    g=s.id<0;s.col[g]*=C.hexc(BLUE)/np.median(s.col[g],0);s.sel=np.where(g,1/3,0).astype(np.float32);s.inks=dict(ground=np.median(s.col[g],0),cloth1=C.hexc(0xefe8d8),cloth2=C.hexc(0xd3a94e));place_light(s);return s
def even(s,m):
    """The ground is thinned to long triangles. Where one ends under the edge of a figure it had borrowed that figure's colour,
    shade or slope, and drew a pale wedge across the blue. The ground gets corners of its own, painted from the ground beside them."""
    from scipy.ndimage import binary_erosion,distance_transform_edt
    v,t=m['v'],m['t'];c=v[t];e=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]);up=e[:,2]>.8*np.linalg.norm(e,axis=1);g=(abs(c[...,2])<.004).all(1)&up
    # A low hem lies as flat as the ground: a triangle is ground only where most of it lies over the ground.
    over=sum((s.id[np.clip(np.round(s.H-1-q[:,1]*s.ppm).astype(int),0,s.H-1),np.clip(np.round(q[:,0]*s.ppm).astype(int),0,s.W-1)]<0).astype(int) for q in [c.mean(1)]+[(c.mean(1)+c[:,i])/2 for i in range(3)]);g&=over>=3
    if not g.any():return m
    r=max(1,int(.004*s.ppm));q=np.hypot(*np.mgrid[-r:r+1,-r:r+1])<=r;free=binary_erosion((s.id<0)&(abs(s.z)<.003),q,border_value=1);far=distance_transform_edt(~free,return_distances=False,return_indices=True)
    k,back=np.unique(t[g],return_inverse=True);ix=np.clip(np.round(v[k,0]*s.ppm).astype(int),0,s.W-1);iy=np.clip(np.round(s.H-1-v[k,1]*s.ppm).astype(int),0,s.H-1);fy,fx=far[0][iy,ix],far[1][iy,ix]
    tri=t.copy();tri[g]=len(v)+back.reshape(-1,3);new=dict(v=v[k],n=np.tile(np.array([0,0,1.],m['n'].dtype),(len(k),1)),uv=np.column_stack([(fx+.5)/s.W,1-(fy+.5)/s.H]),own=np.zeros(len(k),np.float32),ao=np.maximum(m['ao'][k],.88))
    o={a:np.concatenate([m[a],new[a]]).astype(m[a].dtype) for a in new};used,idx=np.unique(tri,return_inverse=True)
    return {**{a:b[used] for a,b in o.items()},'t':idx.reshape(-1,3).astype(t.dtype)}

# Points of the picture of the slope and of the colour; triangles near and beyond 25 m. A millimetre of stone to each point of the slope on
# the blocks with the gods. All nine: about 30 MB on the card.
FINE={'pf-e4':((3328,1024),(2304,704),76000,9500),'pf-e5':((4416,1024),(3456,800),120000,12000),'pf-e6':((4288,1024),(2944,704),90000,12000),'pf-w2':((1728,1024),(1344,800),50000,6500)}
def write(s,n,out):
    """The packer of the workshop, with a picture of the slope that is finer than the colour. The slope of the fine blocks is kept in UASTC:
    the smaller form (ETC1S) left a net of dots four millimetres wide on smooth marble."""
    import pack
    from PIL import Image
    if n in FINE:slope,colour,near,middle=FINE[n]
    else:w=int(round(s.w*560/64)*64);slope,colour,near,middle=(w,576),(int(w*.72)//32*32,416),int(9000*s.w),int(2600*s.w)
    encode,ktx,sizes=pack.encode,pack.ktx,pack.SIZES
    def two(s,w,h):return encode(s,w,h) if (w,h)==(pack.TILE,)*2 else (encode(s,*colour)[0],encode(s,*slope)[1])
    def press(img,path,linear,extra,tmp):   # basisu starts at ordinary speed: macOS holds the children of a hidden program back
        import subprocess
        if os.environ.get('KEEP_PICTURES') and os.path.exists(path):return   # only the shape has changed
        p=os.path.join(tmp,'t.png');Image.fromarray(img).save(p);fine=['-uastc','-uastc_level','0'] if linear and n in FINE else extra
        subprocess.run(['taskpolicy','-a','basisu',p,'-ktx2','-mipmap','-mip_smallest','8','-output_file',path,'-no_multithreading',*(['-linear','-mip_linear'] if linear else ['-mip_srgb']),*fine],check=True,stdout=subprocess.DEVNULL)
    s.one=True   # painted as thin glazes here: the page does not wear the paint a second time
    M=C.mesh(s,near=near,middle=middle,grid=.0024 if n in FINE else .0021);pack.encode,pack.ktx,pack.SIZES=two,press,[slope]
    try:pack.save(s,[even(s,m) for m in M],n,out,texels=9e9)
    finally:pack.encode,pack.ktx,pack.SIZES=encode,ktx,sizes
    print('on the card %.1f MB'%(1.333e-6*(slope[0]*slope[1]+colour[0]*colour[1])))
    if n=='pf-e5':   # the backing behind the blocks takes the blue of block V
        import re
        p=os.path.join(here,'../../src/arch/parthenon-frieze.js');t=open(p,encoding='utf-8').read();g=(C.srgb(s.inks['ground'])*255).round().astype(int);open(p,'w',encoding='utf-8').write(re.sub(r'export const GROUND = 0x[0-9a-f]{6}','export const GROUND = 0x%02x%02x%02x'%tuple(g),t,count=1))
if __name__=='__main__':
    from PIL import Image
    sys.modules['block']=sys.modules['__main__']
    import east,carved   # noqa: the recipes enter themselves; the carved block V takes the place of the older one
    a=sys.argv[1:];out=os.path.join(here,'../../assets/reliefs')
    if a and a[0]=='--atlas':
        import pack;pack.atlas([n for n in BLOCKS if os.path.exists(f'{N.WORK}/tile-{n}.npz')],out,sheet='parthenon')
    else:
        quick=bool(a) and a[0]=='--look';names=(a[1:] if quick else a) or list(BLOCKS);bad=0
        for n in names:
            t=time.time()
            try:
                s=finish(BLOCKS[n](.62 if quick and n!='pf-e5' else 1.));Image.fromarray(C.look(s)).save(f'{N.WORK}/look-{n}.png')
                if not quick:write(s,n,out)
                print(n,s.W,s.H,'%.0f s'%(time.time()-t),flush=True)
            except Exception:
                import traceback;bad=1;print('FAIL',n,traceback.format_exc()[-1800:],flush=True)
        sys.exit(bad)
