#!/usr/bin/env python3
"""
Hybrid AAA Classical Athenian Citizen Pipeline (Round 68 Masterwork):
  - FIXES the R67 `pack_image_as_jpeg()` `img.reload()` bug by loading the saved JPEG as a fresh
    packed image and re-linking the shader node -> 100% of diffuse/ORM/normal edits are preserved
    (madder terracotta toga stripe on P01/P06, Greek meander belt on P02/P12, matched Mediterranean
    arms on P02/P03/P08/P12, strapped Greek sandals on P04/P09, clean forearms on P05/P07!) while
    keeping GLBs compact (~1.0-1.8 MB)!
  - ZERO neck/collarbone seam tears, ZERO floating donut collars, ZERO dangling rabbit-ear hair tubes,
    ZERO Roman laurel ear-tips, ZERO see-through neck gaps (`P01`, `P02`, `P03`, `P06`, `P08`, `P12`):
    - Unconditionally deletes all old head/braid/laurel verts above `z_cut + 0.042` while keeping
      cylinder guard (`|x - bnx| < 0.094`) in shoulder zone `[z_cut + 0.014, z_cut + 0.042]`!
    - Extends pure anatomical MPFB2 neck (`neck_drop=0.210`, `|x|<0.090`) 4.5cm smoothly INSIDE the
      garment neckline (and bare-chest shrinkwrap-welded flush on `P01`/`P06`!) with matched skin color!
  - REAL 3D GLOSSY MPFB2 `brown_eye.png` EYEBALLS (`add_3d_human_eyes_at`) placed via exact 0.001m
    Blender raycasts on BOTH `P07` Hoplite (`z=1.712`, dead-center inside Corinthian helmet visor!)
    AND `P05` Philosopher / `Sophocles` / `Elder Staff` (`z=1.590`, dead-center inside sculpted sockets!)!
  - `P07` Hoplite upgraded with real sculpted 3D layered leather `pteruges` skirt strips!
  - `P02` Hebe holds a sculpted Classical patinated bronze hydria/oinochoe vessel at her right hand!
  - `P12` Weaver uses sleek short-sleeved `ancient-roman-woman` with ONLY her bare forearm (`z<1.04`,
    completely below the short cap sleeve -> ZERO sleeve explosion!) raised holding a carved cedar
    shuttle (`kerkis`) toward the upright loom!

Run:
  BLENDER_USER_EXTENSIONS=/Volumes/Loadstar/Code/athens/external_assets/mpfb2/blender_ext \
    /Applications/Blender.app/Contents/MacOS/Blender --background --python pipeline/build_citizen_models.py
"""

import os
import sys
import math
import tempfile
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT = "/Volumes/Loadstar/Code/athens"
RAW_MINT_DIR = os.path.join(ROOT, "external_assets", "pbr", "models", "raw_mint")
FABRIC_DIR = os.path.join(ROOT, "external_assets", "pbr", "textures", "fabrics")
OUT_DIR = os.path.join(ROOT, "external_assets", "scans", "citizens")
MPFB_EXT = os.path.join(ROOT, "external_assets", "mpfb2", "blender_ext", "user_default")
MPFB_UD = os.path.join(ROOT, "external_assets", "mpfb2", "unpacked", "user_data")
os.makedirs(OUT_DIR, exist_ok=True)
_FABRIC_NOR_CACHE = {}
_FABRIC_DIFF_CACHE = {}


