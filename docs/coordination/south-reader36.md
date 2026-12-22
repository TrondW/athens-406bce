# F085 · Independent South Road field and plan comparison

21 December 2026 UTC · south-reader36 · roads-f085/review · 87fd175 working tree · review of [the accepted street build](mint-reader36.md) for a separate period verdict. No model change or new browser run.

## Evidence and limits for summer 406 BCE

I checked [Ficuciello §2.59, pp. 187–189, figs. 57–59](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=189). The late Archaic and Classical frontage supports roughly 6–7 m between civic structures and the houses and shops. North–south lanes cut the uphill strip. The earlier divergent line and late Roman domestic encroachment cannot set this width. Figure 57 is a composite restored section showing two different stoas. Figures 58 and 59 distinguish the earlier clay line from the poros aqueduct. The latter's general Classical attribution cannot by itself place its operation or later pressure fittings in 406. Neither the rough Classical surface nor junction ruts justify continuous wheel grooves.

[Shear fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3) restores the Agora around 400 BCE. South Stoa I stands north of the road, between the west enclosure and eastern fountain area. Keep that order. The [fitted route](../../src/city/district-streets.js) runs 13 m behind the stoa axis, from (−388, −284) to (−221.8, −258), with nominal 6 m width and 14 m estimated positional uncertainty. [Young p. 150](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16) distinguishes the investigated bridge crossing from the then unexcavated northern fork. Road metal, stoa orientation and drainage suggest that branch. Later evidence strengthens the street identification without fastening the western junction to a particular 406 crossing. Keep the [west gap](SOUTH-ROAD-R0039.md). Do not assign trades to specific doors, import Stoa II or infer an exact 406 Mint phase.

## Walks and discrepancies

The [replay](evidence/south-reader36.mjs) extends the independent build routes using the player capsule at radius 0.42 m with six moving carts and people and animals disabled. All [34 runs](evidence/south-reader36.jsonl) stayed grounded. The 18 controls cover both ways through the Areopagus–Aqueduct approach, western stoa return, resident link, both full lanes, the southern edge and three northern offsets. Only the deliberate 2.60 and 2.40 m northern probes touch the Mint. Its projection leaves 5.814 m at one stone. The 2.25 m line clears. Preserve that local deviation.

At each of [four houses](../../src/city/areopagus-block.js) I walked from the junction down the lane axis, turned toward the door to a 0.50 m target and retraced the route. Two identical passes per door cleared without displacement, missed turns or hits. Each closer 0.20 m target was intentionally unreachable, stopping 0.42 m from the wall. Each reverse start was displaced by 0.22 m. These are closed thresholds. [The plot](visuals/south-reader36.png) excludes these deliberate contacts.

The [independent checks](evidence/south-reader36.py) verify field and section input hashes. In the director's [architecture](evidence/field36/v0-report.json) and [occupied](evidence/field36/v1-report.json) records all 16 relevant legs arrived within 0.13 m, grounded and visible. Only the deliberate edge records show Mint contact, 27 and 5 frames respectively. At native scale the [quiet approach](visuals/field36/v0-edge-out.jpg) shows gravel meeting a raised course. The [occupied return](visuals/field36/v1-mint-back.jpg) shows a clear lane beside the projecting masonry. The [west close view](visuals/field36/v0-west-look0.jpg) shows timber, while the [east return](visuals/field36/v1-east-back.jpg) shows the shaded stair and sunlit frontage. These field records cover the lane bypasses. The four perpendicular approaches above are offline. Keep [7–51 mm buried first treads](SECTION20.md), west passage width, drainage, grade, occupancy timing and reflection changes open. No new lighting, renderer, private access, wet surface or cart delivery verdict.

## Reproduction

The seven suites passed 60 checks. Repeat the controller in the exclusive traffic slot.

```sh
e=docs/coordination/evidence
node "$e/south-reader36.mjs" | grep '^{"' | cmp - "$e/south-reader36.jsonl"
python3 "$e/south-reader36.py"
node --test --test-concurrency=1 test/{agora-drain-approaches,agora-quarters,agora-footfall,south-stoa,southern-roads,cart-motion}.test.mjs "$e/roadplan31.test.mjs"
```
