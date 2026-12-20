#!/usr/bin/env python3
"""Check cached inputs and replay the terrain build in memory without downloading or writing assets."""
from hashlib import file_digest, sha256
import json
from pathlib import Path

import numpy as np
import tifffile

ROOT = Path(__file__).resolve().parent.parent
RECORD = json.loads((ROOT / "data/history/terrain.json").read_text())
ASSETS = {asset["id"]: asset for asset in RECORD["assets"]}


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def path(key):
    return ROOT / ASSETS[key]["path"]


def read_tile(key, builder):
    asset = ASSETS[key]
    with tifffile.TiffFile(path(key)) as t:
        page = t.pages[0]
        check(len(t.pages) == 1 + asset["overviewCount"], f"{key} overview count")
        check(page.shape == (asset["height"], asset["width"]), f"{key} dimensions")
        check(page.dtype == np.float32, f"{key} sample type")
        for tag, field in [(33922, "geoTiffTiepoint"), (33550, "geoTiffScale"),
                           (34735, "geoKeyDirectory"), (259, "compressionTag"), (317, "predictorTag")]:
            check(np.array_equal(page.tags[tag].value, asset[field]), f"{key} {field}")
    tile = builder.read_copernicus_tile(path(key))
    data = tile[0]
    check(np.isfinite(data).all(), f"{key} non-finite source")
    check(float(data.min()) == asset["minM"] and float(data.max()) == asset["maxM"], f"{key} range")
    return tile


def main():
    for asset in ASSETS.values():
        file = ROOT / asset["path"]
        with file.open("rb") as stream:
            check(file.stat().st_size == asset["bytes"], f"{file} size changed")
            check(file_digest(stream, "sha256").hexdigest() == asset["sha256"], f"{file} hash changed")
    # The builder creates its output directory on import. Only import it after verifying all files.
    import build_athens_terrain as builder

    cfg = json.loads(path("config").read_text())["coordinate_system"]
    north, south = (read_tile(key, builder) for key in ("n38", "n37"))
    check(north[1] == south[1] and north[3:] == south[3:], "misaligned columns or sample pitch")
    check(north[2] - north[0].shape[0] * north[4] == south[2], "latitude gap or duplicate seam")
    tiles = builder.stitch_north_south_tiles(north, south)
    grids = [ASSETS["macro"], ASSETS["core"]]
    originals = [builder.sample_tiles_enu(tiles, cfg["origin_lat_deg"], cfg["origin_lon_deg"],
                                         grid["halfExtentM"], grid["gridN"]) for grid in grids]
    replay = builder.condition_bare_earth_and_paleo(
        *(raw.copy() for raw in originals), *(g["halfExtentM"] for g in grids),
        cfg["relative_sea_level_offset_m"])
    for grid, raw, generated in zip(grids, originals, replay, strict=True):
        key = grid["id"]
        check(sha256(generated.astype("<f4").tobytes()).hexdigest() == grid["sha256"],
              f"{key} replay differed from cache. Check the environment in data/history/terrain.json")
        delta = generated - raw
        for threshold in (1, 5):
            check(np.count_nonzero(np.abs(delta) > threshold) == grid[f"above{threshold}m"],
                  f"{key} {threshold} m change count")
        quantiles = np.percentile(delta, RECORD["replay"]["deltaPercentiles"])
        check(np.allclose(quantiles, grid["deltaQuantilesM"], rtol=0, atol=0.000501), f"{key} quantiles")
        for point in grid["landmarks"]:
            for data, field in [(raw, "sourceM"), (generated, "conditionedM")]:
                y = builder.sample_point(data, grid["halfExtentM"], point["x"], point["z"])
                check(round(y, 3) == point[field], f"{key} {point['name']} {field}")
        print(f"{key} matched all {generated.size:,} samples and {len(grid['landmarks'])} probes")


if __name__ == "__main__":
    main()