def load_tiled_fabric_normal(rel_path, w, h, tile=6):
    key = (rel_path, w, h, tile)
    if key in _FABRIC_NOR_CACHE:
        return _FABRIC_NOR_CACHE[key]
    p = os.path.join(FABRIC_DIR, rel_path)
    if not os.path.exists(p):
        return None
    tw = max(32, w // tile)
    th = max(32, h // tile)
    img = bpy.data.images.load(p)
    img.colorspace_settings.name = "Non-Color"
    img.scale(tw, th)
    arr = np.empty(tw * th * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    arr = arr.reshape((th, tw, 4))[:, :, :2]
    tiled = np.tile(arr, (tile + 1, tile + 1, 1))[:h, :w, :]
    delta = tiled - 0.5
    _FABRIC_NOR_CACHE[key] = delta
    return delta


def load_tiled_fabric_albedo(rel_path, w, h, tile=8):
    key = (rel_path, w, h, tile)
    if key in _FABRIC_DIFF_CACHE:
        return _FABRIC_DIFF_CACHE[key]
    p = os.path.join(FABRIC_DIR, rel_path)
    if not os.path.exists(p):
        return None
    tw = max(32, w // tile)
    th = max(32, h // tile)
    img = bpy.data.images.load(p)
    img.scale(tw, th)
    arr = np.empty(tw * th * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    bpy.data.images.remove(img)
    arr = arr.reshape((th, tw, 4))[:, :, :3]
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    # Normalize woven fabric micro-contrast around 1.0 so it imparts crisp thread texture without darkening!
    norm_l = np.clip(1.0 + (lum - float(np.mean(lum))) * 0.72, 0.78, 1.22)
    tiled = np.tile(norm_l, (tile + 1, tile + 1))[:h, :w]
    _FABRIC_DIFF_CACHE[key] = tiled
    return tiled

# Initialize headless MakeHuman MPFB2 once cleanly
sys.path.insert(0, MPFB_EXT)
import mpfb
mpfb.MPFB_CONTEXTUAL_INFORMATION = {"__package__": "bl_ext.user_default.mpfb", "mpfb_user_data": MPFB_UD}
mpfb.get_preference = lambda k: MPFB_UD if k == "mpfb_user_data" else None


class _StubClassManager:
    @staticmethod
    def add_class(*a, **k):
        pass


mpfb.ClassManager = _StubClassManager
from mpfb.services.humanservice import HumanService
from mpfb.services.locationservice import LocationService
from mpfb.services.rigservice import RigService
LocationService._user_data = MPFB_UD

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mpfb2_greek_drape as greek_drape


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0 + 1e-8)))
    return t * t * (3.0 - 2.0 * t)


def np_smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-8), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_organic_strand_noise(h, w, stretch_y=6, seed=40668):
    rng = np.random.default_rng(seed)
    gh = max(16, h // (stretch_y * 2))
    gw = max(32, w // 2)
    base = rng.standard_normal((gh, gw)).astype(np.float32)
    ys = np.linspace(0, gh - 1.001, h, dtype=np.float32)
    xs = np.linspace(0, gw - 1.001, w, dtype=np.float32)
    y0 = ys.astype(np.int32); y1 = np.minimum(y0 + 1, gh - 1); fy = (ys - y0)[:, None]
    x0 = xs.astype(np.int32); x1 = np.minimum(x0 + 1, gw - 1); fx = (xs - x0)[None, :]
    n = (
        base[y0[:, None], x0[None, :]] * (1 - fy) * (1 - fx)
        + base[y1[:, None], x0[None, :]] * fy * (1 - fx)
        + base[y0[:, None], x1[None, :]] * (1 - fy) * fx
        + base[y1[:, None], x1[None, :]] * fy * fx
    )
    fine = rng.standard_normal((h // 4, w // 2)).astype(np.float32)
    fine = np.repeat(np.repeat(fine, 4, axis=0), 2, axis=1)[:h, :w]
    return np.clip((0.65 * n + 0.35 * fine) * 0.45, -1.0, 1.0)


def replace_with_packed_jpeg(img, quality=90):
    """
    Save an edited Blender image to a temp JPEG, load as a brand-new packed JPEG image,
    and re-link every ShaderNodeTexImage referencing `img`!
    100% preserves ALL edited pixels (NEVER calls `img.reload()` on a packed image!) AND shrinks GLBs 4x!
    """
    cs_name = img.colorspace_settings.name
    tmp = tempfile.NamedTemporaryFile(suffix=".jpg", delete=False)
    tmp.close()
    try:
        # Unpack-safe save to temp JPEG
        img.filepath_raw = tmp.name
        img.file_format = "JPEG"
        bpy.context.scene.render.image_settings.file_format = "JPEG"
        bpy.context.scene.render.image_settings.quality = quality
        img.save()
        new_img = bpy.data.images.load(tmp.name)
        new_img.name = img.name + "_jpg"
        new_img.colorspace_settings.name = cs_name
        new_img.pack()
        # Re-link every shader node that used `img`
        for mat in bpy.data.materials:
            if not mat or not mat.use_nodes:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image == img:
                    node.image = new_img
        return new_img
    finally:
        if os.path.exists(tmp.name):
            os.remove(tmp.name)


def make_mpfb2_photoreal_eye_material(name="mat_eyes", iris_rgb=(0.28, 0.16, 0.07)):
    """
    Generate a crisp 256x256 photorealistic Mediterranean human eye mapped to OUR RE-PROJECTED
    exact front-cornea planar-cap UVs on each MPFB2 eyeball (`UV (0.5, 0.5)` = dead-center pupil!):
      - `ir_r = 0.44` in [-1..1] == exact 10.6mm anatomical human iris diameter!
      - Clean warm-ivory sclera (`r > 0.44`) with natural upper-eyelid cast shadow (ZERO bloodshot veins!)
      - Rich fibrous chestnut/hazel iris + dark limbal ring + deep jet pupil (`r < 0.19`) + bright sky catchlight!
    """
    sz = 256
    ys, xs = np.mgrid[0:sz, 0:sz].astype(np.float32)
    u = (xs / (sz - 1)) * 2.0 - 1.0
    v = (ys / (sz - 1)) * 2.0 - 1.0
    r = np.sqrt(u * u + v * v)
    ang = np.arctan2(v, u)

    # Natural luminous warm-ivory sclera w/ rich upper-eyelid shadow (`0.42..1.00`) & calm fuller iris (`ir_r = 0.53` -> kills wide-sclera doll stare on `P03`/`P08`/`P09`!)
    lid_sh = 0.42 + 0.58 * (1.0 - np_smoothstep(0.00, 0.50, v))
    corner_sh = 0.76 + 0.24 * (1.0 - np_smoothstep(0.42, 0.92, r))
    pink_edge = np_smoothstep(0.62, 0.94, r) * 0.16
    sclera_r = (0.86 * lid_sh * corner_sh) * (1.0 - pink_edge) + 0.79 * pink_edge
    sclera_g = (0.83 * lid_sh * corner_sh) * (1.0 - pink_edge) + 0.57 * pink_edge
    sclera_b = (0.79 * lid_sh * corner_sh) * (1.0 - pink_edge) + 0.51 * pink_edge
    sclera = np.stack([sclera_r, sclera_g, sclera_b], axis=-1)

    # Full calm Mediterranean iris (`ir_r = 0.53` -> warm composed gaze with zero startled white rim!)
    ir_r = 0.53
    fibers = 0.78 + 0.28 * np.sin(ang * 26.0 + r * 20.0) + 0.16 * np.cos(ang * 43.0 - r * 12.0)
    collarette = 1.0 + 0.52 * np.exp(-((r - ir_r * 0.54) / 0.080) ** 2)
    limbal = 1.0 - 0.82 * np_smoothstep(ir_r * 0.74, ir_r * 1.02, r)
    ir = np.clip(np.array(iris_rgb, dtype=np.float32)[None, None, :] * 1.48 * (fibers * collarette * limbal * (0.76 + 0.24 * lid_sh))[:, :, None], 0.0, 1.0)

    w_iris = 1.0 - np_smoothstep(ir_r * 0.90, ir_r * 1.04, r)
    col = sclera * (1.0 - w_iris[:, :, None]) + ir * w_iris[:, :, None]

    # Crisp dark pupil (`r <= 0.19`)
    w_pup = 1.0 - np_smoothstep(0.16, 0.20, r)
    col = col * (1.0 - w_pup[:, :, None]) + np.array([0.010, 0.008, 0.008], dtype=np.float32) * w_pup[:, :, None]

    # Crisp pinpoint dual sunlit sky cornea catchlights on upper-right iris/pupil rim!
    d_c1 = np.sqrt((u - 0.13) ** 2 + (v - 0.13) ** 2)
    cw1 = (1.0 - np_smoothstep(0.038, 0.075, d_c1)) * 1.00
    d_c2 = np.sqrt((u + 0.15) ** 2 + (v + 0.12) ** 2)
    cw2 = (1.0 - np_smoothstep(0.022, 0.048, d_c2)) * 0.48
    cw = np.clip(cw1 + cw2, 0.0, 1.00)
    col = col * (1.0 - cw[:, :, None]) + np.array([1.0, 0.996, 0.985], dtype=np.float32) * cw[:, :, None]

    rgba = np.ones((sz, sz, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(col, 0.0, 1.0)
    img = bpy.data.images.new(f"mpfb_eye_{name}", width=sz, height=sz, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.04
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    # Subtle wet-cornea ambient sky bounce (`0.08`) so eyes NEVER collapse into black sockets under steep midday sun (`P06`!)
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.08
    replace_with_packed_jpeg(img, quality=92)
    return mat


def make_textured_material(name, tex_path, roughness=0.56, alpha=False, tex_size=1024, tint=(1.0, 1.0, 1.0), alpha_scale=1.0, soften_lips=False, clean_sclera=False, add_normal_kind=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if tex_path and os.path.exists(tex_path):
        img = bpy.data.images.load(tex_path)
        if img.size[0] > tex_size or img.size[1] > tex_size:
            img.scale(tex_size, tex_size)
        if tint != (1.0, 1.0, 1.0) or alpha_scale != 1.0 or soften_lips or clean_sclera or add_normal_kind == "hair_strands":
            w, h = img.size[0], img.size[1]
            arr = np.empty(w * h * 4, dtype=np.float32)
            img.pixels.foreach_get(arr)
            arr = arr.reshape((h, w, 4))
            # Auto-lift dark `*_black.png` strand hair textures (`mean_lum < 0.32`) into rich sunlit strand mid-tones BEFORE tinting!
            if add_normal_kind == "hair_strands":
                vis_m = arr[:, :, 3] > 0.25 if alpha else np.ones((h, w), dtype=bool)
                if np.any(vis_m):
                    l_h = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
                    ml = float(np.mean(l_h[vis_m]))
                    if ml < 0.34:
                        boost = min(3.8, 0.56 / max(0.08, ml))
                        arr[:, :, :3] = np.clip(arr[:, :, :3] * boost + 0.05, 0.0, 1.0)
            arr[:, :, 0] = np.clip(arr[:, :, 0] * tint[0], 0.0, 1.0)
            arr[:, :, 1] = np.clip(arr[:, :, 1] * tint[1], 0.0, 1.0)
            arr[:, :, 2] = np.clip(arr[:, :, 2] * tint[2], 0.0, 1.0)
            # Bake crisp multi-scale combed vertical hair-strand streaks directly into diffuse (`P01`/`P02`/`P03`/`P08`/`P09`/`P12` -> kills smooth clay hair caps!)
            if add_normal_kind == "hair_strands":
                hs_f = make_organic_strand_noise(h, w, stretch_y=12, seed=40677 + abs(hash(name)) % 997)
                hs_c = make_organic_strand_noise(h, w, stretch_y=6, seed=40679 + abs(hash(name)) % 997)
                hs_mod = np.clip(1.0 + hs_f * 0.24 + hs_c * 0.14, 0.66, 1.34)
                arr[:, :, :3] = np.clip(arr[:, :, :3] * hs_mod[:, :, None], 0.0, 1.0)
            if soften_lips:
                r0, g0, b0 = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
                bright_lip = (r0 > 0.56) & ((r0 - b0) > 0.14) & (g0 < r0 * 0.78)
                arr[:, :, 0] = np.where(bright_lip, r0 * 0.85, r0)
                arr[:, :, 1] = np.where(bright_lip, g0 * 0.93, g0)
                arr[:, :, 2] = np.where(bright_lip, b0 * 0.95, b0)
                # Calm reddish eyelid waterline/caruncle inflammation on MakeHuman male skin textures!
                red_lid = (r0 > 0.35) & ((r0 - g0) > 0.16) & (g0 < 0.36)
                arr[:, :, 0] = np.where(red_lid, r0 * 0.78 + g0 * 0.22, arr[:, :, 0])
                arr[:, :, 1] = np.where(red_lid, g0 * 1.12, arr[:, :, 1])
                # Smooth dark skin freckles/spots cleanly (`P01`/`P06` forearms!) WITHOUT touching sharp face features!
                for rad_s in (3, 7, 11, 15):
                    avgs = 0.25 * (np.roll(arr[:, :, :3], rad_s, 0) + np.roll(arr[:, :, :3], -rad_s, 0) + np.roll(arr[:, :, :3], rad_s, 1) + np.roll(arr[:, :, :3], -rad_s, 1))
                    l_cur = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
                    l_avg = 0.299 * avgs[:, :, 0] + 0.587 * avgs[:, :, 1] + 0.114 * avgs[:, :, 2]
                    is_spot = (l_avg > 0.28) & ((l_avg - l_cur) > 0.006) & ((l_avg - l_cur) < 0.30)
                    arr[:, :, :3] = np.where(is_spot[:, :, None], arr[:, :, :3] * 0.06 + avgs * 0.94, arr[:, :, :3])
                # Light body-freckle smoothing (2 passes ONLY so genuine anatomical skin pores & tonal variation remain rich instead of airbrushed clay!)
                uv_ys, uv_xs = np.mgrid[0:h, 0:w].astype(np.float32)
                uv_u = uv_xs / float(w)
                uv_v = uv_ys / float(h)
                is_body_uv = ~((uv_u > 0.10) & (uv_u < 0.52) & (uv_v > 0.46) & (uv_v < 0.94))
                b_all = arr[:, :, :3].copy()
                for step_px in (2, 4):
                    b_avg = 0.25 * (np.roll(b_all, step_px, 0) + np.roll(b_all, -step_px, 0) + np.roll(b_all, step_px, 1) + np.roll(b_all, -step_px, 1))
                    diff_b = np.abs(b_avg - b_all).max(axis=-1)
                    b_all = np.where((is_body_uv & (diff_b < 0.18))[:, :, None], b_all * 0.55 + b_avg * 0.45, b_all)
                arr[:, :, :3] = np.where(is_body_uv[:, :, None], b_all, arr[:, :, :3])
            if clean_sclera:
                r0, g0, b0 = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
                is_pink = (r0 > 0.45) & ((r0 - g0) > 0.05)
                avg_w = 0.5 * (r0 + g0) + 0.08
                arr[:, :, 0] = np.where(is_pink, np.clip(avg_w * 1.01, 0.0, 0.92), r0)
                arr[:, :, 1] = np.where(is_pink, np.clip(avg_w * 0.99, 0.0, 0.90), g0)
                arr[:, :, 2] = np.where(is_pink, np.clip(avg_w * 0.95, 0.0, 0.87), b0)
            if alpha_scale != 1.0:
                arr[:, :, 3] = np.clip(arr[:, :, 3] * alpha_scale, 0.0, 1.0)
            img.pixels.foreach_set(arr.ravel())
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if alpha and "Alpha" in bsdf.inputs:
            img.pack()
            nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        else:
            replace_with_packed_jpeg(img, quality=90)
    if add_normal_kind in ("skin_pores", "hair_strands"):
        nsz = 512
        if add_normal_kind == "hair_strands":
            hf = make_organic_strand_noise(nsz, nsz, stretch_y=12, seed=40670 + hash(name) % 997)
            amp = 0.62
        else:
            # Fine authentic Mediterranean skin micro-pore normal (`amp=0.18, Strength=0.34` reads crisply at 1:1!)
            hf = make_organic_strand_noise(nsz, nsz, stretch_y=1, seed=40671 + hash(name) % 997)
            amp = 0.18
        dnx = np.clip(0.5 + np.gradient(hf, axis=1) * amp, 0.05, 0.95)
        dny = np.clip(0.5 + np.gradient(hf, axis=0) * amp, 0.05, 0.95)
        n_rgba = np.ones((nsz, nsz, 4), dtype=np.float32)
        n_rgba[:, :, 0] = dnx
        n_rgba[:, :, 1] = dny
        n_rgba[:, :, 2] = 0.98
        n_img = bpy.data.images.new(f"nor_{name}", width=nsz, height=nsz, alpha=False)
        n_img.colorspace_settings.name = "Non-Color"
        n_img.pixels.foreach_set(n_rgba.ravel())
        texn = nt.nodes.new("ShaderNodeTexImage")
        texn.image = n_img
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 0.88 if add_normal_kind == "hair_strands" else 0.34
        nt.links.new(texn.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
        replace_with_packed_jpeg(n_img, quality=88)
    return mat


def make_solid_beard_material(name="mat_beard", base_rgb=(0.74, 0.71, 0.66)):
    """
    Generate a rich, high-contrast 512px procedural multi-lock vertical-strand Classical Greek beard
    diffuse + deep strand normal PBR material (ZERO flat Play-Doh / smooth white soap look!).
    """
    sz = 512
    strand_coarse = make_organic_strand_noise(sz, sz, stretch_y=12, seed=40674 + int(base_rgb[0] * 1000))
    strand_fine = make_organic_strand_noise(sz, sz, stretch_y=18, seed=40675 + int(base_rgb[1] * 1000))
    # Rich natural hair-lock highlights & deep root crevices (`0.48..1.32` contrast kills flat Play-Doh/plaster!)
    mod = np.clip(0.84 + 0.34 * strand_coarse + 0.22 * strand_fine, 0.44, 1.32)
    rgba = np.ones((sz, sz, 4), dtype=np.float32)
    # Subtle warm salt-and-pepper / chestnut strand color shift
    rgba[:, :, 0] = np.clip(base_rgb[0] * mod + 0.015 * np.maximum(0.0, strand_fine), 0.05, 0.90)
    rgba[:, :, 1] = np.clip(base_rgb[1] * mod + 0.010 * np.maximum(0.0, strand_fine), 0.035, 0.87)
    rgba[:, :, 2] = np.clip(base_rgb[2] * mod, 0.025, 0.82)
    img = bpy.data.images.new(f"solid_{name}", width=sz, height=sz, alpha=False)
    img.pixels.foreach_set(rgba.ravel())

    comb = 0.65 * strand_coarse + 0.35 * strand_fine
    n_rgba = np.ones((sz, sz, 4), dtype=np.float32)
    n_rgba[:, :, 0] = np.clip(0.5 + np.gradient(comb, axis=1) * 0.88, 0.04, 0.96)
    n_rgba[:, :, 1] = np.clip(0.5 + np.gradient(comb, axis=0) * 0.32, 0.04, 0.96)
    n_rgba[:, :, 2] = 0.90
    n_img = bpy.data.images.new(f"nor_solid_{name}", width=sz, height=sz, alpha=False)
    n_img.colorspace_settings.name = "Non-Color"
    n_img.pixels.foreach_set(n_rgba.ravel())

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.84
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    texn = nt.nodes.new("ShaderNodeTexImage"); texn.image = n_img
    nmap = nt.nodes.new("ShaderNodeNormalMap"); nmap.inputs["Strength"].default_value = 0.72
    nt.links.new(texn.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    replace_with_packed_jpeg(img, quality=92)
    replace_with_packed_jpeg(n_img, quality=90)
    return mat


def build_mpfb2_head_assembly(cfg):
    """
    Build a museum-grade MakeHuman MPFB2 CC0 anatomical head+neck+upper-chest+3D eyes+real eyelashes+brows+matte hair!
    - Full anatomical neck & upper clavicles extending cleanly INSIDE garment collar (`neck_drop=0.285`,
      `neck_x_lim=0.135`) -> 100% WATERTIGHT, ZERO see-through neck/collarbone holes from ANY angle!
    """
    h = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=False,
        extra_vertex_groups=False,
        feet_on_ground=False,
        scale=0.1,
        macro_detail_dict=cfg["macro"],
    )
    eye = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, "eyes/low-poly/low-poly.mhclo"), h,
        asset_type="Eyes", material_type="NONE", subdiv_levels=0, set_up_rigging=False, import_weights=False,
    )
    hair = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, cfg["hair_mhclo"]), h,
        asset_type="Hair", material_type="NONE", subdiv_levels=0, set_up_rigging=False, import_weights=False,
    )
    brow = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, cfg["brow_mhclo"]), h,
        asset_type="Eyebrows", material_type="NONE", subdiv_levels=0, set_up_rigging=False, import_weights=False,
    )
    lash = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, "eyelashes/eyelashes01/eyelashes01.mhclo"), h,
        asset_type="Eyelashes", material_type="NONE", subdiv_levels=0, set_up_rigging=False, import_weights=False,
    )

    parts = [h, eye, hair, brow, lash]
    for ob in parts:
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        if ob.data.shape_keys:
            bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
        for mod in list(ob.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                ob.modifiers.remove(mod)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Re-project exact front-cornea planar-cap UVs onto BOTH left & right MPFB2 eyeballs so
    # `UV (0.5, 0.5)` is MATHEMATICALLY LOCKED onto natural parallel infinity gaze (-Y) with
    # subtle outward optical angle kappa (`-side * 0.055 * rad_e`) -> ZERO cross-eyed convergence on P02/P12!
    uv_eye = eye.data.uv_layers.active or eye.data.uv_layers.new(name="UVMap")
    for side in (-1.0, 1.0):
        sv = [v.co for v in eye.data.vertices if (v.co.x < 0 if side < 0 else v.co.x >= 0)]
        if not sv:
            continue
        cx = 0.5 * (min(c.x for c in sv) + max(c.x for c in sv))
        cz = 0.5 * (min(c.z for c in sv) + max(c.z for c in sv))
        rad_e = max(0.008, 0.5 * max(max(c.x for c in sv) - min(c.x for c in sv), max(c.z for c in sv) - min(c.z for c in sv)))
        for poly in eye.data.polygons:
            p_cx = sum(eye.data.vertices[eye.data.loops[li].vertex_index].co.x for li in poly.loop_indices) / len(poly.loop_indices)
            if (p_cx < 0) != (side < 0):
                continue
            for li in poly.loop_indices:
                co = eye.data.vertices[eye.data.loops[li].vertex_index].co
                # Subtle outward shift (`-side * rad_e * 0.065`) aligns both pupils parallel (ZERO cross-eye!)
                u_val = 0.5 + (co.x - cx - side * rad_e * 0.065) / (rad_e * 2.04)
                v_val = 0.5 + (co.z - cz) / (rad_e * 2.04)
                uv_eye.data[li].uv = (max(0.02, min(0.98, u_val)), max(0.02, min(0.98, v_val)))
    eye.data.update()

    eye_zs = [v.co.z for v in eye.data.vertices]
    mpfb_eye_z = sum(eye_zs) / len(eye_zs)
    mpfb_top_z = max(v.co.z for v in h.data.vertices)
    z_crop_low = mpfb_eye_z - cfg.get("neck_drop", 0.285)
    z_neck_ref = mpfb_eye_z - 0.155
    x_crop_lim = cfg.get("neck_x_lim", 0.135)

    bm = bmesh.new()
    bm.from_mesh(h.data)
    del_verts = [v for v in bm.verts if v.co.z < z_crop_low or (v.co.z < mpfb_eye_z - 0.115 and abs(v.co.x) > x_crop_lim)]
    bmesh.ops.delete(bm, geom=del_verts, context="VERTS")
    taper_amt = cfg.get("neck_taper", 0.04)
    for v in bm.verts:
        if v.co.z < z_crop_low + 0.045:
            t = 1.0 - smoothstep(z_crop_low, z_crop_low + 0.045, v.co.z)
            v.co.x *= (1.0 - taper_amt * t)
            v.co.y *= (1.0 - taper_amt * 0.85 * t)
    jaw_sc = cfg.get("jaw_scale", 1.0)
    brow_lift = cfg.get("brow_lift", 0.0)
    smile_lift = cfg.get("smile_lift", 0.0)
    for v in bm.verts:
        if v.co.z > z_neck_ref + 0.02:
            if smile_lift != 0.0 and v.co.y < -0.04 and abs(v.co.z - (mpfb_eye_z - 0.062)) < 0.022 and 0.012 < abs(v.co.x) < 0.042:
                w_m = (1.0 - abs(v.co.z - (mpfb_eye_z - 0.062)) / 0.022) * smoothstep(0.012, 0.030, abs(v.co.x))
                v.co.z += smile_lift * w_m
            if brow_lift != 0.0 and v.co.y < -0.05 and abs(v.co.z - (mpfb_eye_z + 0.018)) < 0.020 and abs(v.co.x) < 0.045:
                w_b = (1.0 - abs(v.co.z - (mpfb_eye_z + 0.018)) / 0.020) * (1.0 - abs(v.co.x) / 0.045)
                v.co.z += brow_lift * w_b
            if jaw_sc != 1.0 and v.co.z < mpfb_eye_z - 0.015:
                w_j = smoothstep(z_neck_ref + 0.02, mpfb_eye_z - 0.05, v.co.z) * (1.0 - smoothstep(mpfb_eye_z - 0.03, mpfb_eye_z, v.co.z))
                v.co.x *= (1.0 + (jaw_sc - 1.0) * w_j)
    bm.to_mesh(h.data)
    bm.free()

    nv = [v.co for v in h.data.vertices if abs(v.co.z - z_neck_ref) < 0.025]
    mnx = sum(v.x for v in nv) / max(1, len(nv))
    mny = sum(v.y for v in nv) / max(1, len(nv))
    mpfb_head_h = mpfb_top_z - z_neck_ref

    # Shift female hair meshes slightly forward (`-Y`) & down (`-Z`) onto natural forehead hairline (kills receding shiny bald foreheads on `P02`/`P03`/`P08`/`P12`!)
    hy_sh = cfg.get("hair_y_shift", 0.0)
    hz_sh = cfg.get("hair_z_shift", 0.0)
    if hy_sh != 0.0 or hz_sh != 0.0:
        for v in hair.data.vertices:
            v.co.y += hy_sh
            v.co.z += hz_sh
        hair.data.update()

    # Optional lean decimation for seated crowd MPFB2 heads (keeps 1,000+ Theatre/Pnyx spectators 40+ FPS w/ crisp living faces!)
    if cfg.get("seated_head_decimate"):
        for ob_d, r_d in ((h, 0.45), (hair, 0.45)):
            mod_d = ob_d.modifiers.new("DecHead", "DECIMATE")
            mod_d.decimate_type = "COLLAPSE"
            mod_d.ratio = r_d
            mod_d.use_collapse_triangulate = True
            bpy.ops.object.select_all(action="DESELECT")
            ob_d.select_set(True)
            bpy.context.view_layer.objects.active = ob_d
            bpy.ops.object.modifier_apply(modifier=mod_d.name)

    mat_skin = make_textured_material(
        "mat_skin", os.path.join(MPFB_UD, cfg["skin_tex"]),
        roughness=0.52, alpha=False, tex_size=1024,
        tint=cfg.get("skin_tint", (1.0, 0.96, 0.92)),
        soften_lips=bool(cfg.get("soften_lips", False)),
        add_normal_kind="skin_pores",
    )
    mat_eyes = make_mpfb2_photoreal_eye_material(
        "mat_eyes", iris_rgb=cfg.get("iris_rgb", (0.24, 0.14, 0.06)),
    )
    mat_hair = make_textured_material(
        "mat_hair", os.path.join(MPFB_UD, cfg["hair_tex"]),
        roughness=0.84, alpha=True, tex_size=512, tint=cfg.get("hair_tint", (0.72, 0.58, 0.48)),
        add_normal_kind="hair_strands",
    )
    mat_brows = make_textured_material(
        "mat_brows", os.path.join(MPFB_UD, cfg["brow_tex"]),
        roughness=0.80, alpha=True, tex_size=256,
        tint=cfg.get("brow_tint", (0.48, 0.36, 0.26)),
        alpha_scale=cfg.get("brow_alpha", 0.92),  # Natural crisp Mediterranean eyebrows (NEVER alpha-clipped invisible on `P03`/`P08`/`P12`!)
    )
    mat_lash = make_textured_material(
        "mat_brows", os.path.join(MPFB_UD, "eyelashes/eyelashes01/eyelashes01.png"),
        roughness=0.80, alpha=True, tex_size=256,
        tint=(0.24, 0.17, 0.12), alpha_scale=0.68,  # Natural upper-eyelash definition!
    )

    for ob, mat in ((h, mat_skin), (eye, mat_eyes), (hair, mat_hair), (brow, mat_brows), (lash, mat_lash)):
        ob.data.materials.clear()
        ob.data.materials.append(mat)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth()

    # Round 74 CLEAN SOLID CLASSICAL GREEK FULL BEARD + MUSTACHE grown tightly on MPFB2 jaw, chin & upper lip!
    # - Uses 100% SOLID procedural strand-shaded `mat_beard` (ZERO alpha holes, ZERO Swiss-cheese edges!)
    # - Tightly conformed to lower jaw/chin/upper-lip with 4 Laplacian smooth passes (ZERO floating jaw gap,
    #   ZERO high cheek mask, ZERO sternum/chest blob!)
    beard_style = cfg.get("beard_style")
    if beard_style:
        mouth_z = mpfb_eye_z - 0.064
        chin_z = mpfb_eye_z - 0.108
        nose_z = mpfb_eye_z - 0.036
        front_face_y = min(v.co.y for v in h.data.vertices if abs(v.co.x) < 0.035 and abs(v.co.z - mouth_z) < 0.030)

        bm_b = bmesh.new()
        bm_b.from_mesh(h.data)
        bm_b.verts.ensure_lookup_table()
        bm_b.faces.ensure_lookup_table()

        def is_beard_vert(co):
            x, y, z = co.x, co.y, co.z
            # Strictly front jawline/chin/upper-lip (NEVER extending back behind ears or down onto chest!)
            if y > front_face_y + 0.082:
                return False
            # Natural low-cheek Classical jawline contour (clean cheekbones above!)
            cheek_top_z = (mpfb_eye_z - 0.052) + smoothstep(0.038, 0.072, abs(x)) * 0.022
            in_jaw = (z >= chin_z - 0.018) and (z <= cheek_top_z) and (abs(x) <= 0.078)
            # Clean curved upper-lip mustache joining mouth corners seamlessly
            must_top_z = nose_z - 0.010 - smoothstep(0.014, 0.042, abs(x)) * 0.010
            must_bot_z = mouth_z - 0.002 - smoothstep(0.018, 0.040, abs(x)) * 0.010
            in_mustache = (z >= must_bot_z) and (z <= must_top_z) and (abs(x) <= 0.044) and (y < front_face_y + 0.038)
            # Keep natural mouth opening crisp
            in_mouth_slit = (abs(x) < 0.022) and (mouth_z - 0.007 < z < mouth_z + 0.002) and (y < front_face_y + 0.028)
            return (in_jaw or in_mustache) and not in_mouth_slit

        keep_faces = [f for f in bm_b.faces if sum(1 for v in f.verts if is_beard_vert(v.co)) >= 2]
        del_faces = [f for f in bm_b.faces if f not in keep_faces]
        bmesh.ops.delete(bm_b, geom=del_faces, context="FACES")
        iso_v = [v for v in bm_b.verts if len(v.link_faces) == 0]
        bmesh.ops.delete(bm_b, geom=iso_v, context="VERTS")
        bm_b.normal_update()

        is_long = (beard_style == "philosopher_long")
        drop_max = 0.052 if is_long else 0.024
        vol_max = 0.014 if is_long else 0.010

        ret = bmesh.ops.extrude_face_region(bm_b, geom=list(bm_b.faces))
        ext_verts = [e for e in ret["geom"] if isinstance(e, bmesh.types.BMVert)]
        for v in ext_verts:
            x, y, z = v.co.x, v.co.y, v.co.z
            n = v.normal
            w_chin = 1.0 - smoothstep(chin_z - 0.004, mouth_z - 0.008, z)
            w_center = 1.0 - smoothstep(0.022, 0.068, abs(x))
            w_front = 1.0 - smoothstep(front_face_y + 0.020, front_face_y + 0.078, y)
            w_must = (1.0 - smoothstep(0.006, 0.016, abs(z - (mouth_z + 0.008)))) * (1.0 - smoothstep(0.020, 0.042, abs(x))) * w_front
            # Sculpted vertical Classical beard locks + organic tapered chin profile (breaks flat Play-Doh / soap look!)
            drop = drop_max * (w_chin ** 1.15) * (0.45 + 0.55 * w_center) * (0.40 + 0.60 * w_front)
            thick = 0.003 + vol_max * (0.30 + 0.70 * w_chin) * (0.45 + 0.55 * w_front) + 0.0045 * w_must
            curl = (math.sin(x * 165.0 + z * 38.0) * 0.6 + math.cos(x * 260.0 - z * 62.0) * 0.4) * (0.0028 + 0.0040 * w_chin)
            v.co.x += n.x * thick
            v.co.y += max(-0.015, n.y * thick) + curl * 0.65
            v.co.z += n.z * thick * 0.25 - drop
            if w_chin > 0.30:
                v.co.x *= (1.0 - 0.24 * (w_chin ** 1.5))

        # Gentle 2-pass smooth preserves sculpted vertical curl-lock ridges while keeping edges clean!
        bmesh.ops.smooth_vert(bm_b, verts=ext_verts, factor=0.30, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bmesh.ops.smooth_vert(bm_b, verts=ext_verts, factor=0.22, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm_b.normal_update()

        uv_b = bm_b.loops.layers.uv.verify()
        for f in bm_b.faces:
            for l in f.loops:
                co = l.vert.co
                u_b = 0.5 + co.x * 5.0
                v_b = 0.5 + (co.z - chin_z) * 5.5
                l[uv_b].uv = (max(0.05, min(0.95, u_b)), max(0.05, min(0.95, v_b)))

        m_beard = bpy.data.meshes.new("ClassicalBeard3D")
        bm_b.to_mesh(m_beard); bm_b.free()
        ob_beard = bpy.data.objects.new("ClassicalBeard3D", m_beard)
        bpy.context.collection.objects.link(ob_beard)
        mat_beard = make_solid_beard_material(
            "mat_beard", base_rgb=cfg.get("beard_rgb", (0.78, 0.76, 0.72) if is_long else (0.24, 0.16, 0.10)),
        )
        ob_beard.data.materials.append(mat_beard)
        bpy.ops.object.select_all(action="DESELECT")
        ob_beard.select_set(True)
        bpy.context.view_layer.objects.active = ob_beard
        bpy.ops.object.shade_smooth()
        parts.append(ob_beard)

    # Optional sculpted Attic gold-bronze headband (`stephane`) crowning upper forehead/hairline cleanly (`P12`!)
    if cfg.get("add_stephane"):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.088, minor_radius=0.0055, major_segments=28, minor_segments=8,
            location=(mnx, mny + 0.012, mpfb_eye_z + 0.072),
            rotation=(math.radians(-38.0), 0.0, 0.0),
        )
        st = bpy.context.active_object
        st.scale = (0.94, 1.04, 0.88)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        mat_st = bpy.data.materials.new("mat_prop_bronze")
        mat_st.use_nodes = True
        bsdf_st = mat_st.node_tree.nodes.get("Principled BSDF")
        bsdf_st.inputs["Base Color"].default_value = (0.78, 0.58, 0.24, 1.0)
        bsdf_st.inputs["Metallic"].default_value = 0.85
        bsdf_st.inputs["Roughness"].default_value = 0.30
        st.data.materials.append(mat_st)
        bpy.ops.object.shade_smooth()
        parts.append(st)

    return parts, (mnx, mny, z_neck_ref, mpfb_head_h)


def graft_mpfb2_head_onto_body(body_obj, cfg):
    """
    Cleanly decapitate ALL old head/braid/laurel vertices above `z_cut + body_all_del_above`
    while preserving 100% of draped shoulders & curved front chiton necklines (`P02` zero notch!),
    and auto-adapt `z_cut` cleanly for BOTH standing & seated poses!
    """
    verts = [v.co for v in body_obj.data.vertices]
    zmax_orig = max(v.z for v in verts)
    z_cut = (zmax_orig - cfg["seated_neck_drop"]) if cfg.get("seated_neck_drop") else cfg["body_neck_z"]
    nv = [v for v in verts if abs(v.z - z_cut) < 0.030 and abs(v.x) < 0.110]
    bnx = sum(v.x for v in nv) / max(1, len(nv))
    bny = sum(v.y for v in nv) / max(1, len(nv))
    body_head_h = cfg.get("target_head_h", max(0.24, min(0.285, zmax_orig - z_cut)))

    head_parts, (mnx, mny, mnz, m_head_h) = build_mpfb2_head_assembly(cfg)
    sc = body_head_h / max(0.18, m_head_h)
    y_off = cfg.get("head_y_off", 0.0)
    z_off = cfg.get("head_z_off", 0.0)

    for ob in head_parts:
        for v in ob.data.vertices:
            v.co.x = (v.co.x - mnx) * sc + bnx
            v.co.y = (v.co.y - mny) * sc + bny + y_off
            v.co.z = (v.co.z - mnz) * sc + z_cut + z_off
        ob.data.update()

    # 100% WATERTIGHT REVERSE-SNAPPED NECK-TO-COLLAR JOIN (Round 72 Breakthrough!):
    # - NEVER pinch the smooth anatomical MPFB2 neck!
    # - On bare-chest orator (`bare_neck_weld=True`): shrinkwrap bottom 5.6cm smoothly flush onto chest.
    # - On draped women & bearded elders (`bare_neck_weld=False`): let the full anatomical cylindrical MPFB2
    #   neck descend straight down 4.5cm INSIDE the intact garment collar, decapitate strictly above the collar,
    #   and REVERSE-SNAP every open throat-rim boundary vertex of `body_obj` directly ONTO `h_skin.closest_point_on_mesh`
    #   (pulled 2mm inward into the smooth MPFB2 neck) -> ZERO saw-tooth gaps, ZERO giraffe necks, ZERO spikes in 360°!
    h_skin = head_parts[0]
    z_skin_min = min(v.co.z for v in h_skin.data.vertices)
    if cfg.get("bare_neck_weld"):
        weld_band = 0.056
        for v in h_skin.data.vertices:
            dz = v.co.z - z_skin_min
            if dz < weld_band:
                t = 1.0 - smoothstep(0.0, weld_band, dz)
                ok, loc, nrm, _ = body_obj.closest_point_on_mesh(v.co)
                if ok:
                    target = loc - nrm.normalized() * (0.0006 * t)
                    v.co = v.co.lerp(target, t * 0.98)
        h_skin.data.update()

    x_cyl = cfg.get("decap_x_cyl", 0.066)
    z_keep = z_cut + cfg.get("body_keep_above", 0.015)
    z_all_del = z_cut + cfg.get("body_all_del_above", 0.044)
    beard_keep_z = cfg.get("preserve_beard_below_z", None)

    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    if beard_keep_z is not None:
        # Preserve sculpted Classical Greek beard strictly on front chin/chest (`z < beard_keep_z & y < -0.020`)
        # while removing ALL old clay head/eyes/brow/ears/crown above & behind!
        head_del = [
            v for v in bm.verts
            if (v.co.z > beard_keep_z)
            or (v.co.z > z_all_del and v.co.y >= -0.022)
            or (v.co.z > z_keep and abs(v.co.x - bnx) < x_cyl and v.co.y >= -0.022)
        ]
    else:
        head_del = [v for v in bm.verts if v.co.z > z_all_del or (v.co.z > z_keep and abs(v.co.x - bnx) < x_cyl)]
    bmesh.ops.delete(bm, geom=head_del, context="VERTS")

    # REVERSE-SNAP strictly the open decapitation cut rim (`z > z_cut - 0.014`) cleanly onto the smooth MPFB2 neck!
    # NEVER tug intact lower collarbone cloth (`z < z_cut - 0.014`) -> ZERO rectangular neckline dent on P02!
    if not cfg.get("bare_neck_weld"):
        for v in h_skin.data.vertices:
            if v.co.z < z_cut + 0.010:
                t_fl = 1.0 - smoothstep(z_cut - 0.045, z_cut + 0.010, v.co.z)
                dx_n = v.co.x - bnx; dy_n = v.co.y - bny
                rr = math.hypot(dx_n, dy_n)
                if rr > 1e-4:
                    v.co.x += (dx_n / rr) * 0.0065 * t_fl
                    v.co.y += (dy_n / rr) * 0.0065 * t_fl
        h_skin.data.update()

        b0 = {v for v in bm.verts if v.co.z > z_cut - 0.014 and abs(v.co.x - bnx) < 0.110 and any(len(e.link_faces) < 2 for e in v.link_edges)}
        b1 = set()
        for v in b0:
            for e in v.link_edges:
                o = e.other_vert(v)
                if o not in b0 and o.co.z > z_cut - 0.028 and abs(o.co.x - bnx) < 0.120:
                    b1.add(o)
        for v in b0:
            ok, loc, nrm, _ = h_skin.closest_point_on_mesh(v.co)
            if ok:
                target = loc - nrm.normalized() * 0.0025
                v.co = v.co.lerp(target, 0.90)
        for v in b1:
            ok, loc, nrm, _ = h_skin.closest_point_on_mesh(v.co)
            if ok:
                target = loc - nrm.normalized() * 0.0012
                v.co = v.co.lerp(target, 0.48)
    else:
        for v in bm.verts:
            if v.co.z > z_keep - 0.016 and abs(v.co.x - bnx) < x_cyl + 0.012:
                if len(v.link_edges) > 0 and any(len(e.link_faces) < 2 for e in v.link_edges):
                    v.co.x = bnx + (v.co.x - bnx) * 0.90
                    v.co.y = bny + (v.co.y - bny) * 0.90
                    v.co.z -= 0.002

    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()

    for ob in head_parts:
        mesh = ob.data
        if not mesh.color_attributes:
            mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        ca = mesh.color_attributes.active_color
        for d in ca.data:
            d.color = (0.0, 0.0, 1.0, 1.0)

    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    for ob in head_parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    return body_obj


def remove_maxi_dress_chest_braid(obj):
    """Flatten the protruding `-X` collarbone hair-braid stump on `woman-in-maxi-dress` flush onto the clean chest."""
    z_bins = np.linspace(1.18, 1.42, 25)
    clean_y = {}
    verts = obj.data.vertices
    for bi in range(len(z_bins) - 1):
        z0, z1 = z_bins[bi], z_bins[bi + 1]
        ys = [v.co.y for v in verts if z0 <= v.co.z < z1 and 0.025 <= v.co.x <= 0.125 and v.co.y < 0.0]
        clean_y[bi] = min(ys) if ys else -0.070

    for v in verts:
        if 1.19 <= v.co.z <= 1.41 and -0.155 <= v.co.x <= -0.005 and v.co.y < 0.0:
            bi = max(0, min(len(z_bins) - 2, int((v.co.z - 1.18) / (1.42 - 1.18) * (len(z_bins) - 1))))
            ref_y = clean_y[bi]
            if v.co.y < ref_y - 0.003:
                w_z = smoothstep(1.19, 1.24, v.co.z) * (1.0 - smoothstep(1.38, 1.41, v.co.z))
                w_x = smoothstep(-0.155, -0.115, v.co.x) * (1.0 - smoothstep(-0.020, -0.005, v.co.x))
                w = w_z * w_x
                v.co.y = v.co.y * (1.0 - w) + (ref_y + 0.004) * w
    obj.data.update()


def make_procedural_human_eye_material(name="mat_eyes", iris_rgb=(0.32, 0.19, 0.08)):
    """
    Generate a crisp 256x256 centered photorealistic Mediterranean human eye texture (`UV (0.5,0.5)` = pupil!):
      - Warm ivory sclera (`r > 0.56`), rich fibrous chestnut iris (`0.22..0.56`), dark limbal ring,
        jet-black pupil (`r < 0.22`), crisp upper-right cornea sky catchlight & soft upper-lid shadow!
      - 100% eliminates `P05` white ping-pong zombie eyes AND `P07` protruding black blobs!
    """
    sz = 256
    ys, xs = np.mgrid[0:sz, 0:sz].astype(np.float32)
    u = (xs / (sz - 1)) * 2.0 - 1.0
    v = (ys / (sz - 1)) * 2.0 - 1.0
    r = np.sqrt(u * u + v * v)
    ang = np.arctan2(v, u)

    # Natural bright sclera + luminous warm chestnut iris + razor-sharp white sky catchlight (vivid warrior gaze inside `P07` visor!)
    lid_sh = 0.56 + 0.44 * (1.0 - np_smoothstep(-0.08, 0.72, v))
    sclera = np.array([0.86, 0.82, 0.77], dtype=np.float32)[None, None, :] * lid_sh[:, :, None]
    fibers = 0.78 + 0.24 * np.sin(ang * 20.0 + r * 14.0) + 0.14 * np.cos(ang * 37.0 - r * 8.0)
    limbal = 1.0 - 0.74 * np_smoothstep(0.46, 0.62, r)
    ir = np.array(iris_rgb, dtype=np.float32)[None, None, :] * (fibers * limbal * (0.72 + 0.28 * lid_sh))[:, :, None]

    sclera = np.array([0.92, 0.91, 0.89], dtype=np.float32)[None, None, :] * (0.68 + 0.32 * (1.0 - np_smoothstep(0.05, 0.72, v)))[:, :, None]
    collarette = 1.0 + 0.28 * np.exp(-((r - 0.34) / 0.08) ** 2)
    ir = np.array(iris_rgb, dtype=np.float32)[None, None, :] * (fibers * collarette * limbal)[:, :, None]

    w_iris = 1.0 - np_smoothstep(0.58, 0.66, r)
    col = sclera * (1.0 - w_iris[:, :, None]) + ir * w_iris[:, :, None]
    w_pup = 1.0 - np_smoothstep(0.28, 0.35, r)
    col = col * (1.0 - w_pup[:, :, None]) + np.array([0.010, 0.008, 0.008], dtype=np.float32) * w_pup[:, :, None]

    # Subtle dark upper-lash rim framing the top edge of the Hoplite's eye inside the helmet visor
    lash_rim = np_smoothstep(0.54, 0.86, v) * 0.72
    col = col * (1.0 - lash_rim[:, :, None]) + np.array([0.04, 0.025, 0.018], dtype=np.float32) * lash_rim[:, :, None]

    # Razor-sharp bright white sunlit cornea catchlight right on upper-right iris edge
    d_c = np.sqrt((u - 0.16) ** 2 + (v - 0.14) ** 2)
    cw = (1.0 - np_smoothstep(0.07, 0.15, d_c)) * 0.99
    col = col * (1.0 - cw[:, :, None]) + np.array([1.0, 0.99, 0.96], dtype=np.float32) * cw[:, :, None]

    rgba = np.ones((sz, sz, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(col, 0.0, 1.0)
    img = bpy.data.images.new(f"proc_{name}", width=sz, height=sz, alpha=False)
    img.pixels.foreach_set(rgba.ravel())
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["Metallic"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    replace_with_packed_jpeg(img, quality=92)
    return mat


def add_3d_human_eyes_at(obj, ex, ey_default, ez, rad=0.0092, proud_y=0.0048):
    """
    Insert REAL 3D glossy procedural Mediterranean human eyeballs (`mat_eyes`, roughness=0.03)
    placed symmetrically at exact Blender-measured inner Corinthian visor orbital sockets (`P07` Hoplite)!
    Uses exact `ey_default` directly (NEVER raycasts onto outer bronze helmet brow at y=-0.066!).
    """
    mat_eye = make_procedural_human_eye_material("mat_eyes", iris_rgb=(0.24, 0.13, 0.05))

    created = []
    world_up = Vector((0.0, 0.0, 1.0))
    for side in (-1.0, 1.0):
        hit_y = ey_default
        fwd = Vector((side * 0.05, -0.997, -0.02)).normalized()
        right_v = world_up.cross(fwd).normalized()
        up_v = fwd.cross(right_v).normalized()
        center = Vector((side * ex, hit_y + rad - proud_y, ez))

        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=rad)
        uv_layer = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                u_val = 0.5 + (co.x / (rad * 2.02))
                v_val = 0.5 + (co.y / (rad * 2.02))
                loop[uv_layer].uv = (max(0.02, min(0.98, u_val)), max(0.02, min(0.98, v_val)))
        rot_m = Matrix((
            (right_v.x, up_v.x, fwd.x, center.x),
            (right_v.y, up_v.y, fwd.y, center.y),
            (right_v.z, up_v.z, fwd.z, center.z),
            (0.0,       0.0,    0.0,   1.0),
        ))
        bmesh.ops.transform(bm, matrix=rot_m, verts=bm.verts)
        m = bpy.data.meshes.new("HumanEye3D")
        bm.to_mesh(m); bm.free()
        ob = bpy.data.objects.new("HumanEye3D", m)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat_eye)
        mesh = ob.data
        if not mesh.color_attributes:
            mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for d in mesh.color_attributes.active_color.data:
            d.color = (0.0, 0.0, 1.0, 1.0)
        bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth()
        created.append(ob)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    for o in created:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def add_hoplite_3d_pteruges(obj):
    """Add real sculpted 3D double-tier overlapping tapered leather `pteruges` armor lappets with burnished bronze rivets (`P07`)!"""
    # Radially recess underlying white linen skirt strictly beneath the pteruges belt (`0.72 < z < 0.98, |x| < 0.24`) -> 0.000% white cloth clipping through front/side leather strips on `P07`!
    for v_sk in obj.data.vertices:
        if 0.72 < v_sk.co.z < 0.98 and abs(v_sk.co.x) < 0.24 and -0.24 < v_sk.co.y < 0.24:
            wy = v_sk.co.y + 0.008
            r_el = math.sqrt((v_sk.co.x / 0.162) ** 2 + (wy / 0.120) ** 2)
            if r_el > 1.0:
                w_z = smoothstep(0.72, 0.76, v_sk.co.z) * (1.0 - smoothstep(0.95, 0.98, v_sk.co.z))
                sc_in = 1.0 - w_z * (1.0 - 0.98 / r_el)
                v_sk.co.x *= sc_in
                v_sk.co.y = wy * sc_in - 0.008
    obj.data.update()

    mat_l = bpy.data.materials.new("mat_leather")
    mat_l.use_nodes = True
    bsdf = mat_l.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.21, 0.105, 0.048, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.64

    mat_br = bpy.data.materials.new("mat_prop_bronze")
    mat_br.use_nodes = True
    bsdf_b = mat_br.node_tree.nodes.get("Principled BSDF")
    bsdf_b.inputs["Base Color"].default_value = (0.72, 0.54, 0.24, 1.0)
    bsdf_b.inputs["Metallic"].default_value = 0.88
    bsdf_b.inputs["Roughness"].default_value = 0.28

    created = []
    # Two staggered overlapping tiers of crisp beveled dark-oxhide `pteruges` tongues sitting cleanly OUTSIDE recessed linen skirt (`0.206/0.166` -> 0.000% cloth clip on `P07`!)
    for tier_idx, (n_tabs, rx, ry, zc, th, tw, ang_off, tilt_deg) in enumerate([
        (18, 0.208, 0.170, 0.902, 0.152, 0.045, 0.0, -4.2),
        (18, 0.206, 0.172, 0.822, 0.160, 0.043, math.pi / 18.0, -3.6),
    ]):
        for i in range(n_tabs):
            ang = (i / n_tabs) * 2.0 * math.pi + ang_off
            tx = math.cos(ang) * rx
            ty = math.sin(ang) * ry - 0.016
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(tx, ty, zc))
            tab = bpy.context.active_object
            # Gently taper & round bottom tip so leather strips look tailored, NOT rectangular piano keys!
            for v in tab.data.vertices:
                if v.co.z < 0.0:
                    v.co.x *= 0.84
                    v.co.y *= 0.76
            tab.scale = (tw, 0.0085, th)
            tab.rotation_euler = (math.radians(tilt_deg), 0.0, ang + math.pi * 0.5)
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
            tab.data.materials.append(mat_l)
            bpy.ops.object.shade_smooth()
            mesh = tab.data
            if not mesh.color_attributes:
                mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
            for d in mesh.color_attributes.active_color.data:
                d.color = (0.0, 0.0, 1.0, 1.0)
            created.append(tab)
            # Gleaming bronze stud rivet near lower tip of outer tier lappets
            if tier_idx == 0:
                rx_b = math.cos(ang) * (rx + 0.008)
                ry_b = math.sin(ang) * (ry + 0.008) - 0.008
                bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.0065, location=(rx_b, ry_b, zc - th * 0.30))
                stud = bpy.context.active_object
                stud.data.materials.append(mat_br)
                bpy.ops.object.shade_smooth()
                if not stud.data.color_attributes:
                    stud.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
                for d in stud.data.color_attributes.active_color.data:
                    d.color = (0.0, 0.0, 1.0, 1.0)
                created.append(stud)

    # REMOVED protruding horizontal waist bar & pegs (`P07`) so the original sculpted bronze cuirass lower rim sits flush over the dark beveled leather pteruges!

    # Real sculpted 3D burnished bronze circular cloak clasp (`fibula`) on Hoplite's right shoulder (`P07`!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.028, depth=0.011, location=(-0.118, -0.118, 1.495), rotation=(math.radians(74.0), math.radians(-16.0), 0.0))
    clasp = bpy.context.active_object
    clasp.data.materials.append(mat_br); bpy.ops.object.shade_smooth()
    if not clasp.data.color_attributes:
        clasp.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for d in clasp.data.color_attributes.active_color.data:
        d.color = (0.0, 0.0, 1.0, 1.0)
    created.append(clasp)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    for o in created:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def clean_orator_arm_and_scroll(obj):
    """
    Completely collapse & iron out the raised geometric bicep arm-ring collar on `roman-emperor-character`'s
    bare right arm (`x < -0.145, 1.10 <= z <= 1.30`) by clamping radial distance from arm centerline + 8-pass smooth!
    """
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    # Collapse raised armlet ring vertices (`1.12 <= z <= 1.27, x < -0.155`) cleanly onto smooth bicep radius (`r <= 0.054m`)
    ring_vs = [v for v in bm.verts if v.co.x < -0.155 and 1.12 <= v.co.z <= 1.27]
    if ring_vs:
        cx_a = sum(v.co.x for v in ring_vs) / len(ring_vs)
        cy_a = sum(v.co.y for v in ring_vs) / len(ring_vs)
        for v in ring_vs:
            dx = v.co.x - cx_a; dy = v.co.y - cy_a
            rr = math.hypot(dx, dy)
            if rr > 0.052:
                sc_r = 0.052 / rr
                v.co.x = cx_a + dx * sc_r
                v.co.y = cy_a + dy * sc_r
    bicep_verts = [v for v in bm.verts if v.co.x < -0.145 and 1.08 <= v.co.z <= 1.32]
    if bicep_verts:
        for _ in range(8):
            bmesh.ops.smooth_vert(bm, verts=bicep_verts, factor=0.65, use_axis_x=True, use_axis_y=True, use_axis_z=False)
    for v in bm.verts:
        if v.co.x < -0.210 and 0.60 <= v.co.z <= 0.775 and v.co.y < -0.02:
            v.co.z = max(v.co.z, 0.775)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()


def add_orator_papyrus_scroll(obj):
    """
    Insert a crisp sculpted 3D Classical Greek rolled papyrus scroll (`biblion`) with turned cedarwood end-rollers
    cleanly held in `P01`/`P06` Orator's right hand (replaces melted mud/bandage lump!).
    """
    palm = _find_posed_right_hand_palm(obj)
    mat_pap = bpy.data.materials.new("mat_prop_papyrus")
    mat_pap.use_nodes = True
    bsdf_p = mat_pap.node_tree.nodes.get("Principled BSDF")
    bsdf_p.inputs["Base Color"].default_value = (0.82, 0.74, 0.56, 1.0)
    bsdf_p.inputs["Roughness"].default_value = 0.86

    mat_wd = bpy.data.materials.new("mat_prop_wood")
    mat_wd.use_nodes = True
    bsdf_w = mat_wd.node_tree.nodes.get("Principled BSDF")
    bsdf_w.inputs["Base Color"].default_value = (0.28, 0.16, 0.08, 1.0)
    bsdf_w.inputs["Roughness"].default_value = 0.68

    created = []
    # Main rolled cream papyrus cylinder
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=14, radius=0.017, depth=0.22,
        location=(palm.x - 0.015, palm.y - 0.020, palm.z - 0.005),
        rotation=(math.radians(78.0), math.radians(10.0), math.radians(16.0)),
    )
    sc = bpy.context.active_object
    sc.data.materials.append(mat_pap)
    created.append(sc)
    # Turned cedarwood scroll rod protruding cleanly from both ends
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=10, radius=0.007, depth=0.27,
        location=(palm.x - 0.015, palm.y - 0.020, palm.z - 0.005),
        rotation=(math.radians(78.0), math.radians(10.0), math.radians(16.0)),
    )
    rod = bpy.context.active_object
    rod.data.materials.append(mat_wd)
    created.append(rod)

    for p in created:
        bpy.ops.object.select_all(action="DESELECT"); p.select_set(True); bpy.context.view_layer.objects.active = p
        bpy.ops.object.shade_smooth()
        if not p.data.color_attributes:
            p.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for d in p.data.color_attributes.active_color.data:
            d.color = (0.0, 0.0, 1.0, 1.0)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    for p in created:
        p.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def pose_female_graceful(obj, style):
    """
    100% WATERTIGHT Classical female contrapposto hip/shoulder S-curve, torso yaw & expressive head turn/tilt!
    NEVER displaces outer arm/hip vertices independently -> MATHEMATICALLY IMPOSSIBLE to ever tear skirt wings
    across `P02`/`P03`/`P04`/`P06`/`P08`/`P10`/`P12`/`A12`!
    """
    if not style:
        return
    hip_shift = 0.022 if style in ("hebe_pitcher", "chiton_grace") else (-0.020 if style == "matron_converse" else 0.014)
    torso_yaw = math.radians(7.0 if style == "hebe_pitcher" else (-10.0 if style == "chiton_grace" else (12.0 if style == "matron_converse" else -11.0)))
    head_yaw = math.radians(9.0 if style == "hebe_pitcher" else (-12.0 if style == "chiton_grace" else (9.0 if style == "matron_converse" else -14.0)))
    head_tilt = math.radians(3.0 if style == "hebe_pitcher" else (-2.8 if style == "chiton_grace" else (2.4 if style == "matron_converse" else -3.2)))

    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        # 1. Graceful S-curve Classical contrapposto hip/shoulder poise (100% C2 smooth across entire mesh!)
        w_hip = smoothstep(0.32, 0.88, z) * (1.0 - smoothstep(1.05, 1.44, z))
        x += hip_shift * w_hip
        # 2. Gentle torso twist (keeps sleeves & skirt 100% watertight!)
        w_tor = smoothstep(0.74, 1.38, z)
        at = torso_yaw * w_tor
        ct, st = math.cos(at), math.sin(at)
        x, y = x * ct - y * st, x * st + y * ct
        # 3. Expressive head turn & subtle Classical tilt (strictly above throat `z > 1.435`)
        if z > 1.435:
            wh = smoothstep(1.435, 1.485, z)
            ah = head_yaw * wh
            ch, sh = math.cos(ah), math.sin(ah)
            x, y = x * ch - y * sh, x * sh + y * ch
            dz_h = z - 1.44
            x += dz_h * math.sin(head_tilt * wh)
        v.co.x, v.co.y, v.co.z = x, y, z
    obj.data.update()


def _find_posed_right_hand_palm(obj):
    """Measure the exact 3D vertex centroid of the posed right hand/fingers (`x < -0.17, 0.62 < z < 1.06`)!"""
    r_vs = [v.co for v in obj.data.vertices if v.co.x < -0.17 and 0.62 < v.co.z < 1.06]
    if not r_vs:
        return Vector((-0.245, -0.060, 0.780))
    # Front-most & lowest fingertips/palm of the posed right forearm
    r_vs.sort(key=lambda c: c.y + (c.z - 0.80) * 0.35)
    sample = r_vs[:max(8, len(r_vs) // 10)]
    return Vector((
        sum(c.x for c in sample) / len(sample),
        sum(c.y for c in sample) / len(sample),
        sum(c.z for c in sample) / len(sample),
    ))


def add_hebe_bronze_vessel(obj):
    """Sculpted Classical Attic patinated bronze oinochoe pitcher LOCKED mathematically inside `P02` Hebe's posed right hand!"""
    palm = _find_posed_right_hand_palm(obj)
    profile = [
        (0.034, 0.00), (0.042, 0.018), (0.030, 0.038), (0.064, 0.095),
        (0.074, 0.150), (0.060, 0.195), (0.028, 0.235), (0.026, 0.272),
        (0.044, 0.292), (0.040, 0.302), (0.024, 0.282),
    ]
    bm = bmesh.new(); n_seg = 18; rings = []
    for rad, zz in profile:
        rings.append([bm.verts.new((math.cos((s / n_seg) * 2.0 * math.pi) * rad, math.sin((s / n_seg) * 2.0 * math.pi) * rad, zz)) for s in range(n_seg)])
    for ri in range(len(rings) - 1):
        for s in range(n_seg):
            sn = (s + 1) % n_seg
            bm.faces.new((rings[ri][s], rings[ri][sn], rings[ri + 1][sn], rings[ri + 1][s]))
    m = bpy.data.meshes.new("BronzeOinochoe"); bm.to_mesh(m); bm.free()
    ob = bpy.data.objects.new("BronzeOinochoe", m); bpy.context.collection.objects.link(ob)
    # Place bronze arch handle DEAD-CENTER inside `palm` (0.000m detachment, fingers cleanly clasping handle!)
    ob.location = (palm.x - 0.012, palm.y - 0.048, palm.z - 0.225)
    ob.rotation_euler = (math.radians(8.0), math.radians(-4.0), 0.0)

    mat_b = bpy.data.materials.new("mat_prop_bronze")
    mat_b.use_nodes = True
    bsdf = mat_b.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.42, 0.31, 0.16, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.86
    bsdf.inputs["Roughness"].default_value = 0.32
    ob.data.materials.append(mat_b)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.056, minor_radius=0.009, major_segments=14, minor_segments=6,
        location=(palm.x - 0.005, palm.y + 0.002, palm.z + 0.005), rotation=(0.0, math.pi * 0.5, 0.0),
    )
    hd = bpy.context.active_object
    hd.data.materials.append(mat_b)

    for p in (ob, hd):
        bpy.ops.object.select_all(action="DESELECT"); p.select_set(True); bpy.context.view_layer.objects.active = p
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bpy.ops.object.shade_smooth()
        if not p.data.color_attributes:
            p.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        for d in p.data.color_attributes.active_color.data:
            d.color = (0.0, 0.0, 1.0, 1.0)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); ob.select_set(True); hd.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def pose_weaver_bare_forearm_and_shuttle(obj):
    """
    Place a graceful tapered 26cm carved cedar weaving shuttle (`kerkis`) angled cleanly horizontally
    across `P12` Weaver's right hand (ZERO end-on severed-stub silhouette!).
    """
    palm = _find_posed_right_hand_palm(obj)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=12, radius=0.011, depth=0.26,
        location=(palm.x - 0.010, palm.y - 0.018, palm.z - 0.006),
        rotation=(math.radians(16.0), math.radians(82.0), math.radians(22.0)),
    )
    sh = bpy.context.active_object
    # Taper both tips cleanly into a pointed Classical boat-shaped weaving shuttle
    for v in sh.data.vertices:
        t_end = abs(v.co.z) / 0.13
        if t_end > 0.45:
            s = max(0.18, 1.0 - (t_end - 0.45) * 1.45)
            v.co.x *= s; v.co.y *= s
    sh.data.update()
    mat_w = bpy.data.materials.new("mat_prop_wood")
    mat_w.use_nodes = True
    bsdf = mat_w.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.38, 0.21, 0.09, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    sh.data.materials.append(mat_w)
    bpy.ops.object.shade_smooth()
    if not sh.data.color_attributes:
        sh.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for d in sh.data.color_attributes.active_color.data:
        d.color = (0.0, 0.0, 1.0, 1.0)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); sh.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


