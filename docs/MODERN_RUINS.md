# Compare the reconstruction with a modern map

**Modern only.** The optional layer shows what OpenStreetMap contributors mapped in a local snapshot dated 5 December 2026. Its outlines may describe standing remains, later buildings, restored walls, labels or entire precincts. A modern drawing alone cannot establish the use, name, size or location of a particular structure in summer 406 BCE.

## Run locally

From the repository root, with the two local GIS inputs present, run

```sh
node tools/ruin-comparison.mjs
node tools/ruin-comparison.mjs inspect way/910010406
node tools/ruin-comparison.mjs inspect node/8262155401
node --test test/ruin-comparison.test.mjs
```

The first command writes `out/reconstruction/current-ruins.geojson` and prints a short comparison with the scene monument registry. Load that file alongside `docs/Athens.geojson` in a GIS as **separate layers**. Both use WGS84 longitude and latitude in degrees. For an archaeological date or placement rationale, consult the historical entry, its restrictions, excavation plan and linked sources. Keep the modern layer separate when exporting the historical one.

The inspector accepts exactly one typed OSM ID. The examples select the modern Parthenon outline and the Painted Stoa point. The inspector prints JSON without writing files. Its `registryMatches` lists direct source-ID matches to scene monuments. An absent or malformed ID produces a nonzero exit code. The modern GeoJSON contains no historical join.

## What matches

The locked summary contains **183 named elements**. Of these, 81 are mapped points, 98 are closed ways and four are open ways. The Koile road is an open path. Closing it would invent a parcel. The twelve relations in the raw response lie outside this summary. A closed way represents its own ring, without any relation-level holes or adjacent members. Missing or unnamed features are no evidence for open ground in antiquity.

The default [monument registry](../src/data/monuments_406bce.js) cites 24 exact typed IDs found in this snapshot. Twenty scene centres agree with the mapped anchors after rounding both axes to the nearest centimetre. The scene uses those same inputs, so agreement measures reproducibility. It cannot confirm survey accuracy. The remaining seven monuments have no direct ID match in this comparison. We never substitute a nearby point or similar name.

| Scene monument | Approximate separation | Reason for checking the difference |
| --- | ---: | --- |
| Royal Stoa | 3.2 m | The model shifts the centre along the axis to separate the building from the Stoa of Zeus. |
| Sanctuary of Dionysus | 6.0 m | The small Archaic temple belongs north of the later shrine. The shift follows the reported separation between the two phases. |
| New Bouleuterion | 9.6 m | The model shifts the council chamber west to clear the older structure. |
| South Stoa I | 11.5 m | The surviving eastern return anchors the restored length. The mean of the mapped fragment gives another position. |

A node anchor is the published point. A way anchor is the arithmetic mean of its vertices with a repeated closing vertex counted once, following [the acquisition script](../pipeline/fetch_athens_geodata.py). A densely traced edge biases this mean. It can fall outside a concave outline. The distances above compare that anchor with the **scene centre**. The historical register may show a separate gazetteer point, so its reported offsets can differ.

## Provenance and checks

The CLI reads the paths, sizes, timestamp, count and SHA-256 digests recorded in [terrain.json](../data/history/terrain.json) for these files.

- `external_assets/gis/osm_athens_ruins.json` holds the Overpass response with tagged objects and supporting nodes.
- `external_assets/gis/osm_athens_enu.json` holds the selected names and rounded local coordinates.

The CLI is offline. It stops before writing if an input is missing or the snapshot differs from the recorded files. Neither cache nor the generated modern layer belongs in the source tree. A new download is a different snapshot and requires a provenance review.

For local use, [ruin-comparison.mjs](../tools/ruin-comparison.mjs) exports `loadModernRuins()` for the verified snapshot. The pure `modernRuins(original, summary)` accepts the two already parsed objects. It checks their consistency, while verification of the original bytes belongs to the loader. Both return records with the following fields.

| Fields | Meaning |
| --- | --- |
| `id`, `osmType`, `source` | Typed ID, raw kind and direct link to the current OSM record. The live map may have changed. |
| `name`, `nativeName`, `localName` | Summary display label, Greek label falling back to the raw local label, and unmodified local label. Missing local names stay null. Fallback text can be in another language. |
| `wgs84`, `coordinates` | Anchor and all raw vertices, each stored as longitude followed by latitude. |
| `point`, `geometry` | The same anchor and vertices in scene metres, east then south. No elevation is inferred. |
| `shape`, `anchor`, `historic` | Point, line or polygon, anchor method and the source classification. The classification may come from the ruins or building tag. |
| `scope`, `snapshot`, `attribution`, `copyright`, `license`, `licenseUrl` | Modern-only warning, snapshot time and OSM credit and licence links. |

Raw way node order survives inspection. Only the GeoJSON output reverses clockwise polygon exteriors to follow [RFC 7946 §3.1.6](https://datatracker.ietf.org/doc/html/rfc7946#section-3.1.6). The tests round-trip all available coordinates and check winding, open paths, attribution, typed IDs and mismatches. Synthetic cases run even in a checkout without the optional cache.

## Credit

**© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**. The map data and the generated modern comparison database are available under the [Open Data Commons Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain the attribution and licence notice with the modern layer. The repository’s software licence does not replace the data licence.
