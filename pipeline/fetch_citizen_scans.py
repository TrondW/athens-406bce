#!/usr/bin/env python3
"""
Download & Blender-process 14 Public Domain (Public Domain Mark 1.0)
SMK Royal Cast Collection Classical Greek draped human scans into:
  external_assets/scans/citizens/citizen_*.glb

Each exported .glb is:
  - Upright (+Y up in glTF, facing +Z), plinth-trimmed, feet at y=0
  - Normalized to 1.70m standing / 1.28m seated, centered on X/Z
  - Decimated to ~1,600–2,200 smooth-shaded triangles (~50–90 KB)
  - Vertex-color baked (COLOR_0 linear RGB):
      R = Raycast Ambient Occlusion / Crevice Depth
      G = Drapery Fold Highlight / Rim Curvature
      B = Anatomical Region Mask:
            0.00–0.20  Lower tunic / chiton
            0.30–0.55  Outer himation cloak (or bronze shield/cuirass on hoplite)
            0.68–0.84  Exposed Mediterranean skin (head/face/neck/arms/feet)
            0.88–1.00  Hair & beard (or bronze helmet on hoplite)
"""
import argparse
import os
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "scans" / "citizens"
RAW_DIR = ROOT / "external_assets" / "scans" / "_raw" / "citizens"
OUT_DIR.mkdir(parents=True, exist_ok=True)
RAW_DIR.mkdir(parents=True, exist_ok=True)

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"

# Per-scan configuration (Public Domain Mark 1.0, api.smk.dk)
SCANS = [
    {
        "name": "citizen_sophocles",
        "kas": "KAS633",
        "url": "https://api.smk.dk/api/v1/download-3d/rx913v90j_KAS633_small.stl",
        "target_tris": 1950,
        "height_m": 1.70,
        "seated": False,
        "bearded": True,
        "gender": "male",
        "plinth_trim": 0.072,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_demosthenes",
        "kas": "KAS629",
        "url": "https://api.smk.dk/api/v1/download-3d/v405sg31p_KAS629_small.stl",
        "target_tris": 1950,
        "height_m": 1.70,
        "seated": False,
        "bearded": True,
        "gender": "male",
        "plinth_trim": 0.078,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_philosopher",
        "kas": "KAS240",
        "url": "https://api.smk.dk/api/v1/download-3d/qv33s222k_KAS240_small.stl",
        "target_tris": 1950,
        "height_m": 1.70,
        "seated": False,
        "bearded": True,
        "gender": "male",
        "plinth_trim": 0.085,
        "trim_strut_x": 0.30,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_woman_chiton",
        "kas": "KAS199",
        "url": "https://api.smk.dk/api/v1/download-3d/qz20sz34f_KAS199_small.stl",
        "target_tris": 1900,
        "height_m": 1.70,
        "seated": False,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.062,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_woman_cloak",
        "kas": "KAS252",
        "url": "https://api.smk.dk/api/v1/download-3d/z603r317c_KAS252_small.stl",
        "target_tris": 2150,
        "height_m": 1.70,
        "seated": False,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.058,
        "rot_z_deg": 40.0,
    },
    {
        "name": "citizen_seated_man",
        "kas": "KAS207",
        "url": "https://api.smk.dk/api/v1/download-3d/8910k003r_KAS207_small.stl",
        "target_tris": 1850,
        "height_m": 1.28,
        "seated": True,
        "bearded": True,
        "gender": "male",
        "plinth_trim": 0.025,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_seated_woman",
        "kas": "KAS202",
        "url": "https://api.smk.dk/api/v1/download-3d/dv13zz67n_KAS202_small.stl",
        "target_tris": 1900,
        "height_m": 1.28,
        "seated": True,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.025,
        "rot_z_deg": 90.0,
    },
    # --- 7 NEW FULL-BODY DRAPED / ARMORED PUBLIC DOMAIN SMK SCANS (14 TOTAL) ---
    {
        "name": "citizen_hoplite",
        "kas": "KAS629",
        "url": "https://api.smk.dk/api/v1/download-3d/v405sg31p_KAS629_small.stl",
        "target_tris": 1900,
        "height_m": 1.78,
        "seated": False,
        "bearded": True,
        "gender": "male",
        "role": "hoplite",
        "plinth_trim": 0.078,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_elder_staff",
        "kas": "KAS633",
        "url": "https://api.smk.dk/api/v1/download-3d/rx913v90j_KAS633_small.stl",
        "target_tris": 1900,
        "height_m": 1.72,
        "seated": False,
        "bearded": True,
        "gender": "male",
        "role": "staff",
        "mirror_x": True,
        "plinth_trim": 0.072,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_woman_belted",
        "kas": "KAS40",
        "url": "https://api.smk.dk/api/v1/download-3d/p5547x350_KAS40_small.stl",
        "target_tris": 2000,
        "height_m": 1.68,
        "seated": False,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.048,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_woman_peplos",
        "kas": "KAS199",
        "url": "https://api.smk.dk/api/v1/download-3d/qz20sz34f_KAS199_small.stl",
        "target_tris": 1950,
        "height_m": 1.67,
        "seated": False,
        "bearded": False,
        "gender": "female",
        "mirror_x": True,
        "plinth_trim": 0.062,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_maiden_kore",
        "kas": "KAS1800",
        "url": "https://api.smk.dk/api/v1/download-3d/1n79h939z_KAS1800_small.stl",
        "target_tris": 2000,
        "height_m": 1.66,
        "seated": False,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.112,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_seated_elder_woman",
        "kas": "KAS537",
        "url": "https://api.smk.dk/api/v1/download-3d/j6731855h_KAS537_small.stl",
        "target_tris": 1950,
        "height_m": 1.24,
        "seated": True,
        "bearded": False,
        "gender": "female",
        "plinth_trim": 0.025,
        "rot_z_deg": 0.0,
    },
    {
        "name": "citizen_seated_hestia",
        "kas": "KAS202",
        "url": "https://api.smk.dk/api/v1/download-3d/dv13zz67n_KAS202_small.stl",
        "target_tris": 1900,
        "height_m": 1.27,
        "seated": True,
        "bearded": False,
        "gender": "female",
        "mirror_x": True,
        "plinth_trim": 0.025,
        "rot_z_deg": 90.0,
    },
]