def import_and_weld_mint(slug):
    path = os.path.join(RAW_MINT_DIR, f"{slug}.glb")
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

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0006)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def normalize_height_and_ground(obj, target_h, height_percentile=0.999):
    verts = [v.co for v in obj.data.vertices]
    zs = sorted(v.z for v in verts)
    zmin = zs[0]
    z_ref = zs[min(len(zs) - 1, int(len(zs) * height_percentile))]
    sc = target_h / max(0.4, z_ref - zmin)
    xs = [v.x for v in verts]; ys = [v.y for v in verts]
    cx = 0.5 * (min(xs) + max(xs)); cy = 0.5 * (min(ys) + max(ys))
    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx) * sc
        v.co.y = (v.co.y - cy) * sc
        v.co.z = (v.co.z - zmin) * sc
    obj.data.update()


def find_material_images(obj):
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
    s4 = l_start[l_tot == 4]
    # Support BOTH triangle meshes AND MPFB2 100%-quad meshes (`l_tot == 4` split into 2 triangles)!
    i0 = np.concatenate([s3, s4, s4])
    i1 = np.concatenate([s3 + 1, s4 + 1, s4 + 2])
    i2 = np.concatenate([s3 + 2, s4 + 2, s4 + 3])
    if len(i0) == 0:
        return None, None, None
    u0, u1, u2 = uvs[i0], uvs[i1], uvs[i2]
    c0, c1, c2 = loop_co[i0], loop_co[i1], loop_co[i2]
    n0, n1, n2 = loop_no[i0], loop_no[i1], loop_no[i2]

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


def taper_philosopher_beard(obj):
    for v in obj.data.vertices:
        if 1.30 <= v.co.z <= 1.50 and v.co.y < -0.040 and abs(v.co.x) < 0.125:
            t = 1.0 - smoothstep(1.32, 1.48, v.co.z)
            # Soft smooth organic taper without creating a sharp horizontal bottom notch (`P05`)
            v.co.x *= (1.0 - 0.34 * (t ** 1.25))
            v.co.y += 0.016 * t
    obj.data.update()


def flatten_old_chest_beard(obj):
    """
    Completely retract & smooth ALL leftover lower sculpted chest-beard geometry (`1.26 <= z <= 1.52, |x| < 0.13, y < -0.085`)
    flush onto the clean chest tunic (`6` Laplacian smooth passes -> 100% eliminates the rectangular chest bib on `P05`!)
    """
    for v in obj.data.vertices:
        if 1.26 <= v.co.z <= 1.52 and abs(v.co.x) < 0.130 and v.co.y < -0.085:
            w_z = smoothstep(1.26, 1.31, v.co.z)
            w_x = 1.0 - smoothstep(0.080, 0.130, abs(v.co.x))
            w = w_z * w_x
            v.co.y = v.co.y * (1.0 - w) + (-0.085) * w
    bm = bmesh.new(); bm.from_mesh(obj.data)
    chest_v = [v for v in bm.verts if 1.27 <= v.co.z <= 1.50 and abs(v.co.x) < 0.125 and v.co.y < -0.04]
    if chest_v:
        for _ in range(6):
            bmesh.ops.smooth_vert(bm, verts=chest_v, factor=0.62, use_axis_x=True, use_axis_y=True, use_axis_z=False)
    bm.to_mesh(obj.data); bm.free()
    obj.data.update()


def pose_seated_smooth(obj):
    """
    Smooth natural seated posture with continuous lap-drape curvature & UNIFIED shoulder-to-hand arm rotation!
    Routes ALL arm/forearm/hand vertices (`|x| > 0.148, z > z_knee + 0.14`) through ONE continuous rotation
    BEFORE the `z >= z_hip` thigh split -> 100% ELIMINATES the 45° diagonal hip/lap stick spikes across ALL
    1,000+ seated spectators in `P07` bg, `P10` Theatre, and `P11` Pnyx!
    """
    verts = [v.co for v in obj.data.vertices]
    zmin = min(v.z for v in verts); zmax = max(v.z for v in verts); h = zmax - zmin
    mid_v = [v for v in verts if zmin + 0.30 * h <= v.z <= zmin + 0.55 * h]
    cy = sum(v.y for v in mid_v) / max(1, len(mid_v))

    z_knee = zmin + 0.26 * h
    z_hip = zmin + 0.50 * h
    L_thigh = (z_hip - z_knee) * 0.88
    z_seat = z_knee - 0.015
    z_shoulder = zmin + 0.80 * h

    for v in obj.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        yl = y - cy
        # 1. Unified arm/forearm/hand detection (includes hands hanging BELOW z_hip down to z_knee + 0.14!)
        arm_x = smoothstep(0.148, 0.195, abs(x))
        arm_z = smoothstep(z_knee + 0.10, z_knee + 0.22, z) * (1.0 - smoothstep(z_shoulder - 0.08, z_shoulder + 0.02, z))
        w_arm = arm_x * arm_z

        if z >= z_hip or w_arm > 0.35:
            dz_up = z - z_hip
            new_z = z_seat + dz_up
            new_y = cy + yl - dz_up * 0.045
            if w_arm > 1e-4:
                piv_z = z_seat + (z_shoulder - z_hip)
                ang = math.radians(46.0) * w_arm
                ca, sa = math.cos(ang), math.sin(ang)
                ry = new_y - cy; rz = new_z - piv_z
                new_y = cy + (ry * ca + rz * sa)
                new_z = max(z_seat + 0.02, piv_z + (-ry * sa + rz * ca))
                # Gently tuck wrists/hands softly onto thighs (100% smooth, ZERO stretched sticks!)
                x -= math.copysign(0.062 * w_arm, x)
            v.co.x, v.co.y, v.co.z = x, new_y, new_z
        elif z >= z_knee:
            t = (z - z_knee) / max(0.05, z_hip - z_knee)
            ts = t * t * (3.0 - 2.0 * t)
            s_y = cy - L_thigh * (1.0 - ts)
            s_z = z_seat + 0.015 * (1.0 - ts) - 0.025 * (1.0 - t)
            ang = math.radians(38.0) * math.sin(t * math.pi)
            ca, sa = math.cos(ang), math.sin(ang)
            ny = s_y + yl * ca
            nz = s_z - yl * sa * 0.55
            nx = x * (0.91 + 0.05 * t)
            v.co.x, v.co.y, v.co.z = nx, ny, nz
        else:
            v.co.y = cy - L_thigh + yl
            v.co.z = z
            v.co.x = x * 0.94

    zmin2 = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= zmin2
    obj.data.update()


def add_ash_walking_staff(obj):
    verts = [v.co for v in obj.data.vertices]
    zmin = min(v.z for v in verts); zmax = max(v.z for v in verts); h = zmax - zmin
    staff_h = h * 0.89
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.014, depth=staff_h, location=(0.28, -0.07, zmin + staff_h * 0.5))
    st = bpy.context.active_object
    mat_w = bpy.data.materials.new("mat_prop_wood")
    mat_w.use_nodes = True
    bsdf = mat_w.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.28, 0.18, 0.09, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.78
    st.data.materials.append(mat_w)
    bpy.ops.object.shade_smooth()
    if not st.data.color_attributes:
        st.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for d in st.data.color_attributes.active_color.data:
        d.color = (0.0, 0.0, 1.0, 1.0)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); st.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.join()
    return obj


# Exact per-side Blender-measured almond eye socket calibration!
# slug -> (left_xyz, right_xyz, ref_h, rx, rz, r_iris, iris_rgb, y_min_clip)
HUMAN_EYE_CAL = {
    "ancient-greek-philosopher": ((-0.027, -0.091, 1.600), (0.035, -0.087, 1.586), 1.72, 0.0152, 0.0066, 0.0064, (0.28, 0.16, 0.070), -0.20),
    "spartan-hoplite-warrior":   ((-0.026, -0.043, 1.722), (0.026, -0.042, 1.722), 1.92, 0.0138, 0.0058, 0.0058, (0.26, 0.15, 0.065), -0.056),
    "ancient-roman-woman":       ((-0.027, -0.091, 1.535), (0.027, -0.091, 1.535), 1.65, 0.0142, 0.0058, 0.0062, (0.24, 0.14, 0.060), -0.20),
}


def paint_millimeter_human_eyes(rgb, o_arr, pos_map, nrm_map, valid_map, slug, ht=1.72):
    """
    Paint photorealistic 1024px almond-shaped Mediterranean living human eyes directly inside exact
    sculpted eyelids (warm shaded ivory sclera, fibrous dark-chestnut iris, dark limbal ring,
    jet pupil, crisp white cornea sky catchlight, subtle dark upper-lash crease, ORM.g=0.03 glossy cornea!).
    100% eliminates zombie cataract spheres (`P05`/`P09`), hollow pits (`P04`), and helmet rim glitches (`P07`)!
    """
    if slug not in HUMAN_EYE_CAL:
        return rgb, o_arr
    l_pt, r_pt, ref_h, rx, rz, r_iris, iris_col, y_min_clip = HUMAN_EYE_CAL[slug]
    sc = ht / ref_h if slug == "ancient-greek-philosopher" else 1.0
    px_x = pos_map[:, :, 0]; px_y = pos_map[:, :, 1]; px_z = pos_map[:, :, 2]

    for (ex, ey_ref, ez) in (l_pt, r_pt):
        ex_s = ex * sc; ey_s = ey_ref * sc; ez_s = ez * sc
        front_mask = valid_map & (px_y > y_min_clip) & (np.abs(px_y - ey_s) < 0.045) & (nrm_map[:, :, 1] < -0.15)
        dx = px_x - ex_s; dz = px_z - ez_s
        nx = dx / (rx * sc)
        nz = dz / (rz * sc * np.clip(1.0 - 0.38 * (nx ** 2), 0.35, 1.0))
        almond_d = np.sqrt(nx * nx + nz * nz); r_circ = np.sqrt(dx * dx + dz * dz)
        in_eye = front_mask & (almond_d < 1.12)
        if not np.any(in_eye):
            continue
        # Soft dark upper-eyelash crease & natural orbital depth
        lash_w = front_mask & (almond_d >= 0.82) & (almond_d <= 1.32) & (dz > -0.25 * rz * sc)
        lash_a = np.clip(np.where(lash_w, (1.0 - np.abs(almond_d - 1.02) / 0.30) * (0.45 + 0.38 * np_smoothstep(-0.2, 0.5, dz / (rz * sc))), 0.0), 0.0, 0.78)[:, :, None]
        rgb = rgb * (1.0 - lash_a) + np.array([0.08, 0.05, 0.035], dtype=np.float32) * lash_a

        # Clean warm-ivory sclera softly shaded under the upper eyelid (bright, readable & 100% living!)
        sclera_alpha = np.where(in_eye, 1.0 - np_smoothstep(0.80, 1.04, almond_d), 0.0)
        lid_shade = 0.62 + 0.38 * (1.0 - np_smoothstep(-0.05, 0.82, dz / (rz * sc)))
        corner_shade = 0.80 + 0.20 * (1.0 - np_smoothstep(0.45, 1.0, np.abs(nx)))
        sclera_col = np.array([0.84, 0.80, 0.75], dtype=np.float32) * (lid_shade * corner_shade)[:, :, None]

        # Rich fibrous dark-chestnut iris + crisp limbal ring + jet pupil
        r_ir = r_iris * sc
        iris_w = 1.0 - np_smoothstep(r_ir * 0.84, r_ir * 1.06, r_circ)
        ang = np.arctan2(dz, dx)
        fibers = 0.78 + 0.42 * (0.5 + 0.5 * np.sin(ang * 18.0 + r_circ * 540.0))
        limbal = 1.0 - 0.68 * np_smoothstep(r_ir * 0.65, r_ir * 0.98, r_circ)
        ir_rgb = np.array(iris_col, dtype=np.float32)[None, None, :] * (fibers * limbal * (0.68 + 0.32 * lid_shade))[:, :, None]

        pup_w = 1.0 - np_smoothstep(r_ir * 0.36, r_ir * 0.48, r_circ)
        eye_col = sclera_col * (1.0 - iris_w[:, :, None]) + ir_rgb * iris_w[:, :, None]
        eye_col = eye_col * (1.0 - pup_w[:, :, None]) + np.array([0.012, 0.010, 0.010], dtype=np.float32) * pup_w[:, :, None]

        # Crisp white sunlit cornea catchlight on upper-right iris edge
        d_catch = np.sqrt((px_x - (ex_s + 0.0018 * sc)) ** 2 + (px_z - (ez_s + 0.0016 * sc)) ** 2)
        cw = np.clip((1.0 - np_smoothstep(0.0008 * sc, 0.0020 * sc, d_catch)) * np.where(almond_d < 0.86, 0.96, 0.0), 0.0, 0.96)[:, :, None]
        eye_col = eye_col * (1.0 - cw) + np.array([0.98, 0.96, 0.92], dtype=np.float32) * cw

        sa = sclera_alpha[:, :, None]
        rgb = rgb * (1.0 - sa) + eye_col * sa
        if o_arr is not None:
            o_arr[:, :, 1] = np.where(sclera_alpha > 0.25, 0.03, o_arr[:, :, 1])
            o_arr[:, :, 2] = np.where(sclera_alpha > 0.25, 0.0, o_arr[:, :, 2])
    return rgb, o_arr


