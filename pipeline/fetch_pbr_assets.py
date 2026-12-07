#!/usr/bin/env python3
"""
Fetch real CC0 2K photographic PBR maps and 4K Mediterranean PureSky HDRIs from Poly Haven
into gitignored `external_assets/pbr/`.

All downloaded assets are CC0 (Public Domain) from Poly Haven (https://polyhaven.com).
Idempotent: skips files that already exist and are non-empty.
"""

from __future__ import annotations

import concurrent.futures
import io
import json
import sys
from pathlib import Path
from typing import Any

import requests
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "external_assets" / "pbr"
HEADERS = {"User-Agent": "Athens406BCE-PBRFetcher/1.0 (+https://polyhaven.com)"}
TIMEOUT = 45

# 4K Hero + 2K Photographic CC0 PBR texture sets for Athens 406 BCE
# Format: (asset_id, default_res) or (asset_id, {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"})
PBR_SETS: list[tuple[str, str | dict[str, str]]] = [
    # 6 Hero sets upgraded to 4K diffuse + 4K normal (2K arm/rough for smart GPU VRAM)
    ("marble_01", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),             # Pentelic / Parian classical marble
    ("clay_roof_tiles_03", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),    # Crisp overlapping Mediterranean barrel roof tiles (primary)
    ("old_stone_wall_02", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),     # Deeply shadowed dressed & rubble stone masonry
    ("plastered_stone_wall", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),  # Weathered Mediterranean plaster spalling to reveal stone blocks
    ("cobblestone_floor_03", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),  # High-contrast weathered ancient stone paving (primary)
    ("stony_dirt_path", {"diff": "4k", "nor_gl": "4k", "rough": "2k", "arm": "2k"}),       # Rocky Attic earth, pebbles, compacted ruts
    # 5 NEW specialized CC0 Poly Haven sets
    ("mossy_stone_wall", "2k"),        # Shaded damp & moss-patinated ancient stone walls
    ("plaster_brick_01", "2k"),        # Spalling ancient plaster exposing fired brick & rubble
    ("cobblestone_floor_04", "2k"),    # Worn monumental flagstone & Agora paving variation
    ("flower_scattered_dirt", "2k"),   # Attic wildflower / dry thyme scattered stony earth
    ("gravel_floor", "2k"),            # Compacted Agora / Kerameikos stony gravel
    # 4 NEW clean Mediterranean lime-plaster, warm travertine ashlar & terracotta floor 2K PBR sets
    ("beige_wall_001", "2k"),          # Clean sun-warmed Mediterranean lime-plaster stucco wall (no stone polka dots)
    ("plastered_wall_02", "2k"),       # Weathered warm Attic plaster wall with fine mineral grain (no stone polka dots)
    ("sandstone_blocks_04", "2k"),     # Warm dressed Mediterranean travertine / poros limestone ashlar masonry
    ("terracotta_floor_tiles", "2k"),  # Classical warm terracotta interior & courtyard floor tiles
    # Existing 2K supporting sets
    ("marble_cliff_01", "2k"),         # Acropolis karst limestone cliffs
    ("rock_boulder_dry", "2k"),        # Dry fractured limestone / poros stone
    ("clay_roof_tiles_02", "2k"),      # Mediterranean terracotta barrel roof tiles (secondary)
    ("ceramic_roof_01", "2k"),         # Weathered ceramic roof tiles (variation)
    ("rustic_stone_wall_02", "2k"),    # Rustic stone retaining walls & socles
    ("plaster_stone_wall_01", "2k"),   # Aged spalling Attic plaster & masonry
    ("clay_plaster", "2k"),            # Weathered Attic lime plaster / mudbrick
    ("damaged_plaster", "2k"),         # Aged chipped plaster / ancient stucco
    ("cobblestone_floor_02", "2k"),    # Ancient stone flagstone paving (secondary)
    ("aerial_ground_rock", "2k"),      # Dry rocky Mediterranean earth & gravel
    ("coast_sand_rocks_02", "2k"),     # Attic rocky soil, shoreline & gravel
    ("bark_platanus", "2k"),           # Mediterranean plane / olive tree bark
    ("bark_brown_02", "2k"),           # Mediterranean cypress / oak bark
    ("rough_wood", "2k"),              # Weathered classical timber
    ("metal_plate", "2k"),             # Hammered / weathered classical bronze & gold micro-detail
]

# PureSky CC0 Mediterranean HDRIs (2K .hdr for PMREM/IBL + 4K tonemapped .jpg for crisp sky dome)
SKY_HDRIS: list[tuple[str, str, str]] = [
    ("kloofendal_48d_partly_cloudy_puresky", "sky_2k.hdr", "sky_4k.jpg"),
    ("citrus_orchard_puresky", "citrus_sky_2k.hdr", "citrus_sky_4k.jpg"),
]


def fetch_json(asset_id: str) -> dict[str, Any]:
    url = f"https://api.polyhaven.com/files/{asset_id}"
    r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    r.raise_for_status()
    return r.json()


