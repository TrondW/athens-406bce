# Pitch across the fitted ring at K

19 December 2026 UTC · R-0039 · services · bucket-turn for topography · desk study at 63e5d22 with concurrent work retained

A small change in pitch puts the base into the rim. At −2° and +2° the [reader’s twelve probes](../YARD-READER-DAILY-20261219.md) locate 80 and 96 affected stations. Replaying those probes reproduced the saved bytes. Testing all surfaces identifies contact at **123 and 133** stations. A base centre 450 mm above model centre grade leaves at least 65.3 mm vertical clearance over the entire curb for any orientation within 20° of upright.

![Continuous intervals in a straight translation, with alternative pivot and lateral shift](../visuals/bucket-turn-edge-20261219.png)

## What crosses what

The unmounted [model](../../../src/city/agora-quarters.js) has a 24-sided ceramic curb, three raised strips and an opaque earth cap. Its local origin for this test is the fitted well axis at grade 77.208 m. East is the model’s local +X, south +Z. Keep the [prior 160–720 mm eastward comparison](yard-reader-daily-ring.mjs), inclusive every millimetre. Apply pitch about +Z. Negative values lower the leading edge. The [generic pot](../../../src/city/household-water.js) starts with the bail along X. Rotate about either the base centre at 360 mm or the lead attachment at 726 mm, then translate the chosen pivot. With the second method the foot also moves sideways and rises. The pot carries no simulated knot, line, coil or hand.

The original test counts base vertices more than 0.010 mm below finite pottery hits, deduplicated by station. A low vertex can miss a sloping edge, or the whole ring can run under a face between vertices. The [second computation](bucket-turn-edge.mjs) tests static orientation and continuous translation for all 264 pot and bail triangles against all 372 pottery triangles. For each pair intersect the allowed translations on both face normals, edge cross-products and in-plane edge normals. Union the resulting intervals, then count the same 561 stations. It counts surface contact including tangency. Raising the base another 0.010 mm for the face test retains both ±2° counts. Compare the [recorded intervals](bucket-turn-edge.json), including 15° yaw, offsets 80 mm both ways and south 220 and 490 mm. These are geometric perturbations only. A large offset can start outside the bore.

| Initial height and orientation | Contact in mm east, rounded | Stations |
| --- | --- | ---: |
| 360 mm, −2°, base pivot | 345.81–469.00 | 123 |
| 360 mm, +2°, base pivot | 408.50–541.19 | 133 |
| 360 mm, −2°, tie pivot | 358.69–475.39 | 117 |
| 360 mm, +2°, tie pivot | 402.37–528.31 | 126 |
| 363 mm, ±2°, base pivot | None | 0 |
| 363 mm, −20° and +20°, base pivot | Two separate adverse trials | 130 and 139 |
| 385 mm, ±20°, base pivot | None | 0 |

Upright at nominal 360 mm leaves just 0.000058 mm because of floating point mesh storage. Treat this as touch for design. Setting height equal to the exact mesh peak gives 193 stations of contact. Moving 0.010 mm down gives 194 and up gives zero. The calculation rejects a vertical or lateral gap over 10⁻¹⁰ m and merges interval endpoints within 10⁻⁸ m. An independent bound uses each vertex’s radius r and height y above the foot. For tilt up to α ≤ 90°, the minimum height relative to the rotated base centre is at least y cos α − r sin α. At 20°, any heading needs just over 384.67 mm for positive clearance by this bound. The reader’s direction alone needs 384.28 mm. This reasoning extends to all triangle interiors by linear interpolation.

Keep the [chronology, siting, reach and physical stops](../WATER-RIGHTS-20261219.md). The cap remains at +186 mm with earth beneath. The trial begins above that cap. It cannot show water, drawing, line control, set-down, a route home or ownership. The possible closure of C 19:9 before summer 406 BCE still matters. No later basin or named user belongs here by inference. Independent review and live inspection remain outstanding.

~~~sh
d=docs/coordination/evidence
node "$d/yard-reader-daily-ring.mjs" | cmp - "$d/yard-reader-daily-ring.json"
node "$d/bucket-turn-edge.mjs" | cmp - "$d/bucket-turn-edge.json"
node "$d/bucket-turn-edge-plot.mjs" | rsvg-convert | cmp - docs/coordination/visuals/bucket-turn-edge-20261219.png
~~~