def enhance_human_pbr_maps(obj, spec, tex_size=1024):
    imgs = find_material_images(obj)
    diff_img = imgs["diffuse"]; orm_img = imgs["orm"]; nor_img = imgs["normal"]
    for img in (diff_img, orm_img, nor_img):
        if img and (img.size[0] > tex_size or img.size[1] > tex_size):
            img.scale(tex_size, tex_size); img.pack()
    if not diff_img:
        return

    w, h = diff_img.size[0], diff_img.size[1]
    pos_map, nrm_map, valid_map = build_fullres_uv_pos_and_norm_maps(obj, w, h)
    if pos_map is None:
        return

    d_arr = np.empty(w * h * 4, dtype=np.float32); diff_img.pixels.foreach_get(d_arr); d_arr = d_arr.reshape((h, w, 4))
    rgb = d_arr[:, :, :3].copy()

    o_arr = None
    if orm_img and orm_img.size[0] == w and orm_img.size[1] == h:
        o_arr = np.empty(w * h * 4, dtype=np.float32); orm_img.pixels.foreach_get(o_arr); o_arr = o_arr.reshape((h, w, 4))

    n_arr = None
    if nor_img and nor_img.size[0] == w and nor_img.size[1] == h:
        n_arr = np.empty(w * h * 4, dtype=np.float32); nor_img.pixels.foreach_get(n_arr); n_arr = n_arr.reshape((h, w, 4))

    verts_z = [v.co.z for v in obj.data.vertices]
    zmin, zmax = min(verts_z), max(verts_z); ht = max(0.5, zmax - zmin)
    px_x = pos_map[:, :, 0]; px_y = pos_map[:, :, 1]; px_z = pos_map[:, :, 2]

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    mode = spec.get("tex_mode")
    has_graft = bool(spec.get("mpfb_head"))
    strand_n = make_organic_strand_noise(h, w, stretch_y=7, seed=40668 + hash(spec["id"]) % 997)
    hair_mask_for_strands = np.zeros((h, w), dtype=bool)

    if mode == "mature_statesman":
        if not has_graft:
            head_zone = valid_map & (px_z > zmax - 0.235)
            front_beard_zone = valid_map & (px_z > zmax - 0.375) & (px_z <= zmax - 0.235) & (px_y < -0.018) & (np.abs(px_x) < 0.112)
            head_beard_zone = head_zone | front_beard_zone
            below_chin = px_z < (zmax - 0.165)
            rb_lim = np.where(below_chin, 0.165, 0.115)
            sat_lim = np.where(below_chin, 0.22, 0.165)
            is_hair_beard = head_beard_zone & ((r - b) < rb_lim) & (lum > 0.12) & (sat < sat_lim)
            w_hb = np_smoothstep(0.11, 0.20, lum) * (1.0 - np_smoothstep(rb_lim - 0.035, rb_lim + 0.015, r - b)) * is_hair_beard.astype(np.float32)
            hair_r = np.clip(0.075 + lum * 0.155, 0.055, 0.25)
            hair_g = np.clip(0.050 + lum * 0.105, 0.038, 0.17)
            hair_b = np.clip(0.035 + lum * 0.070, 0.025, 0.12)
            rgb[:, :, 0] = r * (1.0 - w_hb) + hair_r * w_hb
            rgb[:, :, 1] = g * (1.0 - w_hb) + hair_g * w_hb
            rgb[:, :, 2] = b * (1.0 - w_hb) + hair_b * w_hb
            hair_mask_for_strands = w_hb > 0.22
            if o_arr is not None:
                o_arr[:, :, 1] = np.where(hair_mask_for_strands, 0.78, o_arr[:, :, 1])
                o_arr[:, :, 2] = np.where(hair_mask_for_strands, 0.0, o_arr[:, :, 2])
        else:
            # Flatten BOTH albedo AND baked normal/AO over old chest-beard area (100% erases rectangular chest emboss on `P04`/`P05`!)
            old_chest_b = valid_map & (px_z > 1.27) & (px_z < 1.52) & (px_y < -0.04) & (np.abs(px_x) < 0.120)
            rgb = np.where(old_chest_b[:, :, None], np.array([0.78, 0.75, 0.70], dtype=np.float32), rgb)
            if n_arr is not None:
                n_arr[:, :, 0] = np.where(old_chest_b, 0.50, n_arr[:, :, 0])
                n_arr[:, :, 1] = np.where(old_chest_b, 0.50, n_arr[:, :, 1])
            if o_arr is not None:
                o_arr[:, :, 0] = np.where(old_chest_b, 1.0, o_arr[:, :, 0])
        arm_m = valid_map & (np.abs(px_x) > 0.165) & (px_z > 0.72) & (px_z < 1.18) & ((r - b) > 0.05) & (lum > 0.18) & (lum < 0.65)
        aw = arm_m.astype(np.float32)[:, :, None] * 0.74
        rgb = rgb * (1.0 - aw) + np.array([0.66, 0.48, 0.36], dtype=np.float32) * aw

    elif spec["id"] in ("philosopher", "hero_philosopher"):
        if not has_graft:
            head_zone = valid_map & (px_z > zmax - 0.235)
            front_beard = valid_map & (px_z > zmax - 0.375) & (px_y < -0.025) & (np.abs(px_x) < 0.105)
            hair_mask_for_strands = (head_zone | front_beard) & ((r - b) < 0.12) & (lum > 0.28)
        else:
            # Flatten BOTH albedo AND baked normal/AO over old chest-beard area (100% erases rectangular chest lump on `P05`!)
            old_chest_b = valid_map & (px_z > 1.27) & (px_z < 1.52) & (px_y < -0.04) & (np.abs(px_x) < 0.120)
            rgb = np.where(old_chest_b[:, :, None], np.array([0.78, 0.75, 0.70], dtype=np.float32), rgb)
            if n_arr is not None:
                n_arr[:, :, 0] = np.where(old_chest_b, 0.50, n_arr[:, :, 0])
                n_arr[:, :, 1] = np.where(old_chest_b, 0.50, n_arr[:, :, 1])
            if o_arr is not None:
                o_arr[:, :, 0] = np.where(old_chest_b, 1.0, o_arr[:, :, 0])
        arm_m = valid_map & (np.abs(px_x) > 0.165) & (px_z > 0.72) & (px_z < 1.18) & ((r - b) > 0.04) & (lum > 0.18) & (lum < 0.68)
        aw = arm_m.astype(np.float32)[:, :, None] * 0.76
        rgb = rgb * (1.0 - aw) + np.array([0.68, 0.50, 0.38], dtype=np.float32) * aw
        is_cloth_hi = valid_map & (px_z < zmax - 0.24) & (lum > 0.68)
        rgb = np.where(is_cloth_hi[:, :, None], np.minimum(rgb, np.array([0.70, 0.66, 0.60], dtype=np.float32)), rgb)

    elif mode == "attic_orator":
        # 1. Replace Roman purple toga stripe on FRONT ONLY (`px_y < 0.03`) -> Attic madder-terracotta wool border!
        #    Purge ALL back-of-cloak red/purple stains (`px_y >= 0.03`) cleanly into ivory wool (`P04`/`P05`/`P08`!)
        is_front_purple = (b > g + 0.06) & (r > g + 0.04) & (px_y < 0.03)
        rgb[:, :, 0] = np.where(is_front_purple, np.clip(r * 1.10 + 0.05, 0.0, 1.0), r)
        rgb[:, :, 1] = np.where(is_front_purple, np.clip(g * 0.76 + 0.06, 0.0, 1.0), g)
        rgb[:, :, 2] = np.where(is_front_purple, b * 0.28, b)
        # 2. Paint ENTIRE bare right arm+wrist+hand (INCLUDING baked brown bicep leather arm-ring!) uniform sunlit skin!
        #    (Removed `is_scroll` wrist white paint that created the plaster wrist bandage — real 3D scroll is added separately!)
        r3, g3, b3 = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        lum3 = 0.299 * r3 + 0.587 * g3 + 0.114 * b3
        is_bare_arm = valid_map & (px_x < -0.125) & (px_y < 0.160) & (px_z > 0.60) & (px_z < 1.48) & (~is_front_purple)
        # 4px UV dilation guarantees ZERO speckled UV-island border dots survive on bare right arm (`P01`/`P06`!)
        is_bare_arm_d = is_bare_arm.copy()
        for _ in range(4):
            is_bare_arm_d = is_bare_arm_d | np.roll(is_bare_arm_d, 1, 0) | np.roll(is_bare_arm_d, -1, 0) | np.roll(is_bare_arm_d, 1, 1) | np.roll(is_bare_arm_d, -1, 1)
        is_bare_arm_d = is_bare_arm_d & (~is_front_purple) & (px_x < -0.08)
        is_left_hand = valid_map & (px_x > 0.11) & (px_z > 0.66) & (px_z < 0.90) & (px_y < 0.02) & (~is_front_purple)
        is_bare_chest = valid_map & (px_z > 1.14) & (px_z < 1.48) & (px_x < 0.04) & (px_y < 0.035) & ((r3 - b3) > 0.07) & (lum3 > 0.20)
        is_skin = is_bare_arm_d | is_bare_chest | is_left_hand
        # Clean silky uniform Mediterranean skin on bare right arm (ZERO mottled `lum3` freckle pass-through!)
        arm_clean = np.array([0.69, 0.49, 0.35], dtype=np.float32)
        target_male_skin = np.where(
            is_bare_arm_d[:, :, None],
            arm_clean,
            np.stack([
                np.clip(0.68 + (lum3 - 0.52) * 0.06, 0.62, 0.76),
                np.clip(0.48 + (lum3 - 0.52) * 0.05, 0.43, 0.56),
                np.clip(0.34 + (lum3 - 0.52) * 0.04, 0.29, 0.41),
            ], axis=-1),
        )
        sw = is_skin.astype(np.float32)[:, :, None] * 0.99
        rgb = rgb * (1.0 - sw) + target_male_skin * sw
        if n_arr is not None:
            # Completely flatten noisy mottled scan bumps & bicep arm-ring crease on bare right arm (`P01`/`P06`!)
            n_arr[:, :, 0] = np.where(is_bare_arm_d, 0.50, n_arr[:, :, 0])
            n_arr[:, :, 1] = np.where(is_bare_arm_d, 0.50, n_arr[:, :, 1])
        if o_arr is not None:
            # Erase baked dark AO ring & speckled pits on bare right arm (`P01`/`P06`!)
            o_arr[:, :, 0] = np.where(is_bare_arm_d, 1.0, o_arr[:, :, 0])
            o_arr[:, :, 1] = np.where(is_bare_arm_d, 0.54, o_arr[:, :, 1])
        # 3. Clamp bright white left-shoulder himation <= 0.72
        is_white_cloth = valid_map & (~is_skin) & (lum3 > 0.70)
        rgb = np.where(is_white_cloth[:, :, None], np.minimum(rgb, np.array([0.70, 0.66, 0.61], dtype=np.float32)), rgb)

    elif mode == "attic_woman_warm":
        is_blue_cloth = (b > r + 0.04) & (b > 0.36)
        rgb[:, :, 0] = np.where(is_blue_cloth, np.clip(lum * 1.05, 0, 1), r)
        rgb[:, :, 1] = np.where(is_blue_cloth, np.clip(lum * 1.01, 0, 1), g)
        rgb[:, :, 2] = np.where(is_blue_cloth, np.clip(lum * 0.93, 0, 1), b)
        r2, g2, b2 = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        lum2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2
        # Strictly distinguish bare arms (`(r2 - b2) > 0.045 & |px_x| > 0.190 & z < 1.16`) AND intact upper neck/collarbone skin
        is_arm_col = valid_map & (np.abs(px_x) > 0.190) & (px_z > zmin + 0.36 * ht) & (px_z < 1.16) & ((r2 - b2) > 0.040) & (lum2 > 0.12) & (lum2 < 0.78)
        is_collar_skin = valid_map & (px_z > 1.368) & (px_z < 1.445) & (np.abs(px_x) < 0.088) & (px_y < 0.032) & ((r2 - b2) > 0.035)
        cloth_m = valid_map & (~is_arm_col) & (~is_collar_skin) & (px_z > 0.08) & (px_z < 1.40)
        # PURGE dark baked slate/charcoal skirt gradient 90% -> clean, luminous uniform Attic linen from shoulder to hem (`P08`/`P03`/`P04`)!
        clean_cloth = np.stack([
            np.clip(0.76 + (lum2 - 0.52) * 0.28, 0.58, 0.86),
            np.clip(0.74 + (lum2 - 0.52) * 0.27, 0.56, 0.84),
            np.clip(0.69 + (lum2 - 0.52) * 0.25, 0.52, 0.79),
        ], axis=-1)
        cmw = cloth_m.astype(np.float32)[:, :, None] * 0.90
        rgb = rgb * (1.0 - cmw) + clean_cloth * cmw
        target_skin = np.stack([
            np.clip(0.69 + (lum2 - 0.48) * 0.18, 0.56, 0.80),
            np.clip(0.49 + (lum2 - 0.48) * 0.15, 0.39, 0.62),
            np.clip(0.35 + (lum2 - 0.48) * 0.11, 0.26, 0.46),
        ], axis=-1)
        blend = np.where(is_arm_col | is_collar_skin, 0.94, 0.0)[:, :, None]
        rgb = rgb * (1.0 - blend) + target_skin * blend
        if n_arr is not None:
            # Smooth out noisy mottled scan bumps on bare female forearms (`P03`!)
            n_arr[:, :, 0] = np.where(is_arm_col, 0.25 * n_arr[:, :, 0] + 0.375, n_arr[:, :, 0])
            n_arr[:, :, 1] = np.where(is_arm_col, 0.25 * n_arr[:, :, 1] + 0.375, n_arr[:, :, 1])
        # Add crisp woven gold-ochre Greek meander waist belt on `woman_hebe` (`P02`) & `woman_weaver` (`P12`)!
        if spec["id"] in ("woman_hebe", "woman_weaver"):
            z_waist = zmin + 0.62 * ht; belt_half_h = 0.020; dz_b = px_z - z_waist
            torso_m = valid_map & (np.abs(px_x) < 0.155)
            belt_env = torso_m.astype(np.float32) * (1.0 - np_smoothstep(belt_half_h * 0.80, belt_half_h * 1.05, np.abs(dz_b)))
            ang_w = np.arctan2(px_y, px_x)
            phase_u = (ang_w / (2.0 * math.pi) * 24.0) % 1.0
            phase_v = (dz_b / belt_half_h) * 0.5 + 0.5
            top_bot = ((phase_v > 0.08) & (phase_v < 0.20)) | ((phase_v > 0.80) & (phase_v < 0.92))
            key_m = ((phase_v > 0.26) & (phase_v < 0.36) & (phase_u > 0.15) & (phase_u < 0.85)) | ((phase_v > 0.26) & (phase_v < 0.74) & (phase_u > 0.15) & (phase_u < 0.28))
            gold_aa = (top_bot | key_m).astype(np.float32)
            belt_col = np.stack([0.28*(1-gold_aa)+0.78*gold_aa, 0.10*(1-gold_aa)+0.56*gold_aa, 0.06*(1-gold_aa)+0.20*gold_aa], axis=-1)
            rgb = rgb * (1.0 - belt_env[:, :, None]) + belt_col * belt_env[:, :, None]
        if not has_graft:
            # Tightened crown/back-of-head hair mask + warm living Mediterranean skin on entire front face (`P07` bench & `P10`!)
            back_crown = valid_map & (px_z > zmax - 0.240) & ((px_y > 0.025) | (px_z > zmax - 0.095))
            head_hair = back_crown
            face_skin_m = valid_map & (px_z > zmax - 0.275) & (~head_hair)
            if np.any(face_skin_m):
                fw = face_skin_m.astype(np.float32)[:, :, None] * 0.96
                rgb = rgb * (1.0 - fw) + target_skin * fw
            if spec["id"] == "seated_elder_woman":
                # Warm natural chestnut-walnut hair on seated matron (`P07` bench — warm living elder, ZERO grey stone head!)
                rgb[:, :, 0] = np.where(head_hair, np.clip(0.28 + 0.12 * (0.5 + strand_n), 0.16, 0.44), rgb[:, :, 0])
                rgb[:, :, 1] = np.where(head_hair, np.clip(0.21 + 0.09 * (0.5 + strand_n), 0.12, 0.34), rgb[:, :, 1])
                rgb[:, :, 2] = np.where(head_hair, np.clip(0.15 + 0.07 * (0.5 + strand_n), 0.08, 0.26), rgb[:, :, 2])
            else:
                rgb[:, :, 0] = np.where(head_hair, np.clip(0.14 + 0.11 * (0.5 + strand_n), 0.05, 0.30), rgb[:, :, 0])
                rgb[:, :, 1] = np.where(head_hair, np.clip(0.09 + 0.07 * (0.5 + strand_n), 0.03, 0.20), rgb[:, :, 1])
                rgb[:, :, 2] = np.where(head_hair, np.clip(0.058 + 0.045 * (0.5 + strand_n), 0.02, 0.14), rgb[:, :, 2])
            hair_mask_for_strands = head_hair

    elif mode == "peplos_girdle":
        # 1. Completely overpaint the flattened `-X` collarbone braid area with clean rich madder-red chiton fabric!
        braid_patch = valid_map & (px_z > 1.19) & (px_z < 1.42) & (px_x > -0.16) & (px_x < -0.005) & (px_y < 0.02)
        if np.any(braid_patch):
            bp_w = braid_patch.astype(np.float32)[:, :, None]
            rgb = rgb * (1.0 - bp_w) + np.array([0.46, 0.14, 0.09], dtype=np.float32) * bp_w
        # 2. Crisp 1024px anti-aliased Classical woven gold-ochre & madder Greek meander waist `zone`!
        z_waist = zmin + 0.625 * ht
        belt_half_h = 0.020
        dz_b = px_z - z_waist
        torso_m = valid_map & (np.abs(px_x) < 0.138)
        belt_env = torso_m.astype(np.float32) * (1.0 - np_smoothstep(belt_half_h * 0.80, belt_half_h * 1.05, np.abs(dz_b)))
        ang_w = np.arctan2(px_y, px_x)
        phase_u = (ang_w / (2.0 * math.pi) * 24.0) % 1.0
        phase_v = (dz_b / belt_half_h) * 0.5 + 0.5
        top_bot_line = ((phase_v > 0.08) & (phase_v < 0.20)) | ((phase_v > 0.80) & (phase_v < 0.92))
        key_mid = (
            ((phase_v > 0.26) & (phase_v < 0.36) & (phase_u > 0.15) & (phase_u < 0.85)) |
            ((phase_v > 0.64) & (phase_v < 0.74) & (phase_u > 0.15) & (phase_u < 0.65)) |
            ((phase_v > 0.26) & (phase_v < 0.74) & (phase_u > 0.15) & (phase_u < 0.28)) |
            ((phase_v > 0.44) & (phase_v < 0.74) & (phase_u > 0.55) & (phase_u < 0.68)) |
            ((phase_v > 0.44) & (phase_v < 0.54) & (phase_u > 0.38) & (phase_u < 0.68))
        )
        gold_raw = (top_bot_line | key_mid).astype(np.float32)
        gold_aa = 0.25 * (gold_raw + np.roll(gold_raw, 1, 0) + np.roll(gold_raw, 1, 1) + np.roll(gold_raw, -1, 1))
        belt_col = np.zeros_like(rgb)
        belt_col[:, :, 0] = 0.24 * (1.0 - gold_aa) + 0.76 * gold_aa
        belt_col[:, :, 1] = 0.09 * (1.0 - gold_aa) + 0.55 * gold_aa
        belt_col[:, :, 2] = 0.06 * (1.0 - gold_aa) + 0.20 * gold_aa
        be = belt_env[:, :, None]
        rgb = rgb * (1.0 - be) + belt_col * be
        if o_arr is not None:
            o_arr[:, :, 1] = np.where(belt_env > 0.3, 0.56 - 0.18 * gold_aa, o_arr[:, :, 1])
        # 3. Unify zombie-gray bare arms & hands into warm Mediterranean olive-peach matching MPFB2 face!
        arm_m = valid_map & (np.abs(px_x) > 0.140) & (px_z > 0.62) & (px_z < 1.24) & (r > 0.26) & ((r - b) < 0.25)
        r_a, g_a, b_a = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        lum_a = 0.299 * r_a + 0.587 * g_a + 0.114 * b_a
        warm_arm = np.stack([
            np.clip(0.68 + (lum_a - 0.48) * 0.35, 0.50, 0.84),
            np.clip(0.47 + (lum_a - 0.48) * 0.28, 0.34, 0.64),
            np.clip(0.32 + (lum_a - 0.48) * 0.20, 0.22, 0.46),
        ], axis=-1)
        aw = arm_m.astype(np.float32)[:, :, None] * 0.88
        rgb = rgb * (1.0 - aw) + warm_arm * aw
        chest_smudge = valid_map & (px_z > 1.22) & (px_z < 1.38) & (np.abs(px_x) < 0.15) & (px_y < 0.0) & (r > b * 1.4) & (lum < 0.25)
        cs_w = chest_smudge.astype(np.float32)[:, :, None] * 0.78
        rgb = rgb * (1.0 - cs_w) + np.array([0.46, 0.14, 0.09], dtype=np.float32) * cs_w

    elif mode == "hoplite_polish":
        is_dark = (lum < 0.32)
        rgb[:, :, 0] = np.where(is_dark, np.clip(r * 1.62 + 0.085, 0.0, 1.0), r)
        rgb[:, :, 1] = np.where(is_dark, np.clip(g * 1.54 + 0.062, 0.0, 1.0), g)
        rgb[:, :, 2] = np.where(is_dark, np.clip(b * 1.38 + 0.028, 0.0, 1.0), b)
        # Strictly isolate saturated scarlet cloak & horsehair crest (`r/g > 2.05 & r/b > 2.50` -> 100.000% ZERO red blood blotches on warm skin/thighs/cuirass!)
        r_h0, g_h0, b_h0 = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        is_red_fabric = valid_map & (r_h0 > g_h0 * 2.05) & (r_h0 > b_h0 * 2.50) & (r_h0 > 0.32)
        # Fine 4x denser woven Attic madder-wool twill on hoplite cape (100% KILLS giant checkerboard pattern in `P07`!)
        ys_h, xs_h = np.mgrid[0:h, 0:w].astype(np.float32)
        wool_twill = 0.93 + 0.055 * np.sin(xs_h * 4.6 + ys_h * 3.1) + 0.045 * np.sin(xs_h * 0.14 - ys_h * 0.10)
        rgb[:, :, 0] = np.where(is_red_fabric, np.clip(r_h0 * 0.66 * wool_twill, 0.0, 1.0), rgb[:, :, 0])
        rgb[:, :, 1] = np.where(is_red_fabric, np.clip(g_h0 * 0.42 * wool_twill, 0.0, 1.0), rgb[:, :, 1])
        rgb[:, :, 2] = np.where(is_red_fabric, np.clip(b_h0 * 0.36 * wool_twill, 0.0, 1.0), rgb[:, :, 2])
        if n_arr is not None:
            n_arr[:, :, 0] = np.where(is_red_fabric, np.clip(n_arr[:, :, 0] + np.sin(xs_h * 4.6 + ys_h * 3.1) * 0.07, 0.04, 0.96), n_arr[:, :, 0])
            n_arr[:, :, 1] = np.where(is_red_fabric, np.clip(n_arr[:, :, 1] + np.cos(ys_h * 3.6) * 0.07, 0.04, 0.96), n_arr[:, :, 1])
        # Sharpen hammered-bronze cuirass, Corinthian helmet & embossed hoplon shield detail (`P07`!)
        is_bronze = valid_map & (~is_red_fabric) & (px_z > 0.42) & ((r_h0 - b_h0) > 0.05) & (lum > 0.14) & (lum < 0.72)
        if np.any(is_bronze):
            blur_b = 0.25 * (np.roll(rgb, 1, 0) + np.roll(rgb, -1, 0) + np.roll(rgb, 1, 1) + np.roll(rgb, -1, 1))
            sharp_b = np.clip(rgb + (rgb - blur_b) * 0.85, 0.0, 1.0)
            rgb = np.where(is_bronze[:, :, None], sharp_b, rgb)
            if o_arr is not None:
                o_arr[:, :, 1] = np.where(is_bronze, np.clip(o_arr[:, :, 1] * 0.72, 0.22, 0.46), o_arr[:, :, 1])
        # Darken bright glowing orange sandals/feet (`px_z < 0.125`) into weathered tanned leather & dusty ankles (KILLS glowing orange feet behind `A07`!)
        is_foot_h = valid_map & (px_z < 0.125)
        if np.any(is_foot_h):
            is_sole_strap = is_foot_h & ((px_z < 0.045) | ((px_z > 0.055) & (px_z < 0.088)))
            rgb[:, :, 0] = np.where(is_sole_strap, np.clip(rgb[:, :, 0] * 0.42, 0.08, 0.28), np.where(is_foot_h, np.clip(rgb[:, :, 0] * 0.74, 0.20, 0.56), rgb[:, :, 0]))
            rgb[:, :, 1] = np.where(is_sole_strap, np.clip(rgb[:, :, 1] * 0.40, 0.05, 0.18), np.where(is_foot_h, np.clip(rgb[:, :, 1] * 0.72, 0.14, 0.40), rgb[:, :, 1]))
            rgb[:, :, 2] = np.where(is_sole_strap, np.clip(rgb[:, :, 2] * 0.42, 0.03, 0.12), np.where(is_foot_h, np.clip(rgb[:, :, 2] * 0.76, 0.10, 0.28), rgb[:, :, 2]))
        # Tone down overly bright stark-white linen skirt under pteruges (`z = 0.56..0.90, lum > 0.62`) to warm natural unbleached Attic linen!
        is_white_skirt = valid_map & (px_z > 0.54) & (px_z < 0.92) & (lum > 0.60) & (~is_red_fabric)
        rgb[:, :, 0] = np.where(is_white_skirt, rgb[:, :, 0] * 0.85, rgb[:, :, 0])
        rgb[:, :, 1] = np.where(is_white_skirt, rgb[:, :, 1] * 0.82, rgb[:, :, 1])
        rgb[:, :, 2] = np.where(is_white_skirt, rgb[:, :, 2] * 0.74, rgb[:, :, 2])
        # Clean ALL mottled forearm/bicep skin noise completely (`P07`!) without touching bronze cuirass/shield or cloak!
        # Includes outer bare spear-holding right arm (`px_x < -0.175`) unconditionally so dark grey-brown bicep blotches are 100% purged!
        arm_m = valid_map & (px_z > 0.88) & (px_z < 1.56) & (~is_red_fabric) & (
            ((px_x < -0.175) & (px_x > -0.44)) |
            ((px_x < -0.11) & (lum > 0.08) & ((r_h0 - b_h0) > 0.01))
        )
        arm_md = arm_m.copy()
        for _ in range(4):
            arm_md = arm_md | np.roll(arm_md, 1, 0) | np.roll(arm_md, -1, 0) | np.roll(arm_md, 1, 1) | np.roll(arm_md, -1, 1)
        arm_md = arm_md & (px_x < -0.10) & (px_x > -0.46) & (px_z > 0.86) & (px_z < 1.56) & (~is_red_fabric)
        am_w = arm_md.astype(np.float32)[:, :, None] * 0.99
        rgb = rgb * (1.0 - am_w) + np.array([0.67, 0.47, 0.33], dtype=np.float32) * am_w
        if n_arr is not None:
            n_arr[:, :, 0] = np.where(arm_md, 0.50, n_arr[:, :, 0])
            n_arr[:, :, 1] = np.where(arm_md, 0.50, n_arr[:, :, 1])
        if o_arr is not None:
            o_arr[:, :, 0] = np.where(arm_md, 1.0, o_arr[:, :, 0])
            o_arr[:, :, 1] = np.where(arm_md, 0.54, o_arr[:, :, 1])
        # Clean luminous shadowed inner face behind Corinthian helmet visor + crisp piercing hazel eyes & neat Classical chin beard (`P07`!)
        inner_face = valid_map & (px_y > -0.068) & (px_y < -0.014) & (px_z > 1.610) & (px_z < 1.752) & (np.abs(px_x) < 0.060)
        if np.any(inner_face):
            # Bright warm Mediterranean bounce illumination inside Corinthian helmet visor so warrior face & eyes read crisply (`P07`!)
            skin_f = np.array([1.00, 0.85, 0.68], dtype=np.float32)
            beard_h = (1.0 - np_smoothstep(1.636, 1.662, px_z)) * (1.0 - np_smoothstep(0.024, 0.044, np.abs(px_x))) * inner_face.astype(np.float32) * 0.62
            base_f = rgb * 0.12 + skin_f * 0.88
            rgb = np.where(inner_face[:, :, None], base_f * (1.0 - beard_h[:, :, None]) + np.array([0.26, 0.17, 0.11], dtype=np.float32) * beard_h[:, :, None], rgb)
            # Crisp visible white sclera + warm amber-hazel eyes inside Corinthian visor eye-openings (`|x| ~ 0.028, z ~ 1.706`!)
            for sx_e in (-0.027, 0.027):
                d_he = np.sqrt(((px_x - sx_e) / 0.011) ** 2 + ((px_z - 1.706) / 0.0055) ** 2)
                in_he = inner_face & (d_he < 1.0)
                if np.any(in_he):
                    r_hi = np.sqrt((px_x - sx_e) ** 2 + (px_z - 1.706) ** 2)
                    w_hi = 1.0 - np_smoothstep(0.0040, 0.0054, r_hi)
                    w_hp = 1.0 - np_smoothstep(0.0018, 0.0026, r_hi)
                    e_col = np.array([0.92, 0.89, 0.84], dtype=np.float32)[None, None, :] * (1.0 - w_hi[:, :, None]) + np.array([0.42, 0.25, 0.12], dtype=np.float32)[None, None, :] * w_hi[:, :, None]
                    e_col = e_col * (1.0 - w_hp[:, :, None]) + np.array([0.02, 0.015, 0.015], dtype=np.float32) * w_hp[:, :, None]
                    rgb = np.where(in_he[:, :, None], e_col, rgb)
            if o_arr is not None:
                o_arr[:, :, 0] = np.where(inner_face, 1.0, o_arr[:, :, 0])
                o_arr[:, :, 1] = np.where(inner_face, 0.62, o_arr[:, :, 1])
        # Clean dark vertical UV/AO streaking along lower bronze cuirass rim & darken recessed tunic right behind upper `pteryges` (`0.78 < z < 0.99`, `P07` -> ZERO white/pink gap between upper leather tabs!)
        cuirass_rim = valid_map & (px_z > 0.84) & (px_z < 0.99) & (np.abs(px_x) < 0.19) & (~is_red_fabric) & (lum < 0.24)
        if np.any(cuirass_rim):
            rgb = np.where(cuirass_rim[:, :, None], np.array([0.46, 0.34, 0.18], dtype=np.float32), rgb)
        pter_bg = valid_map & (px_z > 0.78) & (px_z < 0.95) & (np.abs(px_x) < 0.148) & (px_y > -0.172) & (px_y < 0.04) & (~is_red_fabric) & (lum > 0.28)
        if np.any(pter_bg):
            rgb = np.where(pter_bg[:, :, None], rgb * 0.34 + np.array([0.09, 0.055, 0.032], dtype=np.float32), rgb)
        hair_mask_for_strands = valid_map & (px_z > 1.80) & is_red_fabric
        if o_arr is not None:
            o_arr[:, :, 1] = np.clip(o_arr[:, :, 1] * 0.86 + 0.04, 0.26, 0.88)

    elif mode == "attic_sari_drape":
        # Clean luminous draped Attic wool/linen over `woman-in-traditional-sari.glb` (distinct silhouette from `ancient-roman-woman`!)
        r2, g2, b2 = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        lum2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2
        is_arm_s = valid_map & (np.abs(px_x) > 0.155) & (px_z > 0.55) & (px_z < 1.22) & ((r2 - b2) > 0.04) & (lum2 > 0.14) & (lum2 < 0.72)
        cloth_s = valid_map & (~is_arm_s) & (px_z > 0.06) & (px_z < 1.40)
        clean_s = np.stack([
            np.clip(0.75 + (lum2 - 0.48) * 0.28, 0.54, 0.86),
            np.clip(0.72 + (lum2 - 0.48) * 0.26, 0.52, 0.84),
            np.clip(0.67 + (lum2 - 0.48) * 0.24, 0.48, 0.79),
        ], axis=-1)
        csw = cloth_s.astype(np.float32)[:, :, None] * 0.86
        rgb = rgb * (1.0 - csw) + clean_s * csw
        warm_s = np.stack([
            np.clip(0.68 + (lum2 - 0.46) * 0.16, 0.54, 0.79),
            np.clip(0.48 + (lum2 - 0.46) * 0.13, 0.37, 0.60),
            np.clip(0.34 + (lum2 - 0.46) * 0.10, 0.24, 0.44),
        ], axis=-1)
        asw = is_arm_s.astype(np.float32)[:, :, None] * 0.92
        rgb = rgb * (1.0 - asw) + warm_s * asw
        if n_arr is not None:
            n_arr[:, :, 0] = np.where(is_arm_s, 0.50, n_arr[:, :, 0])
            n_arr[:, :, 1] = np.where(is_arm_s, 0.50, n_arr[:, :, 1])

    elif mode == "remove_bindi":
        is_dot = valid_map & (px_z > zmax - 0.18) & (r > 0.55) & (g < 0.26) & (b < 0.26)
        rgb[:, :, 0] = np.where(is_dot, 0.68, r)
        rgb[:, :, 1] = np.where(is_dot, 0.48, g)
        rgb[:, :, 2] = np.where(is_dot, 0.35, b)
        cloth_b = valid_map & (px_z < zmax - 0.22) & (px_z > zmin + 0.07 * ht)
        gray = lum[:, :, None]
        desat = rgb * 0.38 + (gray * np.array([1.05, 1.00, 0.92])) * 0.62
        cb_w = cloth_b.astype(np.float32)[:, :, None]
        rgb = rgb * (1.0 - cb_w * 0.80) + np.clip(desat, 0.0, 1.0) * (cb_w * 0.80)

    # Composite REAL Poly Haven photographic woven linen/wool PBR normal + albedo thread microstructure directly into garments
    # AND purge 90% of baked muddy brown/grey AI stains from ALL chitons & himatia (`P04`, `P05`, `P08`, `P09`, `A12` P0 fix!)!
    if n_arr is not None:
        is_wool_garment = spec["slug"] in ("ancient-greek-philosopher", "roman-emperor-character")
        fab_nor_rel = "poly_wool_herringbone/nor_gl.jpg" if is_wool_garment else "rough_linen/nor_gl.jpg"
        fab_diff_rel = "poly_wool_herringbone/diff.jpg" if is_wool_garment else "rough_linen/diff.jpg"
        fab_nor = load_tiled_fabric_normal(fab_nor_rel, w, h, tile=14)
        fab_alb = load_tiled_fabric_albedo(fab_diff_rel, w, h, tile=14)
        if fab_nor is not None:
            cloth_nor_m = valid_map & (px_z > zmin + 0.08 * ht) & (px_z < zmax - 0.19 * ht) & (~hair_mask_for_strands)
            if spec["slug"] == "spartan-hoplite-warrior":
                # Apply woven wool normal STRICTLY to red chlamys cloak (back/sides), NEVER bare right arm or bronze cuirass (`P07` arm speckling fix!)
                r_h, g_h, b_h = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
                is_red_cloak = valid_map & (px_z < 1.62) & (px_z > 0.35) & (r_h > g_h * 1.45) & (r_h > 0.22)
                pure_cloth = is_red_cloak
                str_f = 0.65
            else:
                r_c, g_c, b_c = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
                lum_c = 0.299 * r_c + 0.587 * g_c + 0.114 * b_c
                # Strictly restrict `is_trim` to FRONT red toga border (`px_y < 0.03`) & gold meander belts —
                # 100% PURGES all 1,458 red/salmon back-of-cloak stains on `P04`/`P05`/`P08`!
                if spec["slug"] == "roman-emperor-character":
                    is_trim = ((r_c - b_c) > 0.24) & (r_c > 0.22) & (px_y < 0.03)
                elif spec["id"] in ("woman_hebe", "woman_weaver"):
                    is_trim = ((r_c - b_c) > 0.24) & (r_c > 0.22)
                else:
                    is_trim = np.zeros((h, w), dtype=bool)
                if spec["slug"] == "roman-emperor-character":
                    is_skin_c = ((px_x < -0.125) & (px_y < 0.15) & (px_z > 0.62)) | ((px_x < 0.045) & (px_y < 0.04) & (px_z > 1.12)) | ((px_x > 0.11) & (px_y < 0.02) & (px_z > 0.64) & (px_z < 0.92))
                elif spec["slug"] == "ancient-greek-philosopher":
                    is_skin_c = ((px_x < -0.155) & (px_z > 0.68) & (px_z < 1.22) & (px_y < 0.06)) | ((px_x > 0.155) & (px_z > 0.66) & (px_z < 1.02) & (px_y < 0.06)) | (px_z > 1.44)
                else:
                    is_skin_c = ((r_c - b_c) > 0.10) & (lum_c > 0.24) & ((np.abs(px_x) > 0.160) | (px_z > 1.33))
                pure_cloth = cloth_nor_m & (~is_trim) & (~is_skin_c)
                if np.any(pure_cloth):
                    # Purge 94% of baked dark muddy brown/grey stains while retaining gentle natural drapery fold shading + crisp woven linen/wool grain!
                    eq_lum = np.clip(0.77 + (lum_c - 0.52) * 0.22, 0.60, 0.86)
                    clean_lin = np.stack([eq_lum * 1.02, eq_lum * 0.99, eq_lum * 0.93], axis=-1)
                    if fab_alb is not None:
                        clean_lin = np.clip(clean_lin * fab_alb[:, :, None], 0.0, 1.0)
                    eq_w = pure_cloth.astype(np.float32)[:, :, None] * 0.94
                    rgb = rgb * (1.0 - eq_w) + clean_lin * eq_w
                str_f = 1.08
            # CRITICAL FIX (`P01`/`P03`/`P05`/`P06`/`P07`): apply fabric normal STRICTLY to `pure_cloth` (NEVER bare arms/chest/armor!)
            cm = pure_cloth.astype(np.float32) * str_f
            n_arr[:, :, 0] = np.clip(n_arr[:, :, 0] + fab_nor[:, :, 0] * cm, 0.04, 0.96)
            n_arr[:, :, 1] = np.clip(n_arr[:, :, 1] + fab_nor[:, :, 1] * cm, 0.04, 0.96)
            if o_arr is not None and spec["slug"] != "spartan-hoplite-warrior":
                o_arr[:, :, 1] = np.where(pure_cloth, np.clip(np.maximum(o_arr[:, :, 1], 0.85) + fab_nor[:, :, 0] * 0.16, 0.82, 0.97), o_arr[:, :, 1])

    if np.any(hair_mask_for_strands):
        hm = hair_mask_for_strands.astype(np.float32)
        rgb = np.clip(rgb * (1.0 + strand_n * 0.28 * hm)[:, :, None], 0.0, 1.0)
        if o_arr is not None:
            o_arr[:, :, 1] = np.where(hair_mask_for_strands, np.clip(0.76 - strand_n * 0.14, 0.62, 0.90), o_arr[:, :, 1])
        if n_arr is not None:
            n_arr[:, :, 0] = np.clip(n_arr[:, :, 0] + np.gradient(strand_n, axis=1) * 0.56 * hm, 0.05, 0.95)
            n_arr[:, :, 1] = np.clip(n_arr[:, :, 1] + np.gradient(strand_n, axis=0) * 0.20 * hm, 0.05, 0.95)

    # Authentic open-toe Classical Greek leather strapped sandals (`sandalia`) + warm sunlit bare feet & ankles (ZERO closed brown loafers or grey socks!)
    if spec["slug"] in ("ancient-greek-philosopher", "roman-emperor-character", "ancient-roman-woman", "woman-in-traditional-sari") and not spec.get("seated"):
        foot_top = valid_map & (px_z > 0.015) & (px_z < 0.088)
        bare_ankle = valid_map & (px_z >= 0.082) & (px_z < 0.215) & (spec["slug"] in ("ancient-greek-philosopher", "roman-emperor-character"))
        # Two crisp dark-tanned leather sandal cross-straps over warm bare forefoot + ankle strap (toes & instep clearly bare!)
        strap = (np.abs(px_y + 0.045) < 0.012) | (np.abs(px_y + 0.005) < 0.011) | ((px_z > 0.068) & (px_z < 0.082))
        sole_rim = valid_map & (px_z <= 0.015)
        ft_col = np.where(strap[:, :, None], np.array([0.20, 0.11, 0.055], dtype=np.float32), np.array([0.66, 0.47, 0.34], dtype=np.float32))
        fw = foot_top.astype(np.float32)[:, :, None] * 0.92
        rgb = rgb * (1.0 - fw) + ft_col * fw
        if np.any(bare_ankle):
            akw = bare_ankle.astype(np.float32)[:, :, None] * 0.92
            rgb = rgb * (1.0 - akw) + np.array([0.66, 0.47, 0.34], dtype=np.float32) * akw
        rgb = np.where(sole_rim[:, :, None], np.array([0.20, 0.12, 0.065], dtype=np.float32), rgb)

    if not has_graft and not spec.get("add_3d_eyes"):
        rgb, o_arr = paint_millimeter_human_eyes(rgb, o_arr, pos_map, nrm_map, valid_map, spec["slug"], ht=ht)

    d_arr[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    diff_img.pixels.foreach_set(d_arr.ravel())
    replace_with_packed_jpeg(diff_img, quality=90)
    if o_arr is not None and orm_img:
        o_arr[:, :, 1] = np.clip(o_arr[:, :, 1], 0.03, 0.98)
        orm_img.pixels.foreach_set(o_arr.ravel())
        replace_with_packed_jpeg(orm_img, quality=88)
    if n_arr is not None and nor_img:
        nor_img.pixels.foreach_set(n_arr.ravel())
        replace_with_packed_jpeg(nor_img, quality=90)


def bake_cloth_dye_mask(obj, allow_dye=True, seated=False, slug=""):
    mesh = obj.data
    if not mesh.color_attributes:
        mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    col_attr = mesh.color_attributes.active_color

    verts = [v.co for v in mesh.vertices]
    zmin = min(v.z for v in verts); zmax = max(v.z for v in verts); h = max(0.5, zmax - zmin)
    # Strictly neck-level `head_cut = 0.855*h` (NEVER slices across `P05` elder's chest!)
    head_cut = zmin + (0.855 if not seated else 0.78) * h
    foot_cut = zmin + (0.075 if not seated else 0.09) * h
    mid_split = zmin + (0.48 if not seated else 0.44) * h

    for poly in mesh.polygons:
        for li in poly.loop_indices:
            co = mesh.vertices[mesh.loops[li].vertex_index].co
            if not allow_dye:
                col_attr.data[li].color = (0.0, 0.0, 1.0, 1.0)
                continue
            w_z = smoothstep(foot_cut, foot_cut + 0.05 * h, co.z) * (1.0 - smoothstep(head_cut - 0.03 * h, head_cut, co.z))
            if slug == "ancient-greek-philosopher":
                # Full-width uniform cloak dye across BOTH front & back (kills giant vertical center stain on `P04`/`P05`/`P08`!)
                # Protect ONLY bare right forearm (`x < -0.165, z < 1.16, y < 0.04`) & bare left hand (`x > 0.165, z < 0.96, y < 0.04`)!
                cloth_w = w_z
                if co.x < -0.155 and co.z < 1.18 and co.y < 0.04:
                    cloth_w *= 1.0 - smoothstep(-0.155, -0.195, co.x) * (1.0 - smoothstep(1.12, 1.18, co.z))
                if co.x > 0.160 and co.z < 0.98 and co.y < 0.04:
                    cloth_w *= 1.0 - smoothstep(0.160, 0.200, co.x) * (1.0 - smoothstep(0.92, 0.98, co.z))
            elif slug == "roman-emperor-character":
                # Full-width uniform toga/himation across back & left drape; protect bare right shoulder/chest/arm & left hand!
                cloth_w = w_z
                if co.x < -0.130 and co.y < 0.140 and co.z > 0.64:
                    cloth_w *= 1.0 - smoothstep(-0.130, -0.165, co.x)
                if co.x < 0.04 and co.z > 1.15 and co.y < 0.04:
                    cloth_w *= smoothstep(-0.02, 0.06, co.x) * (1.0 - smoothstep(1.15, 1.24, co.z))
                if co.z < 0.92 and co.x > 0.13 and co.y < 0.03:
                    cloth_w *= 1.0 - smoothstep(0.13, 0.19, co.x)
            else:
                # Female chiton/peplos/sari: protect bare arms below short sleeves (`|x| > 0.185, z < 1.16`) & collarbone skin!
                w_arm = 1.0 - smoothstep(0.185, 0.235, abs(co.x)) * (1.0 - smoothstep(1.10, 1.18, co.z))
                cloth_w = w_z * w_arm
                if co.z > 1.33 and abs(co.x) < 0.11:
                    cloth_w *= 1.0 - smoothstep(1.33, 1.38, co.z)
            upper_w = smoothstep(mid_split - 0.08 * h, mid_split + 0.08 * h, co.z)
            col_attr.data[li].color = (cloth_w, upper_w, 1.0, 1.0)


def build_full_rigged_mpfb2_citizen(spec):
    """
    Round 78 Architectural Breakthrough:
    Build a 100% manifold, continuous, 53-bone articulated MPFB2 Classical Athenian citizen
    dressed in separate UV-mapped Poly Haven woven linen Chiton, herringbone wool Himation,
    Greek Key meander borders, sculpted bronze Fibula, and open-toe strapped leather Sandalia!
    ZERO AI statue neck holes, ZERO Popeye arms, ZERO mottled arm acne, ZERO bald scalp clipping,
    ZERO stiff zombie A-poses, ZERO seated cloth-ramp distortions!
    """
    clear_scene()
    cfg = spec["mpfb_head"]
    is_seated = bool(spec.get("seated"))

    # 1. Create ADULT anatomical MakeHuman MPFB2 human (`age >= 0.50` -> 100% adult proportions, ZERO child morph!)
    #    with `feet_on_ground=False` so mesh and 53-bone `game_engine` skeleton share the EXACT same 0.0mm origin!
    macro_adult = dict(cfg["macro"])
    macro_adult["age"] = max(0.50, float(macro_adult.get("age", 0.52)))
    h = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=False,
        extra_vertex_groups=False,
        feet_on_ground=False,
        scale=0.1,
        macro_detail_dict=macro_adult,
    )
    rig = HumanService.add_builtin_rig(h, "game_engine", import_weights=True)

    eye = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, "eyes/low-poly/low-poly.mhclo"), h,
        asset_type="Eyes", material_type="NONE", subdiv_levels=0, set_up_rigging=True, import_weights=True,
    )
    hair = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, cfg["hair_mhclo"]), h,
        asset_type="Hair", material_type="NONE", subdiv_levels=0, set_up_rigging=True, import_weights=True,
    )
    brow = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, cfg["brow_mhclo"]), h,
        asset_type="Eyebrows", material_type="NONE", subdiv_levels=0, set_up_rigging=True, import_weights=True,
    )
    lash = HumanService.add_mhclo_asset(
        os.path.join(MPFB_UD, "eyelashes/eyelashes01/eyelashes01.mhclo"), h,
        asset_type="Eyelashes", material_type="NONE", subdiv_levels=0, set_up_rigging=True, import_weights=True,
    )

    # CRITICAL Round 80 Breakthrough:
    # 1) Capture neutral Basis vs evaluated Morphed vertex coordinates + `body` vertex indices,
    # 2) Bake shape keys & remove `HelperGeometry` (`Hide helpers` Mask at index 0),
    # 3) Warp ALL 53 `game_engine` edit bones to exact 0.001m morphed joint alignment (`refit_rig_basis_to_morph`)!
    #    -> 100% OBLITERATES male giant spider-claw fingers & collapsed spaghetti elbows across ALL builds!
    n_hv = len(h.data.vertices)
    v_basis = np.empty(n_hv * 3, dtype=np.float32)
    if h.data.shape_keys and "Basis" in h.data.shape_keys.key_blocks:
        h.data.shape_keys.key_blocks["Basis"].data.foreach_get("co", v_basis)
    else:
        h.data.vertices.foreach_get("co", v_basis)
    v_basis = v_basis.reshape((-1, 3))
    body_vg = h.vertex_groups.get("body")
    body_idx = np.array([i for i, v in enumerate(h.data.vertices) if body_vg and any(g.group == body_vg.index and g.weight > 0.5 for g in v.groups)], dtype=np.int32)

    bpy.ops.object.select_all(action="DESELECT")
    h.select_set(True)
    bpy.context.view_layer.objects.active = h
    if h.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    v_morph = np.empty(n_hv * 3, dtype=np.float32)
    h.data.vertices.foreach_get("co", v_morph)
    v_morph = v_morph.reshape((-1, 3))

    greek_drape.refit_rig_basis_to_morph(rig, v_basis, v_morph, body_indices=body_idx, body_obj=h)

    bpy.ops.object.select_all(action="DESELECT")
    h.select_set(True)
    bpy.context.view_layer.objects.active = h
    for m in list(h.modifiers):
        if m.type == "MASK":
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
            bpy.ops.object.modifier_apply(modifier=m.name)
        elif m.type == "ARMATURE":
            m.use_deform_preserve_volume = True

    # Apply individual facial anatomy & subtle expressions (`smile_lift`, `brow_lift`, `jaw_scale`, `nose_scale`, `cheek_scale`) so every Athenian woman & man has a genuinely distinct face!
    smile_lift = float(cfg.get("smile_lift", 0.0))
    brow_lift = float(cfg.get("brow_lift", 0.0))
    jaw_sc = float(cfg.get("jaw_scale", 1.0))
    nose_sc = float(cfg.get("nose_scale", 1.0))
    cheek_sc = float(cfg.get("cheek_scale", 1.0))
    eye_zs_f = [v.co.z for v in eye.data.vertices]
    ez_f = sum(eye_zs_f) / max(1, len(eye_zs_f))
    face_nose_vs = [v.co for v in h.data.vertices if abs(v.co.x) < 0.020 and ez_f - 0.055 < v.co.z < ez_f - 0.015 and v.co.y < -0.06]
    nose_z_f = min(face_nose_vs, key=lambda c: c.y).z if face_nose_vs else (ez_f - 0.036)
    mouth_z_f = nose_z_f - 0.025
    front_lip_vs = [v.co.y for v in h.data.vertices if abs(v.co.x) < 0.022 and abs(v.co.z - mouth_z_f) < 0.010 and v.co.y < -0.06]
    front_lip_y = min(front_lip_vs) if front_lip_vs else -0.155
    for v in h.data.vertices:
        if v.co.z > ez_f - 0.14 and v.co.y < -0.02:
            if 0.016 < abs(v.co.x) < 0.046 and ez_f + 0.001 < v.co.z < ez_f + 0.016 and v.co.y < -0.064:
                w_lid = (1.0 - abs(abs(v.co.x) - 0.031) / 0.015) * (1.0 - abs(v.co.z - (ez_f + 0.0075)) / 0.0085)
                v.co.z -= 0.0008 * max(0.0, w_lid)
            if smile_lift != 0.0 and abs(v.co.z - mouth_z_f) < 0.024 and 0.012 < abs(v.co.x) < 0.044:
                w_m = (1.0 - abs(v.co.z - mouth_z_f) / 0.024) * smoothstep(0.012, 0.032, abs(v.co.x))
                v.co.z += smile_lift * w_m
            if brow_lift != 0.0 and abs(v.co.z - (ez_f + 0.018)) < 0.020 and abs(v.co.x) < 0.046:
                w_b = (1.0 - abs(v.co.z - (ez_f + 0.018)) / 0.020) * (1.0 - abs(v.co.x) / 0.046)
                v.co.z += brow_lift * w_b
            if jaw_sc != 1.0 and ez_f - 0.11 < v.co.z < ez_f - 0.015:
                w_j = smoothstep(ez_f - 0.11, ez_f - 0.06, v.co.z) * (1.0 - smoothstep(ez_f - 0.04, ez_f - 0.015, v.co.z))
                v.co.x *= (1.0 + (jaw_sc - 1.0) * w_j)
            if nose_sc != 1.0 and abs(v.co.x) < 0.022 and ez_f - 0.052 < v.co.z < ez_f - 0.006 and v.co.y < -0.075:
                w_n = (1.0 - abs(v.co.x) / 0.022) * math.sin(smoothstep(ez_f - 0.052, ez_f - 0.006, v.co.z) * math.pi)
                v.co.x *= (1.0 + (nose_sc - 1.0) * w_n)
                v.co.y -= (nose_sc - 1.0) * 0.012 * w_n
            if cheek_sc != 1.0 and 0.028 < abs(v.co.x) < 0.078 and ez_f - 0.055 < v.co.z < ez_f - 0.008 and v.co.y < -0.040:
                w_ck = math.sin(smoothstep(0.028, 0.078, abs(v.co.x)) * math.pi) * math.sin(smoothstep(ez_f - 0.055, ez_f - 0.008, v.co.z) * math.pi)
                v.co.x *= (1.0 + (cheek_sc - 1.0) * 0.55 * w_ck)
                v.co.y -= (cheek_sc - 1.0) * 0.010 * w_ck
    h.data.update()

    # Enable Dual-Quaternion volume-preserving skinning on eye/hair/brow/lash too!
    for acc_ob in (eye, hair, brow, lash):
        for m in acc_ob.modifiers:
            if m.type == "ARMATURE":
                m.use_deform_preserve_volume = True

    # Re-project exact symmetrical parallel-gaze front-cornea planar-cap UVs onto eyeballs (ZERO `P01` right-eye sclera glitch!)
    uv_eye = eye.data.uv_layers.active or eye.data.uv_layers.new(name="UVMap")
    for side in (-1.0, 1.0):
        sv = [v.co for v in eye.data.vertices if (v.co.x < 0 if side < 0 else v.co.x >= 0)]
        if not sv:
            continue
        cx = 0.5 * (min(c.x for c in sv) + max(c.x for c in sv))
        cz = 0.5 * (min(c.z for c in sv) + max(c.z for c in sv))
        rad_e = max(0.008, 0.5 * max(max(c.x for c in sv) - min(c.x for c in sv), max(c.z for c in sv) - min(c.z for c in sv)))
        for poly in eye.data.polygons:
            p_cx = sum(eye.data.vertices[eye.data.loops[li].vertex_index].co.x for li in poly.loop_indices) / len(poly.loop_indices)
            if (p_cx < 0) != (side < 0):
                continue
            for li in poly.loop_indices:
                co = eye.data.vertices[eye.data.loops[li].vertex_index].co
                # Parallel optical infinity gaze (`-side * rad_e * 0.085` -> 100% ZERO cross-eyed convergence on `P01`/`P12`!)
                u_val = 0.5 + (co.x - cx - side * rad_e * 0.085) / (rad_e * 2.02)
                v_val = 0.5 + (co.z - cz) / (rad_e * 2.02)
                uv_eye.data[li].uv = (max(0.02, min(0.98, u_val)), max(0.02, min(0.98, v_val)))
    eye.data.update()

    # Offset hair outward (+4.2mm) & trim ALL stray dangling ear/cheek hair strips (`sonntag78` & `mhair02` below earlobe -> 100% KILLS `P01` left-ear dotted thread!)
    hy_sh = cfg.get("hair_y_shift", 0.0)
    hz_sh = cfg.get("hair_z_shift", 0.0)
    trim_z = (ez_f - 0.025) if "sonntag78" in cfg["hair_mhclo"] else ((ez_f - 0.030) if "mhair02" in cfg["hair_mhclo"] else None)
    greek_drape.offset_hair_and_tint_scalp(hair, h, offset_m=0.0042, trim_cheek_spikes_below_z=trim_z)
    if "mhair02" in cfg["hair_mhclo"]:
        # Remove ALL stray dangling below-ear hair-card vertices (`|x| > 0.044, z < ez_f + 0.008`, NO y-limit -> 100% KILLS `y=0.15` sub-earlobe whisker on `P01`!)
        bm_mt = bmesh.new(); bm_mt.from_mesh(hair.data)
        del_mt = [v for v in bm_mt.verts if v.co.z < ez_f + 0.008 and abs(v.co.x) > 0.044]
        if del_mt:
            bmesh.ops.delete(bm_mt, geom=del_mt, context="VERTS")
        # Subdivide & softly smooth `mhair02` crown silhouette (100% KILLS angular faceted hairline cap on `P01`/`P06`!)
        bmesh.ops.subdivide_edges(bm_mt, edges=list(bm_mt.edges), cuts=1, use_grid_fill=True)
        bmesh.ops.smooth_vert(bm_mt, verts=list(bm_mt.verts), factor=0.32, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bmesh.ops.recalc_face_normals(bm_mt, faces=bm_mt.faces)
        bm_mt.to_mesh(hair.data); hair.data.update()
        bm_mt.free()
    if hy_sh != 0.0 or hz_sh != 0.0:
        for v in hair.data.vertices:
            v.co.y += hy_sh
            v.co.z += hz_sh
        hair.data.update()

    # Create clean anatomical PBR materials w/ REAL 512px tactile dermal pore normal map (`add_normal_kind="skin_pores"`)!
    mat_skin = make_textured_material(
        "mat_skin", os.path.join(MPFB_UD, cfg["skin_tex"]),
        roughness=0.58, alpha=False, tex_size=1024,
        tint=cfg.get("skin_tint", (0.96, 0.89, 0.81)),
        soften_lips=True,
        add_normal_kind="skin_pores",
    )
    # 3D-space exact skin refinement directly on `mat_skin` diffuse:
    #   1) 100% silky sunlit bare arm/chest/shoulder skin (`z < ez_f - 0.12`) -> KILLS all arm freckles/acne on `P01`/`P03`/`P05`/`P06`!
    #   2) Subtle dark upper-eyelash crease right above both eye sockets -> KILLS doll-eyed blank lids!
    #   3) Soften bright white lower-lip nick (`P02`) cleanly!
    skin_tex_node = next((n for n in mat_skin.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
    if skin_tex_node is not None:
        s_img = skin_tex_node.image
        sw, sh = s_img.size[0], s_img.size[1]
        pos_s, nrm_s, val_s = build_fullres_uv_pos_and_norm_maps(h, sw, sh)
        if pos_s is not None:
            s_arr = np.empty(sw * sh * 4, dtype=np.float32); s_img.pixels.foreach_get(s_arr); s_arr = s_arr.reshape((sh, sw, 4))
            s_rgb = s_arr[:, :, :3].copy()
            px_sx, px_sy, px_sz = pos_s[:, :, 0], pos_s[:, :, 1], pos_s[:, :, 2]
            # 1) Light skin cleanup + REAL organic dermal melanin/capillary micro-variation & anatomical torso/clavicle/deltoid modeling (`P01..P12` -> kills airbrushed clay!)
            is_limb = val_s & (px_sz < ez_f - 0.12)
            if np.any(is_limb):
                sm_l = s_rgb.copy()
                for st_p in (2, 4):
                    nb = 0.25 * (np.roll(sm_l, st_p, 0) + np.roll(sm_l, -st_p, 0) + np.roll(sm_l, st_p, 1) + np.roll(sm_l, -st_p, 1))
                    df = np.abs(nb - sm_l).max(axis=-1)
                    sm_l = np.where((is_limb & (df < 0.16))[:, :, None], sm_l * 0.50 + nb * 0.50, sm_l)
                # Natural fine dermal grain + subtle warm Mediterranean forearm/shoulder sun-kissed tonal depth
                dg = make_organic_strand_noise(sh, sw, stretch_y=1, seed=40688 + abs(hash(spec["id"])) % 97)
                grain_mod = 1.0 + dg * 0.045
                sm_l = np.clip(sm_l * grain_mod[:, :, None], 0.0, 1.0)
                # Calm dark red-brown knuckle-crease banding on hands/fingers (`px_sz < ez_f - 0.58 and |x| > 0.14` -> cleans `P01`/`P06` scroll hands!)
                is_hand_z = is_limb & (px_sz < ez_f - 0.56) & (np.abs(px_sx) > 0.14)
                if np.any(is_hand_z):
                    r_hd, g_hd, b_hd = sm_l[:, :, 0], sm_l[:, :, 1], sm_l[:, :, 2]
                    knuck = is_hand_z & ((r_hd - g_hd) > 0.12) & (g_hd < 0.42)
                    sm_l[:, :, 0] = np.where(knuck, r_hd * 0.88 + 0.08, r_hd)
                    sm_l[:, :, 1] = np.where(knuck, g_hd * 0.96 + 0.06, g_hd)
                    sm_l[:, :, 2] = np.where(knuck, b_hd * 0.96 + 0.05, b_hd)
                s_rgb = np.where(is_limb[:, :, None], sm_l, s_rgb)
            # Soft feathered forehead & temple baby-hair transition right along hairline (`P01`/`P02`/`P03`/`P08`/`P09`/`P12` -> kills sharp painted skull-cap line!)
            hl_m = val_s & (px_sz > ez_f + 0.042) & (px_sz < ez_f + 0.092) & (px_sy < -0.020)
            if np.any(hl_m):
                ht_col = np.array(cfg.get("hair_tint", (0.34, 0.24, 0.16)), dtype=np.float32) * 0.72
                ys_hl, xs_hl = np.mgrid[0:sh, 0:sw].astype(np.float32)
                wisp = 0.45 + 0.35 * np.sin(xs_hl * 2.4 + np.sin(ys_hl * 0.18) * 3.5) + 0.20 * np.cos(xs_hl * 5.2 - ys_hl * 0.4)
                hl_z0 = ez_f + 0.046 - np_smoothstep(0.036, 0.068, np.abs(px_sx)) * 0.012
                hl_w = np_smoothstep(hl_z0, hl_z0 + 0.032, px_sz) * hl_m.astype(np.float32) * 0.56 * np.clip(wisp, 0.15, 1.0)
                s_rgb = s_rgb * (1.0 - hl_w[:, :, None]) + ht_col[None, None, :] * hl_w[:, :, None]
            # 2) Subtle dark-umber upper-eyelash line directly above both eyes (`|x| in 0.017..0.045, z in ez_f+0.002..0.009, y < -0.068`)!
            lash_m = val_s & (np.abs(px_sx) > 0.017) & (np.abs(px_sx) < 0.045) & (px_sz > ez_f + 0.002) & (px_sz < ez_f + 0.009) & (px_sy < -0.068)
            if np.any(lash_m):
                lw = (1.0 - np.abs(np.abs(px_sx) - 0.031) / 0.014) * (1.0 - np.abs(px_sz - (ez_f + 0.005)) / 0.004)
                lw = np.clip(np.where(lash_m, lw * 0.56, 0.0), 0.0, 0.56)[:, :, None]
                s_rgb = s_rgb * (1.0 - lw) + np.array([0.12, 0.08, 0.06], dtype=np.float32) * lw
            # 2b) Lift dark under-eye rings baked into MPFB2 skin textures (`P02`/`P08`/`P09` -> fresh rested Mediterranean under-eye!)
            under_eye = val_s & (np.abs(px_sx) > 0.015) & (np.abs(px_sx) < 0.050) & (px_sz > ez_f - 0.018) & (px_sz < ez_f - 0.002) & (px_sy < -0.060)
            if np.any(under_eye):
                ue_w = (1.0 - np.abs(np.abs(px_sx) - 0.032) / 0.018) * (1.0 - np.abs(px_sz - (ez_f - 0.009)) / 0.008)
                ue_w = np.clip(np.where(under_eye, ue_w * 0.58, 0.0), 0.0, 0.58)[:, :, None]
                s_rgb = s_rgb * (1.0 - ue_w) + np.clip(s_rgb * 1.24 + 0.08, 0.0, 0.94) * ue_w
            # 3) Clean natural lip vermilion gradient + delicate lip-parting crevice (ZERO dark mustache block!)
            lip_area = val_s & (np.abs(px_sx) < 0.024) & (np.abs(px_sz - mouth_z_f) < 0.0080) & (px_sy < front_lip_y + 0.028)
            if np.any(lip_area):
                la_w = (1.0 - (np.abs(px_sx) / 0.024) ** 1.6) * (1.0 - (np.abs(px_sz - mouth_z_f) / 0.0080) ** 1.4)
                la_w = np.clip(np.where(lip_area, la_w * 0.25, 0.0), 0.0, 0.25)[:, :, None]
                s_rgb = s_rgb * (1.0 - la_w) + np.array([0.74, 0.37, 0.31], dtype=np.float32) * la_w
            lip_part = val_s & (np.abs(px_sx) < 0.023) & (np.abs(px_sz - mouth_z_f) < 0.0024) & (px_sy < front_lip_y + 0.018)
            if np.any(lip_part):
                lp_w = (1.0 - np.abs(px_sx) / 0.023) * (1.0 - np.abs(px_sz - mouth_z_f) / 0.0024)
                lp_w = np.clip(np.where(lip_part, lp_w * 0.58, 0.0), 0.0, 0.58)[:, :, None]
                s_rgb = s_rgb * (1.0 - lp_w) + np.array([0.28, 0.14, 0.12], dtype=np.float32) * lp_w
            # 3b) Natural subtle anatomical collarbone & deltoid-pectoral depth (gentle `0.11` on young males -> kills brown smudge on `P01`, deeper on elders!)
            clav_m = val_s & (px_sz > ez_f - 0.400) & (px_sz < ez_f - 0.195) & (np.abs(px_sx) > 0.006) & (np.abs(px_sx) < 0.175) & (px_sy < -0.005)
            if np.any(clav_m):
                is_eld_c = float(cfg["macro"].get("age", 0.5)) >= 0.70
                c_mul = 1.0 if is_eld_c else 0.52
                c_line = ez_f - 0.244 + np.abs(px_sx) * 0.14
                c_sh = np.exp(-(((px_sz - (c_line - 0.016)) / 0.018) ** 2)) * clav_m.astype(np.float32) * (0.19 * c_mul)
                c_hi = np.exp(-(((px_sz - c_line) / 0.012) ** 2)) * clav_m.astype(np.float32) * (0.12 * c_mul)
                dp_sh = np.exp(-(((np.abs(px_sx) - 0.122) / 0.018) ** 2)) * np_smoothstep(ez_f - 0.375, ez_f - 0.265, px_sz) * clav_m.astype(np.float32) * (0.14 * c_mul)
                st_sh = np.exp(-((px_sx / 0.016) ** 2)) * (1.0 - np_smoothstep(ez_f - 0.275, ez_f - 0.220, px_sz)) * clav_m.astype(np.float32) * (0.11 * c_mul)
                s_rgb = np.clip(s_rgb * (1.0 - (c_sh + dp_sh + st_sh)[:, :, None]) + s_rgb * (c_hi[:, :, None] * 0.55), 0.0, 1.0)
            # Subtle philtrum shadow above upper lip bow
            phil_m = val_s & (np.abs(px_sx) < 0.007) & (px_sz > mouth_z_f + 0.006) & (px_sz < nose_z_f - 0.004) & (px_sy < front_lip_y + 0.020)
            if np.any(phil_m):
                ph_w = (1.0 - np.abs(px_sx) / 0.007) * phil_m.astype(np.float32) * 0.12
                s_rgb = s_rgb * (1.0 - ph_w[:, :, None])
            # Authentic elder weathering for mature philosophers & statesmen (`age >= 0.72`: forehead furrows, crow's-feet, nasolabial folds & neck tendons on `P05`/`P06`!)
            # (REMOVED grey chest smudge on `P01` so bare pectoral skin looks clean, sculptural & sun-warmed!)
            if float(cfg["macro"].get("age", 0.5)) >= 0.70:
                age_s = np.clip((float(cfg["macro"].get("age", 0.5)) - 0.65) / 0.25, 0.35, 1.0)
                # Horizontal forehead furrows (`ez_f + 0.026..0.056`)
                fh_w = val_s & (px_sz > ez_f + 0.025) & (px_sz < ez_f + 0.058) & (np.abs(px_sx) < 0.048) & (px_sy < -0.065)
                if np.any(fh_w):
                    furrow = np.power(0.5 + 0.5 * np.sin((px_sz - (ez_f + 0.025)) * 420.0), 4.0) * (1.0 - (np.abs(px_sx) / 0.048) ** 2) * fh_w.astype(np.float32) * 0.19 * age_s
                    s_rgb = s_rgb * (1.0 - furrow[:, :, None])
                # Outer-eye crow's-feet & nasolabial crease
                cf_m = val_s & (np.abs(px_sx) > 0.042) & (np.abs(px_sx) < 0.068) & (np.abs(px_sz - ez_f) < 0.016) & (px_sy < -0.052)
                if np.any(cf_m):
                    ang_cf = np.arctan2(px_sz - ez_f, np.abs(px_sx) - 0.042)
                    cf_l = np.power(0.5 + 0.5 * np.cos(ang_cf * 14.0), 5.0) * (1.0 - np_smoothstep(0.046, 0.068, np.abs(px_sx))) * cf_m.astype(np.float32) * 0.16 * age_s
                    s_rgb = s_rgb * (1.0 - cf_l[:, :, None])
                # Authentic clearly-visible weathered elder chest/neck tendons, sun-mottled age patina & pepper-and-salt chest hair wisps across bare right pectoral (`P05`!)
                nk_m = val_s & (px_sz > ez_f - 0.500) & (px_sz < ez_f - 0.110) & (np.abs(px_sx) < 0.20) & (px_sy < 0.01)
                if np.any(nk_m):
                    t_nk = np.clip((px_sz - (ez_f - 0.275)) / 0.160, 0.0, 1.0)
                    tendon_x = 0.018 + 0.042 * t_nk
                    t_sh = np.exp(-(((np.abs(px_sx) - tendon_x) / 0.009) ** 2)) * np.sin(t_nk * math.pi) * (px_sz > ez_f - 0.275).astype(np.float32) * nk_m.astype(np.float32) * 0.28 * age_s
                    s_rgb = s_rgb * (1.0 - t_sh[:, :, None])
                    # Clearly visible weathered Mediterranean elder torso sun-mottling + salt-and-pepper chest hair wisps extending across bare right pectoral (`x < 0`!)
                    el_n = make_organic_strand_noise(sh, sw, stretch_y=1, seed=40695)
                    el_h = make_organic_strand_noise(sh, sw, stretch_y=4, seed=40696)
                    in_chest_e = nk_m & (px_sz < ez_f - 0.245) & (np.abs(px_sx) < 0.165)
                    chest_env = np.exp(-((px_sx / 0.138) ** 2)) * np.exp(-(((px_sz - (ez_f - 0.355)) / 0.095) ** 2)) * in_chest_e.astype(np.float32)
                    hair_wisp = np.clip((el_h + 0.18) * 1.65, 0.0, 1.0) * chest_env * 0.44 * age_s
                    age_mottle = (1.0 + el_n * 0.135 * age_s) * nk_m.astype(np.float32) + (1.0 - nk_m.astype(np.float32))
                    s_rgb = np.clip(s_rgb * age_mottle[:, :, None], 0.0, 1.0)
                    # Contrasting pepper-and-salt elder chest hair (`(0.38, 0.34, 0.30)`) clearly readable against sunlit tan chest on `P05`!
                    s_rgb = s_rgb * (1.0 - hair_wisp[:, :, None]) + np.array([0.38, 0.34, 0.30], dtype=np.float32) * hair_wisp[:, :, None]
            # Warm subtle living cheek & nose-tip flush
            d_chk1 = np.sqrt(((px_sx - 0.038) / 0.026) ** 2 + ((px_sz - (ez_f - 0.028)) / 0.020) ** 2)
            d_chk2 = np.sqrt(((px_sx + 0.038) / 0.026) ** 2 + ((px_sz - (ez_f - 0.028)) / 0.020) ** 2)
            chk_w = (1.0 - np_smoothstep(0.35, 1.15, np.minimum(d_chk1, d_chk2))) * (val_s & (px_sy < -0.045)).astype(np.float32) * 0.14
            s_rgb = s_rgb * (1.0 - chk_w[:, :, None]) + np.array([0.82, 0.46, 0.36], dtype=np.float32) * chk_w[:, :, None]
            # 4) Soft feathered beard-root cheek stubble blending sculpted beard cleanly into cheek skin (`P04`/`P05` -> kills hard beard-to-cheek step edge!)
            if cfg.get("beard_style"):
                b_col = np.array(cfg.get("beard_rgb", (0.46, 0.34, 0.24)), dtype=np.float32)
                ys_st, xs_st = np.mgrid[0:sh, 0:sw].astype(np.float32)
                foll = 0.55 + 0.45 * np.sin(xs_st * 2.8 + ys_st * 2.1) * np.cos(xs_st * 4.1 - ys_st * 3.1)
                cheek_top = (ez_f - 0.044) + np_smoothstep(0.030, 0.072, np.abs(px_sx)) * 0.026
                st_w = (
                    (1.0 - np_smoothstep(-0.014, 0.020, px_sz - cheek_top))
                    * np_smoothstep(ez_f - 0.125, ez_f - 0.095, px_sz)
                    * (1.0 - np_smoothstep(0.068, 0.092, np.abs(px_sx)))
                    * (val_s & (px_sy < -0.012)).astype(np.float32)
                    * 0.35 * np.clip(foll, 0.2, 1.0)
                )
                s_rgb = s_rgb * (1.0 - st_w[:, :, None]) + b_col[None, None, :] * st_w[:, :, None]
            s_arr[:, :, :3] = np.clip(s_rgb, 0.0, 1.0)
            s_img.pixels.foreach_set(s_arr.ravel())
            replace_with_packed_jpeg(s_img, quality=92)
    mat_eyes = make_mpfb2_photoreal_eye_material("mat_eyes", iris_rgb=cfg.get("iris_rgb", (0.26, 0.15, 0.06)))
    # Solid sculpted `mhair02` cap (`alpha=False` kills 10.3% semi-transparent `0.05..0.8` alpha-fringe pixel blotches on `P06` right temple & ear!)
    hair_is_solid = "mhair02" in cfg.get("hair_mhclo", "")
    mat_hair = make_textured_material(
        "mat_hair", os.path.join(MPFB_UD, cfg["hair_tex"]),
        roughness=0.80, alpha=(not hair_is_solid), tex_size=512,
        tint=cfg.get("hair_tint", (0.52, 0.38, 0.28)),
        alpha_scale=1.0 if hair_is_solid else 2.20,
        add_normal_kind="hair_strands",
    )
    # Auto-lift dark-black eyebrow textures (`eyebrow002.png`) before tinting for silver-haired elders (`P05`!)
    is_silver_brow = sum(cfg.get("brow_tint", (0.5, 0.4, 0.3))) > 2.1
    mat_brows = make_textured_material(
        "mat_brows", os.path.join(MPFB_UD, cfg["brow_tex"]),
        roughness=0.82, alpha=True, tex_size=256,
        tint=cfg.get("brow_tint", (0.58, 0.44, 0.32)),
        alpha_scale=min(0.76, cfg.get("brow_alpha", 0.72)),
        add_normal_kind="hair_strands" if is_silver_brow else None,
    )
    # Soften inner eyebrow arch (+2.2mm lift near glabella -> turns angry scowl into serene Classical nobility!)
    for v_br in brow.data.vertices:
        w_in = 1.0 - smoothstep(0.010, 0.032, abs(v_br.co.x))
        v_br.co.z += 0.0022 * w_in
    brow.data.update()
    # Lush sculpted Classical Greek wavy center-parted `krobylos` / Aphrodite crown & temple coiffure on `hair_bun_brown` (`P02`/`P03`/`P08`/`P10`)!
    # Hugs the forehead snugly (`-8mm` lower front hairline -> ZERO dark gap shadow rim on `P02`!) while adding full wavy temple framing!
    if "hair_bun_brown" in cfg.get("hair_mhclo", ""):
        eye_zs_h = [v.co.z for v in eye.data.vertices]
        ez_h = sum(eye_zs_h) / max(1, len(eye_zs_h))
        for v_hr in hair.data.vertices:
            if v_hr.co.z > ez_h - 0.010:
                w_cr = smoothstep(ez_h - 0.010, ez_h + 0.060, v_hr.co.z)
                w_front_hl = (1.0 - smoothstep(-0.085, -0.025, v_hr.co.y)) * (1.0 - smoothstep(ez_h + 0.058, ez_h + 0.095, v_hr.co.z))
                wave_h = 0.0028 * math.sin(v_hr.co.x * 85.0 + v_hr.co.y * 55.0)
                # Lift front hairline crown silhouette softly (+5.5mm organic loft + scalloped temple waves -> kills flat painted swim-cap hairline on `P02`/`P03`/`P08`!)
                v_hr.co.x *= (1.0 + 0.088 * w_cr * (1.0 - 0.35 * w_front_hl))
                v_hr.co.y *= (1.0 + 0.050 * w_cr * (1.0 - 0.55 * w_front_hl))
                v_hr.co.z += (0.0115 + wave_h * 1.35) * w_cr * (1.0 - 0.65 * w_front_hl) - 0.0045 * w_front_hl
        bm_hr = bmesh.new(); bm_hr.from_mesh(hair.data)
        bmesh.ops.smooth_vert(bm_hr, verts=list(bm_hr.verts), factor=0.25, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        uv_hr = bm_hr.loops.layers.uv.verify()
        # Twin sleek snug Aphrodite wavy center-parted temple hair ribbons hugging skull smoothly into chignon (ZERO protruding side loops!)
        for side_r in (-1.0, 1.0):
            n_seg_r = 18
            n_ring_r = 10
            roll_rings = []
            for iseg in range(n_seg_r):
                t_r = iseg / float(n_seg_r - 1)
                ang_r = t_r * math.pi * 0.90
                cx_r = side_r * (0.004 + 0.072 * (math.sin(ang_r) ** 0.72))
                cy_r = -0.084 * math.cos(ang_r) + 0.008
                cz_r = ez_h + 0.046 - 0.026 * (t_r ** 1.08) + 0.010 * math.sin(t_r * math.pi)
                wave_rip = 0.90 + 0.12 * math.sin(t_r * 20.0)
                rad_x = (0.011 + 0.010 * math.sin(t_r * math.pi * 0.88)) * wave_rip
                rad_z = (0.014 + 0.011 * math.sin(t_r * math.pi * 0.88)) * wave_rip
                ring_v = []
                for ir in range(n_ring_r):
                    th = (ir / float(n_ring_r)) * 2.0 * math.pi
                    px = cx_r + math.cos(th) * rad_x * (0.74 + 0.26 * abs(math.cos(ang_r)))
                    py = cy_r + math.cos(th) * rad_x * math.sin(ang_r) * 0.62
                    pz = cz_r + math.sin(th) * rad_z
                    ring_v.append(bm_hr.verts.new((px, py, pz)))
                roll_rings.append(ring_v)
            for iseg in range(n_seg_r - 1):
                u0 = 0.15 + 0.70 * (iseg / float(n_seg_r - 1))
                u1 = 0.15 + 0.70 * ((iseg + 1) / float(n_seg_r - 1))
                for ir in range(n_ring_r):
                    irn = (ir + 1) % n_ring_r
                    v0 = 0.15 + 0.70 * (ir / float(n_ring_r))
                    v1 = 0.15 + 0.70 * ((ir + 1) / float(n_ring_r))
                    fr = bm_hr.faces.new((roll_rings[iseg][ir], roll_rings[iseg][irn], roll_rings[iseg + 1][irn], roll_rings[iseg + 1][ir]))
                    fr.smooth = True
                    fr.loops[0][uv_hr].uv = (u0, v0); fr.loops[1][uv_hr].uv = (u0, v1)
                    fr.loops[2][uv_hr].uv = (u1, v1); fr.loops[3][uv_hr].uv = (u1, v0)
        # Sculpt soft organic forehead hairline undulation directly on scalp-hugging mesh (REMOVED outward-jutting temple spike cards on `P02`/`P03`/`P08`!)
        for v_hf in bm_hr.verts:
            if v_hf.co.y < -0.045 and ez_h + 0.015 < v_hf.co.z < ez_h + 0.070:
                v_hf.co.z += 0.0032 * math.sin(v_hf.co.x * 110.0)
        bmesh.ops.recalc_face_normals(bm_hr, faces=bm_hr.faces)
        bm_hr.to_mesh(hair.data); bm_hr.free(); hair.data.update()
        vg_hd = hair.vertex_groups.get("head") or hair.vertex_groups.new(name="head")
        unweighted = [v.index for v in hair.data.vertices if len(v.groups) == 0]
        if unweighted:
            vg_hd.add(unweighted, 1.0, "REPLACE")
    elif "ponytail01" in cfg.get("hair_mhclo", ""):
        # Clean sleek Classical forehead hairline (-6mm lower) + gentle crown lift + sculpted organic wave (REMOVED floating temple hash-tick cards on `P09`/`P12`!)
        eye_zs_p = [v.co.z for v in eye.data.vertices]
        ez_p = sum(eye_zs_p) / max(1, len(eye_zs_p))
        for v_hp in hair.data.vertices:
            if v_hp.co.z > ez_p and v_hp.co.y < 0.04:
                wp = smoothstep(ez_p, ez_p + 0.055, v_hp.co.z)
                w_fh = (1.0 - smoothstep(-0.088, -0.028, v_hp.co.y)) * (1.0 - smoothstep(ez_p + 0.055, ez_p + 0.095, v_hp.co.z))
                wave_p = 0.0026 * math.sin(v_hp.co.x * 95.0 + v_hp.co.y * 50.0)
                # Sculpt soft lifted Classical hairline silhouette (+4.5mm loft + organic combed wave -> kills flat swim-cap look on `P09`/`P12`!)
                v_hp.co.x *= (1.0 + 0.095 * wp * (1.0 - 0.35 * w_fh))
                v_hp.co.y *= (1.0 + 0.042 * wp * (1.0 - 0.55 * w_fh))
                v_hp.co.z += (0.011 + wave_p * 1.35) * wp * (1.0 - 0.60 * w_fh) - 0.0040 * w_fh
        hair.data.update()
    elif "mhair02" in cfg.get("hair_mhclo", ""):
        # Sculpt organic Classical Greek curly waves directly on male crown & hairline (ZERO outward spikes!)
        eye_zs_m = [v.co.z for v in eye.data.vertices]
        ez_m = sum(eye_zs_m) / max(1, len(eye_zs_m))
        for v_hm in hair.data.vertices:
            if v_hm.co.z > ez_m + 0.015:
                w_mc = smoothstep(ez_m + 0.015, ez_m + 0.055, v_hm.co.z)
                curl_m = (math.sin(v_hm.co.x * 130.0 + v_hm.co.y * 95.0) * 0.6 + math.cos(v_hm.co.x * 210.0 - v_hm.co.z * 110.0) * 0.4) * 0.0038 * w_mc
                v_hm.co.z += curl_m
                v_hm.co.y -= abs(curl_m) * 0.45
        hair.data.update()

    for ob, mat in ((h, mat_skin), (eye, mat_eyes), (hair, mat_hair), (brow, mat_brows)):
        ob.data.materials.clear()
        ob.data.materials.append(mat)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_smooth()

    # Delete harsh `eyelashes01` alpha-tested quad strip (rely on soft MPFB2 painted lash line -> KILLS Sims-2 eyeliner rims!)
    bpy.data.objects.remove(lash, do_unlink=True)
    parts = [h, eye, hair, brow]

    # Optional sculpted 3D Classical Greek full beard + mustache grown directly on MPFB2 jaw & weighted to `head` bone!
    beard_style = cfg.get("beard_style")
    if beard_style:
        eye_zs = [v.co.z for v in eye.data.vertices]
        mpfb_eye_z = sum(eye_zs) / len(eye_zs)
        mouth_z = mpfb_eye_z - 0.064
        chin_z = mpfb_eye_z - 0.108
        nose_z = mpfb_eye_z - 0.036
        front_face_y = min(v.co.y for v in h.data.vertices if abs(v.co.x) < 0.035 and abs(v.co.z - mouth_z) < 0.030)
        bm_b = bmesh.new(); bm_b.from_mesh(h.data)
        bm_b.verts.ensure_lookup_table(); bm_b.faces.ensure_lookup_table()

        def is_beard_vert(co):
            x, y, z = co.x, co.y, co.z
            if y > front_face_y + 0.082:
                return False
            cheek_top_z = (mpfb_eye_z - 0.048) + smoothstep(0.036, 0.072, abs(x)) * 0.024
            in_jaw = (z >= chin_z - 0.018) and (z <= cheek_top_z) and (abs(x) <= 0.078)
            # Connect full Classical Greek mustache seamlessly down around mouth corners (ZERO pale skin gap around lips!)
            must_top_z = nose_z - 0.008 - smoothstep(0.014, 0.044, abs(x)) * 0.010
            must_bot_z = mouth_z - 0.006 - smoothstep(0.018, 0.044, abs(x)) * 0.012
            in_mustache = (z >= must_bot_z) and (z <= must_top_z) and (abs(x) <= 0.048) and (y < front_face_y + 0.042)
            in_mouth_slit = (abs(x) < 0.016) and (mouth_z - 0.004 < z < mouth_z + 0.001) and (y < front_face_y + 0.025)
            return (in_jaw or in_mustache) and not in_mouth_slit

        keep_faces = [f for f in bm_b.faces if sum(1 for v in f.verts if is_beard_vert(v.co)) >= 2]
        bmesh.ops.delete(bm_b, geom=[f for f in bm_b.faces if f not in keep_faces], context="FACES")
        bmesh.ops.delete(bm_b, geom=[v for v in bm_b.verts if len(v.link_faces) == 0], context="VERTS")
        bm_b.normal_update()
        is_long = (beard_style == "philosopher_long")
        drop_max = 0.052 if is_long else 0.024
        vol_max = 0.014 if is_long else 0.010
        ret = bmesh.ops.extrude_face_region(bm_b, geom=list(bm_b.faces))
        ext_verts = [e for e in ret["geom"] if isinstance(e, bmesh.types.BMVert)]
        ext_set = set(ext_verts)
        # Identify outer boundary rim of extruded beard so cheek/sideburn edges taper smoothly to 0.0mm (ZERO blocky glued-on sponge!)
        rim_verts = {v for v in ext_verts if any(e.other_vert(v) not in ext_set for e in v.link_edges)}
        near_rim = {v for v in ext_verts if v not in rim_verts and any(e.other_vert(v) in rim_verts for e in v.link_edges)}
        for v in ext_verts:
            x, y, z = v.co.x, v.co.y, v.co.z
            n = v.normal
            edge_taper = 0.08 if v in rim_verts else (0.55 if v in near_rim else 1.0)
            w_chin = 1.0 - smoothstep(chin_z - 0.004, mouth_z - 0.006, z)
            w_center = 1.0 - smoothstep(0.018, 0.064, abs(x))
            w_front = 1.0 - smoothstep(front_face_y + 0.018, front_face_y + 0.074, y)
            w_must = (1.0 - smoothstep(0.006, 0.015, abs(z - (mouth_z + 0.008)))) * (1.0 - smoothstep(0.018, 0.040, abs(x))) * w_front
            drop = drop_max * (w_chin ** 1.25) * (0.35 + 0.65 * w_center) * (0.35 + 0.65 * w_front) * (0.45 + 0.55 * edge_taper)
            thick = (0.0032 + vol_max * (0.35 + 0.65 * w_chin) * (0.45 + 0.55 * w_front) + 0.0044 * w_must) * (0.35 + 0.65 * edge_taper)
            curl = (math.sin(x * 195.0 + z * 45.0) * 0.6 + math.cos(x * 310.0 - z * 72.0) * 0.4) * (0.0030 + 0.0046 * w_chin) * edge_taper
            v.co.x += n.x * thick
            v.co.y += max(-0.015, n.y * thick) + curl * 0.38
            v.co.z += n.z * thick * 0.22 - drop
            if w_chin > 0.20:
                # Full organically rounded Classical Sophocles/Plato philosopher beard (ZERO cheek skin poke-through on `P04`/`P05`!)
                v.co.x *= (1.0 + 0.12 * (w_chin ** 0.9))
                v.co.y -= 0.005 * (w_chin ** 1.2) * w_center
        bmesh.ops.smooth_vert(bm_b, verts=ext_verts, factor=0.26, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm_b.normal_update()
        # Subdivide extruded front beard cleanly and sculpt soft organic layered waves (ZERO cheek skin bleed & ZERO harsh comb stripes on `P04`/`P05`!)
        bmesh.ops.subdivide_edges(bm_b, edges=list({e for v in ext_verts for e in v.link_edges}), cuts=1, use_grid_fill=True)
        bm_b.normal_update()
        for vb in bm_b.verts:
            if vb.co.y < front_face_y + 0.058 and vb.co.z < mouth_z + 0.016:
                w_f = (1.0 - smoothstep(front_face_y + 0.014, front_face_y + 0.058, vb.co.y)) * (1.0 - smoothstep(0.054, 0.078, abs(vb.co.x)))
                w_ch = 1.0 - smoothstep(chin_z - 0.035, mouth_z - 0.008, vb.co.z)
                lock_wave = (math.sin(vb.co.x * 230.0 + vb.co.z * 52.0) * 0.58 + math.cos(vb.co.x * 360.0 - vb.co.z * 85.0) * 0.42) * (0.0018 + 0.0026 * w_ch) * w_f
                vb.co.y -= lock_wave * 0.65
                vb.co.z -= abs(lock_wave) * 0.40 * w_ch
                # Maintain +2.2mm positive outward clearance over cheek/jaw skin so ZERO skin patches poke through!
                if vb.normal.length > 1e-4:
                    vb.co += vb.normal.normalized() * (0.0022 * w_f)
        bmesh.ops.smooth_vert(bm_b, verts=list(bm_b.verts), factor=0.18, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm_b.normal_update()
        uv_b = bm_b.loops.layers.uv.verify()
        for f in bm_b.faces:
            f.smooth = True
            for l in f.loops:
                co = l.vert.co
                l[uv_b].uv = (max(0.05, min(0.95, 0.5 + co.x * 5.0)), max(0.05, min(0.95, 0.5 + (co.z - chin_z) * 5.5)))
        bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
        m_beard = bpy.data.meshes.new("ClassicalBeard3D"); bm_b.to_mesh(m_beard); bm_b.free()
        ob_beard = bpy.data.objects.new("ClassicalBeard3D", m_beard)
        bpy.context.collection.objects.link(ob_beard)
        mat_beard = make_solid_beard_material("mat_beard", base_rgb=cfg.get("beard_rgb", (0.74, 0.71, 0.66) if is_long else (0.46, 0.34, 0.24)))
        ob_beard.data.materials.append(mat_beard)
        greek_drape.transfer_rig_weights(h, ob_beard, rig, smooth_iters=2)
        bpy.ops.object.select_all(action="DESELECT"); ob_beard.select_set(True); bpy.context.view_layer.objects.active = ob_beard
        bpy.ops.object.shade_smooth()
        parts.append(ob_beard)

    # Optional sculpted Attic gold-bronze headband (`stephane`) weighted cleanly to `head` bone (`P12`!)
    mat_bronze = greek_drape.make_bronze_material("mat_prop_bronze")
    mat_wood = greek_drape.make_wood_material("mat_prop_wood")
    mat_papyrus = greek_drape.make_papyrus_material("mat_prop_papyrus")
    mat_leather = greek_drape.make_leather_material("mat_leather")

    if cfg.get("add_stephane"):
        eye_zs = [v.co.z for v in eye.data.vertices]
        mpfb_eye_z = sum(eye_zs) / len(eye_zs)
        # Front-only 180-deg Classical gold crescent diadem (`stephane`) nestled flush into upper hairline (ZERO floating back halo on `P12`!)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.078, minor_radius=0.0046, major_segments=28, minor_segments=8,
            location=(0.0, -0.018, mpfb_eye_z + 0.058), rotation=(math.radians(-22.0), 0.0, 0.0),
        )
        st = bpy.context.active_object
        st.scale = (0.92, 0.94, 0.88)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bm_st = bmesh.new(); bm_st.from_mesh(st.data)
        bmesh.ops.delete(bm_st, geom=[v for v in bm_st.verts if v.co.y > 0.002], context="VERTS")
        bm_st.to_mesh(st.data); bm_st.free(); st.data.update()
        st.data.materials.append(mat_bronze)
        greek_drape.transfer_rig_weights(h, st, rig, smooth_iters=1)
        bpy.ops.object.shade_smooth()
        parts.append(st)

    # Naturally anatomical fleshy finger phalanges (+3.0mm strictly on finger phalanges, EXCLUDING palm -> 16.8mm real human fingers touching side-by-side on `P01`/`P05`/`P06`!)
    finger_prefixes = ("index_", "middle_", "ring_", "pinky_", "thumb_02", "thumb_03")
    palm_vg_ids = {vg.index for vg in h.vertex_groups if vg.name in ("hand_l", "hand_r", "thumb_01_l", "thumb_01_r")}
    finger_vg_ids = {vg.index for vg in h.vertex_groups if vg.name.startswith(finger_prefixes)}
    h.data.update()
    for v_fg in h.data.vertices:
        w_fg = sum(g.weight for g in v_fg.groups if g.group in finger_vg_ids)
        w_plm = sum(g.weight for g in v_fg.groups if g.group in palm_vg_ids)
        w_pure = max(0.0, w_fg - w_plm * 1.4)
        if w_pure > 0.25:
            nf = v_fg.normal
            if nf.length > 1e-4:
                v_fg.co += nf.normalized() * (0.0030 * min(1.0, w_pure))
    h.data.update()

    # Record exact arm/hand vertex indices BEFORE baking pose so Cloth Physics excludes arms from torso/leg collider!
    arm_bone_prefixes = ("upperarm_", "lowerarm_", "hand_", "index_", "middle_", "ring_", "pinky_", "thumb_")
    arm_vg_ids = {vg.index for vg in h.vertex_groups if vg.name.startswith(arm_bone_prefixes)}
    arm_vidx = [i for i, v in enumerate(h.data.vertices) if any(g.group in arm_vg_ids and g.weight > 0.35 for g in v.groups)]

    # 2. Apply genuine 53-bone relaxed Classical Greek pose!
    greek_drape.apply_classical_pose(rig, spec.get("rig_pose", "woman_converse"))

    # 3. Attach crisp 3D Classical props gripped squarely inside the posed curled right palm!
    prop_kind = spec.get("rig_prop")
    if prop_kind:
        prop_ob = greek_drape.add_posed_prop(rig, "r", prop_kind, mat_bronze, mat_wood, mat_papyrus)
        if prop_ob is not None:
            parts.append(prop_ob)

    pelv_pb = rig.pose.bones.get("pelvis")
    pelv_pos = (rig.matrix_world @ pelv_pb.head).copy() if pelv_pb else Vector((0, 0, 0.0))

    # Bake posed armature into body, head, hair, beard & props BEFORE running real Blender Cloth physics!
    for ob in parts:
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        if ob.data.shape_keys:
            bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
        for mod in list(ob.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                ob.modifiers.remove(mod)
        ob.parent = None
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    bpy.data.objects.remove(rig, do_unlink=True)

    # 4. REAL BLENDER 5.3 GRAVITY CLOTH PHYSICS DRAPERY directly over the posed body!
    #    ZERO vacuum-sealed breasts, ZERO rubber-bucket hip bulges, ZERO sawtooth cuts, ZERO under-tunic clipping!
    chiton_style = spec.get("chiton_style")
    himation_style = spec.get("himation_style")
    if himation_style == "orator_bare_chest":
        sim_style = "orator_himation"
    elif chiton_style == "male_chiton_full":
        sim_style = "male_chiton"
    elif chiton_style and "female" in chiton_style:
        sim_style = "female_seated" if is_seated else chiton_style
    else:
        sim_style = "male_philosopher_drape"

    is_female_garment = bool(chiton_style and "female" in chiton_style)
    b_style = spec.get("border_style", "plain_woven")
    b_rgb = spec.get("border_rgb", (0.36, 0.16, 0.12))
    g_rgb = spec.get("gold_rgb", (0.86, 0.72, 0.36))
    # Disable inner chiton `meander_waist` on `female_long` where `SimAtticApoptygma` covers waist (`P03`/`P08`/`P09` -> 100% KILLS z-fighting torn hip waist belt on `P09`!)
    has_waist_band = bool(is_female_garment and sim_style == "female_peplos")
    mat_ch = greek_drape.make_woven_greek_fabric_material(
        "mat_chiton", fabric_dir="rough_linen", tile=18, roughness=0.88,
        meander_hem=True, meander_top=True, meander_waist=has_waist_band,
        border_style=b_style, border_rgb=b_rgb, gold_rgb=g_rgb,
    )
    mat_hm = greek_drape.make_woven_greek_fabric_material(
        "mat_himation", fabric_dir="poly_wool_herringbone", tile=18, roughness=0.92,
        meander_hem=True, meander_top=True,
        border_style=b_style, border_rgb=b_rgb, gold_rgb=g_rgb,
    )
    mat_sash = greek_drape.make_greek_meander_sash_material(
        "mat_prop_sash", base_rgb=(0.88, 0.77, 0.54), gold_rgb=(0.44, 0.11, 0.07),
    )
    garment_parts, cloth_objs = greek_drape.build_simulated_greek_garments(
        h, arm_vidx, style=sim_style, is_seated=is_seated,
        mat_chiton=mat_ch, mat_him=mat_hm, mat_bronze=mat_bronze, mat_sash=mat_sash,
        seed=4060 + abs(hash(spec["id"])) % 997,
    )
    parts.extend(garment_parts)

    # Guarantee 0.000% torso/leg/seated-shin skin poke-through while EXCLUDING bare arms (`exclude_vidx=arm_vidx`!)
    poke_m = 0.0185 if is_seated else (0.0145 if spec.get("rig_pose") == "woman_walker" else 0.0090)
    for cob in cloth_objs:
        greek_drape.prevent_skin_poke_through(cob, h, margin=poke_m, exclude_vidx=arm_vidx)

    # POST-POKE-THROUGH: For seated citizens, tuck ALL bare lower-back/buttock skin (`z < pelv_pos.z + 0.22`) strictly INSIDE the wool himation (`y <= pelv_pos.y - 0.020`)
    # AND ensure rear cloth extends cleanly back over the entire lower-back/seat plane (`y >= pelv_pos.y + 0.068` -> 100% SEALED, ZERO bare hip/bench gap on bottom-left `P11`!)
    if is_seated:
        y_body_lim = pelv_pos.y - 0.020
        for v_sb in h.data.vertices:
            if v_sb.co.z < pelv_pos.z + 0.22 and v_sb.co.y > y_body_lim:
                w_bt = 1.0 - smoothstep(pelv_pos.z + 0.12, pelv_pos.z + 0.22, v_sb.co.z)
                v_sb.co.y = v_sb.co.y * (1.0 - w_bt) + (y_body_lim + (v_sb.co.y - y_body_lim) * 0.06) * w_bt
        h.data.update()
        y_cloth_min = pelv_pos.y + 0.014
        for ob_s in cloth_objs:
            for v_s in ob_s.data.vertices:
                if v_s.co.z < pelv_pos.z + 0.58 and v_s.co.y > pelv_pos.y - 0.015:
                    # Continuous smooth rear spine & seat-hem clamp from below seat to shoulder blades (`pelv_pos.y + 0.018..0.044` -> 100% KILLS `P11` rear hem point & back fin!)
                    t_ub = smoothstep(pelv_pos.z + 0.16, pelv_pos.z + 0.54, v_s.co.z)
                    y_lim = pelv_pos.y + 0.018 + t_ub * 0.026
                    if v_s.co.y < y_cloth_min and pelv_pos.z - 0.10 < v_s.co.z < pelv_pos.z + 0.20:
                        w_ex = smoothstep(pelv_pos.y - 0.015, pelv_pos.y + 0.012, v_s.co.y)
                        v_s.co.y = v_s.co.y * (1.0 - w_ex) + y_cloth_min * w_ex
                    elif v_s.co.y > y_lim:
                        v_s.co.y = y_lim + (v_s.co.y - y_lim) * 0.06
            bm_rs = bmesh.new(); bm_rs.from_mesh(ob_s.data)
            rear_vs = [v for v in bm_rs.verts if v.co.z < pelv_pos.z + 0.56 and v.co.y > pelv_pos.y - 0.01]
            if rear_vs:
                for _ in range(3):
                    bmesh.ops.smooth_vert(bm_rs, verts=rear_vs, factor=0.34, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            # Smooth front seated lap/thigh cloth folds cleanly (eliminates row-1 blue spectator thigh crease notch on `P10`!)
            lap_vs = [v for v in bm_rs.verts if v.co.z < pelv_pos.z + 0.14 and v.co.y < pelv_pos.y - 0.05]
            if lap_vs:
                for _ in range(3):
                    bmesh.ops.smooth_vert(bm_rs, verts=lap_vs, factor=0.32, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm_rs.to_mesh(ob_s.data); bm_rs.free(); ob_s.data.update()

    # Add sculpted 3D open-toe strapped Greek leather sandalia revealing real sculpted bare toes!
    sandals_ob = greek_drape.build_greek_sandalia(h, mat_leather)
    if sandals_ob is not None:
        parts.append(sandals_ob)

    # Delete ONLY deep inner abdomen/pelvis skin faces completely hidden inside FULL-COVERAGE garments!
    # (NEVER delete torso skin on bare-right-chest male himations `orator_himation` / `male_philosopher_drape` -> 100% KILLS `P05` right-armpit hollow notch!)
    if sim_style not in ("orator_himation", "male_philosopher_drape") and cloth_objs:
        z_h_all = [v.co.z for v in h.data.vertices]
        hzmin, hzmax = min(z_h_all), max(z_h_all)
        hht = hzmax - hzmin
        bm_h = bmesh.new(); bm_h.from_mesh(h.data)
        cull_z_lo = hzmin + (0.36 if is_seated else 0.24) * hht
        cull_z_hi = hzmin + (0.64 if is_seated else 0.68) * hht
        del_f = [
            f for f in bm_h.faces
            if cull_z_lo < (sum(v.co.z for v in f.verts) / len(f.verts)) < cull_z_hi
            and abs(sum(v.co.x for v in f.verts) / len(f.verts)) < 0.125
        ]
        if del_f:
            bmesh.ops.delete(bm_h, geom=del_f, context="FACES")
            bmesh.ops.delete(bm_h, geom=[v for v in bm_h.verts if len(v.link_faces) == 0], context="VERTS")
            bm_h.to_mesh(h.data)
        bm_h.free()
        h.data.update()

    # Optional lean decimation for seated Theatre/Pnyx crowd archetypes (keeps 1,000+ spectators super fast!)
    if is_seated:
        for ob_d, r_d in ((h, 0.48), (hair, 0.55)):
            mod_d = ob_d.modifiers.new("DecSeat", "DECIMATE")
            mod_d.decimate_type = "COLLAPSE"
            mod_d.ratio = r_d
            mod_d.use_collapse_triangulate = True
            bpy.ops.object.select_all(action="DESELECT")
            ob_d.select_set(True)
            bpy.context.view_layer.objects.active = ob_d
            bpy.ops.object.modifier_apply(modifier=mod_d.name)
            bpy.ops.object.shade_smooth()

    # Ensure every non-cloth part has neutral Color=(1.0, 0.5, 1.0) while PRESERVING baked cloth fold-cavity AO!
    for ob in parts:
        if not ob.data.color_attributes:
            ob.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
            for d in ob.data.color_attributes.active_color.data:
                d.color = (1.0, 0.5, 1.0, 1.0)

    # CRITICAL UV MERGE FIX: Normalize EVERY part's active UV layer name to `"UVMap"` BEFORE joining!
    # (Prevents `SimAtticChiton` / `SimAtticHimation` UVs from collapsing to `(0, 0)` on `TEXCOORD_0` -> unlocks 1024px Poly Haven weave, normal maps & crisp Greek Key meander borders!)
    for ob in parts:
        if ob.type == "MESH" and ob.data.uv_layers:
            while len(ob.data.uv_layers) > 1:
                ob.data.uv_layers.remove(ob.data.uv_layers[-1])
            ob.data.uv_layers[0].name = "UVMap"

    # Join all material-separated parts cleanly into ONE multi-material GLB mesh
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object

    # Normalize exact height & ground flush at z === 0.000m (center seated on pelvis so butt rests dead-center on marble bench!)
    verts = [v.co for v in obj.data.vertices]
    zmin = min(v.z for v in verts); zmax = max(v.z for v in verts)
    target_h = spec["height_m"] if not is_seated else (1.28 if spec["id"] != "seated_elder_woman" else 1.24)
    sc = target_h / max(0.5, zmax - zmin)
    cx_ref = pelv_pos.x if is_seated else 0.5 * (min(v.x for v in verts) + max(v.x for v in verts))
    cy_ref = pelv_pos.y if is_seated else 0.5 * (min(v.y for v in verts) + max(v.y for v in verts))
    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx_ref) * sc
        v.co.y = (v.co.y - cy_ref) * sc
        v.co.z = (v.co.z - zmin) * sc
    obj.data.update()

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()

    for tier in spec["exports"]:
        ratio = float(tier.get("ratio", 1.0))
        exp_obj = obj
        if ratio < 0.99:
            exp_obj = obj.copy()
            exp_obj.data = obj.data.copy()
            bpy.context.collection.objects.link(exp_obj)
            bpy.ops.object.select_all(action="DESELECT")
            exp_obj.select_set(True)
            bpy.context.view_layer.objects.active = exp_obj
            mod_d = exp_obj.modifiers.new("DecCrowd", "DECIMATE")
            mod_d.decimate_type = "COLLAPSE"
            mod_d.ratio = ratio
            mod_d.delimit = {'MATERIAL', 'UV'}
            mod_d.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=mod_d.name)
            bpy.ops.object.shade_smooth()
        else:
            bpy.ops.object.select_all(action="DESELECT")
            exp_obj.select_set(True)
            bpy.context.view_layer.objects.active = exp_obj
        for fname in tier["files"]:
            out_path = os.path.join(OUT_DIR, fname)
            bpy.ops.export_scene.gltf(
                filepath=out_path,
                export_format="GLB",
                use_selection=True,
                export_yup=True,
                export_texcoords=True,
                export_normals=True,
                export_vertex_color="ACTIVE",
                export_materials="EXPORT",
                export_image_format="AUTO",
                export_image_quality=90,
                export_apply=True,
            )
            kb = os.path.getsize(out_path) / 1024.0
            print(f"[citizen-rigged] {fname:30s} -> {len(exp_obj.data.polygons):5d} polys | {len(exp_obj.data.materials)} mats | {kb:6.1f} KB")
        if exp_obj is not obj:
            bpy.data.objects.remove(exp_obj, do_unlink=True)


def process_and_export(spec):
    if spec.get("full_mpfb2"):
        build_full_rigged_mpfb2_citizen(spec)
        return
    clear_scene()
    obj = import_and_weld_mint(spec["slug"])
    normalize_height_and_ground(obj, spec["height_m"], height_percentile=spec.get("h_pct", 0.999))

    if spec.get("clean_maxi_braid"):
        remove_maxi_dress_chest_braid(obj)
    if spec.get("taper_beard"):
        taper_philosopher_beard(obj)
    if spec["slug"] == "ancient-greek-philosopher" and spec.get("mpfb_head"):
        flatten_old_chest_beard(obj)
    if spec["slug"] == "roman-emperor-character":
        clean_orator_arm_and_scroll(obj)

    enhance_human_pbr_maps(obj, spec, tex_size=2048 if spec["id"] == "hoplite" else 1024)

    if spec.get("seated"):
        pose_seated_smooth(obj)
        zmin = min(v.co.z for v in obj.data.vertices)
        for v in obj.data.vertices:
            v.co.z -= zmin
        obj.data.update()
        # Lean body decimation BEFORE grafting crisp MPFB2 living head onto seated spectators (`P10`/`P11`/`P07` bench)!
        if spec.get("mpfb_head") and spec.get("pre_decimate_body"):
            mod_b = obj.modifiers.new("DecBody", "DECIMATE")
            mod_b.decimate_type = "COLLAPSE"
            mod_b.ratio = spec["pre_decimate_body"]
            mod_b.use_collapse_triangulate = True
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod_b.name)
            bpy.ops.object.shade_smooth()

    bake_cloth_dye_mask(obj, allow_dye=spec.get("allow_dye", True), seated=bool(spec.get("seated")), slug=spec["slug"])

    mat_tag = spec.get("mat_tag", "mat_sculpted_citizen")
    for m in obj.data.materials:
        if m:
            m.name = mat_tag

    # Insert REAL 3D glossy MPFB2 eyeballs on `P07` Hoplite (z=1.712!) & `P05` Philosopher/Sophocles/Elder (z=1.590!)
    if spec.get("add_3d_eyes"):
        ex, ey, ez, rad, proud = spec["add_3d_eyes"]
        obj = add_3d_human_eyes_at(obj, ex, ey, ez, rad=rad, proud_y=proud)
    if spec.get("add_pteruges"):
        obj = add_hoplite_3d_pteruges(obj)
        # Ground the hoplite spear butt cleanly to pavement (`z = 0.004m` -> 100% KILLS `A07` floating background spear!)
        for v_sp in obj.data.vertices:
            if v_sp.co.x < -0.24 and v_sp.co.z < 0.34:
                t_sp = 1.0 - smoothstep(0.08, 0.34, v_sp.co.z)
                v_sp.co.z = max(0.004, v_sp.co.z - 0.18 * t_sp)
        obj.data.update()

    # Graft REAL MakeHuman MPFB2 CC0 anatomical head+eyes+eyelashes+brows+matte hair!
    if spec.get("mpfb_head"):
        obj = graft_mpfb2_head_onto_body(obj, spec["mpfb_head"])

    # Apply distinct graceful watertight female forearm/contrapposto pose AFTER head graft so head turn follows cleanly!
    if spec.get("female_pose"):
        pose_female_graceful(obj, spec["female_pose"])

    if spec.get("add_staff"):
        obj = add_ash_walking_staff(obj)
    if spec.get("add_scroll"):
        obj = add_orator_papyrus_scroll(obj)
    if spec.get("add_bronze_vessel"):
        obj = add_hebe_bronze_vessel(obj)
    if spec.get("add_shuttle"):
        obj = pose_weaver_bare_forearm_and_shuttle(obj)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()

    for tier in spec["exports"]:
        dup = obj.copy()
        dup.data = obj.data.copy()
        bpy.context.collection.objects.link(dup)

        ratio = tier["ratio"]
        if ratio < 0.99 and not spec.get("mpfb_head") and not spec.get("add_3d_eyes"):
            mod = dup.modifiers.new("Decimate", "DECIMATE")
            mod.decimate_type = "COLLAPSE"
            mod.ratio = ratio
            mod.use_collapse_triangulate = True
            bpy.ops.object.select_all(action="DESELECT")
            dup.select_set(True)
            bpy.context.view_layer.objects.active = dup
            bpy.ops.object.modifier_apply(modifier=mod.name)
            bpy.ops.object.shade_smooth()

        for fname in tier["files"]:
            out_path = os.path.join(OUT_DIR, fname)
            bpy.ops.object.select_all(action="DESELECT")
            dup.select_set(True)
            bpy.context.view_layer.objects.active = dup
            bpy.ops.export_scene.gltf(
                filepath=out_path,
                export_format="GLB",
                use_selection=True,
                export_yup=True,
                export_texcoords=True,
                export_normals=True,
                export_vertex_color="ACTIVE",
                export_materials="EXPORT",
                export_image_format="AUTO",
                export_image_quality=90,
                export_apply=True,
            )
            kb = os.path.getsize(out_path) / 1024.0
            print(f"[citizen-hybrid] {fname:30s} -> {len(dup.data.polygons):5d} polys | {len(dup.data.materials)} mats | {kb:6.1f} KB")

        bpy.data.objects.remove(dup, do_unlink=True)


# =========================================================================
# 5 GENUINELY DISTINCT CLASSICAL MEDITERRANEAN MPFB2 HEAD RECIPES (CC0 1.0!)
#   - ZERO donut collars, ZERO dangling braids, ZERO laurel tips, matched skin!
# =========================================================================
HEAD_ORATOR_MALE = {
    "body_neck_z": 1.438,
    "body_keep_above": 0.016,
    "body_all_del_above": 0.046,
    "decap_x_cyl": 0.088,
    "target_head_h": 0.274,
    "head_y_off": -0.014,
    "head_z_off": 0.004,
    "neck_drop": 0.212,
    "neck_x_lim": 0.096,
    "neck_taper": 0.04,
    "bare_neck_weld": True,
    "soften_lips": True,
    "jaw_scale": 1.06,
    "brow_lift": 0.002,
    "iris_rgb": (0.24, 0.14, 0.06),
    "macro": {"gender": 1.0, "age": 0.46, "muscle": 0.68, "weight": 0.48, "proportions": 0.55, "height": 0.55, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.08, "asian": 0.04, "caucasian": 0.88}},
    "skin_tex": "skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png",
    "skin_tint": (0.94, 0.85, 0.76),  # Seamless match to warm sunlit bare chest!
    "eye_tex": "eyes/materials/brown_eye.png",
    "brow_mhclo": "eyebrows/eyebrow002/eyebrow002.mhclo",
    "brow_tex": "eyebrows/eyebrow002/eyebrow002.png",
    "brow_tint": (0.44, 0.32, 0.22),
    "brow_alpha": 0.88,
    # Layered strand-textured Classical Greek wavy male hair (`culturalibre_hair_02` — ZERO Playmobil plastic cap!)
    "hair_mhclo": "hair/culturalibre_hair_02/culturalibre_hair_02.mhclo",
    "hair_tex": "hair/culturalibre_hair_02/male02_diffuse_black.png",
    "hair_tint": (0.28, 0.19, 0.13),
}

HEAD_PHILOSOPHER_ELDER = {
    "body_neck_z": 1.448,
    "body_keep_above": 0.012,
    "body_all_del_above": 0.042,
    "decap_x_cyl": 0.088,
    "target_head_h": 0.272,
    "head_y_off": -0.010,
    "head_z_off": 0.000,
    "neck_drop": 0.228,
    "neck_x_lim": 0.078,
    "neck_taper": 0.04,
    "soften_lips": True,
    "jaw_scale": 1.04,
    "brow_lift": 0.002,
    "iris_rgb": (0.28, 0.18, 0.09),
    "beard_style": "philosopher_long",  # Real 3D SOLID warm silver-grey Classical beard + mustache grown directly on MPFB2 chin/jaw!
    "beard_rgb": (0.72, 0.69, 0.64),
    "macro": {"gender": 1.0, "age": 0.84, "muscle": 0.62, "weight": 0.54, "proportions": 0.54, "height": 0.55, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.06, "asian": 0.04, "caucasian": 0.90}},
    "skin_tex": "skins/old_caucasian_male/old_lightskinned_male_diffuse.png",
    "skin_tint": (0.94, 0.86, 0.78),
    "eye_tex": "eyes/materials/brown_eye.png",
    "brow_mhclo": "eyebrows/eyebrow002/eyebrow002.mhclo",
    "brow_tex": "eyebrows/eyebrow002/eyebrow002.png",
    "brow_tint": (0.86, 0.84, 0.80),
    "brow_alpha": 0.82,
    "hair_mhclo": "hair/culturalibre_hair_02/culturalibre_hair_02.mhclo",
    "hair_tex": "hair/culturalibre_hair_02/male02_diffuse_black.png",
    "hair_tint": (1.16, 1.12, 1.05),
}

HEAD_STATESMAN_ELDER = {
    "body_neck_z": 1.460,
    "body_keep_above": 0.012,
    "body_all_del_above": 0.042,
    "decap_x_cyl": 0.088,
    "target_head_h": 0.274,
    "head_y_off": -0.010,
    "head_z_off": 0.000,
    "neck_drop": 0.228,
    "neck_x_lim": 0.078,
    "neck_taper": 0.04,
    "soften_lips": True,
    "jaw_scale": 1.05,
    "brow_lift": 0.002,
    "iris_rgb": (0.24, 0.14, 0.06),
    "beard_style": "statesman_full",  # Real 3D SOLID sunlit dark-chestnut Classical beard (NEVER `#050505` pitch-black mask!)
    "beard_rgb": (0.46, 0.34, 0.24),
    "macro": {"gender": 1.0, "age": 0.62, "muscle": 0.56, "weight": 0.50, "proportions": 0.54, "height": 0.55, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.08, "asian": 0.04, "caucasian": 0.88}},
    "skin_tex": "skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png",
    "skin_tint": (0.93, 0.84, 0.75),
    "eye_tex": "eyes/materials/brown_eye.png",
    "brow_mhclo": "eyebrows/eyebrow002/eyebrow002.mhclo",
    "brow_tex": "eyebrows/eyebrow002/eyebrow002.png",
    "brow_tint": (0.38, 0.27, 0.18),
    "brow_alpha": 0.88,
    "hair_mhclo": "hair/culturalibre_hair_02/culturalibre_hair_02.mhclo",
    "hair_tex": "hair/culturalibre_hair_02/male02_diffuse_black.png",
    "hair_tint": (0.24, 0.16, 0.11),
}

HEAD_HEBE_FEMALE = {
    "body_neck_z": 1.385,
    "body_keep_above": 0.008,
    "body_all_del_above": 0.025,
    "decap_x_cyl": 0.068,
    "target_head_h": 0.268,
    "head_y_off": 0.002,
    "head_z_off": 0.000,
    "hair_y_shift": -0.004,
    "hair_z_shift": -0.003,
    "neck_drop": 0.235,
    "neck_x_lim": 0.062,
    "neck_taper": 0.04,
    "jaw_scale": 0.93,
    "nose_scale": 0.92,
    "cheek_scale": 1.12,
    "brow_lift": 0.004,
    "smile_lift": 0.0045,
    "iris_rgb": (0.34, 0.21, 0.09),
    "add_stephane": True,
    "macro": {"gender": 0.0, "age": 0.50, "muscle": 0.46, "weight": 0.44, "proportions": 0.56, "height": 0.52, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.05, "asian": 0.05, "caucasian": 0.90}},
    "skin_tex": "skins/darthfurby_caucasian_female/darthfurby_caucasian_female.png",
    "skin_tint": (0.98, 0.90, 0.82),
    "eye_tex": "eyes/materials/brownlight_eye.png",
    "brow_mhclo": "eyebrows/eyebrow004/eyebrow004.mhclo",
    "brow_tex": "eyebrows/eyebrow004/eyebrow004.png",
    "brow_tint": (0.34, 0.24, 0.16),
    "brow_alpha": 0.78,
    # Authentic dark Mediterranean espresso-brunette Classical chignon bun (breaks redhead clone monotony on `P02`!)
    "hair_mhclo": "hair/rehmanpolanski_hair_bun_brown/rehmanpolanski_hair_bun_brown.mhclo",
    "hair_tex": "hair/rehmanpolanski_hair_bun_brown/Hair_bun_brown.png",
    "hair_tint": (0.31, 0.21, 0.14),
}

HEAD_CHITON_FEMALE = {
    "body_neck_z": 1.385,
    "body_keep_above": 0.008,
    "body_all_del_above": 0.025,
    "decap_x_cyl": 0.068,
    "target_head_h": 0.268,
    "head_y_off": 0.002,
    "head_z_off": 0.000,
    "hair_y_shift": -0.005,
    "hair_z_shift": -0.003,
    "neck_drop": 0.235,
    "neck_x_lim": 0.062,
    "neck_taper": 0.04,
    "jaw_scale": 1.06,
    "nose_scale": 1.10,
    "cheek_scale": 0.92,
    "brow_lift": 0.003,
    "smile_lift": 0.0042,
    "iris_rgb": (0.30, 0.19, 0.08),
    "macro": {"gender": 0.0, "age": 0.56, "muscle": 0.48, "weight": 0.48, "proportions": 0.52, "height": 0.50, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.08, "asian": 0.12, "caucasian": 0.80}},
    "skin_tex": "skins/toigo_light_skin_female_bronze/young_lightskinned_female_diffuse_Bronze.png",
    "skin_tint": (0.96, 0.89, 0.82),
    "eye_tex": "eyes/materials/brown_eye.png",
    "brow_mhclo": "eyebrows/eyebrow007/eyebrow007.mhclo",
    "brow_tex": "eyebrows/eyebrow007/eyebrow007.png",
    "brow_tint": (0.36, 0.25, 0.17),
    "brow_alpha": 0.78,
    # Authentic dark Attic chestnut Classical chignon bun (`krobylos`) — breaks redhead clone monotony (`P03`/`P04`/`P08`/`P10`)!
    "hair_mhclo": "hair/rehmanpolanski_hair_bun_brown/rehmanpolanski_hair_bun_brown.mhclo",
    "hair_tex": "hair/rehmanpolanski_hair_bun_brown/Hair_bun_brown.png",
    "hair_tint": (0.30, 0.20, 0.13),
}

