#!/usr/bin/env python3
"""
Download & Blender-decimate 100% Public Domain (CC0 / Public Domain Mark 1.0)
SMK Royal Cast Collection 3D museum scans into external_assets/scans/*.glb.

Targets:
  - athena_promachos.glb  : Athena Pallas Giustiniani (SMK KAS255)
  - caryatid.glb          : Erechtheion Caryatid C (SMK KAS838)
  - zeus_artemision.glb   : Zeus / Poseidon of Artemision (SMK KAS2100)
"""
import json
import os
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "scans"
RAW_DIR = OUT_DIR / "_raw"
OUT_DIR.mkdir(parents=True, exist_ok=True)
RAW_DIR.mkdir(parents=True, exist_ok=True)

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"

SCANS = [
    {
        "name": "athena_promachos",
        "url": "https://api.smk.dk/api/v1/download-3d/pz50h152p_KAS255_small.stl",
        "target_tris": 12000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "zeus_artemision",
        "url": "https://api.smk.dk/api/v1/download-3d/028711697_KAS2100_small.stl",
        "target_tris": 10000,
        "rot_z_deg": 0.0,
    },
]


def query_smk_3d_url(object_number: str) -> str | None:
    api_url = f"https://api.smk.dk/api/v1/art?object_number={object_number}"
    req = urllib.request.Request(api_url, headers={"User-Agent": "athens-406bce/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    items = data.get("items") or []
    for item in items:
        for f in item.get("files_3D") or []:
            u = f.get("url") or f.get("download_url") or ""
            if u.lower().endswith(".stl") or u.lower().endswith(".obj") or u.lower().endswith(".glb"):
                if "small" in u.lower():
                    return u
        for f in item.get("files_3D") or []:
            u = f.get("url") or f.get("download_url") or ""
            if u:
                return u
    return None


def download_file(url: str, dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 50_000:
        print(f"[scans] cached {dest.name} ({dest.stat().st_size // 1024} KB)")
        return dest
    print(f"[scans] downloading {url} -> {dest.name} ...")
    req = urllib.request.Request(url, headers={"User-Agent": "athens-406bce/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp, open(dest, "wb") as out:
        while True:
            chunk = resp.read(65536)
            if not chunk:
                break
            out.write(chunk)
    print(f"[scans] saved {dest.name} ({dest.stat().st_size // 1024} KB)")
    return dest


BLENDER_SCRIPT = r'''
import bpy
import sys
import math
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:]
in_path, out_path, target_tris_s = argv[0], argv[1], argv[2]
target_tris = int(target_tris_s)

bpy.ops.wm.read_factory_settings(use_empty=True)

if in_path.lower().endswith(".stl"):
    if hasattr(bpy.ops.wm, "stl_import"):
        bpy.ops.wm.stl_import(filepath=in_path)
    else:
        bpy.ops.import_mesh.stl(filepath=in_path)
elif in_path.lower().endswith(".obj"):
    if hasattr(bpy.ops.wm, "obj_import"):
        bpy.ops.wm.obj_import(filepath=in_path)
    else:
        bpy.ops.import_scene.obj(filepath=in_path)
elif in_path.lower().endswith(".glb") or in_path.lower().endswith(".gltf"):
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

# Inspect bounding box in Blender Z-up coordinates.
# Ensure longest axis is vertical (Z in Blender -> Y in glTF export!).
bbox = [Vector(c) for c in obj.bound_box]
xs = [v.x for v in bbox]
ys = [v.y for v in bbox]
zs = [v.z for v in bbox]
dx, dy, dz = max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)
print(f"[blender] raw dims: dx={dx:.3f} dy={dy:.3f} dz={dz:.3f}, polys={len(obj.data.polygons)}")

# If Y is the tallest axis (common in Y-up STLs imported into Z-up Blender), rotate +90 deg around X
if dy > dz * 1.15 and dy > dx * 1.15:
    obj.rotation_euler[0] = math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)

# Recompute bbox, normalize height to 2.0m, center X/Y, place feet at Z=0
bbox = [Vector(c) for c in obj.bound_box]
min_x = min(v.x for v in bbox); max_x = max(v.x for v in bbox)
min_y = min(v.y for v in bbox); max_y = max(v.y for v in bbox)
min_z = min(v.z for v in bbox); max_z = max(v.z for v in bbox)
h = max(1e-4, max_z - min_z)
s = 2.0 / h
cx = (min_x + max_x) * 0.5
cy = (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * s
    v.co.y = (v.co.y - cy) * s
    v.co.z = (v.co.z - min_z) * s
obj.data.update()

# Decimate to target_tris
cur_polys = len(obj.data.polygons)
if cur_polys > target_tris:
    ratio = max(0.01, min(1.0, target_tris / float(cur_polys)))
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)

# Smooth shading + recalc normals
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")

print(f"[blender] final polys={len(obj.data.polygons)} -> exporting {out_path}")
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
    if not Path(BLENDER).exists():
        print(f"[scans] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    # Query Caryatid C (KAS838) URL dynamically
    try:
        car_url = query_smk_3d_url("KAS838")
        if car_url:
            SCANS.append({
                "name": "caryatid",
                "url": car_url,
                "target_tris": 7000,
                "rot_z_deg": 0.0,
            })
            print(f"[scans] resolved KAS838 Caryatid -> {car_url}")
    except Exception as e:
        print(f"[scans] warn: could not resolve KAS838 ({e})")

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    try:
        for sc in SCANS:
            ext = Path(sc["url"].split("?")[0]).suffix or ".stl"
            raw_path = RAW_DIR / f"{sc['name']}{ext}"
            out_glb = OUT_DIR / f"{sc['name']}.glb"
            if out_glb.exists() and out_glb.stat().st_size > 20_000:
                print(f"[scans] already built {out_glb.name} ({out_glb.stat().st_size // 1024} KB)")
                continue
            download_file(sc["url"], raw_path)
            cmd = [
                BLENDER, "-b", "--python-exit-code", "1",
                "--python", script_path, "--",
                str(raw_path), str(out_glb), str(sc["target_tris"]),
            ]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
            if res.returncode != 0:
                print(f"[scans] Blender failed for {sc['name']}:\n{res.stderr[-800:]}", file=sys.stderr)
                continue
            for line in res.stdout.splitlines():
                if "[blender]" in line:
                    print(line)
            print(f"[scans] OK {out_glb.name} ({out_glb.stat().st_size // 1024} KB)")
    finally:
        try:
            os.unlink(script_path)
        except OSError:
            pass


if __name__ == "__main__":
    main()
