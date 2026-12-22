"""Headless Blender Photo-to-3D Modeling System for the Athens 406 BCE Artifact Library.

Turns Public Domain / CC0 museum photographs + real recorded dimensions from
`data/manifests/artifacts_catalog.json` into game-ready, real-world-scaled `.glb`
props under `.gitignore`'d `external_assets/artifacts/models/<id>.glb`.

Usage:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P \
      pipeline/build_artifact_models.py -- --ids met-250552 met-12345 --preview
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P \
      pipeline/build_artifact_models.py -- --limit 12
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "data" / "manifests" / "artifacts_catalog.json"
PHOTO_DIR = ROOT / "external_assets" / "artifacts" / "photos"
MODEL_DIR = ROOT / "external_assets" / "artifacts" / "models"
PREVIEW_DIR = ROOT / "external_assets" / "artifacts" / "previews"

# Authentic normalized (radius_frac, height_frac) Attic vessel profiles
VESSEL_PROFILES: dict[str, list[tuple[float, float]]] = {
    "amphora": [
        (0.00, 0.00), (0.30, 0.00), (0.32, 0.05), (0.20, 0.11),
        (0.32, 0.24), (0.48, 0.44), (0.50, 0.56), (0.43, 0.68),
        (0.24, 0.76), (0.20, 0.84), (0.22, 0.93), (0.31, 0.98),
        (0.29, 1.00), (0.19, 0.96), (0.16, 0.80),
    ],
    "hydria": [
        (0.00, 0.00), (0.32, 0.00), (0.34, 0.05), (0.22, 0.10),
        (0.38, 0.26), (0.50, 0.48), (0.47, 0.64), (0.34, 0.72),
        (0.19, 0.78), (0.19, 0.90), (0.31, 0.97), (0.28, 1.00),
        (0.16, 0.94), (0.15, 0.78),
    ],
    "krater": [
        (0.00, 0.00), (0.30, 0.00), (0.31, 0.05), (0.16, 0.12),
        (0.16, 0.20), (0.34, 0.34), (0.42, 0.56), (0.45, 0.78),
        (0.50, 0.94), (0.53, 1.00), (0.47, 1.00), (0.40, 0.84),
        (0.34, 0.46),
    ],
    "pelike": [
        (0.00, 0.00), (0.36, 0.00), (0.38, 0.05), (0.48, 0.22),
        (0.50, 0.38), (0.42, 0.56), (0.28, 0.72), (0.23, 0.86),
        (0.33, 0.98), (0.30, 1.00), (0.20, 0.92), (0.20, 0.72),
    ],
    "stamnos": [
        (0.00, 0.00), (0.32, 0.00), (0.33, 0.05), (0.46, 0.28),
        (0.50, 0.56), (0.46, 0.76), (0.32, 0.86), (0.29, 0.93),
        (0.34, 0.98), (0.31, 1.00), (0.24, 0.92),
    ],
    "lekythos": [
        (0.00, 0.00), (0.32, 0.00), (0.33, 0.05), (0.19, 0.10),
        (0.36, 0.24), (0.40, 0.54), (0.36, 0.64), (0.14, 0.70),
        (0.11, 0.86), (0.21, 0.96), (0.19, 1.00), (0.10, 0.96),
    ],
    "oinochoe": [
        (0.00, 0.00), (0.30, 0.00), (0.31, 0.05), (0.44, 0.28),
        (0.47, 0.50), (0.40, 0.68), (0.22, 0.78), (0.21, 0.88),
        (0.28, 0.98), (0.24, 1.00), (0.18, 0.88),
    ],
    "kylix": [
        (0.00, 0.00), (0.26, 0.00), (0.27, 0.05), (0.11, 0.12),
        (0.09, 0.34), (0.28, 0.52), (0.46, 0.74), (0.50, 0.98),
        (0.47, 1.00), (0.40, 0.76), (0.16, 0.50),
    ],
    "skyphos": [
        (0.00, 0.00), (0.28, 0.00), (0.29, 0.06), (0.39, 0.30),
        (0.45, 0.64), (0.48, 0.98), (0.44, 1.00), (0.38, 0.64),
        (0.26, 0.16),
    ],
    "kantharos": [
        (0.00, 0.00), (0.28, 0.00), (0.29, 0.05), (0.12, 0.14),
        (0.11, 0.26), (0.36, 0.42), (0.43, 0.70), (0.46, 0.98),
        (0.42, 1.00), (0.34, 0.62),
    ],
    "pyxis": [
        (0.00, 0.00), (0.42, 0.00), (0.44, 0.08), (0.38, 0.32),
        (0.40, 0.68), (0.45, 0.76), (0.44, 0.84), (0.16, 0.90),
        (0.12, 0.96), (0.00, 1.00),
    ],
    "aryballos": [
        (0.00, 0.00), (0.16, 0.00), (0.44, 0.26), (0.48, 0.50),
        (0.36, 0.72), (0.16, 0.82), (0.16, 0.90), (0.32, 0.96),
        (0.30, 1.00), (0.14, 0.94),
    ],
    "loutrophoros": [
        (0.00, 0.00), (0.30, 0.00), (0.31, 0.05), (0.16, 0.12),
        (0.42, 0.36), (0.44, 0.52), (0.22, 0.62), (0.15, 0.82),
        (0.17, 0.92), (0.34, 0.99), (0.31, 1.00), (0.14, 0.90),
    ],
    "pithos": [
        (0.00, 0.00), (0.24, 0.00), (0.38, 0.18), (0.50, 0.48),
        (0.49, 0.70), (0.36, 0.84), (0.32, 0.92), (0.39, 0.98),
        (0.35, 1.00), (0.26, 0.90),
    ],
    "bowl": [
        (0.00, 0.00), (0.28, 0.00), (0.30, 0.08), (0.42, 0.36),
        (0.49, 0.78), (0.50, 0.98), (0.46, 1.00), (0.38, 0.42),
    ],
    "cauldron": [
        (0.00, 0.00), (0.28, 0.08), (0.44, 0.32), (0.50, 0.60),
        (0.46, 0.84), (0.38, 0.94), (0.44, 1.00), (0.37, 0.94),
    ],
    "louterion": [
        (0.00, 0.00), (0.28, 0.00), (0.29, 0.06), (0.14, 0.14),
        (0.12, 0.48), (0.15, 0.66), (0.36, 0.78), (0.50, 0.94),
        (0.51, 1.00), (0.45, 1.00), (0.30, 0.82),
    ],
    "thymiaterion": [
        (0.00, 0.00), (0.34, 0.00), (0.35, 0.06), (0.12, 0.16),
        (0.10, 0.46), (0.28, 0.60), (0.32, 0.72), (0.20, 0.84),
        (0.08, 0.94), (0.00, 1.00),
    ],
}


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_photo_material(name: str, photo_path: Path | None, medium: str, bump_strength: float = 0.08) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    med = medium.lower()
    is_bronze = "bronze" in med
    is_stone = "marble" in med or "limestone" in med
    if is_bronze:
        bsdf.inputs["Base Color"].default_value = (0.34, 0.28, 0.17, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.88
        bsdf.inputs["Roughness"].default_value = 0.32
    elif is_stone:
        bsdf.inputs["Base Color"].default_value = (0.82, 0.78, 0.70, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.68
    else:
        # Authentic vitrified Attic terracotta slip: warm satin sheen + subtle clearcoat glaze
        bsdf.inputs["Base Color"].default_value = (0.52, 0.27, 0.16, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.34
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.62
            bsdf.inputs["Coat Roughness"].default_value = 0.18
        if "Specular IOR Level" in bsdf.inputs:
            bsdf.inputs["Specular IOR Level"].default_value = 0.58

    if photo_path and photo_path.exists():
        img = bpy.data.images.load(str(photo_path))
        img.pack()
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        tex.extension = "EXTEND"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

        # Layer subtle potter's wheel-throw micro-striations / mineral grain with photo relief
        texcoord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (1.0, 28.0, 1.0) if not (is_bronze or is_stone) else (12.0, 12.0, 12.0)
        nt.links.new(texcoord.outputs["Generated"], mapping.inputs["Vector"])
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 6.5
        noise.inputs["Detail"].default_value = 6.0
        noise.inputs["Roughness"].default_value = 0.55
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

        # Modulate roughness slightly across the surface so reflections break up organically
        if not is_bronze:
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.inputs["To Min"].default_value = 0.56 if is_stone else 0.24
            mr.inputs["To Max"].default_value = 0.82 if is_stone else 0.48
            nt.links.new(noise.outputs["Fac"], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = max(0.06, bump_strength)
        bump.inputs["Distance"].default_value = 0.008
        if bump_strength >= 0.15:
            nt.links.new(tex.outputs["Color"], bump.inputs["Height"])
        else:
            mix_h = nt.nodes.new("ShaderNodeMath")
            mix_h.operation = "MULTIPLY_ADD"
            mix_h.inputs[1].default_value = 0.65
            nt.links.new(tex.outputs["Color"], mix_h.inputs[0])
            nt.links.new(noise.outputs["Fac"], mix_h.inputs[2])
            nt.links.new(mix_h.outputs["Value"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_accent_material(name: str, medium: str) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    med = medium.lower()
    if "bronze" in med:
        bsdf.inputs["Base Color"].default_value = (0.28, 0.24, 0.14, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.85
        bsdf.inputs["Roughness"].default_value = 0.38
    elif "marble" in med or "limestone" in med:
        bsdf.inputs["Base Color"].default_value = (0.76, 0.72, 0.64, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.78
    else:
        # Glossy vitrified Attic black-slip glaze for foot rings, lips & strap handles
        bsdf.inputs["Base Color"].default_value = (0.042, 0.036, 0.032, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.22
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.75
            bsdf.inputs["Coat Roughness"].default_value = 0.14
    return mat


def add_handle(name: str, pts: list[tuple[float, float, float]], radius: float, mat: bpy.types.Material, flatten: float = 0.58) -> bpy.types.Object:
    curve = bpy.data.curves.new(name=f"{name}_crv", type="CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = 5
    curve.resolution_u = 16
    spline = curve.splines.new("NURBS")
    spline.points.add(len(pts) - 1)
    for i, (x, y, z) in enumerate(pts):
        spline.points[i].co = (x, y, z, 1.0)
    spline.use_endpoint_u = True
    spline.order_u = min(3, len(pts))
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    # Gently flatten Y thickness into authentic hand-pulled Attic strap handle profile
    if flatten < 0.99:
        for v in obj.data.vertices:
            v.co.y *= flatten
    obj.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return obj


def add_collar_ring(name: str, radius: float, z: float, thick: float, mat: bpy.types.Material) -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        major_segments=48, minor_segments=12,
        major_radius=radius, minor_radius=thick,
        location=(0.0, 0.0, z),
    )
    ring = bpy.context.active_object
    ring.name = name
    ring.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ring


def build_lathe_vessel(item: dict, photo_path: Path | None) -> list[bpy.types.Object]:
    spec = item["photoTo3d"]
    h = float(spec["heightM"])
    d = float(spec["diameterM"])
    profile_name = spec["profile"]
    profile = VESSEL_PROFILES.get(profile_name, VESSEL_PROFILES["amphora"])
    segs = 56

    bm = bmesh.new()
    rings = []
    for r_frac, z_frac in profile:
        r = r_frac * d
        z = z_frac * h
        if r <= 1e-5:
            v = bm.verts.new((0.0, 0.0, z))
            rings.append([v])
        else:
            ring = []
            for s in range(segs):
                a = 2.0 * math.pi * s / segs
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        if len(r0) == 1 and len(r1) > 1:
            for s in range(segs):
                bm.faces.new((r0[0], r1[(s + 1) % segs], r1[s]))
        elif len(r1) == 1 and len(r0) > 1:
            for s in range(segs):
                bm.faces.new((r0[s], r0[(s + 1) % segs], r1[0]))
        elif len(r0) > 1 and len(r1) > 1:
            for s in range(segs):
                ns = (s + 1) % segs
                bm.faces.new((r0[s], r0[ns], r1[ns], r1[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    # Cylindrical wrap around -Y front face so museum photo centers cleanly on the painted belly,
    # keeping top/bottom studio-backdrop bleed off the black-slip foot ring and flared lip.
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            ang = math.atan2(co.x, -co.y)
            u = 0.5 + ang / math.pi * 0.5
            zf = max(0.0, min(1.0, co.z / max(h, 1e-4)))
            v = max(0.08, min(0.92, 0.08 + zf * 0.84))
            loop[uv_layer].uv = (u, v)

    mesh = bpy.data.meshes.new(f"{item['id']}_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(item["id"], mesh)
    bpy.context.collection.objects.link(obj)
    body_mat = make_photo_material(f"{item['id']}_mat", photo_path, item["medium"], bump_strength=0.04)
    accent = make_accent_material(f"{item['id']}_accent", item["medium"])
    obj.data.materials.append(body_mat)
    obj.data.materials.append(accent)
    # Assign dark Attic black-slip to the foot ring (bottom 8%) and upper lip/interior neck
    # so zero white studio backdrop appears on the foot or rim.
    if "terracotta" in item["medium"].lower() or "clay" in item["medium"].lower() or "ceramic" in item["medium"].lower():
        for poly in obj.data.polygons:
            zc = sum(obj.data.vertices[vi].co.z for vi in poly.vertices) / len(poly.vertices)
            if zc < h * 0.085 or zc > h * 0.90:
                poly.material_index = 1
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()

    objs = [obj]
    hr = max(0.008, d * 0.036)
    # Raised classical potter's fillet collars at foot-to-belly & neck-to-shoulder joins
    if profile_name in ("amphora", "hydria", "lekythos", "oinochoe", "loutrophoros"):
        objs.append(add_collar_ring(f"{item['id']}_neck_ring", d * 0.215, h * 0.775, max(0.003, d * 0.016), accent))
        objs.append(add_collar_ring(f"{item['id']}_foot_ring", d * 0.305, h * 0.048, max(0.003, d * 0.016), accent))
    elif profile_name in ("krater", "stamnos", "pelike", "kantharos", "kylix"):
        objs.append(add_collar_ring(f"{item['id']}_foot_ring", d * 0.295, h * 0.052, max(0.003, d * 0.015), accent))
        if profile_name == "krater":
            objs.append(add_collar_ring(f"{item['id']}_lip_ring", d * 0.505, h * 0.96, max(0.004, d * 0.018), accent))
    if profile_name in ("amphora", "pelike", "loutrophoros"):
        for s in (-1, 1):
            objs.append(add_handle(f"{item['id']}_h{s}", [
                (s * d * 0.21, 0, h * 0.87),
                (s * d * 0.42, 0, h * 0.86),
                (s * d * 0.46, 0, h * 0.72),
                (s * d * 0.36, 0, h * 0.62),
            ], hr, accent))
            # Clay rotelle / attachment boss where handle meets shoulder
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=hr * 1.45,
                                                 location=(s * d * 0.365, 0, h * 0.625))
            boss = bpy.context.active_object
            boss.scale = (1.0, 0.75, 0.9)
            boss.data.materials.append(accent)
            bpy.ops.object.shade_smooth()
            objs.append(boss)
    elif profile_name == "hydria":
        for s in (-1, 1):
            objs.append(add_handle(f"{item['id']}_side{s}", [
                (s * d * 0.44, -d * 0.14, h * 0.55),
                (s * d * 0.62, 0, h * 0.60),
                (s * d * 0.44, d * 0.14, h * 0.55),
            ], hr * 0.9, accent))
        objs.append(add_handle(f"{item['id']}_back", [
            (0, d * 0.18, h * 0.88),
            (0, d * 0.38, h * 0.86),
            (0, d * 0.46, h * 0.64),
        ], hr * 0.95, accent))
    elif profile_name in ("krater", "kylix", "skyphos", "kantharos", "stamnos"):
        y_top = h * (0.98 if profile_name in ("kantharos", "kylix") else 0.72)
        for s in (-1, 1):
            objs.append(add_handle(f"{item['id']}_h{s}", [
                (s * d * 0.39, 0, h * 0.56),
                (s * d * 0.58, 0, y_top * 0.88),
                (s * d * 0.50, 0, y_top * 0.98),
                (s * d * 0.40, 0, y_top * 0.84),
            ], hr * 0.85, accent))
    elif profile_name in ("oinochoe", "lekythos"):
        objs.append(add_handle(f"{item['id']}_h", [
            (0, d * 0.16, h * 0.88),
            (0, d * 0.36, h * 0.90),
            (0, d * 0.39, h * 0.68),
            (0, d * 0.31, h * 0.58),
        ], hr * 0.85, accent))
    return objs


def build_relief_slab(item: dict, photo_path: Path | None) -> list[bpy.types.Object]:
    spec = item["photoTo3d"]
    h = float(spec["heightM"])
    w = max(0.18, float(spec["diameterM"]) * 0.95)
    t = max(0.055, min(0.18, w * 0.16))

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, h * 0.5))
    slab = bpy.context.active_object
    slab.name = item["id"]
    slab.scale = (w, t, h)
    bpy.ops.object.transform_apply(scale=True)
    bev = slab.modifiers.new("Bevel", "BEVEL")
    bev.width = min(w, t) * 0.08
    bev.segments = 2
    bpy.ops.object.modifier_apply(modifier="Bevel")
    # Assign museum photograph ONLY to the front (-Y) carved face with exact planar UV;
    # keep slab thickness sides, top, bottom & back in clean accent stone/terracotta.
    mesh = slab.data
    uv_layer = mesh.uv_layers.new(name="UVMap")
    accent = make_accent_material(f"{item['id']}_stone", item["medium"])
    slab.data.materials.append(make_photo_material(f"{item['id']}_mat", photo_path, item["medium"], bump_strength=0.32))
    slab.data.materials.append(accent)
    for poly in mesh.polygons:
        is_front = poly.normal.y < -0.7
        poly.material_index = 0 if is_front else 1
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            co = mesh.vertices[vi].co
            u = max(0.02, min(0.98, co.x / w + 0.5))
            v = max(0.02, min(0.98, co.z / h))
            uv_layer.data[li].uv = (u, v)

    objs = [slab]
    # Stepped base plinth + cornice cap for classical grave stelai & altars
    if item["category"] in ("stele", "altar", "relief"):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.04))
        base = bpy.context.active_object
        base.name = f"{item['id']}_base"
        base.scale = (w * 1.18, t * 1.45, 0.08)
        bpy.ops.object.transform_apply(scale=True)
        base.data.materials.append(accent)
        objs.append(base)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, h + 0.03))
        cap = bpy.context.active_object
        cap.name = f"{item['id']}_cap"
        cap.scale = (w * 1.14, t * 1.32, 0.06)
        bpy.ops.object.transform_apply(scale=True)
        cap.data.materials.append(accent)
        objs.append(cap)
    return objs


def build_lamp_body(item: dict, photo_path: Path | None) -> list[bpy.types.Object]:
    spec = item["photoTo3d"]
    h = max(0.035, float(spec["heightM"]))
    d = max(0.075, float(spec["diameterM"]))
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=d * 0.48, depth=h * 0.72, location=(0, 0, h * 0.36))
    body = bpy.context.active_object
    body.name = item["id"]
    bev = body.modifiers.new("Bevel", "BEVEL")
    bev.width = h * 0.22
    bev.segments = 3
    bpy.ops.object.modifier_apply(modifier="Bevel")
    body.data.materials.append(make_photo_material(f"{item['id']}_mat", photo_path, item["medium"], bump_strength=0.06))
    bpy.ops.object.shade_smooth()

    accent = make_accent_material(f"{item['id']}_nozzle", item["medium"])
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=h * 0.32, radius2=h * 0.16, depth=d * 0.45,
                                    location=(0, -d * 0.56, h * 0.34), rotation=(math.pi * 0.5, 0, 0))
    nozzle = bpy.context.active_object
    nozzle.name = f"{item['id']}_nozzle"
    nozzle.data.materials.append(accent)
    bpy.ops.object.shade_smooth()
    return [body, nozzle]


def build_one(item: dict) -> Path:
    clear_scene()
    photo_path = PHOTO_DIR / f"{item['id']}.jpg"
    if not photo_path.exists():
        photo_path = None

    method = item["photoTo3d"]["method"]
    if method == "lathe-vessel":
        objs = build_lathe_vessel(item, photo_path)
    elif method == "lamp-body":
        objs = build_lamp_body(item, photo_path)
    else:
        objs = build_relief_slab(item, photo_path)

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    out_glb = MODEL_DIR / f"{item['id']}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    return out_glb


def render_preview(glbs: list[Path], out_png: Path) -> None:
    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in scene.render.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 640
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.14, 0.13, 0.12, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    # Warm Mediterranean key light + cool sky fill
    bpy.ops.object.light_add(type="AREA", location=(2.4, -2.6, 3.2))
    key = bpy.context.active_object
    key.data.energy = 260.0
    key.data.color = (1.0, 0.90, 0.76)
    key.data.size = 2.0
    bpy.ops.object.light_add(type="AREA", location=(-2.5, -1.8, 2.0))
    fill = bpy.context.active_object
    fill.data.energy = 90.0
    fill.data.color = (0.76, 0.86, 1.0)
    fill.data.size = 2.5

    # Studio floor
    bpy.ops.mesh.primitive_plane_add(size=10.0, location=(0, 0, 0))
    floor = bpy.context.active_object
    fm = bpy.data.materials.new("Floor")
    fm.use_nodes = True
    fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.24, 0.22, 0.19, 1.0)
    fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.85
    floor.data.materials.append(fm)

    # Import & normalize each GLB evenly along X for a clean museum contact sheet
    n = len(glbs)
    spacing = 1.05
    for idx, gp in enumerate(glbs):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(gp))
        imported = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
        if not imported:
            continue
        obj = imported[0]
        # Scale gently for legibility across tiny lamps vs tall stelai
        dims = obj.dimensions
        max_dim = max(dims.x, dims.y, dims.z, 1e-4)
        sc = 0.68 / max_dim
        obj.scale = (sc, sc, sc)
        bpy.context.view_layer.update()
        # Re-seat on floor z=0
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        min_z = min(v.z for v in corners)
        x_pos = (idx - (n - 1) * 0.5) * spacing
        obj.location.x += x_pos
        obj.location.z -= min_z

    bpy.ops.object.camera_add(location=(0.0, -6.1, 0.90), rotation=(math.radians(82), 0, 0))
    cam = bpy.context.active_object
    cam.data.lens = 36
    scene.camera = cam

    # Add subtle crisp rim light from behind-top to showcase vitrified Attic glaze & smooth NURBS handles
    bpy.ops.object.light_add(type="AREA", location=(0.0, 2.8, 2.6))
    rim = bpy.context.active_object
    rim.data.energy = 210.0
    rim.data.color = (1.0, 0.94, 0.84)
    rim.data.size = 3.2
    rim.rotation_euler = (math.radians(-125), 0, 0)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)


def parse_args() -> dict:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ids: list[str] = []
    limit = 0
    preview = False
    i = 0
    while i < len(argv):
        if argv[i] == "--ids":
            i += 1
            while i < len(argv) and not argv[i].startswith("--"):
                ids.append(argv[i])
                i += 1
            continue
        elif argv[i] == "--limit" and i + 1 < len(argv):
            limit = int(argv[i + 1])
            i += 2
            continue
        elif argv[i] == "--preview":
            preview = True
        i += 1
    return {"ids": ids, "limit": limit, "preview": preview}


def main() -> None:
    args = parse_args()
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    items = catalog["items"]
    if args["ids"]:
        wanted = set(args["ids"])
        items = [it for it in items if it["id"] in wanted]
    if args["limit"] > 0:
        items = items[: args["limit"]]

    built: list[Path] = []
    built_map: dict[str, str] = {}
    for it in items:
        if it["photoTo3d"]["method"] == "existing-3d-scan":
            continue
        out_glb = build_one(it)
        built.append(out_glb)
        built_map[it["id"]] = str(out_glb.relative_to(ROOT))
        print(f"Built {out_glb.relative_to(ROOT)} ({out_glb.stat().st_size // 1024} KB)")

    # Update catalog modelPath flags for built items
    if built_map:
        for it in catalog["items"]:
            if it["id"] in built_map:
                it["modelPath"] = built_map[it["id"]]
        CATALOG_PATH.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if args["preview"] and built:
        sheet = PREVIEW_DIR / "artifacts_contact_sheet.png"
        render_preview(built[:6], sheet)
        print(f"Rendered preview contact sheet -> {sheet.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
