"""Build the east-room study from the project's SMK Pallas Giustiniani cast.
This is a visual proxy. The finish is an artistic interpretation.
Blender -b --factory-startup -P pipeline/parthenon-cast.py
"""
from pathlib import Path
import bpy, struct, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.stl_import(filepath=str(root/'external_assets/scans/_raw/athena_promachos.stl'))
cast=bpy.context.object
me=cast.data
scale=8.24/cast.dimensions.z
for v in me.vertices:
    v.co=(v.co-Vector((26.6315,18.088,0)))*scale
reduce=cast.modifiers.new('East chamber','DECIMATE')
reduce.ratio=min(1,54000/len(me.polygons))
reduce.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier=reduce.name)
me=cast.data
me.update()
assert 0<len(me.vertices)<65536
def finish(p):
    # Softly feather the edge where the ivory meets the folds. All
    # coordinates are evaluated on the upright cast, before placement.
    x,y,h=p
    def band(lo,t,hi):
        return min(t-lo,hi-t)
    face=min(band(6.19,h,6.99),band(-.115,x,.438),.27-y,
             .335-abs(x-.17)-max(0,6.50-h)*.32, .085-y+.5*(6.71-h))
    hand=min(band(5.0,h,5.48),band(.05,x,1.39),-.4-y,
             .192-abs(h-5.15-.107*x))
    arm=min(band(4.93,h,6.625),band(-1.555,x,-.98),.04-y)
    return max(0,min(1,.5+max(face,hand,arm)*14))
# Cosine-weighted visibility in the folds. The sun remains live.
tree=BVHTree.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons],all_triangles=True)
count=32
samples=[]
for i in range(count):
    r=math.sqrt((i+.5)/count)
    a=i*math.pi*(3-math.sqrt(5))
    samples.append(Vector((r*math.cos(a),r*math.sin(a),math.sqrt(1-r*r))))
def occlusion(v):
    p=v.co+v.normal*.005
    rot=v.normal.to_track_quat('Z','Y')
    blocked=0
    for d in samples:
        dist=tree.ray_cast(p,rot@d,.67)[3]
        if dist is not None: blocked+=1-dist/.67
    return round(255*(1-blocked/count))
out=bytearray(struct.pack('<4sII',b'K255',len(me.vertices),len(me.polygons)))
for v in me.vertices:
    x,y,h=v.co
    out.extend(struct.pack('<hhhBB',round(x*3000),round(h*3000),round(-y*3000),round(finish(v.co)*255),occlusion(v)))
for p in me.polygons:
    out.extend(struct.pack('<HHH',*p.vertices))
(root/'src/data/parthenon-cast.bin').write_bytes(out)
print('KAS255',len(me.vertices),len(me.polygons),len(out))
