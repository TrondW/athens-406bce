# The turn between two Inner Kerameikos houses

19 December 2026 UTC · services · pottery-turn for topography · independent review requested from provision-reader

**Two independent failures.** A centered approach cleared the house corner on every local trial and all six complete well trips. Four of six complete grain trips still lost support at a kerb. Accounting for two omitted upper bevel triangles in an isolated experiment cleared all six centered grain trips. Both remedies remain experimental. No changes to the census, scene, wear, terrain, maps, doors, household assignments or published routes.

![The centered controller line and a road section through the grain approach](visuals/pottery-turn-trial-20261219.png)

## Where the walker goes

The atlas labels [1722](../Reconstruction.html#lot--7055--4985) as leather. The worker handle carries no evidence for pottery here. Routes from this front landing go 358 m toward [well 2247](../Reconstruction.html#lot--4119--6095) and 315 m toward [grain 1683](../Reconstruction.html#lot--4764--6065). Both destinations have a public frontage flag. These are procedural choices under [LIFE-01 and LIFE-02](LIFE.md). The measurements concern travel between exterior points of wear. They establish neither water rights nor a successful purchase, supply, or household return with a real vessel. The [street evidence](../ROAD_EVIDENCE.md) and [access register](../RECONSTRUCTION.md#from-a-road-to-a-door) distinguish inferred paths and surveyed streets. This comparison does not date the kerb, prove a lane existed or open a private court.

The [original trajectories](evidence/pottery-turn-diag.json) reproduce census start rows 446729 and 479149 including 14,798 and 13,233 elapsed ticks respectively. The harness recreates six carts in their initial state for each circuit. It does not replay all previous traffic or infer a safe phase from a contact-free run. At 60 Hz both controls hit the house on four **outbound** frames, first at (−617.377301, −501.119481). Their returns pass by approximately 9 mm. The northeast corner of the turn is bounded on the southeast side by the front corner of [6153](../Reconstruction.html#lot--6153--4931) at (−617.039184, −500.870328) and on the northwest by the rear wall of [6238](../Reconstruction.html#lot--6238--5057). Both are labeled home. The first impact is 0.420 m from the first corner, exactly the collision radius.

![Matched plan showing the original walker and the separate drop](visuals/pottery-turn-diag-20261219.png)

## A steering trial in the existing lane

The straight segment between (−617.52, −501.015) and (−617.25, −501.25) leaves just 4.8 mm at the closest sample, using 1,001 positions along each segment. Steering changes aim within 0.17 m of a target. The actual turn cuts inside this small margin. Between unchanged points (−619, −498.25) and (−613.75, −504.5), replace thirteen interior targets in the replay only with (−618.65, −498.54), (−617.55, −501.13), (−617.31, −501.49). These follow the open strip between the two faces, then bend past the projecting corner. The sampled straight margin increases to 115 mm.

[Controller trials](evidence/pottery-turn-runs.json) use 30, 60 and 90 Hz, both starting directions and three inputs. The controller walks at 3.45 m/s, strolls at 1.32 m/s or slows in the last metre of each leg as in the census. Each local run includes both legs, from (−627.25, −490) to (−610.25, −508) and back or the reverse. The wider capsule is a clearance proxy. A 15 mm spare margin warrants a loaded field check.

| Local radius | Original clear | Centered clear | Smallest centered frame margin |
| --- | ---: | ---: | ---: |
| 0.42 m | 5/18 | 18/18 | 115 mm |
| 0.52 m | 0/18 | 18/18 | 15 mm |

Complete 60 Hz trials retain the ordinary 0.42 m radius. Each includes a turn at the destination and the full return. All centered trips reach both ends with zero contact or airborne frames. The original support rule remains 200 mm maximum per tick.

| Centered trial | Census input | Stroll | Walk |
| --- | ---: | ---: | ---: |
| Well | 2/2 | 2/2 | 2/2 |
| Grain | 0/2 | 0/2 | 2/2 |
| Grain with isolated bevel support | 2/2 | 2/2 | 2/2 |

## Why the grain return still fails

At (−487.407637, −594.092234) on the Panathenaic Way the original return loses 210.648 mm in tick 6764. This measures the instantaneous support signal. The controller smooths its feet over several frames. A [direct ray test](evidence/pottery-turn-section.json) hits kerb triangle 516 at 57.540874 m. The [walking sampler](../../src/living/crowds.js) rejects it and triangle 517 because their squared vertical normal components are 0.589449 and 0.589568, below 0.6084. The center then samples the road at 57.348074 m. The foot allowance lifts that to 57.351508 m. The [road mesh](../../src/city/athens_roads.js) includes a chamfer of 75 mm rise over approximately 90 mm run.

Across 25 parallel sections centered up to 3 m either side, every 0.6 m transect at 2 mm intervals has a largest center jump of 218–239 mm. The maximum change per section with kerb and gutter triangles restored by ray measurement is 63–75 mm. Faster steps can skip the low samples. The two fast successes leave the underlying problem open.

The [causal control](evidence/pottery-turn-bevel.json) permits only those two previously measured triangles in the in-memory sampler. On the original approach this preserves four bad house trials out of six. On the centered approach six of six grain trips clear. The largest remaining support change is 190.052 mm at the **opposite** kerb edge near (−487.07, −594.42). Face indices are diagnostic only. Roads and walking owners should test a geometry-based upper bevel rule, both edges, nearby junctions, cart wheel support and the field view before considering adoption. Preserve vertical sides and the general slope guard.

## Reproduction and limits

Use Node 25.1.0 in the Athens checkout with the local terrain and the original manifest and two rows in `out/reconstruction/provision-1dc42c9e-20261219T064553958Z/`. The [walk script](evidence/pottery-turn-walk.mjs) uses the service-walk harness in memory. It reads the existing census and compares all 25 input hashes. The [cross-section script](evidence/pottery-turn-section.mjs) checks the road mesh independently. For the recorded results only, run the [checks](evidence/pottery-turn-check.mjs) directly. The [plots](evidence/pottery-turn-plot.mjs) use the stored traces.

```sh
d=docs/coordination/evidence
node "$d/pottery-turn-check.mjs"
node "$d/pottery-turn-walk.mjs" --carts --diagnose > /tmp/pottery-turn-diag.json
node "$d/pottery-turn-section.mjs" > /tmp/pottery-turn-section.json
node "$d/pottery-turn-walk.mjs" --carts > /tmp/pottery-turn-runs.json
node "$d/pottery-turn-walk.mjs" --carts --bevel > /tmp/pottery-turn-bevel.json
for n in diag section runs bevel
do
  cmp "/tmp/pottery-turn-$n.json" "$d/pottery-turn-$n.json"
done
node --test --test-concurrency=1 test/household-census.test.mjs test/house-approaches.test.mjs test/cart-passage.test.mjs test/residential-paths.test.mjs test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
```

All 37 affected tests passed. Paths 1dc42c9e, atlas 594c54ad, houses a5b6b12f, doors 6b46bf30, roads 40863a5e, walking sampler e6306cfa, collision 7e3b3fe5 and cart motion 50960933. No shared model edits. Independent reproduction, shifted traffic, loaded passage, matched Chrome movement in architecture and inhabited modes, shoulder clearance, use and privacy all remain open. No live render, frame budget or neighbourhood approval is claimed.