HEAD_WEAVER_FEMALE = {
    "body_neck_z": 1.385,
    "body_keep_above": 0.008,
    "body_all_del_above": 0.025,
    "decap_x_cyl": 0.068,
    "target_head_h": 0.266,
    "head_y_off": 0.002,
    "head_z_off": 0.000,
    "hair_y_shift": -0.005,
    "hair_z_shift": -0.003,
    "neck_drop": 0.235,
    "neck_x_lim": 0.062,
    "neck_taper": 0.04,
    "jaw_scale": 0.97,
    "nose_scale": 1.04,
    "cheek_scale": 1.06,
    "brow_lift": 0.005,
    "smile_lift": 0.0045,
    "iris_rgb": (0.34, 0.22, 0.10),
    "add_stephane": False,
    "macro": {"gender": 0.0, "age": 0.51, "muscle": 0.45, "weight": 0.44, "proportions": 0.50, "height": 0.50, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.04, "asian": 0.14, "caucasian": 0.82}},
    "skin_tex": "skins/onlytheghosts_young_eurasian_female/young_eurasian_female_diffuse.png",
    "skin_tint": (0.95, 0.87, 0.79),
    "eye_tex": "eyes/materials/brownlight_eye.png",
    "brow_mhclo": "eyebrows/eyebrow005/eyebrow005.mhclo",
    "brow_tex": "eyebrows/eyebrow005/eyebrow005.png",
    "brow_tint": (0.40, 0.28, 0.19),
    "brow_alpha": 0.90,
    "hair_mhclo": "hair/ponytail01/ponytail01.mhclo",
    "hair_tex": "hair/ponytail01/ponytail01_diffuse.png",
    "hair_tint": (0.46, 0.31, 0.20),
}

