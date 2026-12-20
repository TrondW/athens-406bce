# What the terrain can tell us about Athens in 406 BCE

The model uses **two modern radar surface tiles** for regional relief. Both conditioned heightfields reproduce exactly from the archived bytes. No Athenian LiDAR points feed either field. The model can support a hillside, watershed or broad approach to a gate. Individual thresholds, drains, road cambers and occupation levels need stratigraphic or measured architectural evidence.

The [terrain register](../data/history/terrain.json) records 12 SHA-256 digests, source links, coordinate conventions, acquisition limits, 12 sample locations, processing biases and four survey or model leads. The register separates those leads from datasets used in the build.

## Source and coordinate control

[Copernicus DEM, DOI 10.5270/ESA-c5d3d65](https://doi.org/10.5270/ESA-c5d3d65) derives from WorldDEM, with TanDEM-X observations mainly from 2011–2015. The [official specifications and licence](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) describe a digital **surface** model. Tree crowns, roofs, earlier infills and edited shorelines can all affect it. The published absolute 90% errors below 4 m vertically and 6 m horizontally describe the source product. There is no comparable error bound for a reconstructed ancient floor.

The [fetcher](../pipeline/fetch_athens_geodata.py) requests two [AWS Open Data](https://registry.opendata.aws/copernicus-dem/) objects. Each full-resolution GeoTIFF contains 3,600 × 3,600 finite Float32 samples and three overviews. The first sample is at 23° E and 39° N for N38 or 38° N for N37. RasterPixelIsPoint and the one-arcsecond pitch give continuous rows with no repeated seam. The links have no version suffix. Preserve the bytes or verify the checksums before using a fresh download. The local cache lacks the editing, filling, height-error and water masks. A particular cell’s provenance may remain uncertain.

The horizontal reference is WGS84 (EPSG 4326). The product specifies EGM2008 heights in metres (EPSG 3855). The [project frame](../src/geo/enu.js) linearises the ellipsoid at 37.9715° N, 23.7267° E with X east, Z south and Y up. One second there is roughly 24.4 m east–west and 30.8 m north–south. In [world_config.json](../data/manifests/world_config.json) a relative sea-level adjustment of −1.5 m is declared. The [grid builder](../pipeline/build_athens_terrain.py) accepts that parameter but does not use it. A local Y of zero represents the displayed sea plane. No surveyed transfer to a summer 406 BCE vertical datum was established.

## How much was changed

These differences compare the saved grids with the same radar surface after bilinear interpolation into the project frame. They measure the size of the software edits. Each field contains 1,050,625 samples.

| Grid | Sample pitch | Changed by more than 1 m | Changed by more than 5 m | Largest lowering / raising |
|---|---:|---:|---:|---:|
| Basin, 30 km square | 29.296875 m | 361,611 | 9,983 | −26.60 / +8.65 m |
| Centre, 2.4 km square | 2.34375 m | 405,824 | 29,367 | −12.60 / +35.97 m |

The denser central grid adds interpolated samples. Neither grid can resolve an individual house or the width of an alley. The following probes are in project metres and precede runtime sculpting. Decimal places allow reproducible comparison only.

| Probe | X, Z | Resampled DSM | Saved grid |
|---|---:|---:|---:|
| Parthenon reference | 0, 0 | 156.37 | 153.48 |
| Agora grade centre | −380, −370 | 58.09 | 57.77 |
| Pnyx | −520, 45 | 99.04 | 98.48 |
| Sacred Gate vicinity | −755, −775 | 44.81 | 45.27 |
| Legacy Mounichia label | −5500, 4050 | 0.00 | −2.50 |
| Kastella ridge comparison | −6222, 3424 | 87.42 | 81.79 |

The builder calls its own samples `verified_elevations_m`. Those values repeat the derived grid. In particular, the legacy Mounichia hill mask centres on a zero-height water sample. Keep that label out of independent elevation checks.

1. **Basin.** A five-cell morphological opening and Gaussian smoothing suppress some modern construction. The filtered weight reaches 75% outside protected hills, depending on elevation. This treatment can flatten genuine small ridges. A Phaleron taper lowers low ground by up to 2.4 m. Raw values at or below 0.25 m are forced down to at most −2.5 m, introducing artificial depths.
2. **Centre.** Gaussian smoothing with a five-cell standard deviation precedes a 29-cell opening and another seven-cell Gaussian. This second surface can contribute up to 80%. An analytic rotated summit and ramp reshape the Acropolis. A plane centred on 57.5 m supplies up to 65% of the Agora surface. The outer strip blends into the basin.
3. **Water.** The saved field cuts the Eridanos and Ilissos by up to 2.8 and 5 m respectively. The older western Eridanos ends at (−1180, −860), south of the [revised route](ATTIC_WATERS.md). Check for residual depressions when interpreting the western approach. A baked incision cannot verify a route.
4. **Runtime.** The [loader](../src/world/athens_heightfield.js) grades monument terraces, the theatre, the Ilissos and coastal ground. The [terrain mesh](../src/world/athens_terrain_mesh.js) adds surface changes including domestic terraces and stream beds. Base triangle spacing is 4.6875 m centrally and 78.125 m across the basin, with local [Long Wall](../src/world/long-wall-terrain.js) and [harbour](../src/world/harbour-terrain.js) refinements at approximately 4.88 and 15.63 m. Use the final surface for contact checks. Record any proposed historical level separately.

## Survey leads and limits

[EuroSDR publication 78, §3.10, February 2026](https://www.eurosdr.net/sites/default/files/uploaded_files/pub78_pointclouddialects_2026-02.pdf#page=42) reports no openly accessible Greek national point cloud. Its OpenTopography example covers Santorini. Several local Athenian surveys do exist. The following records establish the scope of the work. I could not verify an openly reusable georeferenced point cloud for the Athens basin through these records.

| Record | What was surveyed | Potential use and limit |
|---|---|---|
| [YSMA geometric documentation](https://www.ysma.gr/en/documentation/geometric-documentation/) and [circuit walls](https://acropolis-gis.ysma.gr/acropolis-walls-object-movie-tour) | 71 exterior and 30 interior acquisitions tied to EGSA ’87. Reported sampling roughly 1 cm outside and under 5 cm inside and on the rock. | Seek rock and wall control separately. The online description does not supply registration residuals for a 406 BCE rock surface. |
| [YSMA Erechtheion](https://acropolis-gis.ysma.gr/erechtheion-object-movie-tour) | 1,207 scans, about five billion points. Submillimetre nominal instrument precision. | Potential control on preserved masonry. Identify restoration phases first. Instrument precision cannot be extended across the city. |
| [Papadopoulos and Sneed, Athenian Agora 2023, p. 4, fig. 4](https://www.agathe.gr/file?field=PDF&id=Agora%3AReport%3A2023+Excavations&path=%2FAgora%2FPDFs%2FReports%2F2023+Excavations.pdf#page=4) | Kayen’s team combined terrestrial LiDAR with drone photography of the Hephaisteion. | The report illustrates the cloud. A metrically controlled surface requires the underlying files and survey control. |
| [aumakua, Parthenon, Zenodo 10319004](https://zenodo.org/records/10319004) | Drone video reconstructed into an edited GLB. | Visual comparison only. The record provides no verified surveyed datum. |

The local [OpenStreetMap](https://www.openstreetmap.org/copyright) extract and its 183 projected features (© OpenStreetMap contributors, ODbL) are modern horizontal references. They do not feed the elevation builder. The [cliff asset script](../pipeline/fetch_cliff_models.py) sources visual models. No local LAS, LAZ, E57, XYZ, PLY or PCD survey was found in the project data reviewed.

Before integrating a new scan, retain the original file and licence, acquisition report, horizontal and vertical datums, units and transformations. Reserve independent surveyed check points, publish horizontal and vertical residuals and separate modern fill, restoration and later archaeological phases. Keep the modern scan intact beside the interpreted ancient surface.

## Reproduce the check

Run these commands from the project root. Neither replaces the stored grids.

```sh
node --test test/terrain-provenance.test.mjs
pipeline/.venv/bin/python pipeline/verify_terrain.py
```

The Node tests verify references, coverage, hashes of available files and decoded grid ranges. External assets are intentionally outside version control. The Python audit requires every registered file. It reads the TIFF tags, checks the seam and recomputes both arrays and the twelve probes in memory. Both fields matched byte for byte using the recorded pipeline environment. The machine’s separate default Python 3.14 with [NumPy 2.2.6](https://numpy.org/devdocs/release/2.2.6-notes.html) was outside that release’s supported Python range and gave divergent results during a trial. Use the project environment for verification.

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
