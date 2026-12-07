#!/usr/bin/env python3
"""
Download & Blender-optimize 100% CC0 Poly Haven 3D Props & Botanicals into
gitignored `external_assets/pbr/models/props/<id>.glb` for WebGPU instancing.

Models (all 100% CC0 on Poly Haven, visually audited for 406 BCE Athens authenticity —
ZERO modern steel/plastic drums, IKEA shelves, Victorian porcelain, or branded crates):
  - ceramic_pot               : Domestic Attic earthenware cooking/storage pot
  - ceramic_vase_02           : Wide-bellied classical ceramic jar (ideal for Attic terracotta override)
  - planter_pot_clay          : Raw weathered Attic terracotta clay pot
  - potted_plant_01           : Classical terracotta urn with Mediterranean green plant
  - potted_plant_02           : Round terracotta bowl planter with broad green leaves
  - wine_barrel_01            : Authentic iron-hooped weathered oak wine barrel
  - brass_pot_01              : Hammered bronze/brass lidded vessel
  - brass_pot_02              : Wide hammered bronze/copper cauldron
  - brass_pan_01              : Hammered bronze/copper cooking pan
  - brass_vase_01             : Slender antique bronze/brass vessel
  - brass_vase_02             : Ornate Classical bronze/brass ewer
  - brass_vase_03             : Tall narrow-necked bronze/brass vase
  - brass_vase_04             : Hammered copper/bronze handled pitcher (oinochoe)
  - brass_diya_lantern        : Hammered brass hanging/table oil lantern
  - brass_goblets             : Classical symposium bronze/brass goblets
  - stone_fire_pit            : Courtyard / hearth rough-stone fire pit
  - throw_pillows_01          : Woven symposium kline cushions / pillows
  - wicker_basket_01          : Woven dark-reed rectangular market basket
  - wicker_basket_02          : Woven wicker lidded produce / bread basket
  - WoodenTable_01            : Weathered long timber merchant / workshop table
  - WoodenTable_02            : Carved round wooden workshop / side table
  - wooden_table_02           : Heavy rough-hewn rustic village timber table
  - small_wooden_table_01     : Compact dark timber side / banquet table
  - wooden_bookshelf_worn     : Open weathered rustic timber plank shelving
  - wooden_stool_01           : Low Classical 4-legged workshop timber stool
  - wooden_stool_02           : Rustic low plank timber bench / stool
  - folding_wooden_stool      : Classical Greek X-frame folding stool (diphros okladias)
  - wooden_bowl_01            : Hand-carved rustic wooden olive / table bowl
  - wooden_bowl_02            : Deep carved wooden grain / mixing bowl
  - carved_wooden_plate       : Hand-carved wooden serving platter
  - wooden_cutting_board      : Thick rustic wooden baker's / kitchen board
  - wooden_spoon              : Hand-carved wooden cooking ladle / spoon
  - wooden_bucket_01          : Iron-hooped staved wooden courtyard well bucket
  - wooden_bucket_02          : Wide iron-hooped staved wooden wine / wash tub
  - wooden_crate_01           : Plain weathered timber chest / crate (no modern text)
  - treasure_chest            : Iron-bound timber domestic / treasury chest
  - dead_tree_trunk_02        : Gnarled natural firewood log
  - dry_branches_medium_01    : Rustic kindling / hearth firewood branches
  - food_pomegranate_01       : Real Mediterranean pomegranate
  - food_apple_01             : Real red apple for market / symposium bowls
  - yellow_onion              : Real market / kitchen onion
  - marble_bust_01            : Carved Classical marble portrait bust
  - stone_01                  : Natural pale-ochre street-edge limestone rock
  - sand_rocks_small_01       : Clean pale sandy Mediterranean limestone rock & pebble cluster
  - shrub_01                  : 3D Mediterranean shrub
  - grass_medium_02           : 3D grass clump
  - island_tree_01            : Gnarled Mediterranean tree asset (optional)
"""
import concurrent.futures
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "pbr" / "models" / "props"
OUT_DIR.mkdir(parents=True, exist_ok=True)

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"