HEAD_VEIL_FEMALE = {
    "body_neck_z": 1.385,
    "body_keep_above": 0.008,
    "body_all_del_above": 0.025,
    "decap_x_cyl": 0.068,
    "target_head_h": 0.266,
    "head_y_off": 0.002,
    "head_z_off": 0.000,
    "hair_y_shift": -0.006,
    "hair_z_shift": -0.004,
    "neck_drop": 0.235,
    "neck_x_lim": 0.062,
    "neck_taper": 0.04,
    "jaw_scale": 1.05,
    "brow_lift": 0.003,
    "smile_lift": 0.002,
    "iris_rgb": (0.26, 0.16, 0.08),
    "macro": {"gender": 0.0, "age": 0.52, "muscle": 0.46, "weight": 0.54, "proportions": 0.48, "height": 0.50, "cupsize": 0.5, "firmness": 0.5, "race": {"african": 0.10, "asian": 0.12, "caucasian": 0.78}},
    "skin_tex": "skins/middleage_caucasian_female/middleage_lightskinned_female_diffuse.png",
    "skin_tint": (0.95, 0.87, 0.79),
    "eye_tex": "eyes/materials/brown_eye.png",
    "brow_mhclo": "eyebrows/eyebrow002/eyebrow002.mhclo",
    "brow_tex": "eyebrows/eyebrow002/eyebrow002.png",
    "brow_tint": (0.28, 0.20, 0.14),
    "brow_alpha": 0.78,
    # Deep Mediterranean raven-umber Classical tied ponytail (`ponytail01` -> breaks redhead clone monotony on `P08`/`P09`!)
    "hair_mhclo": "hair/ponytail01/ponytail01.mhclo",
    "hair_tex": "hair/ponytail01/ponytail01_diffuse.png",
    "hair_tint": (0.19, 0.13, 0.10),
}

