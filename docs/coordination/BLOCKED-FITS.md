# Six alternatives to blocked household fronts

18 December 2026 UTC · R-0039 · lanes support by east for hills · independent neighbourhood review by lane-reader-new

**Isolated trial C.** The [approved graph](PATH-LINKS-E6C39A7B.md) still serves 4,485 plots. Six further approaches passed a local walking test. They remain hypotheses for procedural infill. No excavation establishes a passage, workshop, stair, ownership or right of access at these coordinates. No live model, atlas, lighting file or solver export changed in the study.

![Six model plans showing the original stair footprint, shorter flight and proposed turn to existing wear.](visuals/blocked-fits-20261218.png)

## How six plots qualified

I checked 94 front and 50 rear entries on the 77 plots with every front blocked. I tested leaving the upper endpoint and bearing in place, moving down at most one stair tier and shortening the going. I kept the original clear width or reduced it to 1.72 m. The search looked for a free approach at least 0.548 m from each obstacle, with an existing lane vertex within 12 m of the old foot. One additional corner could turn around a stair cheek or obstruction. These limits favour modest corrections. A failed search gives no reason to declare permanent enclosure.

Each proposed 1.08 m path starts beyond the final step and has two segments. The approach from the final step to the first wear point excludes only the stair it leaves. All other obstructions apply there, and the worn line must also clear that same flight. I sampled grades at most 10 mm apart and enforced the wall, civic, river and drain exclusions. No segment crosses an earlier line on its way to the selected junction. The former full stair footprints protect waiting and turning space from rerouting.

| Door and fitted use | Receiving door, vertex from zero | Steps before → after | Going / rise | New wear | Least radial clearance | Peak grade |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1349 textiles | 1125, 64 | 6 → 4 | 248 / 191 mm | 3.48 m | 0.560 m | 12.6% |
| 1538 pottery | 1446, 1 | 12 → 9 | 276 / 209 mm | 5.36 m | 0.635 m | 13.8% |
| 7497 home | 7494, 10 | 9 → 6 | 291 / 216 mm | 9.15 m | 0.562 m | 5.8% |
| 8576 leather | 8500, 2 | 9 → 6 | 310 / 215 mm | 6.26 m | 0.647 m | 13.6% |
| 8624 home | 10581, 2 | 12 → 9 | 291 / 216 mm | 11.30 m | 0.556 m | 18.1% |
| 9747 home | 9692, 15 | 16 → 16 | 231 / 186 mm | 7.54 m | 0.560 m | 20.3% |

The shortest going is at the turned stair, 9747. At 8624 only 8 mm spare radial clearance remains above the fitted strip rule. The two 216 mm rises merit close inspection during a field walk. No guard, stall or real residence was shifted to repair a test. Widths, pitches and access rights have no historical measurement here.

## Why two variants failed

[A and B readings](evidence/blocked-fits-20261218.json) preserve the rejected starts and first airborne positions. In A the horizontal strip fit all six sites but 23 of 54 returns lost support at 7497, 8576 or 8624. The support sampler dropped as much as 1.768 m at short worn tread edges. In B deeper treads and a revised line at the leather workshop cleared all but one return. The +120 mm approach at 8624 lost support for 14 frames at 90 Hz. C lengthens its step run from 2.528 to 2.670 m and moves the first turn. Collision thresholds and movement code are identical across trials.

C cleared **54 of 54** local returns at 1.32 m/s. I started 120 mm onto each upper tread, followed the centre and ±120 mm offsets down to the foot, then walked to the joining point and past one receiving vertex before returning. At 30, 60 and 90 Hz, 75,388 updates covered 1,647.33 m with six moving carts, planted trunks, fitted walkable surfaces and street obstacles. No hits, lost support, stopped walks or spawn shifts occurred. Maximum deviation was 31.7 mm or less. Millimetre tread scans found maximum adjacent support change of 208.5 mm or less. No crowds or carried goods were included. Wider service trips, speed changes, street approaches and the bridge turn on 1125 require separate checks.

## Candidate and prior commitments

A full generation in scratch space keeps all **5,298** earlier lines by landing, exact centre, vertices, width and distance. All 71 direct entries and 180 side doors match. The candidate has 5,304 traces and serves 4,491 plots, leaving 71 blocked and 329 isolated. None of the 154 excluded plots enters the count. The 8,931 tree colliders retain digest 431d8d7f and have no worn-strip, centreline or direct contacts. The independent reviewer reports 42 new household choices and **19 earlier craft journeys switching provider** when the workshops become reachable. Previous walkable lines therefore cannot certify unchanged destinations. Check those reassignments before considering adoption.

The [replay](evidence/blocked-fits.mjs) and [record](evidence/blocked-fits-20261218.json) retain the isolated source additions, patch, thresholds, trial variants and all C returns. The approved inputs were builder 8c8451f0, approaches 5533a578, generator 1145fcc3, routes e6c39a7b and atlas 1e334d73. Cart motion was 50960933 before and after the final walk. The patch writes the candidate in memory as a5b6b12f and 8fa290b4. Two separate scratch generations matched module 1dc42c9e and report b901c871. The service rig reads the on-disk signature e6c39a7b for its metadata. The module actually imported through the hook is 1dc42c9e. No replacement atlas is required for a local approach test.

## Reproduce in isolation

Run from the repository root on the stated inputs. The first command generates the two files and a patch inside a new temporary directory. Use the printed candidate graph path for the subsequent command. The preload verifies its digest before testing the candidate stair and route pair.

```sh
node docs/coordination/evidence/blocked-fits.mjs
export EAST_TRIAL=/path/printed/by/the/first/command/residential-paths.mjs
node --import=./docs/coordination/evidence/blocked-fits.mjs tools/lane-probe.mjs --walk --carts
node --import=./docs/coordination/evidence/blocked-fits.mjs --test --test-concurrency=1 test/routed-walk.test.mjs test/residential-paths.test.mjs test/house-margins.test.mjs test/tree-coverage.test.mjs test/house-approaches.test.mjs
unset EAST_TRIAL
```

All 57 tests passed, including the earlier routed walks and 667,092 clearance samples. The archived [previous control evidence](PATH-LINKS-E6C39A7B.md) continues to describe the approved model. Any decision to fit the alternative must reconcile a new service atlas, side and court controls, planting, lighting and access approvals on the same revision.
