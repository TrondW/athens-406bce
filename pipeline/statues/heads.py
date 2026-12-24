"""Close view of a raw head with a 2 cm grid, turned to face us, for setting eyes and lips.
Blender -b -P heads.py -- OUTDIR SCAN:yaw:x,y,half ...  (x across the picture)"""
import bpy,sys,os,math,json
import numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build as B
a=sys.argv[sys.argv.index('--')+1:];sc=bpy.context.scene;out=a[0]
for spec in a[1:]:
    n,yaw,box=spec.split(':');x,y,h=map(float,box.split(','));B.fresh();sc.render.engine='BLENDER_WORKBENCH';sh=sc.display.shading;sh.light='STUDIO';sh.show_cavity=True;sh.cavity_type='BOTH';sc.view_settings.view_transform='Standard'
    o=B.obj('o',*B.scan(n));o.data.shade_smooth();r=math.radians(float(yaw));d=Vector((math.sin(r),0,math.cos(r)));u=Vector((math.cos(r),0,-math.sin(r)))
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2*h;c=u*x+Vector((0,y,0))
    cam.matrix_world=Matrix.Translation(c+d*10)@Matrix((u,(0,1,0),d)).transposed().to_4x4();sc.render.resolution_x=sc.render.resolution_y=800;sc.render.filepath=f'{out}/head_{n}.png';bpy.ops.render.render(write_still=True)