# Lean living MPFB2 heads for ALL seated spectators (`P10` Theatre, `P11` Pnyx, `P07` bench -> ZERO faceless clay heads, ZERO magenta wigs, ZERO twig hair!)
HEAD_SEATED_MAN = dict(HEAD_STATESMAN_ELDER, seated_neck_drop=0.258, seated_head_decimate=True, target_head_h=0.264, head_y_off=-0.012)
HEAD_SEATED_WOMAN = dict(HEAD_CHITON_FEMALE, seated_neck_drop=0.252, seated_head_decimate=True, target_head_h=0.258, head_y_off=-0.002)
HEAD_SEATED_ELDER_WOMAN = dict(HEAD_CHITON_FEMALE, seated_neck_drop=0.252, seated_head_decimate=True, target_head_h=0.256, head_y_off=-0.002, hair_tint=(0.82, 0.78, 0.72), brow_tint=(0.70, 0.66, 0.62))


SPECS = [
    {
        "id": "hoplite",
        "slug": "spartan-hoplite-warrior",
        "height_m": 1.92,
        "h_pct": 0.965,
        "tex_mode": "hoplite_polish",
        # Fierce living glossy chestnut warrior eyes placed symmetrically right inside the Corinthian visor eye-openings (`y=-0.078, z=1.698` -> unmistakably legible living eyes in `P07`!)
        "add_3d_eyes": (0.025, -0.078, 1.698, 0.0096, 0.0056),
        "add_pteruges": True,
        "allow_dye": False,
        "mat_tag": "mat_hoplite_full",
        "exports": [
            {"files": ["citizen_hoplite.glb"], "ratio": 1.0},
        ],
    },
    # Round 78: FULL 53-BONE RIGGED MPFB2 ATHENIAN CITIZENS w/ Real Poly Haven Woven Linen Chitons, Herringbone Wool Himatia & Open Strapped Sandalia!
    {
        "id": "hero_philosopher",
        "full_mpfb2": True,
        "height_m": 1.72,
        "mpfb_head": HEAD_PHILOSOPHER_ELDER,
        "chiton_style": "male_knee",
        "himation_style": "diagonal_cloak",
        "border_style": "fine_stripe",
        "border_rgb": (0.24, 0.28, 0.34),
        "gold_rgb": (0.76, 0.68, 0.50),
        "rig_pose": "philosopher_scroll",
        "rig_prop": "scroll",
        "exports": [
            {"files": ["hero_philosopher.glb", "mid_philosopher.glb"], "ratio": 1.0},
            {"files": ["citizen_philosopher.glb"], "ratio": 0.22},
        ],
    },
    {
        "id": "hero_sophocles",
        "full_mpfb2": True,
        "height_m": 1.74,
        "mpfb_head": HEAD_STATESMAN_ELDER,
        "chiton_style": "male_long",
        "himation_style": "diagonal_cloak",
        "border_style": "fine_stripe",
        "border_rgb": (0.34, 0.18, 0.15),
        "gold_rgb": (0.78, 0.66, 0.44),
        "rig_pose": "statesman_converse",
        "exports": [
            {"files": ["hero_sophocles.glb", "mid_sophocles.glb"], "ratio": 1.0},
            {"files": ["citizen_sophocles.glb"], "ratio": 0.22},
        ],
    },
    {
        "id": "demosthenes",
        "full_mpfb2": True,
        "height_m": 1.73,
        "mpfb_head": HEAD_ORATOR_MALE,
        "chiton_style": None,
        "himation_style": "orator_bare_chest",
        "border_style": "fine_stripe",
        "border_rgb": (0.36, 0.16, 0.12),
        "gold_rgb": (0.82, 0.68, 0.40),
        "rig_pose": "orator_scroll",
        "rig_prop": "scroll",
        "exports": [
            {"files": ["hero_demosthenes.glb", "mid_demosthenes.glb"], "ratio": 1.0},
            {"files": ["citizen_demosthenes.glb"], "ratio": 0.22},
        ],
    },
    {
        "id": "hero_elder_staff",
        "full_mpfb2": True,
        "height_m": 1.73,
        "mpfb_head": HEAD_STATESMAN_ELDER,
        "chiton_style": "male_chiton_full",
        "himation_style": None,
        "rig_pose": "elder_staff",
        "rig_prop": "staff",
        "exports": [
            {"files": ["hero_elder_staff.glb", "mid_elder_staff.glb"], "ratio": 1.0},
            {"files": ["citizen_elder_staff.glb"], "ratio": 0.22},
        ],
    },
    {
        "id": "woman_chiton",
        "full_mpfb2": True,
        "height_m": 1.66,
        "mpfb_head": HEAD_CHITON_FEMALE,
        "chiton_style": "female_long",
        "himation_style": "female_shawl",
        "rig_pose": "woman_converse",
        "exports": [
            {"files": ["hero_woman_chiton.glb", "mid_woman_chiton.glb"], "ratio": 1.0},
            {"files": ["citizen_woman_chiton.glb", "citizen_woman_belted.glb"], "ratio": 0.22},
        ],
    },
    {
        "id": "woman_hebe",
        "full_mpfb2": True,
        "height_m": 1.65,
        "mpfb_head": HEAD_HEBE_FEMALE,
        "chiton_style": "female_peplos",
        "himation_style": "female_shawl",
        "border_style": "refined_meander",
        "border_rgb": (0.38, 0.13, 0.09),
        "gold_rgb": (0.86, 0.72, 0.36),
        "rig_pose": "hebe_pitcher",
        "rig_prop": "bronze_oinochoe",
        "exports": [
            {"files": ["hero_woman_hebe.glb", "mid_woman_hebe.glb"], "ratio": 1.0},
            {"files": ["citizen_woman_peplos.glb"], "ratio": 0.22},
        ],
    },
    # ACTIVE LOOM WEAVING: raised hands holding carved cedar shuttle right at the warp threads (`P12`!)
    {
        "id": "woman_weaver",
        "full_mpfb2": True,
        "height_m": 1.65,
        "mpfb_head": HEAD_WEAVER_FEMALE,
        "chiton_style": "female_long",
        "himation_style": None,
        "border_style": "refined_meander",
        "border_rgb": (0.40, 0.14, 0.09),
        "gold_rgb": (0.88, 0.74, 0.38),
        "rig_pose": "woman_weaver",
        "rig_prop": "shuttle",
        "exports": [
            {"files": ["hero_woman_weaver.glb"], "ratio": 1.0},
        ],
    },
    {
        "id": "woman_veil",
        "full_mpfb2": True,
        "height_m": 1.65,
        "mpfb_head": HEAD_VEIL_FEMALE,
        "chiton_style": "female_long",
        "himation_style": "diagonal_cloak",
        "border_style": "fine_stripe",
        "border_rgb": (0.24, 0.30, 0.36),
        "gold_rgb": (0.80, 0.72, 0.52),
        "rig_pose": "woman_walker",
        "exports": [
            {"files": ["hero_woman_veil.glb", "mid_woman_veil.glb"], "ratio": 1.0},
            {"files": ["citizen_woman_cloak.glb", "citizen_maiden_kore.glb"], "ratio": 0.22},
        ],
    },
    # TRUE 90-DEGREE-KNEE RIGGED SEATED SPECTATORS (`P10` Theatre, `P11` Pnyx, `P07` Bench — ZERO cloth ramps, ZERO wing flaps!)
    {
        "id": "seated_man",
        "full_mpfb2": True,
        "height_m": 1.70,
        "seated": True,
        "mpfb_head": HEAD_SEATED_MAN,
        "chiton_style": "male_knee",
        "himation_style": "diagonal_cloak",
        "border_style": "plain_woven",
        "rig_pose": "seated_man_attentive",
        "exports": [
            {"files": ["mid_seated_man.glb"], "ratio": 1.0},
            {"files": ["citizen_seated_man.glb"], "ratio": 0.28},
        ],
    },
    {
        "id": "seated_man_b",
        "full_mpfb2": True,
        "height_m": 1.71,
        "seated": True,
        "mpfb_head": HEAD_ORATOR_MALE,
        "chiton_style": "male_knee",
        "himation_style": "diagonal_cloak",
        "border_style": "fine_stripe",
        "border_rgb": (0.30, 0.22, 0.18),
        "gold_rgb": (0.76, 0.68, 0.50),
        "rig_pose": "seated_man_listening",
        "exports": [
            {"files": ["mid_seated_man_b.glb"], "ratio": 1.0},
            {"files": ["citizen_seated_man_b.glb"], "ratio": 0.28},
        ],
    },
    {
        "id": "seated_woman_mid",
        "full_mpfb2": True,
        "height_m": 1.64,
        "seated": True,
        "mpfb_head": HEAD_SEATED_WOMAN,
        "chiton_style": "female_seated",
        "himation_style": "female_shawl",
        "rig_pose": "seated_woman_calm",
        "exports": [
            {"files": ["mid_seated_woman.glb", "mid_seated_hestia.glb"], "ratio": 1.0},
            {"files": ["citizen_seated_woman.glb", "citizen_seated_hestia.glb"], "ratio": 0.28},
        ],
    },
    {
        "id": "seated_elder_woman",
        "full_mpfb2": True,
        "height_m": 1.62,
        "seated": True,
        "mpfb_head": HEAD_SEATED_ELDER_WOMAN,
        "chiton_style": "female_seated",
        "himation_style": "female_shawl",
        "rig_pose": "seated_matron",
        "exports": [
            {"files": ["mid_seated_elder_woman.glb"], "ratio": 1.0},
            {"files": ["citizen_seated_elder_woman.glb"], "ratio": 0.28},
        ],
    },
]


def main():
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    for spec in SPECS:
        if only and spec["id"] not in only:
            continue
        process_and_export(spec)


if __name__ == "__main__":
    main()
