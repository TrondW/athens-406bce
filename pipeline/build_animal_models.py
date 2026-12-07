#!/usr/bin/env python3
"""
Museum-Grade Anatomical Mediterranean Animal GLB Generator for 406 BCE Athens.

Uses Blender 5.x headless (`--background --python`) with continuous anatomical
cross-section lofting + Catmull-Clark Subsurf + Voxel Remesh organic fusion +
Laplacian smoothing + crisp sculpted accessories (hooves, horns, ears, wings,
feathers, wooden pack-saddles, woven wicker panniers, amphorae, yokes, bridles)
+ 24-ray BVH Ambient Occlusion & anatomical PBR linear vertex coloring (`COLOR_0`).

Outputs 14 grounded (`min.y === 0.000m`, valid UVs, +Z forward in glTF,
1.4k-3.5k tris each) GLBs into `external_assets/pbr/models/animals/` AND
renders a visual verification contact sheet to inspect every silhouette.
"""
import json
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "pbr" / "models" / "animals"
OUT_DIR.mkdir(parents=True, exist_ok=True)
BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"

ANIMAL_SPECS = [
    "donkey_standing",
    "donkey_laden",
    "goat_standing",
    "goat_grazing",
    "sheep_grazing",
    "dog_standing",
    "dog_resting",
    "horse_standing",
    "ox_draft",
    "chicken_stand",
    "chicken_peck",
    "pigeon_perched",
    "pigeon_pecking",
    "cat_resting",
]

