# Independent western hills location review — Koile and plateau

18 December 2026 UTC · datum-audit-reader · survey charter · R-0039 · Independent of hills-survey and all model work.

![Current Koile research and walking traces against illustrative domestic footprints](visuals/western-hills-location-reader-20261218.png)

| Native stage | Decision | Reason and retained limit |
|---|---|---|
| hills-koile-gully/locate | Return | Later Hellenistic Gate XIV is a fitted vertex and west separation from the distinct walking corridor grows to 201.38 m. |
| hills-koile-convergence/locate | Return | A geographic search only, no measured junction or live build. Current 100 m search is entirely short of the modeled road centreline. Mark both alternatives explicitly and retest. |
| hills-koile-frontages/locate | Pass | Broad two-sided frontage search only. Both illustrative room envelopes are within 100 m of the research axis, adjacent to the distinct walking road; no site-specific property tie. |
| hills-pnyx-west/locate | Pass | Classical habitation area west of the assembly. All six illustrative bays fit the 105 m search area; no transfer of numbered historical plots. |

## Source checks and independent spatial tests

[Hooton in Lalonde, Hesperia 75 (2006), fig. 1, p. 84](https://www.ascsa.edu.gr/uploads/media/hesperia/25067976.pdf#page=2) is a schematic multi-period plan. I inspected the figure and reran the regional mapping; the independent complex least-squares calculation in my [relief recheck](RELIEF-LABEL-INDEPENDENT-20261218.md) used the same recorded marks. Scale 3.118310 m/pixel versus the 3.100775 m/pixel scale bar, +3.092882° clockwise in X-east, Z-south metres, 13.424865 m fitted RMS, 37.278204 m held-out RMS. The map is suitable for broad search constraints, not doorway ties or surveyed ancient terrain. The later gate withheld residual is 53.5483988 m and Pnyx 46.7875983 m. No new independent digitization of full-resolution page marks is asserted.

[Ficuciello §2.25 pp. 99–101](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=100) describes a natural rock corridor through the valley and Long Walls, carriageway varying between about 3.5 and 8.5 m, ruts about 1.4 m apart, and branching secondary routes at a widening. It preserves uncertainty about the Themistoclean outlet. The current date target is earlier than the [Diateichisma](https://athenswesternhills.org/en/ancient-remains/), a separate early Hellenistic fortification. [ToposText Gate XIV](https://topostext.org/place/380237GDiG) is explicitly associated with that fortification, while [Koile Road](https://topostext.org/place/380237XKoi) is a locality through multiple periods. Both coordinates reproduce the project inputs. Direct opening of the Leka volume and 1943 report was unavailable through the retrieval tool in this session; I retained their documented alternative readings in [Western Athens](../WESTERN_HILLS.md) rather than asserting a new examination.

The [native gully geometry](../../data/survey/hills.json) starts (−571.1, 177.6), just 0.033 m from the later gate gazetteer coordinates. The first two vertices match `lowerRoad` to rounding; the remaining five approximate the projected page marks. The later gate's map projection lands (−601.57, 133.54) rather than the gazetteer pin. This reproduces the same phase-control problem as [roads-f038's previous independent return](KOILE-LOCATE.md): using the later structure as a fitted early vertex is different from retaining it as a diagnostic. Do not force the ancient road onto that feature.

| Gully X, Z m | Gap to walking Koile centreline (m) | Sampled model grade Y (m) |
|---|---:|---:|
| −571.1, 177.6 | 40.03 | 102.71 |
| −685.4, 188.7 | 25.33 | 88.80 |
| −801.1, 185.2 | 91.54 | 82.23 |
| −864.2, 197.4 | 112.25 | 87.05 |
| −927.0, 203.4 | 132.26 | 86.43 |
| −987.5, 225.1 | 158.82 | 74.00 |
| −1048.4, 253.0 | 201.38 | 65.25 |

The fourth vertex is 0.44 m from the walking wall; the last four points are outside it. The study wall lies substantially farther west and the research-only gate remains conjectural. This is a comparison of two alternate geometries, not evidence of a walkable opening where the lines cross. Distance to Ilissos and Eridanos reference axes at these vertices exceeds 741 m. The sampled Y values come from the modern interpreted heightfield; there is no surveyed ancient road grade.

**Required gully revision:** find an independent phase-appropriate tie to the preserved earlier road cut and a second earlier archaeological/terrain control, leave Gate XIV as a residual, refit (or downgrade to a broad explicitly earlier route search) with uncertainty, and document the actual walking research discrepancy along all seven vertices. If such evidence cannot be found, do not assign a precise phase-specific fit or move the production gate. Coordinate with roads-survey on f038, other forks and the separate circuit.

Convergence (−987.5, 225.1) reproduces the map projection of (379, 872) within 0.011 m. Ficuciello supports a widening and branching, not this coordinate or the exact number of simultaneous approaches in 406. The suggested point is 100 m radius, yet the walking trace is 158.82 m distant and the walking wall is 126.76 m away. The owner has explicitly preserved an unfitted convergence in the journal and the row has no buildFile; I found no independent point source establishing this specific branch location. **Retest:** retain the study-only search marker (do not create a simulated widening merely to match it), identify the mapped junction and independent earlier cut/source, add the 158.82 m walking departure and wall ordering to its location note, or label the current coordinate as a schematic alternative rather than a registered junction. Keep the width and phase limit separate.

## Area-only residential decisions

[Dipylon Western Hills, Classical habitation](https://athenswesternhills.org/en/2018/12/05/5th-4th-c-bc/) supports occupation of the Pnyx-west plateau and rocky slopes. Ficuciello describes Classical settlement adjacent to the Koile route; the 1849 [Burnouf survey](https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf) describes rock rooms across multiple hills and roughly 200 on the Pnyx, but cannot identify their phases in 406. [Dipylon's map analysis](https://athenswesternhills.org/en/3068-2/) identifies geographic inconsistencies preventing a georeference of Burnouf's sheet. The [Pnyx ToposText pin](https://topostext.org/place/380237BPny) identifies the multi-period place, not a parcel.

The two Koile room centres are 94.664 m and 91.611 m from the research frontage axis and 9.60/10.00 m from the walking road centreline; the farthest envelope corners are 98.662 m and 95.992 m. Both centres are inside the walking circuit; the row clearly says they are method examples and not actual registered houses. Thus the **area-only location scope passes** whilst the gully fit stays returned; do not infer a precise archaeological relationship or preserve these distances as a future construction constraint. Repeat on changes to the gully research axis or model road.

The plateau search (−791.7, 10.8) is 153.315 m westward from the modeled assembly centre and 98.93 m in sampled model height. The six footprint centres are 13.709–32.870 m from the area marker; the farthest corner 36.517 m is inside the 105 m radius. Their modeled floors span 99.234–100.694 m. No authentic parcel boundaries, household identities, density or single-phase room inventory are established. Only the area search passes; construction and on-foot reviews remain independent.

## Reproduction and hashes

The independent probe [hills-location-reader-20261218.mjs](evidence/hills-location-reader-20261218.mjs) records input SHA-256 and actual current numbers in [JSON](evidence/hills-location-reader-20261218.json). Plan distances use nearest-surface segment projections in metres; footprint envelopes test all four corners. Height values use the actual loaded terrain. The original diagnostic plan uses these observations only. It was inspected at full size and is not a Chrome capture. No model, source or production files were modified in this review.

```sh
node docs/coordination/evidence/hills-location-reader-20261218.mjs > /tmp/hills-location-reader.json
cmp docs/coordination/evidence/hills-location-reader-20261218.json /tmp/hills-location-reader.json
node --test --test-concurrency=1 test/hill-sites.test.mjs test/koile-load.test.mjs test/survey-corridors.test.mjs test/reconstruction.test.mjs
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

15/15 affected tests passed; no skips. Board and native checks ran before decisions. Approval is limited to the explicitly area-only native locate stages with no claims about contemporary complete plans, construction, walkability, cinematic quality or ancient elevations. The two returned tasks need owner revisions and independent retest. Coordination requirements read and followed; no further subagents.
