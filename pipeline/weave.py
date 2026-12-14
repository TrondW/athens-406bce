"""Build a reusable market basket in metres. Run Blender -b --factory-startup --python pipeline/weave.py."""
import math
from math import cos, sin, tau
from pathlib import Path
from random import Random
import struct

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
out = root / 'out' / 'weaving'
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.file_preview_type = 'NONE'
rng = Random(406)
points, faces, dyes = [], [], []
count = 32


def radius(h, a):
    return .132 + .465*h + .007*sin(math.pi*h/.185) + .0015*sin(3*a+9*h) + .001*cos(7*a+4*h)


def polar(a, h, extra=0):
    r = radius(h, a) + extra
    return Vector((r*cos(a), r*sin(a), h))


def strand(path, dye, width, height, sides=5, loop=True):
    # The cross-section follows the path. Flat fibres pass over and under
    # alternate stakes, while the rim is bound with two round twisted reeds.
    start = len(points)
    n = len(path)
    for i, center in enumerate(path):
        a = math.atan2(center.y, center.x)
        axis = (path[(i+1)%n] - path[i-1]) if loop else (path[min(i+1,n-1)] - path[max(i-1,0)])
        axis.normalize()
        across = Vector((cos(a),sin(a),0))
        along = across.cross(axis).normalized()
        across = axis.cross(along)
        shade = rng.uniform(.93, 1.05)
        for j in range(sides):
            t = tau*j/sides
            points.append(center + across * (width*cos(t)) + along * (height*sin(t)))
            dyes.append(tuple(v*shade for v in dye))
            if not loop and i==n-1:
                continue
            k = (j+1)%sides
            here, there = start+i*sides, start+((i+1)%n)*sides
            faces.extend([(here+j,there+j,there+k),(here+j,there+k,here+k)])


for i in range(count):
    a = tau*i/count
    strand([polar(a+.032*j/12, .006 + .174*j/12) for j in range(13)],
           (151,98,49),.004,.008,6,False)
for row in range(16):
    dye = rng.choice([(190,138,74),(202,151,87),(177,118,55),(187,135,73)])
    if row in (3,12,13):
        dye = (123,65,37)
    band = []
    for j in range(4*count):
        a = tau*j/(4*count)
        h = .0125 + row*.0106 + .0013*sin(3*a+.16*row) + .0009*sin(7*a)
        band.append(polar(a+.032*h/.18, h, .0071*cos(j*math.pi/2+row*math.pi)))
    strand(band,dye,.0034,.0061,6)
for h, turns in [(.009,29),(.18,42)]:
    for side,dye in [(0,(195,141,71)),(math.pi,(155,99,50))]:
        path=[]
        for i in range(turns*6):
            a = tau*i/(turns*6)
            angle = turns*a+side
            z = h+.0037*sin(angle)
            path.append(polar(a,z,.004*cos(angle)))
        strand(path,dye,.0055,.0052,6)

mesh = bpy.data.meshes.new('Plaited willow')
mesh.from_pydata(points,[],faces)
mesh.update()
obj = bpy.data.objects.new('Wicker • 32 stakes',mesh)
bpy.context.collection.objects.link(obj)
for poly in mesh.polygons:
    poly.use_smooth=True
color = mesh.color_attributes.new(name='Reed', type='BYTE_COLOR', domain='POINT')
tree = BVHTree.FromPolygons(points,faces,all_triangles=True)
rays = []
for k in range(20):
    z = math.sqrt((k+.5)/20)
    r = math.sqrt(1-z*z)
    rays.append(Vector((r*cos(k*2.39996),r*sin(k*2.39996),z)))
data=bytearray(struct.pack('<4sII',b'RED1',len(points),len(faces)))
for v, dye in zip(mesh.vertices,dyes):
    p,n = v.co, v.normal
    q=n.to_track_quat('Z','Y')
    dark=0
    for ray in rays:
        distance=tree.ray_cast(p+.00012*n,q@ray,.032)[3]
        if distance is not None:
            dark+=1-distance/.032
    factor = (1-.61*dark/len(rays))*(.78+.22*min(1,p.z/.051))
    rgb=[round(c*factor) for c in dye]
    color.data[v.index].color_srgb=tuple(c/255 for c in rgb)+(1.,)
    data.extend(struct.pack('<hhhBBB',round(p.x*1e5),round(p.z*1e5),round(-p.y*1e5),*rgb))
for tri in faces:
    data.extend(struct.pack('<HHH',*tri))
mat=bpy.data.materials.new('Dried reed')
if not mat.node_tree:
    mat.use_nodes=True
shader=mat.node_tree.nodes['Principled BSDF']
shader.inputs['Roughness'].default_value=.85
attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='Reed'
attr.location=(-410,200)
mat.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
mesh.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Market-Reeds.blend'),compress=True)
(root/'src/data/market_reeds.bin').write_bytes(data)
print('Wicker',len(points),'vertices',len(faces),'triangles',len(data),'bytes')
