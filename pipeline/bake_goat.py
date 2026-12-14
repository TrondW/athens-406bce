"""Run Blender in background with this script followed by -- GOAT.obj.
Model from Oliver Laric, Three D Scans, Fondazione Torlonia (2021).
Transform coordinates to metres, remove the continuous pedestal, simplify
the mesh and bake contact light and a patterned coat into the vertices.
"""
import bpy
import math
import sys
import bmesh
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from pathlib import Path

src = Path(sys.argv[sys.argv.index('--') + 1])
dst = Path(__file__).resolve().parents[1] / 'external_assets' / 'market' / 'kid.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=str(src))
obj = bpy.context.object
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh = obj.data
bm = bmesh.new()
bm.from_mesh(mesh)
for v in bm.verts:
    v.co = (v.co - Vector((.20, .49, 1.51))) * .055
bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],
    dist=.0001,plane_co=(0,0,0),plane_no=(0,0,1),clear_inner=True)
bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary])
bmesh.ops.dissolve_degenerate(bm,dist=.00001,edges=list(bm.edges))
bm.to_mesh(mesh)
bm.free()
mod = obj.modifiers.new('retopology', 'DECIMATE')
mod.ratio=.163
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
mesh=obj.data
mesh.validate()
mesh.update()
attr=mesh.color_attributes.new(name='Coat',type='FLOAT_COLOR',domain='POINT')
bm=bmesh.new()
bm.from_mesh(mesh)
tree=BVHTree.FromBMesh(bm)
noise.seed_set(400)
directions=[Vector((math.cos(i*2.4)*math.sqrt(1-(i/18)**2),math.sin(i*2.4)*math.sqrt(1-(i/18)**2),(i+.5)/18)).normalized() for i in range(18)]
brown=Vector((.22,.111,.054))
white=Vector((.72,.57,.37))
horn=Vector((.084,.048,.023))
def saturate(x):
    return min(1,max(x,0))
def bump(a,b,x):
    return saturate((x-a)/(b-a))
for v in mesh.vertices:
    p,n=v.co,v.normal
    x,y,z=p
    rot=n.to_track_quat('Z','Y')
    visibility=0
    for d in directions:
        hit=tree.ray_cast(p+.0007*n,rot@d,.09)
        visibility+=1 if hit[0] is None else saturate(hit[3]*11)
    mottling=noise.noise(p*11)+.39*noise.noise(p*32)
    spots=bump(-.23,.16,mottling+.47*math.cos(8*x+.62)+.13)
    face=bump(.37,.5,z)
    spots=spots*(1-face)+face*(.15+.85*bump(.086,.032,abs(y+.03)+.013*mottling))
    shade=brown.lerp(white,spots)
    if z>.414 and x>-.152 or z>.677:
        shade=horn
    color=shade*(.32+.68*visibility/18)*(.44+.56*bump(0,.085,z))*(.95+.12*noise.noise(p*90))
    attr.data[v.index].color=(*color,1)
bm.free()
obj.name='Market goat'
mesh.materials.clear()
bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',export_vertex_color='ACTIVE',
                          export_materials='NONE',export_normals=True,export_texcoords=False)
print(dst, obj.dimensions)
