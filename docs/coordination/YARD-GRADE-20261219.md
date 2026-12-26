# House C • What actually covers the clay?

19 December 2026 UTC · yard-grade for topography · [services](Board.html#services) · R-0039 · summer 406 BCE · [neighbourhood](CRITICS.md#neighbourhood), [survey](CRITICS.md#survey) and [construction](CRITICS.md#construction) reviews outstanding

**The C6 and C7 door sills clear the ground. The floors beyond them do not.** The C4 opening fares worse. On the [private stepped corner](COURT-TURN-20261219.md), 535 mm of terrain covers the middle of its sill. The C5 turn reaches 719 mm of cover on the central path. The terrain geometry, the logical ground and the controller's foot level are three separate checks.

![Indexed tile sections through C5 to C8](visuals/yard-grade-before-20261219.png)

## Diagnosis

The [probe](evidence/yard-grade-probe.mjs) loads the unchanged game terrain and the in-memory court-turn corner facb4b00 over industrial-houses b0fcaebb. It builds the entire indexed core, divides it with terrainTiles and shoots vertical rays against the actual triangles. Each ray compares the highest upward surface with terrainSurface and industrialSurface. A subset repeats against Three's full tile objects. The expanded replay agrees with both samplers within 0.01 mm across 241,159 samples per run, including 218 full-tile checks. The coarse cell pitch is 4.6875 m. The existing tapered cut modifies vertex heights without removing triangles under C. The finer inset in house-terraces serves the Areopagus elsewhere. The basin has a central cutout. There is no evidence here of a material mask suppressing the ground under House C. Roof and private walls can conceal these intersections from a street observer. This is a geometry section, with no claim about visible pixels in a live view.

Numbers below are metres relative to C's model court at Y 74.550254. Local X,Z start at C's NW corner, world X −474.5, Z −205, yaw −0.49 rad. Terrain uses [the modern conditioned surface](../TERRAIN_EVIDENCE.md). The game datum has no surveyed ancient tie.

| Local X, Z | Clay, tile or stone | Indexed ground | DEM | Foot query |
| --- | ---: | ---: | ---: | ---: |
| C5 turn 15.09, 3.30 | −0.350 | +0.369 | +0.583 | +0.595 |
| C4 sill 15.09, 1.86 | −0.272 | +0.263 | +0.442 | +0.454 |
| C6 sill 12.43, 6.21 | +0.078 | −0.170 | +0.345 | +0.357 |
| C6 14, 6.30 | 0 | +0.280 | +0.656 | +0.668 |
| C7 sill 12.43, 9 | +0.078 | −0.045 | +0.602 | +0.614 |
| C7 14, 9 | 0 | +0.366 | +0.904 | +0.916 |
| C8 14, 12 | +0.240 | +0.485 | +1.172 | +1.184 |

The room samples use a 25 mm grid approximately 250 mm inside wall axes. Downward rays take the top of clay, sill or tile and the lowest corresponding clay or stone underside. The gap between lower pan and floor above cannot be tested by this top comparison. The probe separately traces both tile inverts. Positive cover means actual terrain above the top. Negative cover can be expected where the bed intersects soil. In C8, 1,026 of 35,778 samples instead have terrain **below even the underside**, up to 99.6 mm. The model may need bedding there. No wider fill is assumed. On the exterior, soil stands above the +0.410 stone-to-brick transition by 415 mm at C5 Z 3.30 and 721 mm at C8 Z 12.52.

The pedestrian sampler from buildAthensCrowds receives only the fitted buildings. C's clay lacks a walk flag. Its cached foot sampler starts from heightAt here, while D has an explicit passage exception. All twelve stations still hit the reserved envelope using a 0.42 m radius and 1.72 m height. A resident carrying water from C2 into C6 remains hypothetical. A door gap cannot establish a source, washing room, working drain or permission to enter. Preserve [Young's first-period controls](HOUSE-SEQUENCE-20261219.md), the [C3 and C9 discrepancy](NIGHT-INDUSTRIAL-ROOMS-20261219.md), [competing orientations](NIGHT-INDUSTRIAL-20261219.md), [B/C gap](HOUSEC-TRIAL-20261218.md) and [two obstructed outlets](HELIUM-HOUSEC-DRAIN-20261218.md).

Reproduce the diagnosis with Node 25 and the [plotter](evidence/yard-grade-plot.py) with Pillow and macOS Arial. Choose a fresh PNG path.

```sh
node docs/coordination/evidence/yard-grade-probe.mjs > /tmp/yard-before.json
python3 docs/coordination/evidence/yard-grade-plot.py /tmp/yard-before.json /tmp/yard-before.png
```

## Private relief under C4 and C5

![Matched trial over the same four sections](visuals/yard-grade-after-20261219.png)

**Keep this as a section test.** The [private loader](evidence/yard-grade-loader.mjs) uses the same trial corner for both runs. It inserts the [terrain change](evidence/yard-grade-inset.mjs) only in the second Node process. The experiment tests whether the floor can meet soil without a trench outside the walls. The assumed −350 mm clay, equal C4 and C5 levels, door restoration and intermediate steps are court-turn hypotheses. Nothing establishes an excavation of this depth in 406.

Six 4.6875 m cells receive 64 subdivisions per axis. Starting from the original triangle heights, lower only points more than 108 mm inside all four axes enclosing the two rooms. The longest fine triangle edge is 103.58 mm. This keeps the change within the axes. Leave 40 mm of clay above soil where the ground had been higher. Existing lower ground stays in place. Preserve the Areopagus inset, tile pairing and horizon lower bound. Both terrain queries interpolate the new triangles. The underlying heightfield, fitted datums, building meshes, collision flags and street geometry remain untouched by this second trial.

