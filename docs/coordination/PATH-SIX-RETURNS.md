# Six installed stairs and their routes to the street

18 December 2026 UTC · R-0039 · path-clearance · east · submitted for independent neighbourhood review by paths-survey

![Six installed routes at a common scale. Gold markers show contacts only when probing to one side of an older path.](visuals/path-six-1dc42c9e.png)

**All six approaches reach a street at a stroll.** The [comparison study](BLOCKED-FITS.md) found six useful alternatives among 77 plots with all fronts blocked. Topography installed variant C and rebuilt the atlas. Hills repeated the [earlier local returns](PRIOR-LANES.md), lane-reader-new measured the [changed service destinations](LANE-READER-PAIR-20261218.md) and I checked the installation. These paths represent possible access to inferred houses. No excavated address, new street or right of way follows from the result.

## What was walked

| Door | Receiving street | From top tread to 1 m along street axis |
| --- | --- | ---: |
| [1349, textiles](../Reconstruction.html#lot-1473--6301) | North Ring via the lower bridge approach | 141.64 m |
| [1538, pottery](../Reconstruction.html#lot--7449--6121) | Sacred Way | 200.12 m |
| [7497, home](../Reconstruction.html#lot--4827-1892) | South Kollytos | 44.97 m |
| [8576, leather](../Reconstruction.html#lot-1375-3299) | South Kollytos | 65.91 m |
| [8624, home](../Reconstruction.html#lot--3957-3425) | Itonian Road | 916.53 m |
| [9747, home](../Reconstruction.html#lot--3377-5615) | Itonian Road | 530.83 m |

The [local replay](evidence/path-six-local-1dc42c9e.json) used the installed builder and traces. All 54 short returns passed in 75,388 frames. Each started 120 mm into the top tread, walked down the centre or 120 mm to either side, continued beyond the receiving junction and returned to the same starting point. The [full replay](evidence/path-six-walk-1dc42c9e.json) followed the new paths to the street axis and one metre along it. Each direction was tested separately at 30, 60 and 90 Hz with a 60 mm turning tolerance. All 36 reached their targets. Across 518,097 frames there were no collisions, spawn shifts, lost support or missed turns. Maximum frame change in foot height was 107.1 mm or less. The six earlier paired walks and six court controls still match the [previous readings](PATH-LINKS-E6C39A7B.md).

These are headless controller runs at 1.32 m/s with 420 mm radius, fitted geometry, planted trunks and six moving carts. They verify ordinary exterior use. Keep the previous speed limits at opposing steps. A crowded passage, private interior, loaded walk and wide water return need different evidence.

## Where lateral space is limited

The public route to 1349 uses the corrected low bank turn. Static probes at most 10 mm apart tested each centreline and offsets of ±120 mm. All 18,519 new stair and approach samples were clear. The [before comparison](evidence/path-six-margins-e6c39a7b.json) reproduces the same 78 contacts as the new run across the remaining 553,308 older samples. I first expected no contacts at any offset. Checking the former model identified three existing narrow places. Every contact was 120 mm to one side, with none at the centre.

| Route and obstruction | Approximate east / south in metres | Samples | Largest correction |
| --- | --- | ---: | ---: |
| 1538, house | −731 / −715 | 17 | 8.45 mm |
| 8624 and 9747, shared camp fabric | −41 / 637 | 8 per walk | 2.18 mm |
| 9747, house | −226 / 623 | 45 | 67.71 mm |

The [local object comparison](evidence/path-six-goods-1dc42c9e.json) records a new wool basket on 1349 and a moved pitcher on 8624. The [earlier set](evidence/path-six-goods-e6c39a7b.json) shares 1,665 other doorstep and 467 terrace objects. Projecting all 4,560 basket and 3,072 pitcher vertices into the fitted step frame leaves at least 42.0 mm and 50.6 mm beyond the offset capsule respectively. The threshold tests also check actual support under each object.

## Stable records and service changes

The [old plan](evidence/path-six-e6c39a7b.json) used 8c8451f0, e6c39a7b, f20d7ab1 and 1e334d73. The [new plan](evidence/path-six-1dc42c9e.json) uses builder a5b6b12f, fitted turns 8fa290b4, graph 1dc42c9e, local report b901c871 and atlas 594c54ad. The generator remains 1145fcc3 and cart motion was 50960933 during verification. All 5,045 plots and house collision records, 9,159 other flights, 71 direct starts and 180 secondary entries match. The six upper locations and orientations are unchanged. The 5,298 earlier lines match by landing ID, centre, vertices, width and distance, with SHA-256 prefix 203dff0b.

The [access register](../RESIDENTIAL_ACCESS.md) now counts 4,491 connected, 329 isolated, 71 blocked and 154 excluded plots. All omissions have empty trip fields. The six additions yield 42 new selections for 31,437 total. Of the previous 31,395, exactly 31,376 retain their provider, advertised distance and ordered walk, digest fc5dfa1d. The other 19 craft destinations change to 1349 for nine customers, 1538 for two and 8576 for eight. Seven change craft type. Stop at the exterior track of 8664. The wider water attempts involving an ox cart on the 1538 trip and a house on the 9747 trip remain distinct from this acceptance request.

The three camp and corner controls are now traces 4187, 4652 and 3042. The minimum planning gap remains 0.38024558 m at 2868 and the steepest segment 0.39580722 at 4920. The 667,092-point check still finds the known 13.9 mm corner correction, now on trace 4252 with 25 and 21 sliding frames. The 2,160 secondary-door legs remained clear. The 8,931 trunks retained digest 431d8d7f.

## Reproduce

Run at the repository root on the stated revision. To repeat the old readings, pass the archived root to the plan, goods or walk checks as the sole argument. It must contain the original six inputs listed in the old plan. The walk check loads earlier branches and collision surfaces to recheck inherited margins. The original probe study remains in the evidence chain. The installed short replay uses the normal installed mode and changes only the probe list and search extent.

```sh
e=docs/coordination/evidence
node "$e/path-six-plan.mjs"
node "$e/path-six-goods.mjs"
node "$e/path-six-local.mjs"
node "$e/path-six-walk.mjs"
node tools/access-route-audit.mjs
node --test test/residential-paths.test.mjs
node --test --test-concurrency=1 test/routed-walk.test.mjs test/side-doors.test.mjs test/house-margins.test.mjs test/tree-coverage.test.mjs test/merchant-frontage.test.mjs test/east-bank-reserves.test.mjs test/kollytos-court.test.mjs test/house-approaches.test.mjs test/household-routes.test.mjs test/household-life.test.mjs test/household-water.test.mjs test/service-alternatives.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/east-bank-wear.test.mjs test/bridge-display.test.mjs test/lane-probe.test.mjs test/choregic-sites.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs test/threshold-crafts.test.mjs
```

The initial batch identified five out-of-date service and map expectations. After the corresponding owners refreshed the checks, the above suites passed 7 and 128 tests.