BLENDER_ANIMAL_BUILDER = r'''
import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:]
cfg = json.loads(argv[0])
out_dir = cfg["out_dir"]
animals = cfg["animals"]
preview_dir = cfg.get("preview_dir", "")

# ---------------------------------------------------------------------------
# Deterministic 3D value noise for organic fur/wool/feather mottling
# ---------------------------------------------------------------------------
def hash3(ix, iy, iz):
    n = (ix * 15731 + iy * 789221 + iz * 1376312589) & 0x7fffffff
    n = ((n << 13) ^ n) & 0x7fffffff
    v = (n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff
    return 1.0 - v / 1073741824.0

def noise3(x, y, z):
    ix, iy, iz = math.floor(x), math.floor(y), math.floor(z)
    fx, fy, fz = x - ix, y - iy, z - iz
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    uz = fz * fz * (3.0 - 2.0 * fz)
    def lerp(a, b, t): return a + (b - a) * t
    c000 = hash3(ix, iy, iz);     c100 = hash3(ix+1, iy, iz)
    c010 = hash3(ix, iy+1, iz);   c110 = hash3(ix+1, iy+1, iz)
    c001 = hash3(ix, iy, iz+1);   c101 = hash3(ix+1, iy, iz+1)
    c011 = hash3(ix, iy+1, iz+1); c111 = hash3(ix+1, iy+1, iz+1)
    x00 = lerp(c000, c100, ux); x10 = lerp(c010, c110, ux)
    x01 = lerp(c001, c101, ux); x11 = lerp(c011, c111, ux)
    return 0.5 + 0.5 * lerp(lerp(x00, x10, uy), lerp(x01, x11, uy), uz)

def fbm3(x, y, z):
    return 0.62 * noise3(x, y, z) + 0.28 * noise3(x*2.13+3.1, y*2.13-1.7, z*2.13+5.3) + 0.10 * noise3(x*4.3, y*4.3, z*4.3)

def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)

def smoothstep(e0, e1, x):
    if e0 > e1:
        t = clamp01((e0 - x) / max(1e-6, e0 - e1))
    else:
        t = clamp01((x - e0) / max(1e-6, e1 - e0))
    return t * t * (3.0 - 2.0 * t)

def mix3(a, b, t):
    t = clamp01(t)
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

def srgb_to_lin(rgb):
    return tuple((c / 12.92) if c <= 0.04045 else (((c + 0.055) / 1.055) ** 2.4) for c in rgb)

# ---------------------------------------------------------------------------
# Organic Anatomical Mesh Primitives (Lofted Spine/Limb Tubes, Shaped Ellipsoids)
# Convention in Blender:
#   +X = animal's left, -X = animal's right
#   -Y = FORWARD (head/snout) -> exports to +Z forward in Three.js glTF!
#   +Z = UP -> exports to +Y up in Three.js glTF!
# ---------------------------------------------------------------------------
def add_lofted_tube(bm, sections, segs=16, cap_start=True, cap_end=True, shape_fn=None):
    """
    Loft a continuous closed quad tube along 3D anatomical cross-sections.
    Each section is (center_vec3, rx, rz, roll_rad, pitch_hint_vec_or_None).
    Optional shape_fn(theta, s_idx, rx, rz) -> (lx, lz) for anatomical keel/chest/spine shaping!
    """
    n = len(sections)
    rings = []
    centers = [Vector(s[0]) for s in sections]
    for i, sec in enumerate(sections):
        c = centers[i]
        rx, rz = sec[1], sec[2]
        roll = sec[3] if len(sec) > 3 else 0.0
        # Compute stable tangent along spline
        if i == 0:
            tang = (centers[1] - centers[0]).normalized()
        elif i == n - 1:
            tang = (centers[-1] - centers[-2]).normalized()
        else:
            tang = (centers[i+1] - centers[i-1]).normalized()
        if tang.length < 1e-6:
            tang = Vector((0, -1, 0))
        # Build right (+X-biased) and up (+Z-biased) orthonormal basis
        ref_x = Vector((1, 0, 0))
        if abs(tang.dot(ref_x)) > 0.92:
            ref_x = Vector((0, 0, 1))
        up = tang.cross(ref_x)
        if up.length < 1e-6:
            up = Vector((0, 0, 1))
        up.normalize()
        # Keep 'up' pointing toward +Z whenever possible for spine/neck consistency
        if abs(tang.z) < 0.85 and up.z < 0:
            up = -up
        right = up.cross(tang).normalized()
        if right.x < 0 and abs(tang.x) < 0.85:
            right = -right
            up = tang.cross(right).normalized()
        if abs(roll) > 1e-5:
            cr, sr = math.cos(roll), math.sin(roll)
            r2 = right * cr + up * sr
            u2 = -right * sr + up * cr
            right, up = r2, u2

        ring = []
        for k in range(segs):
            th = (k / segs) * math.tau
            if shape_fn is not None:
                lx, lz = shape_fn(th, i, rx, rz)
            else:
                lx = math.cos(th) * rx
                lz = math.sin(th) * rz
            pt = c + right * lx + up * lz
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            kn = (k + 1) % segs
            try:
                bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            except ValueError:
                pass
    if cap_start:
        c0 = bm.verts.new(centers[0])
        r0 = rings[0]
        for k in range(segs):
            kn = (k + 1) % segs
            try:
                bm.faces.new((c0, r0[kn], r0[k]))
            except ValueError:
                pass
    if cap_end:
        c1 = bm.verts.new(centers[-1])
        r1 = rings[-1]
        for k in range(segs):
            kn = (k + 1) % segs
            try:
                bm.faces.new((c1, r1[k], r1[kn]))
            except ValueError:
                pass

def add_ellipsoid(bm, center, radii, rot_euler=(0,0,0), u_segs=14, v_segs=10):
    mat = Matrix.Translation(Vector(center)) @ Euler(rot_euler, 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0, matrix=mat)

def add_box(bm, center, size, rot_euler=(0,0,0)):
    mat = Matrix.Translation(Vector(center)) @ Euler(rot_euler, 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)

def add_lathe(bm, profile_rz, center, rot_euler=(0,0,0), segs=14):
    """Create a revolved mesh around local Z axis, placed at center."""
    mat = Matrix.Translation(Vector(center)) @ Euler(rot_euler, 'XYZ').to_matrix().to_4x4()
    rings = []
    for r, z in profile_rz:
        ring = []
        rr = max(0.001, r)
        for k in range(segs):
            th = (k / segs) * math.tau
            p = mat @ Vector((math.cos(th) * rr, math.sin(th) * rr, z))
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            kn = (k + 1) % segs
            try:
                bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            except ValueError:
                pass
    # Cap bottom & top
    cb = bm.verts.new(mat @ Vector((0, 0, profile_rz[0][1])))
    ct = bm.verts.new(mat @ Vector((0, 0, profile_rz[-1][1])))
    for k in range(segs):
        kn = (k + 1) % segs
        try:
            bm.faces.new((cb, rings[0][kn], rings[0][k]))
            bm.faces.new((ct, rings[-1][k], rings[-1][kn]))
        except ValueError:
            pass

def create_mesh_obj(name, bm):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj

def voxel_sculpt_fuse(bm_body, voxel_size=0.012, smooth_iters=5, target_tris=2000):
    """
    Fuse all anatomical torso, neck, head, shoulder, haunch & limb muscle forms into
    a SINGLE seamless, watertight clay-sculpted mesh via Voxel Remesh + Laplacian Smooth + Decimate!
    """
    obj = create_mesh_obj("BodySculpt", bm_body)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # First ensure outward normals
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Voxel Remesh seamlessly welds legs, shoulders, neck, ears & tail into continuous organic anatomy!
    rem = obj.modifiers.new("Remesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel_size
    rem.adaptivity = voxel_size * 0.25
    rem.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=rem.name)

    # Corrective smooth melts voxel micro-terracing while keeping muscle & muzzle crispness
    sm = obj.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.5
    sm.iterations = smooth_iters
    bpy.ops.object.modifier_apply(modifier=sm.name)

    # Decimate cleanly to lean game-ready triangle budget
    raw_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    if raw_tris > target_tris:
        dec = obj.modifiers.new("Decimate", "DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = max(0.01, min(1.0, target_tris / float(raw_tris)))
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)

    tri = obj.modifiers.new("Triangulate", "TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=tri.name)
    bpy.ops.object.shade_smooth()
    return obj

def finalize_part_obj(name, bm, subsurf_levels=0):
    obj = create_mesh_obj(name, bm)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    if subsurf_levels > 0:
        ss = obj.modifiers.new("Subsurf", "SUBSURF")
        ss.levels = subsurf_levels
        ss.render_levels = subsurf_levels
        bpy.ops.object.modifier_apply(modifier=ss.name)
    tri = obj.modifiers.new("Triangulate", "TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=tri.name)
    bpy.ops.object.shade_smooth()
    return obj

# ---------------------------------------------------------------------------
# Anatomical Quadruped Leg Helper (Shoulder/Thigh -> Elbow/Stifle -> Knee/Hock -> Cannon -> Fetlock -> Hoof/Paw)
# ---------------------------------------------------------------------------
def add_quadruped_leg(bm_body, bm_hoof, pts_radii, is_hoof=True, hoof_h=0.055, hoof_r=0.042):
    """
    pts_radii: list of (Vector(x,y,z), rx, rz) from top socket down to ankle/pastern.
    Optionally appends a crisp separate hoof to bm_hoof resting solidly at z = 0.0.
    """
    secs = [(p, rx, rz, 0.0) for (p, rx, rz) in pts_radii]
    add_lofted_tube(bm_body, secs, segs=12, cap_start=True, cap_end=True)
    if is_hoof and bm_hoof is not None:
        p_bot = Vector(pts_radii[-1][0])
        # Flared solid hoof with flat ground plane at z = 0.0
        prof = [
            (hoof_r * 1.12, 0.0),
            (hoof_r * 1.10, hoof_h * 0.25),
            (hoof_r * 0.92, hoof_h * 0.85),
            (hoof_r * 0.84, hoof_h * 1.15),
        ]
        add_lathe(bm_hoof, prof, (p_bot.x, p_bot.y - hoof_r * 0.12, 0.0), segs=10)
    elif not is_hoof:
        # Rounded paw pad with toe elongation forward (-Y)
        p_bot = Vector(pts_radii[-1][0])
        add_ellipsoid(bm_body, (p_bot.x, p_bot.y - hoof_r * 0.55, hoof_h * 0.48), (hoof_r * 0.92, hoof_r * 1.38, hoof_h * 0.52), u_segs=10, v_segs=8)

# ---------------------------------------------------------------------------
# Anatomical Sculptors for ALL 14 Classical Mediterranean Animals
# Each returns: (body_obj, list_of_(part_tag, obj), color_fn)
# where color_fn(pos, normal, part_tag, ao, curv) -> linear_rgb tuple
# ---------------------------------------------------------------------------
def quadruped_torso_shape(th, idx, rx, rz):
    """Anatomical ribcage/sternum/spine shaping: fuller upper back, tapered chest keel."""
    cs = math.cos(th)
    sn = math.sin(th)
    # Slight dorsal spine fullness & ventral sternum taper
    w_mod = 1.0 + 0.08 * math.sin(th) - 0.06 * max(0.0, -sn)
    return cs * rx * w_mod, sn * rz

def build_donkey(laden=False):
    bm_body = bmesh.new()
    bm_hoof = bmesh.new()
    bm_eye = bmesh.new()
    bm_mane = bmesh.new()
    bm_saddle = bmesh.new()
    bm_wicker = bmesh.new()
    bm_clay = bmesh.new()
    bm_sack = bmesh.new()
    bm_leather = bmesh.new()

    # Attic Donkey (withers ~1.06m, total height at ear tips ~1.48m, length ~1.42m)
    # Spine -> Neck -> Head -> Muzzle (facing -Y)
    spine = [
        ((0,  0.54, 0.88), 0.14, 0.15, 0.0), # rump back
        ((0,  0.42, 0.96), 0.21, 0.21, 0.0), # croup / pelvis
        ((0,  0.22, 0.93), 0.22, 0.23, 0.0), # loin / flank
        ((0, -0.02, 0.92), 0.24, 0.25, 0.0), # barrel / mid-ribcage
        ((0, -0.26, 0.95), 0.22, 0.24, 0.0), # chest / withers
        ((0, -0.44, 0.97), 0.16, 0.19, 0.0), # base of neck / chest front
        ((0, -0.55, 1.11), 0.105, 0.145, 0.0), # mid neck
        ((0, -0.64, 1.24), 0.085, 0.115, 0.0), # upper neck / poll
    ]
    add_lofted_tube(bm_body, spine, segs=18, shape_fn=quadruped_torso_shape)

    # Sculpted Donkey Head (distinctive broad forehead, sloping Roman nose, soft muzzle & jaw)
    head = [
        ((0, -0.62, 1.26), 0.085, 0.092, 0.0), # cranium / poll
        ((0, -0.71, 1.23), 0.092, 0.102, 0.0), # brow / cheek / jowl
        ((0, -0.82, 1.15), 0.068, 0.078, 0.0), # bridge of nose
        ((0, -0.92, 1.07), 0.056, 0.062, 0.0), # muzzle / nostrils
        ((0, -0.96, 1.05), 0.036, 0.038, 0.0), # lips tip
    ]
    add_lofted_tube(bm_body, head, segs=14)
    # Jawbone fullness under cheek
    add_ellipsoid(bm_body, (0, -0.71, 1.15), (0.072, 0.085, 0.068))
    # Prominent Attic Donkey Long Upright Ears!
    for sgn in (-1, 1):
        ear = [
            ((sgn * 0.052, -0.64, 1.31), 0.034, 0.028, 0.0),
            ((sgn * 0.088, -0.63, 1.41), 0.030, 0.018, 0.0),
            ((sgn * 0.112, -0.62, 1.50), 0.018, 0.010, 0.0),
            ((sgn * 0.118, -0.615, 1.54), 0.006, 0.005, 0.0),
        ]
        add_lofted_tube(bm_body, ear, segs=10)
        # Glossy eyes
        add_ellipsoid(bm_eye, (sgn * 0.074, -0.75, 1.225), (0.015, 0.018, 0.015), u_segs=8, v_segs=6)

    # Erect short donkey mane ridge + tufted donkey tail
    mane_pts = [
        ((0, -0.34, 1.14), 0.024, 0.032, 0.0),
        ((0, -0.48, 1.22), 0.024, 0.042, 0.0),
        ((0, -0.58, 1.31), 0.022, 0.040, 0.0),
        ((0, -0.64, 1.34), 0.016, 0.024, 0.0),
    ]
    add_lofted_tube(bm_mane, mane_pts, segs=8)
    tail_pts = [
        ((0, 0.56, 0.90), 0.032, 0.032, 0.0),
        ((0, 0.62, 0.78), 0.022, 0.022, 0.0),
        ((0, 0.64, 0.60), 0.018, 0.018, 0.0),
        ((0, 0.65, 0.44), 0.034, 0.036, 0.0), # dark tail tassel!
        ((0, 0.655, 0.35), 0.012, 0.012, 0.0),
    ]
    add_lofted_tube(bm_mane, tail_pts, segs=10)

    # 4 Jointed Anatomical Donkey Legs (slight natural stance asymmetry)
    for sgn in (-1, 1):
        f_off = 0.035 if sgn > 0 else -0.025
        # Shoulder + Front Leg
        add_ellipsoid(bm_body, (sgn * 0.145, -0.31, 0.85), (0.095, 0.125, 0.145))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.145, -0.31, 0.84), 0.072, 0.088),
            ((sgn * 0.140, -0.32 + f_off*0.3, 0.64), 0.052, 0.062),
            ((sgn * 0.135, -0.33 + f_off*0.6, 0.43), 0.040, 0.044), # knee
            ((sgn * 0.132, -0.32 + f_off*0.8, 0.22), 0.030, 0.033), # cannon
            ((sgn * 0.132, -0.34 + f_off,     0.07), 0.033, 0.036), # fetlock
            ((sgn * 0.132, -0.36 + f_off,     0.03), 0.034, 0.036),
        ], is_hoof=True, hoof_h=0.055, hoof_r=0.042)
        # Haunch + Hind Leg (distinctive angulated stifle -> hock -> cannon!)
        h_off = -0.03 if sgn > 0 else 0.04
        add_ellipsoid(bm_body, (sgn * 0.145, 0.38, 0.88), (0.105, 0.155, 0.165))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.148, 0.39, 0.84), 0.082, 0.110),
            ((sgn * 0.145, 0.35 + h_off*0.3, 0.64), 0.058, 0.075), # stifle
            ((sgn * 0.140, 0.45 + h_off*0.6, 0.44), 0.042, 0.052), # hock angled back!
            ((sgn * 0.135, 0.43 + h_off*0.8, 0.22), 0.030, 0.034), # cannon
            ((sgn * 0.135, 0.41 + h_off,     0.07), 0.033, 0.036),
            ((sgn * 0.135, 0.39 + h_off,     0.03), 0.034, 0.036),
        ], is_hoof=True, hoof_h=0.055, hoof_r=0.042)

    # Leather halter around muzzle & poll on BOTH standing and laden donkeys
    add_lofted_tube(bm_leather, [
        ((0, -0.89, 1.12), 0.062, 0.066, 0.0),
        ((0, -0.86, 1.14), 0.064, 0.068, 0.0),
    ], segs=12, cap_start=False, cap_end=False)
    for sgn in (-1, 1):
        add_lofted_tube(bm_leather, [
            ((sgn * 0.060, -0.87, 1.12), 0.011, 0.011, 0.0),
            ((sgn * 0.088, -0.73, 1.24), 0.011, 0.011, 0.0),
            ((sgn * 0.068, -0.62, 1.30), 0.011, 0.011, 0.0),
        ], segs=6)

    if laden:
        # Classical Wooden Sawbuck Pack-Saddle (Samari) + Woven Wicker Twin Panniers + Amphorae & Grain Sacks!
        # Padded saddle blanket over spine
        add_ellipsoid(bm_sack, (0, 0.02, 1.09), (0.26, 0.34, 0.14))
        # Wooden front & rear arched pack-trees + side rails
        for yy in (-0.19, 0.22):
            add_lofted_tube(bm_saddle, [
                ((-0.25, yy, 0.96), 0.026, 0.026, 0.0),
                ((-0.18, yy, 1.18), 0.026, 0.026, 0.0),
                (( 0.00, yy, 1.26), 0.028, 0.028, 0.0),
                (( 0.18, yy, 1.18), 0.026, 0.026, 0.0),
                (( 0.25, yy, 0.96), 0.026, 0.026, 0.0),
            ], segs=8)
        for sgn in (-1, 1):
            add_box(bm_saddle, (sgn * 0.23, 0.015, 1.06), (0.04, 0.48, 0.06))
            add_box(bm_saddle, (sgn * 0.17, 0.015, 1.17), (0.04, 0.46, 0.05))
        # Leather girth strap under belly & breast strap
        add_lofted_tube(bm_leather, [
            ((-0.25, -0.05, 0.98), 0.016, 0.016, 0.0),
            ((-0.23, -0.05, 0.72), 0.016, 0.016, 0.0),
            (( 0.00, -0.05, 0.66), 0.018, 0.018, 0.0),
            (( 0.23, -0.05, 0.72), 0.016, 0.016, 0.0),
            (( 0.25, -0.05, 0.98), 0.016, 0.016, 0.0),
        ], segs=6)
        # Twin woven wicker pannier baskets strapped snugly to left & right flanks!
        for sgn in (-1, 1):
            px = sgn * 0.33
            prof_bask = [
                (0.10, 0.00), (0.13, 0.06), (0.16, 0.23),
                (0.175, 0.38), (0.18, 0.43), (0.15, 0.44), (0.13, 0.36),
            ]
            # Slight outward tilt hugging donkey ribs
            add_lathe(bm_wicker, prof_bask, (px, 0.02, 0.74), rot_euler=(0.0, sgn * 0.10, 0.0), segs=12)
            # Second smaller rear wicker basket on each side
            add_lathe(bm_wicker, [(r*0.74, z*0.76) for r, z in prof_bask], (sgn * 0.295, 0.28, 0.78), rot_euler=(0.0, sgn * 0.12, 0.0), segs=10)
            # Terracotta Attic amphora nestled upright inside each main pannier!
            prof_amp = [
                (0.03, 0.00), (0.090, 0.12), (0.098, 0.23),
                (0.045, 0.33), (0.040, 0.42), (0.058, 0.46), (0.042, 0.47),
            ]
            add_lathe(bm_clay, prof_amp, (px + sgn * 0.015, -0.01, 0.93), rot_euler=(0.08, sgn * 0.16, 0.0), segs=10)
            # Second angled jug/amphora in rear basket
            add_lathe(bm_clay, [(r*0.78, z*0.78) for r, z in prof_amp], (sgn * 0.30, 0.27, 0.93), rot_euler=(-0.14, sgn * 0.18, 0.0), segs=10)
        # Bulging tied burlap grain/olive sack slung across top of pack-saddle!
        add_ellipsoid(bm_sack, (0.0, 0.04, 1.29), (0.22, 0.19, 0.12), rot_euler=(0.06, 0.04, 0.15), u_segs=12, v_segs=8)
        add_ellipsoid(bm_sack, (0.04, -0.13, 1.25), (0.16, 0.12, 0.09), rot_euler=(-0.1, 0.08, -0.2), u_segs=10, v_segs=8)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.014, smooth_iters=5, target_tris=1550 if laden else 2000)
    parts = [
        ("hoof", finalize_part_obj("Hooves", bm_hoof)),
        ("eye", finalize_part_obj("Eyes", bm_eye)),
        ("mane", finalize_part_obj("ManeTail", bm_mane)),
        ("leather", finalize_part_obj("Leather", bm_leather)),
    ]
    if laden:
        parts.extend([
            ("saddle", finalize_part_obj("Saddle", bm_saddle)),
            ("wicker", finalize_part_obj("Wicker", bm_wicker)),
            ("clay", finalize_part_obj("Amphorae", bm_clay)),
            ("sack", finalize_part_obj("Sacks", bm_sack)),
        ])

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 7.5, p.y * 7.5, p.z * 7.5)
        if tag == "hoof":    return srgb_to_lin((0.11, 0.10, 0.09))
        if tag == "eye":
            glint = smoothstep(0.42, 0.78, n.z) * smoothstep(-0.10, -0.55, n.y)
            return srgb_to_lin(mix3((0.04, 0.03, 0.025), (0.68, 0.62, 0.54), glint * 0.75))
        if tag == "mane":    return srgb_to_lin((0.16, 0.13, 0.11))
        if tag == "leather": return srgb_to_lin((0.24, 0.14, 0.08))
        if tag == "saddle":  return srgb_to_lin(mix3((0.34, 0.22, 0.13), (0.48, 0.34, 0.21), ns))
        if tag == "wicker":
            weave = 0.5 + 0.5 * math.sin(p.z * 74.0) * math.cos(p.y * 48.0)
            return srgb_to_lin(mix3((0.46, 0.33, 0.17), (0.77, 0.60, 0.34), 0.62 * weave + 0.38 * ns))
        if tag == "clay":    return srgb_to_lin(mix3((0.64, 0.32, 0.19), (0.78, 0.44, 0.27), ns))
        if tag == "sack":    return srgb_to_lin(mix3((0.66, 0.58, 0.44), (0.79, 0.72, 0.58), ns))
        # Warm Attic dun-taupe donkey coat with pale cream muzzle/belly & iconic dark dorsal stripe + shoulder cross!
        coat = mix3((0.54, 0.48, 0.41), (0.68, 0.61, 0.53), ns)
        # Pale creamy belly & inner legs
        belly = smoothstep(0.86, 0.66, p.z) * smoothstep(-0.1, -0.65, n.z)
        coat = mix3(coat, (0.79, 0.74, 0.65), belly * 0.78)
        # Soft whitish-cream donkey muzzle & eye-ring!
        muzzle = smoothstep(-0.78, -0.90, p.y) * smoothstep(1.24, 1.07, p.z)
        coat = mix3(coat, (0.83, 0.78, 0.70), muzzle * 0.85)
        # Velvety dark nostril/lip tip
        nose = smoothstep(-0.88, -0.95, p.y) * smoothstep(1.16, 1.04, p.z)
        coat = mix3(coat, (0.14, 0.12, 0.11), nose * 0.88)
        # Iconic donkey dark dorsal eel-stripe + shoulder cross!
        dorsal = smoothstep(0.06, 0.018, abs(p.x)) * smoothstep(0.88, 1.05, p.z) * smoothstep(0.55, 0.35, p.y) * smoothstep(-0.60, -0.38, p.y)
        cross = smoothstep(0.055, 0.015, abs(p.y + 0.28)) * smoothstep(0.75, 1.05, p.z) * smoothstep(0.26, 0.10, abs(p.x))
        coat = mix3(coat, (0.20, 0.17, 0.14), max(dorsal, cross * 0.82) * 0.82)
        # Crisp dark ear tips & upper margins + dark lower fetlock/hoof coronet shading
        ear_tip = smoothstep(1.36, 1.50, p.z)
        coat = mix3(coat, (0.16, 0.13, 0.11), ear_tip * 0.84)
        fetlock = smoothstep(0.14, 0.05, p.z)
        coat = mix3(coat, (0.26, 0.22, 0.19), fetlock * 0.65)
        return srgb_to_lin(coat)

    return body_obj, parts, color_fn

def build_goat(grazing=False):
    bm_body = bmesh.new()
    bm_hoof = bmesh.new()
    bm_horn = bmesh.new()
    bm_eye = bmesh.new()

    # Lean agile Mediterranean Goat (withers ~0.68m, length ~0.92m)
    spine = [
        ((0,  0.38, 0.61), 0.085, 0.095, 0.0),
        ((0,  0.26, 0.66), 0.130, 0.135, 0.0),
        ((0,  0.08, 0.64), 0.138, 0.148, 0.0),
        ((0, -0.10, 0.63), 0.145, 0.155, 0.0),
        ((0, -0.26, 0.66), 0.125, 0.142, 0.0),
    ]
    if grazing:
        neck_head = [
            ((0, -0.38, 0.56), 0.082, 0.098, 0.0),
            ((0, -0.49, 0.41), 0.068, 0.080, 0.0),
            ((0, -0.57, 0.27), 0.064, 0.072, 0.0), # cranium lowered
            ((0, -0.63, 0.16), 0.044, 0.050, 0.0), # bridge
            ((0, -0.66, 0.08), 0.030, 0.032, 0.0), # grazing muzzle right near ground!
        ]
        head_c = Vector((0, -0.57, 0.27))
        horn_rot = (0.52, 0.0, 0.0)
        ear_z = 0.29
        ear_y = -0.54
        eye_p = (0.046, -0.60, 0.23)
    else:
        neck_head = [
            ((0, -0.36, 0.72), 0.082, 0.098, 0.0),
            ((0, -0.42, 0.84), 0.064, 0.078, 0.0),
            ((0, -0.46, 0.92), 0.064, 0.070, 0.0), # cranium
            ((0, -0.56, 0.87), 0.044, 0.050, 0.0), # snout bridge
            ((0, -0.64, 0.82), 0.028, 0.030, 0.0), # muzzle
        ]
        head_c = Vector((0, -0.46, 0.92))
        horn_rot = (0.0, 0.0, 0.0)
        ear_z = 0.92
        ear_y = -0.45
        eye_p = (0.052, -0.51, 0.905)

    add_lofted_tube(bm_body, spine + neck_head, segs=16, shape_fn=quadruped_torso_shape)

    # Chin beard tuft!
    if grazing:
        add_ellipsoid(bm_body, (0, -0.58, 0.12), (0.024, 0.032, 0.045))
    else:
        add_ellipsoid(bm_body, (0, -0.57, 0.76), (0.024, 0.032, 0.052))

    # Alert outward-flaring ears & sweeping Aegean scimitar curved horns!
    for sgn in (-1, 1):
        ear = [
            ((sgn * 0.046, ear_y, ear_z), 0.022, 0.015, 0.0),
            ((sgn * 0.115, ear_y - 0.02, ear_z - 0.01), 0.020, 0.010, 0.0),
            ((sgn * 0.155, ear_y - 0.03, ear_z - 0.02), 0.008, 0.005, 0.0),
        ]
        add_lofted_tube(bm_body, ear, segs=8)
        add_ellipsoid(bm_eye, (sgn * eye_p[0], eye_p[1], eye_p[2]), (0.012, 0.014, 0.012), u_segs=8, v_segs=6)
        # Sweeping backward curved goat horn
        rm = Euler(horn_rot, 'XYZ').to_matrix()
        h_local = [
            (Vector((sgn * 0.028, 0.00, 0.045)), 0.022),
            (Vector((sgn * 0.052, 0.05, 0.115)), 0.018),
            (Vector((sgn * 0.088, 0.13, 0.155)), 0.014),
            (Vector((sgn * 0.118, 0.21, 0.145)), 0.009),
            (Vector((sgn * 0.132, 0.26, 0.115)), 0.004),
        ]
        h_secs = [(head_c + rm @ pt, r, r * 1.15, 0.0) for pt, r in h_local]
        add_lofted_tube(bm_horn, h_secs, segs=8)

    # Short pert upturned goat tail
    add_lofted_tube(bm_body, [
        ((0, 0.39, 0.63), 0.028, 0.028, 0.0),
        ((0, 0.45, 0.68), 0.022, 0.020, 0.0),
        ((0, 0.48, 0.74), 0.012, 0.010, 0.0),
    ], segs=8)

    # 4 Slender agile jointed goat legs
    for sgn in (-1, 1):
        fo = (-0.06 if sgn > 0 else 0.02) if grazing else (0.025 if sgn > 0 else -0.02)
        add_ellipsoid(bm_body, (sgn * 0.095, -0.22, 0.58), (0.058, 0.075, 0.092))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.095, -0.22, 0.56), 0.044, 0.052),
            ((sgn * 0.092, -0.23 + fo*0.4, 0.40), 0.032, 0.038),
            ((sgn * 0.090, -0.24 + fo*0.7, 0.26), 0.024, 0.026),
            ((sgn * 0.090, -0.23 + fo*0.9, 0.12), 0.019, 0.021),
            ((sgn * 0.090, -0.24 + fo,     0.03), 0.022, 0.024),
        ], is_hoof=True, hoof_h=0.040, hoof_r=0.028)
        ho = -0.02 if sgn > 0 else 0.03
        add_ellipsoid(bm_body, (sgn * 0.098, 0.25, 0.60), (0.064, 0.092, 0.100))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.098, 0.26, 0.57), 0.052, 0.068),
            ((sgn * 0.096, 0.23 + ho*0.3, 0.42), 0.036, 0.048),
            ((sgn * 0.094, 0.30 + ho*0.6, 0.27), 0.025, 0.032),
            ((sgn * 0.092, 0.28 + ho*0.85, 0.12), 0.019, 0.021),
            ((sgn * 0.092, 0.27 + ho,     0.03), 0.022, 0.024),
        ], is_hoof=True, hoof_h=0.040, hoof_r=0.028)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.010, smooth_iters=5, target_tris=1850)
    parts = [
        ("hoof", finalize_part_obj("Hooves", bm_hoof)),
        ("horn", finalize_part_obj("Horns", bm_horn)),
        ("eye",  finalize_part_obj("Eyes", bm_eye)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 8.0, p.y * 8.0, p.z * 8.0)
        if tag == "hoof": return srgb_to_lin((0.16, 0.14, 0.12))
        if tag == "eye":  return srgb_to_lin((0.18, 0.14, 0.06))
        if tag == "horn": return srgb_to_lin(mix3((0.46, 0.38, 0.28), (0.24, 0.20, 0.16), smoothstep(0.10, 0.25, abs(p.x) + (p.y + 0.5)*0.4)))
        # Dappled Mediterranean cream-and-chestnut goat coat
        patch = smoothstep(0.42, 0.64, fbm3(p.x * 3.8 + 1.1, p.y * 3.8, p.z * 3.8))
        base = mix3((0.78, 0.72, 0.61), (0.48, 0.34, 0.23), patch * 0.72)
        # Darker lower stockings & facial blaze
        legs = smoothstep(0.26, 0.08, p.z)
        base = mix3(base, (0.34, 0.26, 0.20), legs * 0.45)
        return srgb_to_lin(mix3(base, (0.86, 0.81, 0.72), ns * 0.15))

    return body_obj, parts, color_fn

def build_sheep_grazing():
    bm_body = bmesh.new()
    bm_hoof = bmesh.new()
    bm_eye = bmesh.new()

    # Thick woolly Attic sheep barrel built from overlapping organic fleece lobes (reads as fleece, NOT smooth egg!)
    spine = [
        ((0,  0.38, 0.59), 0.13, 0.13, 0.0),
        ((0,  0.24, 0.64), 0.21, 0.21, 0.0),
        ((0,  0.04, 0.64), 0.23, 0.23, 0.0),
        ((0, -0.16, 0.64), 0.22, 0.22, 0.0),
        ((0, -0.32, 0.61), 0.16, 0.17, 0.0),
        ((0, -0.44, 0.49), 0.11, 0.12, 0.0),
        ((0, -0.54, 0.34), 0.075, 0.082, 0.0),
        ((0, -0.62, 0.21), 0.055, 0.060, 0.0), # sheep head grazing
        ((0, -0.67, 0.12), 0.036, 0.038, 0.0), # dark muzzle
    ]
    add_lofted_tube(bm_body, spine, segs=16)
    # Sculpted wool fleece tufts enveloping ribs, shoulders, neck & rump for lush curly Aegean sheep wool!
    fleece_blobs = [
        (0.15, 0.22, 0.67, 0.13), (-0.15, 0.22, 0.67, 0.13),
        (0.17, 0.04, 0.65, 0.14), (-0.17, 0.04, 0.65, 0.14),
        (0.16, -0.15, 0.65, 0.13), (-0.16, -0.15, 0.65, 0.13),
        (0.11, -0.32, 0.59, 0.12), (-0.11, -0.32, 0.59, 0.12),
        (0.00, 0.14, 0.78, 0.14), (0.00, -0.06, 0.78, 0.14),
        (0.00, -0.25, 0.74, 0.13), (0.00, 0.35, 0.66, 0.13),
        (0.00, -0.40, 0.56, 0.11),
        (0.12, 0.28, 0.54, 0.11), (-0.12, 0.28, 0.54, 0.11),
        (0.12, -0.20, 0.52, 0.11), (-0.12, -0.20, 0.52, 0.11),
    ]
    for fx, fy, fz, fr in fleece_blobs:
        add_ellipsoid(bm_body, (fx, fy, fz), (fr, fr * 1.15, fr * 0.96), u_segs=10, v_segs=8)
    # Woolly hanging tail
    add_lofted_tube(bm_body, [
        ((0, 0.42, 0.60), 0.048, 0.044, 0.0),
        ((0, 0.46, 0.48), 0.042, 0.038, 0.0),
        ((0, 0.47, 0.38), 0.028, 0.025, 0.0),
    ], segs=8)
    # Drooping sheep ears & dark eyes
    for sgn in (-1, 1):
        add_lofted_tube(bm_body, [
            ((sgn * 0.055, -0.55, 0.32), 0.022, 0.015, 0.0),
            ((sgn * 0.115, -0.56, 0.27), 0.022, 0.012, 0.0),
            ((sgn * 0.135, -0.57, 0.22), 0.010, 0.006, 0.0),
        ], segs=8)
        add_ellipsoid(bm_eye, (sgn * 0.052, -0.60, 0.24), (0.011, 0.013, 0.011), u_segs=8, v_segs=6)
    # 4 Slender dark-stockinged legs emerging cleanly from dense wool skirt
    for sgn in (-1, 1):
        fo = -0.04 if sgn > 0 else 0.03
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.115, -0.22, 0.48), 0.046, 0.052),
            ((sgn * 0.110, -0.23 + fo*0.5, 0.30), 0.028, 0.030),
            ((sgn * 0.108, -0.24 + fo*0.8, 0.14), 0.021, 0.023),
            ((sgn * 0.108, -0.25 + fo,     0.03), 0.023, 0.025),
        ], is_hoof=True, hoof_h=0.038, hoof_r=0.028)
        ho = 0.02 if sgn > 0 else -0.03
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.118, 0.26, 0.49), 0.052, 0.062),
            ((sgn * 0.112, 0.30 + ho*0.5, 0.30), 0.029, 0.034),
            ((sgn * 0.110, 0.28 + ho*0.8, 0.14), 0.021, 0.023),
            ((sgn * 0.110, 0.27 + ho,     0.03), 0.023, 0.025),
        ], is_hoof=True, hoof_h=0.038, hoof_r=0.028)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.011, smooth_iters=4, target_tris=2100)
    parts = [
        ("hoof", finalize_part_obj("Hooves", bm_hoof)),
        ("eye",  finalize_part_obj("Eyes", bm_eye)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 14.0, p.y * 14.0, p.z * 14.0)
        if tag == "hoof": return srgb_to_lin((0.15, 0.13, 0.12))
        if tag == "eye":  return srgb_to_lin((0.06, 0.05, 0.04))
        # Creamy sun-warmed raw Attic wool fleece vs dark charcoal-brown face/ears/lower legs!
        is_face = smoothstep(-0.50, -0.58, p.y)
        is_leg = smoothstep(0.41, 0.31, p.z) * (1.0 - smoothstep(-0.48, -0.56, p.y))
        wool = mix3((0.76, 0.70, 0.59), (0.90, 0.86, 0.78), ns * 0.65 + curv * 0.35)
        # Dusty ochre ground-stain along lower wool belly
        wool = mix3(wool, (0.64, 0.55, 0.42), smoothstep(0.54, 0.40, p.z) * 0.50)
        dark = mix3((0.24, 0.20, 0.17), (0.34, 0.28, 0.23), ns)
        return srgb_to_lin(mix3(wool, dark, max(is_face, is_leg * 0.88)))

    return body_obj, parts, color_fn

def build_dog(resting=False):
    bm_body = bmesh.new()
    bm_eye = bmesh.new()
    bm_collar = bmesh.new()

    if not resting:
        # Classical Laconian Hound: deep athletic ribcage, sleek tucked waist, arched neck, refined hound snout, curved tail!
        spine = [
            ((0,  0.38, 0.52), 0.075, 0.085, 0.0), # croup
            ((0,  0.24, 0.55), 0.105, 0.115, 0.0), # pelvis
            ((0,  0.07, 0.52), 0.082, 0.088, 0.0), # tucked-up athletic waist!
            ((0, -0.10, 0.52), 0.112, 0.145, 0.0), # deep hound ribcage!
            ((0, -0.26, 0.55), 0.105, 0.135, 0.0), # chest / shoulders
            ((0, -0.35, 0.64), 0.068, 0.078, 0.0), # muscular neck
            ((0, -0.40, 0.73), 0.058, 0.064, 0.0), # upper neck
        ]
        add_lofted_tube(bm_body, spine, segs=16, shape_fn=quadruped_torso_shape)
        # Refined sighthound head & long tapering snout
        head = [
            ((0, -0.39, 0.76), 0.058, 0.060, 0.0), # skull
            ((0, -0.47, 0.76), 0.056, 0.055, 0.0), # brow / stop
            ((0, -0.57, 0.735), 0.036, 0.038, 0.0), # bridge
            ((0, -0.65, 0.72), 0.024, 0.025, 0.0), # nose tip
        ]
        add_lofted_tube(bm_body, head, segs=12)
        # Semi-pricked Laconian hound ears + eyes
        for sgn in (-1, 1):
            add_lofted_tube(bm_body, [
                ((sgn * 0.044, -0.41, 0.80), 0.022, 0.015, 0.0),
                ((sgn * 0.068, -0.42, 0.86), 0.018, 0.010, 0.0),
                ((sgn * 0.082, -0.45, 0.84), 0.010, 0.006, 0.0),
            ], segs=8)
            add_ellipsoid(bm_eye, (sgn * 0.041, -0.495, 0.772), (0.0115, 0.013, 0.0115), u_segs=8, v_segs=6)
        # Graceful curved sickle hound tail
        add_lofted_tube(bm_body, [
            ((0, 0.39, 0.53), 0.028, 0.028, 0.0),
            ((0, 0.49, 0.48), 0.020, 0.020, 0.0),
            ((0, 0.58, 0.52), 0.016, 0.016, 0.0),
            ((0, 0.64, 0.62), 0.012, 0.012, 0.0),
            ((0, 0.65, 0.70), 0.007, 0.007, 0.0),
        ], segs=8)
        # 4 Muscular Laconian Hound Legs w/ solid forearms, hocks & grounded paws (ZERO toothpick legs!)
        for sgn in (-1, 1):
            fo = 0.03 if sgn > 0 else -0.025
            add_ellipsoid(bm_body, (sgn * 0.080, -0.22, 0.49), (0.064, 0.085, 0.102))
            add_quadruped_leg(bm_body, None, [
                ((sgn * 0.082, -0.22, 0.48), 0.052, 0.064),
                ((sgn * 0.078, -0.21 + fo*0.4, 0.32), 0.038, 0.044),
                ((sgn * 0.076, -0.23 + fo*0.7, 0.16), 0.030, 0.034),
                ((sgn * 0.076, -0.24 + fo,     0.040), 0.029, 0.032),
            ], is_hoof=False, hoof_h=0.048, hoof_r=0.040)
            ho = -0.025 if sgn > 0 else 0.035
            add_ellipsoid(bm_body, (sgn * 0.088, 0.25, 0.50), (0.074, 0.112, 0.118))
            add_quadruped_leg(bm_body, None, [
                ((sgn * 0.088, 0.26, 0.48), 0.062, 0.084),
                ((sgn * 0.086, 0.22 + ho*0.3, 0.34), 0.046, 0.060),
                ((sgn * 0.084, 0.33 + ho*0.6, 0.20), 0.034, 0.042),
                ((sgn * 0.082, 0.30 + ho*0.85, 0.09), 0.028, 0.032),
                ((sgn * 0.082, 0.28 + ho,     0.040), 0.029, 0.032),
            ], is_hoof=False, hoof_h=0.048, hoof_r=0.040)
        # Simple leather neck collar
        add_lofted_tube(bm_collar, [
            ((0, -0.34, 0.62), 0.074, 0.082, 0.0),
            ((0, -0.37, 0.66), 0.070, 0.078, 0.0),
        ], segs=12, cap_start=False, cap_end=False)
    else:
        # Sunbathing / resting Athenian street hound in graceful Sphinx pose (chest/belly grounded at z=0!)
        spine = [
            (( 0.04,  0.34, 0.13), 0.10, 0.11, 0.0), # haunch tucked slightly left
            (( 0.02,  0.18, 0.15), 0.12, 0.125, 0.0),
            (( 0.00,  0.00, 0.14), 0.11, 0.115, 0.0),
            (( 0.00, -0.18, 0.16), 0.125, 0.135, 0.0), # chest resting on ground
            ((-0.02, -0.28, 0.26), 0.070, 0.076, 0.0), # raised alert neck!
            ((-0.04, -0.32, 0.35), 0.060, 0.062, 0.0),
        ]
        add_lofted_tube(bm_body, spine, segs=16)
        # Alert head turned gently (~18 deg)
        head = [
            ((-0.04, -0.31, 0.38), 0.058, 0.058, 0.0),
            ((-0.07, -0.39, 0.375), 0.054, 0.052, 0.0),
            ((-0.11, -0.49, 0.345), 0.035, 0.036, 0.0),
            ((-0.13, -0.56, 0.33), 0.023, 0.024, 0.0),
        ]
        add_lofted_tube(bm_body, head, segs=12)
        for sgn in (-1, 1):
            add_lofted_tube(bm_body, [
                ((-0.04 + sgn * 0.044, -0.33, 0.42), 0.020, 0.014, 0.0),
                ((-0.05 + sgn * 0.072, -0.34, 0.46), 0.017, 0.009, 0.0),
                ((-0.06 + sgn * 0.088, -0.37, 0.43), 0.010, 0.006, 0.0),
            ], segs=8)
            add_ellipsoid(bm_eye, (-0.075 + sgn * 0.039, -0.415, 0.388), (0.0115, 0.0125, 0.0115), u_segs=8, v_segs=6)
        # Front forelegs stretched peacefully forward on ground
        for sgn in (-1, 1):
            add_lofted_tube(bm_body, [
                ((sgn * 0.095, -0.22, 0.14), 0.045, 0.048, 0.0),
                ((sgn * 0.105, -0.34, 0.06), 0.032, 0.030, 0.0),
                ((sgn * 0.095, -0.48, 0.038), 0.026, 0.024, 0.0),
                ((sgn * 0.090, -0.55, 0.030), 0.032, 0.022, 0.0), # resting paw
            ], segs=10)
        # Folded hind haunches & curled tail hugging right flank
        add_ellipsoid(bm_body, ( 0.12, 0.24, 0.10), (0.085, 0.145, 0.088))
        add_ellipsoid(bm_body, (-0.10, 0.26, 0.08), (0.078, 0.125, 0.075))
        add_lofted_tube(bm_body, [
            (( 0.06, 0.38, 0.08), 0.026, 0.026, 0.0),
            (( 0.18, 0.34, 0.05), 0.022, 0.020, 0.0),
            (( 0.22, 0.18, 0.04), 0.018, 0.016, 0.0),
            (( 0.18, 0.04, 0.035), 0.012, 0.011, 0.0),
        ], segs=8)
        add_lofted_tube(bm_collar, [
            ((-0.015, -0.26, 0.23), 0.076, 0.080, 0.0),
            ((-0.030, -0.29, 0.27), 0.072, 0.076, 0.0),
        ], segs=12, cap_start=False, cap_end=False)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.010, smooth_iters=5, target_tris=1900)
    parts = [
        ("eye",    finalize_part_obj("Eyes", bm_eye)),
        ("collar", finalize_part_obj("Collar", bm_collar)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 9.0, p.y * 9.0, p.z * 9.0)
        if tag == "eye":
            glint = smoothstep(0.38, 0.78, n.z) * smoothstep(-0.08, -0.58, n.y)
            return srgb_to_lin(mix3((0.04, 0.025, 0.02), (0.72, 0.66, 0.56), glint * 0.80))
        if tag == "collar":
            clasp = smoothstep(0.028, 0.010, abs(p.x)) * smoothstep(-0.20, -0.70, n.y)
            return srgb_to_lin(mix3((0.44, 0.14, 0.10), (0.76, 0.58, 0.24), clasp * 0.85))
        # Rich brindle-fawn Mediterranean Laconian hound coat with subtle brindle striping, warm chest & crisp facial mask!
        brindle = 0.5 + 0.5 * math.sin((p.y * 28.0 + p.z * 14.0) + ns * 4.5)
        coat = mix3((0.72, 0.52, 0.31), (0.46, 0.29, 0.16), brindle * 0.45 + ns * 0.35)
        # Richer darker dorsal saddle along back & haunches ONLY (strictly excludes head/forehead!)
        back_y_gate = smoothstep(-0.22, -0.04, p.y) if resting else smoothstep(-0.28, -0.10, p.y)
        saddle = smoothstep(0.11, 0.02, abs(p.x)) * smoothstep(0.32, 0.65, n.z) * back_y_gate
        coat = mix3(coat, (0.28, 0.17, 0.10), saddle * 0.56)
        # Cream chest & belly underside
        pale = smoothstep(-0.08, -0.60, n.z)
        coat = mix3(coat, (0.86, 0.79, 0.67), pale * 0.72)
        # Expressive soft dark Laconian hound muzzle mask (strictly forward of eyes!) + charcoal wet nose leather
        head_z_lo = 0.27 if resting else 0.66
        if resting:
            mask = smoothstep(-0.46, -0.54, p.y) * smoothstep(head_z_lo, head_z_lo + 0.05, p.z)
            nose_tip = smoothstep(-0.525, -0.565, p.y) * smoothstep(head_z_lo, head_z_lo + 0.05, p.z)
        else:
            mask = smoothstep(-0.52, -0.62, p.y) * smoothstep(head_z_lo, head_z_lo + 0.05, p.z)
            nose_tip = smoothstep(-0.61, -0.655, p.y) * smoothstep(head_z_lo, head_z_lo + 0.05, p.z)
        coat = mix3(coat, (0.20, 0.14, 0.11), mask * 0.72)
        coat = mix3(coat, (0.06, 0.045, 0.04), nose_tip * 0.90)
        # Dark-tipped semi-pricked hound ears + soft shadowed ear interior
        ear_z_lo = 0.415 if resting else 0.795
        ear_z_hi = 0.465 if resting else 0.860
        ear_tip = smoothstep(ear_z_lo, ear_z_hi, p.z) * smoothstep(0.030, 0.065, abs(p.x + (0.045 if resting else 0.0)))
        coat = mix3(coat, (0.17, 0.12, 0.09), ear_tip * 0.82)
        # Grounded darker lower paws / toes (subtle earth-contact paw shading so feet read crisp on cobbles & gravel!)
        if not resting:
            paw_shade = smoothstep(0.085, 0.015, p.z)
            coat = mix3(coat, (0.24, 0.16, 0.11), paw_shade * 0.62)
        else:
            paw_shade = smoothstep(-0.44, -0.54, p.y) * smoothstep(0.08, 0.02, p.z)
            coat = mix3(coat, (0.24, 0.16, 0.11), paw_shade * 0.58)
        return srgb_to_lin(coat)

    return body_obj, parts, color_fn

def build_horse_standing():
    bm_body = bmesh.new()
    bm_hoof = bmesh.new()
    bm_eye = bmesh.new()
    bm_mane = bmesh.new()
    bm_cloth = bmesh.new()
    bm_leather = bmesh.new()
    bm_bronze = bmesh.new()

    # Classical Greek Cavalry / Parthenon Frieze Horse (withers ~1.46m, poll ~1.88m, length ~2.05m)
    spine = [
        ((0,  0.78, 1.24), 0.19, 0.21, 0.0), # croup rear
        ((0,  0.58, 1.38), 0.28, 0.27, 0.0), # muscular croup
        ((0,  0.26, 1.32), 0.26, 0.26, 0.0), # loin
        ((0, -0.08, 1.31), 0.30, 0.32, 0.0), # deep ribcage
        ((0, -0.40, 1.39), 0.28, 0.31, 0.0), # strong withers & chest!
        ((0, -0.60, 1.40), 0.21, 0.26, 0.0), # chest breast
        ((0, -0.74, 1.56), 0.145, 0.20, 0.0), # proud arched Greek neck!
        ((0, -0.84, 1.74), 0.115, 0.155, 0.0), # upper crest
        ((0, -0.92, 1.84), 0.095, 0.112, 0.0), # poll
    ]
    add_lofted_tube(bm_body, spine, segs=20, shape_fn=quadruped_torso_shape)

    # Chiseled Classical Horse Head (noble jawline, refined tapering bridge, flared nostrils)
    head = [
        ((0, -0.90, 1.84), 0.098, 0.105, 0.0), # poll
        ((0, -0.99, 1.78), 0.108, 0.122, 0.0), # cheek/jowl
        ((0, -1.11, 1.65), 0.072, 0.085, 0.0), # nasal bridge
        ((0, -1.21, 1.53), 0.056, 0.062, 0.0), # muzzle/nostrils
        ((0, -1.25, 1.49), 0.036, 0.036, 0.0), # velvet lips
    ]
    add_lofted_tube(bm_body, head, segs=16)
    add_ellipsoid(bm_body, (0, -0.96, 1.69), (0.082, 0.100, 0.085)) # crisp curved jaw jowl!
    # Alert pointed horse ears & expressive eyes
    for sgn in (-1, 1):
        add_lofted_tube(bm_body, [
            ((sgn * 0.055, -0.90, 1.90), 0.028, 0.024, 0.0),
            ((sgn * 0.072, -0.92, 1.98), 0.020, 0.014, 0.0),
            ((sgn * 0.078, -0.94, 2.04), 0.006, 0.005, 0.0),
        ], segs=8)
        add_ellipsoid(bm_eye, (sgn * 0.088, -1.03, 1.765), (0.017, 0.020, 0.017), u_segs=8, v_segs=6)

    # Sculpted Classical Greek Mane Ridge + Thick Flowing Tail!
    add_lofted_tube(bm_mane, [
        ((0, -0.44, 1.56), 0.030, 0.045, 0.0),
        ((0, -0.60, 1.66), 0.036, 0.062, 0.0),
        ((0, -0.74, 1.81), 0.036, 0.068, 0.0),
        ((0, -0.85, 1.92), 0.032, 0.055, 0.0),
        ((0, -0.93, 1.92), 0.022, 0.032, 0.0),
    ], segs=10)
    add_lofted_tube(bm_mane, [
        ((0, 0.80, 1.32), 0.055, 0.055, 0.0),
        ((0, 0.92, 1.18), 0.062, 0.065, 0.0),
        ((0, 0.96, 0.94), 0.072, 0.075, 0.0),
        ((0, 0.95, 0.66), 0.065, 0.068, 0.0),
        ((0, 0.92, 0.44), 0.036, 0.038, 0.0),
        ((0, 0.90, 0.34), 0.012, 0.012, 0.0),
    ], segs=12)

    # 4 Noble Sculpted Horse Legs (slight contrapposto stance: left fore slightly forward, right hind poised!)
    for sgn in (-1, 1):
        fo = 0.07 if sgn > 0 else -0.05
        add_ellipsoid(bm_body, (sgn * 0.185, -0.46, 1.24), (0.125, 0.165, 0.195))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.185, -0.46, 1.22), 0.095, 0.118),
            ((sgn * 0.175, -0.47 + fo*0.3, 0.92), 0.066, 0.080), # forearm
            ((sgn * 0.170, -0.48 + fo*0.6, 0.58), 0.048, 0.052), # knee
            ((sgn * 0.165, -0.47 + fo*0.8, 0.30), 0.036, 0.040), # cannon
            ((sgn * 0.165, -0.49 + fo*0.95, 0.12), 0.042, 0.044), # fetlock
            ((sgn * 0.165, -0.52 + fo,     0.04), 0.044, 0.046), # pastern
        ], is_hoof=True, hoof_h=0.072, hoof_r=0.056)
        ho = -0.06 if sgn > 0 else 0.07
        add_ellipsoid(bm_body, (sgn * 0.195, 0.55, 1.26), (0.145, 0.215, 0.225))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.195, 0.56, 1.20), 0.112, 0.150),
            ((sgn * 0.188, 0.51 + ho*0.3, 0.92), 0.078, 0.105), # stifle/gaskin
            ((sgn * 0.180, 0.65 + ho*0.6, 0.60), 0.052, 0.066), # hock
            ((sgn * 0.172, 0.62 + ho*0.8, 0.30), 0.036, 0.042), # cannon
            ((sgn * 0.172, 0.59 + ho*0.95, 0.12), 0.042, 0.044),
            ((sgn * 0.172, 0.56 + ho,     0.04), 0.044, 0.046),
        ], is_hoof=True, hoof_h=0.072, hoof_r=0.056)

    # Classical Athenian Dyed Wool Saddlecloth (Ephippion draped gracefully down both flanks!)
    cloth_secs = [
        ((0,  0.34, 1.24), 0.32, 0.36, 0.0),
        ((0,  0.12, 1.22), 0.34, 0.38, 0.0),
        ((0, -0.10, 1.22), 0.35, 0.39, 0.0),
        ((0, -0.28, 1.27), 0.32, 0.36, 0.0),
    ]
    add_lofted_tube(bm_cloth, cloth_secs, segs=16, shape_fn=lambda th, i, rx, rz: (math.cos(th)*rx, max(-0.22, math.sin(th))*rz))
    # Leather belly girth + breastplate + Classical bridle w/ bronze cheek-bosses
    add_lofted_tube(bm_leather, [
        ((-0.32, -0.12, 1.34), 0.018, 0.018, 0.0),
        ((-0.31, -0.12, 1.00), 0.018, 0.018, 0.0),
        (( 0.00, -0.12, 0.96), 0.020, 0.020, 0.0),
        (( 0.31, -0.12, 1.00), 0.018, 0.018, 0.0),
        (( 0.32, -0.12, 1.34), 0.018, 0.018, 0.0),
    ], segs=6)
    add_lofted_tube(bm_leather, [
        ((0, -1.16, 1.59), 0.068, 0.072, 0.0),
        ((0, -1.13, 1.62), 0.070, 0.074, 0.0),
    ], segs=12, cap_start=False, cap_end=False)
    for sgn in (-1, 1):
        add_lofted_tube(bm_leather, [
            ((sgn * 0.066, -1.14, 1.59), 0.012, 0.012, 0.0),
            ((sgn * 0.104, -0.99, 1.76), 0.012, 0.012, 0.0),
            ((sgn * 0.082, -0.90, 1.87), 0.012, 0.012, 0.0),
        ], segs=6)
        # Reins draping gently back toward withers
        add_lofted_tube(bm_leather, [
            ((sgn * 0.068, -1.15, 1.56), 0.010, 0.010, 0.0),
            ((sgn * 0.135, -0.78, 1.46), 0.010, 0.010, 0.0),
            ((sgn * 0.145, -0.35, 1.56), 0.010, 0.010, 0.0),
        ], segs=6)
        add_ellipsoid(bm_bronze, (sgn * 0.072, -1.15, 1.57), (0.016, 0.024, 0.024), u_segs=8, v_segs=6)
    add_ellipsoid(bm_bronze, (0.0, -0.66, 1.32), (0.042, 0.022, 0.042), u_segs=8, v_segs=6) # chest phalera boss

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.018, smooth_iters=5, target_tris=2350)
    parts = [
        ("hoof",    finalize_part_obj("Hooves", bm_hoof)),
        ("eye",     finalize_part_obj("Eyes", bm_eye)),
        ("mane",    finalize_part_obj("ManeTail", bm_mane)),
        ("cloth",   finalize_part_obj("Ephippion", bm_cloth)),
        ("leather", finalize_part_obj("Bridle", bm_leather)),
        ("bronze",  finalize_part_obj("BronzeBosses", bm_bronze)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 6.0, p.y * 6.0, p.z * 6.0)
        if tag == "hoof":    return srgb_to_lin((0.10, 0.09, 0.08))
        if tag == "eye":
            glint = smoothstep(0.40, 0.78, n.z) * smoothstep(-0.08, -0.55, n.y)
            return srgb_to_lin(mix3((0.04, 0.03, 0.025), (0.70, 0.64, 0.56), glint * 0.75))
        if tag == "mane":    return srgb_to_lin((0.10, 0.075, 0.06))
        if tag == "leather": return srgb_to_lin((0.22, 0.13, 0.07))
        if tag == "bronze":  return srgb_to_lin((0.76, 0.56, 0.24))
        if tag == "cloth":
            # Crimson-madder Classical cavalry ephippion with golden ochre border hem!
            hem = smoothstep(1.36, 1.27, p.z)
            return srgb_to_lin(mix3((0.58, 0.16, 0.14), (0.82, 0.64, 0.26), hem))
        # Glossy rich warm bay-chestnut horse hide with dark lower points & velvet muzzle
        coat = mix3((0.52, 0.29, 0.15), (0.68, 0.42, 0.23), ns * 0.55 + curv * 0.30)
        # Black/dark bay lower leg points (fetlock -> knee)
        pts = smoothstep(0.58, 0.22, p.z)
        coat = mix3(coat, (0.12, 0.09, 0.075), pts * 0.84)
        # Soft dark velvet muzzle & dark ear tips
        muz = smoothstep(-1.12, -1.24, p.y)
        coat = mix3(coat, (0.13, 0.11, 0.10), muz * 0.84)
        ear_tip = smoothstep(1.90, 2.02, p.z)
        coat = mix3(coat, (0.14, 0.10, 0.08), ear_tip * 0.80)
        return srgb_to_lin(coat)

    return body_obj, parts, color_fn

def build_ox_draft():
    bm_body = bmesh.new()
    bm_hoof = bmesh.new()
    bm_horn = bmesh.new()
    bm_eye = bmesh.new()
    bm_yoke = bmesh.new()
    bm_bronze = bmesh.new()

    # Heavy Attic Draft Ox (withers ~1.38m, length ~2.24m, powerful humped shoulders, sculpted bovine head & hanging dewlap!)
    spine = [
        ((0,  0.84, 1.18), 0.22, 0.24, 0.0),
        ((0,  0.60, 1.28), 0.33, 0.31, 0.0), # broad bony hips
        ((0,  0.22, 1.24), 0.34, 0.34, 0.0), # deep heavy barrel
        ((0, -0.18, 1.27), 0.37, 0.38, 0.0), # massive ribcage
        ((0, -0.52, 1.36), 0.34, 0.37, 0.0), # humped draft shoulders!
        ((0, -0.78, 1.30), 0.22, 0.26, 0.0), # thick muscular neck
        ((0, -0.98, 1.28), 0.16, 0.18, 0.0), # poll / brow
        ((0, -1.16, 1.15), 0.13, 0.14, 0.0), # sculpted bovine face/cheeks
        ((0, -1.30, 1.00), 0.095, 0.098, 0.0), # wide blunt bovine muzzle!
    ]
    add_lofted_tube(bm_body, spine, segs=18, shape_fn=quadruped_torso_shape)
    # Hanging bovine throat dewlap!
    add_lofted_tube(bm_body, [
        ((0, -0.45, 0.95), 0.085, 0.12, 0.0),
        ((0, -0.70, 0.92), 0.068, 0.13, 0.0),
        ((0, -0.94, 1.00), 0.055, 0.10, 0.0),
    ], segs=10)
    # Long tasseled bovine tail
    add_lofted_tube(bm_body, [
        ((0, 0.88, 1.22), 0.042, 0.042, 0.0),
        ((0, 0.96, 1.00), 0.028, 0.028, 0.0),
        ((0, 0.97, 0.68), 0.022, 0.022, 0.0),
        ((0, 0.96, 0.44), 0.044, 0.044, 0.0),
        ((0, 0.95, 0.34), 0.014, 0.014, 0.0),
    ], segs=8)
    # Wide sweeping lyre-shaped Classical ox horns + ears + eyes
    for sgn in (-1, 1):
        add_lofted_tube(bm_body, [
            ((sgn * 0.13, -1.00, 1.28), 0.038, 0.024, 0.0),
            ((sgn * 0.25, -0.99, 1.24), 0.032, 0.016, 0.0),
            ((sgn * 0.31, -0.99, 1.22), 0.014, 0.008, 0.0),
        ], segs=8)
        add_ellipsoid(bm_eye, (sgn * 0.118, -1.11, 1.21), (0.016, 0.018, 0.016), u_segs=8, v_segs=6)
        add_lofted_tube(bm_horn, [
            ((sgn * 0.10, -0.98, 1.36), 0.044, 0.044, 0.0),
            ((sgn * 0.24, -1.00, 1.42), 0.036, 0.036, 0.0),
            ((sgn * 0.39, -1.07, 1.54), 0.026, 0.026, 0.0),
            ((sgn * 0.45, -1.14, 1.67), 0.017, 0.017, 0.0),
            ((sgn * 0.43, -1.16, 1.76), 0.006, 0.006, 0.0),
        ], segs=10)
    # 4 Sturdy heavy draft ox legs
    for sgn in (-1, 1):
        fo = 0.04 if sgn > 0 else -0.04
        add_ellipsoid(bm_body, (sgn * 0.23, -0.48, 1.12), (0.145, 0.185, 0.215))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.23, -0.48, 1.10), 0.105, 0.125),
            ((sgn * 0.22, -0.49 + fo*0.4, 0.78), 0.072, 0.084),
            ((sgn * 0.21, -0.50 + fo*0.7, 0.46), 0.056, 0.060),
            ((sgn * 0.21, -0.49 + fo*0.9, 0.20), 0.045, 0.048),
            ((sgn * 0.21, -0.51 + fo,     0.05), 0.052, 0.055),
        ], is_hoof=True, hoof_h=0.070, hoof_r=0.068)
        ho = -0.04 if sgn > 0 else 0.04
        add_ellipsoid(bm_body, (sgn * 0.24, 0.58, 1.14), (0.155, 0.225, 0.225))
        add_quadruped_leg(bm_body, bm_hoof, [
            ((sgn * 0.24, 0.59, 1.10), 0.115, 0.150),
            ((sgn * 0.23, 0.55 + ho*0.3, 0.80), 0.082, 0.105),
            ((sgn * 0.22, 0.68 + ho*0.6, 0.48), 0.058, 0.070),
            ((sgn * 0.21, 0.65 + ho*0.85, 0.20), 0.046, 0.050),
            ((sgn * 0.21, 0.63 + ho,     0.05), 0.052, 0.055),
        ], is_hoof=True, hoof_h=0.070, hoof_r=0.068)

    # Heavy Carved Classical Wooden Neck Yoke (Zygon) resting cleanly across the withers behind the poll!
    add_lofted_tube(bm_yoke, [
        ((-0.56, -0.60, 1.66), 0.048, 0.054, 0.0),
        ((-0.26, -0.60, 1.69), 0.060, 0.064, 0.0),
        (( 0.00, -0.60, 1.72), 0.066, 0.068, 0.0),
        (( 0.26, -0.60, 1.69), 0.060, 0.064, 0.0),
        (( 0.56, -0.60, 1.66), 0.048, 0.054, 0.0),
    ], segs=10)
    # Wooden neck bow looping under throat
    add_lofted_tube(bm_yoke, [
        ((-0.24, -0.60, 1.67), 0.024, 0.024, 0.0),
        ((-0.25, -0.66, 1.24), 0.024, 0.024, 0.0),
        (( 0.00, -0.68, 1.04), 0.026, 0.026, 0.0),
        (( 0.25, -0.66, 1.24), 0.024, 0.024, 0.0),
        (( 0.24, -0.60, 1.67), 0.024, 0.024, 0.0),
    ], segs=8)
    add_ellipsoid(bm_bronze, (0.0, -0.60, 1.79), (0.045, 0.045, 0.045), u_segs=8, v_segs=6)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.020, smooth_iters=5, target_tris=2300)
    parts = [
        ("hoof",   finalize_part_obj("Hooves", bm_hoof)),
        ("horn",   finalize_part_obj("Horns", bm_horn)),
        ("eye",    finalize_part_obj("Eyes", bm_eye)),
        ("yoke",   finalize_part_obj("Yoke", bm_yoke)),
        ("bronze", finalize_part_obj("YokeRing", bm_bronze)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 5.5, p.y * 5.5, p.z * 5.5)
        if tag == "hoof":   return srgb_to_lin((0.15, 0.13, 0.12))
        if tag == "eye":    return srgb_to_lin((0.05, 0.04, 0.03))
        if tag == "bronze": return srgb_to_lin((0.68, 0.50, 0.24))
        if tag == "yoke":   return srgb_to_lin(mix3((0.30, 0.20, 0.12), (0.44, 0.30, 0.18), ns))
        if tag == "horn":
            tip = smoothstep(1.52, 1.69, p.z)
            return srgb_to_lin(mix3((0.78, 0.70, 0.54), (0.20, 0.17, 0.14), tip))
        # Warm tawny-russet Mediterranean ox hide with darker shoulders & pale wet muzzle
        coat = mix3((0.52, 0.32, 0.20), (0.68, 0.46, 0.30), ns * 0.65)
        shld = smoothstep(-0.20, -0.78, p.y) * smoothstep(0.95, 1.38, p.z)
        coat = mix3(coat, (0.34, 0.22, 0.15), shld * 0.45)
        muz = smoothstep(-1.12, -1.20, p.y)
        coat = mix3(coat, (0.64, 0.52, 0.46), muz * 0.65)
        return srgb_to_lin(coat)

    return body_obj, parts, color_fn

def build_chicken(pecking=False):
    bm_body = bmesh.new()
    bm_wings = bmesh.new()
    bm_tail = bmesh.new()
    bm_comb = bmesh.new()
    bm_beak = bmesh.new()
    bm_legs = bmesh.new()
    bm_eye = bmesh.new()

    # Organic feathered Mediterranean hen/rooster body + arched S-neck + expressive head
    if not pecking:
        spine = [
            ((0,  0.14, 0.26), 0.058, 0.055, 0.0), # rump
            ((0,  0.04, 0.23), 0.098, 0.095, 0.0), # mid body
            ((0, -0.06, 0.24), 0.095, 0.098, 0.0), # plump breast!
            ((0, -0.11, 0.30), 0.055, 0.058, 0.0), # neck base
            ((0, -0.125, 0.365), 0.034, 0.036, 0.0), # upper neck
            ((0, -0.140, 0.405), 0.035, 0.036, 0.0), # head
        ]
        head_c = Vector((0, -0.140, 0.405))
        beak_dir = Vector((0, -1.0, -0.18)).normalized()
        body_pitch = -0.08
        wing_y, wing_z = 0.01, 0.245
        tail_base = Vector((0, 0.13, 0.275))
        tail_pitch = -0.65
    else:
        spine = [
            ((0,  0.14, 0.28), 0.056, 0.054, 0.0), # elevated rump!
            ((0,  0.04, 0.22), 0.096, 0.092, 0.0), # tilted body
            ((0, -0.06, 0.18), 0.090, 0.088, 0.0), # lowered breast
            ((0, -0.13, 0.14), 0.048, 0.048, 0.0), # forward neck
            ((0, -0.185, 0.095), 0.032, 0.032, 0.0), # lower neck
            ((0, -0.215, 0.072), 0.034, 0.034, 0.0), # pecking head!
        ]
        head_c = Vector((0, -0.215, 0.072))
        beak_dir = Vector((0, -0.45, -0.89)).normalized()
        body_pitch = 0.42
        wing_y, wing_z = 0.02, 0.225
        tail_base = Vector((0, 0.14, 0.295))
        tail_pitch = -0.35

    add_lofted_tube(bm_body, spine, segs=14)
    # Sculpted feathered drumsticks merging smoothly into body
    for sgn in (-1, 1):
        add_ellipsoid(bm_body, (sgn * 0.048, 0.01, 0.155), (0.036, 0.045, 0.052))

    # Sleek folded almond wings hugging the flanks cleanly
    for sgn in (-1, 1):
        w_secs = [
            ((sgn * 0.082, wing_y - 0.06, wing_z + 0.008), 0.010, 0.036, 0.0),
            ((sgn * 0.094, wing_y + 0.01, wing_z),         0.016, 0.052, 0.0),
            ((sgn * 0.078, wing_y + 0.08, wing_z - 0.012), 0.012, 0.038, 0.0),
            ((sgn * 0.048, wing_y + 0.135, wing_z - 0.020), 0.005, 0.014, 0.0),
        ]
        add_lofted_tube(bm_wings, w_secs, segs=10)

    # Gracefully arched tapering heritage chicken tail plumes (natural feathered silhouette — ZERO dark blocky paddles!)
    for fi in range(-2, 3):
        lat = fi * 0.011
        spread_z = 0.018 * (2 - abs(fi))
        t_secs = [
            (tail_base + Vector((lat * 0.30, 0.00, 0.00)), 0.006, 0.016, 0.0),
            (tail_base + Vector((lat * 0.65, 0.048, 0.036 + spread_z)), 0.005, 0.019, 0.0),
            (tail_base + Vector((lat * 0.90, 0.092, 0.052 + spread_z)), 0.003, 0.011, 0.0),
            (tail_base + Vector((lat * 1.05, 0.125, 0.032 + spread_z*0.6)), 0.0015, 0.003, 0.0),
        ]
        add_lofted_tube(bm_tail, t_secs, segs=6)

    # Scalloped crimson comb sitting cleanly atop crown (rotated forward when pecking!) + dual wattles!
    for ci in range(4):
        if pecking:
            off_y = -0.026 + ci * 0.012
            off_z = 0.024 + ci * 0.008
        else:
            off_y = -0.022 + ci * 0.015
            off_z = 0.036 + (0.006 if ci in (1, 2) else 0.0)
        add_ellipsoid(bm_comb, head_c + Vector((0, off_y, off_z)), (0.006, 0.010, 0.015), u_segs=6, v_segs=6)
    for sgn in (-1, 1):
        w_off = Vector((sgn * 0.012, -0.010, -0.024)) if pecking else Vector((sgn * 0.012, -0.022, -0.024))
        add_ellipsoid(bm_comb, head_c + w_off, (0.006, 0.009, 0.013), u_segs=6, v_segs=6)
        add_ellipsoid(bm_eye, head_c + Vector((sgn * 0.026, -0.010, 0.006)), (0.005, 0.006, 0.005), u_segs=6, v_segs=6)

    # Sharp curved beak
    b0 = head_c + beak_dir * 0.026
    b1 = head_c + beak_dir * 0.055
    b2 = head_c + beak_dir * 0.076 + Vector((0, 0, -0.006))
    add_lofted_tube(bm_beak, [(b0, 0.013, 0.014, 0.0), (b1, 0.008, 0.009, 0.0), (b2, 0.002, 0.002, 0.0)], segs=8)

    # Slender scaly legs with ankle bend + 3 forward toes + 1 rear spur toe resting flat on z=0!
    for sgn in (-1, 1):
        lx = sgn * 0.044
        ly = 0.01 if sgn > 0 else -0.015
        add_lofted_tube(bm_legs, [
            ((lx, ly + 0.005, 0.145), 0.012, 0.013, 0.0),
            ((lx, ly + 0.018, 0.080), 0.008, 0.009, 0.0),
            ((lx, ly + 0.004, 0.012), 0.009, 0.009, 0.0),
        ], segs=7)
        # 3 splayed forward toes + 1 rear toe
        for ang, tlen in ((-0.45, 0.042), (0.0, 0.052), (0.45, 0.042), (math.pi, 0.026)):
            tx = lx + math.sin(ang) * tlen
            ty = ly + 0.004 - math.cos(ang) * tlen
            add_lofted_tube(bm_legs, [
                ((lx, ly + 0.004, 0.009), 0.006, 0.006, 0.0),
                ((tx, ty, 0.005), 0.003, 0.003, 0.0),
            ], segs=5)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.006, smooth_iters=4, target_tris=850)
    parts = [
        ("wing", finalize_part_obj("Wings", bm_wings)),
        ("tail", finalize_part_obj("Tail", bm_tail)),
        ("comb", finalize_part_obj("Comb", bm_comb)),
        ("beak", finalize_part_obj("Beak", bm_beak)),
        ("legs", finalize_part_obj("Legs", bm_legs)),
        ("eye",  finalize_part_obj("Eyes", bm_eye)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 22.0, p.y * 22.0, p.z * 22.0)
        if tag == "comb": return srgb_to_lin((0.76, 0.14, 0.12))
        if tag == "beak": return srgb_to_lin((0.84, 0.66, 0.24))
        if tag == "legs": return srgb_to_lin((0.78, 0.60, 0.26))
        if tag == "eye":  return srgb_to_lin((0.05, 0.04, 0.03))
        if tag == "tail": return srgb_to_lin(mix3((0.48, 0.30, 0.18), (0.68, 0.48, 0.28), ns * 0.7 + curv * 0.3))
        if tag == "wing": return srgb_to_lin(mix3((0.62, 0.43, 0.26), (0.84, 0.69, 0.49), ns))
        # Warm mottled Mediterranean heritage hen plumage with hackle feather gradient!
        hackle = smoothstep(0.28, 0.39, p.z) if not pecking else smoothstep(-0.10, -0.20, p.y)
        col = mix3((0.76, 0.62, 0.46), (0.91, 0.82, 0.69), ns * 0.7 + curv * 0.3)
        col = mix3(col, (0.86, 0.64, 0.36), hackle * 0.48)
        return srgb_to_lin(col)

    return body_obj, parts, color_fn

def build_pigeon(pecking=False):
    bm_body = bmesh.new()
    bm_wings = bmesh.new()
    bm_tail = bmesh.new()
    bm_beak = bmesh.new()
    bm_legs = bmesh.new()
    bm_eye = bmesh.new()

    if not pecking:
        spine = [
            ((0,  0.095, 0.090), 0.030, 0.028, 0.0),
            ((0,  0.020, 0.112), 0.056, 0.054, 0.0),
            ((0, -0.055, 0.132), 0.054, 0.056, 0.0), # puffed dove breast!
            ((0, -0.078, 0.170), 0.030, 0.032, 0.0),
            ((0, -0.090, 0.196), 0.025, 0.026, 0.0), # round dove head
        ]
        head_c = Vector((0, -0.090, 0.196))
        beak_dir = Vector((0, -1.0, -0.15)).normalized()
        wy, wz = 0.015, 0.120
        t0, t1 = Vector((0, 0.09, 0.090)), Vector((0, 0.205, 0.048))
    else:
        spine = [
            ((0,  0.095, 0.118), 0.028, 0.026, 0.0),
            ((0,  0.020, 0.102), 0.054, 0.050, 0.0),
            ((0, -0.055, 0.082), 0.048, 0.048, 0.0),
            ((0, -0.102, 0.052), 0.027, 0.027, 0.0),
            ((0, -0.128, 0.032), 0.023, 0.023, 0.0),
        ]
        head_c = Vector((0, -0.128, 0.032))
        beak_dir = Vector((0, -0.45, -0.89)).normalized()
        wy, wz = 0.015, 0.108
        t0, t1 = Vector((0, 0.095, 0.118)), Vector((0, 0.205, 0.145))

    add_lofted_tube(bm_body, spine, segs=12)
    # Sleek folded pointed wings hugging body cleanly
    for sgn in (-1, 1):
        add_lofted_tube(bm_wings, [
            ((sgn * 0.046, wy - 0.042, wz + 0.008), 0.008, 0.024, 0.0),
            ((sgn * 0.053, wy + 0.010, wz),         0.012, 0.032, 0.0),
            ((sgn * 0.034, wy + 0.082, wz - 0.012), 0.008, 0.018, 0.0),
            ((sgn * 0.012, wy + 0.126, wz - 0.022), 0.004, 0.007, 0.0),
        ], segs=8)
    # Flat fanned dove tail
    add_lofted_tube(bm_tail, [
        (t0, 0.024, 0.008, 0.0),
        ((t0 + t1) * 0.5, 0.030, 0.007, 0.0),
        (t1, 0.034, 0.004, 0.0),
    ], segs=8)
    # Delicate beak + cleanly recessed dove eyes + short coral legs
    add_lofted_tube(bm_beak, [
        (head_c + beak_dir * 0.018, 0.007, 0.007, 0.0),
        (head_c + beak_dir * 0.040, 0.002, 0.002, 0.0),
    ], segs=6)
    for sgn in (-1, 1):
        add_ellipsoid(bm_eye, head_c + Vector((sgn * 0.015, -0.008, 0.001)), (0.0038, 0.0038, 0.0038), u_segs=6, v_segs=6)
        lx = sgn * 0.022
        add_lofted_tube(bm_legs, [
            ((lx, 0.005, 0.064), 0.005, 0.005, 0.0),
            ((lx, 0.002, 0.006), 0.004, 0.004, 0.0),
        ], segs=6)
        for ang, tlen in ((-0.45, 0.026), (0.0, 0.032), (0.45, 0.026), (math.pi, 0.016)):
            add_lofted_tube(bm_legs, [
                ((lx, 0.002, 0.006), 0.004, 0.004, 0.0),
                ((lx + math.sin(ang)*tlen, 0.002 - math.cos(ang)*tlen, 0.003), 0.002, 0.002, 0.0),
            ], segs=4)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.005, smooth_iters=4, target_tris=720)
    parts = [
        ("wing", finalize_part_obj("Wings", bm_wings)),
        ("tail", finalize_part_obj("Tail", bm_tail)),
        ("beak", finalize_part_obj("Beak", bm_beak)),
        ("legs", finalize_part_obj("Legs", bm_legs)),
        ("eye",  finalize_part_obj("Eyes", bm_eye)),
    ]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 26.0, p.y * 26.0, p.z * 26.0)
        if tag == "beak": return srgb_to_lin((0.28, 0.25, 0.23))
        if tag == "legs": return srgb_to_lin((0.72, 0.34, 0.30))
        if tag == "eye":  return srgb_to_lin((0.82, 0.42, 0.10))
        if tag == "tail": return srgb_to_lin(mix3((0.26, 0.28, 0.32), (0.16, 0.17, 0.20), smoothstep(0.13, 0.19, p.y)))
        if tag == "wing":
            # Iconic twin dark wing-bars on Mediterranean rock dove!
            bar1 = smoothstep(0.025, 0.008, abs(p.y - 0.04))
            bar2 = smoothstep(0.022, 0.008, abs(p.y - 0.085))
            return srgb_to_lin(mix3((0.64, 0.67, 0.72), (0.18, 0.19, 0.22), max(bar1, bar2) * 0.85))
        # Soft pearl-blue-grey dove body with subtle iridescent emerald-plum neck sheen!
        col = mix3((0.62, 0.65, 0.70), (0.76, 0.78, 0.81), ns * 0.45)
        neck = smoothstep(0.16, 0.21, p.z) * smoothstep(0.24, 0.20, p.z) if not pecking else smoothstep(-0.06, -0.11, p.y)
        col = mix3(col, (0.28, 0.44, 0.38), neck * 0.65)
        return srgb_to_lin(col)

    return body_obj, parts, color_fn

def build_cat_resting():
    bm_body = bmesh.new()
    bm_eye = bmesh.new()

    # Sunbathing Mediterranean Street Cat (curled/loafed Sphinx pose on stone step/ledge!)
    spine = [
        (( 0.01,  0.17, 0.09), 0.075, 0.085, 0.0), # rounded haunch
        (( 0.00,  0.04, 0.11), 0.095, 0.102, 0.0), # cozy feline back
        (( 0.00, -0.09, 0.105), 0.085, 0.095, 0.0), # shoulders
        ((-0.01, -0.14, 0.165), 0.052, 0.055, 0.0), # neck
        ((-0.02, -0.16, 0.215), 0.060, 0.058, 0.0), # sculpted round feline head!
        ((-0.03, -0.215, 0.202), 0.032, 0.028, 0.0), # dainty cat muzzle
    ]
    add_lofted_tube(bm_body, spine, segs=14)
    # Tucked front paws & cozy folded haunches
    for sgn in (-1, 1):
        add_ellipsoid(bm_body, (sgn * 0.048, -0.16, 0.032), (0.030, 0.058, 0.028))
        add_ellipsoid(bm_body, (sgn * 0.075, 0.11, 0.072), (0.052, 0.090, 0.065))
        # Crisp pointed triangular cat ears + alert eyes!
        add_lofted_tube(bm_body, [
            ((-0.02 + sgn * 0.034, -0.155, 0.255), 0.020, 0.015, 0.0),
            ((-0.02 + sgn * 0.046, -0.160, 0.295), 0.012, 0.009, 0.0),
            ((-0.02 + sgn * 0.050, -0.162, 0.312), 0.004, 0.003, 0.0),
        ], segs=6)
        add_ellipsoid(bm_eye, (-0.022 + sgn * 0.022, -0.198, 0.220), (0.0055, 0.0055, 0.0055), u_segs=6, v_segs=6)
    # Tail wrapped gracefully around side!
    add_lofted_tube(bm_body, [
        (( 0.03,  0.22, 0.045), 0.022, 0.022, 0.0),
        (( 0.11,  0.18, 0.032), 0.020, 0.020, 0.0),
        (( 0.13,  0.04, 0.028), 0.018, 0.018, 0.0),
        (( 0.11, -0.09, 0.026), 0.015, 0.015, 0.0),
        (( 0.08, -0.14, 0.024), 0.012, 0.012, 0.0),
    ], segs=8)

    body_obj = voxel_sculpt_fuse(bm_body, voxel_size=0.006, smooth_iters=4, target_tris=1450)
    parts = [("eye", finalize_part_obj("Eyes", bm_eye))]

    def color_fn(p, n, tag, ao, curv):
        ns = fbm3(p.x * 16.0, p.y * 16.0, p.z * 16.0)
        if tag == "eye":
            glint = smoothstep(0.35, 0.78, n.z) * smoothstep(-0.10, -0.58, n.y)
            return srgb_to_lin(mix3((0.38, 0.56, 0.18), (0.88, 0.90, 0.76), glint * 0.78))
        # Warm Aegean ginger-mackerel tabby coat with dark dorsal stripe, crisp ear tips, dark nose & cream bib!
        stripe = 0.5 + 0.5 * math.sin(p.y * 44.0 + ns * 3.5)
        coat = mix3((0.78, 0.52, 0.28), (0.48, 0.27, 0.13), stripe * 0.62)
        # Darker mackerel tabby dorsal spine stripe & banded tail rings
        dorsal = smoothstep(0.045, 0.012, abs(p.x)) * smoothstep(0.35, 0.75, n.z)
        coat = mix3(coat, (0.30, 0.17, 0.09), dorsal * 0.65)
        # Crisp dark-tipped triangular cat ears & soft inner-ear shading
        ear_tip = smoothstep(0.250, 0.282, p.z)
        coat = mix3(coat, (0.26, 0.15, 0.09), ear_tip * 0.80)
        # Soft cream bib & muzzle cheeks + dark terracotta-umber nose leather
        bib = smoothstep(-0.14, -0.20, p.y) * smoothstep(0.18, 0.04, p.z)
        coat = mix3(coat, (0.92, 0.88, 0.80), bib * 0.85)
        nose = smoothstep(-0.205, -0.228, p.y) * smoothstep(0.185, 0.215, p.z) * smoothstep(0.032, 0.010, abs(p.x + 0.022))
        coat = mix3(coat, (0.18, 0.11, 0.09), nose * 0.85)
        return srgb_to_lin(coat)

    return body_obj, parts, color_fn

BUILDERS = {
    "donkey_standing": lambda: build_donkey(laden=False),
    "donkey_laden":    lambda: build_donkey(laden=True),
    "goat_standing":   lambda: build_goat(grazing=False),
    "goat_grazing":    lambda: build_goat(grazing=True),
    "sheep_grazing":   lambda: build_sheep_grazing(),
    "dog_standing":    lambda: build_dog(resting=False),
    "dog_resting":     lambda: build_dog(resting=True),
    "horse_standing":  lambda: build_horse_standing(),
    "ox_draft":        lambda: build_ox_draft(),
    "chicken_stand":   lambda: build_chicken(pecking=False),
    "chicken_peck":    lambda: build_chicken(pecking=True),
    "pigeon_perched":  lambda: build_pigeon(pecking=False),
    "pigeon_pecking":  lambda: build_pigeon(pecking=True),
    "cat_resting":     lambda: build_cat_resting(),
}

# Precompute 20-ray Fibonacci hemisphere directions for BVH raytraced AO
RAY_COUNT = 20
HEMI_DIRS = []
golden = math.pi * (3.0 - math.sqrt(5.0))
for k in range(RAY_COUNT):
    z = (k + 0.5) / RAY_COUNT
    r = math.sqrt(max(0.0, 1.0 - z * z))
    th = golden * k
    HEMI_DIRS.append(Vector((math.cos(th) * r, math.sin(th) * r, z)))

def build_and_export_one(animal_id):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body_obj, parts, color_fn = BUILDERS[animal_id]()

    # Combine body + crisp parts into one single mesh while tagging polygon ranges so per-part coloring is 100% crisp!
    all_objs = [("body", body_obj)] + parts
    merged_bm = bmesh.new()
    poly_tags = []
    for tag, obj in all_objs:
        if len(obj.data.polygons) == 0:
            continue
        tmp_bm = bmesh.new()
        tmp_bm.from_mesh(obj.data)
        tmp_bm.verts.ensure_lookup_table()
        vmap = {}
        for v in tmp_bm.verts:
            vmap[v.index] = merged_bm.verts.new(v.co)
        for f in tmp_bm.faces:
            try:
                nf = merged_bm.faces.new([vmap[v.index] for v in f.verts])
                nf.smooth = True
                poly_tags.append(tag)
            except ValueError:
                pass
        tmp_bm.free()

    # Ground exact min Z === 0.000m (exports to min.y === 0.000m in glTF!) & center X/Y
    merged_bm.verts.ensure_lookup_table()
    min_z = min(v.co.z for v in merged_bm.verts)
    xs = [v.co.x for v in merged_bm.verts]
    ys = [v.co.y for v in merged_bm.verts]
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    for v in merged_bm.verts:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z
    merged_bm.normal_update()

    # Build BVH for 20-ray Ambient Occlusion baking
    bvh = BVHTree.FromBMesh(merged_bm)
    max_z = max(v.co.z for v in merged_bm.verts)
    ray_dist = max(0.08, max_z * 0.24)
    eps = max(0.0015, max_z * 0.0025)

    v_ao = [1.0] * len(merged_bm.verts)
    v_curv = [0.5] * len(merged_bm.verts)
    for idx, v in enumerate(merged_bm.verts):
        p = v.co
        n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0, 0, 1))
        up_ref = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
        t1 = up_ref.cross(n).normalized()
        t2 = n.cross(t1).normalized()
        hits = 0.0
        origin = p + n * eps
        for d in HEMI_DIRS:
            wdir = (t1 * d.x + t2 * d.y + n * d.z).normalized()
            loc, _, _, dist = bvh.ray_cast(origin, wdir, ray_dist)
            if loc is not None:
                hits += 1.0 - (dist / ray_dist) * 0.45
        # Soft natural ground-plane bounce darkening near hooves/paws
        g_ao = 0.72 + 0.28 * smoothstep(0.0, max_z * 0.14, p.z)
        v_ao[idx] = (0.30 + 0.70 * clamp01(1.0 - (hits / RAY_COUNT) * 1.15)) * g_ao

        nbrs = [e.other_vert(v).co for e in v.link_edges]
        if nbrs:
            avg = sum(nbrs, Vector((0, 0, 0))) / len(nbrs)
            v_curv[idx] = clamp01(0.5 + (p - avg).dot(n) * 35.0)

    # Create final clean mesh object
    for _, o in all_objs:
        bpy.data.objects.remove(o, do_unlink=True)

    mesh = bpy.data.meshes.new(f"animal_{animal_id}")
    merged_bm.to_mesh(mesh)
    merged_bm.free()

    final_obj = bpy.data.objects.new(f"animal_{animal_id}", mesh)
    bpy.context.collection.objects.link(final_obj)
    bpy.context.view_layer.objects.active = final_obj
    final_obj.select_set(True)
    bpy.ops.object.shade_smooth()

    # Valid tri-planar / cylindrical UVs on EVERY loop (zero "uv not found" warnings in WebGPU!)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    col_attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")

    # Note: undo cx, cy, min_z offset when calling color_fn so spatial masks match original coordinates!
    verts = mesh.vertices
    for pi, poly in enumerate(mesh.polygons):
        tag = poly_tags[pi] if pi < len(poly_tags) else "body"
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            v = verts[vi]
            p_orig = Vector((v.co.x + cx, v.co.y + cy, v.co.z + min_z))
            n = v.normal
            ao = v_ao[vi]
            curv = v_curv[vi]
            lin_rgb = color_fn(p_orig, n, tag, ao, curv)
            shade = ao * (0.90 + 0.20 * curv)
            col_attr.data[li].color = (
                clamp01(lin_rgb[0] * shade),
                clamp01(lin_rgb[1] * shade),
                clamp01(lin_rgb[2] * shade),
                1.0,
            )
            # Smooth wrapped UV coordinates
            ang = math.atan2(v.co.x, v.co.y) / math.tau + 0.5
            uv_layer.data[li].uv = (ang * 2.0, v.co.z / max(0.1, max_z))

    # Assign clean PBR material referencing COLOR_0 so glTF exports vertex colors cleanly
    mat = bpy.data.materials.new(name=f"mat_{animal_id}")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.86
    mesh.materials.append(mat)

    out_glb = os.path.join(out_dir, f"{animal_id}.glb")
    export_kwargs = dict(
        filepath=out_glb,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
    )
    try:
        bpy.ops.export_scene.gltf(**export_kwargs)
    except TypeError:
        bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True)

    tris = len(mesh.polygons)
    sz_kb = os.path.getsize(out_glb) // 1024
    print(f"[animals] BUILT {animal_id}.glb: {tris} tris, h={max_z:.3f}m, {sz_kb} KB")

    # Optional Blender Eevee 3/4 turnaround preview PNG for visual inspection!
    if preview_dir:
        scene = bpy.context.scene
        scene.render.engine = "BLENDER_EEVEE"
        scene.render.resolution_x = 400
        scene.render.resolution_y = 320
        scene.render.film_transparent = False
        # Warm Aegean sky world background
        world = bpy.data.worlds.new("PreviewWorld")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs[0].default_value = (0.58, 0.68, 0.78, 1.0)
            bg.inputs[1].default_value = 0.9

        # Ground shadow-catcher plane
        bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0, 0, 0))
        plane = bpy.context.active_object
        pmat = bpy.data.materials.new("Ground")
        pmat.use_nodes = True
        pmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.55, 0.48, 0.36, 1.0)
        pmat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
        plane.data.materials.append(pmat)

        # Sun + fill lights
        sun_d = bpy.data.lights.new("Sun", type="SUN")
        sun_d.energy = 3.6
        sun_d.color = (1.0, 0.94, 0.84)
        sun_o = bpy.data.objects.new("Sun", sun_d)
        bpy.context.collection.objects.link(sun_o)
        sun_o.rotation_euler = (math.radians(48), math.radians(15), math.radians(-38))

        # 3/4 Hero Camera framed cleanly around bounding box
        span_x = max(xs) - min(xs)
        span_y = max(ys) - min(ys)
        rad = max(0.18, math.hypot(span_x, span_y, max_z) * 0.56)
        cam_d = bpy.data.cameras.new("Cam")
        cam_d.lens = 55
        cam_o = bpy.data.objects.new("Cam", cam_d)
        bpy.context.collection.objects.link(cam_o)
        target = Vector((0.0, 0.0, max_z * 0.48))
        cam_o.location = target + Vector((rad * 1.95, -rad * 1.55, rad * 0.55))
        direction = (target - cam_o.location).normalized()
        cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.camera = cam_o
        scene.render.filepath = os.path.join(preview_dir, f"{animal_id}.png")
        bpy.ops.render.render(write_still=True)

for aid in animals:
    build_and_export_one(aid)
'''


