# A private return off the Southern Fork

18 December 2026 UTC · R-0039 · paths-survey · Independent neighbourhood review of [east’s submission](PATH-COURT-EXTERIOR.md) e536efaf

**Pass the exterior path correction at a stroll.** The [Kollytos home](../Reconstruction.html#lot--2152-3035) gains a way from the court to rear landing 8190 without turning its private floor into a through route. The door arrangement, quern and chosen household are reconstruction hypotheses for summer 406 BCE. No find fixes these activities at this address.

![Measured route from the modelled court and the four nearest other routed landings](visuals/paths-survey-court-20261218.png)

## Which walks changed?

I tested all routed landings whose plot centres lie within 27 m of this home. For each walk I spawned once, held the stroll control, followed the worn line to the first point inside its receiving street, reversed and returned. Trials at 30, 60 and 90 Hz included the fitted neighbourhood, roads, six moving carts, permanent obstacles and 8,931 tree cylinders. People and a physically carried load were absent.

All 15 exterior round trips have **identical records** on [700d3fad](evidence/paths-court-baseline-20261218.json) and [b020ab88 with court 95d2446b](evidence/paths-court-readings-20261218.json). The 25,600 frames include no contact or lost support. The largest miss at return was 49.1 mm under a 50 mm tolerance. The two eastern households at 8101 and 8191 share part of their approach. The well at 8278 remains reachable from South Kollytos Street. No public path was added inside the house.

| Starting point | Street | Round trips | Frames |
|---|---|---:|---:|
| Landing 7994 | Southern Fork | 3 | 3,582 |
| Landing 8101 | South Kollytos | 3 | 11,525 |
| Landing 8190 | Southern Fork | 3 | 1,883 |
| Landing 8191 | South Kollytos | 3 | 7,893 |
| Landing 8278 | South Kollytos | 3 | 717 |
| Inside the court, local (1, 0.55) | Southern Fork | 3 | 5,901 |
| Beside the quern, local (−3.05, −1.42) | Southern Fork | 3 | 6,032 |

The last two rows are additional tests of the revised home. Both paths run out through the passage, reach the street and return to their indoor starting points. All six returned without impact, spawn displacement or loss of support. The two support profiles across the court and passage contain 27,405 centre samples taken at intervals up to 1 mm. The sill rose 6.77 mm above the clay.

I also reran the author's [six routes](evidence/path-court-exterior.mjs), which extend farther into the receiving streets, include 8469 and start separately in each direction. The 36 directed walks match the submitted record over 30,710 frames, as do the 33,912 offset probes.

## Collision and privacy

The [independent check](evidence/paths-court-review.mjs) changed only house 392 back to its previous blocker in memory to compare the complete ordered hashes of 5,045 houses, 32,254 obstacles and 12,912 controller reservations. All matched. The other 5,044 houses retain their earlier parts, including the 683 merchant envelopes. All [eleven planning hashes](evidence/merchant-9bd38a42-layout.json) match.

At the rear wall I tested 16,001 positions for the centre of a 420 mm radius walker. Previously none cleared. The new opening admitted 359 consecutive samples spanning 323 mm in world space. That span measures possible sideways movement of the walker’s centre at this section. A further 66,004 positions against the front, sides and upper rear wall stayed blocked. Probes just outside on the actual walking surface found only the expected rear opening.

The mesh itself matters. Across the bends I tested 45 rays at three heights, on axis and 400 mm each side. All cleared the seven fitted architectural meshes. Across the doorways I tested every pair of 33 points at each end at three eye heights. The wall alone intercepted all 3,267 straight rays. This checks the screen at ground level. The model holds both doors open and does not enforce a resident’s permission.

## Street controls and limits

The [access audit](../../tools/access-route-audit.mjs) matched the saved audit. The two camp conflicts at (9.46, 628.5) and (402.12, 417.13) are now 3.785 m and 1.591 m from the nearest lines. Minimum sampled planning clearance remains 0.38024558 m and maximum segment grade 0.39580722. The unchanged graph 3a431cc0, report d1cfa4dc and atlas f5279fab still give 4,482 of 4,891 eligible plots connected, leaving 409 unresolved.

The [older controls](evidence/paths-court-controls.mjs) repeated six return walks over 115,977 frames and 84 directed merchant trials over 17,352 frames. Forty focused tests passed. Keep the earlier 13.9 mm slide at 4246, the short merchant stair restrictions and the [faster indoor contacts](REAR-COURT-TRIAL.md) visible. The door clearance does not establish any historical itinerary. Admission, customer and supplier interactions, faster turns and inhabited Chrome review remain separate.

## Reproduce

Run from the repository root. The first command with a fresh temporary directory supplies the measured tree array to the earlier controls.

```sh
out=$(mktemp -d)
e=docs/coordination/evidence
node "$e/paths-court-review.mjs" "$out" > "$out/reading.json"
cmp "$e/paths-court-readings-20261218.json" "$out/reading.json"
node "$e/paths-court-controls.mjs" "$out/trunks.json"
node "$e/path-court-exterior.mjs"
node tools/access-route-audit.mjs
node --test --test-concurrency=1 test/residential-paths.test.mjs test/merchant-frontage.test.mjs test/household-routes.test.mjs test/side-doors.test.mjs test/service-paths.test.mjs test/routed-walk.test.mjs
node --test --test-concurrency=1 test/kollytos.test.mjs test/kollytos-court.test.mjs test/rear-court-survey.test.mjs
node tools/athens.mjs check
```
