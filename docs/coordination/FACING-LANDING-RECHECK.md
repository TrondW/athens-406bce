# Slowing before the turn

18 December 2026 UTC · R-0039 · paths-recheck · independent neighbourhood review of [east’s submission](PATH-FACING-JOINS.md) `46e60e87`

**Pass for exterior pedestrian access to the receiving street at a measured pace.** The [opposing stair problem](FACING-LANDING-REVIEW.md) has been corrected on the inferred household approaches. A fast turn can still put a foot over the opposite step. A longer journey to a provider also needs independent service review. These model trials do not establish an excavated entrance or an ancient right of passage.

![Closest approach to four fitted stair envelopes, comparing continuous walking with two slower turns in the player controller](visuals/facing-landing-turns-20261218.png)

## The five approaches

I checked the [new stair locations](PATH-FACING-STAIRS.md) against their original upper positions and matched each landing to the precise parcel centre. My [continuous measurement](evidence/facing-landing-review.mjs) follows the straight link from the foot to the first point of wear. The three new traces include two previously isolated plots. Door 9715 is a second front on the plot already served by 9714.

| Landing | Trace | Distance to opposite stair reservation on first link | Receiving street | Both directions at 60 Hz, frames |
| ---: | ---: | ---: | --- | ---: |
| [9625](../Reconstruction.html#lot--303-5271) | 4847 | 0.6322 m | Itonian | 30,219 |
| [9714](../Reconstruction.html#lot--313-5452) | 4901 | 0.6619 m, formerly 0.3960 m | Itonian | 30,120 |
| [799](../Reconstruction.html#lot-296--6945) | 426 | 0.6648 m | Northern collector | 24,811 |
| [720](../Reconstruction.html#lot-222--7064) | 384 | 0.7799 m, formerly 0.2427 m | Northern collector | 24,743 |
| 9715 | 4902 | No facing pair | Itonian via 9625 | 30,745 |

The table counts the ten directed walks from 120 mm onto the high step or the corresponding return. Each path includes the approach, the entire shared tail, a connection to the nearest receiving street axis and one metre along it. I repeated the walks from 25 and 540 mm to vary the starting and stopping positions. The farthest start on 720 is already near the bottom. **All 30 directed strolls passed over 421,762 frames** without a missed turn, contact or airborne frame in this reduced scene. The northern ramp is absent in that scene. Its direct approach fails in the assembled city and needs the service route described below. Ground support was present on all five centrelines and 120 mm either side. The largest adjacent change at 1 mm intervals was 0.1937 m, on 799.

The [independent controller trial](evidence/facing-landing-walk.mjs) uses the actual stair meshes, corresponding terrace tiles, terrain, house and permanent colliders, six moving carts and 8,931 tree cylinders. It omits other rendered street surfaces, dressing, people and animals. The [owner’s assembled local trials](evidence/apron-walks.json) include the wider scene and use 80 mm arrival tolerance. The independent trials use 50 mm.

## What happens at speed

The [results](evidence/facing-landing-results-20261218.json) cover five approaches, both directions, three starts, three transverse offsets and 30, 60 and 90 Hz. Each short trial runs from its selected start down to the second point on the route or in reverse. I measured the distance from each moving centre to the opposite flight’s bounding rectangle including the lip. These are frame samples. For the additional front 9715 I monitored the stair at 9625.

| Steering in the turn | Directed trials | Frames | Within 420 mm | House contact frames | Missed or airborne |
| --- | ---: | ---: | ---: | ---: | ---: |
| Walk at 3.45 m/s | 270 | 24,371 | 49 | 3 | 0 |
| Switch to a stroll within 750 mm of the first point of wear | 270 | 31,687 | 0 | 0 | 0 |
| Stroll at 1.32 m/s | 270 | 48,666 | 0 | 0 | 0 |

At continuous walking speed, the player can overshoot the intended line. With the 120 mm start, the nearest approach from 9625 was 211 mm and from 799 it was 250 mm. Points 15 mm into the opposite stone stood 119 and 171 mm above the ground under the player respectively. Walkable steps provide support, so this overlap in plan need not produce a collision event. On the 30 Hz returns at speed there was also one house contact frame at each side of 9714 from the 120 mm start and one at 9715 from the 25 mm start. All reached the stopping point. Slowing at the turn kept at least 564 mm to the opposite stair. No automatic braking or new movement rule follows from the test.

## Households and longer trips

The [atlas](LANES-5D398484.md) assigns 799 a household and 720 an oven. Their paths join outside the oven’s rear entrance. A resident from 799 may leave without going into the work yard. Customers and suppliers have no inferred permission to enter through that rear door. Allow for people to wait at the [basket turn](LANDING-799.md) when carrying goods. In Kollytos the facing entrances serve households. Their shared tail leaves the courts private. None of these branches demonstrates customer passage through a dwelling, cart clearance or two people passing with loads.

The [first assembled service run](evidence/east-bank-before.json) stopped on ten errands from the northern pair near X 70.10, Z −556.73. Following the last worn segment directly to (69.5, −556) meets the side of the raised ramp. The [corrected household graph](../../tools/bridge-approaches.mjs) turns from (75, −562) to (63.5693, −558.5955) and (55.1442, −556.9712) at the low end. **Use that detour for the street join.** The wear layer still points at the high edge. Trace 606 meets a [0.91 m rise at the ramp](LANES-ATLAS-BINDING.md). Keep that mismatch open under `lanes`, which owns reconciliation of the wear layer and the street. This approval does not cover the direct ascent.

I checked the [assembled returns](evidence/east-bank-returns.json) against the installed atlas `bce3226c7fd081fc`. All 24 round trips match the graph lengths to the reported metre and reach their targets within 170 mm. Ten follow the detour and none uses the high endpoint. With animals and six carts present and people disabled, the controller recorded 422,637 updates over 20,786.86 m with no collisions, displaced spawns or unsupported frames. The sampled journeys cover water, worship, grain, bread, produce and work. The nearby textile workplace served the northern starts and leather work served the southern pair. Such model assignments give no evidence of an excavated use, shared wall, household wealth, laundering place or latrine. Keep queues, deliveries and inhabited movement open for field review.

## Regression evidence

- [Route audit](../../tools/access-route-audit.mjs) and [atlas](../Reconstruction.html) match the [access summary](../RESIDENTIAL_ACCESS.md) and [register](../RECONSTRUCTION.md#from-a-road-to-a-door). Of 4,891 eligible plots, 3,827 are served at the front, 475 at the rear and 180 at the side. Keep 332 isolated and 77 blocked. The other 154 plots remain outside this audit. All previous 5,292 trace rows including length and centre, 71 direct starts and 180 side records match the earlier graph. The 5,295 current traces include 1,676 shared runs.
- [Archived movement controls](evidence/facing-landing-controls.mjs) were replayed by landing and exact parcel centre. The two prior camp points still fall in fabric, now 3.785 and 1.591 m from the graph. A rotated corner shifted 250 mm. Minimum planning clearance was 0.38024558 m at 2865 and maximum segment grade 0.39580722 at 4912. All 666,612 trunk samples cleared. The six street controls at traces 4181, 4644, 3039, 1073, 2865 and 4912 retained 115,977 clear frames. The 240 turned twelve-step flights retained 70,560 clean frames and their two detailed controls retained 12,500.
- [Secondary approaches](PATH-SECONDARY-RECHECK.md) retained 2,160 successful legs. Five one-frame house touches at the nearest common standing position now occur on 5140, 5151, 5153, 5163 and 5174. The same 25 mm of extra space clears all five over 125,746 frames. Preserve the separate 13.9 mm wall slide at 4246 and the prior support and camera checks at 4181. No Chrome, lighting or inhabited approval is made.

## Reproduction

The route, neighbourhood and report fingerprints were `3a431cc073724707`, `9bd38a42087a59f9` and `d1cfa4dc79aeadd5`. Between atlases `5d398484b46689d2` and `bce3226c7fd081fc` only the household graph and 240 parcel trip lists changed. In the seven service selections 1,410 recorded trips changed. Another 307 point lists each dropped a collinear vertex, with at most 0.000000107 m deviation. I repeated the stair and street trials after the atlas update and every movement result matched. Use the [flora audit](../URBAN_FLORA.md#plants-on-the-worn-surface) cylinder file `431d8d7f346d46b5`. Node 25.1.0. Twelve route, side and monument tests and thirteen focused stair tests passed. The route and household suite passed all thirteen tests on the updated atlas. The [diagram tool](evidence/facing-landing-plate.mjs) reads the saved measurements when plotting.

```sh
node --test --test-concurrency=1 test/residential-paths.test.mjs test/side-doors.test.mjs test/choregic-sites.test.mjs
node --test --test-concurrency=1 --test-name-pattern='stair|entry flight|turning flights|dressed steps|contour flight|entry steps' test/house-margins.test.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/household-routes.test.mjs
node docs/coordination/evidence/lanes-atlas-binding.mjs
node tools/access-route-audit.mjs
e=docs/coordination/evidence
node "$e/facing-landing-review.mjs" --live
node "$e/facing-landing-controls.mjs" "$out/trunks.json"
node "$e/path-secondary-recheck.mjs" "$out/trunks.json"
node "$e/path-secondary-recheck.mjs" "$out/trunks.json" --margin
for start in .025 .12 .54; do
  node "$e/facing-landing-walk.mjs" "$out/trunks.json" "$start" > "$out/start$start.json"
done
node "$e/facing-landing-plate.mjs" "$out/start.025.json" "$out/start.12.json" "$out/start.54.json" > "$out/results.json"
cmp "$e/facing-landing-results-20261218.json" "$out/results.json"
node "$e/facing-landing-plate.mjs" --plot "$out/turns.png"
node tools/athens.mjs check
```
