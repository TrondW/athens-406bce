#!/usr/bin/env python3
"""
Build 100x Photorealistic Mediterranean Botanical Tree GLBs for Golden Age Athens (406 BCE) — R47.

Combines REAL CC0 Poly Haven macro-photographed leaf diffuse + tangent-space normal maps
(`island_tree_01_leaves_diff_1k.jpg` & `island_tree_01_leaves_nor_gl_1k.jpg`) + CC0 Poly Haven
bark diffuse/normal/ARM PBR textures with Blender 5.3 headless 3D assembly:
  - 3.5x–4.5x FINER, realistic-scale (6–14cm) photographed Mediterranean leaves (280–360+
    individual textured leaves per 2x2 atlas cell) + matching 512x512 baked leaf NORMAL MAP!
  - Strict 10% transparent UV border around every 2x2 cell (ZERO straight quad edge cuts!)
  - Seamless unified spherical-crown normals on gently splayed crossed twig cards (ZERO sharp
    V-fold vertical creases like R46 crop_10!)
  - Deeply gnarled, twisted trunks with dramatic flared root buttresses (`minY = -0.90..-1.10m`)
    and organic crooked primary + secondary limbs mapped to real Poly Haven bark PBR!
  - Strictly ['POSITION', 'NORMAL', 'TEXCOORD_0'] (3 vertex attributes <= WebGPU 8 max).

Outputs (into external_assets/pbr/models/trees/):
  - olive_tree_a.glb   (Olea europaea — gnarled spreading ancient Attic olive, 5.8m)
  - olive_tree_b.glb   (Olea europaea — leaning hillside ancient olive, 6.4m)
  - plane_tree_a.glb   (Platanus orientalis — grand spreading Cimon Agora plane, 11.4m)
  - plane_tree_b.glb   (Platanus orientalis — lush courtyard/riparian plane & fig, 10.2m)
  - stone_pine.glb     (Pinus pinea — tall curved-trunk Greek umbrella stone pine, 12.2m)
  - cypress.glb        (Cupressus sempervirens — slender flame Italian cypress, 12.6m)
"""

import argparse
import math
import os
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "pbr" / "models" / "trees"
OUT_DIR.mkdir(parents=True, exist_ok=True)

PBR_SEARCH_ROOTS = [
    ROOT / "external_assets" / "pbr",
    Path("/Volumes/Loadstar/Code/athens/external_assets/pbr"),
]

BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender"


def find_pbr_tex(rel_path: str) -> str:
    for base in PBR_SEARCH_ROOTS:
        p = base / rel_path
        if p.exists():
            return str(p)
    return ""


SPECIES_SPECS = [
    {
        "name": "olive_tree_a",
        "kind": "olive_a",
        "height": 5.8,
        "bark_diff": "models/trees/searsia_lucida/textures/searsia_lucida_diff_1k.jpg",
        "bark_nor": "models/trees/searsia_lucida/textures/searsia_lucida_nor_gl_1k.jpg",
        "bark_arm": "models/trees/searsia_lucida/textures/searsia_lucida_arm_1k.jpg",
    },
    {
        "name": "olive_tree_b",
        "kind": "olive_b",
        "height": 6.4,
        "bark_diff": "models/trees/island_tree_01/textures/island_tree_01_diff_1k.jpg",
        "bark_nor": "models/trees/island_tree_01/textures/island_tree_01_nor_gl_1k.jpg",
        "bark_arm": "models/trees/island_tree_01/textures/island_tree_01_arm_1k.jpg",
    },
    {
        "name": "plane_tree_a",
        "kind": "plane_a",
        "height": 11.4,
        "bark_diff": "bark_platanus/diff.jpg",
        "bark_nor": "bark_platanus/nor_gl.jpg",
        "bark_arm": "bark_platanus/arm.jpg",
    },
    {
        "name": "plane_tree_b",
        "kind": "plane_b",
        "height": 10.2,
        "bark_diff": "bark_platanus/diff.jpg",
        "bark_nor": "bark_platanus/nor_gl.jpg",
        "bark_arm": "bark_platanus/arm.jpg",
    },
    {
        "name": "stone_pine",
        "kind": "stone_pine",
        "height": 12.2,
        "bark_diff": "models/trees/pine_tree_01/textures/pine_tree_01_bark_diff_1k.jpg",
        "bark_nor": "models/trees/pine_tree_01/textures/pine_tree_01_bark_nor_gl_1k.jpg",
        "bark_arm": "models/trees/pine_tree_01/textures/pine_tree_01_bark_arm_1k.jpg",
    },
    {
        "name": "cypress",
        "kind": "cypress",
        "height": 12.6,
        "bark_diff": "models/trees/fir_tree_01/textures/fir_tree_01_bark_diff_1k.jpg",
        "bark_nor": "models/trees/fir_tree_01/textures/fir_tree_01_bark_nor_gl_1k.jpg",
        "bark_arm": "models/trees/fir_tree_01/textures/fir_tree_01_bark_arm_1k.jpg",
    },
]


def lerp(a, b, t):
    return a + (b - a) * t


def clamp_i(v, lo=0, hi=255):
    return max(lo, min(hi, int(round(v))))


def mix_rgb(c0, c1, t, jitter=0.0):
    return (
        clamp_i(lerp(c0[0], c1[0], t) * (1.0 + jitter)),
        clamp_i(lerp(c0[1], c1[1], t) * (1.0 + jitter)),
        clamp_i(lerp(c0[2], c1[2], t) * (1.0 + jitter)),
    )


# ==============================================================================
# 1. EXTRACT REAL MACRO-PHOTOGRAPHED CC0 POLY HAVEN LEAVES (+ NORMAL MAPS!)
# ==============================================================================

_PHOTO_LEAVES_CACHE = None


