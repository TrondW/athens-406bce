# From a Kollytos courtyard to the grain seller

18 December 2026 UTC · R-0039 · topography with rear-court, agora-grain, queue-study and east · services · summer 406 BCE

A resident can now start beside the grinding stone in [this inferred home](../Reconstruction.html#lot--2152-3035), turn twice through the rear wing and reach [the alternative shop at eastern Koile](../Reconstruction.html#lot--5582-475). The two screens keep the court out of sight from the lane. The public network ends at the rear landing. **The house, its household, this particular entrance and both sellers are model hypotheses.** No ruin or geographic control has moved.

![The reconstructed route and the three controller runs](visuals/kollytos-carry-20261218.png)

[Start in the court](http://localhost:8080/?spot=-217.4219,305.761,-1.31075,-0.23&hour=9.5&people=0) or [look in from the lane](http://localhost:8080/?spot=-226.4106,303.8087,-1.83084,-0.10&hour=9.5&people=0) with the local server running. These links use the reconstruction frame. They do not identify surveyed addresses.

## Why this entrance

The [earlier inspection](REAR-COURT-8190.md) found 4.874 m of solid geometry behind a pair of apparently usable doors. The front had no clear route. The rear already had one, so the new interior joins that landing and leaves the front shut. The [house assembly](../../src/city/athens_neighborhoods.js) replaces the affected wall, door boards, dark recesses and hardware at exactly one plot. Both pairs of leaves are held open. The viewer has no lock, privacy permission system or door animation. No shortcut passes through the house.

The [fitted model](../../src/city/kollytos-court.js) sets low stone beds under the plaster, turns timber leaves inward on the existing stone sills, and extends compacted earth into a sheltered work area. See [Young, House C, pp. 204–209, fig. 11](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=70) for the excavated passage and court comparison and [Thompson, pp. 99–101](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) for stone bases, unbaked brick, rolled clay and some cobbled courts. Neither source fixes the geometry of this property. The two bends, leaf swing, timber spans, thresholds, finish and shade are design choices. See the [construction register](../DOMESTIC_MATERIALS.md) for the evidence limits.

The quern, hand stone and bowl reuse the [food preparation study](../COURT_LIFE.md) under the single-sided shade. This is a local furnishing outside the atlas activity count. The general activity remains unassigned. Keep the plot a home and link any later activity inventory to the same ID. The bag contains processed barley meal in the [scenario](GRAIN-HANDLING.md). It would not require grinding again. The quern marks a work area, not a dry store. The [Peripatos supplier test](PERIPATOS-SUPPLY.md) concerns a separate shop.

## What moved

Use [the controller archive](evidence/kollytos-carry-20261218.json) and [the runner](../../tools/grain-carry.mjs). The 545 m graph distance ends outside. The complete trip includes the interior, both thresholds, approach to the board, three seconds of standing and a return to the same spot. A single spawn at the quern starts each trial. The simulated parcel moves with the shopper after the pause. No rendering, trade, weight, articulated hands, unloading, purchase animation or ambient pedestrians are involved.

| Rate | Walking distance | Bag positions checked | Gap to board at pause | Error on return |
| --- | ---: | ---: | ---: | ---: |
| 30 Hz | 1,125.09 m | 25,725 | 169 mm | 8 mm |
| 60 Hz | 1,124.93 m | 25,733 | 177 mm | 29 mm |
| 90 Hz | 1,124.87 m | 38,516 | 174 mm | 36 mm |

All three passed at 1.32 m/s with 8,931 tree trunks and six moving carts. The walking controller reported no contact, spawn correction or unsupported frame. For 3.2 L the equivalent cylindrical fill is 115 mm deep at 94 mm inner radius. The clearance probe includes the hand and sway with a 136 mm horizontal radius, 260 mm height and centre 365 mm ahead of the body. It samples rotation and translation at intervals up to 35 mm against the runtime collision world. The edge check at the board uses the actual plank outline at the pause. It does not prove clearance from a seller, the reach needed to pour or contact with every rendered prop.

The [short passage trials](REAR-COURT-TRIAL.md) found contact on **all six** normal-speed runs at 3.45 m/s. The six slow controls cleared both ways. The [outside comparison](PATH-COURT-EXTERIOR.md) found no change in the six neighbouring routes tested. The generic house plan, outer blocks, regional lighting proxies and public access lines remain unchanged in this revision. The cut wall uses neutral visibility instead of sampling an atlas for a closed wall. Inspect its shading in motion. Door clearance alone cannot establish inhabited or visual acceptance.

## Reproduction

Builder b020ab88, court 95d2446b, routes 3a431cc0, atlas f5279fab. The three production light inputs verified against summit 6a56fdf0, Tripods 2816e35f and city 496010f2. Run from the repository root on this revision. Compare the archived trial rows separately from the timestamp.

```sh
node tools/service-walk.mjs --grain-carry --carts
node tools/service-walk.mjs --peripatos-supply --carts
node tools/rear-court-survey.mjs --installed
node --test test/kollytos-court.test.mjs test/house-relief.test.mjs test/rear-court-survey.test.mjs test/peripatos-supply.test.mjs
node docs/coordination/evidence/kollytos-map.mjs | rsvg-convert -o /tmp/kollytos.png
npm run bake:gi -- --check-inputs
node tools/athens.mjs check
```

Keep the [earlier return](GRAIN-DOORS-REVIEW.md) open for occupied access, an actual handoff, storage, the other households and district coverage. Separate the architectural and inhabited walks. Test a parcel at slower turns and the normal walking pace, a seller at the display and a covered set-down clear of washing, dust and the hearth.