def needs_download(dest: Path, target_res: str) -> bool:
    if not dest.exists() or dest.stat().st_size <= 1024:
        return True
    if target_res == "4k" and dest.suffix.lower() in (".jpg", ".jpeg", ".png"):
        try:
            with Image.open(dest) as img:
                if img.width < 3000:
                    return True
        except Exception:
            return True
    return False


def download_file(url: str, dest: Path, target_res: str = "2k") -> int:
    if not needs_download(dest, target_res):
        return dest.stat().st_size
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    with requests.get(url, headers=HEADERS, stream=True, timeout=TIMEOUT) as r:
        r.raise_for_status()
        with tmp.open("wb") as f:
            for chunk in r.iter_content(chunk_size=131072):
                if chunk:
                    f.write(chunk)
    tmp.replace(dest)
    return dest.stat().st_size


def download_and_resize_jpg(url: str, dest: Path, max_w: int = 4096, quality: int = 90) -> int:
    if dest.exists() and dest.stat().st_size > 1024:
        return dest.stat().st_size
    dest.parent.mkdir(parents=True, exist_ok=True)
    r = requests.get(url, headers=HEADERS, timeout=TIMEOUT)
    r.raise_for_status()
    img = Image.open(io.BytesIO(r.content)).convert("RGB")
    if img.width > max_w:
        new_h = int(round(img.height * (max_w / img.width)))
        img = img.resize((max_w, new_h), Image.Resampling.LANCZOS)
    tmp = dest.with_suffix(".jpg.part")
    img.save(tmp, format="JPEG", quality=quality, optimize=True, progressive=True)
    tmp.replace(dest)
    return dest.stat().st_size


def pick_map_url(data: dict[str, Any], map_key: str, res: str) -> str | None:
    node = data.get(map_key)
    if not isinstance(node, dict):
        return None
    res_node = node.get(res) or node.get("2k") or node.get("1k")
    if not isinstance(res_node, dict):
        return None
    for fmt in ("jpg", "png"):
        if fmt in res_node and isinstance(res_node[fmt], dict) and "url" in res_node[fmt]:
            return res_node[fmt]["url"]
    return None


def fetch_pbr_set(asset_id: str, res_spec: str | dict[str, str]) -> dict[str, Any]:
    data = fetch_json(asset_id)
    set_dir = OUT_DIR / asset_id
    set_dir.mkdir(parents=True, exist_ok=True)

    maps = {
        "diff": ("Diffuse", "diff.jpg"),
        "nor_gl": ("nor_gl", "nor_gl.jpg"),
        "rough": ("Rough", "rough.jpg"),
        "arm": ("arm", "arm.jpg"),
    }
    downloaded: dict[str, str] = {}
    total_bytes = 0
    for short_key, (api_key, fname) in maps.items():
        map_res = res_spec.get(short_key, "2k") if isinstance(res_spec, dict) else res_spec
        url = pick_map_url(data, api_key, map_res)
        if not url:
            continue
        dest = set_dir / fname
        size = download_file(url, dest, target_res=map_res)
        total_bytes += size
        downloaded[short_key] = f"/external_assets/pbr/{asset_id}/{fname}"
    res_label = "4k/2k" if isinstance(res_spec, dict) else res_spec
    print(f"[PBR] {asset_id} ({res_label}): {list(downloaded.keys())} ({total_bytes / 1e6:.2f} MB)")
    return {"id": asset_id, "res": res_label, "maps": downloaded}


def fetch_sky_hdri(asset_id: str, hdr_name: str, jpg_name: str) -> dict[str, Any]:
    data = fetch_json(asset_id)
    sky_dir = OUT_DIR / "sky"
    sky_dir.mkdir(parents=True, exist_ok=True)

    hdr_url = data["hdri"]["2k"]["hdr"]["url"]
    hdr_dest = sky_dir / hdr_name
    hdr_bytes = download_file(hdr_url, hdr_dest)

    tm_url = data["tonemapped"]["url"]
    jpg_dest = sky_dir / jpg_name
    jpg_bytes = download_and_resize_jpg(tm_url, jpg_dest, max_w=4096, quality=91)

    print(
        f"[SKY] {asset_id}: {hdr_name} ({hdr_bytes / 1e6:.2f} MB), "
        f"{jpg_name} ({jpg_bytes / 1e6:.2f} MB)"
    )
    return {
        "id": asset_id,
        "hdr": f"/external_assets/pbr/sky/{hdr_name}",
        "jpg": f"/external_assets/pbr/sky/{jpg_name}",
    }


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, Any] = {"license": "CC0 (Poly Haven)", "sky": [], "pbr": {}}

    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        sky_futs = [pool.submit(fetch_sky_hdri, aid, h, j) for aid, h, j in SKY_HDRIS]
        pbr_futs = [pool.submit(fetch_pbr_set, aid, res) for aid, res in PBR_SETS]

        for fut in sky_futs:
            manifest["sky"].append(fut.result())
        for fut in pbr_futs:
            info = fut.result()
            manifest["pbr"][info["id"]] = info["maps"]

    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[DONE] Wrote {manifest_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