def main():
    preview_dir = os.environ.get("ANIMAL_PREVIEW_DIR", "")
    if preview_dir:
        Path(preview_dir).mkdir(parents=True, exist_ok=True)
    cfg = {
        "out_dir": str(OUT_DIR),
        "animals": ANIMAL_SPECS,
        "preview_dir": preview_dir,
    }
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_ANIMAL_BUILDER)
        script_path = tf.name
    try:
        cmd = [
            BLENDER, "-b", "--python-exit-code", "1",
            "--python", script_path, "--", json.dumps(cfg),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=360)
        for line in res.stdout.splitlines():
            if "[animals]" in line or "Error" in line or "Traceback" in line:
                print(line)
        if res.returncode != 0:
            print(res.stderr[-2000:], file=sys.stderr)
            sys.exit(res.returncode)
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass

    if preview_dir:
        # Assemble 14 animal beauty previews into one clean contact sheet PNG
        try:
            from PIL import Image, ImageDraw
            cols, rows = 4, 4
            tw, th = 400, 320
            sheet = Image.new("RGB", (cols * tw, rows * th), (24, 24, 28))
            draw = ImageDraw.Draw(sheet)
            for idx, aid in enumerate(ANIMAL_SPECS):
                p = Path(preview_dir) / f"{aid}.png"
                if not p.exists():
                    continue
                im = Image.open(p).convert("RGB").resize((tw, th))
                cx = (idx % cols) * tw
                cy = (idx // cols) * th
                sheet.paste(im, (cx, cy))
                draw.rectangle([cx, cy + th - 26, cx + tw, cy + th], fill=(16, 16, 20))
                draw.text((cx + 10, cy + th - 21), aid, fill=(245, 240, 225))
            out_sheet = Path(preview_dir) / "animals_contact_sheet.png"
            sheet.save(out_sheet)
            print(f"[animals] contact sheet saved: {out_sheet}")
        except Exception as e:
            print(f"[animals] contact sheet warn: {e}")


if __name__ == "__main__":
    main()
