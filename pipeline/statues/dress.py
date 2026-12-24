"""Real folds for casts that come to us bare: cloth laid on the body and left to fall
(Blender cloth). The garments are our conjecture: the bronzes of 477/6 are lost."""
import bpy,math,time
import numpy as np
def hull(p):
    p=p[np.lexsort((p[:,1],p[:,0]))]
    def half(q):
        o=[]
        for a in q:
            while len(o)>1 and (o[-1][0]-o[-2][0])*(a[1]-o[-2][1])-(o[-1][1]-o[-2][1])*(a[0]-o[-2][0])<=0:o.pop()
            o.append(a)
        return o[:-1]
    return np.array(half(list(p))+half(list(p[::-1])))
def round_body(v,y,box,n,start,c):
    """The convex outline at a height, seen from one centre: the same bearing on every row, so pleats fall straight."""
    m=(abs(v[:,1]-y)<.012)&(v[:,0]>box[0])&(v[:,0]<box[1])&(v[:,2]>box[2])&(v[:,2]<box[3]);h=hull(v[m][:,[0,2]]);c=h.mean(0) if c is None else c
    t=np.linspace(0,1,60)[:,None];e=np.concatenate([a+(b-a)*t for a,b in zip(h,np.roll(h,-1,0))])-c;a=np.arctan2(e[:,1],e[:,0]);r=np.linalg.norm(e,axis=1);k=np.argsort(a)
    return np.interp((start+np.arange(n)/n*2*math.pi+math.pi)%(2*math.pi)-math.pi,a[k],r[k],period=2*math.pi),c
def grid(P,closed):
    r,c=P.shape[:2];f=[]
    i=np.arange(r*c).reshape(r,c);a=i[:-1];b=i[1:]
    if closed:q=np.stack([a,np.roll(a,-1,1),np.roll(b,-1,1),b],-1)
    else:q=np.stack([a[:,:-1],a[:,1:],b[:,1:],b[:,:-1]],-1)
    return P.reshape(-1,3),q.reshape(-1,4)
def cloth(B,body,v,q,pins,frames,weight=1.,stiff=(12,3),name='cloth',press=.004,air=1.2):
    m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],q.tolist());o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    g=o.vertex_groups.new(name='pin')
    for i,w in pins:g.add([int(i)],float(w),'REPLACE')
    c=o.modifiers.new('c','CLOTH');s=c.settings;s.quality=5;s.mass=.35*weight;s.tension_stiffness=s.compression_stiffness=stiff[0];s.shear_stiffness=stiff[0]*.5;s.bending_stiffness=stiff[1]*.02;s.air_damping=air
    if pins:s.vertex_group_mass='pin'
    c.collision_settings.distance_min=press;c.collision_settings.collision_quality=2;c.collision_settings.use_self_collision=False;c.collision_settings.self_distance_min=.004
    c.point_cache.frame_start=1;c.point_cache.frame_end=frames
    sc=bpy.context.scene;sc.gravity=(0,-9.81,0)
    t0=time.time()
    for i in range(1,frames+1):sc.frame_set(i)
    print('  cloth',name,len(v),round(time.time()-t0),'s',flush=True)
    d=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=d.to_mesh();p=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',p);d.to_mesh_clear();bpy.data.objects.remove(o)
    return p.reshape(-1,3)
def solid(v,q,thick,name,smooth=1):
    m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],q.tolist());o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    a=o.modifiers.new('s','SUBSURF');a.levels=a.render_levels=smooth;b=o.modifiers.new('t','SOLIDIFY');b.thickness=thick;b.offset=0
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    for k in ('s','t'):bpy.ops.object.modifier_apply(modifier=k)
    return o