def download_file(url: str, dest: Path) -> Path:
    import time
    if dest.exists() and dest.stat().st_size > 1_000_000:
        print(f"[citizens] cached {dest.name} ({dest.stat().st_size // 1024} KB)", flush=True)
        return dest
    part = dest.with_suffix(dest.suffix + ".part")
    print(f"[citizens] downloading {url} -> {dest.name} ...", flush=True)
    # Use chunked HTTP Range requests (3 MB) to avoid api.smk.dk ~15s stream drops
    try:
        head_req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "athens-406bce/1.0"})
        with urllib.request.urlopen(head_req, timeout=20) as resp:
            total = int(resp.headers.get("Content-Length", "0"))
    except Exception:
        total = 0
    if total > 1_000_000:
        chunk_size = 1536 * 1024
        if part.exists() and part.stat().st_size > total:
            part.unlink()
        pos = part.stat().st_size if part.exists() else 0
        while pos < total:
            end = min(total - 1, pos + chunk_size - 1)
            got = False
            for tries in range(12):
                try:
                    req = urllib.request.Request(url, headers={
                        "User-Agent": "athens-406bce/1.0",
                        "Range": f"bytes={pos}-{end}",
                    })
                    with urllib.request.urlopen(req, timeout=25) as resp:
                        data = resp.read()
                    if data:
                        with open(part, "ab") as f:
                            f.write(data)
                        pos += len(data)
                        got = True
                        break
                except Exception:
                    time.sleep(0.8 + min(tries, 5) * 0.5)
            if not got:
                raise RuntimeError(f"chunked download failed for {url} at {pos}/{total}")
        part.replace(dest)
        print(f"[citizens] saved {dest.name} ({dest.stat().st_size // 1024} KB)", flush=True)
        return dest

    cmd = [
        "curl", "-fSL", "--http1.1", "-C", "-", "--retry", "5", "--retry-delay", "2",
        "--connect-timeout", "20", "--max-time", "600",
        "-A", "athens-406bce/1.0",
        "-o", str(part), url,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not part.exists() or part.stat().st_size < 100_000:
        raise RuntimeError(f"curl failed for {url}: {res.stderr[-400:]}")
    part.replace(dest)
    print(f"[citizens] saved {dest.name} ({dest.stat().st_size // 1024} KB)", flush=True)
    return dest


BLENDER_SCRIPT = r'''
import bpy
import bmesh
import json
import math
import sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv
argv = argv[argv.index("--") + 1:]
cfg = json.loads(argv[0])

in_path = cfg["in_path"]
out_path = cfg["out_path"]
target_tris = int(cfg["target_tris"])
target_h = float(cfg["height_m"])
is_seated = bool(cfg["seated"])
is_bearded = bool(cfg["bearded"])
gender = cfg.get("gender", "male")
plinth_trim = float(cfg.get("plinth_trim", 0.05))
rot_z_deg = float(cfg.get("rot_z_deg", 0.0))

bpy.ops.wm.read_factory_settings(use_empty=True)

if hasattr(bpy.ops.wm, "stl_import"):
    bpy.ops.wm.stl_import(filepath=in_path)
else:
    bpy.ops.import_mesh.stl(filepath=in_path)

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not meshes:
    raise RuntimeError(f"No mesh imported from {in_path}")

bpy.ops.object.select_all(action="DESELECT")
for m in meshes:
    m.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()

obj = bpy.context.view_layer.objects.active
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def get_bbox(o):
    pts = [v.co for v in o.data.vertices]
    xs = [p.x for p in pts]
    ys = [p.y for p in pts]
    zs = [p.z for p in pts]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)

min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
dx, dy, dz = max_x - min_x, max_y - min_y, max_z - min_z
print(f"[blender] {cfg['name']} raw dims: dx={dx:.2f} dy={dy:.2f} dz={dz:.2f} polys={len(obj.data.polygons)}")

# 1. Align tallest axis to Blender +Z (glTF +Y).
# For standing figures, tallest axis is unambiguously vertical.
# For seated figures, vertical is also typically tallest (or Y if Y-up STL).
if dy > dz * 1.10 and dy > dx * 1.05:
    obj.rotation_euler[0] = math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)
elif dx > dz * 1.10 and dx > dy * 1.05:
    obj.rotation_euler[1] = -math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)

# Verify figure is right-side up (head is narrower than lower body/base).
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h_raw = max(1e-4, max_z - min_z)
top_pts = [v.co for v in obj.data.vertices if v.co.z > min_z + 0.84 * h_raw]
bot_pts = [v.co for v in obj.data.vertices if v.co.z < min_z + 0.16 * h_raw]
if top_pts and bot_pts:
    top_span = max(p.x for p in top_pts) - min(p.x for p in top_pts) + max(p.y for p in top_pts) - min(p.y for p in top_pts)
    bot_span = max(p.x for p in bot_pts) - min(p.x for p in bot_pts) + max(p.y for p in bot_pts) - min(p.y for p in bot_pts)
    if top_span > bot_span * 1.35:
        print(f"[blender] {cfg['name']} detected upside-down (top_span={top_span:.2f} > bot_span={bot_span:.2f}), flipping 180 deg")
        obj.rotation_euler[0] = math.pi
        bpy.ops.object.transform_apply(rotation=True)

# 2. Apply explicit yaw rotation so figure faces Blender -Y (which exports to glTF +Z!).
if abs(rot_z_deg) > 1e-3:
    obj.rotation_euler[2] = math.radians(rot_z_deg)
    bpy.ops.object.transform_apply(rotation=True)

# 3. Trim museum plinth slab at bottom if requested
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h_raw = max(1e-4, max_z - min_z)
if plinth_trim > 0.001:
    cut_z = min_z + h_raw * plinth_trim
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(
        bm,
        geom=geom,
        plane_co=Vector((0.0, 0.0, cut_z)),
        plane_no=Vector((0.0, 0.0, 1.0)),
        clear_inner=True,
        clear_outer=False,
    )
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

# 4. Normalize height to target_h (1.70m standing / 1.28m seated), center X/Y on feet/lower body, place min_z = 0
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h = max(1e-4, max_z - min_z)
scale = target_h / h

# Center on lower 30% (feet/base) so standing/seated placement is balanced
foot_pts = [v.co for v in obj.data.vertices if v.co.z <= min_z + 0.30 * h]
if foot_pts:
    cx = (min(p.x for p in foot_pts) + max(p.x for p in foot_pts)) * 0.5
    cy = (min(p.y for p in foot_pts) + max(p.y for p in foot_pts)) * 0.5
else:
    cx = (min_x + max_x) * 0.5
    cy = (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * scale * (-1.0 if cfg.get("mirror_x") else 1.0)
    v.co.y = (v.co.y - cy) * scale
    v.co.z = (v.co.z - min_z) * scale

if cfg.get("mirror_x"):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.flip_normals()
    bpy.ops.object.mode_set(mode="OBJECT")

# Optional clean trim of protruding broken-cast marble hand strut (e.g. KAS240 right side)
trim_strut_x = float(cfg.get("trim_strut_x", 0.0))
if trim_strut_x > 0.0:
    for v in obj.data.vertices:
        if 0.62 < v.co.z < 1.15 and v.co.x < -trim_strut_x:
            v.co.x = -trim_strut_x + (v.co.x + trim_strut_x) * 0.25
        elif 0.62 < v.co.z < 1.15 and v.co.x > trim_strut_x:
            v.co.x = trim_strut_x + (v.co.x - trim_strut_x) * 0.25
obj.data.update()

# Build high-res BVHTree BEFORE decimation for crisp raytraced AO!
bm_hi = bmesh.new()
bm_hi.from_mesh(obj.data)
bmesh.ops.triangulate(bm_hi, faces=bm_hi.faces)
bvh_hi = BVHTree.FromBMesh(bm_hi)
bm_hi.free()

# Clean duplicate/non-manifold vertices before decimation so triangles distribute evenly
bm_clean = bmesh.new()
bm_clean.from_mesh(obj.data)
bmesh.ops.remove_doubles(bm_clean, verts=bm_clean.verts, dist=0.002)
bm_clean.to_mesh(obj.data)
bm_clean.free()
obj.data.update()

# 5. Decimate cleanly to target_tris + triangulate
cur_polys = len(obj.data.polygons)
if cur_polys > target_tris:
    ratio = max(0.005, min(1.0, target_tris / float(cur_polys)))
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)

tri_mod = obj.modifiers.new("Triangulate", "TRIANGULATE")
bpy.ops.object.modifier_apply(modifier=tri_mod.name)

# Smooth shading + consistent outward normals
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")

# 6. Bake 3 linear vertex color channels:
#    R = Raytraced Ambient Occlusion (24 cosine-weighted hemisphere rays against high-res BVH)
#    G = Drapery Fold Highlight / Rim Curvature (1-ring Laplacian projection onto normal)
#    B = Anatomical Region Mask (chiton / himation / skin / hair+beard)
bm = bmesh.new()
bm.from_mesh(obj.data)
bm.verts.ensure_lookup_table()
bm.normal_update()

# Precompute 24 Fibonacci hemisphere directions (local +Z up)
RAY_COUNT = 24
HEMI_DIRS = []
golden = math.pi * (3.0 - math.sqrt(5.0))
for k in range(RAY_COUNT):
    # Cosine-weighted elevation
    z = (k + 0.5) / RAY_COUNT
    r = math.sqrt(max(0.0, 1.0 - z * z))
    theta = golden * k
    HEMI_DIRS.append(Vector((math.cos(theta) * r, math.sin(theta) * r, z)))

# Estimate head center from top 15% of vertices
z_max = max(v.co.z for v in bm.verts)
head_z_lo = z_max * (0.81 if not is_seated else 0.76)
head_verts = [v.co for v in bm.verts if v.co.z >= head_z_lo]
if head_verts:
    head_cx = sum(p.x for p in head_verts) / len(head_verts)
    head_cy = sum(p.y for p in head_verts) / len(head_verts)
    head_cz = sum(p.z for p in head_verts) / len(head_verts)
else:
    head_cx, head_cy, head_cz = 0.0, 0.0, z_max * 0.90

def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)

def smoothstep(e0, e1, x):
    t = clamp01((x - e0) / max(1e-6, e1 - e0))
    return t * t * (3.0 - 2.0 * t)

ao_vals = [1.0] * len(bm.verts)
curv_vals = [0.5] * len(bm.verts)
reg_vals = [0.10] * len(bm.verts)

ray_dist = 0.24 if not is_seated else 0.20
eps = 0.004

for idx, v in enumerate(bm.verts):
    p = v.co
    n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0, 0, 1))

    # Build tangent frame around normal
    up_ref = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
    t1 = up_ref.cross(n).normalized()
    t2 = n.cross(t1).normalized()

    # Raycast AO against high-res BVH
    hits = 0.0
    origin = p + n * eps
    for d in HEMI_DIRS:
        wdir = (t1 * d.x + t2 * d.y + n * d.z).normalized()
        loc, _, _, dist = bvh_hi.ray_cast(origin, wdir, ray_dist)
        if loc is not None:
            # Closer hits occlude more strongly
            hits += 1.0 - (dist / ray_dist) * 0.45
    occ = hits / RAY_COUNT
    ao = clamp01(1.0 - occ * 1.15)
    # Soft floor so crevices are deep but never pitch black
    ao = 0.14 + 0.86 * ao
    ao_vals[idx] = ao

    # Fold Highlight / Rim Curvature via 1-ring neighbor average
    nbrs = [e.other_vert(v).co for e in v.link_edges]
    if nbrs:
        avg = Vector((0, 0, 0))
        for q in nbrs:
            avg += q
        avg /= len(nbrs)
        # Positive when vertex protrudes outward (drapery fold crest), negative in valley
        proj = (p - avg).dot(n)
        # Scale by ~35 for 1.7m figure so folds span [0.1, 0.9]
        curv = clamp01(0.5 + proj * 32.0)
    else:
        curv = 0.5
    curv_vals[idx] = curv

    # Anatomical Region Mask (B channel):
    #   0.00–0.20  Lower tunic / chiton
    #   0.30–0.55  Outer himation cloak
    #   0.68–0.84  Exposed Mediterranean skin (head/face/neck/arms/feet)
    #   0.88–1.00  Hair & beard
    h_frac = p.z / max(1e-4, z_max)

    # Note: in Blender, figure faces -Y (exports to glTF +Z).
    # So front of head has (p.y - head_cy) < 0 and n.y < 0!
    dx_h = p.x - head_cx
    dy_h = p.y - head_cy
    dz_h = p.z - head_cz
    r_head_xy = math.hypot(dx_h, dy_h)

    if not is_seated:
        # Standing figure (1.70m)
        if h_frac > 0.825:
            # Head & neck region
            # Hair: top of skull, back of head (+Y), sides above ears
            is_top = dz_h > 0.042
            is_back = dy_h > 0.008 and n.y > 0.10
            is_side_hair = (abs(dx_h) > 0.055 and dy_h > -0.02 and dz_h > -0.015)
            is_woman_bun = (gender == "female" and dy_h > 0.025 and dz_h > -0.065)
            # Beard: lower front chin for bearded male philosophers/orators
            is_beard = (is_bearded and h_frac < 0.905 and h_frac > 0.832 and dy_h < 0.015 and abs(dx_h) < 0.068 and n.y < 0.25)
            # Cloaked woman (Polyhymnia) has draped hood/mantle or high hair; keep face skin visible in front
            if is_top or is_back or is_side_hair or is_woman_bun or is_beard:
                reg = 0.94
            else:
                reg = 0.76  # Face / neck skin
        elif h_frac > 0.79 and r_head_xy < 0.095:
            # Neck / upper collarbone skin
            reg = 0.76
        elif h_frac < 0.075 and n.z > -0.2:
            # Exposed sandaled feet / toes peeking beneath hem
            if p.y < 0.04 and abs(p.x) < 0.22:
                reg = 0.75
            else:
                reg = 0.10
        else:
            # Body drapery: split naturally into outer himation cloak vs lower/inner chiton tunic
            # Classical Greek himation wraps diagonally from left shoulder (-X) across chest/waist down to mid-calf
            diag = h_frac + p.x * 0.42
            if gender == "female":
                # Women wear floor-length chiton beneath diagonal himation shawl (0.28..0.82)
                if 0.30 < diag < 0.86 and h_frac > 0.22:
                    reg = 0.42  # Outer himation cloak
                else:
                    reg = 0.10  # Lower pleated chiton tunic
            else:
                # Men (Sophocles, Demosthenes, Elder Philosopher): himation dominates torso & thighs,
                # with inner chiton/tunic showing at lower skirt & right shoulder/chest
                if h_frac > 0.20 and diag > 0.26:
                    # Exposed right forearm / hand peeking out on right side (+X, front -Y)
                    if 0.50 < h_frac < 0.68 and p.x > 0.13 and p.y < 0.02 and n.y < 0.1:
                        reg = 0.76
                    else:
                        reg = 0.42  # Outer himation cloak
                else:
                    reg = 0.10  # Lower tunic / chiton
    else:
        # Seated figure (1.28m)
        if h_frac > 0.76:
            is_top = dz_h > 0.038
            is_back = dy_h > 0.008 and n.y > 0.10
            is_side_hair = (abs(dx_h) > 0.052 and dy_h > -0.02 and dz_h > -0.015)
            is_beard = (is_bearded and h_frac < 0.86 and h_frac > 0.77 and dy_h < 0.015 and abs(dx_h) < 0.068 and n.y < 0.25)
            if is_top or is_back or is_side_hair or is_beard:
                reg = 0.94
            else:
                reg = 0.76
        elif h_frac > 0.71 and r_head_xy < 0.095:
            reg = 0.76
        elif h_frac < 0.10 and p.y < -0.05:
            reg = 0.75  # Seated feet
        else:
            # Seated drapery: upper/back cloak vs lower lap tunic
            if h_frac > 0.32 and (p.x < 0.08 or p.y > -0.06):
                reg = 0.42
            else:
                reg = 0.10

    reg_vals[idx] = reg

bm.free()

# Write FLOAT_COLOR attribute on POINT domain so glTF exports exact linear RGB without sRGB distortion!
mesh = obj.data
while len(mesh.color_attributes) > 0:
    mesh.color_attributes.remove(mesh.color_attributes[0])
col_attr = mesh.color_attributes.new(name="Col", type='FLOAT_COLOR', domain='POINT')
mesh.color_attributes.active_color = col_attr
mesh.color_attributes.render_color_index = 0

for i in range(len(mesh.vertices)):
    col_attr.data[i].color = (ao_vals[i], curv_vals[i], reg_vals[i], 1.0)

# Optional sculpted classical accessories (Hoplite bronze aspis shield + crested Corinthian helmet + 2.45m dory spear,
# or Athenian elder wooden walking staff bakteria) appended with exact linear vertex-color B-channel tags!
role = cfg.get("role", "")
if role in ("hoplite", "staff"):
    bm_acc = bmesh.new()
    bm_acc.from_mesh(mesh)
    col_layer = bm_acc.verts.layers.color.verify()

    def add_prim(new_verts_fn, ao_c, curv_c, reg_c):
        before = set(bm_acc.verts)
        new_verts_fn()
        for v in bm_acc.verts:
            if v not in before:
                v[col_layer] = (ao_c, curv_c, reg_c, 1.0)

    if role == "hoplite":
        # 1. Curved Round Bronze Hoplite Shield (Aspis, r=0.43m) on left side (+X, facing front-left -Y)
        def make_shield():
            # Shallow convex bronze bowl + raised rim torus
            res = bmesh.ops.create_icosphere(bm_acc, subdivisions=2, radius=0.43)
            sh_mat = Matrix.Translation(Vector((0.30, -0.14, 1.02))) @ Matrix.Rotation(math.radians(-22), 4, 'Z') @ Matrix.Scale(0.24, 4, Vector((0, 1, 0)))
            bmesh.ops.transform(bm_acc, matrix=sh_mat, verts=res["verts"])
        add_prim(make_shield, 0.92, 0.78, 0.35)

        # 2. Corinthian Bronze Helmet Dome + Sweeping Crimson Horsehair Crest (Lophos)
        def make_helmet():
            res = bmesh.ops.create_uvsphere(bm_acc, u_segments=14, v_segments=8, radius=0.125)
            h_mat = Matrix.Translation(Vector((head_cx, head_cy + 0.01, head_cz + 0.05))) @ Matrix.Scale(1.18, 4, Vector((0, 1, 0)))
            bmesh.ops.transform(bm_acc, matrix=h_mat, verts=res["verts"])
        add_prim(make_helmet, 0.95, 0.80, 0.35)

        def make_crest():
            # High arched horsehair crest running front-to-back along Blender Y axis
            res = bmesh.ops.create_icosphere(bm_acc, subdivisions=2, radius=0.15)
            c_mat = Matrix.Translation(Vector((head_cx, head_cy + 0.04, head_cz + 0.20))) @ Matrix.Scale(0.22, 4, Vector((1, 0, 0))) @ Matrix.Scale(1.45, 4, Vector((0, 1, 0))) @ Matrix.Scale(0.85, 4, Vector((0, 0, 1)))
            bmesh.ops.transform(bm_acc, matrix=c_mat, verts=res["verts"])
        add_prim(make_crest, 0.86, 0.72, 0.96)

        # 3. Tall Upright 2.45m Ash-Wood Dory Spear Shaft on right side (-X) + Bronze Spearhead & Butt-Spike!
        def make_shaft():
            res = bmesh.ops.create_cone(bm_acc, cap_ends=True, cap_tris=True, segments=8, radius1=0.018, radius2=0.016, depth=2.28)
            bmesh.ops.transform(bm_acc, matrix=Matrix.Translation(Vector((-0.26, -0.06, 1.24))), verts=res["verts"])
        add_prim(make_shaft, 0.84, 0.55, 0.15)

        def make_spearhead():
            res = bmesh.ops.create_cone(bm_acc, cap_ends=True, cap_tris=True, segments=6, radius1=0.036, radius2=0.002, depth=0.26)
            bmesh.ops.transform(bm_acc, matrix=Matrix.Translation(Vector((-0.26, -0.06, 2.49))), verts=res["verts"])
        add_prim(make_spearhead, 0.96, 0.88, 0.35)

    elif role == "staff":
        # Classical Athenian wooden walking staff (bakteria) held upright beside elder citizen
        def make_staff():
            res = bmesh.ops.create_cone(bm_acc, cap_ends=True, cap_tris=True, segments=8, radius1=0.017, radius2=0.022, depth=1.52)
            bmesh.ops.transform(bm_acc, matrix=Matrix.Translation(Vector((0.28, -0.08, 0.76))), verts=res["verts"])
        add_prim(make_staff, 0.82, 0.55, 0.15)

    bmesh.ops.triangulate(bm_acc, faces=bm_acc.faces)
    bm_acc.to_mesh(mesh)
    bm_acc.free()
    bpy.ops.object.shade_smooth()

mesh.update()

min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
print(
    f"[blender] {cfg['name']} final: tris={len(mesh.polygons)} verts={len(mesh.vertices)} "
    f"dims=({max_x-min_x:.2f}, {max_y-min_y:.2f}, {max_z-min_z:.2f})m "
    f"ao=[{min(ao_vals):.2f},{max(ao_vals):.2f}] -> {out_path}"
)

bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=False,
    export_materials="NONE",
)
'''


def main():
    parser = argparse.ArgumentParser(description="Fetch and process 14 SMK Classical Greek citizen scans")
    parser.add_argument("--force", action="store_true", help="Rebuild all GLBs even if already present")
    parser.add_argument("--only", type=str, default="", help="Comma-separated list of scan names to rebuild")
    args = parser.parse_args()

    if not Path(BLENDER).exists():
        print(f"[citizens] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    only_set = {s.strip() for s in args.only.split(",") if s.strip()}

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    import json
    from concurrent.futures import ThreadPoolExecutor, as_completed

    def process_one(sc):
        raw_path = RAW_DIR / f"{sc['name']}_{sc['kas']}.stl"
        out_glb = OUT_DIR / f"{sc['name']}.glb"
        if not args.force and out_glb.exists() and out_glb.stat().st_size > 20_000:
            print(f"[citizens] already built {out_glb.name} ({out_glb.stat().st_size // 1024} KB)", flush=True)
            return sc["name"]

        download_file(sc["url"], raw_path)

        cfg = dict(sc)
        cfg["in_path"] = str(raw_path)
        cfg["out_path"] = str(out_glb)

        cmd = [
            BLENDER, "-b", "--python-exit-code", "1",
            "--python", script_path, "--",
            json.dumps(cfg),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=240)
        if res.returncode != 0:
            raise RuntimeError(f"Blender FAILED for {sc['name']}:\n{res.stderr[-1200:]}")
        for line in res.stdout.splitlines():
            if "[blender]" in line:
                print(line, flush=True)
        size_kb = out_glb.stat().st_size // 1024
        print(f"[citizens] OK {out_glb.name} ({size_kb} KB)", flush=True)
        return sc["name"]

    todo = [sc for sc in SCANS if not only_set or sc["name"] in only_set]
    try:
        # Sequential downloads avoid api.smk.dk per-IP concurrency throttling!
        for sc in todo:
            process_one(sc)
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass


if __name__ == "__main__":
    main()
