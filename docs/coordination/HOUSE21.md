# North block interior access • 19 December 2026 PT

Independent neighbourhood critic house21, production baseline 30a1684. Return the four build revisions below to agora-survey for their fitted doorways and paths. This is a geometry finding. All four exterior doors deliberately stop the player. Keep them shut. The findings concern circulation behind those doors, independent of lane traffic, planting, exterior risers, and plan review.

![Fitted partitions and clearance](visuals/house21-cut.png)

## Reproduction

Run `node docs/coordination/evidence/house21-cut.mjs` from the repo root and compare with [the dated receipt](evidence/house21-results.json), which includes input hashes. Callers can reuse the probes array in [the study](evidence/house21-cut.mjs). All locations are model metres (east, uphill) before housePoint transforms. The court target is its fitted rectangle centre.

|Build and revision|Start inside|First jamb|Disconnected room samples|
|---|---|---|---|
|NW a90daf49|1, 6.95|3.55, 6.95|(1.8, 1.8) (1.8, 9.3) (9.45, 1.8)|
|NE 372908be|21, 3.1|19.1, 4.4|(20.5, 6.6) (13, 9.5) (20.3, 9.5)|
|SW d9085e3e|1, 13.05|3.35, 13.05|(1.7, 14.9) (1.7, 21) (9.4, 21.6)|
|SE 044602a2|21, 16.2|19.6, 16.2|(20.8, 18.7) (13, 12.9) (20.5, 12.9)|

* In src/city/areopagus-block.js, lines 14–32, 79–116 and 168–195, the installed builder gives each first interior passage a 1.04 m opening before framing. Two-sided rays on the timber and plaster geometry at 1.00 and 1.50 m above floor hit at 409 mm each way. The remaining 818 mm falls 22 mm short of a diameter of 840 mm and 222 mm short of 1040 mm.
* Four-neighbour floods on horizontal triangle cuts at both levels used 20 and 10 mm grids bounded to each plot. Each court was reachable at 380 mm radius, none at 420 or 520 mm. At 400 mm the fine grid reached all courts, with coarse-grid misses in NW and SW. All twelve other points remained disconnected even at 20 mm radius. These are sampled sections excluding furniture, stone and moving bodies. A positive path provides no full-height clearance guarantee.
* Separately, tools/city-geometry.mjs prepareWorld and src/core/collision_world.js lines 216–248 resolved static capsules at street door axes, feet 65 mm above floor and height 1.8 m. At 1.50 and 0.80 m outside the wall the displacement was zero. At 0.10 m outside, the house pushed the bodies 320 and 420 mm. At 1 m inside it pushed them back 1.42 and 1.52 m. The interior study bypasses this intended enclosure.

## Summer 406 BCE limits and correction

H. A. Thompson, [Activities in the Athenian Agora, 1958](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10), Hesperia 28 (1959), pp. 99–103, pls. 16, 17, 19b, 20, 21a, 22e. Plate 16 combines phases. The plate 17 restoration is fourth century BCE. L. C. Nevett, [Gender relations in the classical Greek household](https://doi.org/10.1017/S0068245400016257), BSA 90 (1995), p. 376 fig. 7, is comparative evidence for the NE layout. Neither secures these model widths or every partition in 406. Read alongside data/archaeology/agora.json and data/survey/agora.json.

Resolve each apparently sealed room by tracing evidence for access, proposing a labelled restoration where justified or documenting a void and removing unsupported service claims. Retain NE screening and one porch support, NW disturbance uncertainty, SE porch uncertainty and the unsplit SW plot. The SW (1.7, 14.9) test makes no assumption about jar use. Exclude the later grills on pl. 22e from the summer default. Preserve fitted parcel limits. Clear the interior jambs for intended bodies and document any transfer to narrower loads. Recheck with furnished full-height routes both ways. Avoid treating a new arbitrary opening as a find.

The command `node --test --test-concurrency=1 docs/coordination/evidence/house21-cut.test.mjs test/{agora-quarters,reconstruction}.test.mjs` passed 12/12 against the dated baseline. The receipt test locks the failure for reproduction. Re-evaluate revised geometry independently. D09 still requires authorised matched live Chrome 1:1 motion, architecture and inhabited rounds, frame budgets and independent review. No production edit, capture, bake, traffic verdict or approval here.
