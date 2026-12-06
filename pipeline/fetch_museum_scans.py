#!/usr/bin/env python3
"""
Download & Blender-decimate 100% Public Domain (CC0 / Public Domain Mark 1.0)
SMK Royal Cast Collection 3D museum scans into external_assets/scans/*.glb.

Targets (10 Public Domain Mark 1.0 SMK Royal Cast Collection 3D scans):
  1.  athena_promachos.glb   : Athena Pallas Giustiniani (SMK KAS255)
  2.  caryatid.glb           : Erechtheion Caryatid C (SMK KAS838)
  3.  zeus_artemision.glb    : Zeus / Poseidon of Artemision (SMK KAS2100)
  4.  kore_acropolis.glb     : Acropolis Kore (SMK KAS1800)
  5.  sophocles_theatre.glb  : Standing Sophocles 496-406 BCE (SMK KAS633)
  6.  athena_lemnia.glb      : Athena Lemnia by Phidias (SMK KAS40)
  7.  apollo_lykeios.glb     : Apollo Lykeios (SMK KAS1026)
  8.  hermes_head.glb        : Bearded Hermes Head for Classical Herms (SMK KAS2373)
  9.  dionysus_reclining.glb : Parthenon East Pediment Reclining Dionysus (SMK KAS2115)
  10. athena_armed.glb       : Standing Armed Athena w/ Shield (SMK KAS2128)
"""
import json
import os
import struct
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
    {
        "name": "kore_acropolis",
        "url": "https://api.smk.dk/api/v1/download-3d/1n79h939z_KAS1800_small.stl",
        "target_tris": 6000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "sophocles_theatre",
        "url": "https://api.smk.dk/api/v1/download-3d/rx913v90j_KAS633_small.stl",
        "target_tris": 6000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "athena_lemnia",
        "url": "https://api.smk.dk/api/v1/download-3d/p5547x350_KAS40_small.stl",
        "target_tris": 7000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "dionysus_reclining",
        "url": "https://api.smk.dk/api/v1/download-3d/j3860c48v_KAS2115_small.stl",
        "target_tris": 7000,
        "rot_z_deg": 0.0,
        "reclining": True,
    },
    {
        "name": "athena_armed",
        "url": "https://api.smk.dk/api/v1/download-3d/q811kq429_KAS2128.stl",
        "target_tris": 7000,
        "rot_z_deg": 0.0,
    },
]

