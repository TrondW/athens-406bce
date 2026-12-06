#!/usr/bin/env python3
"""
Download & Blender-optimize 7 Poly Haven 100% CC0 Photogrammetry 3D Cliff & Boulder Scans
into self-contained, lean WebGPU-ready GLB files in external_assets/pbr/models/<id>.glb.

Targets:
  - coastal_cliff_01   (2k textures, ~7000 tris)
  - coastal_cliff_02   (2k textures, ~7000 tris)
  - coastal_cliff_04   (1k textures, ~6000 tris)
  - rock_face_01       (1k textures, ~5500 tris)
  - rock_face_02       (1k textures, ~5500 tris)
  - boulder_01         (1k textures, ~2200 tris)
  - coast_land_rocks_02(1k textures, ~2800 tris)
"""
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = ROOT / "external_assets" / "pbr" / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"
USER_AGENT = "athens-406bce/1.0"

CLIFF_MODELS = [
    {"id": "coastal_cliff_01",    "res": "2k", "target_tris": 7000},
    {"id": "coastal_cliff_02",    "res": "2k", "target_tris": 7000},
    {"id": "coastal_cliff_04",    "res": "1k", "target_tris": 6000},
    {"id": "rock_face_01",        "res": "1k", "target_tris": 5500},
    {"id": "rock_face_02",        "res": "1k", "target_tris": 5500},
    {"id": "boulder_01",          "res": "1k", "target_tris": 2200},
    {"id": "coast_land_rocks_02", "res": "1k", "target_tris": 2800},
]


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 1024:
        return dest
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=90) as resp, open(dest, "wb") as out:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            out.write(chunk)
    return dest


def download_polyhaven_gltf(model_id: str, res: str) -> Path:
    api_url = f"https://api.polyhaven.com/files/{model_id}"
    data = fetch_json(api_url)
    gltf_section = data.get("gltf", {})
    if res not in gltf_section:
        res = "1k" if "1k" in gltf_section else next(iter(gltf_section.keys()))
    entry = gltf_section[res]["gltf"]
    gltf_url = entry["url"]
    raw_dir = MODELS_DIR / model_id
    raw_dir.mkdir(parents=True, exist_ok=True)

    gltf_filename = Path(gltf_url.split("?")[0]).name
    gltf_path = raw_dir / gltf_filename
    print(f"[cliffs] downloading {model_id} ({res}) ...")
    download_file(gltf_url, gltf_path)

    includes = entry.get("include") or {}
    for rel_path, meta in includes.items():
        inc_url = meta.get("url")
        if not inc_url:
            continue
        dest = raw_dir / rel_path
        download_file(inc_url, dest)

    return gltf_path


