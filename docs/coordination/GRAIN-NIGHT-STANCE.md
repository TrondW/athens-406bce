# The seller and the steps at 6477

19 December 2026 UTC · R-0039 · grain-night supporting topography · services · summer 406 BCE

[The earlier return](HOUSE-READER-20261218.md) holds on the current atlas. At the [eastern Koile frontage](../Reconstruction.html#lot--5582-475), the seller at A blocks the shopper in 41, 83 and 123 frames at 30, 60 and 90 Hz. Each return registers one parcel strike. A stationary seller at B clears all three turns. **Both positions put a foot across a height change** for the stance below.

![Stair supports and approaches, a plan and trial counts](visuals/grain-night-stance-20261219.png)

## What bears the seller’s weight

Coordinates are metres from the display centre (−554.386291, 105.158712, 53.172096). Positive u follows the boards and v points out to the buyer. The entrance stair runs beside the display, centred at (1.642, 0.308), 2.049 m wide and 1.290 m deep. The table stands off the stairs, but a person reaching for the cylinder from its right can stand on the side stones or cross a riser. The [controller floor](../../src/living/crowds.js) uses a cached sample with an uphill adjustment. The test queries its uncached centre surface using the wheel option at 275 points under each sole. The 240 × 90 mm rectangles face −u with centres 166 mm apart. A different foot placement needs its own test.

| Stance (u, v) | Largest change under one foot | Gap to plank | Result at the turn |
| --- | ---: | ---: | --- |
| A (0.74, 0.46) | 160 mm | 38 mm | Buyer and parcel hit |
| B (0.80, 0.26) | 163 mm | 16 mm | Clear, uneven support |
| C (0.83, 0.24) | 163 mm | 43 mm | Moving C → A → C clears, only 8 mm beside buyer |
| D (0.93, 0.18) | 0 mm | 140 mm | Clear on a single tread at elevation 104.618279 m |

The D position is (−553.795638, 52.431536) approximately. Use [the full measured coordinates](evidence/grain-night-walk.json) for replay. The tread supports the chosen stance with little room to shuffle. Standing still leaves the seller 176 mm higher than the shopper. A person still needs balance while bending to the low vessel.

## Who can pass

The [walker](evidence/grain-night-walk.mjs) loads the current withdrawal scenario and asserts the 545 m alternate network assignment from the [Kollytos resident](../Reconstruction.html#lot--2152-3035) through rear 8190 to the public grain display beside front 6477. The regular destination remains a separate assignment. This test follows the slower quern route, uses the same yaw and [parcel sweep](../../tools/grain-carry.mjs) on return, and adds the full 740 × 381 mm board footprint and 420 mm radius bodies to the collision world. It runs with 8,931 trunks and six moving carts. The seller and queued customer are collision proxies. The trial keeps the buyer outside the shop and the queued customer away from the private residence.

At D, the next shopper moves from (−1.50, 1.65) to (−0.96, 1.45) during seconds 1–3 of the 12 s stop. They start their 1.4 s advance to (0, 0.87) two seconds after release. On the three complete round trips of 1,124.87–1,125.09 m, the minimum shopper gaps were 170 mm to the seller and 268 mm to the queue. The loaded bag cleared the seller by 238 mm or more. Finishing errors were below 37 mm with no contact, spawn correction or airborne frames. Starting that same advance one second before release gave 21, 43 and 64 queue contacts and two parcel strikes per run. This scripted contrast gives no general crowd rule.

Each central walk from the path end to the closed entrance and back succeeded unoccupied. With D, a buyer and one waiting customer in place, **all three central walks hit D**. Shifting the two stair targets 240 mm towards positive u gave three clean returns, leaving at least 109 mm beside D and 364 mm inside the stair edge. No stair, atlas route, private door or display moved. This is a proposed walking line. The central collision remains in that arrangement. Doorway tests do not imply permission, entry, service or storage. The shop occupies one public frontage in an inferred settlement. No particular household, identity or transaction is attested.

## Reproduction

Atlas 594c54ad, paths 1dc42c9e, withdrawal faafeb2d, grain doors 93332e1d, carry 27eddf2b. The earlier digest 46e198ee has 700 rows, the live one has 703. The assignment tested here is unchanged. The [raw record](evidence/grain-night-walk.json) includes input hashes, full contacts, rates, the moving trial and a tread section. Use Node 25.1.0 from the project root.

```sh
node docs/coordination/evidence/grain-night-walk.mjs --carts | tail -1 > /tmp/grain-night-replay.json
cmp /tmp/grain-night-replay.json docs/coordination/evidence/grain-night-walk.json
node docs/coordination/evidence/grain-night-stance.mjs | rsvg-convert -o /tmp/grain-night-stance.png
```

This walk starts the loaded parcel at release. It leaves lifting, hand movement, filling, payment, permission, unloading, dry storage, normal-speed passage and separate live architecture and inhabited tests open. The [earlier bag study](GRAIN-HANDLING.md) gives the evidence limits. No production or historical edits.
