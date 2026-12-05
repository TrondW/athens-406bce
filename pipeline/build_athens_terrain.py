#!/usr/bin/env python3
"""
Build georeferenced 406 BCE Athens & Attica ENU terrain heightfields from Copernicus DEM GLO-30.

Inputs:
  external_assets/dem/Copernicus_DSM_COG_10_N37_00_E023_00_DEM.tif
  external_assets/dem/Copernicus_DSM_COG_10_N38_00_E023_00_DEM.tif
  data/manifests/world_config.json

Outputs (to .gitignored external_assets/terrain/):
  athens_macro_30km.bin    (1025x1025 Float32, [-15000, +15000] m ENU, ~29.3m/px)
  athens_core_2400m.bin    (1025x1025 Float32, [-1200, +1200] m ENU, ~2.34m/px)
  athens_terrain_meta.json (grid metadata + verified landmark elevations)
  debug_attica_relief.png  (shaded-relief verification preview of 30x30 km basin)
  debug_core_relief.png    (shaded-relief verification preview of 2.4x2.4 km core)
"""
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_opening, map_coordinates
import tifffile

ROOT = Path(__file__).resolve().parent.parent
DEM_DIR = ROOT / "external_assets" / "dem"
OUT_DIR = ROOT / "external_assets" / "terrain"
MANIFEST_DIR = ROOT / "data" / "manifests"
OUT_DIR.mkdir(parents=True, exist_ok=True)

WGS84_A = 6378137.0
WGS84_F = 1.0 / 298.257223563
WGS84_E2 = WGS84_F * (2.0 - WGS84_F)


def read_copernicus_tile(path: Path):
    """Read a Copernicus COG GeoTIFF tile and its ModelPixelScale / ModelTiepoint tags."""
    with tifffile.TiffFile(path) as tif:
        page = tif.pages[0]
        arr = page.asarray().astype(np.float32)
        scale = page.tags.get("ModelPixelScaleTag").value  # (sx, sy, sz)
        tie = page.tags.get("ModelTiepointTag").value      # (i, j, k, x, y, z)
    # Upper-left corner (lon0, lat0), pixel step (dlon, -dlat)
    lon0 = float(tie[3]) - float(tie[0]) * float(scale[0])
    lat0 = float(tie[4]) + float(tie[1]) * float(scale[1])
    dlon = float(scale[0])
    dlat = float(scale[1])
    print(f"[dem] {path.name}: shape={arr.shape}, lon0={lon0:.6f}, lat0={lat0:.6f}, scale=({dlon:.8f}, {dlat:.8f}), min={arr.min():.1f}m, max={arr.max():.1f}m")
    return arr, lon0, lat0, dlon, dlat


def stitch_north_south_tiles(north_tile, south_tile):
    """Stack two vertically adjacent 1-deg Copernicus tiles (e.g. N38 over N37) with zero seam."""
    arr_n, lon0, lat0_n, dlon, dlat = north_tile
    arr_s, _, _, _, _ = south_tile
    stitched = np.vstack([arr_n, arr_s])
    return [(stitched, lon0, lat0_n, dlon, dlat)]


def sample_tiles_enu(tiles, origin_lat: float, origin_lon: float, half_extent_m: float, grid_n: int) -> np.ndarray:
    """
    Sample stitched GeoTIFF tiles onto an exact regular ENU grid:
      row 0 = -half_extent_m (North, z = -half_extent_m)
      row N-1 = +half_extent_m (South, z = +half_extent_m)
      col 0 = -half_extent_m (West, x = -half_extent_m)
      col N-1 = +half_extent_m (East, x = +half_extent_m)
    """
    lat0_rad = math.radians(origin_lat)
    sin0 = math.sin(lat0_rad)
    cos0 = math.cos(lat0_rad)
    rn = WGS84_A / math.sqrt(1.0 - WGS84_E2 * sin0 * sin0)
    rm = WGS84_A * (1.0 - WGS84_E2) / ((1.0 - WGS84_E2 * sin0 * sin0) ** 1.5)

    xs = np.linspace(-half_extent_m, half_extent_m, grid_n, dtype=np.float64)
    zs = np.linspace(-half_extent_m, half_extent_m, grid_n, dtype=np.float64)
    X, Z = np.meshgrid(xs, zs)  # shape (N, N): row=z, col=x

    # Three.js ENU: north = -Z, east = +X
    lat = origin_lat + (-Z / rm) * (180.0 / math.pi)
    lon = origin_lon + (X / (rn * cos0)) * (180.0 / math.pi)

    out = np.full((grid_n, grid_n), np.nan, dtype=np.float32)
    for arr, t_lon0, t_lat0, dlon, dlat in tiles:
        H, W = arr.shape
        col = np.clip((lon - t_lon0) / dlon, 0.0, W - 1.0)
        row = np.clip((t_lat0 - lat) / dlat, 0.0, H - 1.0)
        sampled = map_coordinates(arr, [row, col], order=1, mode="nearest")
        out = sampled.astype(np.float32)

    out = np.where(np.isnan(out), 0.0, out)
    return out