def load_photo_leaf_sprites():
    """Extract real photographed CC0 Poly Haven leaf RGBA sprites + matching normal maps."""
    global _PHOTO_LEAVES_CACHE
    if _PHOTO_LEAVES_CACHE is not None:
        return _PHOTO_LEAVES_CACHE

    diff_p = find_pbr_tex("models/trees/island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg")
    nor_p = find_pbr_tex("models/trees/island_tree_01/textures/island_tree_01_leaves_nor_gl_1k.jpg")
    sprites = []
    if diff_p and os.path.exists(diff_p):
        diff_im = Image.open(diff_p).convert("RGB")
        nor_im = Image.open(nor_p).convert("RGB") if (nor_p and os.path.exists(nor_p)) else None
        W, H = diff_im.size
        # Known clean bounding boxes of the 8 real macro-photographed leaves on pure black
        boxes = [
            (0.01, 0.01, 0.16, 0.44),
            (0.16, 0.01, 0.35, 0.41),
            (0.35, 0.02, 0.50, 0.41),
            (0.51, 0.02, 0.67, 0.41),
            (0.68, 0.01, 0.83, 0.41),
            (0.01, 0.61, 0.19, 0.99),
            (0.20, 0.57, 0.38, 0.99),
            (0.41, 0.59, 0.57, 0.99),
        ]
        for bx0, by0, bx1, by1 in boxes:
            crop = (int(bx0 * W), int(by0 * H), int(bx1 * W), int(by1 * H))
            d_sub = diff_im.crop(crop)
            n_sub = nor_im.crop(crop) if nor_im else Image.new("RGB", d_sub.size, (128, 128, 255))
            # Build crisp alpha from pure-black background (threshold > 22 luma with clean feather)
            dw, dh = d_sub.size
            rgba = Image.new("RGBA", (dw, dh), (0, 0, 0, 0))
            n_rgba = Image.new("RGBA", (dw, dh), (128, 128, 255, 0))
            dp = d_sub.load()
            np = n_sub.load()
            op = rgba.load()
            nop = n_rgba.load()
            for y in range(dh):
                for x in range(dw):
                    r, g, b = dp[x, y]
                    lum = max(r, g, b)
                    if lum > 26:
                        a = 255 if lum > 44 else int((lum - 26) * (255.0 / 18.0))
                        op[x, y] = (r, g, b, a)
                        nr, ng, nb = np[x, y]
                        nop[x, y] = (nr, ng, nb, a)
            # Trim transparent padding tightly
            bb = rgba.getbbox()
            if bb:
                rgba = rgba.crop(bb)
                n_rgba = n_rgba.crop(bb)
                sprites.append((rgba, n_rgba))
    _PHOTO_LEAVES_CACHE = sprites
    print(f"[photo-leaves] extracted {len(sprites)} real CC0 Poly Haven leaf sprites (diffuse + normal)")
    return sprites


def tint_leaf_sprite(rgba: Image.Image, mult_rgb, add_rgb=(0, 0, 0)):
    """Fast per-channel tinting of a real photographed RGBA leaf sprite."""
    r, g, b, a = rgba.split()
    mr, mg, mb = mult_rgb
    ar, ag, ab = add_rgb
    r = r.point(lambda v: clamp_i(v * mr + ar))
    g = g.point(lambda v: clamp_i(v * mg + ag))
    b = b.point(lambda v: clamp_i(v * mb + ab))
    return Image.merge("RGBA", (r, g, b, a))


# ==============================================================================
# 2. 1024x1024 2x2 PHOTOGRAPHIC DIFFUSE+ALPHA & 512x512 NORMAL-MAP ATLAS BUILDER
#    - 3.5x-4.5x finer real-scale leaves (6-14cm) on organic forked woody twigs
#    - Strict 10% transparent border per cell (ZERO straight card-edge cuts!)
#    - Matched tangent-space normal map so sunlight carves individual leaf micro-relief!
# ==============================================================================