MODELS = [
    # Authentic Classical ceramics, clay & potted Mediterranean plants
    {"id": "ceramic_pot",               "height": 0.44,  "target_tris": 900,  "alpha": False},
    {"id": "ceramic_vase_01",           "height": 0.50,  "target_tris": 1000, "alpha": False},
    {"id": "ceramic_vase_02",           "height": 0.72,  "target_tris": 1000, "alpha": False},
    {"id": "ceramic_vase_04",           "height": 0.44,  "target_tris": 1000, "alpha": False},
    {"id": "planter_pot_clay",          "height": 0.42,  "target_tris": 1000, "alpha": False},
    {"id": "potted_plant_01",           "height": 0.85,  "target_tris": 1600, "alpha": True},
    {"id": "potted_plant_02",           "height": 0.56,  "target_tris": 1500, "alpha": True},
    # Authentic oak wine cask (replaces modern hazmat Barrel_01/Barrel_02)
    {"id": "wine_barrel_01",            "height": 0.92,  "target_tris": 1400, "alpha": False},
    # Hammered bronze / brass vessels & lighting
    {"id": "brass_pot_01",              "height": 0.44,  "target_tris": 1000, "alpha": False},
    {"id": "brass_pot_02",              "height": 0.42,  "target_tris": 1000, "alpha": False},
    {"id": "brass_pan_01",              "max_dim": 0.42, "target_tris": 1000, "alpha": False},
    {"id": "brass_vase_01",             "height": 0.64,  "target_tris": 1000, "alpha": False},
    {"id": "brass_vase_02",             "height": 0.56,  "target_tris": 1000, "alpha": False},
    {"id": "brass_vase_03",             "height": 0.60,  "target_tris": 1000, "alpha": False},
    {"id": "brass_vase_04",             "height": 0.42,  "target_tris": 1000, "alpha": False},
    {"id": "brass_diya_lantern",        "height": 0.28,  "target_tris": 1100, "alpha": False},
    {"id": "brass_goblets",             "height": 0.24,  "target_tris": 1100, "alpha": False},
    # Hearth, soft goods, baskets
    {"id": "stone_fire_pit",            "height": 0.46,  "target_tris": 1500, "alpha": False},
    {"id": "throw_pillows_01",          "height": 0.36,  "target_tris": 1200, "alpha": False},
    {"id": "wicker_basket_01",          "height": 0.40,  "target_tris": 1200, "alpha": False},
    {"id": "wicker_basket_02",          "height": 0.38,  "target_tris": 1200, "alpha": False},
    # Authentic timber tables, shelving, stools, tableware & storage
    {"id": "WoodenTable_01",            "height": 0.84,  "target_tris": 1300, "alpha": False},
    {"id": "WoodenTable_02",            "height": 0.72,  "target_tris": 1300, "alpha": False},
    {"id": "wooden_table_02",           "height": 0.80,  "target_tris": 1200, "alpha": False},
    {"id": "small_wooden_table_01",     "height": 0.72,  "target_tris": 1200, "alpha": False},
    {"id": "wooden_bookshelf_worn",     "height": 1.65,  "target_tris": 1400, "alpha": False},
    {"id": "wooden_stool_01",           "height": 0.48,  "target_tris": 1100, "alpha": False},
    {"id": "wooden_stool_02",           "height": 0.46,  "target_tris": 1100, "alpha": False},
    {"id": "folding_wooden_stool",      "height": 0.48,  "target_tris": 1100, "alpha": False},
    {"id": "wooden_bowl_01",            "max_dim": 0.36, "target_tris": 800,  "alpha": False},
    {"id": "wooden_bowl_02",            "max_dim": 0.32, "target_tris": 800,  "alpha": False},
    {"id": "carved_wooden_plate",       "max_dim": 0.36, "target_tris": 800,  "alpha": False},
    {"id": "wooden_cutting_board",      "max_dim": 0.48, "target_tris": 600,  "alpha": False},
    {"id": "wooden_spoon",              "max_dim": 0.34, "target_tris": 600,  "alpha": False},
    {"id": "wooden_axe_02",             "max_dim": 0.64, "target_tris": 1100, "alpha": False},
    {"id": "trowel_01",                 "max_dim": 0.32, "target_tris": 900,  "alpha": False},
    {"id": "fish_knife",                "max_dim": 0.28, "target_tris": 800,  "alpha": False},
    {"id": "wooden_bucket_01",          "height": 0.42,  "target_tris": 1100, "alpha": False},
    {"id": "wooden_bucket_02",          "height": 0.48,  "target_tris": 1100, "alpha": False},
    {"id": "wooden_crate_01",           "height": 0.46,  "target_tris": 1100, "alpha": False},
    {"id": "treasure_chest",            "height": 0.56,  "target_tris": 1400, "alpha": False},
    # Firewood, produce & classical sculpture
    {"id": "dead_tree_trunk_02",        "max_dim": 0.85, "target_tris": 1000, "alpha": False},
    {"id": "dry_branches_medium_01",    "max_dim": 0.65, "target_tris": 1000, "alpha": False},
    {"id": "food_pomegranate_01",       "max_dim": 0.11, "target_tris": 600,  "alpha": False},
    {"id": "food_apple_01",             "max_dim": 0.10, "target_tris": 600,  "alpha": False},
    {"id": "yellow_onion",              "max_dim": 0.10, "target_tris": 600,  "alpha": False},
    {"id": "marble_bust_01",            "height": 0.58,  "target_tris": 1500, "alpha": False},
    # Natural pale Attic limestone street-edge geology & Mediterranean flora
    {"id": "stone_01",                  "max_dim": 0.90, "target_tris": 1000, "alpha": False},
    {"id": "sand_rocks_small_01",       "max_dim": 1.35, "target_tris": 1200, "alpha": False},
    {"id": "boulder_01",                "max_dim": 2.40, "target_tris": 2400, "alpha": False},
    {"id": "coast_rocks_01",            "max_dim": 2.60, "target_tris": 2400, "alpha": False},
    # Photogrammetry CC0 cliff faces & warm limestone boulders for Acropolis escarpment & Tripods verge
    {"id": "coastal_cliff_01",          "max_dim": 12.0, "target_tris": 5500, "alpha": False},
    {"id": "coastal_cliff_02",          "max_dim": 12.0, "target_tris": 5500, "alpha": False},
    {"id": "coastal_cliff_04",          "max_dim": 12.0, "target_tris": 5500, "alpha": False},
    {"id": "mountainside",              "max_dim": 16.0, "target_tris": 6000, "alpha": False},
    {"id": "namaqualand_boulder_02",    "max_dim": 2.20, "target_tris": 2400, "alpha": False},
    {"id": "shrub_01",                  "height": 1.25,  "target_tris": 2000, "alpha": True},
    {"id": "grass_medium_02",           "height": 0.56,  "target_tris": 1200, "alpha": True},
    {"id": "island_tree_01",            "height": 6.20,  "target_tris": 3400, "alpha": True},
]