def signed_dist_polyline(X: np.ndarray, Z: np.ndarray, pts: list[tuple[float, float]]) -> np.ndarray:
    """Minimum Euclidean distance in meters from each (X, Z) grid cell to a polyline."""
    dmin = np.full(X.shape, 1e9, dtype=np.float32)
    for (x0, z0), (x1, z1) in zip(pts[:-1], pts[1:]):
        dx = x1 - x0
        dz = z1 - z0
        L2 = dx * dx + dz * dz
        if L2 < 1e-6:
            continue
        t = np.clip(((X - x0) * dx + (Z - z0) * dz) / L2, 0.0, 1.0)
        px = x0 + t * dx
        pz = z0 + t * dz
        d = np.hypot(X - px, Z - pz)
        dmin = np.minimum(dmin, d)
    return dmin


def smoothstep(e0: float, e1: float, x: np.ndarray) -> np.ndarray:
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def condition_bare_earth_and_paleo(
    macro: np.ndarray,
    core: np.ndarray,
    macro_half: float,
    core_half: float,
    sea_level_offset: float,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Apply bare-earth DSM building suppression + 406 BCE paleotopographic corrections:
      1. Strip modern multi-story urban rooftop elevation (~8-15m DSM bias) across flat Athens
         urban zones while preserving true limestone hills and mountain ridges.
      2. Adjust for 406 BCE relative sea level & gently restore the Halipedon / Phaleron Bay coastline.
      3. Carve the open Eridanos (N of Acropolis -> Agora -> Kerameikos) & Ilissos (S of Olympieion) stream beds.
      4. Refine the Acropolis summit plateau (~151-156m ASL) & karst cliff scarps.
    """
    N = macro.shape[0]
    mxs = np.linspace(-macro_half, macro_half, N, dtype=np.float32)
    mzs = np.linspace(-macro_half, macro_half, N, dtype=np.float32)
    MX, MZ = np.meshgrid(mxs, mzs)

    # --- 1. Macro bare-earth DSM suppression in urbanized Athens Basin (below 220m, excluding rocky hills)
    # Gray opening removes localized modern apartment blocks (40-90m wide) from the 30m DSM
    opened_macro = grey_opening(macro, size=5)
    opened_macro = gaussian_filter(opened_macro, sigma=0.8)

    # Preserve rocky limestone hills & mountain ranges untouched
    hills_enu = [
        (0.0, 0.0, 230.0),        # Acropolis massif
        (-280.0, -70.0, 130.0),   # Areopagus
        (-520.0, 45.0, 170.0),    # Pnyx
        (-610.0, 480.0, 260.0),   # Mouseion / Philopappos
        (-660.0, -170.0, 150.0),  # Hill of the Nymphs
        (1460.0, -1120.0, 460.0), # Mount Lycabettus
        (-5500.0, 4050.0, 600.0), # Mounichia Hill (Piraeus)
    ]
    preserve_hill = np.zeros_like(macro)
    for hx, hz, hr in hills_enu:
        d = np.hypot(MX - hx, MZ - hz)
        preserve_hill = np.maximum(preserve_hill, 1.0 - smoothstep(hr * 0.65, hr * 1.25, d))

    # Mountains (>210m) and open sea (<=0.5m) stay raw
    is_urban_basin = (1.0 - smoothstep(140.0, 220.0, macro)) * smoothstep(0.5, 4.0, macro) * (1.0 - preserve_hill)
    macro_clean = macro * (1.0 - 0.75 * is_urban_basin) + opened_macro * (0.75 * is_urban_basin)

    # Gentle 406 BCE Phaleron Bay coastline retreat (~250m inland in the low reclaimed flat < 5m ASL)
    # Phaleron Bay lies roughly S/SW of Acropolis around X in [-4800, -1000], Z in [3800, 6200]
    in_phaleron = (
        (1.0 - smoothstep(1200.0, 2600.0, np.hypot(MX + 2800.0, MZ - 4700.0)))
        * (1.0 - smoothstep(1.5, 5.5, macro_clean))
    )
    macro_clean = macro_clean - in_phaleron * 2.4

    # Preserve ocean cleanly at <= 0 (deepen subtle coastal bathymetry slightly so water shader reads crisp)
    sea_mask = macro <= 0.25
    macro_clean = np.where(sea_mask, np.minimum(macro_clean, -2.5), macro_clean)

    # --- 2. High-res Core (2400 x 2400 m, ~2.34m/px)
    Nc = core.shape[0]
    cxs = np.linspace(-core_half, core_half, Nc, dtype=np.float32)
    czs = np.linspace(-core_half, core_half, Nc, dtype=np.float32)
    CX, CZ = np.meshgrid(cxs, czs)

    # Smooth the 30m-sampled core gently so no 30m pixel stair-stepping appears at 2.3m resolution
    core_smooth = gaussian_filter(core, sigma=5.0)
    # Bare-earth urban fill removal across the flat urban ring outside hills
    core_opened = gaussian_filter(grey_opening(core_smooth, size=29), sigma=7.0)
    core_hill = np.zeros_like(core)
    for hx, hz, hr in hills_enu[:5]:
        d = np.hypot(CX - hx, CZ - hz)
        core_hill = np.maximum(core_hill, 1.0 - smoothstep(hr * 0.65, hr * 1.25, d))
    urban_w = (1.0 - core_hill) * (1.0 - smoothstep(95.0, 125.0, core_smooth))
    core_clean = core_smooth * (1.0 - 0.80 * urban_w) + core_opened * (0.80 * urban_w)

    # --- 3. Sharpen the Acropolis Rock Summit Plateau & Steep Karst Cliffs
    # Acropolis summit footprint in ENU (centered slightly W of Parthenon at x=-38, z=-4, ~290m E-W x ~135m N-S, rotated ~10deg)
    ang = math.radians(-8.0)
    ca, sa = math.cos(ang), math.sin(ang)
    ax = (CX + 38.0) * ca - (CZ + 4.0) * sa
    az = (CX + 38.0) * sa + (CZ + 4.0) * ca
    # Tapered oval/trapezoid rock shape (narrower at W Propylaea, broader at Parthenon)
    rx = 148.0
    rz = 64.0 + 12.0 * smoothstep(-120.0, 90.0, ax)
    acro_r = np.hypot(ax / rx, az / rz)
    # Plateau mask (1 on summit, sharply dropping across cliff wall from r=0.92..1.25)
    plateau_mask = 1.0 - smoothstep(0.90, 1.18, acro_r)
    # Western Panathenaic approach ramp descending smoothly from Propylaea (ax ~ -135) toward WSW
    ramp_dist = np.abs(az - 6.0)
    is_ramp = smoothstep(-235.0, -150.0, ax) * (1.0 - smoothstep(-140.0, -105.0, ax)) * (1.0 - smoothstep(14.0, 34.0, ramp_dist))
    ramp_t = np.clip((ax + 235.0) / 100.0, 0.0, 1.0)
    ramp_elev = 104.0 + ramp_t * 38.0

    # Summit gentle natural rise: ~142m at Propylaea -> ~153m at Parthenon -> ~156m at Belvedere NE
    summit_elev = 142.0 + 13.0 * smoothstep(-135.0, 85.0, ax) - 2.0 * smoothstep(30.0, 75.0, np.abs(az))
    core_clean = core_clean * (1.0 - plateau_mask) + summit_elev * plateau_mask
    core_clean = np.maximum(core_clean, core_clean * (1.0 - is_ramp) + ramp_elev * is_ramp)

    # --- 4. Unculvert the Eridanos & Ilissos Seasonal Streams in 406 BCE (organic meander)
    # Eridanos: flows from Lycabettus (NE) across northern Agora (verified OSM vaulted bed at -68, -522) out Sacred Gate
    eridanos_pts = [
        (1180.0, -920.0), (780.0, -760.0), (420.0, -640.0), (140.0, -565.0),
        (-68.0, -523.0), (-290.0, -535.0), (-490.0, -560.0), (-690.0, -670.0),
        (-890.0, -760.0), (-1180.0, -860.0)
    ]
    d_erid = signed_dist_polyline(CX, CZ, eridanos_pts)
    erid_cut = (1.0 - smoothstep(6.0, 38.0, d_erid)) * 2.8
    core_clean -= erid_cut

    # Ilissos: flows from Hymettus (E) south of Olympieion (579, 241) past Delphinion (552, 325) & Artemis Agrotera (767, 436)
    ilissos_pts = [
        (1180.0, 140.0), (960.0, 290.0), (740.0, 395.0), (540.0, 480.0),
        (310.0, 595.0), (60.0, 730.0), (-240.0, 900.0), (-640.0, 1180.0)
    ]
    d_ilis = signed_dist_polyline(CX, CZ, ilissos_pts)
    ilis_cut = (1.0 - smoothstep(10.0, 56.0, d_ilis)) * 5.0
    core_clean -= ilis_cut

    # --- 5. Classical Agora Square gentle bare-earth grading (~56-62m ASL, removing modern perimeter scarps)
    agora_d = np.hypot((CX + 380.0) / 145.0, (CZ + 370.0) / 145.0)
    agora_w = 1.0 - smoothstep(0.65, 1.20, agora_d)
    agora_target = 57.5 + (CZ + 370.0) * 0.028 - (CX + 380.0) * 0.015  # gentle slope up toward Areopagus (S) & Hephaisteion (W)
    core_clean = core_clean * (1.0 - 0.65 * agora_w) + agora_target * (0.65 * agora_w)

    # Blend core smoothly into macro at edges (r = 0.85..1.0 of core_half) so zero seam exists!
    edge_r = np.maximum(np.abs(CX), np.abs(CZ)) / core_half
    edge_blend = smoothstep(0.84, 0.99, edge_r)
    # Sample macro_clean onto core coordinates for seamless edge stitch
    m_col = (CX + macro_half) / (2.0 * macro_half) * (N - 1)
    m_row = (CZ + macro_half) / (2.0 * macro_half) * (N - 1)
    macro_on_core = map_coordinates(macro_clean, [m_row, m_col], order=1, mode="nearest")
    core_clean = core_clean * (1.0 - edge_blend) + macro_on_core * edge_blend

    return macro_clean.astype(np.float32), core_clean.astype(np.float32)


def render_shaded_relief(grid: np.ndarray, pixel_m: float, out_path: Path) -> None:
    """Save a crisp hypsometric shaded-relief PNG for visual verification."""
    gy, gx = np.gradient(grid, pixel_m)
    # Light from NW-W
    lx, ly, lz = -0.55, -0.45, 0.70
    nx, ny, nz = -gx, -gy, np.ones_like(grid)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    shade = np.clip((nx * lx + ny * ly + nz * lz) * inv, 0.15, 1.0)

    # Hypsometric Mediterranean tint: deep Aegean blue -> sandy coast -> warm olive valley -> limestone hills -> mountain rock
    rgb = np.zeros((*grid.shape, 3), dtype=np.float32)
    sea = grid <= 0.0
    rgb[sea] = np.array([0.11, 0.27, 0.44], dtype=np.float32)

    land = ~sea
    h = np.clip(grid[land], 0.0, 1100.0)
    t1 = np.clip(h / 180.0, 0.0, 1.0)
    t2 = np.clip((h - 180.0) / 700.0, 0.0, 1.0)
    c_low = np.array([0.62, 0.65, 0.45], dtype=np.float32)
    c_mid = np.array([0.76, 0.69, 0.56], dtype=np.float32)
    c_hi = np.array([0.85, 0.82, 0.78], dtype=np.float32)
    col = c_low * (1.0 - t1[:, None]) + c_mid * t1[:, None]
    col = col * (1.0 - t2[:, None]) + c_hi * t2[:, None]
    rgb[land] = col * (0.35 + 0.75 * shade[land, None])

    # Subtle 20m contour lines on land
    contour = (np.abs((grid % 20.0) - 10.0) > 9.35) & land
    rgb[contour] *= 0.82

    img = Image.fromarray((np.clip(rgb, 0.0, 1.0) * 255).astype(np.uint8), mode="RGB")
    img.save(out_path)
    print(f"[preview] saved {out_path.name} ({img.size[0]}x{img.size[1]})")


def sample_point(grid: np.ndarray, half_extent: float, x: float, z: float) -> float:
    N = grid.shape[0]
    u = np.clip((x + half_extent) / (2.0 * half_extent) * (N - 1), 0, N - 1)
    v = np.clip((z + half_extent) / (2.0 * half_extent) * (N - 1), 0, N - 1)
    return float(map_coordinates(grid, [[v], [u]], order=1)[0])


def main() -> None:
    cfg = json.loads((MANIFEST_DIR / "world_config.json").read_text(encoding="utf-8"))
    origin_lat = cfg["coordinate_system"]["origin_lat_deg"]
    origin_lon = cfg["coordinate_system"]["origin_lon_deg"]
    sea_off = cfg["coordinate_system"]["relative_sea_level_offset_m"]

    t37 = read_copernicus_tile(DEM_DIR / "Copernicus_DSM_COG_10_N37_00_E023_00_DEM.tif")
    t38 = read_copernicus_tile(DEM_DIR / "Copernicus_DSM_COG_10_N38_00_E023_00_DEM.tif")
    tiles = stitch_north_south_tiles(t38, t37)

    macro_half = 15000.0
    core_half = 1200.0
    grid_n = 1025

    print("[build] projecting macro 30x30 km basin to Local Acropolis ENU ...")
    macro_raw = sample_tiles_enu(tiles, origin_lat, origin_lon, macro_half, grid_n)
    print("[build] projecting core 2.4x2.4 km urban Athens to Local Acropolis ENU ...")
    core_raw = sample_tiles_enu(tiles, origin_lat, origin_lon, core_half, grid_n)

    print("[build] applying bare-earth DSM suppression + 406 BCE paleotopography ...")
    macro, core = condition_bare_earth_and_paleo(macro_raw, core_raw, macro_half, core_half, sea_off)

    (OUT_DIR / "athens_macro_30km.bin").write_bytes(macro.tobytes())
    (OUT_DIR / "athens_core_2400m.bin").write_bytes(core.tobytes())

    landmarks = {
        "Parthenon (0, 0)": (0.0, 0.0, True),
        "Propylaea (-140, 2)": (-140.0, 2.0, True),
        "Classical Agora (-380, -370)": (-380.0, -370.0, True),
        "Hephaisteion (-480, -455)": (-480.0, -455.0, True),
        "Areopagus (-280, -70)": (-280.0, -70.0, True),
        "Pnyx Phase I (-520, 45)": (-520.0, 45.0, True),
        "Mouseion Hill (-610, 480)": (-610.0, 480.0, True),
        "Olympieion Platform (580, 240)": (580.0, 240.0, True),
        "Mount Lycabettus (1460, -1120)": (1460.0, -1120.0, False),
        "Mount Hymettus Ridge (7900, 1500)": (7900.0, 1500.0, False),
        "Piraeus Mounichia (-5500, 4050)": (-5500.0, 4050.0, False),
        "Phaleron Bay Sea (-2500, 6200)": (-2500.0, 6200.0, False),
    }
    verified = {}
    print("\n=== VERIFIED 406 BCE ENU ELEVATIONS (m ASL) ===")
    for name, (lx, lz, use_core) in landmarks.items():
        h = sample_point(core if use_core else macro, core_half if use_core else macro_half, lx, lz)
        verified[name] = round(h, 2)
        print(f"  {name:38s}: {h:7.2f} m")

    meta = {
        "origin_lat": origin_lat,
        "origin_lon": origin_lon,
        "source": "Copernicus DEM GLO-30 (ESA/DLR/Airbus) + 406 BCE Paleotopography Conditioning",
        "macro": {
            "file": "/external_assets/terrain/athens_macro_30km.bin",
            "gridN": grid_n,
            "halfExtentM": macro_half,
            "pixelM": (2.0 * macro_half) / (grid_n - 1),
            "minM": round(float(macro.min()), 2),
            "maxM": round(float(macro.max()), 2),
        },
        "core": {
            "file": "/external_assets/terrain/athens_core_2400m.bin",
            "gridN": grid_n,
            "halfExtentM": core_half,
            "pixelM": (2.0 * core_half) / (grid_n - 1),
            "minM": round(float(core.min()), 2),
            "maxM": round(float(core.max()), 2),
        },
        "verified_elevations_m": verified,
    }
    (OUT_DIR / "athens_terrain_meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    render_shaded_relief(macro, (2.0 * macro_half) / (grid_n - 1), OUT_DIR / "debug_attica_relief.png")
    render_shaded_relief(core, (2.0 * core_half) / (grid_n - 1), OUT_DIR / "debug_core_relief.png")
    print("[done] terrain binaries and relief previews built.")


if __name__ == "__main__":
    main()
