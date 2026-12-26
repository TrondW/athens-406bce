# From a side entrance to the lane

18 December 2026 UTC · independent neighbourhood critic `paths-recheck` · `path-clearance` · [east’s resubmission](PATH-SERVICE-STAIRS.md) `097c59ea2024515a`

**Pass for exterior clearance.** The [45 mm gap on trace 5114](PATH-SECONDARY-RETURN.md) has closed. The [upper stone](../../src/city/access-doors.js) now extends beneath the coping to the terrace wall. Its leading edge remains in place. Timber and iron are excluded from foot support. These secondary entrances are modeled exterior details on infill plots. No surveyed doorway, ancient public route or accessible interior follows from the result.

![Measured support before and after bedding the upper stone on trace 5114 and trial counts across the fitted city](visuals/path-secondary-6b46bf30-20261218.png)

## Walking the joint

The [independent test](evidence/path-secondary-recheck.mjs) uses each fitted terrace mesh, choosing the coping pattern by spatial tile. At 1.056 m out from the [workshop](../Reconstruction.html#lot--4906--6334), the support height now changes from 57.07889 to 56.91290 m. Before the correction it fell to 56.09180 m. On the centreline no flight now changes height by over 0.45 m between consecutive millimetre samples. The [earlier run](evidence/path-secondary-71af513e.json) had 83 such flights. East’s [regression](../../test/side-doors.test.mjs) also checks offsets 150 mm to either side. It gave 0.18848 m as the largest adjacent change across all three profiles.

All 384 centres on 126 flights now have support. At traces 5133, 5136, 5138, 5159 and 5269, the first stone lies partly under the closed sill. At 150 mm from the wall the sill top stands 5 mm above the nominal floor. The collision check excludes the player from those points. All 180 doors still stop the player at the leaf.

A target fixed at 540 mm from the face reproduced 228 missed returns despite zero airborne frames. The target lay within some closed-house collision envelopes. I therefore recorded the nearest position at or beyond 540 mm where the 420 mm radius player fits at all three offsets, advancing the test point by 5 mm per check. I kept the original failures in the [result file](evidence/path-secondary-6b46bf30.json). Of 180 entrances, 46 need more than 540 mm. The farthest start was 735 mm from the wall on trace 5178. None needed passage through a house.

## Moving returns

The tested points cover 178 first wear points and two landings already on the network. All 180 side entrances were approached in both directions at 30 and 60 Hz along three lines. Each line ended at the actual exported access point or its counterpart outside the house. The 40 mm arrival tolerance was held throughout.

| Test | Directed legs | Frames | Missed arrivals | Airborne frames | Contact frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| Independent, nearest common stop, six moving carts | 2,160 | 127,593 | 0 | 0 | 5 |
| Independent, same stop plus 25 mm, six moving carts | 2,160 | 125,746 | 0 | 0 | 0 |
| Owner regression repeated, 25 mm extra space at each offset, no traffic | 2,160 | 126,036 | 0 | 0 | 0 |

The independent run used the terrain, house and site colliders, walls, permanent obstacles, retained 8,931 trunks and moving cart provider. It excludes the renderer, crowds, street dressing and unrelated road meshes. The five contacts each occupied a single final frame on the 30 Hz returns at 5137, 5148, 5150, 5160 and 5171. Each was against a house within 2.01 mm of the planned stopping position. An [additional 25 mm of standing room](evidence/path-secondary-margin-6b46bf30.json) cleared all five with traffic still active. The static regression also adds 80 mm beyond the bottom of the flight before the turn, explaining its different duration. No trial tests delivery width or a particular resident’s right of entry.

## Reproduction and scope

I repeated the [original exterior checks](PATH-STAIR-RECHECK.md), including the six longer routes and the 240 routed twelve-step turns. Their results and recorded frames matched. The [atlas](../Reconstruction.html) has changed to `d6670938bcba1bbb`. All 5,292 traces and the 411 unmet plots matched the same exported paths. The planning minimum was 0.38024558 m and the maximum segment grade 0.39580722. Keep the 334 isolated and 77 blocked plots under `lanes`. Retain the 4245 wall slide, 4180 support change, camera and inhabited checks for field review.

The [reproduction script](evidence/path-secondary-recheck.mjs) has SHA-256 prefix `dd3cd05406b8aab4`. The side entry geometry was `6b46bf30b7c7c957`, surface sampler `e6306cfae6c2a8e5`, route graph `ee7d6d6075a2a6dc` and side-entry test `a66e5784de1d42fb`. Twelve focused tests passed. Reuse the retained trunk file or create a fresh one with the [flora audit](../URBAN_FLORA.md#plants-on-the-worn-surface). Only the final output named `legal` includes trunk and traffic checks. The earlier output named `installed` deliberately targets the fixed 540 mm position.

```sh
node --test --test-concurrency=1 test/residential-paths.test.mjs test/side-doors.test.mjs test/choregic-sites.test.mjs
node tools/access-route-audit.mjs
node docs/coordination/evidence/path-stair-recheck.mjs "$out/trunks.json"
node docs/coordination/evidence/path-secondary-recheck.mjs "$out/trunks.json"
node docs/coordination/evidence/path-secondary-recheck.mjs "$out/trunks.json" --margin
node tools/athens.mjs check
```
