"""Compact equestrian sculpture for the Parthenon. Run inside Blender.
Input meshes are the same CC0 bay horse and KAS2100 scan used by the city.
Work in local panel coordinates, right / up / outward in metres.
"""
from pathlib import Path
import struct
import math
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT/'src/data/parthenon-relief.bin'


def load(path, horse=False):
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'external_assets'/path))
    obj, = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    mesh.transform(obj.matrix_world)
    bpy.data.objects.remove(obj, do_unlink=True)
    # Omit the painted hair cards, eyelids and lens inserts of the living animal.
    bmesh.ops.delete(mesh, geom=[f for f in mesh.faces if f.material_index], context='FACES')
    bmesh.ops.remove_doubles(mesh, verts=list(mesh.verts), dist=.0002)
    mesh.transform(Matrix(((0,-1,0),(0,0,1),(-1,0,0))).to_4x4() if horse else Matrix.Rotation(-math.pi/2,4,'X'))
    return mesh


def rotate(v, cx, cy, angle):
    x, y = v.x-cx, v.y-cy
    c, s = math.cos(angle), math.sin(angle)
    v.x, v.y = cx + c*x - s*y, cy + s*x + c*y


def gather(horse):
    # Articulate the two knees independently and bring one hock forward.
    # Keep the fine lower legs rigid through each bend.
    for vert in horse.verts:
        v = vert.co
        if v.y > .67:
            continue
        near = v.z > 0
        if v.x > .04:
            k = min(1, (.67-v.y)/.14)
            if v.y < .33:
                rotate(v, .3, .33, -(1.03 if near else .71))
            rotate(v, .285, .64, (1.23 if near else .62)*k)
        elif v.x > -.61:
            rotate(v, -.395, .61, (.29 if near else -.23)*min(1, (.67-v.y)/.12))


def centaur(horse, god):
    # The human waist grows from the withers. Fuse both surfaces in volume
    # before decimation so their junction has a continuous stone normal.
    body = horse.copy()
    bmesh.ops.delete(body, geom=[v for v in body.verts
        if (v.co.x > .065 and v.co.y > .994) or v.co.x > .494], context='VERTS')
    for v in body.verts:
        # Narrow the flat cut through the neck towards the waist.
        x,y,z = v.co
        if x > .03 and y > .72:
            w = min(1,(x-.03)/.14)*((y-.72)/.28)**2
            v.co.x += (.277-x)*w*.53
            v.co.z *= 1-w*.28
    upper = god.copy()
    bmesh.ops.delete(upper, geom=[v for v in upper.verts if v.co.y < .943], context='VERTS')
    turn = Matrix.Rotation(-.84,3,'Y')
    for v in upper.verts:
        if v.co.x < -.54:
            rotate(v.co, -.54, 1.55, -.57)
        v.co = turn @ (v.co - Vector((0,1,0))) * .696 + Vector((.27,.862,0))
    for part in (body, upper):
        bmesh.ops.holes_fill(part, edges=[e for e in part.edges if e.is_boundary])
    temp = bpy.data.meshes.new('Upper')
    upper.to_mesh(temp)
    body.from_mesh(temp)
    bpy.data.meshes.remove(temp)
    upper.free()
    return body


def simplify(mesh, budget, fuse=False):
    data = bpy.data.meshes.new('Metope')
    mesh.to_mesh(data)
    mesh.free()
    obj = bpy.data.objects.new('Metope', data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if fuse:
        data.remesh_voxel_size = .009
        data.use_remesh_preserve_volume = True
        bpy.ops.object.voxel_remesh()
        data = obj.data
    data.calc_loop_triangles()
    mod = obj.modifiers.new('Relief','DECIMATE')
    mod.ratio = min(1, budget/max(1,len(data.loop_triangles)))
    proxy = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    shape = proxy.to_mesh()
    shape.calc_loop_triangles()
    v = np.array([p.co[:] for p in shape.vertices], dtype='<f4')
    f = np.array([t.vertices[:] for t in shape.loop_triangles],dtype='<u2')
    assert 0 < len(v) < 65536 and len(f) and np.isfinite(v).all()
    print('Cast',len(v),len(f),v.min(0),v.max(0),flush=True)
    result = struct.pack('<II',len(v),len(f))+v.tobytes()+f.tobytes()
    proxy.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(data)
    return result


def write_casts(original):
    horse = load('pbr/models/animals/horse_standing.glb', horse=True)
    god = load('scans/zeus_artemision.glb')
    gather(horse)
    hybrid = centaur(horse,god)
    parts = [simplify(horse,1220), simplify(hybrid,1600,True), simplify(god,1150)]
    TARGET.write_bytes(b'MET2'+original+b''.join(parts))


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source = TARGET.read_bytes()
    assert source[:4] in (b'MET1',b'MET2')
    end = 4
    for _ in range(6):
        n,t = struct.unpack_from('<II',source,end)
        end += 8 + 12*n + 6*t
    write_casts(source[4:end])
