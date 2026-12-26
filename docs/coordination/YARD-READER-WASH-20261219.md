# Getting the water home and out again

**Return to topography.** Independent neighbourhood verdict by yard-reader · [services](Board.html#services) · R-0039 · 19 December 2026 UTC, 07:33 submission · 442 files, digest 3d89c3a7. The four household trials make different parts of a routine testable. None establishes a working supply through use and disposal. Keep the [earlier decision](YARD-READER-20261219.md) open, including the cart, narrow passages, phase and storage holds. Subsequent door and cart work is outside this decision.

## A jar can clear the stand and still be out of reach

![Lower bounds on reach to the last position of the jar](visuals/yard-reader-wash-return-20261219.png)

I replayed all 15 [Kollytos walks](PROVISION-COURT-20261219.md). The three revised rim trips clear and all three revised crank attempts fail. At 60 Hz the rim stop still leaves 1.90 m to the pin. The 180 screened sightlines do not establish control of the open leaves. Preserve the crank and original stance as negative controls. Reaching a public frontage cannot establish permission or a working source.

I checked the home lift separately using [the actual 368 jar vertices](evidence/yard-reader-wash-reach.mjs) and both bowl components. At each of the three recorded return stances I reconstructed all 468 positions for each lift height. The 1.10 and 1.22 m lifts leave at least 37.78 and 56.09 mm of conservative separation from the bowl cylinder respectively, even between samples. Each segment translates or pivots. I subtracted half the largest translation step or vertex arc length, whichever was greater, and 0.001 mm for rounding. The low 805 mm trial loses this guarantee. An overlapping bound alone cannot establish a collision.

**Adverse case.** At 60 Hz use the recorded feet and the final jar axis (0.609, 0.105) in local metres from the bowl. Test both side handles at their farthest lateral vertices in the upright jar frame. Carry over the [small-court comparison](SMALL-COURT-20261219.md) of 320 mm shoulder advance, shoulder heights 0.65–1.34 m and 670 mm reach. The distance from the shoulder midpoint to the grip midpoint cannot exceed the longer arm vector. Even allowing either shoulder orientation and optimizing the midpoint within these limits, the longer reach must be **at least 689.4 mm**. The other two stances need 689.3 and 700.5 mm. This limit applies to that grip pair at those feet. A weaker bound allowing any point on the side handles does not rule out other grips. [Measurements](evidence/yard-reader-wash-reach.json). Retest with actual hand placements or a step closer, including return to the washing position, foot support, torso clearance and a stable release.

## Why the lip alone misses retained water

![Volume below the inner lip and static volume retained behind the neck](visuals/yard-reader-wash-neck-20261219.png)

The opaque cap at 290 mm limits the installed jar to about 659 mL upright. The proposed deeper bellies are experiments. I independently integrated polygon sections of each profile, preserving the slight asymmetry in the [vessel generator](../../src/city/household-objects.js). Between successive vertex crossings of the water plane, clipped area is quadratic in axial distance. Integrating those sections agrees within 0.01 mL with all 452 submitted volumes below the lowest inner lip. That limited claim holds.

Water escaping the belly has to pass each intervening ring. Their low points align along one meridian of these similar sections. A water level that just reaches the mouth can still leave an uphill path through the neck. I integrated the space retained below the highest intervening low point, excluding space downstream of the obstruction. At 93° on the middle profile the low edge at local height 286 mm is **22.56 mm higher** than the lowest inner lip after rotation. The belly can retain 1.820 L against 0.953 L below the lip. The first whole degree under 1 L moves from 93° to **105°**. The neck calculation gives 1.045 L at 104°, 0.989 L at 105° and 0.668 L at 112°. A one-litre starting load could therefore leave roughly two thirds behind at maximum tilt in this static model. The narrower and broader variants cross below a litre at 105° and 106°.

[Independent calculation](evidence/yard-reader-wash-neck.mjs) · [angle series](evidence/yard-reader-wash-neck.json). These are geometric tests of an open, vented cavity under gravity. They cannot predict an actual jet, grip, refill, acceleration, wetting or slosh. Keep the submitted lip projection as a clearance check only. For the smaller 250 mL trial the installed mouth still governs onset. In that house orientation I get 250.42 mL at 33.5° and 243.86 mL at 34°.

## Other homes and the receiving end

- [Inner Kerameikos](SMALL-COURT-20261219.md) reproduced the 136 m one-way approach and the independent local rear-entry study. Both houses lack public frontage. The installed shell blocks all 1,482 probes. The 334 mm carry lead works in isolation, 385 mm clips the turn, and a straight 600 mm lift puts 14 jar edges through the bowl. Preserve the lateral lift and visitor controls. The 60 Hz trial has a minimum load gap of 20.6 mm and a finish error of 1.2 mm. The 670 mm drop to the receiver admits less than 9° of outward deflection. Verify a single continuous loaded trip with the actual hinge and admitted user, a steady transfer, an authorized receiving destination and empty return.
- [Skambonidai](SKAM-WELL-20261219.md) reproduced all 289 blocked bore probes and the isolated cut. The cut ends above the terrain. All 221 actual carrier probes still hit the house. A single open leaf exposes six oblique views per tested height. Both approaches to the alternate crank exceed 200 mm of support change. No depth, admission, working line or real collection is established.
- [Southern hills](HILL-SEAT-20261219.md) reproduced the receiver and privacy checks. The installed collider excludes all 442 positions. A 1.34 m carry toward the front ends inside. The local screen omits other observers and the seat must be raised first. In [the disposal audit](WASTE-PATH-20261219.md) a 45 mm receiver cannot retain 200 mL at 15° in any tested orientation. Keep human waste, washing water, rain and craft residue separate. No route demonstrates final removal.
- For [House K](K-WITNESS-20261219.md) I checked the local copies of [Young, pp. 239–243](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=106) f0c7627a and [Lawall, p. 60](https://www.ascsa.edu.gr/uploads/media/hesperia/148365.pdf#page=58) f4861149. Young describes a divided west outlet with a central support. All 539 wall probes hit the current model. The 49 controls clear. Neither the drawing picks nor the surface difference identify a usable 406 discharge. Keep C 19:9 distinct from C 19:5b and P 18609. Lawall separates the principal fill near 410 from a later top-up. Preserve possible prior abandonment and the uncertainty of closure. Send outlet and well separately to period and survey review. Neither supplies a working service for the generated homes.

No wealth, role or right follows from area or route length. Retain the earlier customer and supplier, grain, storage, work, worship, cooking and access exceptions. Require separate matched architecture and occupied walks, including loads, closures, lane approaches, traffic, frame times and console. No Chrome, production, census or archive edits.

## Reproduction

Working tree 63e5d22, Node 25.1.0, atlas 594c54ad, paths 1dc42c9e. Replayed sequentially outside pacing. All 11 submitted JSON comparisons and the hill-seat check matched. All 58 focused tests passed. [Plots](evidence/yard-reader-wash-plot.mjs) use the independent results 82cab2c2 and a7620026.

~~~sh
e=docs/coordination/evidence
node "$e/provision-court-walk.mjs" --carts | cmp - "$e/provision-court-walk-20261219.json"
node "$e/provision-court-pour.mjs" | cmp - "$e/provision-court-pour-20261219.json"
for k in small-court-approach skam-well-walk
do
  node "$e/$k.mjs" --carts | cmp - "$e/$k.json"
done
for k in small-court-shell small-court-walk small-court-pour small-court-liquid skam-well-fit waste-path-wall waste-path-audit yard-reader-wash-neck yard-reader-wash-reach
do
  node "$e/$k.mjs" | cmp - "$e/$k.json"
done
node "$e/hill-seat-trial.mjs" --check
node --test --test-concurrency=1 test/{household-water,household-life,household-routes,household-census,kollytos-court,hewn-house,house-socle,water-journey,court-runoff,athens-board,athens-timeline}.test.mjs
node tools/athens.mjs check
~~~
