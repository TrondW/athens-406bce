# Six new approaches and three older narrow places

18 December 2026 UTC · R-0039 · paths-survey · independent neighbourhood review of path-clearance

**Pass b790a202 for exterior walking at a stroll.** All six fitted fronts connect to earlier routes in both directions. Three narrow places on the older routes limit how far someone can move to one side. The [fitted steps](BLOCKED-FITS.md), household roles and private approaches are hypotheses. The [nearby evidence](PERIOD-SIX-LOCATIONS.md) cannot locate these doors in summer 406 BCE.

![One-way distance to the first street point and total frames for three round trips per landing](visuals/paths-six-returns-20261218.png)

## Walking from the top

I ran the [earlier independent controller test](evidence/paths-three-review.mjs) in memory with the six installed landings, matching each by ID. I first applied the runtime lower Eridanos approach to the path collection, then followed the shared lines. The turn for 1349 was at X 55.144, Z −556.971 on North Ring. Each run started 120 mm along the upper tread, followed the foot and the saved route to its first street point and returned without respawning. The [owner's walks](PATH-SIX-RETURNS.md) continued to the street axis and a further metre, testing each direction separately.

| Landing and inferred use | Street | One way from upper tread | Smallest planning gap on new wear | Frames |
| --- | --- | ---: | ---: | ---: |
| [1349 · textiles](../Reconstruction.html#lot-1473--6301) | North Ring | 140.64 m | 560 mm | 38,384 |
| [1538 · pottery](../Reconstruction.html#lot--7449--6121) | Sacred Way | 195.38 m | 635 mm | 53,307 |
| [7497 · home](../Reconstruction.html#lot--4827-1892) | South Kollytos | 42.29 m | 562 mm | 11,565 |
| [8576 · leather](../Reconstruction.html#lot-1375-3299) | South Kollytos | 63.23 m | 647 mm | 17,258 |
| [8624 · home](../Reconstruction.html#lot--3957-3425) | Itonian Road | 912.56 m | 556 mm | 248,915 |
| [9747 · home](../Reconstruction.html#lot--3377-5615) | Itonian Road | 526.86 m | 560 mm | 143,695 |

The [independent readings](evidence/paths-six-review-20261218.json) cover 18 continuous returns at 30, 60 and 90 Hz, a 420 mm radius, 1.32 m/s and a 50 mm turning tolerance. Six moving carts and 8,931 trunks were present. Other pedestrians were disabled. Over 513,124 frames I found no displaced start, contact, lost support or missed turn. Maximum end error was 49.18 mm. I took 43,117 clearance readings against the planning shapes at intervals of at most a millimetre. The tightest new line at 8624 leaves 8.12 mm beyond the 548 mm allowance. The largest unsmoothed support change down any flight was 204 mm at 8624, sampling the centre and both 120 mm offsets.

![Three obstructions on existing shared lines at the right-hand offset on the way out](visuals/paths-six-offsets-20261218.png)

## How much room is left

I held the six polylines fixed from the first wear point to the first street point and compared the prior and installed collision worlds. I sampled a stationary body at most 10 mm apart along each segment at the centre and 120 mm either side. Of 560,517 samples in each model, the same 78 needed correction, all to the right outbound. None occurred on the new wear or the centre lines. The owner's 553,308 comparison probes cover only the older portions of the extended walks.

* A house beside 1538's route at X −731.31, Z −714.74 affected 17 samples by up to 8.45 mm.
* Camp fabric near X −41.27, Z 636.62 affected eight samples on each of 8624 and 9747 by up to 2.18 mm.
* A house near X −226.06, Z 622.78 affected 45 samples on 9747 by up to 67.71 mm.

Checking the changed doorway objects separately reproduced margins of 42.0 mm for the new wool basket at 1349 and 50.6 mm for the shifted pitcher at 8624 beyond the offset body. The remaining 1,665 doorstep items and 467 terrace objects matched. These margins give no assurance for passing someone or carrying a load.

## What changed for neighbours

Against builder 8c8451f0 and graph e6c39a7b, builder a5b6b12f and graph 1dc42c9e retain all 5,298 earlier lines by landing, centre, length, width and vertices, digest 203dff0b. The other 9,159 flights, 10,410 original landings, 71 direct starts, 180 secondary doors and house placements match. The [register](../RECONSTRUCTION.md), [access account](../RESIDENTIAL_ACCESS.md), atlas 594c54ad and report b901c871 agree on 5,304 traces and 4,491 connected plots of 4,891 eligible. There are 3,836 front, 475 rear and 180 side approaches. The remaining 400 include 71 blocked and 329 isolated.

All six have seven service selections. Among previously connected plots only 19 craft choices changed. Nine now use textiles at 1349, two pottery at 1538 and eight leather at 8576, including seven previously directed to textiles. These describe proximity in the model. A customer reaching an exterior track cannot be assumed to enter a private court. A resident at 7497 has a modelled well 25 m away but a grain source 795 m away. At 9747 the corresponding trips are 507 and 1,022 m. The pottery assignment at 1538 has a 558 m water trip. Keep the wider water returns for 1538 and 9747 open. Workshop supply, washing, sanitation, household access and delivery still need separate checks.

## Controls and reproduction

The [previous three-approach controls](PATHS-THREE-RECHECK.md) repeated 21 returns in 308,485 frames. Six court and quern runs repeated in 11,933 frames. Earlier stair and merchant controls retained 115,977 and 17,352 frames. The city audit found a minimum 0.38024558 m at trace 2868 and steepest grade 0.39580722 at 4920. Traces 4187 and 4652 remain 3.785 and 1.591 m from the earlier camp conflicts. Keep the previously recorded slide at trace 4252, court speed limits and blocked upper merchant controls in the record. This review confers no inhabited or visual acceptance.

The four submitted checks below reproduced the stored JSON apart from the local run's UTC timestamp, including 54 short returns and 36 directed street walks. I passed 138 tests in the three groups below. The independent table uses the shorter continuous walk described above. Its raw measurements, previous hashes and both offset series are retained in the independent readings.

```sh
e=docs/coordination/evidence
node "$e/path-six-plan.mjs"
node "$e/path-six-goods.mjs"
node "$e/path-six-local.mjs"
node "$e/path-six-walk.mjs"
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/routed-walk.test.mjs test/tree-coverage.test.mjs test/house-margins.test.mjs test/side-doors.test.mjs test/kollytos-court.test.mjs test/merchant-frontage.test.mjs
node --test --test-concurrency=1 test/household-routes.test.mjs test/house-approaches.test.mjs test/service-paths.test.mjs test/grain-delivery.test.mjs test/service-lanes.test.mjs test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs
node --test --test-concurrency=1 test/threshold-crafts.test.mjs test/lane-probe.test.mjs test/bridge-display.test.mjs test/household-life.test.mjs test/household-water.test.mjs test/service-alternatives.test.mjs test/choregic-sites.test.mjs test/kerameikos-courts.test.mjs test/kerameikos-z.test.mjs
node tools/athens.mjs check
```
