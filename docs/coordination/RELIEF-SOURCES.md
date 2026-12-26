# Terrain sources and control limits

**P0 relief · H02 · contour · 2026-12-18**

Observed in the shared working tree based on `63e5d223b9a88793bef6533e6e7d8aeba3b118cd`. This evidence covers source registration and the saved grids. The [terrain register](../../data/history/terrain.json) supplies the twelve file digests and replay environment. Its observed SHA-256 was `ac9750f695df1c5acdfe97b63e66ae9f7c1d044a38a7fdb2cf39a78854d4610c`. Recheck after inputs change.

**Both grids reproduced exactly. Independent elevation residuals for summer 406 BCE are unknown.** No surveyed heights common to a dated ancient surface and this build have been established. The private cache contains no ground point cloud used by the builder.

## What the heights measure

The [Copernicus specification](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) and [DOI](https://doi.org/10.5270/ESA-c5d3d65) identify GLO-30 as an edited surface model. TanDEM-X imagery dates mainly to 2011–15. Some fill can be older. Roofs, vegetation, edited rivers and shorelines can affect a sample. The product specifies WGS84-G1150 (EPSG:4326), EGM2008 metres (EPSG:3855), LE90 below 4 m and CE90 below 6 m. Neither accuracy figure bounds an individual ancient threshold.

The [AWS registry](https://registry.opendata.aws/copernicus-dem/) identifies the collection as the 2021 release. Neither the [fetcher's](../../pipeline/fetch_athens_geodata.py) object keys nor the local TIFFs identify an individual tile revision or sensing date. The two files carry WGS84 and point registration keys. The vertical reference comes from the product specification. The cache lacks the edit, fill, height-error and water masks and the source and accuracy KML layers. Use checksums for a replay. Preserve the modified WorldDEM-30 attribution in [terrain evidence](../TERRAIN_EVIDENCE.md) under the Copernicus DEM licence and follow [repository exclusions](../../ATTRIBUTIONS.md). The separate [OpenStreetMap](https://www.openstreetmap.org/copyright) extract (© OpenStreetMap contributors, ODbL) supplies modern plan geometry only.

The [AWS conversion](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) removed the south and east duplicate posts from DGED. Each cached tile has 3,600 × 3,600 Float32 values, at 1″ intervals. The first post of N38 is (23° E, 39° N), and that of N37 is (23° E, 38° N). After stacking, the 38° N row is index 3,600. No half-post shift or extra seam trim applies.

## Registration and counterchecks

At (37.9715° N, 23.7267° E), [enu.js](../../src/geo/enu.js) linearises WGS84 with X east, Y up and Z south. The [builder](../../pipeline/build_athens_terrain.py) and JS inverse gave identical sampling coordinates across both grids. All interpolation coordinates lay inside the joined source.

| Saved field | Grid spacing | Fractional source rows | Fractional source columns | Largest JS to Python difference |
|---|---:|---:|---:|---:|
| 30 km basin | 29.296875 m | 3216.096–4189.104 | 2001.551–3230.689 | 0 posts |
| 2.4 km centre | 2.34375 m | 3663.680–3741.520 | 2566.954–2665.286 | 0 posts |

Both use the same approximation. For a convention check, take all four corners of each square through `enuToWGS84`. At ellipsoidal height zero for each corner and the origin, compute [Earth-centred coordinates](https://gssc.esa.int/navipedia/index.php/Ellipsoidal_and_Cartesian_Coordinates_Conversion), subtract the origin and [project east and north](https://gssc.esa.int/navipedia/index.php/Transformations_between_ECEF_and_ENU_coordinates). Compare east and negative north with the original X and Z. Horizontal differences at the northern and southern corners respectively are 0.19728 and 0.19724 m centrally, 30.86092 and 30.78189 m across the basin. These differences measure the effect of mixing frames. Do not shift a single distant landmark to compensate.

Changing only the configured −1.5 m sea offset to +17 m in memory left both hashes identical. The [manifest](../../data/manifests/world_config.json) describes ancient mean sea level, but the conditioning function never reads that argument. [SEA_LEVEL](../../src/world/athens_heightfield.js) is a scene zero. The builder's `verified_elevations_m` repeats samples from conditioned grids. Neither establishes a conversion to 406 BCE. Keep designed shore edits separate from observed heights.

## Actual surveys and outstanding controls

- **Acropolis.** [YSMA](https://www.ysma.gr/en/the-service/timeline-of-interventions/) dates the GIS project to 2007–09. Its [geodesy report in Greek](https://acropolis-gis.ysma.gr/el/γεωδαιτικές-εργασίες-στην-ακρόπολη-των-αθηνών) reports about 3 mm horizontal network precision in EGSA ’87 and better than 4 mm final levelling precision over more than 8 km, referring to the Kifissou–Lenorman church benchmark and Athens Metro marks. [Tsingas et al. 2008, p. 1104, table 3](https://www.isprs.org/proceedings/XXXVII/congress/5_pdf/188.pdf#page=4) give image adjustment check-point RMS in the authors’ X, Y, Z axes of 9, 8, 10 mm for top block 1 and 4, 6, 7 mm for east wall block 1. Sections 3.2–3.3 distinguish those checks from scan registration, 1 cm wall and 5 cm rock resampling, and gap filling. No equivalent test against Athens scene vertices exists here.
- **Separate measurements.** YSMA reports [71 exterior and 30 interior wall scans](https://acropolis-gis.ysma.gr/acropolis-walls-object-movie-tour) and [1,207 Erechtheion scans](https://acropolis-gis.ysma.gr/erechtheion-object-movie-tour). The latter's reported sub-2 mm merge statistic concerns the local assembly. The [2017 Parthenon mesh](https://zenodo.org/records/10319004) is edited drone photogrammetry with no demonstrated survey control.
- **Hephaisteion.** [Papadopoulos and Sneed 2023, p. 4, fig. 4c](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2023+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2023+Excavations.pdf#page=4) show pre-registration field data. [Kayen et al. 2026, §§1–2](https://www.issmge.org/uploads/publications/1/141/1153.pdf#page=2) describe 99 terrestrial scans from 12–19 June 2023, aerial photography on 17 July 2023 and additional photographs in June 2025. Their 6 mm hybrid model error cannot establish a scene tie. Separate the later vault, settlement and repairs before deriving ancient controls.
- **Basin.** [EuroSDR 78, §3.10, February 2026](https://www.eurosdr.net/sites/default/files/uploaded_files/pub78_pointclouddialects_2026-02.pdf#page=42) found no open Greek national cloud. Its Santorini example cannot register Athens. The reviewed build has no ingested LiDAR. No files with LAS, LAZ, E57, XYZ, PLY, PCD, COPC or PTS suffixes were found under `data/` or `external_assets/`. That check cannot rule out other surveys.

Before integrating scans, secure reuse rights and source files, recover the survey control schedule, vertical datum, epochs, transformations and fill masks, and separate surviving fabric by phase. Reserve independent check points across the area before fitting. Publish horizontal and vertical residuals separately. The reports do not grant project reuse rights to the clouds.

## Read-only replay

**R-0039 recheck · 18 December 2026 UTC.** On the restored checkout the terrain register, JS transform, Python verifier and test file retained their original hashes. Node v25.1.0 passed all four tests with no skips. Python 3.14.7 verified all twelve file hashes and reproduced 1,050,625 samples per field plus five basin and seven centre probes. The projection and sea-offset checks below repeated the original results without rewriting either grid.

```sh
node --test test/terrain-provenance.test.mjs
pipeline/.venv/bin/python pipeline/verify_terrain.py
pipeline/.venv/bin/python -B - <<'PY'
import json, subprocess, sys
from hashlib import sha256
import numpy as np
sys.path.insert(0, "pipeline")
import verify_terrain as v, build_athens_terrain as b
cfg = json.loads(v.path("config").read_text())["coordinate_system"]
lat, lon = cfg["origin_lat_deg"], cfg["origin_lon_deg"]
tiles = b.stitch_north_south_tiles(*(v.read_tile(k, b) for k in ("n38", "n37")))
a, west, north, dx, dy = tiles[0]
js = """import {enuToWGS84} from './src/geo/enu.js'
let [half,n] = process.argv.slice(1).map(Number)
console.log(JSON.stringify(Array.from({length:n}, (_,i)=>{
  let d=half*(2*i/(n-1)-1)
  return enuToWGS84(d,d)
})))"""
raw, half = [], []
for k in ("macro","core"):
    g = v.ASSETS[k]
    h,n = g["halfExtentM"], g["gridN"]
    axis = json.loads(subprocess.check_output(["node","--input-type=module","-e",js,str(h),str(n)]))
    row = np.array([(north-p["lat"])/dy for p in axis])[:,None]
    col = np.array([(p["lon"]-west)/dx for p in axis])[None,:]
    assert 0 < row.min() <= row.max() < a.shape[0]-1
    assert 0 < col.min() <= col.max() < a.shape[1]-1
    print(k,axis[0],axis[-1],row.min(),row.max(),col.min(),col.max())
    sample = b.map_coordinates
    def observe(arr, rc, **opts):
        error = max(np.abs(rc[0]-row).max(),np.abs(rc[1]-col).max())
        print(k,"max coordinate difference in posts",error)
        assert error < 1e-9
        return sample(arr,rc,**opts)
    b.map_coordinates = observe
    raw.append(b.sample_tiles_enu(tiles,lat,lon,h,n))
    b.map_coordinates = sample
    half.append(h)
for offset in (cfg["relative_sea_level_offset_m"], 17.0):
    grids = b.condition_bare_earth_and_paleo(*(r.copy() for r in raw), *half, offset)
    for k, grid in zip(("macro","core"),grids,strict=True):
        digest = sha256(grid.astype("<f4").tobytes()).hexdigest()
        assert digest == v.ASSETS[k]["sha256"]
        print(k,offset,digest)
PY
```
