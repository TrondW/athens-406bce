"""Contact sheet of a mesh with a metre grid, for choosing joints and paint seeds.
Blender -b -P look.py -- OUT.png file.npz|RAWSCAN[,x0,x1,y0,y1] ..."""
import bpy,sys,os,math
import numpy as np
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build as B
a=sys.argv[sys.argv.index('--')+1:];out=a[0];rows=[]
sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH';sh=sc.display.shading;sh.light='STUDIO';sh.show_cavity=True;sh.cavity_type='BOTH';sc.view_settings.view_transform='Standard'
for k,spec in enumerate(a[1:]):
    q=spec.split(',');B.fresh()
    if q[0].endswith('.npz'):z=np.load(q[0]);v,f=z['v'],z['f']
    else:v,f=B.scan(q[0])
    o=B.obj('o',v,f);o.data.shade_smooth()
    lo,hi=v.min(0),v.max(0);box=[float(x) for x in q[1:5]] if len(q)>4 else [lo[0]-.05,hi[0]+.05,lo[1]-.03,hi[1]+.05]
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.clip_end=50
    H=box[3]-box[2]
    for i,yaw in enumerate((0,90,180,270)):
        r=math.radians(yaw);d=Vector((math.sin(r),0,math.cos(r)));zc=(lo[2]+hi[2])/2
        half=(box[1]-box[0])/2 if len(q)>4 else (max(abs(lo[0]),abs(hi[0]),abs(lo[2]),abs(hi[2]))+.05)
        cx=(box[0]+box[1])/2 if len(q)>4 else 0
        # Horizontal axis of the picture: x (front), -z (right), -x (back), z (left).
        u=Vector((math.cos(r),0,-math.sin(r)));mid={0:cx,90:-(q and len(q)>5 and float(q[5]) or 0),180:-cx,270:(q and len(q)>5 and float(q[5]) or 0)}[yaw]
        c=u*mid+Vector((0,(box[2]+box[3])/2,0));cam.location=c+d*10
        cam.matrix_world=__import__('mathutils').Matrix.Translation(c+d*10)@__import__('mathutils').Matrix((u,(0,1,0),d)).transposed().to_4x4()
        W=int(900*2*half/H);sc.render.resolution_x=W;sc.render.resolution_y=900;cam.data.ortho_scale=max(2*half,H)
        sc.render.filepath=f'{out}_{k}_{i}.png';bpy.ops.render.render(write_still=True);rows.append((sc.render.filepath,float(mid-half),float(mid+half),float(box[2]),float(box[3])))
import json;json.dump(rows,open(out+'.json','w'))
