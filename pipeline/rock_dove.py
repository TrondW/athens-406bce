"""Build a lightweight reactive flock from the existing city pigeon.
Run Blender in background mode with --factory-startup --python pipeline/rock_dove.py.
Source credit and licence are recorded in ATTRIBUTIONS.md.
"""
import bpy
import math
import numpy as np
from pathlib import Path
from struct import pack
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'external_assets/pbr/models/animals/pigeon_perched.glb'))
bird=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=bird
bird.name='Rock dove'
decimate=bird.modifiers.new('Flock resolution','DECIMATE')
decimate.ratio=.295
bpy.ops.object.modifier_apply(modifier=decimate.name)
mesh=bird.data
mesh.calc_loop_triangles()
# Bake the painted colour at each corner. Weight seams by the surface
# area on each side so a tiny triangle cannot repaint a breast feather.
rgb=np.zeros((len(mesh.vertices),4),dtype=float)
for slot,mat in enumerate(mesh.materials):
    bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    img=bsdf.inputs['Base Color'].links[0].from_node.image
    w,h=img.size
    pixels=np.empty(w*h*4,dtype=np.float32)
    img.pixels.foreach_get(pixels)
    pixels=pixels.reshape(h,w,4)
    for f in mesh.polygons:
        if f.material_index!=slot: continue
        for li in f.loop_indices:
            u,v=mesh.uv_layers[0].data[li].uv
            i=mesh.loops[li].vertex_index
            rgb[i]+=pixels[min(h-1,int(v*h)),min(w-1,int(u*w))]*max(f.area,1e-9)
rgb=np.clip(rgb[:,:3]/np.maximum(rgb[:,3,None],1e-12),0,1)
def ramp(x,a,b):
    y=max(0,min(1,(x-a)/(b-a)))
    return y*y*(3-2*y)
def rotate(p,y,z,a):
    c,s=math.cos(a),math.sin(a)
    return Vector((p.x,y+c*(p.y-y)-s*(p.z-z),z+s*(p.y-y)+c*(p.z-z)))

bird.shape_key_add(name='Perch')
peck=bird.shape_key_add(name='Feed')
flight=bird.shape_key_add(name='Take wing')
for i,v in enumerate(mesh.vertices):
    p=v.co.copy()
    weight=ramp(p.z,.035,.091)
    q=rotate(p,0,.068,.78*weight)
    q=rotate(q,-.089,.109,.76*ramp(-p.y,.005,.083)*ramp(p.z,.082,.167))
    q.z=max(.008,q.z) if weight else q.z
    peck.data[i].co=q
    # Horizontal body and legs trailing under the tail.
    q=rotate(p,0,.117,.47)
    tuck=1-ramp(p.z,.032,.084)
    q.y+=.055*tuck
    q.z+=.061*tuck
    flight.data[i].co=q
for shape,keys in [(peck,[(1,0),(6,1),(8,.93),(13,0)]),(flight,[(16,0),(21,1),(35,1),(41,0)])]:
    for f,value in keys:
        shape.value=value
        shape.keyframe_insert(data_path='value',frame=f)
bpy.context.scene.frame_end=41
bpy.context.scene.frame_set(1)
def position(p): return tuple(round(c*10000) for c in (p.x,p.z,-p.y))
def normal(n): return tuple(round(c*127) for c in (n.x,n.z,-n.y))
out=bytearray(pack('<4sHH',b'DOV1',len(mesh.vertices),len(mesh.loop_triangles)))
for i,v in enumerate(mesh.vertices):
    out.extend(pack('<9h3b3B',*position(v.co),*position(peck.data[i].co),*position(flight.data[i].co),
                    *normal(v.normal),*(int(255*c+.5) for c in rgb[i])))
for tri in mesh.loop_triangles:out.extend(pack('<3H',*tri.vertices))
(root/'src/data/rock-dove.bin').write_bytes(out)
print('FLOCK',len(mesh.vertices),len(mesh.loop_triangles),np.mean(rgb,axis=0),len(out))
(root/'out/flock').mkdir(exist_ok=True,parents=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'out/flock/Dove.blend'))
