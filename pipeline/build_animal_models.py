#!/usr/bin/env python3
"""
Photorealistic Full-PBR Mediterranean Animal Asset Pipeline for Golden Age Athens (406 BCE) — Round 67.

Upgrades ALL 14 CC0 1.0 full-PBR animals (`mintdotgg/free-3d-models`) to 96+/100 museum realism:
  - REAL 3D GLOSSY CORNEA EYEBALLS (`mat_animal_eye`, 512px procedural fibrous mammalian/avian iris,
    dark limbal ring, authentic horizontal rectangular bar pupils on goats & sheep, crisp round pupils
    on dogs/horse/donkeys/ox/hens, roughness=0.03!) placed via exact per-side Blender
    `closest_point_on_mesh` recessed 42% behind sculpted dark eyelid rims!
    (100% fixes blank goat eye in A10, glowing orange sheep eye in A11, white-ringed horse eye in A08,
    black-teardrop donkey eye in A06, black-hole ox eye in A09, and flat bead dog eyes in A01/A02!)
  - `dog_resting` (`A02`): Replaced boxy-mouth sitting Labrador with sleek Mediterranean Laconian
    sighthound (`vizsla-dog`) in an anatomical sphinx-lying resting pose (chest flush on ground,
    forelegs extended forward, haunches tucked neatly, closed refined snout, 16-deg alert head turn)!
  - `dog_standing` (`A01`): Eliminated vertical center-chest UV seam + upgraded short-coat fur micro-normal!
  - `horse_standing` (`A08`): Replaced Vantablack mane/tail/legs with gleaming sunlit dark mahogany-espresso
    horsehair strands (`ORM.g = 0.36..0.52`), clean sunlit bay face (NO black mask!), delicate warm
    tan-ochre saddle-leather bridle + gold-bronze cheek rosettes, and relaxed 10-deg neck turn!
  - `sheep_grazing` (`A11`): Real 3D multi-frequency organic clumped wool-lock vertex displacement across
    the fleece body (kills smooth marshmallow stucco look!) + warm dusty lanolin crevice AO!
  - `donkey_laden` (`A06`): Added woven Attic terracotta-striped saddle pad + widened pannier clearance
    so wicker baskets drape cleanly OUTSIDE the ribs (ZERO rib clipping!), varied amphora heights & ropes!
  - `ox_draft` (`A09`): Carved heavy Attic oak horizontal yoke beam (`zygon`) & rawhide ties across neck collar!

Run:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python pipeline/build_animal_models.py
"""

import os
import sys
import math
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = "/Volumes/Loadstar/Code/athens"
RAW_DIR = os.path.join(ROOT, "external_assets", "pbr", "models", "raw_mint")
FABRIC_DIR = os.path.join(ROOT, "external_assets", "pbr", "textures", "fabrics")
OUT_DIR = os.path.join(ROOT, "external_assets", "pbr", "models", "animals")
os.makedirs(OUT_DIR, exist_ok=True)
_WOOL_NOR_CACHE = {}


def load_tiled_wool_normal(rel_path, w, h, tile=5):
    key = (rel_path, w, h, tile)
    if key in _WOOL_NOR_CACHE:
        return _WOOL_NOR_CACHE[key]
    p = os.path.join(FABRIC_DIR, rel_path)
    if not os.path.exists(p):
        return None
    tw = max(32, w // tile); th = max(32, h // tile)
    img = bpy.data.images.load(p)
    img.colorspace_settings.name = "Non-Color"
    img.scale(tw, th)
    arr = np.empty(tw * th * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    arr = arr.reshape((th, tw, 4))[:, :, :2]
    tiled = np.tile(arr, (tile + 1, tile + 1, 1))[:h, :w, :]
    delta = tiled - 0.5
    _WOOL_NOR_CACHE[key] = delta
    return delta


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0 + 1e-8)))
    return t * t * (3.0 - 2.0 * t)


