#!/usr/bin/env python3
"""
Fetch real geospatial data for Athens & Attica (Summer 406 BCE project):
  1. Copernicus DEM GLO-30 (30m) COG GeoTIFFs from AWS Open Data (N37_E023 + N38_E023).
  2. OpenStreetMap archaeological ruin footprints in central Athens via Overpass API.
  3. Extract verified WGS84 -> Local Acropolis ENU coordinates & orientations for 406 BCE monuments.

Outputs go into .gitignored external_assets/ (and verified ENU monument manifest into data/manifests/).
"""
import json
import math
import os
import sys
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parent.parent
DEM_DIR = ROOT / "external_assets" / "dem"
GIS_DIR = ROOT / "external_assets" / "gis"
MANIFEST_DIR = ROOT / "data" / "manifests"
DEM_DIR.mkdir(parents=True, exist_ok=True)
GIS_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_DIR.mkdir(parents=True, exist_ok=True)

COPERNICUS_TILES = [
    (
        "Copernicus_DSM_COG_10_N37_00_E023_00_DEM.tif",
        "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N37_00_E023_00_DEM/Copernicus_DSM_COG_10_N37_00_E023_00_DEM.tif",
    ),
    (
        "Copernicus_DSM_COG_10_N38_00_E023_00_DEM.tif",
        "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N38_00_E023_00_DEM/Copernicus_DSM_COG_10_N38_00_E023_00_DEM.tif",
    ),
]

# Overpass query covering Acropolis, Agora, Kerameikos, Pnyx, Areopagus, Olympieion, Ilissos
OVERPASS_QUERY = """
[out:json][timeout:60];
(
  way["historic"~"archaeological_site|ruins|monument|citywalls"](37.964,23.713,37.981,23.738);
  relation["historic"~"archaeological_site|ruins|monument|citywalls"](37.964,23.713,37.981,23.738);
  way["ruins"](37.964,23.713,37.981,23.738);
  way["building"~"ruins|temple|theatre"](37.964,23.713,37.981,23.738);
  node["historic"~"archaeological_site|ruins|monument"](37.964,23.713,37.981,23.738);
  way["natural"="cliff"](37.968,23.720,37.975,23.732);
);
out body;
>;
out skel qt;
"""

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]


