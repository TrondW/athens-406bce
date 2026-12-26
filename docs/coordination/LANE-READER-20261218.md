# Three household routes and one tight turn

18 December 2026 UTC · independent neighbourhood critic lane-reader-new · R-0039 · submission 54222209

**Return for the unresolved blocks and missing household checks.** The [three new connections](LANES-E6C39A7B.md) work on foot. Keep all five fitted stairs. Of the 4,891 audited plots, 406 still lack routes. No evidence in this test establishes real addresses, ancient rights of passage, or the placement of a herm in 406 BCE. The [street evidence](../ROAD_EVIDENCE.md), [domestic evidence](LIFE.md) and [excavation register](../RECONSTRUCTION.md) take priority over the generated network.

![Distances from three homes and the earlier wide-load collision compared with two alternative lines](visuals/lane-reader-20261218.png)

The chart records the earlier steering 12c1b9c8. The [revised run on 4db025d7](evidence/peripatos-returns-20261218.json) cleared all 30 journeys at the chosen start times. The separate steering review must still consider different cart arrivals. Neither version changed the road or the location of a building.

## What a resident can reach

I used builder 8c8451f0, route e6c39a7b, atlas 1e334d73 and [register dada28ab](evidence/lanes-e6c39a7b.json). I reproduced the [45 installed walks](evidence/lane-walk-e6c39a7b.json) at 1458, 1460, 6978, 8028 and 8122 in 39,047 updates. The earlier facing stairs passed their 30 controls in 13,345 updates with carts. Each journey below continues beyond those local turns.

The [household trial](evidence/lane-reader-walk-20261218.json) starts 12 cm inside the upper tread, approaches the street, turns at the exterior landing of the assigned provider and comes home. The reverse trials start outside the provider. They run the walking controller at 60 Hz with six moving carts, animals, 8,931 trunks, built obstacles, terrain and stair supports. The arrival tolerance is 80 mm. People are off. A clean trip requires a turn, return, continuous support, no displacement at spawn and no collision. The 0.50 m radius simulates width only.

All 21 ordinary trips at 0.42 m radius passed in both directions. These cover 18 distinct pairs because the nearest food choice repeats either bread or produce. Eight of nine wider returns for water, grain and bread passed on 12c1b9c8. All finished. The earlier run covered 13.22 km on foot and 6.20 km at the wider radius in 883,394 updates.

| Model home | Neighbours by centre distance | Interpretation and next check |
|---|---|---|
| [1458, inner Kerameikos](../Reconstruction.html#lot--6482--6049) | A home and leather work at 16 m, pottery and another leather plot at 17 m | A 31 m walk reaches a different pottery plot. Check who may enter its work area and whether clay, fuel and water can arrive without obstructing the two private thresholds. |
| [6978, Melite and Koile](../Reconstruction.html#lot--6642-1413) | Three homes at 15–22 m and textiles at 16 m | The assigned textile work is 19 m away on foot. The [well](../Reconstruction.html#lot--7304-2325) is 473 m away and lacks a public frontage flag. Verify access, water handling and washing space. A 909 m produce trip calls for checking alternatives before relying on it. |
| [8122, Kollytos](../Reconstruction.html#lot-1154-2780) | Four homes at 14–21 m | The nearer produce stop at 175 m gives the household a food route. The 597 m bread assignment still needs a supplier check. Leave the residential turn clear of storage and queues. |

The grain, bread and produce destinations have public frontage flags. The three assigned workplaces and two worship destinations lack them. Front landings alone leave admission uncertain. Trace a customer and a supplier through the relevant frontage, document shared wall and doorway conditions, and identify washing and sanitation arrangements or mark them unknown. Do not infer income from floor area, permit passage through a private court, or identify a resident's occupation from proximity. The trials end outside. They establish neither interior use nor inhabited visual quality.

## Why the bread trial differed

On the trip from [8740](../Reconstruction.html#lot-1109-3654) to 8122 and back, the wider controller touched the pedestal near (−71.965, 166.808) for 25 frames. This happens well beyond the new turn at 8122. The [street furniture](../../src/living/crowds.js) places a herm at (−72, 168) with scale 1.65. Its [collision radius](../../src/core/collision_world.js) is 0.693 m.

I isolated points 47–49 of service group 5. The [local trials](evidence/lane-reader-herm-20261218.json) ran both radii at 30, 60 and 90 Hz with carts. At atlas point 48 (−75, 165), the wider traveller cleared the herm by 149 mm but met an ox cart farther along the street in the 30 Hz run. The earlier 1.12 m offset at (−75.242962, 166.093330) left just 45 mm at ordinary width. Wider trips touched the base for 8, 23 and 36 frames respectively. Easing this turn alone to 0.90 m at (−75.195237, 165.878568) left at least 172 mm on the local trials. All six local and two full diagnostic trips cleared. This was a steering experiment, with independent approval assigned elsewhere.

## Ground and remaining access

The atlas bends agree with the actual wear geometry on the 11 changed or neighbouring traces in the trial and on eastern trace 606. At 55,016 centre samples spaced at most 2 cm apart, the weakest soil stamp was 102/255. All 220,064 grass and trunk reservation probes passed, sampling 1 mm inside each margin and allowing the additional 0.62 m for trees. This tests the texture and exclusion functions. Check the visible surface, overhangs and player view in motion before scene acceptance.

The register reproduced 3,830 front, 475 rear and 180 side assignments. I matched every outstanding plot to its atlas record and missing service routes. Deduplicating 356 memberships across 187 pockets leaves 329 isolated lots. Another 77 blocked lots occupy 63 cells. These 406 have 519 unsuccessful fronts. Keep 154 exclusions separate.

1. Begin at the edges of pockets 248, 301 and 343, with 16, 15 and 12 plots. At [5913](../Reconstruction.html#lot--8993--478) in 248 the apparent 18.33 m connection to strip 2979 crosses [another house](../Reconstruction.html#lot--9057--618). Reject the straight cut. Check perimeter routes and retaining walls.
2. Inspect fronts 5570 and 7583 at the shorter potential joins to strips 2882 and 3794. Correct blocked starts before extending any path. Record a legitimate entry or a reason to keep a plot inaccessible, including shared or rear access limits.
3. Replay the short approaches, adjacent earlier stairs and full service trips under traffic after any change. Include occupied conditions, service handling and domestic privacy. Confirm the separate steering decision before relying on wider deliveries.

## Repeat the measurements

The [walking script](evidence/lane-reader-walk-20261218.mjs) loads the setup from the current service walker in memory. It records input hashes. The [herm script](evidence/lane-reader-herm-20261218.mjs) retains the old steering point for comparison. The [plot](evidence/lane-reader-plot-20261218.mjs) uses the archived controls. Run from the repository root and keep new output distinct from earlier results.

```sh
node tools/lane-register.mjs
node tools/lane-replay.mjs --verify
node tools/lane-probe.mjs --installed --walk --carts --out=/tmp/lanes-reader-current.json
node tools/service-walk.mjs --aprons --carts
node docs/coordination/evidence/lane-reader-walk-20261218.mjs --carts > /tmp/lanes-reader-walk-current.json
node docs/coordination/evidence/lane-reader-herm-20261218.mjs --carts > /tmp/lanes-reader-herm-current.json
node docs/coordination/evidence/lane-reader-plot-20261218.mjs | rsvg-convert -o /tmp/lanes-reader-current.png
node --test test/lane-register.test.mjs test/lane-probe.test.mjs test/service-lanes.test.mjs test/bridge-display.test.mjs test/residential-paths.test.mjs test/service-paths.test.mjs test/service-alternatives.test.mjs
```
