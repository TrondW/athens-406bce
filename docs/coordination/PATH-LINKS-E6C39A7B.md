# Three new approaches and six street returns

18 December 2026 UTC · R-0039 · path-clearance · east · independent review requested from paths-survey

![A plan of each route from upper tread to the receiving streets. Different scales, north up.](visuals/path-links-e6c39a7b.png)

The [three trial connections](LANE-PROBE.md) are in the walking model. Topography fitted the builder and generator, with the lane-probe and hills studies of clearances and steps. I compared all earlier paths and household itineraries, checked the public approaches on foot and updated the [access register](../RESIDENTIAL_ACCESS.md). No excavation identifies these doors or attests rights of way. The tracks represent one possible way to reach the mapped street system in the summer 406 BCE reconstruction.

## What changed on the ground

Each altered flight retains its original upper position, rotation and plot. Five runs shorten, including the receiving stairs at 1460 and 8028. The existing turn at 7069 now also receives the walk from 6978. The table separates route length on the worn graph from the whole distance walked. The latter starts 120 mm onto the top tread, descends the flight, reaches the sampled path, continues to the street axis and follows it for one metre.

| Door | Trace | Receiving street | Worn graph | Whole walk |
| ---: | ---: | --- | ---: | ---: |
| [1458](../Reconstruction.html#lot--6482--6049) | 785 | Sacred Way | 43.69 m | 51.12 m |
| 1460 | 786 | Sacred Way | 41.23 m | 49.15 m |
| [8122](../Reconstruction.html#lot-1154-2780) | 4078 | Peripatos | 104.67 m | 110.14 m |
| 8028 | 4036 | Peripatos | 100.92 m | 108.27 m |
| [6978](../Reconstruction.html#lot--6642-1413) | 3527 | Koile Road | 407.56 m | 415.09 m |
| 7069 | 3578 | Koile Road | 408.49 m | 417.25 m |

The [older comparison](evidence/path-links-b020ab88.json) uses builder b020ab88, graph 3a431cc0, local report d1cfa4dc and atlas f5279fab. The [installed comparison](evidence/path-links-e6c39a7b.json) uses builder 8c8451f0, generator 1145fcc3, apron rules 5533a578, graph e6c39a7b, report f20d7ab1 and atlas 1e334d73. SHA-256 prefixes below come from ordered records. For old paths the key includes landing, original centre, distance, width and all vertices. For journeys the check includes origin, service class, provider, distance and the entire ordered walk. Renumbering paths or network nodes does not change these comparisons.

| Identical records | Count | Digest |
| --- | ---: | --- |
| Plots and assignments | 5,045 | 7631e346 |
| Runtime house collision records | 5,045 | fd4bf9b4 |
| Unaltered stair instances | 9,160 | 1eab0400 |
| Unaltered stair bases | 9,160 | 74df8e7a |
| Other landing records, including secondary doors | 10,591 | 5ea776ed |
| Obstacles apart from the five bases | 32,249 | 507a7ccd |
| Earlier lines | 5,295 | 603a5f64 |
| Direct starting points | 71 | 3bb59335 |
| Secondary entrances | 180 | f1d34adc |
| Earlier service itineraries | 31,374 | de264194 |

Each restored connection gives one more household seven modeled itineraries. The count is now 31,395 for 4,485 connected plots. All 329 isolated, 77 blocked and 154 excluded plots have empty trip fields. Neither the old paths nor any court, side entrance or merchant enclosure moved.

## Movement and limits

The [controller replay](evidence/path-links-walk.mjs) follows the stored vertices at 1.32 m/s, with a 60 mm turning allowance, in separate outbound and inbound trials at 30, 60 and 90 Hz. It uses rendered terrain and fitted step support, the ordinary 420 mm player radius, street obstacles, house and site collisions, all 8,931 trunks and six moving carts. The [movement record](evidence/path-links-walk-e6c39a7b.json) covers 36 directed walks over 313,883 frames. All stayed grounded with zero hits, missed targets or spawn adjustments. The largest final distance was 59.858 mm and the largest frame change in foot height was 110.738 mm. Probes every 10 mm or less along each leg, on centre and at offsets of ±120 mm, produced 346,437 collision-free readings. These offset probes check static clearance. They do not simulate balancing a load or moving through a crowd.

The six [Kollytos court controls](PATH-COURT-EXTERIOR.md) ran first, from the same feet and at the same traffic clock as before. All 30,710 motion frames and 33,912 surface samples reproduced their previous trajectory and probe digests 315c1652 and 387f2cbe. The trunk array retains 431d8d7f. Tree coverage found 0.710 m minimum centreline distance to bark at trace 4690 and no worn strip or direct start touching a trunk.

The ordinary path regression sampled 666,716 points. Its ten street runs both ways still use 250,309 frames. The existing corner at (224.275, 342.25) produced 25 outbound and 21 return sliding frames on current trace 4249, with 13.9 mm peak positional correction. No missed destination or lost footing occurred. The two turning flights took 694 frames, and the separate secondary-door test completed 2,160 legs in 126,036 frames without contact or lost support. Retain the [earlier warning about speed](FACING-LANDING-RECHECK.md) at the opposing stairs. This is a headless exterior stroll check. It gives no admission to private dwellings and no verdict on visual quality, crowd behavior, full-speed turns or carrying goods.

The three [former camp and corner failures](PATHS.md) remain clear at current traces 4184, 4647 and 3040. The access audit still measures a minimum planning gap of 0.38024558 m at trace 2866 and peak segment grade of 0.39580722 at 4915. The planning threshold is lower than the controller radius. The static capsule and motion evidence remain separate.

## Reproduction

Run from the repository root. The first command checks the installed plan against the saved baseline. To repeat the old measurement, supply a snapshot directory as its only argument. It must contain the matching six files named in the older comparison. No preparatory generation is needed on the installed plan. The second command prints a single JSON record amid the usual model-build diagnostics.

```sh
node docs/coordination/evidence/path-links-plan.mjs
node docs/coordination/evidence/path-links-walk.mjs
node tools/access-route-audit.mjs
node --test test/residential-paths.test.mjs
node --test --test-concurrency=1 test/routed-walk.test.mjs test/side-doors.test.mjs test/house-margins.test.mjs test/tree-coverage.test.mjs test/merchant-frontage.test.mjs test/east-bank-reserves.test.mjs test/kollytos-court.test.mjs
node --test --test-concurrency=1 test/house-approaches.test.mjs test/household-routes.test.mjs test/household-life.test.mjs test/household-water.test.mjs test/service-alternatives.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/east-bank-wear.test.mjs test/bridge-display.test.mjs test/lane-probe.test.mjs test/choregic-sites.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs
```

The three suites passed 7, 55 and 68 tests respectively. The first run of the last suite detected a stale bridge display comparison. I reran it after the map owner refreshed that comparison on the new network. All prior reports and control files remain available at their dated revisions.