def download_file(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1_000_000:
        print(f"[dem] cached: {dest.name} ({dest.stat().st_size / 1e6:.1f} MB)")
        return
    print(f"[dem] downloading {dest.name} ...")
    with requests.get(url, stream=True, timeout=120) as r:
        r.raise_for_status()
        total = int(r.headers.get("content-length", 0))
        tmp = dest.with_suffix(".tmp")
        written = 0
        with open(tmp, "wb") as f:
            for chunk in r.iter_content(chunk_size=1024 * 256):
                if chunk:
                    f.write(chunk)
                    written += len(chunk)
        tmp.rename(dest)
        print(f"[dem] saved {dest.name} ({written / 1e6:.1f} MB / {total / 1e6:.1f} MB)")


def fetch_osm_ruins() -> dict:
    out_path = GIS_DIR / "osm_athens_ruins.json"
    if out_path.exists() and out_path.stat().st_size > 50_000:
        print(f"[osm] cached: {out_path.name} ({out_path.stat().st_size / 1e3:.1f} KB)")
        return json.loads(out_path.read_text(encoding="utf-8"))
    last_err = None
    for ep in OVERPASS_ENDPOINTS:
        try:
            print(f"[osm] querying {ep} ...")
            r = requests.post(ep, data={"data": OVERPASS_QUERY}, timeout=90, headers={"User-Agent": "athens-406bce-pipeline/0.1"})
            r.raise_for_status()
            data = r.json()
            out_path.write_text(json.dumps(data), encoding="utf-8")
            print(f"[osm] saved {len(data.get('elements', []))} elements -> {out_path.name}")
            return data
        except Exception as e:
            print(f"[osm] {ep} failed: {e}", file=sys.stderr)
            last_err = e
    raise RuntimeError(f"All Overpass endpoints failed: {last_err}")


def wgs84_to_enu(lat: float, lon: float, origin_lat: float, origin_lon: float) -> tuple[float, float]:
    """WGS84 (deg) -> local tangent ENU meters (+X East, -Z North; returns (x_east, z_south))."""
    a = 6378137.0
    f = 1.0 / 298.257223563
    e2 = f * (2.0 - f)
    lat0 = math.radians(origin_lat)
    sin0 = math.sin(lat0)
    cos0 = math.cos(lat0)
    rn = a / math.sqrt(1.0 - e2 * sin0 * sin0)
    rm = a * (1.0 - e2) / ((1.0 - e2 * sin0 * sin0) ** 1.5)
    dlat = math.radians(lat - origin_lat)
    dlon = math.radians(lon - origin_lon)
    east = dlon * rn * cos0
    north = dlat * rm
    return east, -north  # Three.js: +X East, -Z North


def summarize_osm_landmarks(osm_data: dict, origin_lat: float, origin_lon: float) -> list[dict]:
    nodes = {}
    for el in osm_data.get("elements", []):
        if el.get("type") == "node":
            nodes[el["id"]] = (el["lat"], el["lon"], el.get("tags", {}))

    features = []
    for el in osm_data.get("elements", []):
        tags = el.get("tags", {})
        name = tags.get("name:en") or tags.get("int_name") or tags.get("name")
        if not name:
            continue
        if el["type"] == "node":
            lat, lon = el["lat"], el["lon"]
            x, z = wgs84_to_enu(lat, lon, origin_lat, origin_lon)
            features.append({
                "osm_id": f"node/{el['id']}",
                "name": name,
                "name_local": tags.get("name", ""),
                "historic": tags.get("historic", tags.get("ruins", tags.get("building", ""))),
                "lat": round(lat, 7),
                "lon": round(lon, 7),
                "enu_xz": [round(x, 2), round(z, 2)],
                "polygon_enu": None,
            })
        elif el["type"] == "way" and el.get("nodes"):
            pts = [nodes[nid] for nid in el["nodes"] if nid in nodes]
            if len(pts) < 2:
                continue
            ring = [wgs84_to_enu(lat, lon, origin_lat, origin_lon) for lat, lon, _ in pts]
            # Remove duplicate closing vertex for centroid
            uniq = ring[:-1] if len(ring) > 2 and ring[0] == ring[-1] else ring
            cx = sum(p[0] for p in uniq) / len(uniq)
            cz = sum(p[1] for p in uniq) / len(uniq)
            lat_c = sum(p[0] for p in pts[:len(uniq)]) / len(uniq)
            lon_c = sum(p[1] for p in pts[:len(uniq)]) / len(uniq)
            # Dominant edge orientation (longest edge)
            best_len = 0.0
            best_ang_deg = 0.0
            for i in range(len(ring) - 1):
                dx = ring[i + 1][0] - ring[i][0]
                dz = ring[i + 1][1] - ring[i][1]
                L = math.hypot(dx, dz)
                if L > best_len:
                    best_len = L
                    # Compass bearing of edge from North (-Z) clockwise toward East (+X)
                    best_ang_deg = (math.degrees(math.atan2(dx, -dz)) + 360.0) % 360.0
            features.append({
                "osm_id": f"way/{el['id']}",
                "name": name,
                "name_local": tags.get("name", ""),
                "historic": tags.get("historic", tags.get("ruins", tags.get("building", ""))),
                "lat": round(lat_c, 7),
                "lon": round(lon_c, 7),
                "enu_xz": [round(cx, 2), round(cz, 2)],
                "longest_edge_m": round(best_len, 2),
                "longest_edge_bearing_deg": round(best_ang_deg, 2),
                "polygon_enu": [[round(p[0], 2), round(p[1], 2)] for p in ring],
            })
    return features


def main() -> None:
    cfg = json.loads((MANIFEST_DIR / "world_config.json").read_text(encoding="utf-8"))
    origin_lat = cfg["coordinate_system"]["origin_lat_deg"]
    origin_lon = cfg["coordinate_system"]["origin_lon_deg"]

    for fname, url in COPERNICUS_TILES:
        download_file(url, DEM_DIR / fname)

    osm = fetch_osm_ruins()
    features = summarize_osm_landmarks(osm, origin_lat, origin_lon)

    # Recenter check: find Parthenon polygon to verify origin precision
    parthenons = [f for f in features if "parthenon" in f["name"].lower() and f["polygon_enu"]]
    if parthenons:
        p = parthenons[0]
        print(f"[verify] OSM Parthenon: lat={p['lat']} lon={p['lon']} enu={p['enu_xz']} edge={p['longest_edge_m']}m bearing={p['longest_edge_bearing_deg']}deg")

    out_summary = GIS_DIR / "osm_athens_enu.json"
    out_summary.write_text(json.dumps({"origin_lat": origin_lat, "origin_lon": origin_lon, "count": len(features), "features": features}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[gis] wrote {len(features)} named OSM features -> {out_summary}")

    # Print key Classical landmarks found in OSM for primary-source verification
    keywords = [
        "parthenon", "erechtheion", "propylaea", "nike", "brauron", "chalkotheke",
        "dionysus", "pericles", "asclep", "hephaestus", "hephaisteion", "tholos",
        "bouleuterion", "basileios", "royal stoa", "zeus eleutherios", "poikile",
        "south stoa", "areopagus", "pnyx", "olympian zeus", "olympieion",
        "delphin", "agrotera", "dipylon", "sacred gate", "kerameikos", "klepsydra",
        "twelve gods", "eponymous", "mint", "prison", "simon", "acropolis"
    ]
    print("\n=== VERIFIED OSM CLASSICAL LANDMARKS (ENU METERS) ===")
    seen = set()
    for f in features:
        low = f["name"].lower()
        if any(k in low for k in keywords):
            key = (f["name"], f["osm_id"].split("/")[0])
            if key in seen:
                continue
            seen.add(key)
            edge = f" edge={f.get('longest_edge_m')}m@{f.get('longest_edge_bearing_deg')}°" if f.get("polygon_enu") else " (node)"
            print(f"  {f['name']:42s} {f['osm_id']:16s} enu={str(f['enu_xz']):18s} ({f['lat']}, {f['lon']}){edge}")


if __name__ == "__main__":
    main()
