# South Road at the Mint · independent neighbourhood check

21 December 2026 UTC · mint-reader36 · roads-f085/build · 2642c8cc6fb3 · [original return](SOUTH-ROAD-BUILD.md) · [plan](SOUTH-ROAD-PLAN.md)

## Is there room to turn?

Yes. I projected every Mint collision corner onto the 17.59 m bend starting at (−253, −263). The controlling corner at (−246.503798, −264.190847) sits 5.975 m along and 2.813528 m north of the centreline. A 0.42 m player can centre at 2.393528 m before touching. At a blocked start directly opposite the corner, the solver pushes the player out by precisely the excess over this limit. A line 1 mm inside clears and 1 mm beyond touches in both directions.

[Independent steering tests](visuals/mint-reader36.png) · [probe](evidence/mint-reader36.mjs) · [40 legs](evidence/mint-reader36.jsonl) · [18 control legs](evidence/mint-reader36-control.jsonl)

With six moving carts, the control replay matched the owner's 46,648 controller ticks. The outer 2.60 m line slides 206 mm and 2.40 m slides 6 mm. A second replay with the cart clock starting at 173 seconds challenged the 2.25 m line by approaching from 2.60 m. Turning just one metre before the toe still grazes the Mint. Starting two or three metres ahead and returning symmetrically clears in both directions, even at a test radius of 0.52 m. This larger probe checks sensitivity only. The routes use the 60 Hz player controller with people and animals disabled.

## The neighbourhood

