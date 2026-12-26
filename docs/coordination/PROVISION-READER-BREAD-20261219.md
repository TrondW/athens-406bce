# Three frames at the industrial bend

19 December 2026 UTC · provision-reader · independent neighbourhood test for topography · [services](Board.html#services) R-0039 · paths 1dc42c9e · atlas 594c54ad · tree 63e5d22

**Keep the [bread guide](CART-BREAD-20261219.md) isolated.** The reported passes reproduce, including both restarts at the original departure. A small timing change strands a wider load in the same street. Even an accepted line can put the moving capsule over the actual gravel edge. This is a follow-up experiment. The [existing return](PROVISION-READER-CENSUS-20261219.md) stands.

![The delay threshold at 60 Hz and the difference between predicted and walked gravel clearance](visuals/provision-reader-bread-20261219.png)

## Confirm the departure

I independently summed 66 journeys from the [fixed census sample](evidence/provision-census-150-20261219.json), verified the next record and hashed all 67 lines to 075aef7b. The [phase replay](evidence/cart-bread-phase.json) reproduced the same starting positions and speeds for six carts. At tick 1,121,825 the 247 m route from retail lot 274 to bread assignment 2977 gives 604 cart 4 contact frames in 2,306 ticks. Strolling throughout gives 482. The guide at 60 Hz with the original 500 mm return gives zero contacts. The two stopped carts in this one trip are both cart 4 at different times. It resumes and travels 15 m by ticks 3,848 and 17,377 relative to departure. The walker remains active through both endpoint waits.

The [36 standard](evidence/cart-bread-standard.json) and [30 delayed](evidence/cart-bread-kerb.json) outputs match byte for byte. Three schedules repeat. The narrowest standard gravel margin is 5.01 mm at 30 Hz and +8 m. The smallest gap to a cart is 6.68 mm at 30 Hz with the original start and 520 mm radius. These are separate cases.

## What broke

The [independent run](evidence/provision-reader-bread-20261219.json) contains 63 rows of its own. It uses the proposed kerb screen, fixed endpoints, all six moving carts, no pedestrians and no new scene assets. Rows below are numbered from one. Rows 1–2 retain the two failures. Rows 3–6 repeat selected successes, and row 10 also matches a published schedule. Avoid adding these to the author's counts.

| Rows | One change at a time within each comparison | Clear | Adverse result |
| --- | --- | ---: | --- |
| 7–9 | Use the usual 170 mm tolerance on inserted turns | 0/3 | Cart 4 contact on 5, 9 and 13 frames at 30, 60 and 90 Hz |
| 10–21 | Wait 10–10.5 s initially, return at 500 or 520 mm, 60 Hz | 9/12 | At 520 mm, 10, 10.10 and 10.15 s all stall. Both shoulders are denied, then the walker proceeds directly into cart 4 for 482 frames |
| 22–33 | Shift cart 4 by ±1.5, ±4.5 or ±7.5 m at both radii, 60 Hz | 11/12 | +7.5 m at 520 mm predicts 4.18 mm of gravel clearance and walks 7.24 mm past the edge |
| 34–63 | Interrupt the stroll 10 s after leaving the provider, 500 mm, 60 Hz | 26/30 | Three stalls and one moving capsule across the gravel edge |

At 10.15 s the forecast stop lies 4.028 m before the bend. At 10.20 s it lies 3.995 m before it. Only the latter triggers the extra 19.70 s wait. At 14 s initially, even an additional 15.90 s wait cannot accommodate six seconds at ordinary pace later in the return. That case ends at (−499.45, −165.13) with 538 cart contacts. With a 10 s pickup, pausing for two or four seconds on the way back stalls. Returning to ordinary pace for just 0.25 s gives 4.24 mm of gravel overlap despite a positive 4.97 mm prediction. A negative pulse in the receipt releases W. A positive pulse releases Alt. Speeds retain normal acceleration.

I moved the return envelope 20 mm left and right along the controller's heading at each sample, leaving actual steering and collision response unchanged. I measured the nearest point on each cart box before and after advance and used the same gravel and projected kerb segments for the recorded movement. **18 of 50 otherwise clear trials** lose at least one projected gap on one side. In the +8 m example a right shift gives 14.99 mm of gravel overlap at the same 500 mm radius. At the original start with 520 mm radius, a right shift overlaps the cart envelope by 13.32 mm. These are static offsets applied to a moving trace. They do not simulate a load shifting the body or contacting a wheel.

## Retest

Keep the walker clear of the axle when neither shoulder works. Recheck after a change of pace and after the turn, including the actual path near the merge. Test both sides of the wait threshold at each rate. The retail frontage and provider marker supply endpoints only. Neither proves a bakery, sale, access rights, loading space or a route through a door. Matched architectural and occupied Chrome walks, pedestrians, delivery and handoff remain open. No production source, shared geometry or stream was changed.

Run these sequentially outside pacing. The independent [instrumentation](evidence/provision-reader-bread-20261219.mjs) e54ec59c checks the owner's scripts and input signatures. Its output is 5d53c774. The [figure](evidence/provision-reader-bread-plot-20261219.mjs) verifies the main counts.

```sh
e=docs/coordination/evidence
node "$e/cart-bread-phase.mjs" --carts | cmp - "$e/cart-bread-phase.json"
node "$e/cart-bread-kerb.mjs" --carts --standard | cmp - "$e/cart-bread-standard.json"
node "$e/cart-bread-kerb.mjs" --carts | cmp - "$e/cart-bread-kerb.json"
node "$e/provision-reader-bread-20261219.mjs" --carts | cmp - "$e/provision-reader-bread-20261219.json"
node "$e/provision-reader-bread-plot-20261219.mjs" | rsvg-convert > /tmp/provision-reader-bread-figure.png
```
