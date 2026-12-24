"""Scan to statue, step 1 (Blender, headless).

  Blender -b --factory-startup -P pipeline/statues/build.py -- WORK NAME [NAME ...]

Takes full scans from external_assets/scans/_raw, joins and dresses them as
pipeline/statues/figures.py says, and leaves in WORK/NAME:
  high.npz          the joined surface, metres, y up, facing +z, and how much sky each corner sees
  sources.npz       which part, and which cloth or skin, lies where
  lod0..2.npz       three reduced meshes with charts (vertices, faces, uv, normals)
Then run pipeline/statues/paint.py with ordinary Python (numpy, scipy, Pillow).
"""
import bpy,bmesh,sys,os,time,math,json
import numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));sys.dont_write_bytecode=True
import figures as F,stone as S
from place import placer
RAW=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../external_assets/scans/_raw/')

def fresh():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    for c in (bpy.data.meshes,bpy.data.materials,bpy.data.images):
        for d in list(c):c.remove(d)
def obj(name,v,f):
    m=bpy.data.meshes.new(name);m.from_pydata([],[],[])
    v=np.asarray(v,np.float32);f=np.asarray(f,np.int32)
    m.vertices.add(len(v));m.vertices.foreach_set('co',v.ravel())
    m.loops.add(f.size);m.loops.foreach_set('vertex_index',f.ravel())
    m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32))
    m.update(calc_edges=True);m.validate()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o);return o
def arrays(o):
    m=o.data;m.calc_loop_triangles()
    v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v)
    f=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',f)
    return v.reshape(-1,3),f.reshape(-1,3)
def only(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def apply(o,kind,**k):
    only(o);m=o.modifiers.new('m',kind)
    for a,b in k.items():setattr(m,a,b)
    bpy.ops.object.modifier_apply(modifier=m.name)
def area(v,f):
    t=v[f];return float(np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()/2)
def sound(v,f,near,what,goal=1e9,least=None):
    """A plainer mesh covers the same surface as the fine one. DECIMATE can tear flat ground to shards.
    With very few triangles deep folds and the backs of a relief close up: that much less is right."""
    q=area(v,f)/near
    print('  surface',what,round(q,2),flush=True)
    if not (least or (.85 if goal>3000 else .60))<q<1.15:raise SystemExit(f'{what}: surface {q:.2f} of the near mesh')
    return q
_scan={};work_=''
def scan(name):
    """The scan with its face carved, its areas and marks (ready.py)."""
    if name not in _scan:
        z=np.load(os.path.join(work_,'ready',name+'.npz'));_scan[name]={'v':z['v'],'f':z['f'],'raw':int(z['raw']),'names':[str(x) for x in z['names']],'P':z['P'],'marks':json.loads(str(z['marks']))}
    return _scan[name]
def cut(o,point,normal):
    """Keep the side the normal points to; close the wound."""
    b=bmesh.new();b.from_mesh(o.data);n=Vector(normal).normalized()
    bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=Vector(point),plane_no=n,clear_inner=True)
    e=[x for x in b.edges if x.is_boundary]
    if e:bmesh.ops.triangle_fill(b,edges=e,use_beauty=True,use_dissolve=False)
    b.to_mesh(o.data);b.free()
def largest(o,least=.02):
    """Drop crumbs that a cut left floating."""
    v,f=arrays(o);p=np.arange(len(v))
    while True:
        a=p[f].min(1);q=p.copy()
        for k in range(3):np.minimum.at(q,f[:,k],a)
        q=q[q]
        if (q==p).all():break
        p=q
    n=np.bincount(p[f[:,0]],minlength=len(v));keep=n[p[f[:,0]]]>=least*len(f)
    if keep.all():return o
    used=np.unique(f[keep]);m=np.full(len(v),-1);m[used]=np.arange(len(used));name=o.name;bpy.data.objects.remove(o)
    return obj(name,v[used],m[f[keep]])