**A first attempt exposed the C6 toe by 40 mm.** Its poros top reaches into the corner at X 16.294216, Z 4.714076, Y −0.350. The industrial masonry test caught the exposure. The revised profile retains soil up to −0.347 within 200 mm of the wall axes, still lowering only inside the 108 mm boundary. The upper stone at that projection now has 3.0 mm of cover. The check includes all 784 poros vertices and subdivisions through the top and bevel at the corner, 64,583 samples in all. This millimetre tolerance is fragile. It does not demonstrate ancient bedding or structural capacity.

| Test | Prior terrain | Private cut |
| --- | ---: | ---: |
| C4 samples under soil | 13,844 / 21,503 | 0 |
| C5 samples under soil | 19,672 / 22,124 | 0 |
| Terrain gaps below the C4 and C5 bed | 0 | 0 |
| Centre route under soil | 1,381 / 1,830 | 0 |
| Highest soil relative to the floor across a 680 mm band | +833 mm | −40 mm |
| Highest soil relative to the floor at four offsets 218.5–245 mm inside wall axes | +1,131 mm | −1.4 mm |

The turn follows (11.70, 6.25) to (11.70, 3.30), (15.09, 3.30) and (15.09, 0.50). Both 40 mm lateral offsets also clear the terrain. The 680 mm band covers the 600 mm test width plus both shifts at 20 mm spacing, 19,635 points including overlapping turns. It tests the ground alone. The 17,770 probes close to the walls use steps up to 5 mm along the edges. The margin of 1.4 mm there warrants a close grazing view. The controller still reads +0.595 m above datum over the −0.350 m C5 floor at the turn. The player remains blocked. No loaded carry, standing room for another person or navigable interior follows.

### Adverse controls

- At 29,813 samples on and beyond the perimeter, the C/D axis, the unresolved B/C gap, D's side of the oblique wall, both C6 channels, the inferred lane and mapped road centres and edges, the largest difference from the previous triangles is under 0.004 mm. The closed C12, C1 and D1 stairs still return in 272, 176 and 176 frames each way at 60 Hz. D's open return at Z −1.91 takes 410 each way.
- The rectangular D passage exception reaches beyond its angled boundary. Of 1,605 rectangle probes, 342 lie south of the continued C north axis. **105 of those changed** by more than 0.01 mm, up to 807 mm at (16.9025, −1.03), inside C's blocked return. Every changed probe collides. Keep this overlap as a control if a separate interior sampler is proposed. No physical passage on that side is inferred.
- C6, C7 and C8 still have 10,336, 10,132 and 26,182 buried samples respectively. The lower and upper pan mouths are 1.320 m and 0.936 m below soil. The valley wear line at matching Z is 2.059 m and 1.630 m above the respective inverts. The [additional fabric replay](evidence/fabric-reader-retest.mjs) retains the upper crossing at X 13.32799, the lower run entirely covered, 216 clear local masonry and floor rays and 810 bedding contacts. A wall opening is insufficient for discharge.
- Lowering 5,134 fine vertices by up to 1.160 m implies substantial retaining work. Exterior earth still rises into the earthen superstructure, including at the corner. Independent construction and survey review should resolve that exposure, bearing, party walls, registration and early levels together before adopting any profile. Do not extend this cut through C6 or across either lane.
- The trial adds 24,897 vertices and 49,140 triangles to the core. Frame cost, occlusion, far shadows, lighting, seam visibility and worker transfer have no live validation. There was no change to a game file, survey, census, atlas, bake, browser session or verdict. Yard-reader should challenge the blocked starts and turning envelope. Require separate architecture and inhabited walks if geometry and access are later agreed.

### Reproduce both sides

Run the two diagnosis commands above first. The private test process verifies the input hashes. The probe takes its own loader, so use the preload option only on separate tests.

```sh
node docs/coordination/evidence/yard-grade-probe.mjs --grade > /tmp/yard-cut.json
python3 docs/coordination/evidence/yard-grade-plot.py /tmp/yard-before.json /tmp/yard-after.png /tmp/yard-cut.json
node --import ./docs/coordination/evidence/yard-grade-loader.mjs --test --test-concurrency=1 test/industrial-*.test.mjs test/agora-quarters.test.mjs test/attica-ground.test.mjs test/ground-dressing.test.mjs test/gl-horizon.test.mjs test/gl-terrain-ranges.test.mjs
node --import ./docs/coordination/evidence/yard-grade-loader.mjs docs/coordination/evidence/fabric-reader-retest.mjs
node --test --test-concurrency=1 test/industrial-*.test.mjs test/agora-quarters.test.mjs test/attica-ground.test.mjs test/ground-dressing.test.mjs test/gl-horizon.test.mjs test/gl-terrain-ranges.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/reconstruct.mjs check
node tools/athens.mjs check
git diff --check
```

33 private and 52 installed checks passed with Node 25.1.0. The register and journal checks passed. SHA-256 prefixes for the source on disk are terrain mesh 6622230a13f61401, soil sampler 3b932953ed6e26fe, industrial callback 24b9fa363d675602, terraces 6ae7f8c8a85c273a, horizon d9b67a814ff28330 and terrain grid 7a2c4490a326a17b. Complete input digests print in both JSON runs. Probe 6843b79b57050d94, loader efda164d590f2790, inset 112448c103e304dc, plotter 0684cf568a1e78c8. The two JSON digests begin 3ecbe81548931ed8 and 34a2535d5eed9ea3.
