# Relief and monument coordinate audit

**P0 relief · datum with contour, grade and locality · 18 December 2026 · submitted for survey review**

This is an audit of the evidence and the current model, not a certification of ancient elevations or an instruction to relocate buildings. No geometry or source control was changed. The measured assets and placements are from the shared working tree, including concurrent uncommitted work. The JSON includes input fingerprints to distinguish this snapshot from any later revision.

## Evidence and reproduction

- [Terrain provenance and native-grid replay](RELIEF-SOURCES.md), by contour: modern Copernicus radar-derived surface, source date, licence, EPSG:3855 vertical reference and resolution, processing and biases, raw versus reshaped grids, independent Python replay of 2,101,250 samples and all 12 probes, and missing ancient survey/scan control.
- [All terrain interventions](RELIEF-EDITS.md), by grade: resampling, authored profiles, loader changes, terrain mesh replacements, cliffs, roads, structures and the lighting earth proxy. Independent reload reproduced the recorded values.
- [Published locality ties](RELIEF-TIES.md), by locality: 17 original pages, source identity and coordinate checks, interpretation of marks, nominal footprints, known and missing controls. Fourteen of the 31 registry entries lack a separate gazetteer tie in this set.
- [Machine-readable observations](evidence/relief-audit.json), [reproduction tool](../../tools/relief-audit.mjs), [projection and registration tests](../../test/relief-audit.test.mjs), and the [measurement plate](visuals/relief-controls.png).

From the repository root, run:

```sh
node --test test/relief-audit.test.mjs
node tools/relief-audit.mjs --built > /tmp/athens-relief-audit.json
```

The tool constructs the production monument groups using the loaded terrain and samples both the heightfield and final core triangles. External texture and GLTF loads are replaced with empty objects; these probes measure group origins, not rasterized silhouettes, surviving corners, foliage, collisions or playable access. The offline build needs the local terrain cache. The lightweight mode omits `--built` and needs no cached terrain. All geometry is left unchanged.

## Horizontal frame and control limitations

The project origin is 37.9715° N, 23.7267° E, nominal elevation zero. X east, Z south and Y up in metres. Independently transform the WGS84 coordinates through geocentric ECEF to the tangent plane at the origin, rather than repeating the project's local linear projection. The 17 monument ties differ from that plane by at most 0.0292 m; this is a computational comparison, not accuracy of the source. The published coastal controls are much farther from the origin (the Eetioneia projection difference is 4.87 m). Keep the projection convention explicit when importing distant shoreline observations. A lat/lon round trip confirms the transform's internal reversibility only.

The plan fits are similarity transforms with no use of held-out marks during fitting. Their errors combine plan interpretation, locality semantics and registration; precision of the numerical fit cannot establish archaeological survey accuracy.

| Plan | Fitted RMS, m | Held-out RMS, m |
|---|---:|---:|
| Shear 1984, Agora ca. 400 BCE | 2.10 | 5.53 |
| Gadbery 1992, end of fifth century | 1.60 | 5.15 |
| Western hills comparison | 13.42 | 37.28 |

The western comparison is useful for broad orientation. Pnyx and the later gate XIV differ by 46.79 and 53.55 m respectively in the held-out marks. Do not treat this as a construction survey or force the wall to match a desired circuit length. See [Agora registration](../../tools/map-registration.mjs) and [western comparison](../../tools/western-hills.mjs).

## Built position, source locality, and ground

31/31 production groups were identified. 30/31 group origins match their registered horizontal placement to within 1 mm; all bearings match the registry to numerical precision. The exception is the Asklepieion, whose built western hall origin is intentionally displaced from the registered precinct position. Its association with the sanctuary is uncertain. Registry (-31.46, 71.28) to published point is 40.76 m, western hall (-46.97478, 74.27794) to that point is 55.87 m, and hall to registry is 15.80 m. The 41 m drift guard pertains to the registry. No independent hall corner has been measured.

All 17 locality-centre offsets fit their existing drift guards. This demonstrates absence of unexplained drift since the tie table was defined; guards are not source accuracies. Four centres exceed 20 m (Asklepieion, unfinished Olympieion, Theatre of Dionysus, South Stoa I). Sources refer to different archaeological localities and footprints. The South Stoa and Olympieion published coordinates lie within their nominal model rectangles. The Altar of the Twelve Gods published point lies 10.38 m outside its nominal rectangle despite meeting the 17 m centre guard. Obtain equivalent ancient feature corners and registered plans before altering placements. All specific original coordinates, URLs, registry positions, bearings, mesh Y and heightfield Y are retained in the JSON, including sites without ties.

## Vertical frame and adjacent networks

The modern DSM is the observational input. Derived gridded terrain, edited surfaces, triangulation, terrace supports, cliff dressing and building offsets are reconstruction layers. None is an observed ancient level. In particular, the largest loader change, -40.396 m at X -23.4375 Z 65.625, is a blend between authored surfaces below the Asklepieion. It is not a measured excavation depth. Its modelled hall origin is at Y 109.87, and sampled core Y 109.42. A dated archaeological section and common benchmark are required. Inspect visible transitions and walkable grades before acceptance of the scene.

The city must reconcile [walls](../FORTIFICATION_SURVEY.md), [watercourses and harbour](../ATTIC_WATERS.md), [hydrology](../HYDROLOGY.md), [roads](../ROAD_EVIDENCE.md) and the [terrain register](../../data/history/terrain.json) in the same geographic frame. Their individual plan/source work remains under separate owners. No shared surveyed ancient vertical benchmark or ingested LiDAR point cloud is established in this audit. Do not interpret modern sea-level adjustment as an ancient vertical datum.

The independent Agora review found a specific conflict between the current South Road grade and Thompson 1968 p. 46: west/east road intersections sample 62.058/68.083 m, compared to the South Stoa platform at 68.146 m. The resulting model differences are approximately -6.09/-0.06 m, versus the cited approximately +1/+4 m above the stylobate at construction. These refer to dated archaeological context rather than a demand to simply raise the road. Pinax is recording the independent return and requests grade reconciliation with civic and terrain owners. Earlier South Road horizontal approval must remain scoped to horizontal registration.

## Required follow-up and review boundary

1. **Topography and civic/roads owners:** reconcile the south slope, western hall, Peripatos and South Road with dated sections, surviving levels and a shared benchmark; document alternatives and access transitions. Preserve horizontal survey decisions unless new evidence affects them.
2. **Topography:** obtain survey-grade points/sections and explicit licence/CRS for missing control at monument corners, walls, water and gates; establish an ancient-to-modern vertical relationship where evidence permits. Retain conjectural designation otherwise. See contour and locality's missing-control inventories.
3. **Lighting:** compare the actual post-loader and refined terrain, river banks and seams to the bake's proxy earth geometry. Retest contact and adjacent light fields before accepting rendering changes.
4. **Independent survey critic:** reproduce provenance, locality checks, model transforms and residuals, verify evidence links and current fingerprints, inspect omissions in the local interventions and return if contradictory claims or unsupported survey precision remain. Acceptance of the audit does not accept scenery, vertical restoration, roads, buildings or realism. Their own gates remain outstanding.

## Coordination record

Directive R-0039 was received by datum, contour, grade, locality, pinax and road-critic. All five collaborators separately acknowledged and resumed on the restored Athena checkout. Prior cloud reports were recovered with verified archive and file digests; contour subsequently updated the source report following a live replay. Locality's report and grade's report were unchanged from recovered evidence. The session list outside this thread was unavailable through the desktop tool. This report records only verified responses. The task journal, source milestone and combined visual timeline provide durable shared handoff; the independent critic owns the next verdict.
