"""One paint for all blocks of the east side. The areas (skin, hair, cloth, wood, bronze, eyes, lips, hems) go to the painter,
relief_finish.integrate: thin glazes over marble, a second pigment in the hollows, bare ridges, a grey blue ground.
Traces of blue, purple and white are attested on the Parthenon (Verri and others, Antiquity 97, 2023, cited after a brief, not read by us);
which garment had which colour is conjectural."""
import json
import numpy as np
from scipy.ndimage import distance_transform_edt as edt,label,binary_dilation
import carve as C,relief_finish as RF
from carve import step
KIND=dict(cloth1='cloth1',cloth2='cloth2',skin='skin',wood='wood',cushion='cushion',bronze='bronze',gold='gold',locks='hair',plume='hair',wing='wing',leather='leather',linen='cloth1',leaf='leaf',stone='bare',crag='crag')
QUIET={'madder':0x8a4a4c,'rose':0xb27a68,'red':0x9a4a34,'blue':0x4c6a92,'deep':0x3a5580,'green':0x64805f,'yellow':0xc09a50,'ochre':0xa9773c,'purple':0x755064,'white':0xf1e9da,'cream':0xe6d7b8,'woman':0xe2bd98,'man':0xaa7048,'cushion':0x9a4a34}
GROUND=dict(colour=0x50657d,strength=.76)
def parts(s):
    """Label picture, list of areas (kind, colour) and the drawn things (eye, iris, brow, lip) as pictures of 0..1."""
    P=[];out=np.full(s.id.shape,-1,np.int16);ix={};extra={n:np.zeros(s.id.shape,np.float32) for n in('eye','iris','brow','lip')}
    def part(kind,colour):
        q=dict(kind=kind,colour=str(colour));j=json.dumps(q)
        if j not in ix:ix[j]=len(P);P.append(q)
        return ix[j]
    for i,m in enumerate(s.mats):
        k=s.id==i
        if not k.any() or m['kind'] in('frame','ground') or m.get('inset'):continue
        kd=m['kind'];c=m.get('c')
        if kd=='head':
            p=s.uv[k];hair,e,ir,br,li=C.face_parts(m,p);n=np.full(len(p),part('face',c or 'woman'));n[hair>.5]=part('hair',m.get('hair','hair'))
            if m.get('band'):n[abs(p[:,1]-(.235+.34*(p[:,2]-.1)))<.034]=part('cloth2',m['band'])
            out[k]=n
            for a,v in(('eye',e),('iris',ir),('brow',br*(1-hair)),('lip',li*(1-hair*.6))):extra[a][k]=v
        else:out[k]=part(KIND.get(kd,'cloth2' if kd.startswith('cloth') or 'veil' in kd or 'mantle' in kd else 'wood'),c or dict(cushion='madder',bronze='bronze',gold='gold',wood='wood',skin='woman').get(kd,'cream'))
    return out,P,extra
def colour_of(q):
    c=str(q.get('colour',q.get('color','cream')));c=QUIET.get(c,c)
    if isinstance(c,int) or c in RF.PIGMENT:return c
    return int(c) if c.isdigit() else int(C.INK.get(c,0xe6d7b8))