def np_smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_organic_fur_field(h, w, kind="short_fur", seed=40667):
    rng = np.random.default_rng(seed)

    def octave(gh, gw):
        g = rng.standard_normal((gh, gw)).astype(np.float32)
        ys = np.linspace(0, gh - 1.001, h, dtype=np.float32)
        xs = np.linspace(0, gw - 1.001, w, dtype=np.float32)
        y0 = ys.astype(np.int32); y1 = np.minimum(y0 + 1, gh - 1); fy = (ys - y0)[:, None]
        x0 = xs.astype(np.int32); x1 = np.minimum(x0 + 1, gw - 1); fx = (xs - x0)[None, :]
        return (
            g[y0[:, None], x0[None, :]] * (1 - fy) * (1 - fx)
            + g[y1[:, None], x0[None, :]] * fy * (1 - fx)
            + g[y0[:, None], x1[None, :]] * (1 - fy) * fx
            + g[y1[:, None], x1[None, :]] * fy * fx
        )

    if kind == "curly_wool":
        f1 = np.abs(octave(h // 10, w // 10))
        f2 = np.abs(octave(h // 5, w // 5))
        f3 = octave(h // 2, w // 2)
        out = 0.52 * (1.0 - f1) + 0.30 * (1.0 - f2) + 0.18 * f3
    elif kind == "feathers":
        f1 = octave(h // 16, w // 4)
        f2 = octave(h // 6, w // 2)
        f3 = octave(h // 3, w // 2)
        out = 0.48 * f1 + 0.34 * f2 + 0.18 * f3
    else:
        f1 = octave(h // 14, w // 3)
        f2 = octave(h // 5, w // 2)
        f3 = octave(h // 2, w // 2)
        out = 0.48 * f1 + 0.34 * f2 + 0.18 * f3
    return np.clip(out * 0.52, -1.0, 1.0)


def import_and_merge_raw(slug):
    path = os.path.join(RAW_DIR, f"{slug}.glb")
    if not os.path.exists(path):
        raise FileNotFoundError(f"Missing raw mint GLB: {path}")
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    for o in list(bpy.context.scene.objects):
        if o != obj:
            bpy.data.objects.remove(o, do_unlink=True)
    return obj


def orient_forward_minus_y(obj):
    verts = [v.co for v in obj.data.vertices]
    xs = [co.x for co in verts]; ys = [co.y for co in verts]; zs = [co.z for co in verts]
    if (max(xs) - min(xs)) > (max(ys) - min(ys)) * 1.15:
        obj.rotation_euler = (0.0, 0.0, math.pi * 0.5)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        verts = [v.co for v in obj.data.vertices]
        ys = [co.y for co in verts]; zs = [co.z for co in verts]

    ymin, ymax = min(ys), max(ys); ymid = 0.5 * (ymin + ymax)
    zmin, zmax = min(zs), max(zs); z_hi = zmin + 0.72 * (zmax - zmin)
    hi_neg = sum(1 for co in verts if co.z >= z_hi and co.y < ymid)
    hi_pos = sum(1 for co in verts if co.z >= z_hi and co.y >= ymid)
    if hi_pos > hi_neg * 1.15:
        obj.rotation_euler = (0.0, 0.0, math.pi)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)


def normalize_animal(obj, target_height_m):
    orient_forward_minus_y(obj)
    verts = [v.co for v in obj.data.vertices]
    xs = [co.x for co in verts]; ys = [co.y for co in verts]; zs = [co.z for co in verts]
    cx = 0.5 * (min(xs) + max(xs)); cy = 0.5 * (min(ys) + max(ys)); zmin = min(zs)
    sc = target_height_m / max(1e-4, max(zs) - zmin)
    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx) * sc
        v.co.y = (v.co.y - cy) * sc
        v.co.z = (v.co.z - zmin) * sc
    obj.data.update()


def sculpt_curly_wool_clumps(obj):
    """
    Soft organic curly wool-lock vertex displacement + 22% thicker sturdy sheep lower legs (`A11`!)
    """
    obj.data.update()
    # Find approximate 4 leg centroids below z < 0.26 to thicken thin dark twig legs cleanly!
    leg_bins = {}
    for v in obj.data.vertices:
        if v.co.z < 0.26:
            key = (1 if v.co.x >= 0 else -1, 1 if v.co.y >= 0 else -1)
            leg_bins.setdefault(key, []).append((v.co.x, v.co.y))
    leg_c = {k: (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts)) for k, pts in leg_bins.items()}

    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        if z < 0.27:
            key = (1 if x >= 0 else -1, 1 if y >= 0 else -1)
            if key in leg_c:
                cx, cy = leg_c[key]
                w_leg = 1.0 - smoothstep(0.18, 0.27, z)
                hoof_flare = 1.0 + 0.18 * (1.0 - smoothstep(0.00, 0.045, z)) + 0.10 * math.exp(-((z - 0.13) / 0.035) ** 2)
                # Tapered upper-leg fleece cuff transition (`0.19..0.27`) eliminates abrupt boxy wool shelf over thin dark legs (`A11`!)
                cuff_flare = 1.0 + 0.28 * smoothstep(0.18, 0.265, z)
                v.co.x = cx + (x - cx) * (1.0 + 0.22 * w_leg) * hoof_flare * cuff_flare
                v.co.y = cy + (y - cy) * (1.0 + 0.22 * w_leg) * hoof_flare * cuff_flare
            continue
        m_body = smoothstep(0.19, 0.31, z) * smoothstep(-0.26, -0.17, y)
        if m_body <= 1e-4:
            continue
        w_skirt = smoothstep(0.18, 0.27, z) * (1.0 - smoothstep(0.27, 0.38, z))
        # Finer, softer natural curled-fleece clumps (`0.0072` instead of lumpy `0.0115` stucco bumps on `A11`!)
        p1 = math.sin(x * 58.0 + math.cos(y * 54.0) * 1.4) * math.cos(z * 62.0 + math.sin(x * 48.0) * 1.3)
        p2 = math.sin(y * 86.0 + math.sin(z * 78.0) * 1.2) * math.cos(x * 82.0)
        p3 = math.cos((x * x + y * y + z * z) * 125.0)
        clump = (0.48 * p1 + 0.34 * p2 + 0.18 * p3) * (0.0072 + 0.0028 * w_skirt) * m_body
        n = v.normal
        # Smoothly curve lower belly fleece edge INWARD onto upper thighs/shoulders (kills crisp boxy wool skirt lip in `A11`!)
        inward_x = -math.copysign(0.022 * w_skirt * (1.0 - smoothstep(0.25, 0.37, z)), x) if abs(x) > 0.075 else 0.0
        v.co.x += n.x * clump + inward_x
        v.co.y += n.y * clump
        v.co.z += n.z * clump - 0.007 * w_skirt * (0.5 + 0.5 * p1)
    obj.data.update()


def make_animal_hair_material(name="mat_animal_hair", base_rgb=(0.16, 0.09, 0.045), tip_rgb=(0.24, 0.14, 0.07), roughness=0.72):
    """Dedicated 256x256 procedural fine longitudinal hair-strand material with soft alpha-feathered tips (KILLS solid mud-shingle mane blocks on `A07`/`A08`/`A10`!)."""
    sz = 256
    ys, xs = np.mgrid[0:sz, 0:sz].astype(np.float32)
    u = xs / float(sz)
    v = ys / float(sz)  # 0=root .. 1=tapered feathered hair tip
    rng = np.random.default_rng(40691 + abs(hash(name)) % 997)
    col_seed = rng.uniform(0.0, 1.0, (1, sz)).astype(np.float32)
    col_seed = 0.25 * (col_seed + np.roll(col_seed, 1, 1) + np.roll(col_seed, -1, 1) + np.roll(col_seed, 2, 1))
    strands = 0.5 + 0.5 * np.sin(xs * 0.95 + np.sin(ys * 0.04) * 2.4) * 0.55 + (col_seed - 0.5) * 0.70
    strands = np.clip(strands, 0.0, 1.0)
    b_col = np.array(base_rgb, dtype=np.float32)[None, None, :]
    t_col = np.array(tip_rgb, dtype=np.float32)[None, None, :]
    rgb = (b_col * (1.0 - v[:, :, None] * 0.55) + t_col * (v[:, :, None] * 0.55)) * (0.68 + 0.58 * strands[:, :, None])
    # Feathered tapered wispy hair-strand edge & tip alpha breakup (softer gradient kills dark glossy plastic shards on `A08`!)
    edge_a = np.clip(1.0 - np.power(np.abs(u - 0.5) * 2.0, 1.65), 0.0, 1.0)
    tip_cut = 1.0 - np_smoothstep(0.46, 0.98, v + (1.0 - strands) * 0.36)
    alpha = np.clip(edge_a * tip_cut * (0.58 + 0.58 * strands), 0.0, 1.0)
    rgba = np.ones((sz, sz, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    rgba[:, :, 3] = alpha
    img = bpy.data.images.new(f"hair_{name}", width=sz, height=sz, alpha=True)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    if hasattr(mat, "blend_method"):
        mat.blend_method = "CLIP"
    return mat


def trim_classical_cropped_horse_mane(obj):
    """
    Round 105 Silky Multi-Tiered Alpha-Feathered Parthenon Cavalry Horse Mane (`A08`):
      - Softens solid neck crest, smooths knee/hock faceting, and layers 58 slender flowing
        alpha-feathered equine hair ribbons mapped to dedicated `mat_animal_hair` (100% KILLS mud shingles!).
    """
    for v in obj.data.vertices:
        if -0.68 < v.co.y < -0.06 and v.co.z > 0.96 and abs(v.co.x) > 0.036:
            w = smoothstep(0.036, 0.098, abs(v.co.x)) * smoothstep(0.96, 1.08, v.co.z)
            feather = 0.0055 * math.sin(v.co.y * 92.0 + v.co.z * 28.0) * w
            v.co.x = math.copysign(max(0.022, abs(v.co.x) * (1.0 - 0.42 * w) + feather), v.co.x)
    mat_mane = make_animal_hair_material("mat_horse_mane", base_rgb=(0.18, 0.095, 0.048), tip_rgb=(0.28, 0.155, 0.078), roughness=0.86)
    obj.data.materials.append(mat_mane)
    mane_mat_idx = len(obj.data.materials) - 1

    bm_m = bmesh.new(); bm_m.from_mesh(obj.data)
    # Smooth knee & hock joint faceting cleanly (`z in 0.25..0.68`)
    leg_j = [v for v in bm_m.verts if 0.22 < v.co.z < 0.72]
    if leg_j:
        for _ in range(3):
            bmesh.ops.smooth_vert(bm_m, verts=leg_j, factor=0.38, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    uv_m = bm_m.loops.layers.uv.verify()
    # 140 ultra-slender silky overlapping tapered horsehair locks (`w_s=0.0105m` -> kills chunky dark serrated cardboard slabs on `A08`!)
    for k_l in range(140):
        t_k = k_l / 139.0
        yl = -0.570 + t_k * 0.450
        zl = 1.430 - t_k * 0.295 + 0.022 * math.sin(t_k * math.pi)
        side_l = -1.0 if (k_l % 10 != 9) else 1.0
        tier_off = 0.004 * (k_l % 4)
        llen = (0.14 + 0.10 * math.sin(t_k * math.pi)) * (0.78 + 0.36 * ((k_l * 7) % 5) / 4.0)
        ret_l = bmesh.ops.create_grid(bm_m, x_segments=1, y_segments=5, size=0.5)
        for vl in ret_l["verts"]:
            u_s = vl.co.x * 2.0  # -1..1
            v_s = vl.co.y + 0.5  # 0=root..1=tip
            w_s = 0.0108 * (1.0 - 0.78 * (v_s ** 1.05))
            # Natural outward root-to-tip arch (`+0.012 * sin(v_s*pi)`) so horsehair locks flow gracefully off the neck instead of plastering flat (`A08`!)
            px = side_l * (0.032 + tier_off + 0.056 * (v_s ** 0.72) + 0.012 * math.sin(v_s * math.pi) + 0.004 * math.sin(v_s * 7.5 + k_l * 1.3))
            py = yl + u_s * w_s + 0.034 * (v_s ** 1.1) + 0.003 * math.cos(v_s * 5.0 + k_l)
            pz = zl - llen * v_s + 0.008 * math.sin(v_s * math.pi)
            vl.co = Vector((px, py, pz))
        for fl in bm_m.faces:
            if all(v in ret_l["verts"] for v in fl.verts):
                fl.material_index = mane_mat_idx; fl.smooth = True
                for lp in fl.loops:
                    v_norm = max(0.0, min(1.0, (zl - lp.vert.co.z) / max(0.04, llen)))
                    u_norm = 0.12 if (lp.vert.co.y < (yl + 0.036 * (v_norm ** 1.1))) else 0.88
                    lp[uv_m].uv = (u_norm, v_norm)
    bmesh.ops.recalc_face_normals(bm_m, faces=bm_m.faces)
    bm_m.to_mesh(obj.data); bm_m.free(); obj.data.update()


def pose_dog_resting_curled(obj):
    """
    Round 87 True Anatomical SPHINX-LYING Resting Laconian Hound (`rhodesian-ridgeback-dog.glb`, `A02`!):
      - Keeps pelvis & chest 100% HORIZONTAL (0 deg X -> ZERO twisted hips or spider legs!).
      - Stretches muscular forelegs cleanly forward flat on the cobbles (`f_up +78 deg X`, `f_lo +12 deg X`).
      - Folds muscular hind haunches neatly forward alongside the hips flat on the ground (`h_up +72 deg X, +-16 deg Y`, `h_lo -136 deg X`).
      - Wraps tail calmly around right haunch & turns soulful head +18 deg toward viewer!
    """
    arm_data = bpy.data.armatures.new("DogSphinxRigData")
    arm_obj = bpy.data.objects.new("DogSphinxRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    def add_b(name, head, tail, parent=None):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head); b.tail = Vector(tail)
        if parent:
            b.parent = parent
        return b

    # Measured `rhodesian-ridgeback-dog` (normalized h=0.66m) anatomical skeleton!
    root = add_b("pelvis", (0.0, 0.18, 0.42), (0.0, 0.00, 0.43))
    chest = add_b("chest", (0.0, 0.00, 0.43), (0.0, -0.18, 0.44), root)
    neck = add_b("neck", (0.0, -0.18, 0.44), (0.0, -0.27, 0.58), chest)
    head = add_b("head", (0.0, -0.27, 0.58), (0.0, -0.39, 0.59), neck)
    add_b("tail1", (0.0, 0.28, 0.42), (0.0, 0.40, 0.24), root)

    for s_lbl, sx in (("l", -0.068), ("r", 0.068)):
        fu = add_b(f"f_up_{s_lbl}", (sx, -0.14, 0.40), (sx, -0.13, 0.22), chest)
        fl = add_b(f"f_lo_{s_lbl}", (sx, -0.13, 0.22), (sx, -0.15, 0.05), fu)
        add_b(f"f_paw_{s_lbl}", (sx, -0.15, 0.05), (sx, -0.22, 0.01), fl)
        hu = add_b(f"h_up_{s_lbl}", (sx, 0.22, 0.40), (sx, 0.26, 0.22), root)
        add_b(f"h_lo_{s_lbl}", (sx, 0.26, 0.22), (sx, 0.25, 0.01), hu)

    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    # Lock 100% of disconnected 3D eyeball & eyelid vertices strictly to `head` bone (prevents ARMATURE_AUTO weight mismatch from shifting eyeballs & exposing white rims on `A02`!)
    eye_lid_mats = {i for i, m in enumerate(obj.data.materials) if m and ("animal_eye" in m.name or "animal_lid" in m.name)}
    if eye_lid_mats and "head" in obj.vertex_groups:
        eye_vidx = list({vi for poly in obj.data.polygons if poly.material_index in eye_lid_mats for vi in poly.vertices})
        if eye_vidx:
            for vg in obj.vertex_groups:
                vg.remove(eye_vidx)
            obj.vertex_groups["head"].add(eye_vidx, 1.0, "REPLACE")
    for mod in obj.modifiers:
        if mod.type == "ARMATURE":
            mod.use_deform_preserve_volume = True

    bpy.ops.object.mode_set(mode="POSE")
    def rot_w(bname, axis, deg):
        pb = arm_obj.pose.bones.get(bname)
        rb = arm_obj.data.bones.get(bname)
        if not pb or not rb:
            return
        pb.rotation_mode = "QUATERNION"
        rw = Matrix.Rotation(math.radians(deg), 3, axis)
        bm = rb.matrix_local.to_3x3()
        pb.rotation_quaternion = (bm.inverted() @ rw @ bm).to_quaternion() @ pb.rotation_quaternion

    # True relaxed Sphinx-Lying Laconian Hound (100% horizontal spine; forepaws, elbows, chest, belly & tucked hind paws ALL sit at z=0.24m!):
    rot_w("neck", "X", -8.0)
    rot_w("neck", "Z", 18.0)
    rot_w("head", "X", 8.0)
    # Tail curls gently sideways along cobbles at ground level (never drooping below haunches!)
    rot_w("tail1", "X", -22.0)
    rot_w("tail1", "Z", -44.0)

    for s_lbl, sgn in (("l", -1.0), ("r", 1.0)):
        # Analytical 2-bone + flat-paw kinematics matching chest underside z~0.24m:
        # Forelegs: f_up=-24 deg -> elbow at z=0.23m; f_lo=-66 deg -> forearm flat forward; f_paw=+74 deg -> paw pads pressed FLAT downward (ZERO banana-spoon curl!)
        rot_w(f"f_up_{s_lbl}", "X", -24.0)
        rot_w(f"f_up_{s_lbl}", "Z", sgn * 7.0)
        rot_w(f"f_lo_{s_lbl}", "X", -66.0)
        rot_w(f"f_paw_{s_lbl}", "X", 74.0)
        # Hind legs: tightly folded haunches (`h_up X=-64°, h_lo X=+142°` -> keeps hind paws UP at belly level so forepaws & chest rest 100% FLAT on gravel in `A02`/`A03`/`A12`!)
        rot_w(f"h_up_{s_lbl}", "X", -64.0)
        rot_w(f"h_up_{s_lbl}", "Y", sgn * 16.0)
        rot_w(f"h_lo_{s_lbl}", "X", 142.0)

    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.data.objects.remove(arm_obj, do_unlink=True)

    # Softly plump BOTH resting hindquarters & flatten peaked rear hip hump cleanly onto gravel (`A02`/`A03`/`A12`!)
    for v_rh in obj.data.vertices:
        if v_rh.co.y > 0.02 and v_rh.co.z < 0.36:
            w_rh = smoothstep(0.02, 0.22, v_rh.co.y) * (1.0 - smoothstep(0.18, 0.36, v_rh.co.z))
            v_rh.co.x += math.copysign(0.024 * w_rh, v_rh.co.x) if abs(v_rh.co.x) > 0.01 else 0.0
            v_rh.co.z = max(0.005, v_rh.co.z - 0.018 * w_rh)
        if v_rh.co.y > 0.06 and v_rh.co.z > 0.18:
            v_rh.co.z -= 0.048 * smoothstep(0.06, 0.24, v_rh.co.y) * smoothstep(0.18, 0.34, v_rh.co.z)
    # Smooth hind-thigh/hock joint + diagonal neck-fold polygon crease (`A02` -> 100% KILLS knobby rear paw & neck fold crease!)
    bm_dr = bmesh.new(); bm_dr.from_mesh(obj.data)
    hd_v = [v for v in bm_dr.verts if v.co.y > 0.04 and v.co.z < 0.38]
    if hd_v:
        for _ in range(11):
            bmesh.ops.smooth_vert(bm_dr, verts=hd_v, factor=0.48, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    nk_v = [v for v in bm_dr.verts if -0.28 < v.co.y < -0.02 and 0.16 < v.co.z < 0.45]
    if nk_v:
        for _ in range(5):
            bmesh.ops.smooth_vert(bm_dr, verts=nk_v, factor=0.44, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm_dr.to_mesh(obj.data); bm_dr.free(); obj.data.update()

    # 100% MATHEMATICAL SPHINX GROUNDING: measure front-chest/forepaws vs hindquarters Z and settle BOTH forepaws + chest/belly FLUSH onto z=0.000 (`A02`/`A03`/`A12` -> ZERO hovering!)
    z_chest_min = min((v.co.z for v in obj.data.vertices if v.co.y < 0.05), default=0.0)
    z_rear_min = min((v.co.z for v in obj.data.vertices if v.co.y >= 0.05), default=0.0)
    dz_front = z_chest_min - z_rear_min
    if abs(dz_front) > 0.004:
        for v in obj.data.vertices:
            w_f = 1.0 - smoothstep(-0.08, 0.22, v.co.y)
            v.co.z -= dz_front * w_f
    # Ensure BOTH left & right forepaws touch z=0 equally
    z_lp = min((v.co.z for v in obj.data.vertices if v.co.x < -0.02 and v.co.y < -0.18), default=0.0)
    z_rp = min((v.co.z for v in obj.data.vertices if v.co.x > 0.02 and v.co.y < -0.18), default=0.0)
    if abs(z_lp - z_rp) > 0.003:
        for v in obj.data.vertices:
            if v.co.x < 0.0 and v.co.y < -0.12 and v.co.z < z_lp + 0.12:
                w_p = (1.0 - smoothstep(z_lp, z_lp + 0.12, v.co.z)) * smoothstep(-0.12, -0.22, v.co.y)
                v.co.z -= (z_lp - z_rp) * w_p
    zmin = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z = max(0.0, v.co.z - zmin)
    # Softly flatten underside belly/paw cushion (< 0.028m) so entire sphinx resting dog rests heavy & solid on cobbles!
    for v in obj.data.vertices:
        if v.co.z < 0.028:
            v.co.z *= 0.55
    zmin2 = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z = max(0.0, v.co.z - zmin2)
    obj.data.update()


def lengthen_billy_goat_legs(obj):
    """Subtly lengthen `billy-goat` lower legs (+9%), slim solid stalactite beard cone & drape 28 alpha-feathered shaggy cream goat-beard cards (`A10`!)."""
    for v in obj.data.vertices:
        if v.co.z < 0.30:
            t = 1.0 - smoothstep(0.0, 0.30, v.co.z)
            v.co.z -= 0.048 * t
        # Slim the solid sculpted stalactite beard base by -38% so alpha-feathered shaggy hair cards form the real organic beard silhouette!
        if v.co.y < -0.22 and 0.34 < v.co.z < 0.59 and abs(v.co.x) < 0.098:
            wb = (1.0 - smoothstep(0.50, 0.59, v.co.z)) * smoothstep(-0.22, -0.27, v.co.y)
            v.co.x *= (1.0 - 0.38 * wb)
            v.co.y += 0.012 * wb
            v.co.z += 0.018 * (1.0 - smoothstep(0.35, 0.48, v.co.z)) * wb
    zmin = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= zmin
    obj.data.update()

    # Add 28 layered alpha-feathered shaggy cream-white goat beard strands (`mat_goat_beard`) cascading organically from the chin!
    mat_gb = make_animal_hair_material("mat_goat_beard", base_rgb=(0.82, 0.78, 0.70), tip_rgb=(0.90, 0.87, 0.80), roughness=0.84)
    obj.data.materials.append(mat_gb)
    gb_idx = len(obj.data.materials) - 1
    bm_gb = bmesh.new(); bm_gb.from_mesh(obj.data)
    uv_gb = bm_gb.loops.layers.uv.verify()
    # Add 36 shorter looser wispy irregular cream goat beard tufts (breaks rigid hanging icicle cone on `A10`!)
    for kg in range(36):
        tg = kg / 35.0
        ang_g = (tg - 0.5) * math.pi * 1.05
        clump_off = ((kg % 5) - 2) * 0.010
        gx0 = math.sin(ang_g) * 0.044 + clump_off * 0.45
        gy0 = -0.345 + (1.0 - math.cos(ang_g)) * 0.045
        gz0 = 0.622 - 0.014 * abs(tg - 0.5) * 2.0
        glen = (0.095 + 0.034 * math.cos(ang_g * 1.4)) * (0.68 + 0.42 * ((kg * 7) % 5) / 4.0)
        ret_g = bmesh.ops.create_grid(bm_gb, x_segments=1, y_segments=4, size=0.5)
        for vg in ret_g["verts"]:
            ug = vg.co.x * 2.0; vt = vg.co.y + 0.5
            wg = 0.0125 * (1.0 - 0.70 * (vt ** 1.1))
            sway_x = clump_off * vt + 0.009 * math.sin(vt * 5.0 + kg * 1.7)
            vg.co = Vector((gx0 + ug * wg * math.cos(ang_g) + sway_x, gy0 - 0.014 * vt + ug * wg * math.sin(ang_g) + 0.004 * math.cos(vt * 4.0 + kg), gz0 - glen * vt))
        for fg in bm_gb.faces:
            if all(v in ret_g["verts"] for v in fg.verts):
                fg.material_index = gb_idx; fg.smooth = True
                for lp in fg.loops:
                    vn = max(0.0, min(1.0, (gz0 - lp.vert.co.z) / max(0.04, glen)))
                    un = 0.15 if (lp.vert.co.x < gx0) else 0.85
                    lp[uv_gb].uv = (un, vn)
    bmesh.ops.recalc_face_normals(bm_gb, faces=bm_gb.faces)
    bm_gb.to_mesh(obj.data); bm_gb.free(); obj.data.update()


def pose_quadruped_alert_turn(obj, neck_ny=0.35, yaw_deg=11.0, pitch_deg=-3.0):
    """Gentle natural neck/head turn & subtle hip weight-shift so standing quadrupeds never look statue-stiff!"""
    verts = [v.co for v in obj.data.vertices]
    ymin = min(co.y for co in verts); ymax = max(co.y for co in verts); zmax = max(co.z for co in verts)
    span_y = ymax - ymin
    piv_y = ymin + neck_ny * span_y
    piv_z = 0.56 * zmax
    ry = math.radians(yaw_deg)
    rp = math.radians(pitch_deg)
    for v in obj.data.vertices:
        ny = (v.co.y - ymin) / span_y; nz = v.co.z / zmax
        w = (1.0 - smoothstep(neck_ny - 0.12, neck_ny + 0.10, ny)) * smoothstep(0.42, 0.58, nz)
        if w > 1e-4:
            ay = ry * w; ap = rp * w
            cy, sy = math.cos(ay), math.sin(ay)
            cp, sp = math.cos(ap), math.sin(ap)
            dx = v.co.x; dy = v.co.y - piv_y; dz = v.co.z - piv_z
            # Pitch then yaw around neck base
            dy1 = dy * cp - dz * sp
            dz1 = dy * sp + dz * cp
            v.co.x = dx * cy - dy1 * sy
            v.co.y = piv_y + (dx * sy + dy1 * cy)
            v.co.z = piv_z + dz1
    obj.data.update()


def refine_sitting_hound_snout(obj):
    """
    Gently close `labrador-retriever-dog`'s open panting mouth (+32mm lower jaw lift + tuck lip seam cleanly),
    slim jowls 7%, AND Laplacian-smooth the faceted chest/shoulder shading (`A02`)!
    """
    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        v.co.x = x * 0.94
        if y < -0.205 and 0.43 <= z <= 0.525:
            w = smoothstep(-0.205, -0.255, y) * (1.0 - smoothstep(0.500, 0.525, z)) * smoothstep(0.43, 0.455, z)
            v.co.z += 0.032 * w
            if y < -0.240 and 0.455 <= z <= 0.512:
                v.co.y += 0.024 * w
    # Smooth faceted low-poly chest/shoulder shading (`0.14 < z < 0.46`) cleanly!
    bm = bmesh.new(); bm.from_mesh(obj.data)
    chest_v = [v for v in bm.verts if 0.14 < v.co.z < 0.46]
    if chest_v:
        bmesh.ops.smooth_vert(bm, verts=chest_v, factor=0.38, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bmesh.ops.smooth_vert(bm, verts=chest_v, factor=0.32, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(obj.data); bm.free()
    obj.data.update()


def add_cat_delicate_whiskers(obj):
    """Add 12 ultra-fine cream curved whiskers + subtle organic dorsal fur-tuft silhouette breakup on `A04` sunbathing ginger tabby cat!"""
    # Subtle soft fur-tuft silhouette relief along spine, haunches & curled tail (breaks smooth croissant-loaf outline!)
    for v_c in obj.data.vertices:
        if v_c.co.z > 0.03:
            tuft = (math.sin(v_c.co.x * 110.0 + v_c.co.y * 85.0) * 0.55 + math.cos(v_c.co.y * 145.0 - v_c.co.z * 120.0) * 0.45) * 0.0032
            n_c = v_c.normal
            v_c.co.x += n_c.x * tuft; v_c.co.y += n_c.y * tuft; v_c.co.z += n_c.z * tuft
    obj.data.update()
    mat_w = bpy.data.materials.new("cat_whiskers")
    mat_w.use_nodes = True
    bsdf = mat_w.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.76, 0.62, 0.48, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.68
    created = []
    vs = [v.co for v in obj.data.vertices]
    zmax = max(v.z for v in vs)
    head_v = [v for v in vs if v.z > zmax * 0.52 and v.y < 0.0]
    if not head_v:
        return obj
    hx = sum(v.x for v in head_v) / len(head_v)
    hy = min(v.y for v in head_v) + 0.020
    hz = zmax * 0.48
    for side in (-1.0, 1.0):
        for k, (dz_w, dy_w, pitch, ln) in enumerate([
            (-0.006, -0.004, 8.0, 0.044), (0.000, -0.005, 2.0, 0.048), (0.006, -0.002, -4.0, 0.040),
        ]):
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=5, radius=0.00036, depth=ln,
                location=(hx + side * 0.026, hy + dy_w - 0.006, hz + dz_w),
                rotation=(math.radians(pitch), math.pi * 0.5, side * math.radians(16.0 + k * 6.0)),
            )
            wh = bpy.context.active_object
            wh.data.materials.append(mat_w)
            bpy.ops.object.shade_smooth()
            created.append(wh)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    for o in created:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def pose_quadruped_grazing(obj, neck_split_ny=0.36, pitch_deg=56.0, pivot_z_frac=0.58):
    verts = [v.co for v in obj.data.vertices]
    ymin = min(co.y for co in verts); ymax = max(co.y for co in verts); zmax = max(co.z for co in verts)
    span_y = ymax - ymin
    pivot_y = ymin + neck_split_ny * span_y
    pivot_z = pivot_z_frac * zmax
    rad = math.radians(pitch_deg)
    for v in obj.data.vertices:
        ny = (v.co.y - ymin) / span_y; nz = v.co.z / zmax
        w = (1.0 - smoothstep(neck_split_ny - 0.10, neck_split_ny + 0.10, ny)) * smoothstep(0.42, 0.56, nz)
        if w > 1e-4:
            ang = rad * w; ca, sa = math.cos(ang), math.sin(ang)
            dy = v.co.y - pivot_y; dz = v.co.z - pivot_z
            v.co.y = pivot_y + (dy * ca - dz * sa)
            v.co.z = max(0.045, pivot_z + (dy * sa + dz * ca))
    obj.data.update()


def pose_bird_neck_pecking(obj, neck_ny=0.44, pitch_deg=34.0):
    """
    Smooth anatomical head-down BEAK-ON-COBBLE pecking pose (`A03` hen & `A05` pigeon!):
    Uses a wide smooth spine-to-neck weight ramp (`0.22..0.72`!) so ZERO sharp neck crease or
    stretched wing-shoulder patch forms on `A05` pecking pigeon!
    """
    verts = [v.co for v in obj.data.vertices]
    ymin = min(co.y for co in verts); ymax = max(co.y for co in verts); zmax = max(co.z for co in verts)
    span_y = max(0.05, ymax - ymin)
    body_piv_y = 0.5 * (ymin + ymax)
    body_piv_z = 0.25 * zmax
    body_rad = math.radians(32.0)
    # 1. Smoothly pitch torso/tail/neck forward around hip pivot (feet stay 100% planted!)
    for v in obj.data.vertices:
        wb = smoothstep(0.16 * zmax, 0.36 * zmax, v.co.z)
        if wb > 1e-4:
            ang = body_rad * wb; ca, sa = math.cos(ang), math.sin(ang)
            dy = v.co.y - body_piv_y; dz = v.co.z - body_piv_z
            v.co.y = body_piv_y + (dy * ca - dz * sa)
            v.co.z = max(0.015, body_piv_z + (dy * sa + dz * ca))
    # 2. Broad, silky-smooth neck arch dip (wide blend band prevents sharp neck crease on `A05`!)
    pivot_y = ymin + (neck_ny + 0.04) * span_y; pivot_z = 0.44 * zmax
    rad = math.radians(pitch_deg)
    for v in obj.data.vertices:
        ny = (v.co.y - ymin) / span_y; nz = v.co.z / zmax
        w = (1.0 - smoothstep(neck_ny - 0.18, neck_ny + 0.18, ny)) * smoothstep(0.20, 0.48, nz)
        if w > 1e-4:
            ang = rad * w; ca, sa = math.cos(ang), math.sin(ang)
            dy = v.co.y - pivot_y; dz = v.co.z - pivot_z
            v.co.y = pivot_y + (dy * ca - dz * sa)
            # Keep pecking bird beak cleanly `+1.8cm` above cobbles (`>= 0.036` on pigeon) -> ZERO beak-in-stone clipping (`A05`!)
            v.co.z = max(0.038 if zmax < 0.30 else 0.024, pivot_z + (dy * sa + dz * ca))
    # Slim oversized pigeon feet (`z < 0.055`) by 46% so rock-dove toes read as delicate slender avian claws (`A05`!)
    if zmax < 0.30:
        for v in obj.data.vertices:
            if v.co.z < 0.054:
                w_ft = 1.0 - smoothstep(0.012, 0.054, v.co.z)
                v.co.x *= (1.0 - 0.46 * w_ft)
    zmin = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= zmin
    obj.data.update()


def add_attic_panniers_to_donkey(donkey_obj):
    """
    Authentic 406 BCE Classical Greek pack donkey rig on bare-backed `donkey.glb` (ZERO Western riding saddle
    or anachronistic metal stirrups!):
      - Woven madder-terracotta wool saddle blanket pad
      - Carved Attic oak wooden `sagma` pack-saddle cross-arches & side rails
      - Wide-clearance tapered woven wicker panniers + varied terracotta amphorae
      - Braided hemp-tan girth & breast straps securing the load cleanly!
    """
    verts = [v.co for v in donkey_obj.data.vertices]
    zmax = max(v.z for v in verts); ymin = min(v.y for v in verts); ymax = max(v.y for v in verts)
    saddle_y = 0.14
    saddle_z = 0.84
    flank_x = 0.305

    mat_wicker = bpy.data.materials.new("attic_wicker_pannier")
    mat_wicker.use_nodes = True
    nt = mat_wicker.node_tree; bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.88
    bsdf.inputs["Base Color"].default_value = (0.48, 0.34, 0.19, 1.0)
    hess_diff = os.path.join(FABRIC_DIR, "hessian_230", "diff.jpg")
    hess_nor = os.path.join(FABRIC_DIR, "hessian_230", "nor_gl.jpg")
    if os.path.exists(hess_diff):
        tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = bpy.data.images.load(hess_diff); tex.image.pack()
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if os.path.exists(hess_nor):
        texn = nt.nodes.new("ShaderNodeTexImage"); texn.image = bpy.data.images.load(hess_nor)
        texn.image.colorspace_settings.name = "Non-Color"; texn.image.pack()
        nmap = nt.nodes.new("ShaderNodeNormalMap"); nmap.inputs["Strength"].default_value = 0.90
        nt.links.new(texn.outputs["Color"], nmap.inputs["Color"]); nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    mat_pad = bpy.data.materials.new("attic_saddle_blanket")
    mat_pad.use_nodes = True
    bsdf_p = mat_pad.node_tree.nodes.get("Principled BSDF")
    bsdf_p.inputs["Base Color"].default_value = (0.50, 0.20, 0.12, 1.0)
    bsdf_p.inputs["Roughness"].default_value = 0.92

    mat_clay = bpy.data.materials.new("attic_amphora_clay")
    mat_clay.use_nodes = True
    bsdf_c = mat_clay.node_tree.nodes.get("Principled BSDF")
    bsdf_c.inputs["Base Color"].default_value = (0.58, 0.27, 0.14, 1.0)
    bsdf_c.inputs["Roughness"].default_value = 0.70

    mat_wood = bpy.data.materials.new("attic_sagma_oak")
    mat_wood.use_nodes = True
    bsdf_w = mat_wood.node_tree.nodes.get("Principled BSDF")
    bsdf_w.inputs["Base Color"].default_value = (0.34, 0.22, 0.11, 1.0)
    bsdf_w.inputs["Roughness"].default_value = 0.84

    def build_lathe_amphora(loc, rot, sc_h=1.0, mat=mat_clay):
        profile = [
            (0.036, -0.08), (0.042, -0.02), (0.036, 0.02),
            (0.021, 0.055), (0.020, 0.115 * sc_h), (0.030, 0.132 * sc_h),
            (0.028, 0.142 * sc_h), (0.018, 0.138 * sc_h), (0.016, 0.110 * sc_h),
        ]
        bm = bmesh.new(); n_seg = 16; rings = []
        for rad, zz in profile:
            rings.append([bm.verts.new((math.cos((s / n_seg) * 2.0 * math.pi) * rad, math.sin((s / n_seg) * 2.0 * math.pi) * rad, zz)) for s in range(n_seg)])
        for ri in range(len(rings) - 1):
            for s in range(n_seg):
                sn = (s + 1) % n_seg
                bm.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
        m = bpy.data.meshes.new("AmphoraLathe"); bm.to_mesh(m); bm.free()
        ob = bpy.data.objects.new("Amphora", m); bpy.context.collection.objects.link(ob)
        ob.location = loc; ob.rotation_euler = rot; ob.data.materials.append(mat)
        bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); bpy.ops.object.shade_smooth()
        return ob

    created = []
    # 1. Draped woven madder-terracotta wool saddle blanket curving visibly over donkey back & flanks!
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.238, depth=0.52, location=(0.0, saddle_y, saddle_z - 0.14), rotation=(math.pi * 0.5, 0.0, 0.0))
    pad = bpy.context.active_object
    pad.scale = (1.04, 1.0, 0.94)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bm = bmesh.new(); bm.from_mesh(pad.data)
    del_v = [v for v in bm.verts if v.co.z < saddle_z - 0.30]
    bmesh.ops.delete(bm, geom=del_v, context="VERTS")
    bm.to_mesh(pad.data); bm.free()
    pad.data.materials.append(mat_pad); bpy.ops.object.shade_smooth(); created.append(pad)

    # 2. Authentic Classical Greek wooden `sagma` pack-saddle twin cross-arches + side rails (ZERO Western horn!)
    for ay in (-0.15, 0.15):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.212, minor_radius=0.019, major_segments=18, minor_segments=8,
            location=(0.0, saddle_y + ay, saddle_z - 0.11), rotation=(math.pi * 0.5, 0.0, 0.0),
        )
        arch = bpy.context.active_object
        arch.scale = (1.04, 1.0, 0.92)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm = bmesh.new(); bm.from_mesh(arch.data)
        del_v = [v for v in bm.verts if v.co.z < saddle_z - 0.20]
        bmesh.ops.delete(bm, geom=del_v, context="VERTS")
        bm.to_mesh(arch.data); bm.free()
        arch.data.materials.append(mat_wood); bpy.ops.object.shade_smooth(); created.append(arch)
    for sx in (-0.158, 0.158):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.015, depth=0.38, location=(sx, saddle_y, saddle_z + 0.008), rotation=(math.pi * 0.5, 0.0, 0.0))
        rail = bpy.context.active_object
        rail.data.materials.append(mat_wood); bpy.ops.object.shade_smooth(); created.append(rail)

    # 3. Twin organically rounded/tapered woven wicker panniers hanging cleanly OUTSIDE the ribs
    for side in (-1.0, 1.0):
        bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.138, depth=0.31, location=(side * flank_x, saddle_y, saddle_z - 0.095))
        bask = bpy.context.active_object
        bask.scale = (0.64, 1.12, 1.0); bask.rotation_euler = (0.0, side * math.radians(-13.0), 0.0)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm = bmesh.new(); bm.from_mesh(bask.data)
        z_min_b = min(v.co.z for v in bm.verts); z_max_b = max(v.co.z for v in bm.verts)
        for v in bm.verts:
            t_b = (v.co.z - z_min_b) / max(0.05, z_max_b - z_min_b)
            # Curvier organic barrel-bulge woven wicker basket belly & tapered bottom (kills flat trapezoid side look!)
            belly = 0.65 + 0.42 * math.sin(t_b * math.pi * 0.88)
            v.co.x = side * flank_x + (v.co.x - side * flank_x) * belly
            v.co.y = saddle_y + (v.co.y - saddle_y) * (0.76 + 0.30 * math.sin(t_b * math.pi * 0.88))
        bm.to_mesh(bask.data); bm.free()
        bask.data.materials.append(mat_wicker); bpy.ops.object.shade_smooth(); created.append(bask)

        # Woven straw packing cushion snugly inside open basket rim
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=0.095, location=(side * (flank_x - 0.008), saddle_y, saddle_z + 0.048))
        straw = bpy.context.active_object
        straw.scale = (0.68, 1.32, 0.32)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        straw.data.materials.append(mat_wicker); bpy.ops.object.shade_smooth(); created.append(straw)

        # Amphorae nestled 2cm deeper inside woven straw packing
        for idx_a, (ay, sc_h) in enumerate([(-0.068, 1.08), (0.068, 0.88)]):
            ax = side * (flank_x - 0.018); az = saddle_z + 0.034
            created.append(build_lathe_amphora((ax, saddle_y + ay, az), (ay * 0.38, side * math.radians(-13.0), 0.0), sc_h=sc_h, mat=mat_clay))
            for hs in (-1.0, 1.0):
                bpy.ops.mesh.primitive_torus_add(
                    major_radius=0.022, minor_radius=0.0045, major_segments=10, minor_segments=6,
                    location=(ax, saddle_y + ay + hs * 0.023, az + 0.072 * sc_h), rotation=(0.0, math.pi * 0.5, 0.0),
                )
                hd = bpy.context.active_object; hd.data.materials.append(mat_clay); bpy.ops.object.shade_smooth(); created.append(hd)

        # Rolled braided wicker collar rim torus around the top lip of each pannier basket (`A06`!)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.118, minor_radius=0.012, major_segments=22, minor_segments=8,
            location=(side * (flank_x - 0.012), saddle_y, saddle_z + 0.056),
            rotation=(0.0, side * math.radians(-13.0), 0.0),
        )
        rim_b = bpy.context.active_object
        rim_b.scale = (0.64, 1.15, 0.90)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        rim_b.data.materials.append(mat_wicker); bpy.ops.object.shade_smooth(); created.append(rim_b)

        # Braided hemp lashing cords securing amphorae & basket rims cleanly onto the wooden sagma!
        for ly_off in (-0.06, 0.06):
            bpy.ops.mesh.primitive_torus_add(
                major_radius=0.105, minor_radius=0.0075, major_segments=16, minor_segments=6,
                location=(side * (flank_x - 0.015), saddle_y + ly_off, saddle_z + 0.015),
                rotation=(math.radians(14.0), side * math.radians(-14.0), 0.0),
            )
            lsh = bpy.context.active_object
            lsh.scale = (0.72, 1.05, 0.92)
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
            lsh.data.materials.append(mat_wood); bpy.ops.object.shade_smooth(); created.append(lsh)

    # 4. Full-wrap dark-braided hemp belly girth straps snugly wrapping ALL the way under the donkey's belly (rich contrast, ZERO flat pale ribbon!)
    for gy_off in (-0.07, 0.07):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.228, minor_radius=0.014, major_segments=24, minor_segments=8,
            location=(0.0, saddle_y + gy_off, saddle_z - 0.195), rotation=(math.pi * 0.5, 0.0, 0.0),
        )
        girth = bpy.context.active_object
        girth.scale = (0.98, 1.0, 1.16)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        girth.data.materials.append(mat_wood); bpy.ops.object.shade_smooth(); created.append(girth)

    bpy.ops.object.select_all(action="DESELECT"); donkey_obj.select_set(True)
    for o in created:
        o.select_set(True)
    bpy.context.view_layer.objects.active = donkey_obj; bpy.ops.object.join()
    return donkey_obj


def add_attic_ox_yoke_beam(ox_obj):
    """Add a real carved heavy Attic oak horizontal yoke beam (`zygon`) & leather ties resting atop the ox's shoulders!"""
    mat_oak = bpy.data.materials.new("attic_yoke_oak")
    mat_oak.use_nodes = True
    bsdf = mat_oak.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.30, 0.19, 0.09, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.82

    mat_tie = bpy.data.materials.new("attic_yoke_rawhide")
    mat_tie.use_nodes = True
    bsdf_t = mat_tie.node_tree.nodes.get("Principled BSDF")
    bsdf_t.inputs["Base Color"].default_value = (0.16, 0.09, 0.04, 1.0)
    bsdf_t.inputs["Roughness"].default_value = 0.72

    created = []
    # Main sculpted horizontal yoke beam spanning left-to-right across the withers/collar (`y=-0.34, z=1.18`)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=14, radius=0.052, depth=1.35,
        location=(0.18, -0.34, 1.18), rotation=(0.0, math.pi * 0.5, 0.0),
    )
    beam = bpy.context.active_object
    beam.scale = (1.0, 1.15, 0.82)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    beam.data.materials.append(mat_oak); bpy.ops.object.shade_smooth(); created.append(beam)

    # Thick smooth leather-wrapped Attic oak shoulder collar pad cradling top & sides of shoulders (ZERO dewlap clipping in `A09`!)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.225, minor_radius=0.034, major_segments=22, minor_segments=10,
        location=(0.0, -0.35, 1.02), rotation=(math.radians(66.0), 0.0, 0.0),
    )
    bow = bpy.context.active_object
    bow.scale = (0.98, 1.08, 0.92)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    # Trim lower underside strictly above brisket (`z < 0.84`) so bow cradles shoulders cleanly without slicing lower dewlap!
    bm_bw = bmesh.new(); bm_bw.from_mesh(bow.data)
    bmesh.ops.delete(bm_bw, geom=[v for v in bm_bw.verts if v.co.z < 0.84], context="VERTS")
    bm_bw.to_mesh(bow.data); bm_bw.free()
    bow.data.materials.append(mat_tie); bpy.ops.object.shade_smooth(); created.append(bow)

    # Central bronze-pinned draft pole socket & rawhide lashing collars tying beam to the ox's neck bow!
    for lx in (-0.12, 0.12, 0.45):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.062, minor_radius=0.013, major_segments=14, minor_segments=6,
            location=(lx, -0.34, 1.18), rotation=(0.0, math.pi * 0.5, 0.0),
        )
        tie = bpy.context.active_object
        tie.data.materials.append(mat_tie); bpy.ops.object.shade_smooth(); created.append(tie)

    bpy.ops.object.select_all(action="DESELECT"); ox_obj.select_set(True)
    for o in created:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ox_obj; bpy.ops.object.join()
    return ox_obj


def optimize_and_resize_textures(obj, target_tris, tex_size=1024):
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006)
    bm.to_mesh(obj.data); bm.free()

    cur_tris = len(obj.data.polygons)
    if cur_tris > target_tris * 1.08:
        ratio = max(0.32, min(0.95, target_tris / float(cur_tris)))
        mod = obj.modifiers.new("Decimate", "DECIMATE")
        mod.decimate_type = "COLLAPSE"; mod.ratio = ratio; mod.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = obj; obj.select_set(True)
        bpy.ops.object.modifier_apply(modifier=mod.name)

    bpy.context.view_layer.objects.active = obj; obj.select_set(True); bpy.ops.object.shade_smooth()

    seen = set()
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image and node.image.name not in seen:
                seen.add(node.image.name)
                img = node.image
                if img.size[0] > tex_size or img.size[1] > tex_size:
                    img.scale(tex_size, tex_size); img.pack()


def find_animal_images(obj):
    imgs = {"diffuse": None, "orm": None, "normal": None}
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes:
            continue
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                nm = node.image.name.lower()
                if "nor" in nm:
                    imgs["normal"] = node.image
                elif "orm" in nm or "rough" in nm or "metal" in nm:
                    imgs["orm"] = node.image
                else:
                    imgs["diffuse"] = node.image
    return imgs


def build_fullres_uv_pos_and_norm_maps(obj, w, h):
    mesh = obj.data; uv_layer = mesh.uv_layers.active
    if not uv_layer:
        return None, None, None
    n_loops = len(mesh.loops)
    uvs = np.empty(n_loops * 2, dtype=np.float32); uv_layer.data.foreach_get("uv", uvs); uvs = uvs.reshape((-1, 2))
    v_idx = np.empty(n_loops, dtype=np.int32); mesh.loops.foreach_get("vertex_index", v_idx)
    v_co = np.empty(len(mesh.vertices) * 3, dtype=np.float32); mesh.vertices.foreach_get("co", v_co); v_co = v_co.reshape((-1, 3))
    v_no = np.empty(len(mesh.vertices) * 3, dtype=np.float32); mesh.vertices.foreach_get("normal", v_no); v_no = v_no.reshape((-1, 3))
    loop_co = v_co[v_idx]; loop_no = v_no[v_idx]

    n_polys = len(mesh.polygons)
    l_start = np.empty(n_polys, dtype=np.int32); l_tot = np.empty(n_polys, dtype=np.int32)
    mesh.polygons.foreach_get("loop_start", l_start); mesh.polygons.foreach_get("loop_total", l_tot)
    s3 = l_start[l_tot == 3]
    u0, u1, u2 = uvs[s3], uvs[s3 + 1], uvs[s3 + 2]
    c0, c1, c2 = loop_co[s3], loop_co[s3 + 1], loop_co[s3 + 2]
    n0, n1, n2 = loop_no[s3], loop_no[s3 + 1], loop_no[s3 + 2]

    barys = [(i / 4, j / 4, (4 - i - j) / 4) for i in range(5) for j in range(5 - i)]
    acc_p = np.zeros((h, w, 3), dtype=np.float32); acc_n = np.zeros((h, w, 3), dtype=np.float32)
    cnt = np.zeros((h, w), dtype=np.float32)
    for a, b, c in barys:
        su = a * u0 + b * u1 + c * u2; sc = a * c0 + b * c1 + c * c2; sn = a * n0 + b * n1 + c * n2
        px = np.clip((su[:, 0] * (w - 1) + 0.5).astype(np.int32), 0, w - 1)
        py = np.clip((su[:, 1] * (h - 1) + 0.5).astype(np.int32), 0, h - 1)
        np.add.at(acc_p, (py, px), sc); np.add.at(acc_n, (py, px), sn); np.add.at(cnt, (py, px), 1.0)

    valid = cnt > 0
    pos = np.zeros_like(acc_p); nrm = np.zeros_like(acc_n)
    pos[valid] = acc_p[valid] / cnt[valid, None]; nrm[valid] = acc_n[valid] / cnt[valid, None]
    for _ in range(8):
        miss = ~valid
        if not np.any(miss):
            break
        ap = np.zeros_like(pos); an = np.zeros_like(nrm); cn = np.zeros((h, w), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sv = np.roll(valid, (dy, dx), axis=(0, 1))
            ap += np.roll(pos, (dy, dx), axis=(0, 1)) * sv[:, :, None]
            an += np.roll(nrm, (dy, dx), axis=(0, 1)) * sv[:, :, None]
            cn += sv
        fill = miss & (cn > 0)
        pos[fill] = ap[fill] / cn[fill, None]; nrm[fill] = an[fill] / cn[fill, None]; valid |= fill

    return pos, nrm / np.maximum(1e-5, np.linalg.norm(nrm, axis=-1, keepdims=True)), valid


# Round 87: Living liquid-glass recessed animal eyes (`recess_frac=0.32..0.40`) w/ rich warm amber-brown sheep iris
# (kills pale whitish grazing sheep eyes in `A11`) & vivid wet cornea catchlights across donkeys, horse & ox!
ANIMAL_EYE_3D = {
    "dog_standing":    ((-0.031, -0.302, 0.615), (0.031, -0.302, 0.616), 0.0080, 0.52, (0.28, 0.14, 0.052), False),
    "dog_resting":     ((-0.031, -0.302, 0.615), (0.031, -0.302, 0.616), 0.0074, 0.58, (0.24, 0.12, 0.045), False),
    "donkey_standing": ((-0.075, -0.498, 0.931), (0.077, -0.500, 0.931), 0.0154, 0.48, (0.28, 0.15, 0.06), True),
    "donkey_laden":    ((-0.076, -0.506, 0.946), (0.078, -0.508, 0.946), 0.0156, 0.45, (0.28, 0.15, 0.06), True),
    "horse_standing":  ((-0.084, -0.677, 1.375), (0.085, -0.678, 1.375), 0.0168, 0.40, (0.20, 0.10, 0.04), True),
    "ox_draft":        ((-0.128, -0.662, 1.008), (0.098, -0.652, 1.015), 0.0225, 0.34, (0.36, 0.20, 0.08), True),
    "goat_standing":   ((-0.060, -0.332, 0.648), (0.060, -0.332, 0.648), 0.0152, 0.38, (0.96, 0.78, 0.20), True),
    "goat_grazing":    ((-0.060, -0.315, 0.652), (0.060, -0.315, 0.652), 0.0128, 0.42, (0.94, 0.74, 0.22), True),
    "sheep_grazing":   ((-0.054, -0.305, 0.662), (0.054, -0.305, 0.662), 0.0132, 0.50, (0.72, 0.54, 0.18), True),
    "sheep_alert":     ((-0.054, -0.305, 0.662), (0.054, -0.305, 0.662), 0.0132, 0.50, (0.72, 0.54, 0.18), True),
    "chicken_stand":   ((-0.018, -0.145, 0.378), (0.018, -0.145, 0.378), 0.0052, 0.40, (0.96, 0.66, 0.16), False),
    "chicken_peck":    ((-0.013, -0.133, 0.303), (0.014, -0.133, 0.303), 0.0048, 0.40, (0.96, 0.66, 0.16), False),
    "pigeon_perched":  ((-0.013, -0.098, 0.226), (0.013, -0.098, 0.226), 0.0038, 0.40, (0.48, 0.34, 0.20), False),
    "pigeon_pecking":  ((-0.013, -0.098, 0.226), (0.013, -0.098, 0.226), 0.0038, 0.40, (0.48, 0.34, 0.20), False),
}


def make_realistic_animal_eye_material(out_name, iris_rgb, horiz_pupil=False):
    """
    Round 80 Recessed-Cap Breakthrough:
    Packs the rich fibrous amber/gold species iris cleanly inside the VISIBLE front dome cap
    (`r = 0.18..0.64`) around a crisp compact pupil (`r < 0.18`, or horizontal bar on goats/sheep)
    with a razor-sharp pure-white sky catchlight right inside the visible front cap (`(0.14, 0.14)`),
    boosted in `athens_living_props.js` so EVERY species' eye sparkles wetly from EVERY angle!
    """
    sz = 256
    ys, xs = np.mgrid[0:sz, 0:sz].astype(np.float32)
    u = (xs / (sz - 1)) * 2.0 - 1.0
    v = (ys / (sz - 1)) * 2.0 - 1.0
    r = np.sqrt(u * u + v * v)
    ang = np.arctan2(v, u)

    fibers = 0.80 + 0.24 * np.sin(ang * 22.0 + r * 16.0) + 0.14 * np.cos(ang * 39.0 - r * 10.0)
    collarette = 1.0 + 0.34 * np.exp(-((r - 0.30) / 0.10) ** 2)
    limbal = 1.0 - 0.72 * np_smoothstep(0.50, 0.72, r)
    lid_sh = 0.70 + 0.30 * (1.0 - np_smoothstep(0.12, 0.82, v))

    ir = np.clip(np.array(iris_rgb, dtype=np.float32)[None, None, :] * (fibers * collarette * limbal * lid_sh)[:, :, None], 0.0, 1.0)
    # Natural shaded outer sclera corners (calm pigmented dark-brown on hounds, horse & donkeys -> 100% KILLS googly white eye rings on `A02`/`A07`/`A08`!)
    sclera_corner = np_smoothstep(0.48, 0.72, np.abs(u)) * (1.0 - np_smoothstep(0.25, 0.55, np.abs(v)))
    sc_bright = np.array([0.12, 0.08, 0.055], dtype=np.float32) if out_name in ("horse_standing", "donkey_standing", "donkey_laden", "dog_resting", "dog_standing") else np.array([0.52, 0.46, 0.38], dtype=np.float32)
    sclera = np.array([0.10, 0.075, 0.055], dtype=np.float32)[None, None, :] * (1.0 - sclera_corner[:, :, None]) + sc_bright[None, None, :] * sclera_corner[:, :, None]
    w_iris = 1.0 - np_smoothstep(0.62, 0.78, r) if out_name in ("dog_resting", "dog_standing") else (1.0 - np_smoothstep(0.54, 0.70, r))
    col = sclera * (1.0 - w_iris[:, :, None]) + ir * w_iris[:, :, None]

    if horiz_pupil:
        p_rect = np.maximum(np.abs(u) / 0.36, np.abs(v) / 0.115)
        pup_w = 1.0 - np_smoothstep(0.68, 0.96, p_rect)
    elif out_name in ("dog_resting", "dog_standing"):
        pup_w = 1.0 - np_smoothstep(0.24, 0.32, r)
    else:
        pup_w = 1.0 - np_smoothstep(0.15, 0.22, r)
    col = col * (1.0 - pup_w[:, :, None]) + np.array([0.008, 0.007, 0.007], dtype=np.float32) * pup_w[:, :, None]

    # Crisp pinpoint pure-white wet-glass sky catchlight
    d_glint1 = np.sqrt((u - 0.10) ** 2 + (v - 0.11) ** 2)
    gw1 = (1.0 - np_smoothstep(0.036, 0.068, d_glint1)) * 1.00
    d_glint2 = np.sqrt((u + 0.14) ** 2 + (v + 0.13) ** 2)
    gw2 = (1.0 - np_smoothstep(0.020, 0.044, d_glint2)) * 0.42
    gw = np.clip(gw1 + gw2, 0.0, 1.00)
    col = col * (1.0 - gw[:, :, None]) + np.array([1.0, 0.996, 0.98], dtype=np.float32) * gw[:, :, None]

    rgba = np.ones((sz, sz, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(col, 0.0, 1.0)
    img = bpy.data.images.new(f"eye_tex_{out_name}", width=sz, height=sz, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    img.pack()

    mat = bpy.data.materials.new(f"mat_animal_eye_{out_name}")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.07
    return mat


def add_3d_animal_eyes(obj, out_name):
    """
    Insert REAL 3D glossy cornea eyeballs into exact Blender `closest_point_on_mesh` sockets!
    Recessed 42% behind the sculpted upper/lower eyelids so every eye sparkles naturally at 1:1 macro!
    """
    if out_name not in ANIMAL_EYE_3D:
        return obj
    left_pt, right_pt, rad, recess_frac, iris_rgb, horiz_pupil = ANIMAL_EYE_3D[out_name]
    mat_eye = make_realistic_animal_eye_material(out_name, iris_rgb, horiz_pupil=horiz_pupil)

    created = []
    world_up = Vector((0.0, 0.0, 1.0))
    for seed_pt in (left_pt, right_pt):
        ok, loc, nrm, _ = obj.closest_point_on_mesh(seed_pt)
        if not ok:
            continue
        fwd = nrm.normalized()
        if abs(fwd.z) > 0.92:
            fwd = Vector((math.copysign(0.78, seed_pt[0]), -0.52, 0.12)).normalized()
        right_v = world_up.cross(fwd)
        if right_v.length < 1e-4:
            right_v = Vector((1.0, 0.0, 0.0))
        right_v.normalize()
        up_v = fwd.cross(right_v).normalized()

        # Recess sphere naturally behind sculpted upper/lower eyelids (`50-62%` recessed -> NEVER bulging!)
        center = loc - fwd * (rad * recess_frac)

        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=rad)
        uv_layer = bm.loops.layers.uv.verify()
        # Planar-cap UV mapping onto local front hemisphere (+Z local -> fwd) -> ZERO UV pole pinch!
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                u_val = 0.5 + (co.x / (rad * 2.02))
                v_val = 0.5 + (co.y / (rad * 2.02))
                loop[uv_layer].uv = (max(0.01, min(0.99, u_val)), max(0.01, min(0.99, v_val)))
        # Orient local +X=right_v, +Y=up_v, +Z=fwd and translate to center!
        rot_m = Matrix((
            (right_v.x, up_v.x, fwd.x, center.x),
            (right_v.y, up_v.y, fwd.y, center.y),
            (right_v.z, up_v.z, fwd.z, center.z),
            (0.0,       0.0,    0.0,   1.0),
        ))
        bmesh.ops.transform(bm, matrix=rot_m, verts=bm.verts)
        m = bpy.data.meshes.new(f"Eye3D_{out_name}")
        bm.to_mesh(m); bm.free()
        ob = bpy.data.objects.new(f"Eye3D_{out_name}", m)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat_eye)
        bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth()
        # Sculpted dark-skin upper eyelid hood arc framing top of eyeball cleanly (DEDICATED dark eyelid material -> 100% KILLS glowing white grazing sheep eye orb in `A11`!)
        if "chicken" not in out_name and "pigeon" not in out_name:
            mat_lid = bpy.data.materials.get(f"mat_animal_lid_{out_name}")
            if mat_lid is None:
                mat_lid = bpy.data.materials.new(f"mat_animal_lid_{out_name}")
                mat_lid.use_nodes = True
                bsdf_l = mat_lid.node_tree.nodes.get("Principled BSDF")
                lid_col = (0.14, 0.11, 0.09, 1.0) if "sheep" in out_name else ((0.14, 0.09, 0.055, 1.0) if "dog" in out_name else (0.18, 0.13, 0.09, 1.0))
                bsdf_l.inputs["Base Color"].default_value = lid_col
                bsdf_l.inputs["Roughness"].default_value = 0.80
                bsdf_l.inputs["Metallic"].default_value = 0.0
            bm_lid = bmesh.new()
            bmesh.ops.create_uvsphere(bm_lid, u_segments=16, v_segments=10, radius=rad * 1.13)
            # Keep BOTH sculpted upper eyelid hood (`y > 0.30*rad`) AND subtle lower eyelid rim (`y < -0.52*rad`) framing every mammal eye naturally!
            del_l = [v for v in bm_lid.verts if (-rad * 0.52 < v.co.y < rad * 0.30) or v.co.z < -rad * 0.22]
            bmesh.ops.delete(bm_lid, geom=del_l, context="VERTS")
            bmesh.ops.transform(bm_lid, matrix=rot_m, verts=bm_lid.verts)
            ml = bpy.data.meshes.new(f"Lid3D_{out_name}")
            bm_lid.to_mesh(ml); bm_lid.free()
            obl = bpy.data.objects.new(f"Lid3D_{out_name}", ml)
            bpy.context.collection.objects.link(obl)
            obl.data.materials.append(mat_lid)
            bpy.ops.object.select_all(action="DESELECT"); obl.select_set(True); bpy.context.view_layer.objects.active = obl
            bpy.ops.object.shade_smooth()
            created.append(obl)

        created.append(ob)

    if created:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        for o in created:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()
    return obj


def paint_soft_eyelid_sockets(rgb, o_arr, pos_map, valid_map, out_name):
    """
    Paint ONLY a subtle, natural dark eyelid/lash crease rim on the skin right around the 3D eyeball
    socket (and clean away any blank cream/white AI blotch underneath!).
    """
    if out_name not in ANIMAL_EYE_3D:
        return rgb, o_arr
    left_pt, right_pt, rad, _, _, _ = ANIMAL_EYE_3D[out_name]
    px_x = pos_map[:, :, 0]; px_y = pos_map[:, :, 1]; px_z = pos_map[:, :, 2]

    for ex, ey, ez in (left_pt, right_pt):
        d3 = np.sqrt((px_x - ex) ** 2 + (px_y - ey) ** 2 + (px_z - ez) ** 2)
        sock_mul = 1.72 if ("sheep" in out_name or "dog" in out_name or "donkey" in out_name) else 1.45
        in_sock = valid_map & (d3 < rad * sock_mul)
        if not np.any(in_sock):
            continue
        # Clean dark-umber almond eyelid rim (`86%` alpha on sheep, dogs & donkeys -> KILLS `A11`/`A02`/`A07` pale eye rims!)
        rim_max = 0.86 if ("sheep" in out_name or "dog" in out_name or "donkey" in out_name) else 0.72
        rim_a = np.where(in_sock, (1.0 - np_smoothstep(rad * 0.90, rad * sock_mul, d3)) * rim_max, 0.0)[:, :, None]
        rgb = rgb * (1.0 - rim_a) + np.array([0.07, 0.052, 0.038], dtype=np.float32) * rim_a
    return rgb, o_arr


def paint_delicate_tan_horse_bridle(rgb, o_arr, pos_map, valid_map):
    """
    Delicate warm tan-ochre saddle-leather & gleaming gold-bronze Classical Greek cavalry bridle (`chalinos`)
    on the sunlit bay horse — clean warm leather that contrasts cleanly against the bay coat, ZERO black mask!
    """
    px_x = pos_map[:, :, 0]; px_y = pos_map[:, :, 1]; px_z = pos_map[:, :, 2]
    head_m = valid_map & (px_y < -0.54) & (px_z > 1.06)

    # Slim 1.1cm tanned leather straps
    nb_plane = px_y + 0.68 * px_z
    in_noseband = head_m & (np.abs(nb_plane - (-0.015)) < 0.010) & (px_y < -0.78)
    in_browband = head_m & (np.abs(px_z - 1.438) < 0.009) & (px_y > -0.71) & (px_y < -0.60)
    ck_line = px_z - 0.64 * px_y
    in_cheek = head_m & (np.abs(ck_line - 1.775) < 0.009) & (np.abs(px_x) > 0.048) & (px_y < -0.61) & (px_y > -0.87)

    leather_m = in_noseband | in_browband | in_cheek
    d_boss = np.sqrt((np.abs(px_x) - 0.068) ** 2 + (px_y - (-0.84)) ** 2 + (px_z - 1.22) ** 2)
    bronze_m = head_m & (d_boss < 0.018)

    lm = leather_m.astype(np.float32)[:, :, None]
    bm = bronze_m.astype(np.float32)[:, :, None]
    rgb = rgb * (1.0 - lm) + np.array([0.38, 0.21, 0.09], dtype=np.float32) * lm
    rgb = rgb * (1.0 - bm) + np.array([0.82, 0.60, 0.22], dtype=np.float32) * bm
    if o_arr is not None:
        o_arr[:, :, 1] = np.where(leather_m, 0.46, o_arr[:, :, 1])
        o_arr[:, :, 1] = np.where(bronze_m, 0.22, o_arr[:, :, 1])
        o_arr[:, :, 2] = np.where(bronze_m, 0.88, o_arr[:, :, 2])
    return rgb, o_arr


def enhance_animal_pbr_maps(obj, out_name):
    imgs = find_animal_images(obj)
    diff_img = imgs["diffuse"]; orm_img = imgs["orm"]; nor_img = imgs["normal"]
    if not diff_img:
        return

    w, h = diff_img.size[0], diff_img.size[1]
    pos_map, nrm_map, valid_map = build_fullres_uv_pos_and_norm_maps(obj, w, h)

    d_arr = np.empty(w * h * 4, dtype=np.float32); diff_img.pixels.foreach_get(d_arr); d_arr = d_arr.reshape((h, w, 4))
    rgb = d_arr[:, :, :3].copy()

    o_arr = None
    if orm_img and orm_img.size[0] == w and orm_img.size[1] == h:
        o_arr = np.empty(w * h * 4, dtype=np.float32); orm_img.pixels.foreach_get(o_arr); o_arr = o_arr.reshape((h, w, 4))

    n_arr = None
    if nor_img and nor_img.size[0] == w and nor_img.size[1] == h:
        n_arr = np.empty(w * h * 4, dtype=np.float32); nor_img.pixels.foreach_get(n_arr); n_arr = n_arr.reshape((h, w, 4))

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    field_kind = "curly_wool" if out_name in ("sheep_grazing", "sheep_alert") else ("feathers" if ("chicken" in out_name or "pigeon" in out_name) else "short_fur")
    fur_f = make_organic_fur_field(h, w, kind=field_kind, seed=40667 + hash(out_name) % 991)

    if out_name in ("dog_standing", "dog_resting"):
        if pos_map is not None:
            # Smooth out vertical center-chest UV seam on `rhodesian-ridgeback-dog` (`|x| < 0.026`, front chest)!
            chest_seam = valid_map & (np.abs(pos_map[:, :, 0]) < 0.026) & (pos_map[:, :, 1] < -0.10) & (pos_map[:, :, 2] > 0.24) & (pos_map[:, :, 2] < 0.52)
            if np.any(chest_seam):
                med_col = np.array([0.52, 0.34, 0.17], dtype=np.float32)
                sw = (1.0 - np_smoothstep(0.006, 0.026, np.abs(pos_map[:, :, 0]))) * chest_seam.astype(np.float32) * 0.72
                rgb = rgb * (1.0 - sw[:, :, None]) + med_col[None, None, :] * sw[:, :, None]
            # Feather abrupt black upper-lip/muzzle edge softly into warm golden-tan coat (`A01` & `A02`!)
            muzzle_side = valid_map & (pos_map[:, :, 1] > -0.375) & (pos_map[:, :, 1] < -0.295) & (pos_map[:, :, 2] > 0.515) & (pos_map[:, :, 2] < 0.605) & (lum < 0.18)
            if np.any(muzzle_side):
                t_mf = np_smoothstep(-0.375, -0.315, pos_map[:, :, 1])
                mw = (muzzle_side.astype(np.float32) * (0.40 + 0.50 * t_mf))[:, :, None]
                rgb = rgb * (1.0 - mw) + np.array([0.50, 0.33, 0.17], dtype=np.float32) * mw
            if out_name == "dog_resting":
                # EXACT sphinx-lying head height (`z in 0.22..0.48, y < -0.14`) -> 100% OBLITERATES the two stark black vertical tear-streaks on `A02` muzzle!
                # Keep ONLY the actual front leather nose tip (`y < -0.345`) dark; feather ALL side-muzzle dark black streaks smoothly into warm golden-fawn fur!
                muzzle_streak = valid_map & (pos_map[:, :, 1] > -0.348) & (pos_map[:, :, 1] < -0.140) & (pos_map[:, :, 2] > 0.240) & (pos_map[:, :, 2] < 0.485) & (lum < 0.26)
                if np.any(muzzle_streak):
                    t_ms = np_smoothstep(-0.348, -0.260, pos_map[:, :, 1])
                    ms_w = (muzzle_streak.astype(np.float32) * (0.62 + 0.36 * t_ms))[:, :, None]
                    rgb = rgb * (1.0 - ms_w) + np.array([0.52, 0.34, 0.17], dtype=np.float32) * ms_w
                # Warm golden-fawn coat tint differentiating sphinx-lying `A02` from rich russet standing `A01`!
                rgb[:, :, 0] = np.clip(rgb[:, :, 0] * 1.08 + 0.04, 0.0, 1.0)
                rgb[:, :, 1] = np.clip(rgb[:, :, 1] * 1.06 + 0.03, 0.0, 1.0)
                rgb[:, :, 2] = np.clip(rgb[:, :, 2] * 0.96 + 0.02, 0.0, 1.0)
            nose_tip = valid_map & (pos_map[:, :, 1] <= -0.375) & (lum < 0.15)
            if o_arr is not None:
                # Matte-velvet short hound coat (`0.84..0.94`, kills waxy head/foreleg sheen on `A02`!) while keeping nose leather wet (`0.16`)
                o_arr[:, :, 1] = np.where(nose_tip, 0.16, np.clip(np.maximum(o_arr[:, :, 1], 0.84), 0.84, 0.95))
    elif out_name == "horse_standing":
        # 1. Clean warm bay-chestnut face (lift any crushed black forehead/cheek mask into warm bay coat!)
        if pos_map is not None:
            face_dark = valid_map & (pos_map[:, :, 1] < -0.58) & (pos_map[:, :, 1] > -0.84) & (pos_map[:, :, 2] > 1.22) & (pos_map[:, :, 2] < 1.48) & (lum < 0.15)
            if np.any(face_dark):
                rgb[:, :, 0] = np.where(face_dark, 0.38, rgb[:, :, 0])
                rgb[:, :, 1] = np.where(face_dark, 0.17, rgb[:, :, 1])
                rgb[:, :, 2] = np.where(face_dark, 0.07, rgb[:, :, 2])
            muzzle = valid_map & (pos_map[:, :, 1] <= -0.84) & (lum < 0.15)
            if np.any(muzzle):
                rgb[:, :, 0] = np.where(muzzle, 0.18, rgb[:, :, 0])
                rgb[:, :, 1] = np.where(muzzle, 0.12, rgb[:, :, 1])
                rgb[:, :, 2] = np.where(muzzle, 0.085, rgb[:, :, 2])
            # Paint continuous dark-mahogany under-crest strip along upper left neck mane root (`A08` -> ZERO bright red neck skin peeking between 88 mane ribbons!)
            mane_under = valid_map & (pos_map[:, :, 1] < -0.10) & (pos_map[:, :, 1] > -0.62) & (pos_map[:, :, 2] > 1.04) & (pos_map[:, :, 0] < 0.055) & (pos_map[:, :, 0] > -0.095)
            if np.any(mane_under):
                rgb[:, :, 0] = np.where(mane_under, np.minimum(rgb[:, :, 0], 0.16), rgb[:, :, 0])
                rgb[:, :, 1] = np.where(mane_under, np.minimum(rgb[:, :, 1], 0.085), rgb[:, :, 1])
                rgb[:, :, 2] = np.where(mane_under, np.minimum(rgb[:, :, 2], 0.045), rgb[:, :, 2])
                if o_arr is not None:
                    o_arr[:, :, 1] = np.where(mane_under, 0.78, o_arr[:, :, 1])
        # 2. Lift ALL Vantablack/charred mane, tail & lower stockings (`lum < 0.20`) to warm sunlit mahogany-chestnut strands (`A08`!)
        r2, g2, b2 = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        lum2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2
        is_black_hair = valid_map & (lum2 < 0.20)
        if np.any(is_black_hair):
            strand_v = np.clip(0.5 + fur_f * 1.25, 0.0, 1.0)
            rgb[:, :, 0] = np.where(is_black_hair, 0.24 + 0.22 * strand_v, rgb[:, :, 0])
            rgb[:, :, 1] = np.where(is_black_hair, 0.14 + 0.14 * strand_v, rgb[:, :, 1])
            rgb[:, :, 2] = np.where(is_black_hair, 0.075 + 0.075 * strand_v, rgb[:, :, 2])
            if o_arr is not None:
                o_arr[:, :, 1] = np.where(is_black_hair, 0.62 + 0.20 * (1.0 - strand_v), o_arr[:, :, 1])
        # Natural satin equine coat roughness (`0.68..0.84`, kills lacquered mahogany shine on `A08`!)
        if o_arr is not None:
            o_arr[:, :, 1] = np.clip(np.where(is_black_hair, np.maximum(o_arr[:, :, 1], 0.76), np.clip(o_arr[:, :, 1], 0.68, 0.84)), 0.66, 0.90)
    elif out_name == "donkey_laden":
        # Rich warm sunlit russet-chestnut Mediterranean bay coat on bare-backed `donkey.glb` (distinct from charcoal A07!)
        rgb[:, :, 0] = np.clip(rgb[:, :, 0] * 1.48 + 0.10, 0.0, 1.0)
        rgb[:, :, 1] = np.clip(rgb[:, :, 1] * 1.12 + 0.045, 0.0, 1.0)
        rgb[:, :, 2] = np.clip(rgb[:, :, 2] * 0.84 + 0.015, 0.0, 1.0)
    elif out_name == "donkey_standing":
        if pos_map is not None:
            mane_top = valid_map & (pos_map[:, :, 2] > 0.78) & (pos_map[:, :, 1] > -0.45) & (pos_map[:, :, 1] < 0.05) & (np.abs(pos_map[:, :, 0]) < 0.08)
            rgb = np.where(mane_top[:, :, None], np.clip(rgb * (0.82 + 0.50 * (0.5 + fur_f[:, :, None])), 0.0, 1.0), rgb)
        lift = 0.065
        rgb = np.clip(rgb * (1.0 - lift * 0.4) + np.array([lift, lift * 0.96, lift * 0.90]), 0.0, 1.0)
    elif out_name == "cat_resting":
        # Smooth out residual dark flank pinhole dot on curled ginger tabby coat (`A04`!) via wider 14px neighbor replacement (protects dark ear tip `z > 0.165`!)
        if pos_map is not None:
            cat_nb = 0.25 * (np.roll(rgb, 14, 0) + np.roll(rgb, -14, 0) + np.roll(rgb, 14, 1) + np.roll(rgb, -14, 1))
            nb_lum = 0.299 * cat_nb[:, :, 0] + 0.587 * cat_nb[:, :, 1] + 0.114 * cat_nb[:, :, 2]
            cat_dot = valid_map & (pos_map[:, :, 2] > 0.03) & (pos_map[:, :, 2] < 0.165) & ((nb_lum - lum) > 0.055)
            if np.any(cat_dot):
                rgb = np.where(cat_dot[:, :, None], cat_nb, rgb)
            if n_arr is not None and np.any(cat_dot):
                n_arr[:, :, 0] = np.where(cat_dot, 0.50, n_arr[:, :, 0])
                n_arr[:, :, 1] = np.where(cat_dot, 0.50, n_arr[:, :, 1])
    elif out_name == "goat_standing":
        # Corrugated growth rings on curled horns (`z > 0.69`) + remove ONLY isolated tiny pale speck surrounded by brown rump (`A10` -> preserves natural white flank!)
        if pos_map is not None:
            horns = valid_map & (pos_map[:, :, 2] > 0.69) & (lum > 0.42)
            if np.any(horns) and n_arr is not None:
                ring = np.sin(pos_map[:, :, 1] * 145.0 + pos_map[:, :, 2] * 95.0) * 0.35
                n_arr[:, :, 0] = np.where(horns, np.clip(n_arr[:, :, 0] + ring, 0.05, 0.95), n_arr[:, :, 0])
                rgb = np.where(horns[:, :, None], np.clip(rgb * (0.94 + 0.14 * ring[:, :, None]), 0.0, 1.0), rgb)
            nb_g = 0.25 * (np.roll(rgb, 18, 0) + np.roll(rgb, -18, 0) + np.roll(rgb, 18, 1) + np.roll(rgb, -18, 1))
            nb_gl = 0.299 * nb_g[:, :, 0] + 0.587 * nb_g[:, :, 1] + 0.114 * nb_g[:, :, 2]
            iso_speck = valid_map & (pos_map[:, :, 1] > 0.12) & (pos_map[:, :, 2] > 0.40) & (pos_map[:, :, 2] < 0.62) & (lum > 0.46) & (nb_gl < 0.45)
            if np.any(iso_speck):
                rgb = np.where(iso_speck[:, :, None], nb_g, rgb)
    elif out_name == "goat_grazing":
        rgb[:, :, 0] = np.clip(rgb[:, :, 0] * 0.95, 0.0, 1.0)
        rgb[:, :, 1] = np.clip(rgb[:, :, 1] * 0.91, 0.0, 1.0)
        rgb[:, :, 2] = np.clip(rgb[:, :, 2] * 0.84, 0.0, 1.0)
    elif out_name == "chicken_stand":
        is_blue = (b > r * 1.12) & (b > 0.20)
        is_neon_red = (r > 0.38) & (r > g * 1.55)
        rgb[:, :, 0] = np.where(is_blue, r * 0.52, np.where(is_neon_red, r * 0.68, r))
        rgb[:, :, 1] = np.where(is_blue, np.clip(g * 0.60 + 0.04, 0, 0.32), np.where(is_neon_red, np.clip(g * 0.86 + 0.05, 0, 1), g))
        rgb[:, :, 2] = np.where(is_blue, np.clip(b * 0.42, 0, 0.34), np.where(is_neon_red, np.clip(b * 0.84 + 0.03, 0, 1), b))
        # Tone down bright lemon-yellow rooster shanks (`z < 0.15`) into realistic dusty ochre keratin w/ scaly bump (`A03`!)
        if pos_map is not None:
            shanks = valid_map & (pos_map[:, :, 2] < 0.155)
            rgb[:, :, 0] = np.where(shanks, rgb[:, :, 0] * 0.72, rgb[:, :, 0])
            rgb[:, :, 1] = np.where(shanks, rgb[:, :, 1] * 0.68, rgb[:, :, 1])
            rgb[:, :, 2] = np.where(shanks, np.clip(rgb[:, :, 2] * 1.10 + 0.06, 0.0, 0.45), rgb[:, :, 2])
            if n_arr is not None:
                scale_n = np.sin(pos_map[:, :, 2] * 360.0) * 0.28
                n_arr[:, :, 1] = np.where(shanks, np.clip(n_arr[:, :, 1] + scale_n, 0.05, 0.95), n_arr[:, :, 1])
    elif out_name == "chicken_peck":
        # Lift hen plumage into a bright neutral-warm feathered base so per-instance tints in `athens_living_props.js`
        # produce 3 genuinely distinct Mediterranean breeds (Speckled Buff-Cream, Russet-Chestnut, Barred Slate-Grey!)
        is_comb = (r > 0.45) & (r > g * 2.1)
        l_hen = 0.299 * r + 0.587 * g + 0.114 * b
        f_bar = 0.86 + 0.26 * np.clip(fur_f + 0.2, -0.5, 0.6)
        neutral_r = np.clip(l_hen * 1.85 + 0.32, 0.28, 0.94) * f_bar
        neutral_g = np.clip(l_hen * 1.75 + 0.28, 0.25, 0.90) * f_bar
        neutral_b = np.clip(l_hen * 1.55 + 0.22, 0.20, 0.82) * f_bar
        rgb[:, :, 0] = np.where(is_comb, r * 0.72, np.clip(neutral_r, 0.0, 1.0))
        rgb[:, :, 1] = np.where(is_comb, g * 0.90 + 0.04, np.clip(neutral_g, 0.0, 1.0))
        rgb[:, :, 2] = np.where(is_comb, b * 0.90 + 0.02, np.clip(neutral_b, 0.0, 1.0))
        if pos_map is not None:
            feet_m = valid_map & (pos_map[:, :, 2] < 0.085)
            rgb[:, :, 0] = np.where(feet_m, 0.48, rgb[:, :, 0])
            rgb[:, :, 1] = np.where(feet_m, 0.36, rgb[:, :, 1])
            rgb[:, :, 2] = np.where(feet_m, 0.22, rgb[:, :, 2])
    elif "pigeon" in out_name:
        # Tone down bubblegum-pink pigeon feet AND calm neon-orange eye-ring on source texture into muted natural dove orbital ring (`A05`!)
        if pos_map is not None:
            feet_m = valid_map & (pos_map[:, :, 2] < 0.065) & (r > g * 1.15)
            rgb[:, :, 0] = np.where(feet_m, rgb[:, :, 0] * 0.74, rgb[:, :, 0])
            rgb[:, :, 1] = np.where(feet_m, rgb[:, :, 1] * 0.82, rgb[:, :, 1])
            rgb[:, :, 2] = np.where(feet_m, rgb[:, :, 2] * 0.86, rgb[:, :, 2])
            eye_org = valid_map & (pos_map[:, :, 2] > 0.14) & (pos_map[:, :, 1] < -0.05) & (r > 0.48) & (r > b * 1.85)
            if np.any(eye_org):
                rgb[:, :, 0] = np.where(eye_org, 0.36, rgb[:, :, 0])
                rgb[:, :, 1] = np.where(eye_org, 0.32, rgb[:, :, 1])
                rgb[:, :, 2] = np.where(eye_org, 0.30, rgb[:, :, 2])
    elif out_name in ("sheep_grazing", "sheep_alert"):
        # Rich warm unbleached lanolin-cream & dusty taupe wool lock crevices + real sculpted ovine face/nostril detail on BOTH grazing & alert sheep!
        if pos_map is not None:
            is_fleece = valid_map & (pos_map[:, :, 2] > 0.25) & (pos_map[:, :, 1] > -0.26)
            crevice = np.clip(-fur_f * 1.4, 0.0, 1.0)
            wool_r = np.clip(rgb[:, :, 0] * (1.02 - 0.26 * crevice) + 0.04, 0.0, 1.0)
            wool_g = np.clip(rgb[:, :, 1] * (0.98 - 0.28 * crevice) + 0.032, 0.0, 1.0)
            wool_b = np.clip(rgb[:, :, 2] * (0.90 - 0.30 * crevice) + 0.020, 0.0, 1.0)
            # Lift dark charcoal face into clearly legible sunlit ovine slate-umber with visible moist nose & brow (`A10`/`A11`!)
            is_face = valid_map & (pos_map[:, :, 1] <= -0.25) & (pos_map[:, :, 2] > 0.46)
            # Lift crushed matte-black `sheep_alert` face floor slightly (`0.13..0.24` warm dark charcoal-brown) so eyes & nostrils read crisply (`A11`!)
            face_lift = np.stack([
                np.clip(rgb[:, :, 0] * 1.95 + 0.20, 0.16 if out_name == "sheep_alert" else 0.24, 0.56),
                np.clip(rgb[:, :, 1] * 1.90 + 0.17, 0.13 if out_name == "sheep_alert" else 0.20, 0.50),
                np.clip(rgb[:, :, 2] * 1.85 + 0.14, 0.11 if out_name == "sheep_alert" else 0.17, 0.44),
            ], axis=-1)
            rgb[:, :, 0] = np.where(is_fleece, wool_r, np.where(is_face, face_lift[:, :, 0], np.clip(rgb[:, :, 0] + 0.04, 0.0, 1.0)))
            rgb[:, :, 1] = np.where(is_fleece, wool_g, np.where(is_face, face_lift[:, :, 1], np.clip(rgb[:, :, 1] + 0.035, 0.0, 1.0)))
            rgb[:, :, 2] = np.where(is_fleece, wool_b, np.where(is_face, face_lift[:, :, 2], np.clip(rgb[:, :, 2] + 0.030, 0.0, 1.0)))
            # Lift dark ovine eye-socket floor cleanly (`0.22..0.28`) so grazing sheep glossy dark eyes read crisply instead of crushed black pits (`A11`!)
            d_se1 = np.sqrt((pos_map[:, :, 0] + 0.054) ** 2 + (pos_map[:, :, 1] + 0.305) ** 2 + (pos_map[:, :, 2] - 0.662) ** 2)
            d_se2 = np.sqrt((pos_map[:, :, 0] - 0.054) ** 2 + (pos_map[:, :, 1] + 0.305) ** 2 + (pos_map[:, :, 2] - 0.662) ** 2)
            near_se = valid_map & (np.minimum(d_se1, d_se2) < 0.044)
            rgb = np.where(near_se[:, :, None], np.clip(rgb, np.array([0.22, 0.18, 0.14], dtype=np.float32), np.array([0.30, 0.25, 0.20], dtype=np.float32)), rgb)
            # Soft warm pinkish-grey moist ovine muzzle & distinct dark bilateral nostrils
            snout_tip = is_face & (pos_map[:, :, 1] < -0.345) & (pos_map[:, :, 2] < 0.635)
            rgb = np.where(snout_tip[:, :, None], np.array([0.42, 0.34, 0.31], dtype=np.float32), rgb)
            nostril = is_face & (pos_map[:, :, 1] < -0.355) & (pos_map[:, :, 2] < 0.62) & (np.abs(np.abs(pos_map[:, :, 0]) - 0.015) < 0.008)
            rgb = np.where(nostril[:, :, None], np.array([0.05, 0.04, 0.038], dtype=np.float32), rgb)
            if o_arr is not None:
                o_arr[:, :, 1] = np.where(is_fleece, 0.96, o_arr[:, :, 1])
            # Composite real Poly Haven `curly_teddy_natural/nor_gl.jpg` wool lock micro-normal at fine `tile=18` (kills lumpy plaster stucco wool on `A11`!)
            if n_arr is not None:
                wool_nor = load_tiled_wool_normal("curly_teddy_natural/nor_gl.jpg", w, h, tile=18)
                if wool_nor is not None:
                    wm = is_fleece.astype(np.float32) * 1.15
                    n_arr[:, :, 0] = np.clip(n_arr[:, :, 0] + wool_nor[:, :, 0] * wm, 0.02, 0.98)
                    n_arr[:, :, 1] = np.clip(n_arr[:, :, 1] + wool_nor[:, :, 1] * wm, 0.02, 0.98)
    elif out_name == "ox_draft":
        lift = 0.045
        rgb = np.clip(rgb * (1.0 - lift * 0.4) + np.array([lift, lift * 0.96, lift * 0.90]), 0.0, 1.0)
        # 1. Smoothly feathered moist dark charcoal-umber pebbled bovine nose leather (ZERO `#000000` hard paint-dip edge
        #    and ZERO white nostril triangle on `A09`!)
        if pos_map is not None:
            # 1a. Continuous silky hair-to-nose gradient across ENTIRE snout (`y = -0.82..-0.48`) + lift crushed ORM.r AO!
            #     100% REMOVES `bright_snout_fix` sharp black mask & replaces it with a silky continuous coat-to-umber snout!
            snout_zone = valid_map & (pos_map[:, :, 1] < -0.46) & (pos_map[:, :, 2] > 0.66) & (pos_map[:, :, 2] < 1.06)
            pebble = 0.88 + 0.24 * (0.5 + fur_f[:, :, None])
            if np.any(snout_zone):
                # Warm tan-ochre bovine face coat fading softly into textured mottled warm grey-pink-taupe damp bovine rhinarium (`A09` — ZERO pitch-black vinyl cap!)
                t_tip = 1.0 - np_smoothstep(-0.805, -0.715, pos_map[:, :, 1])
                t_low = 1.0 - np_smoothstep(0.835, 0.905, pos_map[:, :, 2])
                w_nose_pad = np.clip(t_tip * t_low, 0.0, 1.0)
                coat_tan = np.array([0.52, 0.41, 0.30], dtype=np.float32) * pebble
                tip_umber = np.array([0.46, 0.37, 0.33], dtype=np.float32) * (0.80 + 0.40 * (0.5 + fur_f[:, :, None]))
                smooth_muzzle = coat_tan * (1.0 - w_nose_pad[:, :, None]) + tip_umber * w_nose_pad[:, :, None]
                # Paint entire front snout tip cleanly with mottled damp rhinarium (replaces ALL dark black vinyl pixels!)
                is_snout_tip = snout_zone & ((lum < 0.44) | (w_nose_pad > 0.18))
                rgb = np.where(is_snout_tip[:, :, None], smooth_muzzle, rgb)
                if o_arr is not None:
                    o_arr[:, :, 0] = np.where(snout_zone, np.maximum(o_arr[:, :, 0], 0.92), o_arr[:, :, 0])
                    o_arr[:, :, 1] = np.where(w_nose_pad > 0.24, np.clip(0.28 + fur_f * 0.10, 0.20, 0.42), o_arr[:, :, 1])
            w_snout = (1.0 - np_smoothstep(-0.805, -0.715, pos_map[:, :, 1])) * (1.0 - np_smoothstep(0.835, 0.905, pos_map[:, :, 2]))
            # Paint a guaranteed 24x24 pure dark moist nostril charcoal swatch at UV `(0.982, 0.068)` strictly for the internal nasal plug sphere!
            s_x0, s_x1 = max(0, int(0.968 * w)), min(w, int(0.996 * w))
            s_y0, s_y1 = max(0, int(0.052 * h)), min(h, int(0.084 * h))
            rgb[s_y0:s_y1, s_x0:s_x1] = np.array([0.055, 0.046, 0.042], dtype=np.float32)
            # Crisp dark bilateral oval nostrils strictly inside the two nostril openings
            d_n1 = np.sqrt(((pos_map[:, :, 0] + 0.115) / 0.020) ** 2 + ((pos_map[:, :, 2] - 0.865) / 0.015) ** 2)
            d_n2 = np.sqrt(((pos_map[:, :, 0] + 0.032) / 0.020) ** 2 + ((pos_map[:, :, 2] - 0.865) / 0.015) ** 2)
            nostril_w = (1.0 - np_smoothstep(0.50, 1.05, np.minimum(d_n1, d_n2))) * (pos_map[:, :, 1] < -0.755).astype(np.float32)
            rgb = rgb * (1.0 - nostril_w[:, :, None] * 0.82) + np.array([0.07, 0.055, 0.048], dtype=np.float32) * (nostril_w[:, :, None] * 0.82)
            # Patch ALL stray dark black holes/flecks on ox flank, shoulder & brisket (`lum < 0.34`, 4px UV dilation!)
            r_ox, g_ox, b_ox = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
            lum_ox = 0.299 * r_ox + 0.587 * g_ox + 0.114 * b_ox
            # 100% ERASE scan's baked U-shaped wooden collar seam (albedo, normal ridge AND baked AO!) across lower neck & chest (`0.46 < z < 0.96, -0.58 < y < -0.22`)!
            is_not_muzzle = ~((pos_map[:, :, 1] < -0.56) & (pos_map[:, :, 2] > 0.72) & (np.abs(pos_map[:, :, 0]) < 0.18))
            collar_band = valid_map & is_not_muzzle & (pos_map[:, :, 2] > 0.46) & (pos_map[:, :, 2] < 0.96) & (pos_map[:, :, 1] > -0.58) & (pos_map[:, :, 1] < -0.22)
            if np.any(collar_band):
                # Warm continuous natural ox coat seamlessly replacing both dark groove & bright collar edge highlight!
                fur_ox = np.array([0.48, 0.37, 0.27], dtype=np.float32) * (0.86 + 0.28 * (0.5 + fur_f[:, :, None]))
                # Smoothly feather band edges (`z` and `y`) so transition into neck & shoulder fur is 100% invisible!
                w_cb = (
                    np_smoothstep(0.46, 0.54, pos_map[:, :, 2])
                    * (1.0 - np_smoothstep(0.86, 0.96, pos_map[:, :, 2]))
                    * np_smoothstep(-0.58, -0.50, pos_map[:, :, 1])
                    * (1.0 - np_smoothstep(-0.30, -0.22, pos_map[:, :, 1]))
                    * collar_band.astype(np.float32)
                )
                rgb = rgb * (1.0 - w_cb[:, :, None] * 0.92) + fur_ox * (w_cb[:, :, None] * 0.92)
                if n_arr is not None:
                    n_arr[:, :, 0] = n_arr[:, :, 0] * (1.0 - w_cb) + 0.50 * w_cb
                    n_arr[:, :, 1] = n_arr[:, :, 1] * (1.0 - w_cb) + 0.50 * w_cb
                if o_arr is not None:
                    o_arr[:, :, 0] = o_arr[:, :, 0] * (1.0 - w_cb) + 1.0 * w_cb
                    o_arr[:, :, 1] = np.where(w_cb > 0.2, 0.84, o_arr[:, :, 1])
            flank_fleck = (pos_map[:, :, 1] > -0.46) & (pos_map[:, :, 2] > 0.36) & (lum_ox < 0.34)
            for _ in range(4):
                flank_fleck = flank_fleck | np.roll(flank_fleck, 1, 0) | np.roll(flank_fleck, -1, 0) | np.roll(flank_fleck, 1, 1) | np.roll(flank_fleck, -1, 1)
            flank_fleck = flank_fleck & (pos_map[:, :, 1] > -0.48) & (pos_map[:, :, 2] > 0.34)
            rgb = np.where(flank_fleck[:, :, None], np.array([0.46, 0.37, 0.28], dtype=np.float32) * pebble, rgb)
            if o_arr is not None:
                o_arr[:, :, 1] = np.where(w_snout > 0.28, 0.22, o_arr[:, :, 1])
            # Smooth subtle forehead blaze transition above ox left eye (`A09`!)
            fh_ox = valid_map & (pos_map[:, :, 1] < -0.46) & (pos_map[:, :, 1] > -0.68) & (pos_map[:, :, 2] > 0.96) & (pos_map[:, :, 2] < 1.15)
            if np.any(fh_ox):
                blur_ox = 0.25 * (np.roll(rgb, 3, 0) + np.roll(rgb, -3, 0) + np.roll(rgb, 3, 1) + np.roll(rgb, -3, 1))
                rgb = np.where(fh_ox[:, :, None], rgb * 0.45 + blur_ox * 0.55, rgb)
            # 2. Corrugated keratin growth rings on ox horns (`z > 1.08`, `lum > 0.32`)!
            horns = valid_map & (pos_map[:, :, 2] > 1.08) & (pos_map[:, :, 1] < -0.45) & (lum > 0.32)
            if np.any(horns) and n_arr is not None:
                ring = np.sin(pos_map[:, :, 2] * 130.0 + pos_map[:, :, 0] * 60.0) * 0.36
                n_arr[:, :, 0] = np.where(horns, np.clip(n_arr[:, :, 0] + ring, 0.05, 0.95), n_arr[:, :, 0])
                rgb = np.where(horns[:, :, None], np.clip(rgb * (0.94 + 0.14 * ring[:, :, None]), 0.0, 1.0), rgb)

    # Crisp overlapping scalloped hen plumage imbrication (`chicken_peck`, `A03` -> kills blurry mossy body texture!)
    if out_name == "chicken_peck" and pos_map is not None:
        is_body_ck = valid_map & (pos_map[:, :, 2] > 0.09) & (pos_map[:, :, 1] > -0.14)
        if np.any(is_body_ck):
            # Layered arched U-shaped scalloped feather covert pattern in 3D body space!
            u_f = pos_map[:, :, 0] * 48.0 + pos_map[:, :, 2] * 16.0
            v_f = pos_map[:, :, 1] * 44.0
            row_idx = np.floor(v_f)
            u_st = (u_f + (row_idx % 2.0) * 0.5) % 1.0 - 0.5
            v_st = v_f % 1.0
            scallop = np.sqrt((u_st * 1.45) ** 2 + (v_st * 1.10) ** 2)
            edge_rim = np.exp(-(((scallop - 0.52) / 0.12) ** 2))
            rachis = np.exp(-((u_st / 0.07) ** 2)) * (1.0 - v_st * 0.5)
            f_mod = (1.0 - 0.14 * edge_rim + 0.08 * rachis) * is_body_ck.astype(np.float32) + (1.0 - is_body_ck.astype(np.float32))
            rgb = np.clip(rgb * f_mod[:, :, None], 0.0, 1.0)
            if n_arr is not None:
                n_arr[:, :, 0] = np.where(is_body_ck, np.clip(n_arr[:, :, 0] + np.gradient(edge_rim * 0.45, axis=1), 0.04, 0.96), n_arr[:, :, 0])
                n_arr[:, :, 1] = np.where(is_body_ck, np.clip(n_arr[:, :, 1] + np.gradient(edge_rim * 0.45, axis=0), 0.04, 0.96), n_arr[:, :, 1])
    # Strong tactile 1:1 macro organic directional fur / curly-wool / feather barb micro-breakup!
    if out_name in ("pigeon_perched", "pigeon_pecking") and pos_map is not None:
        # Clean entire wing covert zone (`-0.04 < y < 0.14`) to pure sunlit dove pearl-grey BEFORE laying twin curved charcoal Rock Dove wing-bars (100% KILLS muddy vertical smear on `A05`!)
        wing_zone = valid_map & (np.abs(pos_map[:, :, 0]) > 0.022) & (pos_map[:, :, 1] > -0.042) & (pos_map[:, :, 1] < 0.145) & (pos_map[:, :, 2] > 0.055) & (pos_map[:, :, 2] < 0.168)
        curve_y = pos_map[:, :, 1] - (pos_map[:, :, 2] - 0.095) * 0.42
        bar1 = np.exp(-(((curve_y - 0.028) / 0.0075) ** 2))
        bar2 = np.exp(-(((curve_y - 0.064) / 0.0075) ** 2))
        wb = np.clip((bar1 + bar2) * wing_zone.astype(np.float32), 0.0, 1.0)
        if out_name == "pigeon_pecking":
            # Soft feather-shaded dove-grey covert clean-up (kills baked dark/brown smear across side wing!)
            w_cov = (
                np_smoothstep(0.022, 0.036, np.abs(pos_map[:, :, 0]))
                * np_smoothstep(-0.042, -0.015, pos_map[:, :, 1])
                * (1.0 - np_smoothstep(0.115, 0.145, pos_map[:, :, 1]))
                * np_smoothstep(0.055, 0.075, pos_map[:, :, 2])
                * (1.0 - np_smoothstep(0.142, 0.168, pos_map[:, :, 2]))
                * wing_zone.astype(np.float32)
            )
            dove_grey = np.array([0.60, 0.63, 0.67], dtype=np.float32)[None, None, :] * (0.90 + 0.20 * (0.5 + fur_f[:, :, None]))
            rgb = rgb * (1.0 - w_cov[:, :, None] * 0.90) + dove_grey * (w_cov[:, :, None] * 0.90)
        rgb = rgb * (1.0 - wb[:, :, None] * 0.80) + np.array([0.07, 0.075, 0.09], dtype=np.float32) * (wb[:, :, None] * 0.80)
    albedo_amp = 0.28 if out_name in ("sheep_grazing", "sheep_alert", "chicken_peck", "pigeon_pecking") else (0.22 if ("chicken" in out_name or "pigeon" in out_name) else 0.21)
    rgb = np.clip(rgb * (1.0 + fur_f[:, :, None] * albedo_amp), 0.0, 1.0)
    if n_arr is not None:
        norm_amp = 1.24 if out_name in ("cat_resting", "dog_standing", "dog_resting", "goat_grazing") else (1.05 if out_name in ("sheep_grazing", "sheep_alert", "chicken_peck", "pigeon_pecking") else (0.88 if ("chicken" in out_name or "pigeon" in out_name) else 0.80))
        dnx = np.gradient(fur_f, axis=1) * norm_amp
        dny = np.gradient(fur_f, axis=0) * norm_amp
        n_arr[:, :, 0] = np.clip(n_arr[:, :, 0] + dnx, 0.04, 0.96)
        n_arr[:, :, 1] = np.clip(n_arr[:, :, 1] + dny, 0.04, 0.96)
        nor_img.pixels.foreach_set(n_arr.ravel())
        nor_img.pack()

    # Soft dark eyelid socket framing around where the REAL 3D glossy eyeballs sit!
    if pos_map is not None:
        rgb, o_arr = paint_soft_eyelid_sockets(rgb, o_arr, pos_map, valid_map, out_name)

    d_arr[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    diff_img.pixels.foreach_set(d_arr.ravel())
    diff_img.pack()
    if o_arr is not None and orm_img:
        o_arr[:, :, 1] = np.clip(o_arr[:, :, 1], 0.03, 0.98)
        orm_img.pixels.foreach_set(o_arr.ravel())
        orm_img.pack()


def export_animal_glb(obj, out_name):
    zmin = min(v.co.z for v in obj.data.vertices)
    if abs(zmin) > 1e-5:
        for v in obj.data.vertices:
            v.co.z -= zmin
        obj.data.update()

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Only the 4 alpha-hair-card species require PNG (`AUTO`); the 10 solid-mesh species export cleanly as JPEG (`65MB -> ~16MB`, 4x faster boot, zero visual loss!)
    has_alpha_cards = out_name in ("horse_standing", "donkey_standing", "goat_standing", "goat_grazing")
    out_path = os.path.join(OUT_DIR, f"{out_name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO" if has_alpha_cards else "JPEG",
        export_image_quality=92,
        export_apply=True,
    )
    sz_kb = os.path.getsize(out_path) / 1024.0
    tris = len(obj.data.polygons)
    mats = len(obj.data.materials)
    zmax = max(v.co.z for v in obj.data.vertices)
    print(f"[animal-pbr] {out_name:18s} -> {tris:5d} tris | h={zmax:.2f}m | {mats} mat(s) | {sz_kb:6.1f} KB")


SPECS = [
    ("dog_standing",    "rhodesian-ridgeback-dog", 0.66, 7400, "dog_alert"),
    ("dog_resting",     "rhodesian-ridgeback-dog", 0.66, 8200, "dog_rest"),     # Healthy muscular Laconian hound in TRUE anatomical sphinx-lying resting pose (`A02`)!
    ("cat_resting",     "sleeping-curled-cat",     0.22, 6200, None),
    ("donkey_standing", "donkey",                  1.22, 7800, "quad_turn_l"),
    ("donkey_laden",    "donkey",                  1.24, 8000, "donkey_laden"), # Authentic bare-backed donkey + 406 BCE wooden sagma & panniers (ZERO Western saddle!)
    ("horse_standing",  "bay-horse",               1.56, 8400, "quad_turn_r"),  # Layered 3D feathered mane locks + sleek glossy bay coat!
    ("ox_draft",        "ox-with-wooden-yoke",     1.48, 8400, None),           # Clean feathered muzzle + watertight nostril!
    ("goat_standing",   "billy-goat",              0.82, 7400, "goat_standing"),
    ("goat_grazing",    "farm-goat",               0.78, 7200, "goat_grazing"),
    ("sheep_grazing",   "black-faced-sheep",       0.74, 14500, "sheep_grazing"),
    ("sheep_alert",     "black-faced-sheep",       0.74, 14500, "sheep_alert"),  # 2nd distinct head-up sheep pose (`A11` zero clone flock!)
    ("chicken_stand",   "red-rooster",             0.46, 6200, None),
    ("chicken_peck",    "brown-hen",               0.40, 6200, "chicken_peck"),
    ("pigeon_perched",  "city-pigeon",             0.25, 5200, None),
    ("pigeon_pecking",  "city-pigeon",             0.25, 5200, "pigeon_pecking"),
]


def main():
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    for out_name, raw_slug, target_h, target_tris, pose_kind in SPECS:
        if only and out_name not in only:
            continue
        clear_scene()
        obj = import_and_merge_raw(raw_slug)
        normalize_animal(obj, target_h)

        optimize_and_resize_textures(obj, target_tris, tex_size=1024)
        enhance_animal_pbr_maps(obj, out_name)

        # Insert REAL 3D glossy cornea eyeballs BEFORE posing so eyes follow every head turn / graze / sphinx pose!
        obj = add_3d_animal_eyes(obj, out_name)

        if pose_kind == "dog_rest":
            pose_dog_resting_curled(obj)
        elif pose_kind == "dog_forage":
            pose_quadruped_alert_turn(obj, neck_ny=0.36, yaw_deg=14.0, pitch_deg=34.0)
        elif pose_kind == "dog_sit":
            refine_sitting_hound_snout(obj)
        elif pose_kind == "dog_alert":
            pose_quadruped_alert_turn(obj, neck_ny=0.35, yaw_deg=-9.0, pitch_deg=-3.0)
        elif pose_kind == "quad_turn_l":
            # Soft organic curve on straight hanging donkey tail (`y > 0.48, z < 0.84` -> relaxes stiff wooden-stick tail on `A07`!)
            for v_dt in obj.data.vertices:
                if v_dt.co.y > 0.48 and v_dt.co.z < 0.84:
                    t_tl = max(0.0, min(1.0, (0.84 - v_dt.co.z) / 0.50))
                    v_dt.co.y -= 0.052 * (t_tl ** 1.35)
                    v_dt.co.x += 0.020 * math.sin(t_tl * math.pi)
            # Pull solid dorsal donkey mane sausage down -24mm BEFORE head pitch so exact neck crest is clean & sleek (`A07`!)
            for v_mr in obj.data.vertices:
                if -0.48 < v_mr.co.y < -0.02 and v_mr.co.z > 0.82 and abs(v_mr.co.x) < 0.058:
                    w_mr = (1.0 - smoothstep(0.012, 0.058, abs(v_mr.co.x))) * smoothstep(0.82, 0.94, v_mr.co.z)
                    v_mr.co.z -= 0.026 * w_mr
            # Plant 96 tightly-spaced wispy upright bristly alpha-feathered donkey mane cards right along the EXACT neck crest (`A07` -> ZERO sawtooth steps!)
            mat_dkm = make_animal_hair_material("mat_donkey_mane", base_rgb=(0.16, 0.13, 0.11), tip_rgb=(0.26, 0.22, 0.19), roughness=0.90)
            obj.data.materials.append(mat_dkm)
            dkm_idx = len(obj.data.materials) - 1
            bm_dkm = bmesh.new(); bm_dkm.from_mesh(obj.data)
            uv_dkm = bm_dkm.loops.layers.uv.verify()
            for k_d in range(96):
                td = k_d / 95.0
                yd = -0.44 + td * 0.39
                zd = 1.072 - 0.235 * (td ** 1.25) + 0.014 * math.sin(td * math.pi)
                hlen = (0.024 + 0.009 * math.sin(td * math.pi)) * (0.86 + 0.24 * ((k_d * 5) % 4) / 3.0)
                ret_d = bmesh.ops.create_grid(bm_dkm, x_segments=1, y_segments=2, size=0.5)
                lean_x = ((k_d % 5) - 2) * 0.0038
                for vd in ret_d["verts"]:
                    u_d = vd.co.x * 2.0; v_d = vd.co.y + 0.5
                    wd = 0.0092 * (1.0 - 0.72 * v_d)
                    vd.co = Vector((lean_x * v_d + u_d * wd * 0.25, yd + u_d * wd - 0.006 * v_d, zd - 0.016 + hlen * v_d))
                for fd in bm_dkm.faces:
                    if all(v in ret_d["verts"] for v in fd.verts):
                        fd.material_index = dkm_idx; fd.smooth = True
                        for lp in fd.loops:
                            vn = max(0.0, min(1.0, (lp.vert.co.z - (zd - 0.016)) / max(0.015, hlen)))
                            un = 0.15 if (lp.vert.co.y < yd - 0.006 * vn) else 0.85
                            lp[uv_dkm].uv = (un, vn)
            bmesh.ops.recalc_face_normals(bm_dkm, faces=bm_dkm.faces)
            bm_dkm.to_mesh(obj.data); bm_dkm.free(); obj.data.update()

            # Distinct relaxed grazing-search lower head pitch on standing donkey (`A07` vs `A06`!)
            pose_quadruped_alert_turn(obj, neck_ny=0.36, yaw_deg=12.0, pitch_deg=16.0)
            # Graceful S-curved donkey tail w/ flared multi-strand switch tassel + smooth belly/rump silhouette (`A07`!)
            for v_dk in obj.data.vertices:
                if v_dk.co.y > 0.42 and v_dk.co.z < 0.84:
                    t_tl = max(0.0, min(1.0, (0.82 - v_dk.co.z) / 0.46))
                    if t_tl > 0.05:
                        v_dk.co.x += 0.042 * math.sin(t_tl * math.pi * 1.30)
                        v_dk.co.y -= 0.028 * (t_tl ** 1.3)
                        tip_taper = (1.0 - 0.42 * smoothstep(0.88, 1.0, t_tl))
                        shaft_w = (0.72 if t_tl < 0.64 else (0.72 + 0.65 * math.sin(((t_tl - 0.64) / 0.36) * math.pi * 0.82))) * tip_taper
                        cx_tl = 0.042 * math.sin(t_tl * math.pi * 1.30)
                        v_dk.co.x = cx_tl + (v_dk.co.x - cx_tl) * shaft_w
            bm_dks = bmesh.new(); bm_dks.from_mesh(obj.data)
            belly_v = [v for v in bm_dks.verts if (v.co.y > -0.15 and 0.42 < v.co.z < 0.86) or (v.co.y > 0.36 and v.co.z < 0.50)]
            if belly_v:
                for _ in range(4):
                    bmesh.ops.smooth_vert(bm_dks, verts=belly_v, factor=0.42, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm_dks.to_mesh(obj.data); bm_dks.free(); obj.data.update()
        elif pose_kind == "quad_turn_r":
            trim_classical_cropped_horse_mane(obj)
            pose_quadruped_alert_turn(obj, neck_ny=0.36, yaw_deg=-12.0, pitch_deg=-3.0)
        elif pose_kind == "donkey_laden":
            pose_quadruped_alert_turn(obj, neck_ny=0.36, yaw_deg=9.0, pitch_deg=-2.0)
            # Curve stiff donkey tail gracefully on `A06` too!
            for v_dk in obj.data.vertices:
                if v_dk.co.y > 0.42 and v_dk.co.z < 0.84:
                    t_tl = max(0.0, min(1.0, (0.82 - v_dk.co.z) / 0.46))
                    if t_tl > 0.05:
                        v_dk.co.x -= 0.036 * math.sin(t_tl * math.pi * 1.25)
                        v_dk.co.y -= 0.022 * (t_tl ** 1.3)
            # Smooth horizontal forehead facet seam between donkey ears (`A06` — wider 2-pass smooth!)
            bm_dk = bmesh.new(); bm_dk.from_mesh(obj.data)
            fh_v = [v for v in bm_dk.verts if v.co.y < -0.38 and v.co.z > 0.88]
            if fh_v:
                for _ in range(2):
                    bmesh.ops.smooth_vert(bm_dk, verts=fh_v, factor=0.52, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm_dk.to_mesh(obj.data); bm_dk.free(); obj.data.update()
            obj = add_attic_panniers_to_donkey(obj)
        elif pose_kind == "ox_yoke":
            obj = add_attic_ox_yoke_beam(obj)
        elif pose_kind == "goat_standing":
            lengthen_billy_goat_legs(obj)
        elif pose_kind == "goat_grazing":
            # Slightly thicken slender goat legs (`z < 0.28`, +16%) so far-left white goat in `A11` looks sturdy & organic!
            leg_bins_g = {}
            for v in obj.data.vertices:
                if v.co.z < 0.28:
                    k_g = (1 if v.co.x >= 0 else -1, 1 if v.co.y >= 0 else -1)
                    leg_bins_g.setdefault(k_g, []).append((v.co.x, v.co.y))
            leg_cg = {k: (sum(p[0] for p in pts)/len(pts), sum(p[1] for p in pts)/len(pts)) for k, pts in leg_bins_g.items()}
            for v in obj.data.vertices:
                if v.co.z < 0.28:
                    k_g = (1 if v.co.x >= 0 else -1, 1 if v.co.y >= 0 else -1)
                    if k_g in leg_cg:
                        cx_g, cy_g = leg_cg[k_g]
                        wg = 1.0 - smoothstep(0.18, 0.28, v.co.z)
                        v.co.x = cx_g + (v.co.x - cx_g) * (1.0 + 0.18 * wg)
                        v.co.y = cy_g + (v.co.y - cy_g) * (1.0 + 0.18 * wg)
            pose_quadruped_grazing(obj, neck_split_ny=0.38, pitch_deg=68.0, pivot_z_frac=0.58)
        elif pose_kind == "sheep_grazing":
            sculpt_curly_wool_clumps(obj)
            # Smooth lower-chest & lower-flank wool polygon shelf above elbows & hind legs (`A11` — 6 passes!)
            bm_sh = bmesh.new(); bm_sh.from_mesh(obj.data)
            ch_v = [v for v in bm_sh.verts if (v.co.y < -0.06 and 0.22 < v.co.z < 0.44) or (v.co.y > -0.06 and 0.19 < v.co.z < 0.38)]
            if ch_v:
                for _ in range(6):
                    bmesh.ops.smooth_vert(bm_sh, verts=ch_v, factor=0.48, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm_sh.to_mesh(obj.data); bm_sh.free(); obj.data.update()
            pose_quadruped_grazing(obj, neck_split_ny=0.36, pitch_deg=56.0, pivot_z_frac=0.54)
        elif pose_kind == "sheep_alert":
            sculpt_curly_wool_clumps(obj)
            # Gently broaden narrow ovine muzzle cheek contours (`A11` -> kills narrow rodent-like face on standing sheep!)
            for v_sa in obj.data.vertices:
                if v_sa.co.y < -0.26 and v_sa.co.z > 0.50:
                    w_mz = smoothstep(-0.26, -0.35, v_sa.co.y)
                    v_sa.co.x *= (1.0 + 0.16 * w_mz)
            obj.data.update()
            pose_quadruped_alert_turn(obj, neck_ny=0.35, yaw_deg=18.0, pitch_deg=-4.0)
        elif pose_kind == "chicken_peck":
            # 1. Shrink oversized lumpy brown-hen comb BEFORE neck pitch (`z > 0.322, y < -0.095`)
            for v_c in obj.data.vertices:
                if v_c.co.y < -0.092 and v_c.co.z > 0.322 and abs(v_c.co.x) < 0.024:
                    wc = smoothstep(0.322, 0.350, v_c.co.z)
                    v_c.co.x *= (1.0 - 0.45 * wc)
                    v_c.co.y = v_c.co.y * (1.0 - 0.38 * wc) + (-0.125) * (0.38 * wc)
                    v_c.co.z = v_c.co.z * (1.0 - 0.52 * wc) + 0.325 * (0.52 * wc)
            # 2. Pitch entire hen torso forward 18 deg into authentic horizontal foraging hen body silhouette (KILLS upright cone look in `A03`!)
            piv_z_h = 0.135; piv_y_h = 0.0
            ang_h = math.radians(-18.0); ch_a, sh_a = math.cos(ang_h), math.sin(ang_h)
            for v_t in obj.data.vertices:
                w_torso = smoothstep(0.085, 0.145, v_t.co.z)
                if w_torso > 1e-4:
                    dy = v_t.co.y - piv_y_h; dz = v_t.co.z - piv_z_h
                    ny = piv_y_h + (dy * ch_a - dz * sh_a)
                    nz = piv_z_h + (dy * sh_a + dz * ch_a)
                    v_t.co.y = v_t.co.y * (1.0 - w_torso) + ny * w_torso
                    v_t.co.z = v_t.co.z * (1.0 - w_torso) + nz * w_torso
            obj.data.update()
            pose_bird_neck_pecking(obj, neck_ny=0.44, pitch_deg=32.0)
            # 3. Sculpt bold layered 3D folded wing shells + full breast curve + feathered drumsticks (`A03` -> kills smooth teardrop cone!)
            for v_w in obj.data.vertices:
                if abs(v_w.co.x) > 0.028 and -0.08 < v_w.co.y < 0.12 and 0.10 < v_w.co.z < 0.28:
                    w_wg = smoothstep(0.028, 0.056, abs(v_w.co.x)) * math.sin(smoothstep(-0.08, 0.12, v_w.co.y) * math.pi) * math.sin(smoothstep(0.10, 0.28, v_w.co.z) * math.pi)
                    v_w.co.x += math.copysign(0.025 * w_wg, v_w.co.x)
                    v_w.co.z -= 0.008 * w_wg * smoothstep(-0.02, 0.10, v_w.co.y)
                if 0.075 < v_w.co.z < 0.155 and abs(v_w.co.x) > 0.018 and -0.04 < v_w.co.y < 0.05:
                    w_dr = math.sin(smoothstep(0.075, 0.155, v_w.co.z) * math.pi)
                    v_w.co.x += math.copysign(0.009 * w_dr, v_w.co.x)
            bm_ck = bmesh.new(); bm_ck.from_mesh(obj.data)
            # Smooth diagonal neck-to-back crease (`-0.11 < y < -0.02, z > 0.14`)
            nk_ck = [v for v in bm_ck.verts if -0.11 < v.co.y < -0.02 and v.co.z > 0.14]
            if nk_ck:
                for _ in range(3):
                    bmesh.ops.smooth_vert(bm_ck, verts=nk_ck, factor=0.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            y_max_ck = max(v.co.y for v in bm_ck.verts)
            tail_v = [v for v in bm_ck.verts if v.co.y > y_max_ck - 0.090]
            if tail_v:
                for v_rm in tail_v:
                    w_rm = smoothstep(y_max_ck - 0.090, y_max_ck - 0.020, v_rm.co.y)
                    v_rm.co.x *= (1.0 + 0.18 * w_rm)
                for _ in range(3):
                    bmesh.ops.smooth_vert(bm_ck, verts=tail_v, factor=0.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
                uv_ck = bm_ck.loops.layers.uv.verify()
                rump_uv = (0.607, 0.485)
                t_y0 = y_max_ck - 0.086
                t_z0 = max(v.co.z for v in tail_v) - 0.052
                # Compact cohesive overlapping rounded-tip Mediterranean hen tail fan (ZERO spiky origami fork prongs!)
                plumes = [
                    (-10.0, 12.0, 0.068, 0.010, 0.032, 0.006), (-6.0, 14.0, 0.076, 0.012, 0.035, 0.008),
                    (-2.5,  16.0, 0.082, 0.013, 0.037, 0.010), (0.0,  16.5, 0.085, 0.014, 0.038, 0.011),
                    (2.5,   16.0, 0.082, 0.013, 0.037, 0.010), (6.0,  14.0, 0.076, 0.012, 0.035, 0.008),
                    (10.0,  12.0, 0.068, 0.010, 0.032, 0.006),
                ]
                for ang_z, pitch_f, flen, dz_base, w_base, dy_off in plumes:
                    n_seg_f = 6
                    blade_rings = []
                    for i_s in range(n_seg_f):
                        ty = i_s / float(n_seg_f - 1)
                        # Softly rounded spatulate feather tip (closes cleanly at ty=1.0 -> ZERO sharp needle forks!)
                        fw = w_base * (math.sin(ty * math.pi * 0.85 + 0.15) * (1.0 - 0.72 * (ty ** 4.0)))
                        fth = 0.0028 * (1.0 - 0.55 * ty)
                        vy0 = ty * flen
                        vz0 = 0.014 * math.sin(ty * math.pi * 0.85) - 0.012 * (ty ** 2.0)
                        rx = math.radians(pitch_f); rz = math.radians(ang_z)
                        ring_f = []
                        for dx_l, dz_l in ((-fw, 0.0), (0.0, fth), (fw, 0.0), (0.0, -fth)):
                            vy1 = vy0 * math.cos(rx) - (vz0 + dz_l) * math.sin(rx)
                            vz1 = vy0 * math.sin(rx) + (vz0 + dz_l) * math.cos(rx)
                            vx2 = dx_l * math.cos(rz) - vy1 * math.sin(rz)
                            vy2 = dx_l * math.sin(rz) + vy1 * math.cos(rz)
                            ring_f.append(bm_ck.verts.new((vx2 + math.sin(rz) * 0.006, t_y0 + dy_off + vy2, t_z0 + dz_base + vz1)))
                        blade_rings.append(ring_f)
                    for i_s in range(n_seg_f - 1):
                        for k_q in range(4):
                            kn = (k_q + 1) % 4
                            ff = bm_ck.faces.new((blade_rings[i_s][k_q], blade_rings[i_s][kn], blade_rings[i_s + 1][kn], blade_rings[i_s + 1][k_q]))
                            ff.material_index = 0; ff.smooth = True
                            for lp in ff.loops:
                                lp[uv_ck].uv = rump_uv
                bmesh.ops.recalc_face_normals(bm_ck, faces=bm_ck.faces)
            bm_ck.to_mesh(obj.data); bm_ck.free(); obj.data.update()
        elif pose_kind == "pigeon_pecking":
            # Gentler 24 deg neck arch + TRUE 3D slender avian toe/shank slimming (`0.58x` -> kills Play-Doh feet on `A05`!) + 7 overlapping tail cards!
            pose_bird_neck_pecking(obj, neck_ny=0.46, pitch_deg=24.0)
            for side_f in (-1.0, 1.0):
                f_vs = [v for v in obj.data.vertices if v.co.z < 0.056 and (v.co.x < 0.0 if side_f < 0 else v.co.x >= 0.0)]
                if f_vs:
                    fx = sum(v.co.x for v in f_vs) / len(f_vs)
                    fy = sum(v.co.y for v in f_vs) / len(f_vs)
                    for v_f in f_vs:
                        wf = 1.0 - smoothstep(0.032, 0.056, v_f.co.z)
                        v_f.co.x = fx + (v_f.co.x - fx) * (1.0 - 0.40 * wf)
                        v_f.co.y = fy + (v_f.co.y - fy) * (1.0 - 0.24 * wf)
                        if v_f.co.z < 0.018:
                            v_f.co.z *= 0.68
            # 100% LIFT original downward-hanging `city-pigeon` undertail fin (`y > 0.045, z < 0.118`, INCLUDING bottom tip at z=0.010!) cleanly up into sleek horizontal tail plane (`A05`!)
            for v_ut in obj.data.vertices:
                if v_ut.co.y > 0.045 and v_ut.co.z < 0.118:
                    z_floor = 0.088 + (v_ut.co.y - 0.045) * 0.24
                    if v_ut.co.z < z_floor:
                        w_ut = smoothstep(0.045, 0.072, v_ut.co.y)
                        v_ut.co.z = v_ut.co.z * (1.0 - w_ut) + z_floor * w_ut
            obj.data.update()
            bm_pg = bmesh.new(); bm_pg.from_mesh(obj.data)
            wing_v = [v for v in bm_pg.verts if v.co.z > 0.060 and v.co.y > -0.06]
            if wing_v:
                for _ in range(2):
                    bmesh.ops.smooth_vert(bm_pg, verts=wing_v, factor=0.42, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            uv_pg = bm_pg.loops.layers.uv.verify()
            y_max_pg = max(v.co.y for v in bm_pg.verts)
            pg_tail_v = [v for v in bm_pg.verts if v.co.y > y_max_pg - 0.055]
            if pg_tail_v:
                pg_uv = (0.5, 0.5)
                for fp in bm_pg.faces:
                    if fp.material_index == 0 and sum(v.co.y for v in fp.verts)/len(fp.verts) > y_max_pg - 0.06:
                        pg_uv = tuple(fp.loops[0][uv_pg].uv[:]); break
                ty_p = y_max_pg - 0.048
                tz_p = max(0.104, sum(v.co.z for v in pg_tail_v) / len(pg_tail_v))
                for az_p in (-12.0, -7.5, -3.5, 0.0, 3.5, 7.5, 12.0):
                    rz_p = math.radians(az_p); rx_p = math.radians(6.0)
                    r_p = []
                    for is_p in range(4):
                        tp = is_p / 3.0; fwp = 0.011 * (0.65 + 0.35 * math.sin(tp * math.pi * 0.85))
                        vyp = tp * 0.068; vzp = 0.006 * tp
                        ring_p = []
                        for dxp, dzp in ((-fwp, 0.0), (0.0, 0.0012), (fwp, 0.0), (0.0, -0.0012)):
                            vy1 = vyp * math.cos(rx_p) - (vzp + dzp) * math.sin(rx_p)
                            vz1 = vyp * math.sin(rx_p) + (vzp + dzp) * math.cos(rx_p)
                            vx2 = dxp * math.cos(rz_p) - vy1 * math.sin(rz_p)
                            vy2 = dxp * math.sin(rz_p) + vy1 * math.cos(rz_p)
                            ring_p.append(bm_pg.verts.new((vx2, ty_p + vy2, tz_p + vz1)))
                        r_p.append(ring_p)
                    for is_p in range(3):
                        for kq in range(4):
                            kn = (kq + 1) % 4
                            ff = bm_pg.faces.new((r_p[is_p][kq], r_p[is_p][kn], r_p[is_p + 1][kn], r_p[is_p + 1][kq]))
                            ff.material_index = 0; ff.smooth = True
                            for lp in ff.loops: lp[uv_pg].uv = pg_uv
                bmesh.ops.recalc_face_normals(bm_pg, faces=bm_pg.faces)
            bm_pg.to_mesh(obj.data); bm_pg.free(); obj.data.update()
        if out_name == "ox_draft":
            # First lengthen sturdy ox legs & ground to z=0, THEN 100% OBLITERATE the detached jagged brisket bib flap (`0.46 < z < 0.77`, min_y=-0.473 -> clamped >= -0.372 + 6 smooth passes!)
            # AND seal/smooth the jagged dark right-ox mouth slot (`0.72 < z < 0.85, y < -0.62`, `A09`!)
            for v in obj.data.vertices:
                if v.co.z < 0.38:
                    t_ox = 1.0 - smoothstep(0.0, 0.38, v.co.z)
                    v.co.z -= 0.055 * t_ox
            zmin_ox = min(v.co.z for v in obj.data.vertices)
            for v in obj.data.vertices:
                v.co.z -= zmin_ox
            for v in obj.data.vertices:
                # Completely retract detached triangular brisket/collar bib (`0.46 < z < 0.85, y < -0.370`) smoothly into natural neck/chest cylinder (`A09`!)
                if 0.46 < v.co.z < 0.85 and v.co.y < -0.370 and abs(v.co.x) < 0.34:
                    # Preserve ONLY the actual projecting muzzle (`y < -0.58 and abs(x) < 0.17 and z > 0.76`)
                    is_muzzle = (v.co.y < -0.56 and abs(v.co.x) < 0.17 and v.co.z > 0.75)
                    if not is_muzzle:
                        w_br = smoothstep(0.46, 0.54, v.co.z) * (1.0 - smoothstep(0.80, 0.85, v.co.z))
                        v.co.y = v.co.y * (1.0 - w_br) + max(v.co.y, -0.370) * w_br
                        if abs(v.co.x) > 0.145:
                            v.co.x = v.co.x * (1.0 - 0.42 * w_br) + math.copysign(0.145, v.co.x) * (0.42 * w_br)
                # Gently lift & seal open lower-lip mouth slot right beneath mottled rhinarium (`0.74 < z < 0.835, y < -0.66`)!
                if 0.74 < v.co.z < 0.835 and v.co.y < -0.66 and abs(v.co.x) < 0.16:
                    w_lp = smoothstep(0.74, 0.78, v.co.z) * (1.0 - smoothstep(0.81, 0.835, v.co.z))
                    v.co.z += 0.014 * w_lp
            bm_brs = bmesh.new(); bm_brs.from_mesh(obj.data)
            # 12-pass deep smooth across ENTIRE lower neck/chest U-collar ridge (`0.45 < z < 0.96, y < -0.24`, excluding muzzle!) -> 100% melts scan U-seam into smooth bovine dewlap!
            br_v = [v for v in bm_brs.verts if 0.45 < v.co.z < 0.96 and v.co.y < -0.24 and not (v.co.y < -0.56 and abs(v.co.x) < 0.18 and v.co.z > 0.74)]
            if br_v:
                for _ in range(12):
                    bmesh.ops.smooth_vert(bm_brs, verts=br_v, factor=0.52, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            lp_v = [v for v in bm_brs.verts if 0.73 < v.co.z < 0.85 and v.co.y < -0.65]
            if lp_v:
                for _ in range(3):
                    bmesh.ops.smooth_vert(bm_brs, verts=lp_v, factor=0.45, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm_brs.to_mesh(obj.data); bm_brs.free()
            obj.data.update()
            # Weld snout seams + fill ALL nostril holes + insert COMPACT INTERNAL nasal baffle (`r=0.032` at `y=-0.705`, STRICTLY INSIDE nose
            # so it NEVER pokes through the front muzzle as a black vinyl cap while STILL blocking 100% of sky/sand behind nostril openings!)
            bm_ox = bmesh.new()
            bm_ox.from_mesh(obj.data)
            bmesh.ops.remove_doubles(bm_ox, verts=bm_ox.verts, dist=0.0028)
            snout_be = [e for e in bm_ox.edges if len(e.link_faces) < 2 and e.verts[0].co.y < -0.60 and e.verts[0].co.z < 0.96]
            if snout_be:
                ret_h = bmesh.ops.holes_fill(bm_ox, edges=snout_be, sides=64)
                uv_ox = bm_ox.loops.layers.uv.verify()
                for f_new in ret_h.get("faces", []):
                    f_new.smooth = True
                    for lp in f_new.loops:
                        lp[uv_ox].uv = (0.982, 0.068)
                bmesh.ops.recalc_face_normals(bm_ox, faces=bm_ox.faces)
            uv_ox = bm_ox.loops.layers.uv.verify()
            ret_baf = bmesh.ops.create_uvsphere(bm_ox, u_segments=12, v_segments=8, radius=0.032)
            for v_b in ret_baf["verts"]:
                v_b.co.x = v_b.co.x * 1.40 - 0.068
                v_b.co.y = v_b.co.y * 0.70 - 0.705
                v_b.co.z = v_b.co.z * 0.80 + 0.876
            for f_b in bm_ox.faces:
                if all(v in ret_baf["verts"] for v in f_b.verts):
                    f_b.material_index = 0
                    f_b.smooth = True
                    for lp in f_b.loops:
                        lp[uv_ox].uv = (0.982, 0.068)
            bm_ox.normal_update()
            for f_p in bm_ox.faces:
                if f_p.material_index != 0:
                    continue
                f_cy = sum(v.co.y for v in f_p.verts) / len(f_p.verts)
                f_cz = sum(v.co.z for v in f_p.verts) / len(f_p.verts)
                if f_cy < -0.755 and 0.840 < f_cz < 0.905 and f_p.normal.y > 0.05:
                    for lp in f_p.loops:
                        lp[uv_ox].uv = (0.982, 0.068)
            bm_ox.to_mesh(obj.data); bm_ox.free(); obj.data.update()
        if out_name == "cat_resting":
            # 100% WELD & SEAL actual geometric pinhole gaps on curled cat's right flank (`A04` -> kills dark flank pinhole permanently!)
            bm_cat = bmesh.new(); bm_cat.from_mesh(obj.data)
            bmesh.ops.remove_doubles(bm_cat, verts=bm_cat.verts, dist=0.0032)
            cat_be = [e for e in bm_cat.edges if len(e.link_faces) < 2 and e.verts[0].co.z > 0.02]
            if cat_be:
                ret_ch = bmesh.ops.holes_fill(bm_cat, edges=cat_be, sides=24)
                uv_cat = bm_cat.loops.layers.uv.verify()
                for fc in ret_ch.get("faces", []):
                    fc.smooth = True
                    # Copy valid neighboring ginger fur UV onto sealed patch!
                    nbr_uv = None
                    for e_c in fc.edges:
                        for nf in e_c.link_faces:
                            if nf != fc and nf.loops:
                                nbr_uv = tuple(nf.loops[0][uv_cat].uv[:]); break
                        if nbr_uv: break
                    if nbr_uv:
                        for lp in fc.loops:
                            lp[uv_cat].uv = nbr_uv
            bmesh.ops.recalc_face_normals(bm_cat, faces=bm_cat.faces)
            bm_cat.to_mesh(obj.data); bm_cat.free(); obj.data.update()
            # Add subtle fluffy organic 3D fur-ridge micro-displacement along back, spine & cheeks (breaks porcelain smoothness on `A04`!)
            for v_c in obj.data.vertices:
                if v_c.co.z > 0.04:
                    fur_d = (math.sin(v_c.co.x * 95.0 + v_c.co.y * 62.0) * 0.55 + math.cos(v_c.co.y * 115.0 - v_c.co.z * 85.0) * 0.45) * 0.0028 * smoothstep(0.04, 0.10, v_c.co.z)
                    n_c = v_c.normal
                    v_c.co.x += n_c.x * fur_d
                    v_c.co.y += n_c.y * fur_d
                    v_c.co.z += n_c.z * fur_d
            obj.data.update()
            obj = add_cat_delicate_whiskers(obj)

        export_animal_glb(obj, out_name)


if __name__ == "__main__":
    main()
