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

# 2K photographic CC0 PBR texture sets for Athens 406 BCE
PBR_SETS: list[tuple[str, str]] = [
    ("marble_01", "2k"),             # Pentelic / Parian classical marble
    ("marble_cliff_01", "2k"),       # Acropolis karst limestone cliffs
    ("rock_boulder_dry", "2k"),      # Dry fractured limestone / poros stone
    ("clay_roof_tiles_02", "2k"),    # Mediterranean terracotta barrel roof tiles
    ("clay_plaster", "2k"),          # Weathered Attic lime plaster / mudbrick
    ("damaged_plaster", "2k"),       # Aged chipped plaster / ancient stucco
    ("cobblestone_floor_02", "2k"),  # Ancient stone flagstone paving
    ("aerial_ground_rock", "2k"),    # Dry rocky Mediterranean earth & gravel
    ("coast_sand_rocks_02", "2k"),   # Attic rocky soil, shoreline & gravel
    ("rough_wood", "2k"),            # Weathered classical timber
    ("metal_plate", "2k"),           # Hammered / weathered classical bronze & gold micro-detail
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


def download_file(url: str, dest: Path) -> int:
    if dest.exists() and dest.stat().st_size > 1024:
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


def fetch_pbr_set(asset_id: str, res: str) -> dict[str, Any]:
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
        url = pick_map_url(data, api_key, res)
        if not url:
            continue
        dest = set_dir / fname
        size = download_file(url, dest)
        total_bytes += size
        downloaded[short_key] = f"/external_assets/pbr/{asset_id}/{fname}"
    print(f"[PBR] {asset_id} ({res}): {list(downloaded.keys())} ({total_bytes / 1e6:.2f} MB)")
    return {"id": asset_id, "res": res, "maps": downloaded}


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