def painted(z,part,P,extra,frame,ppm,seed=438):
    """Colour (sRGB, 0..1) on the finished stone z; the painter does not cut it any more."""
    lab=part.astype(np.int32).copy();pal={};rng=np.random.default_rng(seed);n=len(P)
    for i,q in enumerate(P):
        kd=dict(wreath='leaf',wings='wing').get(q['kind'],q['kind']);kd='scales' if q.get('area')=='scales' else kd;c=colour_of(q);name=q.get('colour')
        if isinstance(c,int) and kd in('cloth1','cloth2','cushion'):v=(np.array([c>>16&255,c>>8&255,c&255])*rng.uniform(.955,1.045,3)).clip(0,255).astype(int);c=int(v[0]<<16|v[1]<<8|v[2])
        pal[i]=dict(kind=kd,colour=c,**(dict(hem=RF.HEM.get(name,'red'),strength=.24 if name in('white','cream') else .50) if kd in('cloth1','cloth2') else {}))
    pal[-1]=dict(GROUND);pal[n]=dict(kind='frame',colour='marble');lab[frame]=n
    for j,(e,kd,c,t) in enumerate((('eye','eye','white',.42),('lip','lips','red',.46),('brow','brow','dark',.42),('iris','iris','dark',.78)),1):
        if e not in extra or not np.any(extra[e]):continue
        w=extra[e].astype(np.float32);w=w/255 if w.max()>1.5 else w;m=(w>.5)&(lab>=0)&(lab<n);l,_=label(m);k=np.bincount(l.ravel());k[0]=0;m=k[l]>=3*(ppm/1000)**2;lab[m]=n+j;pal[n+j]=dict(kind=kd,colour=c,strength=t)
    ball=RF.ball;RF.ball=lambda z,*a,**k:z
    try:r=RF.integrate(z,lab,pal,ppm,seed=seed,setting=dict(rub=.45,dirt=.55))
    finally:RF.ball=ball
    L=r['labels'];A=r['albedo'];bad=(frame&(L!=n))|(~frame&(L==n))
    for w in(frame,~frame):   # ledge and fillet keep their own colour right up to their edge
        m=binary_dilation(bad,iterations=4)&w
        if m.any() and (w&~m).any():i=edt(~(w&~m),return_distances=False,return_indices=True);A[m]=A[i[0][m],i[1][m]]
    return np.clip(A,0,1).astype(np.float32)
def beards(col,z,part,P,extra,ppm,redraw=False):
    """The faces are read from twelve metres below: beards of dark men in warm brown-grey with light locks, or beard, cheek and shade run together
    into one dark patch. Hair below the eye of a man's face is his beard. redraw: eyes and brows are drawn a little stronger, too. col: linear light."""
    from scipy.ndimage import gaussian_filter,find_objects
    kind=np.array([q['kind'] for q in P]+['']);man=np.array([str(q.get('colour'))=='man' and q['kind'] in('face','head') for q in P]+[False]);face=man[part];hair=np.isin(part,np.flatnonzero(np.isin(kind,('hair','beard'))));mm=ppm/1000;H,W=z.shape
    if 'eye' not in extra or not np.any(extra['eye']):return col
    e=np.asarray(extra['eye'],np.float32);e=e/255 if e.max()>1.5 else e;l,n=label(binary_dilation(e>.4,iterations=max(1,int(4*mm))));m=np.zeros(z.shape,np.float32)
    for q in find_objects(l):
        r,c=int((q[0].start+q[0].stop)/2),int((q[1].start+q[1].stop)/2);b=np.s_[max(0,r+int(6*mm)):min(H,r+int(120*mm)),max(0,c-int(62*mm)):min(W,c+int(62*mm))];o=np.s_[max(0,r-int(20*mm)):min(H,r+int(20*mm)),max(0,c-int(20*mm)):min(W,c+int(20*mm))]
        if face[o].mean()>.12:m[b]=np.maximum(m[b],hair[b])
    if m.any():
        m=gaussian_filter(m,1.6*mm)*hair;k=np.clip((z-gaussian_filter(z,2.6*mm))/.0007,-1,1);t=C.hexc(0xa98660)*(1+.55*k)[...,None];w=(m*.62*(col.mean(-1)<.24))[...,None];col=col*(1-w)+t*w
    if redraw:
        for a,c,t in(('eye',0xf2ece0,.30),('brow',0x2a1a10,.34),('iris',0x1a100a,.45)):
            if a in extra:v=np.asarray(extra[a],np.float32);v=v/255 if v.max()>1.5 else v;w=(v*t)[...,None];col=col*(1-w)+C.hexc(c)*w
    return col.astype(np.float32)