stop=0
def part(p,marks=None,sources=None):
    S=scan(p['scan']) if 'scan' in p else None
    v,f=(S['v'],S['f']) if S else p['make']()
    o=obj('part',v,f)
    for point,normal in p.get('keep',[]):cut(o,point,normal)
    if 'drop' in p:
        v,f=arrays(o);k=~p['drop'](v[f].mean(1));bpy.data.objects.remove(o);o=obj('part',v,f[k]);b=bmesh.new();b.from_mesh(o.data)
        bmesh.ops.delete(b,geom=[x for x in b.verts if not x.link_faces],context='VERTS');e=[x for x in b.edges if x.is_boundary];bmesh.ops.holes_fill(b,edges=e,sides=0);bmesh.ops.triangulate(b,faces=b.faces[:]);b.to_mesh(o.data);b.free()
    for m in p.get('minus',[]):
        c=obj('cutter',*m['make']());n=len(o.data.polygons);apply(o,'BOOLEAN',object=c,operation='DIFFERENCE',solver='EXACT');bpy.data.objects.remove(c);print('  cut away',n,len(o.data.polygons),flush=True)
        only(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.quads_convert_to_tris();bpy.ops.object.mode_set(mode='OBJECT')
    if p.get('keep') or 'drop' in p:o=largest(o,p.get('least',.2))
    v,f=arrays(o);bpy.data.objects.remove(o);go=placer(p);kept=lambda q,slack=0.:np.all([((q-np.array(a,float))@np.array(b,float))>-slack for a,b in p.get('keep',[])]+[np.ones(len(q),bool)],axis=0)&(~p['drop'](q) if 'drop' in p else True)
    # Areas and marks travel with the stone.
    if S and marks is not None:
        for m in S['marks']:
            q=np.array(m['at'])[None]
            if not kept(q)[0]:continue
            e=1e-3;G=np.array(m['frame']);J=np.column_stack([(go(q+e*G[:,i])-go(q-e*G[:,i]))[0]/(2*e) for i in range(3)]);marks.append({**m,**p.get('look',{}),'at':go(q)[0].tolist(),'frame':J.tolist()})
    if marks is not None and 'marks' in p:marks+=p['marks']()     # made pieces that have a face
    if sources is not None:
        if S and len(S['names']):q=S['v'][:S['raw']].astype(float);k=kept(q,.002);names=[p.get('as',{}).get(n,n) for n in S['names']];sources.append((go(q[k]).astype(np.float32),names,S['P'][k]))
        elif 'labels' in p:names,q=p['labels']();sources.append((go(p['make']()[0]).astype(np.float32),names,np.asarray(q,np.float32)))   # a made piece that knows its own hem
        else:q=dense(go(v),f);sources.append((q.astype(np.float32),[p.get('area','stone')],np.ones((len(q),1),np.float32)))
    if p.get('mirror'):f=f[:,::-1]
    return go(v).astype(np.float32),f
def join(parts):
    V,Fs,n=[],[],0
    for v,f in parts:V.append(v);Fs.append(f+n);n+=len(v)
    return np.concatenate(V),np.concatenate(Fs)
def remesh(o,voxel):
    apply(o,'REMESH',mode='VOXEL',voxel_size=voxel,adaptivity=0.,use_smooth_shade=True);return o
def neighbours(n,f):
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);return np.concatenate([e,e[:,::-1]])
def smooth(v,f,k,w=None):
    e=neighbours(len(v),f);d=np.bincount(e[:,0],minlength=len(v)).clip(1)[:,None];p=v.astype(np.float64)
    for _ in range(k):
        q=np.stack([np.bincount(e[:,0],p[e[:,1],i],len(v)) for i in range(3)],1)/d
        p=q if w is None else p+(q-p)*w[:,None]
    return p
def height(o):return max(v.co.y for v in o.data.vertices)

