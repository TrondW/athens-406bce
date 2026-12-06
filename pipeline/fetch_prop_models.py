#!/usr/bin/env python3
"""
Download & Blender-optimize 100% CC0 Poly Haven 3D Props & Botanicals into
gitignored `external_assets/pbr/models/props/<id>.glb` for WebGPU instancing.

Models (all 100% CC0 on Poly Haven):
  - antique_ceramic_vase_01 : Terracotta amphora / classical vase
  - ceramic_vase_01         : Smaller terracotta vessel
  - ceramic_vase_02         : Wide-bellied Attic terracotta vase
  - ceramic_vase_03         : Tall narrow-necked terracotta amphora
  - ceramic_vase_04         : Squat krater / bowl-style ceramic vessel
  - ceramic_pot             : Domestic Attic terracotta cooking/storage pot
  - jug_01                  : Classical handled terracotta oinochoe / wine jug
  - brass_pot_01            : Hammered bronze/brass cauldron pot
  - brass_vase_01           : Gleaming hammered bronze/brass pitcher/vase
  - Barrel_01               : Weathered wooden wine / olive-oil barrel
  - Barrel_02               : Stout iron-hooped wooden wine cask
  - WoodenTable_01          : Weathered merchant market table
  - WoodenTable_02          : Heavy timber workshop / banking table
  - CheeseBox_01            : Slatted wooden produce / cheese crate box
  - WoodenChair_01          : Simple Classical wooden workshop stool / chair
  - shrub_01                : 3D Mediterranean shrub
  - grass_medium_02         : 3D grass clump
  - island_tree_01          : Gnarled Mediterranean tree asset (optional)
"""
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
    {"id": "antique_ceramic_vase_01", "height": 0.88, "target_tris": 1400, "alpha": False},
    {"id": "ceramic_vase_01",         "height": 0.68, "target_tris": 1200, "alpha": False},
    {"id": "ceramic_vase_02",         "height": 0.76, "target_tris": 1100, "alpha": False},
    {"id": "ceramic_vase_03",         "height": 0.82, "target_tris": 1100, "alpha": False},
    {"id": "ceramic_vase_04",         "height": 0.62, "target_tris": 1000, "alpha": False},
    {"id": "ceramic_pot",             "height": 0.48, "target_tris": 900,  "alpha": False},
    {"id": "jug_01",                  "height": 0.52, "target_tris": 1100, "alpha": False},
    {"id": "brass_pot_01",            "height": 0.44, "target_tris": 1100, "alpha": False},
    {"id": "brass_vase_01",           "height": 0.64, "target_tris": 1100, "alpha": False},
    {"id": "Barrel_01",               "height": 0.96, "target_tris": 1600, "alpha": False},
    {"id": "Barrel_02",               "height": 0.88, "target_tris": 1500, "alpha": False},
    {"id": "WoodenTable_01",          "height": 0.84, "target_tris": 1500, "alpha": False},
    {"id": "WoodenTable_02",          "height": 0.86, "target_tris": 1500, "alpha": False},
    {"id": "CheeseBox_01",            "height": 0.36, "target_tris": 900,  "alpha": False},
    {"id": "WoodenChair_01",          "height": 0.82, "target_tris": 1200, "alpha": False},
    {"id": "shrub_01",                "height": 1.25, "target_tris": 2200, "alpha": True},
    {"id": "grass_medium_02",         "height": 0.56, "target_tris": 1400, "alpha": True},
    {"id": "island_tree_01",          "height": 6.20, "target_tris": 3600, "alpha": True},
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
in_path, out_path, target_h_s, target_tris_s, preserve_alpha_s = argv[0], argv[1], argv[2], argv[3], argv[4]
target_h = float(target_h_s)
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

# Compute world bounding box in Blender Z-up space, center X/Y, place base at Z=0, scale to target_h
bbox = [Vector(c) for c in obj.bound_box]
min_x = min(v.x for v in bbox); max_x = max(v.x for v in bbox)
min_y = min(v.y for v in bbox); max_y = max(v.y for v in bbox)
min_z = min(v.z for v in bbox); max_z = max(v.z for v in bbox)
h = max(1e-4, max_z - min_z)
s = target_h / h
cx = (min_x + max_x) * 0.5
cy = (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * s
    v.co.y = (v.co.y - cy) * s
    v.co.z = (v.co.z - min_z) * s
obj.data.update()

# Count triangles (polygons * ~1.5 for quads)
raw_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
print(f"[blender] imported raw_tris={raw_tris}, raw_h={h:.3f}m -> norm_h={target_h:.2f}m, mats={len(obj.data.materials)}")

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


def main():
    if not Path(BLENDER).exists():
        print(f"[props] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    manifest = {}
    try:
        for m in MODELS:
            mid = m["id"]
            raw_dir = OUT_DIR / mid
            out_glb = OUT_DIR / f"{mid}.glb"
            if out_glb.exists() and out_glb.stat().st_size > 15_000:
                print(f"[props] cached {out_glb.name} ({out_glb.stat().st_size // 1024} KB)")
                manifest[mid] = {"glb": f"{mid}.glb", "height": m["height"], "kb": out_glb.stat().st_size // 1024}
                continue
            try:
                print(f"[props] fetching {mid} (1k gltf) ...")
                gltf_path = fetch_polyhaven_gltf(mid, raw_dir)
                cmd = [
                    BLENDER, "-b", "--python-exit-code", "1",
                    "--python", script_path, "--",
                    str(gltf_path), str(out_glb),
                    str(m["height"]), str(m["target_tris"]),
                    "1" if m["alpha"] else "0",
                ]
                res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
                if res.returncode != 0:
                    print(f"[props] Blender failed for {mid}:\n{res.stderr[-800:]}", file=sys.stderr)
                    continue
                for line in res.stdout.splitlines():
                    if "[blender]" in line:
                        print(f"  {mid}: {line}")
                kb = out_glb.stat().st_size // 1024
                print(f"[props] OK {out_glb.name} ({kb} KB)")
                manifest[mid] = {"glb": f"{mid}.glb", "height": m["height"], "kb": kb}
            except Exception as e:
                print(f"[props] warn: failed {mid}: {e}", file=sys.stderr)
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass

    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"[props] done: {len(manifest)}/{len(MODELS)} models built in {OUT_DIR}")


if __name__ == "__main__":
    main()