def download_file(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 1000:
        return dest
    req = urllib.request.Request(url, headers={"User-Agent": "athens-406bce/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest, "wb") as out:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            out.write(chunk)
    return dest


def fetch_polyhaven_gltf(model_id: str, raw_dir: Path) -> Path:
    api_url = f"https://api.polyhaven.com/files/{model_id}"
    req = urllib.request.Request(api_url, headers={"User-Agent": "athens-406bce/1.0"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    gltf_root = data.get("gltf") or {}
    entry = None
    for res in ("1k", "2k"):
        if res in gltf_root and "gltf" in gltf_root[res]:
            entry = gltf_root[res]["gltf"]
            break
    if not entry or not entry.get("url"):
        raise RuntimeError(f"No 1k/2k gltf entry found for {model_id}")

    main_url = entry["url"]
    main_name = Path(main_url.split("?")[0]).name
    gltf_path = raw_dir / main_name
    download_file(main_url, gltf_path)

    includes = entry.get("include") or {}
    for rel_path, meta in includes.items():
        inc_url = meta.get("url")
        if inc_url:
            download_file(inc_url, raw_dir / rel_path)

    return gltf_path


BLENDER_SCRIPT = r'''
import bpy
import sys
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:]
in_path, out_path, target_dim_s, dim_mode, target_tris_s, preserve_alpha_s = argv[0], argv[1], argv[2], argv[3], argv[4], argv[5]
target_dim = float(target_dim_s)
target_tris = int(target_tris_s)
preserve_alpha = preserve_alpha_s == "1"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=in_path)

meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not meshes:
    raise RuntimeError(f"No mesh imported from {in_path}")

# Clear parent relationships while keeping world transforms, then join all meshes
bpy.ops.object.select_all(action="DESELECT")
for m in meshes:
    m.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(meshes) > 1:
    bpy.ops.object.join()

obj = bpy.context.view_layer.objects.active
obj.name = "PropMesh"

# Compute world bounding box in Blender Z-up space, center X/Y, place base at Z=0, scale to target height or max_dim
bbox = [Vector(c) for c in obj.bound_box]
min_x = min(v.x for v in bbox); max_x = max(v.x for v in bbox)
min_y = min(v.y for v in bbox); max_y = max(v.y for v in bbox)
min_z = min(v.z for v in bbox); max_z = max(v.z for v in bbox)
dx = max(1e-4, max_x - min_x)
dy = max(1e-4, max_y - min_y)
h = max(1e-4, max_z - min_z)
ref = max(dx, dy, h) if dim_mode == "max_dim" else h
s = target_dim / ref
cx = (min_x + max_x) * 0.5
cy = (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * s
    v.co.y = (v.co.y - cy) * s
    v.co.z = (v.co.z - min_z) * s
obj.data.update()

# Count triangles (polygons * ~1.5 for quads)
raw_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
print(f"[blender] imported raw_tris={raw_tris}, raw_size=({dx:.3f},{dy:.3f},{h:.3f})m -> {dim_mode}={target_dim:.2f}m (h={h*s:.2f}m), mats={len(obj.data.materials)}")

# Decimate cleanly while preserving UVs and material boundaries
if raw_tris > target_tris:
    ratio = max(0.01, min(1.0, target_tris / float(raw_tris)))
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    mod.delimit = {"UV", "MATERIAL"}
    bpy.ops.object.modifier_apply(modifier=mod.name)

# Downscale oversized textures to max 512px for fast WebGPU load & lean GLB size
for img in bpy.data.images:
    try:
        if img.size[0] > 512 or img.size[1] > 512:
            img.scale(min(512, img.size[0]), min(512, img.size[1]))
    except Exception:
        pass

final_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
print(f"[blender] final_tris={final_tris} -> exporting {out_path}")

bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active = obj

export_kwargs = dict(
    filepath=out_path,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_image_format="AUTO" if preserve_alpha else "JPEG",
)
try:
    bpy.ops.export_scene.gltf(**export_kwargs)
except TypeError:
    export_kwargs.pop("export_image_format", None)
    bpy.ops.export_scene.gltf(**export_kwargs)
'''


def build_one(m: dict, script_path: str):
    mid = m["id"]
    raw_dir = OUT_DIR / mid
    out_glb = OUT_DIR / f"{mid}.glb"
    dim_mode = "max_dim" if "max_dim" in m else "height"
    target_dim = m[dim_mode]
    if out_glb.exists() and out_glb.stat().st_size > 15_000:
        kb = out_glb.stat().st_size // 1024
        print(f"[props] cached {out_glb.name} ({kb} KB)")
        return mid, {"glb": f"{mid}.glb", dim_mode: target_dim, "kb": kb}
    try:
        print(f"[props] fetching {mid} (1k gltf) ...")
        gltf_path = fetch_polyhaven_gltf(mid, raw_dir)
        cmd = [
            BLENDER, "-b", "--python-exit-code", "1",
            "--python", script_path, "--",
            str(gltf_path), str(out_glb),
            str(target_dim), dim_mode, str(m["target_tris"]),
            "1" if m["alpha"] else "0",
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
        if res.returncode != 0:
            print(f"[props] Blender failed for {mid}:\n{res.stderr[-800:]}", file=sys.stderr)
            return mid, None
        for line in res.stdout.splitlines():
            if "[blender]" in line:
                print(f"  {mid}: {line}")
        kb = out_glb.stat().st_size // 1024
        print(f"[props] OK {out_glb.name} ({kb} KB)")
        return mid, {"glb": f"{mid}.glb", dim_mode: target_dim, "kb": kb}
    except Exception as e:
        print(f"[props] warn: failed {mid}: {e}", file=sys.stderr)
        return mid, None


BLENDER_HERO_CITIZEN_SCRIPT = r'''
import bpy
import bmesh
import json
import math
import sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

argv = sys.argv[sys.argv.index("--") + 1:]
cfg = json.loads(argv[0])

in_path = cfg["in_path"]
out_path = cfg["out_path"]
preview_path = cfg.get("preview_path", "")
target_tris = int(cfg["target_tris"])
target_h = float(cfg["height_m"])
plinth_trim = float(cfg.get("plinth_trim", 0.055))
rot_z_deg = float(cfg.get("rot_z_deg", 0.0))
mirror_x = bool(cfg.get("mirror_x", False))
scan_key = cfg["scan_key"]
role = cfg.get("role", "")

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
    xs = [p.x for p in pts]; ys = [p.y for p in pts]; zs = [p.z for p in pts]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)

min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
dx, dy, dz = max_x - min_x, max_y - min_y, max_z - min_z
if dy > dz * 1.10 and dy > dx * 1.05:
    obj.rotation_euler[0] = math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)
elif dx > dz * 1.10 and dx > dy * 1.05:
    obj.rotation_euler[1] = -math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)

min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h_raw = max(1e-4, max_z - min_z)
top_pts = [v.co for v in obj.data.vertices if v.co.z > min_z + 0.84 * h_raw]
bot_pts = [v.co for v in obj.data.vertices if v.co.z < min_z + 0.16 * h_raw]
if top_pts and bot_pts:
    ts = (max(p.x for p in top_pts) - min(p.x for p in top_pts)) + (max(p.y for p in top_pts) - min(p.y for p in top_pts))
    bs = (max(p.x for p in bot_pts) - min(p.x for p in bot_pts)) + (max(p.y for p in bot_pts) - min(p.y for p in bot_pts))
    if ts > bs * 1.35:
        obj.rotation_euler[0] = math.pi
        bpy.ops.object.transform_apply(rotation=True)

if abs(rot_z_deg) > 1e-3:
    obj.rotation_euler[2] = math.radians(rot_z_deg)
    bpy.ops.object.transform_apply(rotation=True)

# Trim museum plinth cleanly at soles
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h_raw = max(1e-4, max_z - min_z)
if plinth_trim > 0.001:
    cut_z = min_z + h_raw * plinth_trim
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(
        bm, geom=geom,
        plane_co=Vector((0.0, 0.0, cut_z)),
        plane_no=Vector((0.0, 0.0, 1.0)),
        clear_inner=True, clear_outer=False,
    )
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

# Normalize height to target_h, center X/Y on torso/feet, soles at z = 0
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
h = max(1e-4, max_z - min_z)
scale = target_h / h
mid_pts = [v.co for v in obj.data.vertices if min_z + 0.25 * h <= v.co.z <= min_z + 0.75 * h]
cx = (min(p.x for p in mid_pts) + max(p.x for p in mid_pts)) * 0.5 if mid_pts else (min_x + max_x) * 0.5
cy = (min(p.y for p in mid_pts) + max(p.y for p in mid_pts)) * 0.5 if mid_pts else (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * scale
    v.co.y = (v.co.y - cy) * scale
    v.co.z = (v.co.z - min_z) * scale
obj.data.update()

# Cleanly remove/tuck Roman marble ankle scroll-box (`capsa`) / calf strut lobes BEFORE BVH & mirroring!
if scan_key == "sophocles":
    # Capsa sits on figure's right ankle (x < -0.145, z < 0.44)
    for v in obj.data.vertices:
        if v.co.z < 0.44 and v.co.x < -0.145:
            t = max(0.0, min(1.0, (0.44 - v.co.z) / 0.10))
            v.co.x = -0.145 + (v.co.x + 0.145) * (1.0 - 0.88 * t)
            v.co.y = v.co.y * (1.0 - 0.50 * t)
elif scan_key == "demosthenes":
    # Capsa sits on figure's left ankle (x > 0.145, z < 0.44)
    for v in obj.data.vertices:
        if v.co.z < 0.44 and v.co.x > 0.145:
            t = max(0.0, min(1.0, (0.44 - v.co.z) / 0.10))
            v.co.x = 0.145 + (v.co.x - 0.145) * (1.0 - 0.88 * t)
            v.co.y = v.co.y * (1.0 - 0.50 * t)
elif scan_key == "philosopher":
    # Ankle support cylinder behind left calf (x > 0.14, y > 0.02, z < 0.54)
    for v in obj.data.vertices:
        if v.co.z < 0.54 and v.co.x > 0.135 and v.co.y > -0.02:
            t = max(0.0, min(1.0, (0.54 - v.co.z) / 0.12))
            v.co.x = 0.135 + (v.co.x - 0.135) * (1.0 - 0.82 * t)
            v.co.y = -0.02 + (v.co.y + 0.02) * (1.0 - 0.65 * t)
obj.data.update()

# Build high-res BVH from 400k-tri scan for razor-sharp raycast AO!
bm_hi = bmesh.new()
bm_hi.from_mesh(obj.data)
bmesh.ops.triangulate(bm_hi, faces=bm_hi.faces)
bvh_hi = BVHTree.FromBMesh(bm_hi)
bm_hi.free()

# Remove duplicate verts, decimate to high-res Hero LOD (~28k tris) & triangulate
bm_clean = bmesh.new()
bm_clean.from_mesh(obj.data)
bmesh.ops.remove_doubles(bm_clean, verts=bm_clean.verts, dist=0.0012)
bm_clean.to_mesh(obj.data)
bm_clean.free()
obj.data.update()

cur_polys = len(obj.data.polygons)
if cur_polys > target_tris:
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = max(0.01, min(1.0, target_tris / float(cur_polys)))
    bpy.ops.object.modifier_apply(modifier=mod.name)

tri_mod = obj.modifiers.new("Triangulate", "TRIANGULATE")
bpy.ops.object.modifier_apply(modifier=tri_mod.name)

bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")

# Bake high-res linear COLOR_0:
#   R = 24-ray BVH Ambient Occlusion against full 400k-tri scan
#   G = 1-ring Sculpted Fold / Facial Curvature Highlight
#   B = Precision Per-Scan Anatomical Region Mask (sub-cm sharp at 28k tris!):
#       0.10 = Chiton / lower tunic wool
#       0.22 = Darker woven waist girdle / belt / hem band
#       0.42 = Outer draped himation / mantle wool
#       0.58 = Held classical prop (terracotta/bronze vessel, papyrus scroll, wooden staff)
#       0.76 = Exposed Aegean skin (face, neck, bare arms, shoulders, hands, feet)
#       0.94 = Dark hair & beard
bm = bmesh.new()
bm.from_mesh(obj.data)
bm.verts.ensure_lookup_table()
bm.normal_update()

RAY_COUNT = 24
HEMI_DIRS = []
golden = math.pi * (3.0 - math.sqrt(5.0))
for k in range(RAY_COUNT):
    z = (k + 0.5) / RAY_COUNT
    r = math.sqrt(max(0.0, 1.0 - z * z))
    theta = golden * k
    HEMI_DIRS.append(Vector((math.cos(theta) * r, math.sin(theta) * r, z)))

z_max = max(v.co.z for v in bm.verts)
head_verts = [v.co for v in bm.verts if v.co.z >= z_max * 0.84]
head_cx = sum(p.x for p in head_verts) / len(head_verts)
head_cy = sum(p.y for p in head_verts) / len(head_verts)
head_cz = sum(p.z for p in head_verts) / len(head_verts)

def clamp01(x):
    return 0.0 if x < 0.0 else (1.0 if x > 1.0 else x)

def classify_vertex(p, n):
    hf = p.z / max(1e-4, z_max)
    dx_h = p.x - head_cx
    dy_h = p.y - head_cy
    dz_h = p.z - head_cz
    r_head = math.hypot(dx_h, dy_h)

    reg = 0.10
    if scan_key == "hebe":
        # KAS2918 Hebe: head tilts gently downward (~15 deg), so hairline & headband follow tilted brow plane!
        is_pitcher = (p.x < -0.175 and 0.50 < p.z < 0.80) or (p.x < -0.205 and 0.50 < p.z < 0.84)
        is_bowl = (p.x > 0.165 and 1.18 < p.z < 1.38 and p.y < -0.02)
        if is_pitcher or is_bowl:
            reg = 0.58  # Terracotta / bronze vessel!
        elif hf > 0.845:
            dy_rot = dy_h - dx_h * 0.42
            dx_rot = dx_h + dy_h * 0.42
            brow_plane = dz_h + dy_rot * 0.36
            is_front_face = (dy_rot < 0.020 and abs(dx_rot) < 0.056 and brow_plane < 0.014)
            if is_front_face:
                reg = 0.76  # Clean sculpted face skin (both eyes, brows, forehead, nose, cheeks, chin!)
            elif 0.026 < brow_plane < 0.042 and dy_rot < 0.022:
                reg = 0.22  # Classical woven headband (`stephane`) wrapping cleanly around crown!
            elif brow_plane >= 0.014 or dy_rot >= 0.020 or (abs(dx_rot) >= 0.052 and dz_h > -0.028):
                reg = 0.94  # Symmetrical dark wavy hair & braided high chignon bun
            else:
                reg = 0.76
        elif hf > 0.795 and r_head < 0.115:
            reg = 0.76  # Neck & upper collarbone skin
        elif p.x < -0.125 and 0.72 < p.z < 1.35:
            reg = 0.76  # Bare right arm & hand holding pitcher
        elif p.x > 0.120 and 1.04 < p.z < 1.36:
            reg = 0.76  # Bare raised left arm & hand holding phiale
        elif hf < 0.055 and p.y < 0.10:
            reg = 0.76  # Bare feet peeking beneath chiton
        elif 0.568 < hf < 0.608:
            reg = 0.22  # Woven waist girdle / belt band
        elif 0.068 < hf < 0.112:
            reg = 0.22  # Decorative lower hem border
        elif hf >= 0.608:
            reg = 0.42  # Upper bloused peplos/overfold
        else:
            reg = 0.10  # Lower floor-length pleated chiton skirt
    elif scan_key == "demosthenes":
        # KAS629 Demosthenes: bare right shoulder/chest/arm (-X), both forearms + hands holding scroll, draped himation
        is_scroll = (0.76 < p.z < 0.96 and abs(p.x) < 0.058 and p.y < -0.095)
        if is_scroll:
            reg = 0.58  # Papyrus scroll!
        elif hf > 0.840:
            front_lift = max(0.0, -dy_h) * 0.22
            is_top = dz_h > (0.054 + front_lift)
            is_back = dy_h > 0.012 and n.y > 0.08
            is_side = abs(dx_h) > 0.054 and dy_h > -0.012 and dz_h > -0.015
            is_beard = (0.838 < hf < 0.876 and dz_h < -0.026 and dy_h < 0.012 and abs(dx_h) < 0.058 and n.y < 0.25)
            reg = 0.94 if (is_top or is_back or is_side or is_beard) else 0.76
        elif hf > 0.795 and r_head < 0.105:
            reg = 0.76  # Neck
        elif p.x < 0.050 - (p.z - 1.05) * 0.24 and 0.96 < p.z < 1.44 and p.y < 0.08:
            reg = 0.76  # Bare right shoulder, upper chest & right upper arm!
        elif 0.84 < p.z < 1.06 and abs(p.x) < 0.19 and p.y < -0.04:
            reg = 0.76  # Exposed forearms & clasped hands holding scroll!
        elif hf < 0.095:
            reg = 0.76  # Exposed ankles & sandaled feet
        elif 0.155 < hf < 0.198:
            reg = 0.22  # Darker lower himation hem band
        elif hf > 0.198 and (p.x > -0.08 or p.z < 1.02):
            reg = 0.42  # Outer draped himation
        else:
            reg = 0.10  # Inner/lower chiton folds
    elif scan_key == "philosopher":
        # KAS240 Philosopher: bare upper chest & right arm (-X) holding scroll, bearded head, heavy himation
        is_scroll = (p.x < -0.195 and 0.64 < p.z < 0.90)
        if is_scroll:
            reg = 0.58  # Papyrus scroll!
        elif hf > 0.835:
            front_lift = max(0.0, -dy_h) * 0.26
            is_top = dz_h > (0.056 + front_lift)
            is_back = dy_h > 0.012 and n.y > 0.08
            is_side = abs(dx_h) > 0.056 and dy_h > -0.010 and dz_h > -0.018
            is_beard = (0.822 < hf < 0.880 and dz_h < -0.022 and dy_h < 0.018 and abs(dx_h) < 0.068 and n.y < 0.25)
            reg = 0.94 if (is_top or is_back or is_side or is_beard) else 0.76
        elif 1.15 < p.z < 1.44 and p.x < 0.155 and p.y < 0.07:
            reg = 0.76  # Bare upper chest, neck & shoulders!
        elif p.x < -0.115 and 0.74 < p.z < 1.38:
            reg = 0.76  # Bare right arm & hand!
        elif p.x > 0.10 and 1.06 < p.z < 1.24 and p.y < -0.04:
            reg = 0.76  # Left hand resting on folded himation
        elif hf < 0.115:
            reg = 0.76  # Sandaled feet & lower shins
        elif 0.640 < hf < 0.678:
            reg = 0.22  # Heavy rolled waist-belt edge of himation!
        elif 0.145 < hf < 0.188:
            reg = 0.22  # Darker hem border
        elif hf > 0.188:
            reg = 0.42  # Outer himation
        else:
            reg = 0.10
    elif scan_key == "sophocles":
        # KAS633 Sophocles: fully draped Athenian statesman — continuous himation across chest (ZERO chest skin hole!)
        if hf > 0.842:
            front_lift = max(0.0, -dy_h) * 0.24
            is_top = dz_h > (0.058 + front_lift)
            is_back = dy_h > 0.012 and n.y > 0.08
            is_side = abs(dx_h) > 0.056 and dy_h > -0.012 and dz_h > -0.016
            is_beard = (0.834 < hf < 0.888 and dz_h < -0.024 and dy_h < 0.016 and abs(dx_h) < 0.066 and n.y < 0.25)
            reg = 0.94 if (is_top or is_back or is_side or is_beard) else 0.76
        elif hf > 0.805 and r_head < 0.095:
            reg = 0.76  # Neck
        elif hf < 0.095 and p.y < 0.06:
            reg = 0.76  # Sandaled feet
        elif 0.125 < hf < 0.168:
            reg = 0.22  # Darker lower hem border
        elif hf > 0.168 and (hf + p.x * 0.35 > 0.28):
            reg = 0.42  # Outer draped himation
        else:
            reg = 0.10  # Inner chiton skirt
    elif scan_key in ("seated_man", "seated_woman", "seated_elder"):
        # Seated SMK Royal Cast Collection theatre audience archetypes (`KAS207`, `KAS202`, `KAS537`)
        # Proportions: head top `hf = 0.78..1.00`, torso/shoulders `0.48..0.78`, draped knees/lap `0.12..0.52`, feet `0.0..0.14`
        is_male_seated = (scan_key == "seated_man")
        if hf > 0.795:
            # Front face vs hair/back of head (Blender -Y is front facing toward +Z in glTF!)
            is_front_face = (n.y < -0.18 and (p.y - head_cy) < 0.015 and dz_h < 0.048)
            is_beard = (is_male_seated and hf < 0.855 and n.y < -0.10 and abs(p.x - head_cx) < 0.068)
            if is_beard:
                reg = 0.94  # Bearded seated philosopher/citizen
            elif is_front_face:
                reg = 0.76  # Clean face
            else:
                reg = 0.94 if (is_male_seated or hf > 0.875) else 0.42  # Hair or draped veil/shawl
        elif hf > 0.740 and r_head < 0.098 and p.y < 0.02:
            reg = 0.76  # Neck & upper throat
        elif is_male_seated and 0.50 < hf < 0.74 and p.x < -0.02 and p.y < 0.02:
            reg = 0.76  # Bare right shoulder/arm & hand of seated Aristippus
        elif (not is_male_seated) and 0.48 < hf < 0.70 and abs(p.x) > 0.14 and p.y < 0.00:
            reg = 0.76  # Bare forearm/hands
        elif hf < 0.115 and p.y < -0.08:
            reg = 0.76  # Sandaled feet resting forward on theatre tier
        elif 0.455 < hf < 0.495 and p.y < 0.04:
            reg = 0.22  # Woven waist girdle / himation edge
        elif hf > 0.16 and (hf + p.x * 0.25 > 0.34):
            reg = 0.42  # Outer dyed wool himation cloak draped across lap & shoulders
        else:
            reg = 0.10  # Undyed inner linen chiton
    else:
        # KAS199 Pudicitia (woman_chiton / woman_veil): true face center + normal-guided mask -> BOTH cheeks 100% clean skin!
        if hf > 0.838:
            fx_p = p.x - (head_cx + 0.024)
            fy_p = p.y - head_cy
            is_front_face = (n.y < -0.18 and fy_p < 0.010 and abs(fx_p) < 0.056 and dz_h < 0.044)
            is_hair_arch = (n.y < -0.05 and fy_p < 0.014 and abs(fx_p) < 0.062 and 0.044 <= dz_h < 0.064)
            if is_front_face:
                reg = 0.76  # Clean sculpted face & BOTH cheeks!
            elif is_hair_arch:
                reg = 0.94  # Wavy dark hair visible cleanly under high arched veil rim!
            else:
                reg = 0.42  # Draped himation mantle pulled gracefully over back/top/sides of head!
        elif hf > 0.800 and r_head < 0.092 and p.y < -0.01:
            reg = 0.76  # Neck
        elif -0.15 < p.x < -0.04 and 1.24 < p.z < 1.44 and p.y < -0.04:
            reg = 0.76  # Raised right hand & wrist at cheek!
        elif -0.06 < p.x < 0.11 and 1.00 < p.z < 1.11 and p.y < -0.07:
            reg = 0.76  # Left hand folded across waist!
        elif hf < 0.050 and p.y < 0.04:
            reg = 0.76  # Sandaled toes
        elif 0.068 < hf < 0.110:
            reg = 0.22  # Woven lower chiton hem border!
        elif 0.558 < hf < 0.592:
            reg = 0.22  # High waist girdle / himation roll!
        elif 0.28 < hf < 0.84 and (hf + p.x * 0.28 > 0.30):
            reg = 0.42  # Draped outer himation shawl
        else:
            reg = 0.10  # Floor-length pleated chiton skirt
    return reg, hf

# Round 33 Boundary-Ring Midpoint Subdivision:
# Subdivide ONLY the 1-ring of triangles crossing a region seam (hairline, beard, neckline, arm, belt, hem)
# BEFORE final per-face class assignment -> 2x finer, razor-smooth curves with ZERO coarse triangle stair-stepping!
CLASSES = (0.10, 0.22, 0.42, 0.58, 0.76, 0.94)
init_cls = []
for v in bm.verts:
    n0 = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0, 0, 1))
    r0, _ = classify_vertex(v.co, n0)
    init_cls.append(min(range(len(CLASSES)), key=lambda c: abs(CLASSES[c] - r0)))

seam_edges = set()
for f in bm.faces:
    f_cs = {init_cls[v.index] for v in f.verts}
    if len(f_cs) > 1:
        for e in f.edges:
            seam_edges.add(e)

if seam_edges:
    bmesh.ops.subdivide_edges(bm, edges=list(seam_edges), cuts=1, use_grid_fill=False, smooth=0.08)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    bm.to_mesh(obj.data)
    obj.data.update()
    bpy.ops.object.shade_smooth()

ao_vals = [1.0] * len(bm.verts)
curv_vals = [0.5] * len(bm.verts)
reg_vals = [0.10] * len(bm.verts)

ray_dist = 0.22
eps = 0.003

for idx, v in enumerate(bm.verts):
    p = v.co
    n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0, 0, 1))
    up_ref = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
    t1 = up_ref.cross(n).normalized()
    t2 = n.cross(t1).normalized()

    hits = 0.0
    origin = p + n * eps
    for d in HEMI_DIRS:
        wdir = (t1 * d.x + t2 * d.y + n * d.z).normalized()
        loc, _, _, dist = bvh_hi.ray_cast(origin, wdir, ray_dist)
        if loc is not None:
            hits += 1.0 - (dist / ray_dist) * 0.45
    ao = 0.12 + 0.88 * clamp01(1.0 - (hits / RAY_COUNT) * 1.18)
    ao_vals[idx] = ao

    nbrs = [e.other_vert(v).co for e in v.link_edges]
    if nbrs:
        avg = sum(nbrs, Vector((0, 0, 0))) / len(nbrs)
        proj = (p - avg).dot(n)
        curv = clamp01(0.5 + proj * 58.0)
    else:
        curv = 0.5
    curv_vals[idx] = curv

    reg, hf = classify_vertex(p, n)

    # Soften deep sculptural eye-socket & nasal-crevice BVH AO on face/skin vertices (`>= 0.62`) so NO hero face
    # ever develops a dark raccoon/blindfold band across eyes & brows at 1:1!
    if reg == 0.76:
        ao_floor = 0.62 if hf > 0.82 else 0.55
        ao_vals[idx] = ao_floor + (1.0 - ao_floor) * clamp01((ao - 0.12) / 0.88)

    reg_vals[idx] = reg

# Smooth class boundaries over 2 passes of 1-ring neighbor voting BEFORE per-face quantization so beard,
# neckline, arm & hairline edges are silky-smooth curves with ZERO jagged single-triangle stair-stepping!
v_cls = [min(range(len(CLASSES)), key=lambda c: abs(CLASSES[c] - r)) for r in reg_vals]
for _pass in range(2):
    next_cls = list(v_cls)
    for idx, v in enumerate(bm.verts):
        counts = [0.0] * len(CLASSES)
        counts[v_cls[idx]] += 1.6  # self-weight preserves thin intentional bands (waist belt, headband, fingers)
        for e in v.link_edges:
            ov = e.other_vert(v)
            counts[v_cls[ov.index]] += 1.0
        best_c = max(range(len(CLASSES)), key=lambda c: counts[c])
        next_cls[idx] = best_c
    v_cls = next_cls
reg_vals = [CLASSES[c] for c in v_cls]

# Assign every triangle a UNIFORM per-face class (majority vote of its 3 vertices, tie-broken by vertex 0)
# so writing COLOR_0 on CORNER domain makes glTF cleanly unweld ONLY class-boundary vertices while preserving
# 100% smooth vertex normals — MATHEMATICALLY IMPOSSIBLE to interpolate through `0.58` papyrus fringe!
bm.faces.ensure_lookup_table()
face_regs = []
for f in bm.faces:
    f_cs = [v_cls[v.index] for v in f.verts]
    if f_cs[0] == f_cs[1] or f_cs[0] == f_cs[2]:
        fc = f_cs[0]
    elif f_cs[1] == f_cs[2]:
        fc = f_cs[1]
    else:
        # 3-way junction: prefer skin (4) > hair (5) > garment (2,0,1) > prop (3) so prop never leaks!
        prio = {4: 5, 5: 4, 2: 3, 0: 2, 1: 1, 3: 0}
        fc = max(f_cs, key=lambda c: prio[c])
    face_regs.append(CLASSES[fc])

bm.free()

# Apply mirror_x cleanly AFTER scan-specific mask calculation so masks match exact original anatomy!
if mirror_x:
    for v in obj.data.vertices:
        v.co.x = -v.co.x
    obj.data.update()
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.flip_normals()
    bpy.ops.object.mode_set(mode="OBJECT")

mesh = obj.data
# Optional high-res sculpted wooden Athenian walking staff (`bakteria`) appended BEFORE writing Col so existing vertex colors are 100% preserved!
staff_start_poly = len(mesh.polygons)
staff_start_vert = len(mesh.vertices)
if role == "staff":
    bm_acc = bmesh.new()
    bm_acc.from_mesh(mesh)
    res = bmesh.ops.create_cone(bm_acc, cap_ends=True, cap_tris=True, segments=14, radius1=0.015, radius2=0.021, depth=1.50)
    bmesh.ops.transform(bm_acc, matrix=Matrix.Translation(Vector((0.26, -0.07, 0.75))), verts=res["verts"])
    res2 = bmesh.ops.create_cone(bm_acc, cap_ends=True, cap_tris=True, segments=12, radius1=0.017, radius2=0.017, depth=0.14)
    bmesh.ops.transform(bm_acc, matrix=Matrix.Translation(Vector((0.26, -0.07, 1.50))) @ Matrix.Rotation(math.pi * 0.5, 4, 'X'), verts=res2["verts"])
    bmesh.ops.triangulate(bm_acc, faces=bm_acc.faces)
    bm_acc.to_mesh(mesh)
    bm_acc.free()
    bpy.ops.object.shade_smooth()

while len(mesh.color_attributes) > 0:
    mesh.color_attributes.remove(mesh.color_attributes[0])
# Write FLOAT_COLOR on CORNER domain with uniform per-face B-channel class -> glTF automatically unwelds ONLY
# region-boundary vertices while keeping 100% smooth normals and ZERO mixed-class triangles!
col_attr = mesh.color_attributes.new(name="Col", type='FLOAT_COLOR', domain='CORNER')
mesh.color_attributes.active_color = col_attr
mesh.color_attributes.render_color_index = 0
for pi, poly in enumerate(mesh.polygons):
    f_reg = face_regs[pi] if pi < staff_start_poly else 0.58
    for li in poly.loop_indices:
        vi = mesh.loops[li].vertex_index
        if vi < staff_start_vert:
            col_attr.data[li].color = (ao_vals[vi], curv_vals[vi], f_reg, 1.0)
        else:
            col_attr.data[li].color = (0.82, 0.55, 0.58, 1.0)

export_uv = bool(cfg.get("export_uv", False))
if export_uv:
    while len(mesh.uv_layers) > 0:
        mesh.uv_layers.remove(mesh.uv_layers[0])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    inv_h = 1.0 / max(float(cfg.get("height_m", 1.70)), 0.1)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            co = mesh.vertices[mesh.loops[li].vertex_index].co
            u = math.atan2(co.x, co.y) / (2.0 * math.pi) + 0.5
            v = max(0.0, min(1.0, co.z * inv_h))
            uv_layer.data[li].uv = (u, v)

mesh.update()
min_x, max_x, min_y, max_y, min_z, max_z = get_bbox(obj)
print(
    f"[hero-blender] {cfg['name']} tris={len(mesh.polygons)} verts={len(mesh.vertices)} "
    f"dims=({max_x-min_x:.2f},{max_y-min_y:.2f},{max_z-min_z:.2f})m uv={export_uv} -> {out_path}",
    flush=True,
)

bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=export_uv,
    export_materials="NONE",
)

# Optional color-verified Workbench audit render (shows exact baked region separation!)
if preview_path:
    # Replace Col with visual RGB preview strictly AFTER GLB export!
    palette = cfg.get("preview_palette", {
        "chiton": (0.72, 0.64, 0.50),
        "belt":   (0.42, 0.14, 0.12),
        "him":    (0.18, 0.28, 0.44),
        "prop":   (0.62, 0.34, 0.18),
        "skin":   (0.76, 0.55, 0.40),
        "hair":   (0.10, 0.08, 0.07),
    })
    vis_attr = mesh.color_attributes.new(name="VisCol", type='BYTE_COLOR', domain='CORNER')
    mesh.color_attributes.active_color = vis_attr
    mesh.color_attributes.render_color_index = 1
    for i in range(len(mesh.loops)):
        ao_i, cu_i, rg_i, _ = col_attr.data[i].color
        if rg_i > 0.85: c = palette["hair"]
        elif rg_i > 0.67: c = palette["skin"]
        elif rg_i > 0.50: c = palette["prop"]
        elif rg_i > 0.32: c = palette["him"]
        elif rg_i > 0.16: c = palette["belt"]
        else: c = palette["chiton"]
        shade = (0.35 + 0.65 * ao_i) * (0.82 + 0.36 * cu_i)
        vis_attr.data[i].color = (min(1.0, c[0]*shade), min(1.0, c[1]*shade), min(1.0, c[2]*shade), 1.0)
    mesh.update()
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'VERTEX'
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = 360
    scene.render.resolution_y = 540
    scene.render.image_settings.file_format = 'PNG'
    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = Vector((0.35, -2.35, 0.92))
    cam_data.lens = 48
    cam.rotation_euler = (Vector((0.0, 0.0, 0.86)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = preview_path
    bpy.ops.render.render(write_still=True)
'''

HERO_CITIZENS = [
    {
        "name": "hero_sophocles",
        "scan_key": "sophocles",
        "raw_file": "citizen_sophocles_KAS633.stl",
        "kas": "KAS633",
        "target_tris": 24000,
        "height_m": 1.72,
        "plinth_trim": 0.072,
        "rot_z_deg": 0.0,
        "preview_palette": {"chiton": (0.76, 0.70, 0.58), "belt": (0.48, 0.14, 0.12), "him": (0.20, 0.30, 0.44), "prop": (0.55, 0.44, 0.30), "skin": (0.76, 0.54, 0.39), "hair": (0.14, 0.12, 0.10)},
    },
    {
        "name": "hero_demosthenes",
        "scan_key": "demosthenes",
        "raw_file": "citizen_demosthenes_KAS629.stl",
        "kas": "KAS629",
        "target_tris": 24000,
        "height_m": 1.70,
        "plinth_trim": 0.078,
        "rot_z_deg": 0.0,
        "preview_palette": {"chiton": (0.74, 0.66, 0.52), "belt": (0.14, 0.24, 0.38), "him": (0.64, 0.30, 0.18), "prop": (0.82, 0.75, 0.58), "skin": (0.72, 0.50, 0.36), "hair": (0.10, 0.08, 0.07)},
    },
    {
        "name": "hero_philosopher",
        "scan_key": "philosopher",
        "raw_file": "citizen_philosopher_KAS240.stl",
        "kas": "KAS240",
        "target_tris": 24000,
        "height_m": 1.70,
        "plinth_trim": 0.085,
        "rot_z_deg": 0.0,
        "preview_palette": {"chiton": (0.70, 0.62, 0.48), "belt": (0.36, 0.20, 0.12), "him": (0.44, 0.48, 0.34), "prop": (0.82, 0.75, 0.58), "skin": (0.74, 0.52, 0.38), "hair": (0.34, 0.32, 0.30)},
    },
    {
        "name": "hero_woman_chiton",
        "scan_key": "pudicitia",
        "raw_file": "citizen_woman_chiton_KAS199.stl",
        "kas": "KAS199",
        "target_tris": 24000,
        "height_m": 1.68,
        "plinth_trim": 0.062,
        "rot_z_deg": 0.0,
        "preview_palette": {"chiton": (0.80, 0.72, 0.56), "belt": (0.58, 0.16, 0.14), "him": (0.68, 0.48, 0.18), "prop": (0.58, 0.32, 0.18), "skin": (0.80, 0.60, 0.46), "hair": (0.10, 0.08, 0.06)},
    },
    {
        "name": "hero_woman_hebe",
        "scan_key": "hebe",
        "raw_file": "hero_woman_hebe_KAS2918.stl",
        "kas": "KAS2918",
        "target_tris": 24000,
        "height_m": 1.66,
        "plinth_trim": 0.056,
        "rot_z_deg": 0.0,
        "preview_palette": {"chiton": (0.78, 0.68, 0.54), "belt": (0.54, 0.14, 0.16), "him": (0.24, 0.40, 0.52), "prop": (0.64, 0.32, 0.16), "skin": (0.82, 0.62, 0.48), "hair": (0.12, 0.09, 0.07)},
    },
    {
        "name": "hero_elder_staff",
        "scan_key": "sophocles",
        "raw_file": "citizen_sophocles_KAS633.stl",
        "kas": "KAS633",
        "target_tris": 24000,
        "height_m": 1.72,
        "plinth_trim": 0.072,
        "rot_z_deg": 0.0,
        "mirror_x": True,
        "role": "staff",
        "preview_palette": {"chiton": (0.72, 0.66, 0.54), "belt": (0.44, 0.18, 0.14), "him": (0.54, 0.24, 0.20), "prop": (0.34, 0.22, 0.12), "skin": (0.72, 0.50, 0.36), "hair": (0.42, 0.40, 0.38)},
    },
    {
        "name": "hero_woman_veil",
        "scan_key": "pudicitia",
        "raw_file": "citizen_woman_chiton_KAS199.stl",
        "kas": "KAS199",
        "target_tris": 24000,
        "height_m": 1.66,
        "plinth_trim": 0.062,
        "rot_z_deg": 0.0,
        "mirror_x": True,
        "preview_palette": {"chiton": (0.74, 0.68, 0.58), "belt": (0.64, 0.46, 0.16), "him": (0.28, 0.36, 0.48), "prop": (0.58, 0.32, 0.18), "skin": (0.78, 0.57, 0.43), "hair": (0.09, 0.07, 0.06)},
    },
]


SEATED_MID_CITIZENS = [
    {
        "name": "mid_seated_man",
        "scan_key": "seated_man",
        "raw_file": "citizen_seated_man_KAS207.stl",
        "kas": "KAS207",
        "target_tris": 3400,
        "height_m": 1.28,
        "plinth_trim": 0.025,
        "rot_z_deg": 0.0,
        "export_uv": True,
    },
    {
        "name": "mid_seated_woman",
        "scan_key": "seated_woman",
        "raw_file": "citizen_seated_woman_KAS202.stl",
        "kas": "KAS202",
        "target_tris": 3400,
        "height_m": 1.28,
        "plinth_trim": 0.025,
        "rot_z_deg": 90.0,
        "export_uv": True,
    },
    {
        "name": "mid_seated_elder_woman",
        "scan_key": "seated_elder",
        "raw_file": "citizen_seated_elder_woman_KAS537.stl",
        "kas": "KAS537",
        "target_tris": 3400,
        "height_m": 1.24,
        "plinth_trim": 0.025,
        "rot_z_deg": 0.0,
        "export_uv": True,
    },
    {
        "name": "mid_seated_hestia",
        "scan_key": "seated_woman",
        "raw_file": "citizen_seated_woman_KAS202.stl",
        "kas": "KAS202",
        "target_tris": 3400,
        "height_m": 1.27,
        "plinth_trim": 0.025,
        "rot_z_deg": 90.0,
        "mirror_x": True,
        "export_uv": True,
    },
]


def build_hero_citizens(preview_dir: str = "", mid_lod: bool = False, seated_mid: bool = False):
    raw_dir = ROOT / "external_assets" / "scans" / "_raw" / "citizens"
    out_dir = ROOT / "external_assets" / "scans" / "citizens"
    out_dir.mkdir(parents=True, exist_ok=True)
    pdir = Path(preview_dir) if preview_dir else None
    if pdir:
        pdir.mkdir(parents=True, exist_ok=True)

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_HERO_CITIZEN_SCRIPT)
        script_path = tf.name

    specs = []
    if seated_mid:
        specs = [dict(sc) for sc in SEATED_MID_CITIZENS]
    else:
        for sc in HERO_CITIZENS:
            c = dict(sc)
            if mid_lod:
                c["name"] = sc["name"].replace("hero_", "mid_", 1)
                c["target_tris"] = 3200  # -> ~5.0k-6.6k final tris after 1-ring boundary seam subdivision
                c["export_uv"] = True
            specs.append(c)

    built = []
    try:
        def run_one(sc):
            raw_path = raw_dir / sc["raw_file"]
            if not raw_path.exists():
                raise FileNotFoundError(f"Missing raw SMK scan: {raw_path}")
            out_glb = out_dir / f"{sc['name']}.glb"
            cfg = dict(sc)
            cfg["in_path"] = str(raw_path)
            cfg["out_path"] = str(out_glb)
            if pdir:
                cfg["preview_path"] = str(pdir / f"{sc['name']}.png")
            cmd = [BLENDER, "-b", "--python-exit-code", "1", "--python", script_path, "--", json.dumps(cfg)]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=240)
            if res.returncode != 0:
                raise RuntimeError(f"Blender failed for {sc['name']}:\n{res.stderr[-1000:]}")
            for line in res.stdout.splitlines():
                if "[hero-blender]" in line:
                    print(line, flush=True)
            return sc["name"], out_glb.stat().st_size // 1024

        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            for nm, kb in pool.map(run_one, specs):
                built.append((nm, kb))
                tag = "mid-citizens" if mid_lod else "hero-citizens"
                print(f"[{tag}] OK {nm}.glb ({kb} KB)", flush=True)
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass

    if pdir and built:
        try:
            from PIL import Image, ImageDraw
            w, h = 360, 540
            sheet = Image.new("RGB", (w * len(built), h + 36), (22, 22, 26))
            draw = ImageDraw.Draw(sheet)
            for i, (nm, kb) in enumerate(built):
                im = Image.open(pdir / f"{nm}.png").convert("RGB")
                sheet.paste(im, (i * w, 34))
                draw.text((i * w + 10, 10), f"{nm} ({kb}KB)", fill=(255, 235, 180))
            sheet.save(pdir / ("mid_color_sheet.png" if mid_lod else "hero_color_sheet.png"))
            print(f"[citizens] saved color audit sheet in {pdir}", flush=True)
        except Exception as e:
            print(f"[citizens] preview stitch skipped: {e}", flush=True)


def main():
    if not Path(BLENDER).exists():
        print(f"[props] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    if "--hero-citizens" in sys.argv or "--mid-citizens" in sys.argv or "--mid-seated-citizens" in sys.argv:
        pdir = ""
        if "--preview-dir" in sys.argv:
            idx = sys.argv.index("--preview-dir")
            if idx + 1 < len(sys.argv):
                pdir = sys.argv[idx + 1]
        build_hero_citizens(
            pdir,
            mid_lod="--mid-citizens" in sys.argv,
            seated_mid="--mid-seated-citizens" in sys.argv,
        )
        return

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    manifest = {}
    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            futs = [pool.submit(build_one, m, script_path) for m in MODELS]
            for fut in futs:
                mid, entry = fut.result()
                if entry is not None:
                    manifest[mid] = entry
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass

    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"[props] done: {len(manifest)}/{len(MODELS)} models built in {OUT_DIR}")


if __name__ == "__main__":
    main()
