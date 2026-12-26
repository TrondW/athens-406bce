# A returning ox cart on the lower Peripatos

21 December 2026 · Services · Isolated trial F · Trip 149

The [1.48 m Marble Workers trial](evidence/cartF42-safe148.jsonl) recorded 19 contact frames with cart 3 starting at (207.202, 187.703). Here the existing walk follows the outside of the public Peripatos between (209, 182.5) and (205.5, 188.4). The cart is 0.8 m on the other side of the road axis. On the bend its forward box extends 3.60 m ahead of the axle and sweeps across the walk. Neither the width of the straight nor a static cart at the apex describes this conflict.

The [pose diagnostic](evidence/cartF42-ring.json) samples the [engine cart path](../../src/living/cart-motion.js) every centimetre in both directions with the [actual oriented box](../../src/living/living_traffic.js). Forward travel leaves at least 611 mm from the observed walker centre, excluding contact with its 420 mm radius. Return travel admits a side touch near station 690.78 m at direction (+0.825, −0.565). The inferred orientation comes from the recorded position and cart geometry. The full queue recorded no yaw telemetry.

## Available space and route authority

Across the critical bend a normal section every 50 mm gives about 1.016 m of remaining nominal road at its tightest, before controller drift and oblique shoulder geometry. The [same-side trial](evidence/cartF42-arc.mjs) stays on the existing outer walk between (215, 161) and (177, 182). It requires the intermediate bends in order, allows travel in reverse, keeps the existing approach and exit, and leaves all earlier exits and landings untouched. This is longitudinal travel on the same public road. No transverse crossing, branch, loading permission, new link, private entry or ancient traffic rule is implied. No alternate crossing is authorized here.

[Real movement](evidence/cartF42-arc-test.jsonl) was recorded on three isolated round trips with moving carts, the usual endpoint, contact and support checks and no clock reset between them. All three classifications were clear in this short sequence, including the unchanged control. That alone would miss the conflict. For each walker frame on the bend, compare every relevant sampled pose regardless of time, and reconstruct the outside edge with the [road builder's](../../src/city/athens_roads.js) 2.6 m subdivision, bend normals and half widths. Exclude the buried skirt. The [measurements](evidence/cartF42-ring.json) are discrete minima, with no guarantee between samples.

| Outside offset | Minimum centre to edge | Minimum centre to cart | Implication |
|---|---:|---:|---|
| 1.12 m | 1,029 mm | 0 mm | Walker enters swept area |
| 1.70 m | 442 mm | 443 mm | About 22 mm reserve on foot |
| 1.74 m | 401 mm | 487 mm | Walker overruns edge by 19 mm |

**Only 1.70 m warrants a continuous foot trial.** A 500 mm carrier on that line falls short at both limits. Loaded travel needs separate evidence of yielding or a passing place. No cart timing, braking, schedule, road, support or collision rules changed. The hour, frame rate, variable controller drift, visual fit and inhabited motion require live checks. No production installation or approval.

## Reproduction

Use guide(arc(points, pedestrianLine(points)), 1.48) for the combined isolated candidate, in that order. The [arc test](evidence/cartF42-arc.test.mjs) finds only trip 149 changes across the 150 endpoints. Run from the repository root.

```sh
d=docs/coordination/evidence
node --test "$d/cartF42-arc.test.mjs"
node "$d/cartF42-arc-test.mjs" | diff - "$d/cartF42-arc-test.jsonl"
node "$d/cartF42-ring.mjs" | diff - "$d/cartF42-ring.json"
```
