"""Blender 5.3: blender -b --factory-startup --python-exit-code 1 -P pipeline/doorway-herm.py

Adapt the public-domain SMK KAS633 scan cached by fetch_museum_scans.py.
This is a bearded head study, not a surviving herm from the house. The
Sophocles type postdates the scene. Remove its body, mantle and pose.
"""
from math import cos, sin, sqrt
from pathlib import Path
from struct import pack

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SCAN = ROOT / 'external_assets/scans/_raw/sophocles_theatre.stl'
OUT = ROOT / 'src/data/doorway-herm.bin'


def carve():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.stl_import(filepath=str(SCAN))
    head = bpy.context.object
    mesh = head.data

    # Work in metres. Centre on the skull, not the draped shoulders.
    p = np.array([v.co for v in mesh.vertices])
    p = (p - p.min(0)) / np.ptp(p[:, 2]) * 2
    crown = p[p[:, 2] > 1.85, :2]
    p[:, :2] -= (crown.min(0) + crown.max(0)) / 2
    a = -.357
    p[:, 0], p[:, 1] = cos(a)*p[:, 0] - sin(a)*p[:, 1], sin(a)*p[:, 0] + cos(a)*p[:, 1]
    p[:, 2] -= 1.67
    mesh.vertices.foreach_set('co', p.astype(np.float32).ravel())

    # Follow the underside of the beard up past the raised shoulder.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.faces, *bm.edges], clear_inner=True,
                           plane_co=(0, 0, .064), plane_no=(-.118, -.519, 1), dist=.00002)
    rim = [e for e in bm.edges if e.is_boundary]
    for v in bmesh.ops.extrude_edge_only(bm, edges=rim)['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co = (v.co.x * .92, v.co.y * .72, .001)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00025)
    bmesh.ops.triangulate(bm, faces=list(bm.faces))
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    def remesh(iterations, factor):
        head.data.remesh_voxel_size = .0014
        bpy.ops.object.voxel_remesh()
        smooth = head.modifiers.new('Smooth', 'SMOOTH')
        smooth.iterations = iterations
        smooth.factor = factor
        bpy.ops.object.modifier_apply(modifier=smooth.name)

    # Blend the nape into a short elliptical neck, preserving the curls in
    # front. The neck is let into the square stone by about a centimetre.
    remesh(4, .55)
    for v in head.data.vertices:
        x, y, z = v.co
        t = min(1, max(0, (.14-z)/.038)) * min(1, max(0, (y+.076)/.065))
        if z > .002 and t:
            blend = t*t*(3-2*t)
            radius = sqrt(x*x + y*y)
            v.co.x += (.076*x/radius - x) * blend
            v.co.y += (.071*y/radius - y) * blend
        v.co.z -= .012
    head.data.update()
    remesh(3, .60)
    cut = head.modifiers.new('Carve', 'DECIMATE')
    cut.ratio = 6400 / sum(len(f.vertices)-2 for f in head.data.polygons)
    cut.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=cut.name)
    head.data.shade_smooth()
    return head.data


def write(mesh):
    # Bake short-range contact on the curls, eyelids and neck, including
    # the actual 240 x 210 mm top of the shaft in the visibility rays.
    vertices = [v.co.copy() for v in mesh.vertices]
    n = len(vertices)
    vertices.extend([(-.12, -.105, 0), (.12, -.105, 0), (.12, .105, 0), (-.12, .105, 0)])
    faces = [tuple(f.vertices) for f in mesh.polygons]
    tree = BVHTree.FromPolygons(vertices, faces + [(n, n+1, n+2), (n, n+2, n+3)], all_triangles=True)
    rays = []
    for i in range(64):
        r = sqrt((i + .5) / 64)
        rays.append(Vector((r*cos(i*2.399963), r*sin(i*2.399963), sqrt(1-r*r))))
    data = bytearray(pack('<4sHH', b'HRM1', n, len(faces)))
    for v in mesh.vertices:
        normal = v.normal
        frame = normal.to_track_quat('Z', 'Y')
        pos = v.co + normal * .00035
        hits = sum(tree.ray_cast(pos, frame @ ray, .038)[0] is not None for ray in rays)
        x, y, z = v.co
        # Blender Z up and -Y front to Three Y up and +Z front.
        data += pack('<hhhH', round(x*50000), round(z*50000), round(-y*50000), round(255*hits/len(rays)))
    for face in faces:
        data += pack('<HHH', *face)
    OUT.write_bytes(data)
    print(OUT, n, 'vertices', len(faces), 'triangles', len(data), 'bytes')


write(carve())