def charts(o,head,limit=68):
    """Seams run along the folds: stone.c gathers what faces one way, Blender lays it flat and packs it."""
    v,f=arrays(o);k=S.clusters(v,f,limit=limit);only(o);m=o.data
    if not m.uv_layers.active:m.uv_layers.new()
    b=bmesh.new();b.from_mesh(m);b.faces.ensure_lookup_table()
    for e in b.edges:e.seam=len(e.link_faces)!=2 or bool(k[e.link_faces[0].index]!=k[e.link_faces[1].index])
    b.to_mesh(m);b.free()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.unwrap(method='ANGLE_BASED',fill_holes=True,correct_aspect=False,margin=0);bpy.ops.object.mode_set(mode='OBJECT')
    # Every chart gets texels by its size in stone; the face twice as many as the cloth.
    uv=np.empty(len(m.loops)*2,np.float32);m.uv_layers.active.data.foreach_get('uv',uv);u=uv.reshape(-1,3,2).astype(float);t=v[f].astype(float);A=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2;q=(u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0])
    n=k.max()+1;aa=np.bincount(k,A,n);uu=np.bincount(k,abs(q)/2,n);c=np.stack([np.bincount(k,A*t.mean(1)[:,i],n)/aa.clip(1e-12) for i in range(3)],1);gain=np.ones(n)
    for centre,radius,g in head:gain=np.maximum(gain,np.where(np.linalg.norm((c-np.array(centre))/np.array(radius),axis=1)<1,g,1))
    g=np.sqrt(aa/uu.clip(1e-12))*gain;u*=np.minimum(g,np.median(g)*12)[k][:,None,None];u=S.pack(u,k);tr,_=S.unfold(u,1024)
    print('  charts',n,'of them turned over',int((np.bincount(k,q<0,n)>0).sum()),'picture filled',round(float((tr>=0).mean()),2),'texels that two share',round(float(1-(tr>=0).mean()/(np.abs(np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0])).sum()/2)),3),flush=True);return u
def save(o,path,uv=None):
    m=o.data;v,f=arrays(o);n=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('normal',n)
    np.savez(path,v=v,n=n.reshape(-1,3),loop=f,uv=np.zeros((len(f),3,2),np.float32) if uv is None else uv)

def dense(v,f):
    if len(v)>20000:return v[::3]
    t=v[f];a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1);r=np.random.default_rng(7);k=r.choice(len(f),6000,p=a/a.sum());u=np.sort(r.random((6000,2)),1)
    return (t[k,0]*u[:,:1]+t[k,1]*(u[:,1:]-u[:,:1])+t[k,2]*(1-u[:,1:])).astype(np.float32)
