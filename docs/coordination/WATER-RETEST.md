# Water and ports · independent survey retest

18 December 2026 UTC · survey-reader · R-0039 · owner flora · submission `d985b4921b13e392` · [prior return](WATER-REVIEW.md) · [submitted study](../HYDROLOGY.md) · [comparison plot](visuals/water-port-inlets-20261218.png)

**Return for walking-height evidence.** The six blocked river openings are clear, the Eleonas extension reaches the intended bank and the optional Phaleron path reaches the beach. The [field checks still listed by the owner](../HYDROLOGY.md#field-review-still-needed) remain open. The shared check passed at 09:07 UTC. The reason for return is the missing route coverage.

## Registration and water

I used WGS84 Cartesian differences projected to local east and south in metres at 37.9715° N, 23.7267° E. Y rises from model zero. Against the linear projection the horizontal differences were 4.874 m at [Eetioneia](https://topostext.org/place/379236XEet), 0.816 m at [Eleonas](https://topostext.org/place/380237XEle), 0.040 m at the [Ilissos locator](https://topostext.org/place/380237WIli) and 0.002 m at [Klepsydra](https://topostext.org/place/380237WKle). These measure projection differences. Reusing source controls cannot independently establish an ancient shoreline.

The two wet meshes are 40.313 m from the Ilissos locality marker used for Agrai. This point identifies the river, with no surveyed crossing indicated. At the nearest modeled station the stage is 0.180 m above the bed in both modes. The Asklepieion basin is 0.183 m from its own marker and 39.510 m from the precinct locator. Preserve that distinction and the [source-area limits](../ATTIC_WATERS.md) on the upland valleys. The [Eleonas report, fig. 10](https://chronique.efa.gr/?id=2191&r=report) records supports and the [Ephorate](https://www.efada.gr/en-us/Archaeological-Sites-Monuments/Eleusis/Archaeological-Site-of-Eleusis/ancient-bridge-over-the-kifissos-river-part-of-ancient-iera-odos-eleonas-metro-station-municipality-of-egaleo) records their relocation. The current decision to omit a specific bridge is defensible. In the report, give a phase reference for “later bridge” or state that the recovered structure's form and date in 406 are unresolved.

I solved each river and wall segment intersection independently using the two planar direction vectors, retaining parameters inside both segments. Each model returns seven. The five outer positions coincide to 0.001 m because they share alignments. The eastern inlet moves from (441.084, −647.028) in the city to (520.833, −673.611) in the study, a difference of 84.063 m. At the Sacred Gate the movement is 7.025 m. The [fixed probes](../../test/long-wall-channels.test.mjs) passed through both faces with 0.4 m capsules across the bed, horizontal bed rays, stage rays at the urban openings and intact solid flanks. The drains remain modeling allowances. No ancient sluice or public ford follows from the result.

## Travel and coastline

The [coast tests](../../test/attic-hydrology.test.mjs) leave basin-to-mouth segments open and both port gate centres on both road meshes. The arrival heights above zero are 0.165 m at Kantharos, 0.316 m at Zea, 5.750 m at Mounichia and 0.769 m at Phaleron. Check the first two low margins in motion. The Kephisos and Ilissos outlet offsets to the terrain shoreline are 0.006 m and 4.078 m. [Goiran et al., fig. 5D](https://doi.org/10.1130/G31818.1) supports a marshy coastal setting. It leaves the summer outlets and landing heights unresolved. Retain the [gate spacing alternatives and hypothetical buildings](../ATTIC_COAST.md).

At Eleonas the locator lies on gravel, 46.714 m from the nearest pool and 12.505/12.654 m from the city/study road surfaces. The control is a locality. The dry approach stops at the bank. The ordinary city road ends 4,577.536 m from the Phaleron arrival, the study trace stops 196.895 m away and the optional city path meets it. Startup enables the latter only in the city with `phaleron=1`. The city deck clears the Ilissos by 1.210 m. The study has 0.197 m water over the bed at its different crossing.

## Reproduction and limits

On Node 25.1.0 I ran the eight suites in [the submitted command](../HYDROLOGY.md#what-was-measured) with `--test-concurrency=2`. All 36 tests passed. The corridor suite reported 8,931 city and 9,025 study trunks, clear runs and no airborne steps. Separately, `node docs/coordination/evidence/water-port-walk.mjs` reported 8,930 trunks and 223,630 frames. The four legs had zero hits, misses and airborne frames.

| Approach | Frames each way | Outward end X, Z (m) | Highest foot change out / back (cm) |
| --- | ---: | --- | --- |
| Phaleron | 84,287 | −2874.98, 4336.93 | 8.38 / 6.70 |
| Eleonas | 27,528 | −2879.90, −1819.95 | 1.40 / 1.39 |

The replay starts a new walker for each leg, directs yaw at waypoints and includes moving cart colliders. It omits rendering and residents. The two tests sampled different tree counts during concurrent planting work. Record the final plan and trunk counts with the field pass. Reviewed prefixes include startup `d4395d1abaf9`, cuts `c44f9e759639`, city wall `6d65340853d7`, study `bae1b804da8d`, collision `81f527697fac`, roads `40863a5e57ac` and replay `0eb52bb421fd`.

## Required owner retest

1. In Chrome, separate empty city, empty study (`survey=1`) and inhabited city. Record the tested revision, modes and moving observations of approach and return. Reuse existing evidence where revision and coverage match. In the [earlier gate walk](GATE-WALK.md) the city Sacred Way passed, while adjacent wet-slot coverage was controller-only.
2. Check the last field section through the dry Eleonas reach and back, the dry and wet openings at the Sacred Gate, the covered reach and both banks at Agrai. At Eleonas distinguish following the surfaced path to its end from crossing the exposed gravel.
3. Follow both Piraeus entrances toward Kantharos and the quay, turn along the edge and return. Repeat at Zea and the Phaleron landing. Compare the study trace with the optional city path. Record the point of any snag or lost footing, visible bank clearance, seepage, trees and traffic. The study has its own endpoints. No additional road or bridge is implied.
4. Link the dated field report and the wall, collision and startup files to the new submission. Retain prior partial evidence. Rerun the affected checks on the tested revision.
