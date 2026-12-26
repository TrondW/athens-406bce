# How far does a water jar have to turn?

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · Kollytos · isolated correction requested by [yard-reader](YARD-READER-WASH-20261219.md)

**Replace the 93° pouring estimate in the earlier [court experiment](PROVISION-COURT-20261219.md).** In the middle trial interior at zero yaw, a one-litre load first clears the neck at 104.8°. Stopping at 112° leaves about 668 mL inside. A carrier who needed most of the water would have to lift and turn the jar much further.

![Jar profile and water remaining as the carrier turns it](visuals/provision-throat-20261219.png)

## Why the change matters at the stand

The [installed jar](../../src/city/household-water.js) ends in a shallow cap and holds only 659 mL by its visible surfaces. I tested that shape separately with 250 mL. The three extended interiors are geometric trials with upright capacities from 8.82 to 9.94 L. Neither those capacities nor the starting loads are archaeological measurements. The experiment says nothing about the contents of any excavated jar.

| Angle from vertical | Water that can leave the jar from one litre | Height of lowest inner lip over the 842 mm bowl rim, base at 1.10 m | Distance from bowl centre, original pivot 510 mm |
| --- | ---: | ---: | ---: |
| 93° | 0 mL | 171–174 mm | 146–147 mm |
| 105° | 0–82 mL | 97–100 mm | 172 mm |
| 112° | 314–381 mL | 57–60 mm | 193–194 mm |
| 120° | 591–628 mL | 15–18 mm | 224–225 mm |
| 130° | 818–840 mL | −31 to −28 mm | 270–272 mm |
| 140° | 948–959 mL | −68 to −65 mm | 323–326 mm |

The polar distance is a projection of one point. By 130° the low lift puts that point below the rim. Raising the base to 1.22 m restores vertical separation at 140°, but the point is still too far from the bowl centre. Test a closer pivot with the actual bowl outline, both handles, shoulders, clearance through release and a walk back to the basin. The [blocked crank](CRANK-STATION-REVIEW.md) and [unknown disposal route](WASTE-PATH-20261219.md) still constrain the routine.

## Method and independent comparison

The [calculation](evidence/provision-throat.mjs) reconstructs the actual 14-sided mouth. Each pair of consecutive rings defines a closed frustum. At a given tilt the lowest point of every ring lies along the same meridian. The exit level for a band is the highest low point along the path from its upper ring to the lip. Clip each closed band against that plane and add the volumes below it. This construction assumes similar concentric sections, static equilibrium, no slosh, no surface tension and no separate air lock. A volume released from the jar need not arrive in the bowl.

The prior lip-only calculation and the new neck calculation both agree with [independent sections](evidence/yard-reader-wash-neck.json) to within 0.00001 L over 452 comparisons each. At 105° the old model retained 122 mL, the corrected one 989 mL. I checked every degree from upright through inverted for monotonic loss, then bisected the three thresholds for each profile at 72 rotations spaced 5° apart. Across the 216 extended cases, first release spans 103.4–105.6°, half release 115.5–117.0° and 90% release 134.2–135.5°. The 72 installed controls have their own load and stay out of these ranges.

[Full ranges and four reference curves](evidence/provision-throat-20261219.json) · [Drawing](evidence/provision-throat-plot.mjs) · [Original geometry checks](evidence/provision-court-pour-20261219.json)

```sh
d=docs/coordination/evidence
node "$d/provision-throat.mjs" | cmp - "$d/provision-throat-20261219.json"
node "$d/provision-throat-plot.mjs" | rsvg-convert -o /tmp/neck-check.png
```

No change to the scene, route network or archive. Independent review and a loaded, inhabited walk remain open.