def figure(name,work):
    s=F.figures[name];out=os.path.join(work,name);os.makedirs(out,exist_ok=True);t0=time.time();print('FIGURE',name,flush=True);fresh()
    dress=s.get('dress');marks=[];src=[]
    made=[part(p,marks,src) for p in s['parts']];json.dump(marks,open(out+'/face.json','w'))
    # Faces come first: finer triangles and more texels, then the hair round them.
    faces=[];crisp=[];heads={}
    for m in marks:heads.setdefault(m.get('head',0),[]).append(m)
    for h in heads.values():
        q=np.array([m['at'] for m in h]);w=max(np.ptp(q,axis=0).max(),.05);c=q.mean(0);faces+=[(c,w*1.25,s.get('facegain',2.3)),(c,w*2.6,s.get('hairgain',1.5))];crisp.append((c,w*1.45))
    V,T=join(made);o=obj('high',V,T);fine=s.get('voxel',.003);many=len(s['parts'])>1 or dress or s.get('solid');loose=s.get('loose') and not dress
    if many and not loose:
        remesh(o,fine)
        if dress:
            import dress as D
            n=[len(src)];o=D.dress(o,dress,sys.modules[__name__],fine,lambda v:src.append((v,['cloth'+str(len(src)-n[0])],np.ones((len(v),1),np.float32))))
        o=largest(o,.002)
    v,f=arrays(o)
    # Melt the joints of assembled casts. Where the parts stay loose the maps are melted instead (paint.py).
    def melt(v,f):
        for centre,r,k in s.get('melt',[]):
            w=np.clip(1.4*(1-np.linalg.norm((v-np.array(centre))/np.array(r),axis=1)),0,1);v=smooth(v,f,k,w).astype(np.float32)
        return v
    if not loose:v=melt(v,f)
    names=list(dict.fromkeys(n for _,ns,_ in src for n in ns));P=np.zeros((sum(len(a) for a,_,_ in src),len(names)),np.float32);at=0
    for a,ns,q in src:
        for i,n in enumerate(ns):P[at:at+len(a),names.index(n)]=np.maximum(P[at:at+len(a),names.index(n)],q[:,i])
        at+=len(a)
    np.savez(out+'/sources.npz',v=np.concatenate([a for a,_,_ in src]),id=np.concatenate([np.full(len(a),i if i<len(made) else 100+i-len(made)) for i,(a,_,_) in enumerate(src)]),names=np.array(names,dtype='U24'),P=P)
    # Plaster rounds what the chisel left sharp. Lift the fine relief a little.
    k=s.get('crisp',.55);u=smooth(v,f,1);w=smooth(u,f,7);hv=(u+(u-w)*k).astype(np.float32);own=None
    if loose and not s.get('trim'):
        own=np.concatenate([np.full(len(q),i,np.int16) for i,(q,_) in enumerate(made)])
        if len(own)!=len(v):raise SystemExit('loose parts lost corners')
        plain=np.isin(own,[i for i,q in enumerate(s['parts']) if 'scan' not in q]);hv[plain]=v[plain]     # what was made is as sharp as it should be
    for point,normal in s.get('trim',[]):o=obj('t',hv,f);cut(o,point,normal);hv,f=arrays(o)
    stand=s['stand']() if 'stand' in s else None;floor=s.get('floor',-.3);n=S.normals(hv,f);ao,bent=S.occlusion(hv,f,n,extra=stand)     # stand: what it leans on, which throws shade and hides
    np.savez(out+'/high.npz',v=hv,f=f,n=n,ao=ao,bent=bent,**({} if own is None else {'part':own}));print('  high',len(f),round(time.time()-t0),'s',flush=True)
    if stop:return   # shape only, for a first look
    # Nobody sees the sole, nor what the figure leans on or carries.
    lo,hi=hv.min(0),hv.max(0);x,y,z=(lo+hi)/2;r=max(hi[0]-lo[0],hi[2]-lo[2]);y=lo[1];sole=(np.float32([[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]]),np.int32([[0,2,1],[0,3,2]]))
    round_=[sole] if stand is None else [stand];round_+=[s['roof']()] if 'roof' in s else [];V,G=join(round_)
    m=hv[f].mean(1);a,b=S.open_side(hv,f,extra=(V,G),floor=floor,rings=1,keep=np.any([np.linalg.norm(m-c,axis=1)<r*1.1 for c,r in crisp]+[np.zeros(len(m),bool)],axis=0));w=np.ones(len(a))
    for c,r in crisp:w=np.maximum(w,1+s.get('facefine',60)*np.exp(-(np.linalg.norm(a-c,axis=1)/r)**6))
    if 'care' in s:w=np.maximum(w,s['care'](a))
    near=area(a,b);print('  seen',len(b),flush=True)
    for i,(count,size) in enumerate(s.get('levels',F.levels)):
        lv,lf=S.decimate(a,b,count,w**(1. if i==0 else .6 if i==1 or count<2000 else 0.),1e-6);sound(lv,lf,near,f'{name} level {i}',count,s.get('covers'));l=obj('l',lv,lf);l.data.shade_smooth()
        save(l,f'{out}/lod{i}.npz',charts(l,faces,68 if i==0 else 76) if size else None);print('  lod',i,len(l.data.polygons),'in faces',[int((np.linalg.norm(lv[lf].mean(1)-c,axis=1)<r*.8).sum()) for c,r in crisp],round(time.time()-t0),'s',flush=True)
        bpy.data.objects.remove(l)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];work_=a[0]
    for n in a[1:]:figure(n,a[0])
