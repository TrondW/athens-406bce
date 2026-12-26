# Workshop porches and residential paths

19 December 2026 UTC · R-0039 · services · topography with porch-paths · for yard-reader, open

**The street strips clear the porches. The inferred footpaths cut through them.** Five local round trips finished with zero reported collisions while the player's feet travelled inside rendered stone. The largest discrepancy was 3.382 m. No scene, route, assignment, timing data or bake changed. The two original figures are measurements of the model.

[City plan and Kollytos detail](visuals/porch-paths-plan-20261219.png) · [Five walks and the proposed bend](visuals/porch-paths-section-20261219.png)

## Which routes are exposed?

The [plan script](evidence/porch-paths-plan.mjs) extracts top faces 136 and 137 from the type 8 template. In local metres the slab spans X ±5.22 and Z 4.86 to 7.24. Its top is Y 0.60. Position, yaw and scale differ per workshop. For each of the 437 instances it tests the oriented rectangle against flat-ended strips, clips line segments exactly and separately computes the minimum Euclidean gap for a 0.42 m swept disc. Road widths use the local roadWidthAt value at the closest station. The 30 road traces include district streets. The 5,304 residential paths are generated wear. Counts of porch plots below are separate tests.

| Line set | Full strip overlaps | Within 0.42 m | Centre line enters |
| --- | ---: | ---: | ---: |
| Walking streets | 0 | 0 | 0 |
| Residential wear | 166 | 143 | 120 |
| Used atlas edges | — | 142 | 119 |

The [plan receipt](evidence/porch-paths-plan.json) checks 5,045 plot IDs in atlas order and follows all seven saved tables. A key is seven times the origin index plus the zero-based table number. Of 30,555 moving assignments, 6,112 from 1,525 origins come within 0.42 m. Each origin and service counts once, including repeated destinations across tables. The combined food table overlaps the bread and produce tables. These figures measure possible exposure on the saved lines, with no inference of population or trip frequency.

| Table | Moving | Centre enters | Stone over 0.20 m above floor at a sampled crossing |
| --- | ---: | ---: | ---: |
| Water | 4,449 | 744 | 610 |
| Worship | 4,443 | 754 | 620 |
| Grain | 4,466 | 816 | 682 |
| Bread or produce | 4,428 | 745 | 611 |
| Work | 3,850 | 593 | 484 |
| Bread | 4,458 | 762 | 628 |
| Produce | 4,461 | 745 | 611 |
| **Total** | **30,555** | **5,159** | **4,246** |

## Why the walks appear clear

[Workshop geometry](../../src/city/athens_neighborhoods.js) sets the front landing 2.34 local metres forward but derives the ordinary house collider from wall bounds. The extended stone base has no corresponding type 8 fixture. Both [path generation](../../pipeline/residential-paths.mjs) and the [service graph](../../tools/household-routes.mjs) consume those obstacle lists. The [walking sampler](../../src/living/crowds.js) accepts residential stairs, stepped terraces and explicitly walkable surfaces. None of the 437 matching stone instances is marked walkable. All 437 centre rays hit the expected top within 1 mm, including 270 over 0.20 m above the sampler.

The [walk probe](evidence/porch-paths-walk.mjs) uses the actual instanced, dressed stone triangles. It casts down at the midpoint **inside each clipped span**. All 866 porch–edge pairs on 865 distinct edges returned stone, with no capsule contact there. In 865 pairs the stone exceeded the sampled floor by over 1 mm, exposing 5,140 assignments. At lot--6590--3902 the floor was instead 16 mm higher. The 0.20 m diagnostic threshold identified 812 pairs at 93 plots and 1,049 origins. One midpoint cannot bound the whole span. Radius-only grazes need separate side tests.

The [walk receipt](evidence/porch-paths-walk.json) uses the service controller at 60 Hz holding Alt, radius 0.42 m and height 1.72 m, with 8,931 tree colliders, six moving carts and no people. No forced movement after spawn. All five local runs turned, returned within 80 mm, stayed grounded and registered no contacts. Per-tick rays expose the clipping. The three busiest plots below are ranked by assignments with a midpoint over 0.20 m. The last case had the highest static reading.

