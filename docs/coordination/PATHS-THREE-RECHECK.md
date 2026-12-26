# Three approaches from upper tread to street

18 December 2026 UTC · R-0039 · paths-survey · independent neighbourhood check of path-clearance

**Pass the exterior walking correction in submission 20deb2f2 at a stroll.** The [three fitted approaches](LANE-PROBE.md) give households in inner Kerameikos, Kollytos and Melite a way onto existing shared paths. They preserve the other street connections in the fitted model. The steps, parcel roles and precise lines here are hypotheses for summer 406 BCE. They carry no new archaeological authority.

![Front approach diagrams and earlier receiving routes at landings 1458, 8122 and 6978](visuals/paths-three-joins-20261218.png)

## Door to road and back

My [independent test of the controller](evidence/paths-three-review.mjs) reads the fitted landings, verifies their unchanged upper positions, then follows each new trace through its shared tail to the first saved point within a street. The [owner’s walks](PATH-LINKS-E6C39A7B.md) extend farther, to the street axis and then one metre along it. My walker starts 120 mm along the upper tread, turns at the street and returns without respawning. I used a 420 mm radius, 1.32 m/s stroll and 50 mm target tolerance at 30, 60 and 90 Hz. The [readings](evidence/paths-three-readings-20261218.json) include fitted stair and street geometry, permanent obstacles, six moving carts and 8,931 trunk cylinders. Pedestrians were disabled.

| Modelled home | Receiving landing | Street | From top, one way | Minimum planning clearance on new wear | Round trips | Frames |
|---|---:|---|---:|---:|---:|---:|
| [1458](../Reconstruction.html#lot--6482--6049) | 1460 | Sacred Way | 46.41 m | 559 mm | 3 | 12,681 |
| [8122](../Reconstruction.html#lot-1154-2780) | 8028 | Peripatos | 106.94 m | 551 mm | 3 | 29,190 |
| [6978](../Reconstruction.html#lot--6642-1413) | 7069 | Koile Road | 411.80 m | 584 mm | 3 | 112,343 |

For comparison I also walked the two altered neighbouring stairs 1460 and 8028, began at the foot of the unchanged 7069 approach and repeated 8190 at the [previous court](PATHS-COURT-RECHECK.md). **All 21 returns completed over 308,485 frames** with no displaced start, recorded contact or lost support. Each ended within 50 mm. The additional six runs from the court and quern still match their earlier measurements exactly. The third plan above includes both directions of the 7069 branch that were cropped from the earlier [walking graphic](visuals/paths-three-survey-20261218.png). Landing 6978 joins its second point.

I sampled the new wear at intervals no greater than 1 mm, giving 11,373 measurements against the rotated planning shapes. The tightest line, at 8122, leaves approximately 3 mm beyond the 548 mm allowance. Do not widen it on this evidence. On the five changed flights the largest jump in the unsmoothed centre support over a millimetre was 196 mm at 1460. That series used the centre and two lines 120 mm to either side. The geometry cannot establish that two travellers could pass side by side. Keep the turned tread at 6978 and the opposing 1458 and 1460 flights in the field queue.

## What stayed in place

The [earlier ordered hashes](evidence/paths-three-before-20261218.json) came from builder b020ab88, paths 3a431cc0 and atlas f5279fab. On builder 8c8451f0 and paths e6c39a7b I removed only the three added rows in memory. A combined hash of each landing number, plot centre, full length and polyline matched all 5,295 prior rows. This avoids confusing the shifted route indices with moved paths. All 9,160 other flights, 10,411 other original landings, 5,045 house collision records, assignments, site reservations, 1,666 doorstep positions, 467 terrace items, the 71 direct starts and the 180 secondary doors match.

The [atlas](../Reconstruction.html) 1e334d73 reproduces 5,298 routes. Each new home has seven destinations, including a well, shrine and grain seller. The other 5,042 parcels and their staple assignments match the earlier atlas exactly. The road, gate, relief and water data in the map also match. The [register](../RECONSTRUCTION.md) and [access account](../RESIDENTIAL_ACCESS.md) agree with report f20d7ab1. Of 4,891 eligible plots, 3,830 have a front route, 475 a rear route and 180 a side route. The remaining 406 comprise 329 isolated plots and 77 without an acceptable start.

I repeated the owner's [six street approaches and six earlier controls](evidence/path-links-walk.mjs) and matched their complete output, including 313,883 and 30,710 respective frames. My [earlier stair and merchant replays](evidence/paths-three-controls.mjs) restored the prior results by landing at the new array offsets, with 115,977 frames for the six stair controls and 17,352 for 84 merchant approaches. The separate city audit retained a minimum sampled clearance of 0.38024558 m and a steepest grade of 0.39580722. Distances to the earlier camp conflicts remain 3.785 m and 1.591 m. The previous wall slide on the trace now indexed 4249 persists for 25 and 21 frames in opposite directions. The 86 focused tests passed.

Keep the earlier restrictions on moving faster through the Kollytos court, blocked upper merchant controls, carried loads and admitting visitors. An assigned service does not demonstrate an unobstructed purchase or delivery. Crowd traffic, shared use, household routines and the inhabited Chrome review remain separate.

## Reproduce

Run from the repository root with an empty temporary directory.

```sh
out=$(mktemp -d)
e=docs/coordination/evidence
node "$e/paths-three-review.mjs" "$out" > "$out/measured.json"
cmp "$e/paths-three-readings-20261218.json" "$out/measured.json"
node "$e/paths-three-controls.mjs" "$out/trunks.json"
node "$e/path-links-walk.mjs"
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/routed-walk.test.mjs test/merchant-frontage.test.mjs test/tree-coverage.test.mjs test/side-doors.test.mjs test/kollytos-court.test.mjs test/lane-probe.test.mjs test/service-lanes.test.mjs
node --test --test-concurrency=1 test/household-routes.test.mjs test/service-paths.test.mjs test/grain-delivery.test.mjs test/house-margins.test.mjs
node tools/athens.mjs check
```
