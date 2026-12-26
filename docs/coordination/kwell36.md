# A 1370 and the mouth of House K’s well

21 December 2026 UTC · agora-survey · Poros contribution for construction review of agora-industrial-k-well/plan

**406 BCE decision.** Retain the fitted northeast well as a symbolic ceramic mouth. Keep the surviving tile in the separate component record below. Hold the full below-grade lining and any detailed standing curb. The fragment’s in-use position relative to the floor is unknown. This plan supersedes the ambiguous reading of the continuous model ring discussed in the [construction return](INDUSTRIAL-KL-PLAN-READER-20261218.md). No catalogue, registration or production change.

![Component and fitted plan](visuals/kwell36.png)

## Archaeological control

I checked the [original article](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=108), R. S. Young, Hesperia 20 (1951), pp. 239–243, especially p. 242, note 118, and inspected [plate 77a](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=177). PDF SHA-256 f0c7627a8deca7a6f47d4b36f3b81fd90c77450fa9bcd9ca7c9a4b30588e48f9. The figure above is an original schematic. It does not transfer photographic perspective into measurements.

* **Observed and reassembled.** Young describes pieces fallen from the curb, recovered at the bottom. The reassembled curved ceramic component A 1370 measures **0.573 m high and 0.89 m across the straight chord**. The square lifting hole appears toward the right in the published photograph. The diagram records its shape only. Hole size and offsets, wall thickness, central angle and rise of the arc remain unmeasured here. No lunar opening. A handling hole in a tile gives no evidence of lifting gear over the well.
* **Phase.** The dwelling belongs to the third quarter of the fifth century. Two late fifth-century water jars are consistent with use toward the end of that century. A functioning well in 406 is plausible. Whether the northeast space was open is less certain. Exclude the workshop conversion, filled shaft and marble debris of the early fourth century, along with the later mouth deposit. The oinochoe dated around 390 on p. 243 does not furnish the 406 house.
* **Unresolved.** One chord cannot establish a diameter without another curvature constraint. The plate supplies no registered original height or compass direction for the tile. Thus a hole placed at a selected height in the visible game curb would assert an invented relationship. The object could have risen above grade. Recovery at the bottom does not establish that it was installed there. No lining depth, water level, roof or windlass is specified.

## Fitted plan and section

Maintain the [accepted location limits](INDUSTRIAL-KL-FRESH-CRITIC.md). The model uses local east and south distances from the northwest corner of K. The fitted northeast space lies between x 4.03–8.40 and z 0–3 m. The well centre at (5.38, 1.42) transforms to (−449.05, −193.78) in the scene with 26 m survey uncertainty. The restored wall axes and openings in the drawing are model offsets. The eastern closure is conjectural. Neither the offsets nor the point are excavation coordinates.

The visual shell in [agora-quarters.js](../../src/city/agora-quarters.js) uses a 0.48 m outside radius, a 0.41 m nominal inside radius and three seams. A 120° interval at the outer radius has chord 0.8314 m, about 59 mm shorter than the recorded tile. **Do not replicate A 1370 three times, infer a shaft diameter or count the seams as a measured course.** Relative to centre ground the shell starts at −0.240 m and the lip reaches +0.360 m. The seam strips extend from −0.245 to +0.345 m, giving the whole pottery mesh 0.605 m vertical extent. None of these dimensions defines the height of A 1370. All 480 radial tests at five levels from +0.02 to +0.28 hit the continuous band. The uncut terrain and dark occlusion disk at +0.186 m conceal the missing shaft. That disk represents neither fill nor water.

The model ground is 77.204 m at centre and ranges from −116 to +116 mm relative to centre around 96 points at radius 0.48 m. Thus exposed lip height varies from about 244 to 476 mm. This is a terrain diagnostic, with no ancient vertical datum. Hold a real cutting, backing, tile joints and bearing section until the missing levels and curvature are constrained.

## Approach and runoff

[Young pp. 239–241](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=106) gives access from the west street along the north side past J. The west jamb survives at the roughly 1.50 m north opening. The other side is disturbed and the screen interpretation remains tentative. Follow the current passage from (−1.35, −1.74) east to (7.65, −1.74), then south to the wear endpoint (7.65, −0.33). The drawn arrow shows the final approach only. Continue through (7.65, 0) to (7.65, 1.42), then turn west to (6.55, 1.42). The 1.26 m square well base deliberately excludes more than the ceramic radius. Sweeping a horizontal 0.42 m radius at intervals ≤10 mm gives 105 mm minimum excess clearance against K bases and 120 mm to the well box at the end. This checks only K’s footprint. Other buildings, approach slopes, dynamic encounters, camera occlusion and occupied walking remain for field review.

Young p. 240, fig. 17c and pl. 76a describe two westward drainage apertures in the **southwest room**, separated by a supporting stone below the lintel. Preserve those in House K’s plan and reserve discharge toward the street. Do not connect them to the northeast shaft or infer a later street drain for 406. The present model still blocks 720 of 720 low rays at the southwest wall. Keep the outlet, falls and full domestic circulation open under agora-industrial-k/plan. This submission addresses the well plan alone.

## Recheck

The [probe](evidence/kwell36.mjs) invokes the returning critic’s mesh rays, checks independent plan offsets, derives the three-panel mismatch and samples grade and base clearance. [Results and eight source hashes](evidence/kwell36.json) accompany the [drawing script](evidence/kwell36.py). Ten related tests passed. An unexpected change in shell or outlet requires renewed interpretation. No Chrome or build acceptance is claimed.

```sh
node docs/coordination/evidence/kwell36.mjs | cmp - docs/coordination/evidence/kwell36.json
node --test test/industrial-location.test.mjs test/agora-quarters.test.mjs test/industrial-access.test.mjs
node tools/athens.mjs check
```