| Plot | Path index | Exposed assignments over 0.20 m | Deepest foot penetration | Ticks over 1 mm |
| --- | ---: | ---: | ---: | ---: |
| lot--2117--2909 | 2192 | 131 | 0.322 m | 84 |
| lot-1473--6301 | 606 | 609 | 1.013 m | 590 |
| lot--376--6053 | 307 | 447 | 1.429 m | 566 |
| lot-2108--6672 | 606 | 355 | 0.295 m | 874 |
| lot--2681-3771 | 4366 | 14 | 3.382 m | 416 |

## A local trial for the path owner

The public grain workshop at lot--2117--2909 in Kollytos faces the inferred approach near the Panathenaic Way. On path 2192 from landing 4225 the third strip just overlaps. The fourth axis crosses 0.923 m of stone on graph edge 10308–10382. Its midpoint at (−212.432, −283.195) has stone 71.232 m and floor 70.939 m. Of 131 assignments on that edge, 107 arrive for grain. Node 10382 is this workshop's own direct stop, index 68. Simply moving it could detach all seven starts.

* Keep the two outer endpoints (−204, −285.5) and (−216.75, −282.25). Move the through bend 0.25 m south to (−208.75, −283.75) and add (−212.75, −282). This keeps 1.38 m of model wear clear of all nearby porches and changes the one-way length from 13.170 to 13.436 m. The moving centre stayed at least 0.855 m from stone. The largest foot step was 48 mm.
* Keep the original stop (−208.75, −284) connected by the 0.25 m spur. A separate 1.08 m approach from there to the shifted bend and westward returned without clipping, minimum moving gap 0.653 m. A simpler control using only the second bend and unchanged stop clears at 1.08 m but leaves an overlap at full width. Prefer preserving the main width.
* This sketches local movement only. The shared graph needs an explicit connection if the through bend moves. Verify both forks, the actual stair and customer turn, every adjacent fixture, usable margins and grade before adopting. No changes to the named street, threshold, terrain, water or property line follow from the trial.

**Owner handoff.** Topography should coordinate a shared porch footprint with the housing and path owners. Reserve it in the raster, smoothing and service edges, include the side faces and timber supports in collision, and provide explicit triangle support at accessible tops meeting real stairs. Raising the whole area to the slab height would create cliffs. First retest the three busiest plots and the deep hillside counterexample, preserving disconnected cases and all present starts. Rebuild paths and atlas only under owner control, compare route loss and reassignment, and check actual outward and return journeys at walking speed with traffic. Yard-reader should independently challenge the edge and spur. Live Chrome, resident interactions, displays, complete journeys and acceptance remain outside this pass.

[Domestic evidence](../DOMESTIC_MATERIALS.md) distinguishes D's post base from the doubtful porch at C and the limited evidence on the Areopagus. A repeated projecting stone deck, assigned trade, route width and specific turns here are model choices. Preserve the [phase and access limits](HISTORY.md#h04) and [street-to-door standard](LIFE.md#life-01--street-to-threshold). No excavated porch or public right of passage is claimed.

## Reproduction

Run singly from the repository root outside timing reservations. The receipts contain full input hashes including residential-paths.js 1dc42c9e, athens_neighborhoods.js a5b6b12f and Reconstruction.html 594c54ad. The [plan figure](evidence/porch-paths-plot.mjs) and [comparison figure](evidence/porch-paths-section.mjs) use the saved receipts. The second checks hashes, tabulates counts and verifies the turns. All 13 existing path and household tests passed despite the stone crossings. They test the supplied obstacle geometry.

```sh
node docs/coordination/evidence/porch-paths-plan.mjs > /tmp/porch-paths-plan-check.json
cmp /tmp/porch-paths-plan-check.json docs/coordination/evidence/porch-paths-plan.json
node docs/coordination/evidence/porch-paths-walk.mjs --carts > /tmp/porch-paths-walk-check.json
cmp /tmp/porch-paths-walk-check.json docs/coordination/evidence/porch-paths-walk.json
node docs/coordination/evidence/porch-paths-plot.mjs | rsvg-convert > /tmp/porch-paths-plan-check.png
node docs/coordination/evidence/porch-paths-section.mjs | rsvg-convert > /tmp/porch-paths-section-check.png
node --test --test-concurrency=1 test/residential-paths.test.mjs test/household-routes.test.mjs
node tools/athens.mjs check
```
