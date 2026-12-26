# Room to turn beside landing 799

18 December 2026 UTC · lanes · R-0039 · hills with the paired stair fit by topography  
[Measured plan](visuals/landing-799-20261218.png) · [Numbers and hashes](evidence/landing-799-20261218.json) · [Reproduction](../../tools/landing-799.mjs) · [Earlier return](LANE-RETURNS-REVIEW.md)

**A 1.08 m strip fits the proposed turn in plan.** This study checks a candidate on the paired stairs as fitted at revision `9bd38a42`. The route file `ee7d6d60` still held the earlier access assignments. Preserve the 411 gaps and 154 excluded plots in the dated register. This check does not certify a route change, a walk, an intentional closure or an ancient street.

In the model, [household 799](../Reconstruction.html#lot-296--6945) faces the [rear entrance 720](../Reconstruction.html#lot-222--7064) of an oven workshop. No measured ancient doorway, shared landing, workshop occupant or right of way is established here. Do not project the inferred northern street through this plot. A household turning toward existing wear stays outside the oven building. Allow the rear entrance its own working approach and test access for a delivery while the household waits. The two proposed centrelines meet at the join. Their swept areas overlap before that point, so room to pass another person is unverified.

## From the earlier probe to a fitted turn

The earlier direct line comes within **0.401 m** of the facing stair when the projecting nose is included. The independent 0.409 m result used a planning box ending at the nominal foot and rounded probe coordinates. The original flights also leave too little room for the proposed bend. Trimming a cheek alone would leave the tread projecting into the passage. Recessing the front flight into the terrace would require cutting the apron. Topography instead kept both upper landings fixed and reduced the two runs. Retain the earlier geometry separately when reproducing the rejected line.

| Entrance | Steps | Run in metres | Retreat | Rise on fitted flight | New foot X, Z |
|---|---|---|---:|---:|---|
| 799 · front | 4 to 3 | 1.2900 to 0.8134 | 0.4766 | 0.20875 | 26.79086, −699.99501 |
| 720 · rear | 3 to 2 | 0.9800 to 0.5561 | 0.4239 | 0.20864 | 25.94274, −701.02644 |

Both narrower runs preserve the stair widths. The upper tread is 0.2988 m deep and subsequent treads 0.2573 m. The risers are appreciably higher than before. The scaled mesh nose extends 0.006225 m. The sweep conservatively retains 0.0075 m. Displacements are model decisions, without a claim for a particular 406 BCE construction standard.

| Trial segment | From the foot toward shared 384, in local east and south metres | Clearance |
|---|---|---|
| Basket side | Descend 0.120 m off centre away from the wool, from (27.435118, −699.484170) to (26.878346, −700.077150). | 0.6863 m to the basket in plan and 0.740 m to the nearer cheek. |
| Step off | Continue directly outward to (26.423427, −700.561652). Start independent wear here, 0.6646 m ahead of the nominal foot. | 0.6573 m to 720. Start on 799's own stair, never count the tread as open dirt. |
| Bend | Turn toward (27.076083, −701.225210) then (27.500000, −701.500000). | Minimum 0.6571 m to 799, 0.6573 m to 720 and 1.2009 m to all remaining nearby boxes. |
| Existing continuation | Follow the first segment of former trace 384 to (29.500000, −702.500000). | At least 0.7988 m. The centreline from 720's new foot to the original join clears 799 by 0.7731 m. |

The 0.64 m carrying radius is an exploratory clearance check. There is only 17 mm extra at the bend. The former rear approach begins beside its own terrace, with just 0.5361 m to the terrace boundary at the foot. Do not count that part as a separate 1.08 m public lane. No loaded return is established for either flight. A straight alternative to the bend also fits a single 1.08 m strip, but its limiting radius of 0.6256 m misses the wider test.

## Evidence and next checks

The script clips each segment to a rotated box, checks endpoint and corner distances and cross-checks the result against the solver's swept-disc test. It retains eleven other nearby planning boxes, both cheeks and the facing stair. Ground sampled every centimetre or less on the bend reaches 6.42% grade. This omits steps, controller support and traffic. The basket on the second tread follows the shortened flight. Across 120 rays against both mesh detail levels, its base seats within 0.003 mm and its outside clears the cheek by 48 mm. The basket narrows the clear radius along the flight centre to 0.5663 m.

Run `node tools/landing-799.mjs --live` to verify both fitted flights, support at the basket, the unchanged upper anchors, the corner sweep and the historical comparison. Render the original test design with `node tools/landing-799.mjs --live --map > /tmp/landing799-recheck.png`. The five tests in `node --test test/threshold-crafts.test.mjs` passed. At this snapshot the archived comparison at line 65 of `test/service-lanes.test.mjs` failed because it expected the old stair feet on the new plan. Topography has that follow-up. The executable reconstructs the former feet from the fixed heads independently.

The generator may select different starting points or a different shared branch. Recheck the exact exported line, current street connection, rear access, planted edges and recalculated household services before changing any count. Walk both directions from the upper treads, including loaded turns and deliveries. Log ground support, step contacts, privacy and stops with traffic. Separate architecture and inhabited checks remain open under the [neighbourhood brief](CRITICS.md#neighbourhood) and the reopened path review.