BLENDER_SCRIPT = r'''
import bpy
import json
import sys
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:]
in_path, out_path, target_tris_s, meta_path = argv[0], argv[1], argv[2], argv[3]
target_tris = int(target_tris_s)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=in_path)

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

# Compute bounding box in Blender Z-up space
bbox = [Vector(c) for c in obj.bound_box]
min_x = min(v.x for v in bbox); max_x = max(v.x for v in bbox)
min_y = min(v.y for v in bbox); max_y = max(v.y for v in bbox)
min_z = min(v.z for v in bbox); max_z = max(v.z for v in bbox)
dx = max(1e-4, max_x - min_x)
dy = max(1e-4, max_y - min_y)
dz = max(1e-4, max_z - min_z)
max_dim = max(dx, dy, dz)

# Normalize so max dimension is 2.0 units, centered at origin (0, 0, 0)
scale = 2.0 / max_dim
cx = (min_x + max_x) * 0.5
cy = (min_y + max_y) * 0.5
cz = (min_z + max_z) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * scale
    v.co.y = (v.co.y - cy) * scale
    v.co.z = (v.co.z - cz) * scale
obj.data.update()

# Count triangles (approx via polygons -> triangulate if needed)
obj.data.calc_loop_triangles()
cur_tris = len(obj.data.loop_triangles)
print(f"[blender] raw tris={cur_tris}, raw_dims=({dx:.2f}, {dy:.2f}, {dz:.2f})")

if cur_tris > target_tris:
    ratio = max(0.001, min(1.0, target_tris / float(cur_tris)))
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.calc_loop_triangles()
    # Second pass if mesh had disconnected shells/seams that slowed first pass
    if len(obj.data.loop_triangles) > target_tris * 1.4:
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=0.006)
        bpy.ops.object.mode_set(mode="OBJECT")
        obj.data.calc_loop_triangles()
        cur2 = len(obj.data.loop_triangles)
        if cur2 > target_tris:
            mod2 = obj.modifiers.new("Decimate2", "DECIMATE")
            mod2.decimate_type = "COLLAPSE"
            mod2.ratio = max(0.001, min(1.0, target_tris / float(cur2)))
            mod2.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=mod2.name)

bpy.ops.object.shade_smooth()
obj.data.calc_loop_triangles()
final_tris = len(obj.data.loop_triangles)

# Recompute normalized dims in Y-up glTF space: (X, Z_blender->Y_gltf, Y_blender->Z_gltf)
bbox2 = [Vector(c) for c in obj.bound_box]
nx = max(v.x for v in bbox2) - min(v.x for v in bbox2)
ny = max(v.z for v in bbox2) - min(v.z for v in bbox2)
nz = max(v.y for v in bbox2) - min(v.y for v in bbox2)

# Pack all external PBR textures into the .blend state so GLB is 100% self-contained
try:
    bpy.ops.file.pack_all()
except Exception as e:
    print(f"[blender] pack_all note: {e}")

print(f"[blender] final tris={final_tris}, gltf_dims=({nx:.3f}, {ny:.3f}, {nz:.3f}) -> {out_path}")

export_kwargs = dict(
    filepath=out_path,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_image_format="JPEG",
)
try:
    bpy.ops.export_scene.gltf(**export_kwargs)
except TypeError:
    export_kwargs.pop("export_image_format", None)
    bpy.ops.export_scene.gltf(**export_kwargs)

with open(meta_path, "w") as f:
    json.dump({"tris": final_tris, "dims": [round(nx, 3), round(ny, 3), round(nz, 3)]}, f)
'''


def main():
    if not Path(BLENDER).exists():
        print(f"[cliffs] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    manifest = {}
    manifest_file = MODELS_DIR / "manifest.json"
    if manifest_file.exists():
        try:
            manifest = json.loads(manifest_file.read_text())
        except Exception:
            manifest = {}

    try:
        for spec in CLIFF_MODELS:
            mid = spec["id"]
            out_glb = MODELS_DIR / f"{mid}.glb"
            if out_glb.exists() and out_glb.stat().st_size > 25_000 and mid in manifest:
                print(f"[cliffs] cached {out_glb.name} ({out_glb.stat().st_size // 1024} KB, {manifest[mid].get('tris')} tris)")
                continue

            gltf_path = download_polyhaven_gltf(mid, spec["res"])
            with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as mf:
                meta_path = mf.name

            try:
                cmd = [
                    BLENDER, "-b", "--python-exit-code", "1",
                    "--python", script_path, "--",
                    str(gltf_path), str(out_glb), str(spec["target_tris"]), meta_path,
                ]
                res = subprocess.run(cmd, capture_output=True, text=True, timeout=240)
                if res.returncode != 0:
                    print(f"[cliffs] Blender failed for {mid}:\n{res.stderr[-1000:]}", file=sys.stderr)
                    sys.exit(1)
                for line in res.stdout.splitlines():
                    if "[blender]" in line:
                        print(f"  {line}")
                meta = json.loads(Path(meta_path).read_text())
                meta["res"] = spec["res"]
                meta["size_kb"] = out_glb.stat().st_size // 1024
                manifest[mid] = meta
                print(f"[cliffs] OK {out_glb.name} ({meta['size_kb']} KB, {meta['tris']} tris, dims={meta['dims']})")
            finally:
                try:
                    os.unlink(meta_path)
                except OSError:
                    pass

        manifest_file.write_text(json.dumps(manifest, indent=2))
        print(f"[cliffs] All {len(CLIFF_MODELS)} photogrammetry GLBs ready in {MODELS_DIR}")
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass


if __name__ == "__main__":
    main()
