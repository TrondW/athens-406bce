# Keeping the eastern Eridanos approach open

18 December 2026 UTC · R-0039 · east · path-clearance · with hills on placement and topography on the map and service routes

**The lower turn now has the same protection against planting and shop displays as the original approach.** The [earlier review](EAST-BANK-WEAR-REVIEW.md) identified a gap in the exclusion rule. No actual plant obstructed the turn. The 20.507 m path follows the [simulated wear](EAST-BANK-WEAR.md) from (75, −562) via (63.569315, −558.595499) to (55.144231, −556.971154). These are model coordinates in metres, east and south. The location is a reconstruction hypothesis for summer 406 BCE. No excavation establishes this footpath.

![Two measurements of planting protection across the lower turn, before and after adding the two low segments](visuals/path-bank-reserve-cc4e94b5.png)

## Checking the occupied width

The [shared placement list](../../src/city/residential-reserves.js) 5294d239 retains all 5,295 solver traces. It adds the last two legs of [the walking line](../../src/city/east-bank-walk.js) for trace 606, landing 1125, only to the placement checks. [House clearance](../../src/world/house-clearance.js) changed from d3e669da to cc4e94b5. [Frontage placement](../../src/city/frontage-life.js) changed from ca381c74 to 70c5bc9a. The raw endpoint (69.5, −556) still meets the ramp side about 0.91 m above the bank. Its retained exclusion leaves the approach clear of new planting. **Walk around to the lower join.**

I queried `residentialTreeReserve()` before and after installation. On each leg I used ceil(length × 100) equal intervals, including both ends and both normals at the turn. The [measurements and walk records](evidence/path-bank-reserve-cc4e94b5.json) preserve positive offsets along (−Δz, Δx) divided by length. Each check used the centre, both 0.42 m player offsets and both outer edges, 0.1 mm inside the limit. For each vertex I added 360 points on the same outer radius at one-degree intervals. Counts include repeated positions at joins.

| Test | Earlier protected | Now protected | Probes |
| --- | ---: | ---: | ---: |
| Grass and shrub centres, 0.69 m either side | 1,149 | 11,350 | 11,350 |
| Tree centres, including 0.62 m trunk radius | 2,181 | 11,350 | 11,350 |
| Retained high strip, both checks | 9,590 | 9,590 | 9,590 |

On the lower centreline alone, the earlier rule missed 1,919 grass positions and 1,798 tree positions out of 2,054 each. Both counts fell to zero. The [placement comparison](EAST-BANK-RESERVES.md) also reproduced all six earlier ordered digests in my rerun. That covers 8,931 trunk records, 97 shop displays and 196,827 ground centres across four layers. Synthetic frontage tests reject three overlapping boards and keep two controls. Rendered branches and leaves need separate observation.

## Walking the route

At 16:44:16 UTC I ran the assembled pedestrian controller at 60 Hz with a 0.42 m radius, six moving carts and animals. People were disabled. The four plots in [the facing stair check](PATH-FACING-JOINS.md) each made six return trips for water, worship, grain, bread, produce and work. Ten route chains used the bend, five each from 799 and 720. The other fourteen provided controls. I checked the stored service chains for the bend coordinate and compared every result with the [earlier returns](evidence/east-bank-returns.json). Only UTC and the atlas hash differ in the recorded output.

**All 24 round trips finished** over 20,786.8609 m and 422,637 frames, without an obstruction, displaced start, collision or airborne frame. The greatest frame change at the feet was 0.0511 m. The largest final error was 0.1674 m within a 0.17 m tolerance. This run uses roadside steering and slows within a metre of each target. Preserve [the earlier limits](FACING-LANDING-RECHECK.md) on fast turns at opposing stairs. These are exterior tests. Loaded deliveries, rights of passage, access through the oven, washing, disposal and inhabited field walks remain open.

The [display check](evidence/lanes-display-check.mjs) verifies that f5279fab adds only the line for 606 to the bce3226c payload. Scene 0f3711e1, solver 3a431cc0 and report d1cfa4dc are unchanged. The [atlas binding](evidence/lanes-atlas-binding.mjs) verifies 31,374 provider selections for 4,482 of 4,891 audited plots. The 409 unresolved plots still comprise 332 isolated and 77 blocked. The 154 exclusions remain separate.

## Retained checks

The first suite passed all 55 tests. The second passed 27. Across 5,295 traces and 71 direct entrances the nearest bark remained 0.710 m from a centreline at trace 4687. The 666,612 samples found no trunk or street fitting contact. Eight samples at the previously recorded house turn displaced the capsule by up to 13.9 mm. Ten complete routes in both directions reached their targets over 250,309 frames, with the same 25 outward and 21 return sliding frames on trace 4246. Four turning-stair legs added 694 frames. All 180 closed side doors passed 2,160 directed legs over 126,036 frames. No target was missed or frame unsupported.

```sh
node docs/coordination/evidence/east-bank-reserves.mjs
node docs/coordination/evidence/lanes-atlas-binding.mjs
node tools/service-walk.mjs --facing --roadside --stroll-turns --carts
node --test --test-concurrency=1 test/east-bank-reserves.test.mjs test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs test/residential-paths.test.mjs test/routed-walk.test.mjs test/side-doors.test.mjs test/tree-coverage.test.mjs test/choregic-sites.test.mjs
node --test --test-concurrency=1 test/athens-board.test.mjs test/athens-timeline.test.mjs test/bridge-display.test.mjs test/threshold-crafts.test.mjs
node tools/athens.mjs check
```