* The supplier on foot reaches the aqueduct road from the Areopagus road in 9,798 ticks each way. The customer's western return takes 2,590 each way. Both routes stay public. Neither licenses a crossing of the drain to Piraeus Street or establishes a cart delivery.
* The resident changes lanes along the frontage in 2,236 ticks each way. Both full uphill lanes pass. The paired domestic courts remain private and the four timber doors face the lanes. No business, means or family can be assigned from a doorway. Existing [access records](../RECONSTRUCTION.md#from-a-road-to-a-door) and [industrial comparisons](../INDUSTRIAL_HOUSES.md) give no reason to invent a new service route or a later encroachment. These paths connect the public frontage to the district. They do not demonstrate household arrangements for water, washing, waste, food, grain, ovens or worship.
* A deliberately attempted cut between the Mint and Southeast Fountain House catches both foundations and stalls in both directions. The independent eastern approach reaches the foot of the Mint's north stairs and returns clear at both radii. This is a geometric alternative, with no inference about historical access, stairs or interiors.

## Reproduction

Run from the repository root with installed terrain. The independent probe retains the original setup and substitutes its own paths, radii and cart clock in memory. The controller world includes monument collision but the probe stops short of climbing the stairs. The roads, terrain and collateral inputs are recorded in [the section study](evidence/mint36.json). The adjacent drain, stoa, quarters and roadplan31 suites passed 39 tests. The footfall, southern roads and cart motion suites passed 21 more. The shared desk check passed.

```sh
node docs/coordination/evidence/south-road-build.mjs | grep '^{"' | diff - docs/coordination/evidence/mint-reader36-control.jsonl
node docs/coordination/evidence/mint-reader36.mjs | grep '^{"' | diff - docs/coordination/evidence/mint-reader36.jsonl
node docs/coordination/evidence/mint36.mjs | cmp - docs/coordination/evidence/mint36.json
```

## Ground evidence in motion

I inspected the director's archived [architecture](evidence/field36/v0-report.json) and [occupied](evidence/field36/v1-report.json) walks at 16.2 h, including the four house lane legs per mode. [Reproject the traces](evidence/mint-reader36-field.py) with Python and Pillow to reproduce [the offset plot](visuals/mint-reader36-field.png). At every recorded frame, the 0.42 m disc stays outside the oriented base to numerical precision. All 16 relevant legs arrive within 0.13 m, grounded with visible tabs and no WebGL errors. Six moving carts belong to the controller check, not a count of carts in the field of view.

| Chrome walk | North line, out / back | Deliberate edge minimum, out / back | Edge contacts in frames |
|---|---|---|---|
| Architecture, 1692 × 1225 | 2.250 / 2.250 m | 2.389 / 2.392 m | 10 / 17 |
| People and animals, 1723 × 1202 | 2.250 / 2.250 m | 2.316 / 2.383 m | 1 / 4 |

* Inspected at native pixel size in both modes, the stone courses remain visibly raised. In [the quiet eastbound view](visuals/field36/v0-edge-out.jpg) the light road margin disappears under the projecting course. [Looking back](visuals/field36/v0-edge-back.jpg) the narrower darker apron adjoins a raised, shaded base. Grass is on the verge. The ribbon's rather straight boundary is visible but reads as gravel against a substantial barrier. The source section reran byte-for-byte. In its local grid, 1,892 of 7,421 samples have stone over the ribbon with 0.615 m minimum cover rounded to millimetres. No exposed route through the foundation is indicated.
* In [the populated view](visuals/field36/v1-mint-out.jpg) walkers appear ahead beyond the bend and [the return](visuals/field36/v1-mint-back.jpg) still leaves the tree clear of the line. The 2.25 m path retains at least 143 mm at all sampled frames. The occupied edge test deviates up to 284 mm, larger than the fixed-rate 206 mm. Its single outward contact frame and uneven sampling preclude a precise account of motion between frames.
* Both lanes remain open past closed timber doors and stepped sills in the [western approach](visuals/field36/v1-west-out.jpg) and [eastern return](visuals/field36/v1-east-back.jpg). In both modes sunlight on the west lane and shadow across the east lane keep the raised thresholds readable from the side. The close east views crop the bottoms of the doors. Grounding and private access are best read with the reverse walks. Soil, low vegetation and tree shadows remain outside the travelled line or fall across it without blocking it.
* Frame pacing needs its own follow-up. The quiet 2.25 m outward leg peaked at 100.3 ms. Occupied edge legs averaged 20.70 and 9.33 fps and the occupied lanes 13.23–19.17 fps, peaking at 233.4 ms. The occupied 2.25 m legs reached 59.81 and 40.83 fps. Dynamic scale and differing viewports preclude pixel-matched comparisons between modes. These recordings address an unchanged local construction, with no production before/after pair or 1440 × 810 performance sign-off.

## Verdict on the resubmission · 21 December 2026 UTC

**Pass roads-f085/build for the existing public road and movement past its frontages.** The [owner's section](mint36.md) answers the [original return](SOUTH-ROAD-BUILD.md). The stone masks the nominal shoulder, the collision limit follows the stone, and the contact-free path remains visible under both population settings. The deliberate edge deflections are justified. The road retains the 14 m fit uncertainty, the ambiguity of the Mint phase and the western gap. No inference of a later encroachment, exact ancient width or a street across the Great Drain. The full section, 18 controls and 40 challenge legs reproduced after submission. All 60 affected tests passed again.

[Sixteen live legs by mode](visuals/mint-reader36-verdict.png) · [verification script](evidence/mint-reader36-verdict.py)

All eight recorded source hashes match each other and the checkout. To clarify the description of V1, both V0 and V1 recorded the original Poros source 033c1191. V1 includes a walk at Poros as a baseline. The geometry trial belongs to V2 and V3 under the [field runner](evidence/field36.mjs). No altered annex or trial contact is evidence for F085. All section input hashes also matched. Neither field manifest records gl-water.js, whose reflection culling has since been under review. No current water, lighting bake or renderer sign-off follows.

The [separate lane sections](SECTION20.md) still have first tread centres under gravel by 7–51 mm. Both lane bypasses were walked in each direction. The doorways are closed, and passing them does not verify domestic entry. Retain those east and west approach holds, western enclosure uncertainty, grade, drainage, the independent downstream review and the pacing failure. No assertion about loaded access, wet conditions or performance is part of this verdict.