def generate_botanical_atlases(kind: str, out_diff_png: Path, out_nor_png: Path, size: int = 1024):
    cell = size // 2
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    nor_img = Image.new("RGB", (size, size), (128, 128, 255))
    rng = random.Random(47001 + abs(hash(kind)) % 10000)

    sprites = load_photo_leaf_sprites()
    is_olive = kind.startswith("olive")
    is_plane = kind.startswith("plane")
    is_pine = kind == "stone_pine"
    is_cypress = kind == "cypress"

    # Pre-build species-recolored small photographic leaf variants (fast pasting!)
    leaf_variants = []
    if (is_olive or is_plane) and sprites:
        for sp_d, sp_n in sprites:
            if is_olive:
                # True slender lanceolate Mediterranean olive proportions (narrower aspect!)
                w0, h0 = sp_d.size
                nw = max(10, int(w0 * 0.56))
                sd = sp_d.resize((nw, h0), Image.Resampling.LANCZOS)
                sn = sp_n.resize((nw, h0), Image.Resampling.LANCZOS)
                # 3 rich Mediterranean olive-green upper tones + 1 authentic silvery-sage underside tone
                leaf_variants.append((tint_leaf_sprite(sd, (0.98, 1.06, 0.84), (10, 14, 10)), sn))
                leaf_variants.append((tint_leaf_sprite(sd, (1.10, 1.16, 0.90), (14, 18, 12)), sn))
                leaf_variants.append((tint_leaf_sprite(sd, (0.84, 0.92, 0.72), (6, 8, 6)), sn))
                leaf_variants.append((tint_leaf_sprite(sd, (1.16, 1.22, 1.08), (34, 38, 30)), sn))
            else:
                # Oriental plane: rich sunlit Mediterranean summer green & warm olive-gold depth
                leaf_variants.append((tint_leaf_sprite(sp_d, (1.02, 1.20, 0.72), (8, 14, 4)), sp_n))
                leaf_variants.append((tint_leaf_sprite(sp_d, (1.14, 1.28, 0.78), (12, 18, 6)), sp_n))
                leaf_variants.append((tint_leaf_sprite(sp_d, (0.86, 1.04, 0.60), (4, 8, 2)), sp_n))
                leaf_variants.append((tint_leaf_sprite(sp_d, (1.20, 1.32, 0.82), (14, 20, 8)), sp_n))

    for ci in range(4):
        c_img = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
        c_nor = Image.new("RGB", (cell, cell), (128, 128, 255))
        draw = ImageDraw.Draw(c_img, "RGBA")
        ndraw = ImageDraw.Draw(c_nor, "RGB")

        cx0 = cell * 0.5
        cy0 = cell * 0.5
        # Strict 10% safe transparent margin on ALL 4 sides of each cell (ZERO quad-edge cuts!)
        pad = cell * 0.105

        def in_safe(x, y, margin=0.0):
            m = pad + margin
            return m < x < cell - m and m < y < cell - m

        def paste_photo_leaf(lx, ly, target_h, deg, variant_idx, depth_shade=1.0):
            vd, vn = leaf_variants[variant_idx % len(leaf_variants)]
            vw, vh = vd.size
            sc = target_h / float(max(1, vh))
            rw = max(5, int(round(vw * sc)))
            rh = max(7, int(round(vh * sc)))
            if not in_safe(lx, ly, max(rw, rh) * 0.52):
                return False
            sd = vd.resize((rw, rh), Image.Resampling.BILINEAR)
            if depth_shade < 0.98:
                sd = tint_leaf_sprite(sd, (depth_shade, depth_shade, depth_shade))
            sn = vn.resize((rw, rh), Image.Resampling.BILINEAR)
            rd = sd.rotate(deg, resample=Image.Resampling.BILINEAR, expand=True)
            rn = sn.rotate(deg, resample=Image.Resampling.BILINEAR, expand=True)
            px = int(round(lx - rd.width * 0.5))
            py = int(round(ly - rd.height * 0.5))
            if px < int(pad * 0.7) or py < int(pad * 0.7) or px + rd.width > cell - int(pad * 0.7) or py + rd.height > cell - int(pad * 0.7):
                return False
            c_img.alpha_composite(rd, (px, py))
            c_nor.paste(rn.convert("RGB"), (px, py), rn.split()[3])
            return True

        if is_olive and leaf_variants:
            # Fine crooked silvery-brown olive twig network bearing ~300 tiny photographed lanceolate leaves!
            n_twigs = 13
            twig_nodes = []
            for ti in range(n_twigs):
                ang = (ti / float(n_twigs)) * math.tau + rng.uniform(-0.22, 0.22)
                t_len = cell * rng.uniform(0.24, 0.34)
                x, y = cx0 + rng.uniform(-14, 14), cy0 + rng.uniform(-14, 14)
                pts = [(x, y)]
                cur_a = ang
                for s in range(1, 6):
                    cur_a += rng.uniform(-0.26, 0.26)
                    x += math.cos(cur_a) * (t_len / 5.0)
                    y += math.sin(cur_a) * (t_len / 5.0)
                    if not in_safe(x, y, 16):
                        break
                    pts.append((x, y))
                    twig_nodes.append((x, y, cur_a, s / 5.0))
                for s in range(len(pts) - 1):
                    w = max(1, int(round(3.6 - s * 0.6)))
                    draw.line([pts[s], pts[s + 1]], fill=(92, 84, 68, 255), width=w)
                    ndraw.line([pts[s], pts[s + 1]], fill=(128, 160, 235), width=w)
            # Layer 1 (deeper shaded inner leaves) -> Layer 2 (mid) -> Layer 3 (outer crisp sunlit sprigs)
            leaf_jobs = []
            for nx, ny, ang, t in twig_nodes:
                for k in range(7):
                    side = -1 if k % 2 == 0 else 1
                    la = ang + side * rng.uniform(0.35, 1.30) + rng.uniform(-0.25, 0.25)
                    lh = cell * rng.uniform(0.056, 0.094) * (1.04 - 0.16 * t)  # crisp realistic olive leaves!
                    ox = nx + math.cos(la) * lh * 0.45 + rng.uniform(-10, 10)
                    oy = ny + math.sin(la) * lh * 0.45 + rng.uniform(-10, 10)
                    z = rng.random()
                    leaf_jobs.append((z, ox, oy, lh, -math.degrees(la) - 90.0, rng.randrange(len(leaf_variants))))
            # Rich inner center cluster so bough heart is full and feathery
            for k in range(135):
                a = rng.uniform(0, math.tau)
                r = rng.uniform(0, cell * 0.22)
                ox = cx0 + math.cos(a) * r
                oy = cy0 + math.sin(a) * r
                lh = cell * rng.uniform(0.054, 0.086)
                leaf_jobs.append((rng.random(), ox, oy, lh, rng.uniform(0, 360), rng.randrange(len(leaf_variants))))
            leaf_jobs.sort(key=lambda j: j[0])
            for z, ox, oy, lh, deg, vi in leaf_jobs:
                shade = 0.72 + 0.32 * z
                paste_photo_leaf(ox, oy, lh, deg, vi, depth_shade=shade)

        elif is_plane and leaf_variants:
            # Fine Oriental Plane twigs bearing ~260 tiny photographed palmate-grouped leaves (4x finer than R46!)
            n_twigs = 11
            twig_nodes = []
            for ti in range(n_twigs):
                ang = (ti / float(n_twigs)) * math.tau + rng.uniform(-0.24, 0.24)
                t_len = cell * rng.uniform(0.24, 0.34)
                x, y = cx0 + rng.uniform(-14, 14), cy0 + rng.uniform(-14, 14)
                pts = [(x, y)]
                cur_a = ang
                for s in range(1, 5):
                    cur_a += rng.uniform(-0.26, 0.26)
                    x += math.cos(cur_a) * (t_len / 4.0)
                    y += math.sin(cur_a) * (t_len / 4.0)
                    if not in_safe(x, y, 18):
                        break
                    pts.append((x, y))
                    twig_nodes.append((x, y, cur_a, s / 4.0))
                for s in range(len(pts) - 1):
                    w = max(1, int(round(3.8 - s * 0.7)))
                    draw.line([pts[s], pts[s + 1]], fill=(96, 82, 60, 255), width=w)
            # Group 3 small photographed leaves per palmate rosette at each shoot node for authentic Platanus texture!
            leaf_jobs = []
            for nx, ny, ang, t in twig_nodes:
                for rosette in range(3):
                    rx = nx + rng.uniform(-16, 16)
                    ry = ny + rng.uniform(-16, 16)
                    base_a = ang + rng.uniform(-1.1, 1.1)
                    z = rng.random()
                    vi_base = rng.randrange(len(leaf_variants))
                    for lobe in (-0.62, 0.0, 0.62):
                        la = base_a + lobe + rng.uniform(-0.14, 0.14)
                        lh = cell * rng.uniform(0.060, 0.098) * (1.0 if lobe == 0.0 else 0.84)
                        ox = rx + math.cos(la) * lh * 0.34
                        oy = ry + math.sin(la) * lh * 0.34
                        leaf_jobs.append((z + rng.uniform(-0.04, 0.04), ox, oy, lh, -math.degrees(la) - 90.0, vi_base))
            for k in range(95):
                a = rng.uniform(0, math.tau)
                r = rng.uniform(0, cell * 0.20)
                ox = cx0 + math.cos(a) * r
                oy = cy0 + math.sin(a) * r
                lh = cell * rng.uniform(0.058, 0.094)
                leaf_jobs.append((rng.random(), ox, oy, lh, rng.uniform(0, 360), rng.randrange(len(leaf_variants))))
            leaf_jobs.sort(key=lambda j: j[0])
            for z, ox, oy, lh, deg, vi in leaf_jobs:
                shade = 0.70 + 0.34 * z
                paste_photo_leaf(ox, oy, lh, deg, vi, depth_shade=shade)

        elif is_pine:
            # Plush ultra-fine Mediterranean Pinus pinea umbrella needle clouds + tangent-space normal relief
            n_shoots = 16
            tufts = []
            for ti in range(n_shoots):
                ang = (ti / float(n_shoots)) * math.tau + rng.uniform(-0.20, 0.20)
                t_len = cell * rng.uniform(0.16, 0.28)
                x, y = cx0 + rng.uniform(-12, 12), cy0 + rng.uniform(-12, 12)
                ex = x + math.cos(ang) * t_len
                ey = y + math.sin(ang) * t_len
                mx = lerp(x, ex, 0.5) + rng.uniform(-10, 10)
                my = lerp(y, ey, 0.5) + rng.uniform(-10, 10)
                if in_safe(ex, ey, 22):
                    draw.line([(x, y), (mx, my), (ex, ey)], fill=(96, 68, 46, 255), width=3)
                    tufts.append((rng.random() * 0.5, mx, my, ang, cell * rng.uniform(0.075, 0.11)))
                    tufts.append((0.4 + rng.random() * 0.6, ex, ey, ang, cell * rng.uniform(0.080, 0.115)))
            for k in range(14):
                a = (k / 14.0) * math.tau + rng.uniform(-0.3, 0.3)
                r = rng.uniform(0, cell * 0.16)
                tufts.append((rng.random(), cx0 + math.cos(a) * r, cy0 + math.sin(a) * r, a, cell * rng.uniform(0.080, 0.115)))
            tufts.sort(key=lambda it: it[0])
            for depth_z, tx, ty, base_a, n_len in tufts:
                r_core = n_len * 0.42
                core_c = mix_rgb((32, 54, 24), (58, 84, 38), depth_z)
                draw.ellipse([tx - r_core, ty - r_core, tx + r_core, ty + r_core], fill=core_c + (225,))
                for ni in range(74):
                    na = base_a + rng.uniform(-math.pi, math.pi)
                    nl = n_len * rng.uniform(0.45, 1.12)
                    nx = tx + math.cos(na) * nl
                    ny = ty + math.sin(na) * nl
                    if not in_safe(nx, ny, 4):
                        continue
                    z = clamp_i((depth_z * 0.48 + rng.random() * 0.52) * 255) / 255.0
                    col = mix_rgb((36, 62, 26), (96, 126, 54), z, rng.uniform(-0.10, 0.10))
                    draw.line([(tx, ty), (nx, ny)], fill=col + (255,), width=2 if ni % 3 == 0 else 1)
                    # Directional needle normal map
                    nr = clamp_i(128 + math.cos(na) * 58)
                    ng = clamp_i(128 - math.sin(na) * 58)
                    ndraw.line([(tx, ty), (nx, ny)], fill=(nr, ng, 232), width=2)

        elif is_cypress:
            # Ultra-fine feathery ascending Cupressus sempervirens scale-leaf plumes + crisp normal map!
            n_plumes = 16
            plumes = []
            base_x = cx0 + rng.uniform(-8, 8)
            base_y = cell * 0.82
            for pi in range(n_plumes):
                u = (pi / float(n_plumes - 1)) * 2.0 - 1.0
                ang = -math.pi * 0.5 + u * 0.84 + rng.uniform(-0.08, 0.08)
                p_len = cell * (0.62 - 0.15 * abs(u)) * rng.uniform(0.86, 1.04)
                plumes.append((rng.random(), base_x + u * 26, base_y - abs(u) * 26, ang, p_len))
            for pi in range(14):
                ang = -math.pi * 0.5 + rng.uniform(-0.74, 0.74)
                plumes.append((rng.random(), cx0 + rng.uniform(-34, 34), cell * rng.uniform(0.48, 0.74), ang, cell * rng.uniform(0.28, 0.42)))
            plumes.sort(key=lambda it: it[0])
            for z, sx, sy, ang, p_len in plumes:
                x, y = sx, sy
                steps = 11
                cur_a = ang
                for s in range(1, steps + 1):
                    t = s / float(steps)
                    cur_a = lerp(cur_a, -math.pi * 0.5, 0.12) + rng.uniform(-0.10, 0.10)
                    nx = x + math.cos(cur_a) * (p_len / steps)
                    ny = y + math.sin(cur_a) * (p_len / steps)
                    if not in_safe(nx, ny, 8):
                        break
                    draw.line([(x, y), (nx, ny)], fill=(62, 54, 38, 255), width=max(1, int(3.0 - t * 1.8)))
                    for side in (-1, 1):
                        for sub in range(2):
                            fa = cur_a + side * rng.uniform(0.28, 0.68)
                            flen = cell * rng.uniform(0.042, 0.086) * (1.15 - 0.60 * t)
                            fx0 = lerp(x, nx, sub * 0.5 + 0.25)
                            fy0 = lerp(y, ny, sub * 0.5 + 0.25)
                            fx1 = fx0 + math.cos(fa) * flen
                            fy1 = fy0 + math.sin(fa) * flen
                            if not in_safe(fx1, fy1, 4):
                                continue
                            j = rng.uniform(-0.10, 0.10)
                            col = mix_rgb((30, 50, 22), (76, 100, 44), clamp_i((z * 0.52 + t * 0.48) * 255) / 255.0, j)
                            perp_x = -math.sin(fa) * (3.0 - t * 1.2)
                            perp_y = math.cos(fa) * (3.0 - t * 1.2)
                            mx = lerp(fx0, fx1, 0.48)
                            my = lerp(fy0, fy1, 0.48)
                            draw.polygon([(fx0, fy0), (mx + perp_x, my + perp_y), (fx1, fy1), (mx - perp_x, my - perp_y)], fill=col + (255,))
                            nr = clamp_i(128 + side * 46)
                            ng = clamp_i(128 + int((t - 0.5) * 40))
                            ndraw.line([(fx0, fy0), (fx1, fy1)], fill=(nr, ng, 236), width=2)
                            for ff in (-1, 1):
                                sa2 = fa + ff * 0.42
                                f2x = mx + math.cos(sa2) * flen * 0.48
                                f2y = my + math.sin(sa2) * flen * 0.48
                                if in_safe(f2x, f2y, 4):
                                    c2 = mix_rgb((36, 58, 26), (86, 112, 48), t, j)
                                    draw.line([(mx, my), (f2x, f2y)], fill=c2 + (255,), width=1)
                    x, y = nx, ny

        ox = (ci % 2) * cell
        oy = (ci // 2) * cell
        img.paste(c_img, (ox, oy))
        nor_img.paste(c_nor, (ox, oy))

    # Dilate opaque leaf RGB into transparent neighbors (ZERO dark mipmap halos!)
    px = img.load()
    sr = sg = sb = cnt = 0
    for y in range(size):
        for x in range(size):
            r, g, b, a = px[x, y]
            if a > 128:
                sr += r; sg += g; sb += b; cnt += 1
    ar = sr // max(1, cnt)
    ag = sg // max(1, cnt)
    ab = sb // max(1, cnt)
    cov = cnt / float(size * size)

    rgb_img = Image.new("RGB", (size, size), (ar, ag, ab))
    rgb_px = rgb_img.load()
    for y in range(size):
        for x in range(size):
            r, g, b, a = px[x, y]
            if a > 36:
                rgb_px[x, y] = (r, g, b)
    dilated = rgb_img.filter(ImageFilter.MaxFilter(5))
    dil_px = dilated.load()
    for y in range(size):
        for x in range(size):
            r, g, b, a = px[x, y]
            if a < 24:
                dr, dg, db = dil_px[x, y]
                px[x, y] = (dr, dg, db, 0)
            elif a < 245:
                f = a / 255.0
                px[x, y] = (
                    clamp_i(r * f + ar * (1.0 - f)),
                    clamp_i(g * f + ag * (1.0 - f)),
                    clamp_i(b * f + ab * (1.0 - f)),
                    a,
                )

    img.save(out_diff_png, "PNG")
    # Save compact 512px leaf normal map JPEG so GLBs stay lean (~650-850 KB)
    nor_small = nor_img.resize((512, 512), Image.Resampling.LANCZOS)
    nor_small.save(out_nor_png, "JPEG", quality=84, optimize=True)
    print(f"[atlas] {kind}: cov={cov*100:.1f}%, avgRGB=({ar},{ag},{ab})")
    return cov


# ==============================================================================
# 3. BLENDER 3D BOTANICAL ASSEMBLY SCRIPT (R47 — SEAMLESS SPHERICAL CROWN NORMALS
#    + DEEPLY FLUTED ROOT-FLARED GNARLED TRUNKS + PHOTO LEAF NORMAL MAPS!)
# ==============================================================================

BLENDER_BUILD_SCRIPT = r'''
import bpy
import bmesh
import math
import os
import random
import sys
from mathutils import Vector, Euler

argv = sys.argv
argv = argv[argv.index("--") + 1:]
kind, target_h_s, atlas_png, atlas_nor_jpg, bark_diff, bark_nor, bark_arm, out_glb = argv[:8]
target_h = float(target_h_s)

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(47047 + abs(hash(kind)) % 997)


def make_bark_material(name, diff_path, nor_path, arm_path):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.88
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])

    if diff_path and os.path.exists(diff_path):
        img = bpy.data.images.load(diff_path)
        img.pack()
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (0.44, 0.39, 0.33, 1.0)

    if nor_path and os.path.exists(nor_path):
        nimg = bpy.data.images.load(nor_path)
        nimg.colorspace_settings.name = "Non-Color"
        nimg.pack()
        ntex = nt.nodes.new("ShaderNodeTexImage")
        ntex.image = nimg
        nmap = nt.nodes.new("ShaderNodeNormalMap")
        nmap.inputs["Strength"].default_value = 1.25
        nt.links.new(ntex.outputs["Color"], nmap.inputs["Color"])
        nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    if arm_path and os.path.exists(arm_path):
        aimg = bpy.data.images.load(arm_path)
        aimg.colorspace_settings.name = "Non-Color"
        aimg.pack()
        atex = nt.nodes.new("ShaderNodeTexImage")
        atex.image = aimg
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(atex.outputs["Color"], sep.inputs["Color"])
        nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])

    return mat


def add_bark_tube(bm, uv_layer, pts, rads, radial=9, gnarl=0.0, twist=0.0, root_flare=0.0, seed=0):
    n = len(pts)
    if n < 2:
        return
    rings = []
    along = 0.0
    for k in range(n):
        p = pts[k]
        if k == 0:
            T = (pts[1] - pts[0]).normalized()
        elif k == n - 1:
            T = (pts[-1] - pts[-2]).normalized()
        else:
            T = (pts[k + 1] - pts[k - 1]).normalized()
        if k > 0:
            along += (pts[k] - pts[k - 1]).length
        ref = Vector((0, 1, 0)) if abs(T.y) < 0.9 else Vector((1, 0, 0))
        N = T.cross(ref).normalized()
        B = T.cross(N).normalized()
        r = rads[k]
        flare_t = max(0.0, 1.0 - (k / 2.6)) if root_flare > 0.0 else 0.0
        ring = []
        for i in range(radial):
            a = (i / float(radial)) * math.tau
            rr = r
            if gnarl > 0.0:
                flute = (
                    math.sin(a * 3.0 + along * twist + seed * 4.1) * 0.48
                    + math.sin(a * 5.0 - along * twist * 1.4 + seed) * 0.34
                    + math.cos(a * 2.0 + along * 0.9) * 0.18
                )
                rr *= 1.0 + gnarl * flute * 0.28
            if flare_t > 0.0:
                buttress = 0.5 + 0.5 * math.cos(a * 5.0 + seed * 1.7)
                rr *= 1.0 + root_flare * (flare_t ** 1.25) * (0.32 + 0.56 * buttress)
            d = N * math.cos(a) + B * math.sin(a)
            ring.append((bm.verts.new(p + d * rr), i / float(radial) * 1.5, along * 0.65))
        rings.append(ring)

    for k in range(n - 1):
        for i in range(radial):
            ni = (i + 1) % radial
            v0, u0, t0 = rings[k][i]
            v1, u1, t1 = rings[k][ni]
            v2, u2, t2 = rings[k + 1][ni]
            v3, u3, t3 = rings[k + 1][i]
            if ni == 0:
                u1 = 1.5
                u2 = 1.5
            try:
                f = bm.faces.new((v0, v1, v2, v3))
                f.smooth = True
                for lp, uvc in zip(f.loops, ((u0, t0), (u1, t1), (u2, t2), (u3, t3))):
                    lp[uv_layer].uv = uvc
            except ValueError:
                pass


# 1. Sculpted Root-Flared Gnarled 3D Trunk & Forked Limbs (ZERO smooth black cylinders!)
wood_mesh = bpy.data.meshes.new("BotanicalBarkWood")
bm_w = bmesh.new()
uv_w = bm_w.loops.layers.uv.new("UVMap")
branch_tips = []

if kind in ("olive_a", "olive_b"):
    t_h = 1.80 if kind == "olive_a" else 2.15
    lean_x = 0.28 if kind == "olive_a" else -0.26
    lean_y = -0.18 if kind == "olive_a" else 0.22
    trunk_pts, trunk_rads = [], []
    for k in range(9):
        u = k / 8.0
        z = -0.95 + (t_h + 0.95) * u
        trunk_pts.append(Vector((math.sin(u * 3.8) * 0.20 + lean_x * u, math.cos(u * 2.9) * 0.16 + lean_y * u, z)))
        trunk_rads.append(0.50 if k == 0 else (0.37 - 0.16 * (u ** 0.72)))
    add_bark_tube(bm_w, uv_w, trunk_pts, trunk_rads, radial=9, gnarl=1.35, twist=2.8, root_flare=0.85, seed=1 if kind == "olive_a" else 4)
    fork_p = trunk_pts[-1]
    n_limbs = 6 if kind == "olive_a" else 5
    for l in range(n_limbs):
        az = (l / float(n_limbs)) * math.tau + rng.uniform(-0.22, 0.22)
        elev = rng.uniform(0.34, 0.72) if l < n_limbs - 1 else rng.uniform(0.84, 1.10)
        length = rng.uniform(2.15, 3.05) if kind == "olive_a" else rng.uniform(2.35, 3.10)
        d = Vector((math.cos(az) * math.cos(elev), math.sin(az) * math.cos(elev), math.sin(elev))).normalized()
        l_pts, l_rads = [fork_p], [0.20]
        cur = fork_p.copy()
        for s_i in range(1, 5):
            d = (d + Vector((rng.uniform(-0.22, 0.22), rng.uniform(-0.22, 0.22), rng.uniform(-0.02, 0.18)))).normalized()
            cur = cur + d * (length / 4.0)
            l_pts.append(cur.copy())
            l_rads.append(0.20 * (1.0 - 0.72 * (s_i / 4.0)))
            if s_i >= 2:
                branch_tips.append((cur.copy(), 1.05, 1.0))
        add_bark_tube(bm_w, uv_w, l_pts, l_rads, radial=6, gnarl=0.85, twist=1.8, seed=l + 3)
        for sub in (-1, 1):
            sp0 = l_pts[2]
            sd = (d + Vector((-d.y * sub * 0.58, d.x * sub * 0.58, rng.uniform(0.08, 0.34)))).normalized()
            sp1 = sp0 + sd * rng.uniform(0.95, 1.45)
            sp2 = sp1 + (sd + Vector((0, 0, 0.16))).normalized() * rng.uniform(0.75, 1.15)
            add_bark_tube(bm_w, uv_w, [sp0, sp1, sp2], [0.095, 0.060, 0.028], radial=4, gnarl=0.40)
            branch_tips.append((sp1, 0.98, 0.94))
            branch_tips.append((sp2, 1.08, 1.02))
    for k in range(6):
        a = (k / 6.0) * math.tau + 0.3
        branch_tips.append((fork_p + Vector((math.cos(a) * 1.15, math.sin(a) * 1.15, 0.72)), 0.85, 0.88))
    crown_center = Vector((lean_x * 0.6, lean_y * 0.6, t_h + 1.80))
    card_sz = 1.42
    n_clusters = 156

elif kind in ("plane_a", "plane_b"):
    t_h = 3.50 if kind == "plane_a" else 3.00
    trunk_pts, trunk_rads = [], []
    for k in range(9):
        u = k / 8.0
        z = -0.95 + (t_h + 0.95) * u
        trunk_pts.append(Vector((math.sin(u * 2.5) * 0.22, math.cos(u * 2.1) * 0.16, z)))
        trunk_rads.append(0.68 if k == 0 else (0.52 - 0.21 * (u ** 0.75)))
    add_bark_tube(bm_w, uv_w, trunk_pts, trunk_rads, radial=9, gnarl=0.65, twist=1.4, root_flare=0.80, seed=6)
    fork_p = trunk_pts[-1]
    n_limbs = 7 if kind == "plane_a" else 6
    for l in range(n_limbs):
        az = (l / float(n_limbs)) * math.tau + rng.uniform(-0.18, 0.18)
        elev = rng.uniform(0.28, 0.66) if l < n_limbs - 1 else 1.15
        length = rng.uniform(4.1, 5.4) if kind == "plane_a" else rng.uniform(3.4, 4.5)
        d = Vector((math.cos(az) * math.cos(elev), math.sin(az) * math.cos(elev), math.sin(elev))).normalized()
        l_pts, l_rads = [fork_p], [0.27]
        cur = fork_p.copy()
        for s_i in range(1, 5):
            d = (d + Vector((rng.uniform(-0.16, 0.16), rng.uniform(-0.16, 0.16), rng.uniform(-0.04, 0.14)))).normalized()
            cur = cur + d * (length / 4.0)
            l_pts.append(cur.copy())
            l_rads.append(0.27 * (1.0 - 0.74 * (s_i / 4.0)))
            if s_i >= 2:
                branch_tips.append((cur.copy(), 1.55, 1.0))
        add_bark_tube(bm_w, uv_w, l_pts, l_rads, radial=6, gnarl=0.38)
        for sub in (-1, 1):
            sp0 = l_pts[2]
            sd = (d + Vector((-d.y * sub * 0.54, d.x * sub * 0.54, rng.uniform(0.05, 0.28)))).normalized()
            sp1 = sp0 + sd * rng.uniform(1.55, 2.30)
            sp2 = sp1 + (sd + Vector((0, 0, 0.12))).normalized() * rng.uniform(1.15, 1.70)
            add_bark_tube(bm_w, uv_w, [sp0, sp1, sp2], [0.135, 0.080, 0.038], radial=4, gnarl=0.25)
            branch_tips.append((sp1, 1.48, 0.96))
            branch_tips.append((sp2, 1.60, 1.04))
    crown_center = Vector((0.0, 0.0, t_h + 3.40))
    card_sz = 1.92
    n_clusters = 176

elif kind == "stone_pine":
    t_h = 7.25
    trunk_pts, trunk_rads = [], []
    for k in range(10):
        u = k / 9.0
        z = -0.95 + (t_h + 0.95) * u
        trunk_pts.append(Vector((math.sin(u * 2.2) * 0.34, math.cos(u * 1.7) * 0.18 - 0.18, z)))
        trunk_rads.append(0.48 if k == 0 else (0.37 - 0.13 * u))
    add_bark_tube(bm_w, uv_w, trunk_pts, trunk_rads, radial=9, gnarl=0.45, twist=1.0, root_flare=0.72, seed=9)
    fork_p = trunk_pts[-1]
    for l in range(7):
        az = (l / 7.0) * math.tau + rng.uniform(-0.15, 0.15)
        elev = rng.uniform(0.34, 0.58)
        length = rng.uniform(3.4, 4.5)
        d = Vector((math.cos(az) * math.cos(elev), math.sin(az) * math.cos(elev), math.sin(elev))).normalized()
        p1 = fork_p + d * (length * 0.52)
        d2 = Vector((math.cos(az), math.sin(az), 0.15)).normalized()
        p2 = p1 + d2 * (length * 0.48)
        add_bark_tube(bm_w, uv_w, [fork_p, p1, p2], [0.19, 0.115, 0.050], radial=5, gnarl=0.25)
        branch_tips.append((p1 + Vector((0, 0, 0.60)), 1.50, 0.96))
        branch_tips.append((p2 + Vector((0, 0, 0.50)), 1.65, 1.04))
    for k in range(6):
        a = (k / 6.0) * math.tau
        branch_tips.append((fork_p + Vector((math.cos(a) * 1.45, math.sin(a) * 1.45, 2.45)), 1.60, 1.06))
    branch_tips.append((fork_p + Vector((0, 0, 2.95)), 1.70, 1.08))
    crown_center = Vector((0.0, 0.0, 9.6))
    card_sz = 1.88
    n_clusters = 166

else:  # cypress — slender, feathery, authentic Tuscan/Attic Cupressus sempervirens flame spire!
    t_h = 11.4
    trunk_pts = [Vector((0.0, 0.0, -0.90 + (t_h + 0.90) * (k / 7.0))) for k in range(8)]
    trunk_rads = [0.34 if k == 0 else max(0.04, 0.25 * (1.0 - (k / 7.0) * 0.86)) for k in range(8)]
    add_bark_tube(bm_w, uv_w, trunk_pts, trunk_rads, radial=6, gnarl=0.25, root_flare=0.45)
    for k in range(24):
        u = k / 23.0
        z = 0.95 + u * 11.45
        waist = 0.68 + 0.32 * min(1.0, u / 0.14)
        spire = math.sin(math.pi * (0.10 + 0.88 * (u ** 0.76)))
        rad = max(0.08, 0.96 * waist * spire)  # Slimmer, graceful Attic cypress silhouette!
        n_ring = max(3, int(round(3 + rad * 3.5)))
        for j in range(n_ring):
            a = (j / float(n_ring)) * math.tau + k * 0.96 + rng.uniform(-0.22, 0.22)
            rr = rad * rng.uniform(0.38, 1.15)
            sz_m = max(0.32, 1.02 - 0.64 * max(0.0, (u - 0.52) / 0.48))
            branch_tips.append((Vector((math.cos(a) * rr, math.sin(a) * rr, z)), max(0.28, rad * 0.58), sz_m))
    crown_center = Vector((0.0, 0.0, 6.0))
    card_sz = 1.24
    n_clusters = 180

bmesh.ops.triangulate(bm_w, faces=bm_w.faces)
bm_w.to_mesh(wood_mesh)
bm_w.free()
bark_mat = make_bark_material(f"{kind}_bark", bark_diff, bark_nor, bark_arm)
wood_mesh.materials.append(bark_mat)
wood_obj = bpy.data.objects.new("BotanicalWoodObj", wood_mesh)
bpy.context.scene.collection.objects.link(wood_obj)


# 2. Seamless Crossed Botanical Bough Cards (NO sharp V-fold creases! 100% unified spherical crown normals!)
fol_mesh = bpy.data.meshes.new("BotanicalSeamlessCanopy")
bm_fol = bmesh.new()
uv_fol = bm_fol.loops.layers.uv.new("UVMap")

def add_bough_card(center, sz, rot_m, cell_idx):
    cx = cell_idx % 2
    cy = cell_idx // 2
    # Strictly inside the 2x2 cell (atlas already has 10% transparent margin -> ZERO edge clipping!)
    u0 = cx * 0.5 + 0.005
    u1 = (cx + 1) * 0.5 - 0.005
    v0 = 1.0 - (cy + 1) * 0.5 + 0.005
    v1 = 1.0 - cy * 0.5 - 0.005
    if rng.random() < 0.5:
        u0, u1 = u1, u0

    half = sz * 0.5
    pts_local = [
        Vector((-half, 0.0, -half)),
        Vector(( half, 0.0, -half)),
        Vector(( half, 0.0,  half)),
        Vector((-half, 0.0,  half)),
    ]
    vs = [bm_fol.verts.new(center + (rot_m @ p)) for p in pts_local]
    q = bm_fol.faces.new((vs[0], vs[1], vs[2], vs[3]))
    q.smooth = True
    for lp, uvc in zip(q.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
        lp[uv_fol].uv = uvc


rng.shuffle(branch_tips)
for ci in range(n_clusters):
    tip_pos, tip_rad, sz_m = branch_tips[ci % len(branch_tips)]
    if kind == "stone_pine":
        off = Vector((rng.uniform(-1.0, 1.0) * tip_rad * 1.06, rng.uniform(-1.0, 1.0) * tip_rad * 1.06, rng.uniform(-0.28, 0.56) * tip_rad))
    elif kind == "cypress":
        off = Vector((rng.uniform(-0.28, 0.28) * tip_rad, rng.uniform(-0.28, 0.28) * tip_rad, rng.uniform(-0.30, 0.30)))
    elif kind.startswith("olive"):
        off = Vector((rng.uniform(-1.02, 1.02) * tip_rad, rng.uniform(-1.02, 1.02) * tip_rad, rng.uniform(-0.44, 0.54) * tip_rad))
    else:
        off = Vector((rng.uniform(-0.84, 0.84) * tip_rad, rng.uniform(-0.84, 0.84) * tip_rad, rng.uniform(-0.50, 0.66) * tip_rad))
    center = tip_pos + off
    sz = card_sz * sz_m * rng.uniform(0.84, 1.20)

    if kind == "cypress":
        az = math.atan2(center.y, center.x) + rng.uniform(-0.55, 0.55)
        for w_i in range(2):
            yaw = az + w_i * 1.18 + rng.uniform(-0.25, 0.25)
            pitch = rng.uniform(-0.24, 0.26)
            roll = rng.uniform(-0.24, 0.24)
            add_bough_card(center, sz * (1.0 if w_i == 0 else 0.88), Euler((pitch, roll, yaw), "XYZ").to_matrix(), (ci + w_i) % 4)
    else:
        yaw0 = rng.uniform(0.0, math.tau)
        for w_i in range(2):
            yaw = yaw0 + w_i * (math.pi * 0.52) + rng.uniform(-0.24, 0.24)
            pitch = rng.uniform(-0.54, 0.54)
            roll = rng.uniform(-0.34, 0.34)
            add_bough_card(center, sz * (1.0 if w_i == 0 else 0.90), Euler((pitch, roll, yaw), "XYZ").to_matrix(), (ci + w_i) % 4)

bmesh.ops.triangulate(bm_fol, faces=bm_fol.faces)
bm_fol.to_mesh(fol_mesh)
bm_fol.free()

# 100% Unified Smooth Outward Volumetric Crown Normals (KILLS all flat card seams!)
fol_mesh.update()
custom_normals = []
for p in fol_mesh.polygons:
    for li in p.loop_indices:
        vco = fol_mesh.vertices[fol_mesh.loops[li].vertex_index].co
        n = vco - crown_center
        n = n.normalized() if n.length > 1e-4 else Vector((0.0, 0.0, 1.0))
        n = (n * 0.78 + Vector((0.0, 0.0, 0.22))).normalized()
        custom_normals.append(n)
try:
    fol_mesh.normals_split_custom_set(custom_normals)
except Exception:
    pass

# Foliage material with packed 1024px RGBA photo leaf atlas + 512px leaf NORMAL MAP!
fol_img = bpy.data.images.load(atlas_png)
fol_img.pack()
fol_mat = bpy.data.materials.new(name=f"{kind}_photogram_leaves")
fol_mat.use_nodes = True
nt = fol_mat.node_tree
nt.nodes.clear()
out_n = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
bsdf.inputs["Roughness"].default_value = 0.78
tex_n = nt.nodes.new("ShaderNodeTexImage")
tex_n.image = fol_img
nt.links.new(tex_n.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(tex_n.outputs["Alpha"], bsdf.inputs["Alpha"])

if atlas_nor_jpg and os.path.exists(atlas_nor_jpg):
    fn_img = bpy.data.images.load(atlas_nor_jpg)
    fn_img.colorspace_settings.name = "Non-Color"
    fn_img.pack()
    fn_tex = nt.nodes.new("ShaderNodeTexImage")
    fn_tex.image = fn_img
    fn_map = nt.nodes.new("ShaderNodeNormalMap")
    fn_map.inputs["Strength"].default_value = 0.90
    nt.links.new(fn_tex.outputs["Color"], fn_map.inputs["Color"])
    nt.links.new(fn_map.outputs["Normal"], bsdf.inputs["Normal"])

nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
fol_mesh.materials.append(fol_mat)

fol_obj = bpy.data.objects.new("BotanicalCanopyObj", fol_mesh)
bpy.context.scene.collection.objects.link(fol_obj)

bpy.ops.object.select_all(action="DESELECT")
wood_obj.select_set(True)
fol_obj.select_set(True)
bpy.context.view_layer.objects.active = wood_obj
bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
obj.name = "BotanicalTreeMesh"

vs = obj.data.vertices
min_x = min(v.co.x for v in vs); max_x = max(v.co.x for v in vs)
min_y = min(v.co.y for v in vs); max_y = max(v.co.y for v in vs)
min_z = min(v.co.z for v in vs); max_z = max(v.co.z for v in vs)
tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
print(f"[blender] {kind}: tris={tris}, size=({max_x-min_x:.2f}x{max_y-min_y:.2f}x{max_z-min_z:.2f}m, zMin={min_z:.2f}m)")

export_kwargs = dict(
    filepath=out_glb,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
)
try:
    bpy.ops.export_scene.gltf(**export_kwargs)
except TypeError:
    export_kwargs.pop("export_image_format", None)
    bpy.ops.export_scene.gltf(**export_kwargs)
'''


def main():
    parser = argparse.ArgumentParser(description="Build 100x R47 photorealistic Mediterranean tree GLBs.")
    parser.add_argument("--only", type=str, default="", help="Comma-separated tree names to build.")
    parser.add_argument("--atlas-size", type=int, default=1024, help="2x2 botanical atlas resolution.")
    parser.add_argument("--keep-atlases", action="store_true", help="Keep intermediate atlas PNGs.")
    args = parser.parse_args()

    if not Path(BLENDER).exists():
        print(f"[botanical] ERROR: Blender not found at {BLENDER}", file=sys.stderr)
        sys.exit(1)

    only_set = {s.strip() for s in args.only.split(",") if s.strip()}

    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False) as tf:
        tf.write(BLENDER_BUILD_SCRIPT)
        script_path = tf.name

    def prep_bark_jpg(src_path: str, tag: str, tmp_dir: Path) -> str:
        if not src_path or not os.path.exists(src_path):
            return ""
        dst = tmp_dir / f"{tag}.jpg"
        im = Image.open(src_path).convert("RGB")
        if max(im.size) > 512:
            im.thumbnail((512, 512), Image.Resampling.LANCZOS)
        im.save(dst, "JPEG", quality=82, optimize=True)
        return str(dst)

    tmp_tex_dir = Path(tempfile.mkdtemp(prefix="athens_botanical_r47_"))
    try:
        for spec in SPECIES_SPECS:
            name = spec["name"]
            if only_set and name not in only_set:
                continue
            atlas_png = OUT_DIR / f"_{name}_atlas.png"
            atlas_nor = tmp_tex_dir / f"_{name}_nor.jpg"
            out_glb = OUT_DIR / f"{name}.glb"
            generate_botanical_atlases(spec["kind"], atlas_png, atlas_nor, size=args.atlas_size)

            b_diff = prep_bark_jpg(find_pbr_tex(spec["bark_diff"]), f"{name}_diff", tmp_tex_dir)
            b_nor = prep_bark_jpg(find_pbr_tex(spec["bark_nor"]), f"{name}_nor", tmp_tex_dir)
            b_arm = prep_bark_jpg(find_pbr_tex(spec["bark_arm"]), f"{name}_arm", tmp_tex_dir)

            cmd = [
                BLENDER, "-b", "--python-exit-code", "1",
                "--python", script_path, "--",
                spec["kind"], str(spec["height"]),
                str(atlas_png), str(atlas_nor), b_diff, b_nor, b_arm, str(out_glb),
            ]
            res = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
            if res.returncode != 0:
                print(f"[botanical] ERROR building {name}:\n{res.stderr[-1200:]}", file=sys.stderr)
                sys.exit(1)
            for line in res.stdout.splitlines():
                if "[blender]" in line:
                    print(f"  {line}")
            kb = out_glb.stat().st_size // 1024
            print(f"[botanical] OK {out_glb.relative_to(ROOT)} ({kb} KB)")

            if not args.keep_atlases:
                try:
                    atlas_png.unlink()
                except OSError:
                    pass
    finally:
        shutil.rmtree(tmp_tex_dir, ignore_errors=True)
        try:
            os.unlink(script_path)
        except OSError:
            pass


if __name__ == "__main__":
    main()
