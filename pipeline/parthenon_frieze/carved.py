"""Block V of the east side, carved anew as a whole and handed over as one file: z heights in metres (row 0 on top), part numbers
into parts (-1 is ground), ppm points a metre; and where they are ready albedo (sRGB, 0..1 or bytes), eyes, brows, lips and the
mouldings (frame). Slope and shade are made here, from the heights. The file is read as plain numbers. PARTHENON_V=FILE, or the first of PLACES that is there."""
import os,json
import numpy as np
import block as K,carve as C,native as N
R='/Volumes/Loadstar/Code/athens-work/reports/parthenon-east/'
PLACES=[R+'carved/v-carved.npz',R+'v-parts.npz']
KIND=dict(horse='skin',mane='head',face='head',hair='head',beard='head',wood='wood',metal='bronze',bronze='bronze',gold='gold',skin='skin',hand='skin',foot='skin')
def where():
    """the first file with everybody in it: a trial state with some of the ten figures is passed over, and said so"""
    want=np.load(PLACES[-1],allow_pickle=False)['part'][::10,::10]>=0
    for p in [os.environ.get('PARTHENON_V','')]+PLACES:
        if not p or not os.path.exists(p):continue
        try:d=np.load(p,allow_pickle=False);have=fit(d['part'],102,442,True)>=0
        except Exception as e:print('passed over, cannot be read:',p,e,flush=True);continue
        part=[(have&m).sum()/max(1,m.sum()) for m in np.array_split(np.arange(442),10) for m in [want&np.isin(np.arange(442),m)[None]]]
        if min(part)>.45:return p
        print('passed over, not all are there yet:',p,' '.join('%.2f'%v for v in part),flush=True)
def fit(a,H,W,near=False):
    """to the grid of the block, whatever grid it was carved on"""
    if a.shape[:2]==(H,W):return a
    i=np.clip(((np.arange(H)+.5)/H*a.shape[0]),0,a.shape[0]-1).astype(int);j=np.clip(((np.arange(W)+.5)/W*a.shape[1]),0,a.shape[1]-1).astype(int)
    if near:return a[i][:,j]
    from scipy.ndimage import map_coordinates
    y,x=np.meshgrid((np.arange(H)+.5)/H*a.shape[0]-.5,(np.arange(W)+.5)/W*a.shape[1]-.5,indexing='ij');f=lambda b:map_coordinates(b.astype(np.float32),[y,x],order=1,mode='nearest');return f(a) if a.ndim==2 else np.dstack([f(a[...,k]) for k in range(a.shape[2])])
def recipe(s):whole(s,where())
def whole(s,f):
    """One file is the whole block: heights, areas and, where they are ready, colours."""
    d=np.load(f,allow_pickle=False);H,W=s.z.shape;print('from',f,sorted(d.files),flush=True);z=fit(d['z'],H,W).astype(np.float32)
    if abs(d['z'].shape[1]/d['z'].shape[0]-W/H)>.02:raise SystemExit(f"{f} has the shape {d['z'].shape}, not {s.w} by {s.h} m")
    if not np.isfinite(z).all() or not .02<z.max()<.075:raise SystemExit(f'{f}: heights out of bounds, {np.nanmin(z)} to {np.nanmax(z)} m')
    lab=fit(d['part'],H,W,True).astype(np.int32);names=json.loads(str(d['parts']))
    s.z=np.maximum(z,-.008);s.mats=[];n=[s.mat(kind=KIND.get(q.get('kind'),'cloth1'),scale=.5,c='marble') for q in names];s.id=np.where(lab>=0,np.array(n+[-1])[np.clip(lab,-1,len(n)-1)],-1).astype(np.int16);s.part=lab;s.names=names;s.asis=True;s.painter=dress
    s.given={k:fit(np.asarray(d[k]),H,W) for k in('albedo','eye','iris','brow','lip','hem','frame') if k in d.files}
    if 'frame' in s.given:s.id[(s.given['frame']>0)&(lab<0)]=s.mat(kind='frame',scale=.5,c='marble')
def dress(s):
    import paint
    g=s.given;s.frame=g['frame']>0 if 'frame' in g else np.zeros(s.z.shape,bool);K.deeper(s,s.part);s.n=C.normals(s)
    if 'albedo' in g:a=g['albedo'].astype(np.float32);a=a/(255 if a.max()>1.5 else 1)
    else:a=paint.painted(s.z,s.part,s.names,g,s.frame,s.ppm)
    s.col=paint.beards(C.lin(np.clip(a,0,1)),s.z,s.part,s.names,g,s.ppm,'albedo' in g);return K.inked(s)
K.block('pf-e5',4.42,ppm=1000)(recipe)
def west(f):
    def make(s):s.west=True;whole(s,f)
    return make
WEST=[os.environ.get('PARTHENON_W2',''),R+'carved/w2-carved.npz']
for f in WEST:
    if f and os.path.exists(f):K.block('pf-w2',1.72,ppm=1000)(west(f));break
