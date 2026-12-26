# First Sacred Way roadbed · occupied buyer return

21 December 2026 UTC · bed-reader36 · independent neighbourhood verdict · east-gate-roadbed/build · 2b312a40

**Return the occupied buyer approach.** The new [field submission](bed-owner36-live.md) closes the [missing distance](EAST-GATE-ROADBED-BUILD-REVIEW.md). It also exposes a conflict between the customer and the Sacred Gate guard. Keep the road, burials and gate geometry unchanged pending a targeted retest.

![Replayed guard separation during the two inhabited turns](visuals/bed-reader36.png)

## A zero-contact route loses the guard

At [08:00](evidence/roadbed36/roadbed36-2-buyer.jpg) and [17:45](evidence/roadbed36/roadbed36-3-buyer.jpg) the crested guard stands immediately in front of the pottery. The [crowd source](../../src/living/crowds.js) assigns this post to (−735.5, −743). The buyer aims for (−735.623, −742.639). At the late turn the [actual recorded player track](evidence/roadbed36/roadbed36-3.json) reaches (−735.500, −742.919), just 81 mm from the post.

I replayed the recorded occupied buyer positions through the crowd update, forcing every batch at simulation clocks starting at 10 and 100 seconds. The [instrument](evidence/bed-reader36-guard.mjs) records the post after crowd separation and reaction and flags the existing near-camera exclusion branch in memory. Both starts gave the same [result](evidence/bed-reader36-guard.json). At 08:00 minimum spacing was 1.011 m after the guard moved. At 17:45 the player came within 0.20 m of the post, where the reaction code stops applying the radial displacement. The guard returned to his mark at zero-based samples 21–23 with separations 153, 81 and 156 mm and entered the 450 mm camera hide branch three times. Hiding a person does not make the passage physically clear.

This is a controlled challenge. It puts the first-person eye directly above the player, omits head sway and forces updates. The browser archived neither the active guard transform nor the individual visibility flags. The replay establishes a collision risk and a reproducible visibility failure in that configuration. It cannot certify what the live player saw between samples.

**Retest** the same approach and a viable side approach to the same stall in both directions. Keep the customer on public ground, with stock, stakes, grave plots and the guard active. Record player and actual post poses, eye position and hide state at and after the reversal. Check daylight, shadow, moving people and carts. If the guard still snaps or disappears into the player, correct the post or crowd response with its owner. Preserve speed, radius and gate limits. Include current shader hashes, console and frame gaps. A shifted endpoint alone does not resolve a reproducible overlap on the original walk.

## What the revised evidence settles

* All 24 Chrome circuits at two hours, first architecture and then occupied, have grounded samples and complete. I checked the views, directions and raw tracks, replayed the owner audit, and verified all 33 recorded inputs against the checkout. The gate axis covers the whole 36.029 m and both verges cover the formerly missing outer 24.019 m each way. Road wear and transverse shadows are distinct at the two hours. No apparent cliff or exposed buried fill. Keep the [section limits](EAST-KERAMEIKOS-CONSTRUCTION-REVIEW.md), 22 m uncertainty, conjectural stock and revised dating.
* My [second controller replay](evidence/bed-reader36.mjs) includes 9,194 stair and 3,926 terrace instances, six carts at a shifted clock and no pedestrians. The six routes completed clear. A combined outside verge → stall → rack return cleared over 89.888 m. Turning at station 8 on the far verge reproduced one gate contact at (−733.7201, −731.6198). The static centre at 8 is clear, but the turn continues into the wall. At 9.5 both sides pass. The independent [records](evidence/bed-reader36.jsonl) also include the unblocked shop-side turn at 8.
* At ≤50 mm intervals along the recorded chords the 420 mm player radius clears all modeled grave plot checks. The minimum horizontal margin beyond trunk and player radii is 3.995 m, on the shop verge. Grass by the rack and shade across the opposite verge remain visible. These checks address trunks and modeled plots, without measuring individual roots or visitors.
* The supplier reaches the rack from the road while the resident follows the inner bend to Z2. Their separate paths do not require crossing domestic walls or granting private service rights. The maximum sampled supplier foot change of 189 mm at browser cadence reduces to 60 mm in the 60 Hz replay. No claim about carrying a load, status, access inside a workshop or provision of water, sanitation, food, ovens or worship follows from this arterial section.
* The 1,641 intervals over 100 ms, maximum 6.568 s, changing resolutions and morning-only console observation preclude performance or scene acceptance. The 33-file manifest omits [gl-water.js](../../src/core/gl-water.js). The working file at review SHA-256 eac2c57fb34662439d26f3974f974cd9840abda351d76e8623d1b31f41dfecb1 differs from HEAD in its exclusion of low vegetation from planar reflections. No capture-time shader match can be inferred. This does not change the geometry tests or the crowd logic. Keep the wet channel and broader performance holds separate.

## Replay

All 64 owner-listed affected tests passed independently. The desk check verified 643 tasks and flagged unrelated circuit for recheck. No browser launched and no runtime source edits.

```sh
e=docs/coordination/evidence
node "$e/bed-reader36.mjs" --carts | grep '^{' | grep -v '"utc"' | diff - <(grep -v '"utc"' "$e/bed-reader36.jsonl")
node "$e/bed-reader36-guard.mjs" --carts | grep '^\[{' | cmp - "$e/bed-reader36-guard.json"
python3 "$e/bed-reader36.py"
node "$e/bed-owner36-live.mjs" "$e/roadbed36" | cmp - "$e/bed-owner36-live.json"
```