DYNAMIC_SCANS = [
    {
        "name": "caryatid",
        "object_number": "KAS838",
        "fallback_url": None,
        "target_tris": 7000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "apollo_lykeios",
        "object_number": "KAS1026",
        "fallback_url": "https://api.smk.dk/api/v1/download-3d/8k71nm34s_KAS1026_small.stl",
        "target_tris": 7000,
        "rot_z_deg": 0.0,
    },
    {
        "name": "hermes_head",
        "object_number": "KAS2373",
        "fallback_url": None,
        "target_tris": 4000,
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


def is_valid_stl(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 1024:
        return False
    size = path.stat().st_size
    with open(path, "rb") as f:
        header = f.read(84)
    if len(header) < 84:
        return False
    if header[:5] == b"solid" and b"\x00" not in header:
        return True  # ASCII STL
    n_tris = struct.unpack("<I", header[80:84])[0]
    expected = 84 + n_tris * 50
    return n_tris > 0 and size == expected


def download_file(url: str, dest: Path) -> Path:
    is_stl = dest.suffix.lower() == ".stl"
    if dest.exists() and (is_valid_stl(dest) if is_stl else dest.stat().st_size > 50_000):
        print(f"[scans] cached {dest.name} ({dest.stat().st_size // 1024} KB)")
        return dest
    if dest.exists():
        print(f"[scans] removing truncated/invalid {dest.name} ({dest.stat().st_size // 1024} KB)")
        dest.unlink()
    print(f"[scans] downloading {url} -> {dest.name} ...")

    # Probe Content-Length + Accept-Ranges via HTTP/1.1 HEAD; download in resilient 2 MB Range chunks
    # so SMK's Varnish proxy never truncates long single-stream transfers!
    head = subprocess.run(
        ["curl", "--http1.1", "-fsSI", "-A", "athens-406bce/1.0", url],
        capture_output=True, text=True,
    )
    total_len = 0
    supports_ranges = False
    for line in head.stdout.splitlines():
        low = line.lower()
        if low.startswith("content-length:"):
            total_len = int(line.split(":", 1)[1].strip())
        elif low.startswith("accept-ranges:") and "bytes" in low:
            supports_ranges = True

    if supports_ranges and total_len > 2_000_000:
        chunk_size = 512 * 1024
        with open(dest, "wb") as out:
            offset = 0
            while offset < total_len:
                end = min(total_len - 1, offset + chunk_size - 1)
                expected = end - offset + 1
                chunk_data = None
                for attempt in range(1, 8):
                    res = subprocess.run(
                        [
                            "curl", "--http1.1", "-fsSL",
                            "-A", "athens-406bce/1.0",
                            "--connect-timeout", "15", "--max-time", "45",
                            "-r", f"{offset}-{end}", url,
                        ],
                        capture_output=True,
                    )
                    if res.returncode == 0 and len(res.stdout) == expected:
                        chunk_data = res.stdout
                        break
                if chunk_data is None:
                    raise RuntimeError(f"Failed range {offset}-{end} for {dest.name}")
                out.write(chunk_data)
                offset = end + 1
        if is_valid_stl(dest) if is_stl else dest.stat().st_size == total_len:
            print(f"[scans] saved {dest.name} ({dest.stat().st_size // 1024} KB, ranged)")
            return dest

    for attempt in range(1, 5):
        if dest.exists():
            dest.unlink()
        cmd = [
            "curl", "--http1.1", "-fL", "--silent", "--show-error",
            "--retry", "3", "--retry-delay", "2",
            "--connect-timeout", "20", "--max-time", "240",
            "-A", "athens-406bce/1.0",
            "-o", str(dest), url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode == 0 and (is_valid_stl(dest) if is_stl else dest.stat().st_size > 50_000):
            print(f"[scans] saved {dest.name} ({dest.stat().st_size // 1024} KB)")
            return dest
        print(f"[scans] retry {attempt}/4 for {dest.name} (size={dest.stat().st_size if dest.exists() else 0} B, rc={res.returncode})")
    raise RuntimeError(f"Failed to download complete file for {dest.name} from {url}")


BLENDER_SCRIPT = r'''
import bpy
import sys
import math
from mathutils import Vector

argv = sys.argv
argv = argv[argv.index("--") + 1:]
in_path, out_path, target_tris_s, reclining_s = argv[0], argv[1], argv[2], argv[3]
target_tris = int(target_tris_s)
is_reclining = reclining_s == "1"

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
if not is_reclining and dy > dz * 1.15 and dy > dx * 1.15:
    obj.rotation_euler[0] = math.pi * 0.5
    bpy.ops.object.transform_apply(rotation=True)

# Recompute bbox, normalize height to 2.0m (or max dim to 2.2m for reclining figures), center X/Y, place base at Z=0
bbox = [Vector(c) for c in obj.bound_box]
min_x = min(v.x for v in bbox); max_x = max(v.x for v in bbox)
min_y = min(v.y for v in bbox); max_y = max(v.y for v in bbox)
min_z = min(v.z for v in bbox); max_z = max(v.z for v in bbox)
h = max(1e-4, max_z - min_z)
max_dim = max(1e-4, max_x - min_x, max_y - min_y, max_z - min_z)
s = (2.2 / max_dim) if is_reclining else (2.0 / h)
cx = (min_x + max_x) * 0.5
cy = (min_y + max_y) * 0.5

for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * s
    v.co.y = (v.co.y - cy) * s
    v.co.z = (v.co.z - min_z) * s
obj.data.update()
bpy.context.view_layer.update()
bbox2 = [Vector(c) for c in obj.bound_box]
dx2 = max(v.x for v in bbox2) - min(v.x for v in bbox2)
dy2 = max(v.y for v in bbox2) - min(v.y for v in bbox2)
dz2 = max(v.z for v in bbox2) - min(v.z for v in bbox2)
print(f"[blender] norm dims: dx={dx2:.3f} dy={dy2:.3f} dz={dz2:.3f}")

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

# Bake 16-ray BVH raytraced Ambient Occlusion into COLOR_0 so sunlit marble Korai & bronze
# statues have rich museum-grade drapery fold shadows (never blown-out chalk-white!)
from mathutils.bvhtree import BVHTree
mesh = obj.data
bvh = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
golden = math.pi * (3.0 - math.sqrt(5.0))
hemi_dirs = []
N_RAYS = 16
for k in range(N_RAYS):
    y_h = 0.08 + 0.88 * (k + 0.5) / N_RAYS
    r_h = math.sqrt(max(0.0, 1.0 - y_h * y_h))
    th = golden * k
    hemi_dirs.append((math.cos(th) * r_h, math.sin(th) * r_h, y_h))

vert_ao = [1.0] * len(mesh.vertices)
for vi, v in enumerate(mesh.vertices):
    n = v.normal.normalized()
    up = Vector((0.0, 0.0, 1.0)) if abs(n.z) < 0.9 else Vector((1.0, 0.0, 0.0))
    t1 = n.cross(up).normalized()
    t2 = n.cross(t1).normalized()
    origin = v.co + n * 0.004
    occ = 0.0
    for dx_h, dy_h, dz_h in hemi_dirs:
        d = (t1 * dx_h + t2 * dy_h + n * dz_h).normalized()
        hit = bvh.ray_cast(origin, d, 0.35)
        if hit[0] is not None:
            dist = hit[3]
            occ += max(0.0, 1.0 - dist / 0.35)
    ao = max(0.18, min(1.0, 1.0 - (occ / N_RAYS) * 1.45))
    vert_ao[vi] = ao

if "Col" in mesh.color_attributes:
    mesh.color_attributes.remove(mesh.color_attributes["Col"])
col_attr = mesh.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
for poly in mesh.polygons:
    for li in poly.loop_indices:
        vi = mesh.loops[li].vertex_index
        a = vert_ao[vi]
        col_attr.data[li].color = (a, a, a, 1.0)

print(f"[blender] final polys={len(obj.data.polygons)} (baked 16-ray BVH AO) -> exporting {out_path}")
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=False,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
'''


def main():
    if not Path(BLENDER).exists():
        print(f"[scans] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    # Resolve dynamic SMK 3D URLs via official SMK REST API (KAS838, KAS1026, KAS2373)
    for dsc in DYNAMIC_SCANS:
        obj_num = dsc["object_number"]
        resolved_url = None
        try:
            resolved_url = query_smk_3d_url(obj_num)
        except Exception as e:
            print(f"[scans] warn: could not resolve {obj_num} ({e})")
        url = resolved_url or dsc.get("fallback_url")
        if url:
            SCANS.append({
                "name": dsc["name"],
                "url": url,
                "target_tris": dsc["target_tris"],
                "rot_z_deg": dsc.get("rot_z_deg", 0.0),
                "reclining": dsc.get("reclining", False),
            })
            print(f"[scans] resolved {obj_num} ({dsc['name']}) -> {url}")
        else:
            print(f"[scans] ERROR: no 3D URL found for {obj_num} ({dsc['name']})", file=sys.stderr)

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_SCRIPT)
        script_path = tf.name

    try:
        force = "--force" in sys.argv
        for sc in SCANS:
            ext = Path(sc["url"].split("?")[0]).suffix or ".stl"
            raw_path = RAW_DIR / f"{sc['name']}{ext}"
            out_glb = OUT_DIR / f"{sc['name']}.glb"
            if not force and out_glb.exists() and out_glb.stat().st_size > 20_000:
                print(f"[scans] already built {out_glb.name} ({out_glb.stat().st_size // 1024} KB)")
                continue
            download_file(sc["url"], raw_path)
            recl_flag = "1" if sc.get("reclining") else "0"
            cmd = [
                BLENDER, "-b", "--python-exit-code", "1",
                "--python", script_path, "--",
                str(raw_path), str(out_glb), str(sc["target_tris"]), recl_flag,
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