def dress(o,spec,B,fine,note=lambda v:0):
    v,f=B.arrays(o);body=o.copy();body.data=o.data.copy();bpy.context.scene.collection.objects.link(body)
    B.apply(body,'REMESH',mode='VOXEL',voxel_size=.018);B.apply(body,'COLLISION') if False else None
    c=body.modifiers.new('hit','COLLISION');body.collision.thickness_outer=.003;body.collision.cloth_friction=spec.get('friction',18);body.collision.damping=.8
    made=[]
    for w in spec.get('wraps',[]):
        n=w.get('n',480);rows=w.get('rows',44);P=np.zeros((rows,n,3));y0,y1=w['top'],w['hem'];tilt=w.get('tilt',(0,0))
        c=None;R=np.zeros((rows,n));bear=w.get('start',1.2)+np.arange(n)/n*2*math.pi;out=np.stack([np.cos(bear),np.sin(bear)],1)
        for i in range(rows):
            t=i/(rows-1);y=y0+(y1-y0)*t;R[i],c=round_body(v,y,w['box'],n,w.get('start',1.2),c)
            if t>.3:low=round_body(v,y,w.get('low',w['box']),n,w.get('start',1.2),c)[0];R[i]=np.maximum(R[i],R[i]+(low-R[i])*min(1,(t-.3)/.4))
            R[i]+=w.get('ease',.008)+w.get('flare',.05)*t**1.3
        # Cloth hangs from the hip; it does not narrow again, and it bridges small steps.
        R=np.maximum.accumulate(R,0);Q=np.pad(R,((0,0),(24,24)),mode='wrap');g=np.exp(-.5*(np.arange(-20,21)/7)**2);g/=g.sum()
        R=np.maximum(R,np.stack([np.convolve(q,g,'same') for q in Q])[:,24:-24]);Q=np.pad(R,((8,8),(0,0)),mode='edge');g=np.exp(-.5*(np.arange(-8,9)/3)**2);g/=g.sum()
        R=np.maximum(R,np.stack([np.convolve(q,g,'same') for q in Q.T],1)[8:-8])
        for i in range(rows):
            t=i/(rows-1);y=y0+(y1-y0)*t;k=np.arange(n)/n*2*math.pi;amp=w.get('amp',.018)*min(1,.35+1.2*t)
            ph=w.get('pleats',30)*k+1.3*np.sin(3*k)+.8*np.sin(5*k+1)+.25*np.sin(2*k+5*t)
            wave=np.sin(ph+.55*np.sin(ph))*(.65+.35*np.sin(4*k+2))+.18*np.sin(2*ph+4*t)*t
            q=c+out*(R[i]+amp*(1+wave))[:,None]
            P[i,:,0]=q[:,0];P[i,:,2]=q[:,1];P[i,:,1]=y+(tilt[0]*(q[:,0]-q[:,0].mean())+tilt[1]*(q[:,1]-q[:,1].mean()))*(1-.3*t)+w.get('dip',0)*t*np.sin(k*2+.6)
        V,Q=grid(P,True);pins=[(i,1.) for i in range(n*2)]
        
        if w.get('fall'):V=cloth(B,body,V,Q,pins,w.get('frames',50),name='wrap',stiff=w.get('stiff',(12,3)))
        made.append(solid(V,Q,.007,'wrap'))
        # The rolled edge that holds a wrapped cloak, or the belt.
        T=[];top=V.reshape(rows,n,3)[0];r=w.get('roll',.021);m=14;step=np.arange(n)
        for j in range(m):
            a=j/m*2*math.pi;d=top-top.mean(0);d[:,1]=0;d/=np.linalg.norm(d,axis=1)[:,None]
            twist=1+.16*np.sin(3*a+step*2*math.pi*9/n);T.append(top+d*(math.cos(a)*r*.8*twist+r*.25)[:,None]+np.array([0,1,0])*(math.sin(a)*r*1.35*twist)[:,None])
        T=np.stack(T+[T[0]],0);made.append(solid(*grid(T,True),.002,'roll'))
    for s in spec.get('sheets',[]):
        r,c=s.get('rows',76),s.get('cols',44);A,Bv=np.array(s['from']),np.array(s['to']);u=np.linspace(0,1,c);t=np.linspace(-1,1,r);side=np.array(s['side'],float);side/=np.linalg.norm(side)
        P=np.zeros((r,c,3));L=s['length'];k=s.get('pleats',7)
        for i,ti in enumerate(t):
            P[i]=A+(Bv-A)*(.5+(u-.5)*(1+s.get('flare',.25)*abs(ti)))[:,None]+side*(ti*L/2+s.get('shift',0))
            P[i,:,1]+=s.get('lift',.06)+s.get('amp',.03)*np.sin(u*k*2*math.pi+.9*math.sin(ti*2))+s.get('bow',0)*(1-abs(ti))
            # Weighted corners pull a cloak into points.
            P[i]+=side*(s.get('point',.10)*np.sign(ti)*abs(ti)**4*np.cos(u*math.pi*2)[:,None])
        V,Q=grid(P,False);V=cloth(B,body,V,Q,[],s.get('frames',90),name='sheet',stiff=s.get('stiff',(10,2)));made.append(solid(V,Q,.008,'sheet'))
    bpy.data.objects.remove(body)
    parts=[B.arrays(o)]+[B.arrays(m) for m in made]
    for v,_ in parts[1:]:note(v)
    for m in [o]+made:bpy.data.objects.remove(m)
    o=B.obj('high',*B.join(parts));return B.remesh(o,fine)
