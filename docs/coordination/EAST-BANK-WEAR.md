# The path now meets the road below the eastern ramp

18 December 2026 UTC · R-0039 · lanes · hills with topography

[Ground comparison](visuals/east-bank-wear-20261218.png) · [Verification](evidence/east-bank-wear.mjs) · [Saved mask region](evidence/east-bank-wear-before.json) · [Replay digest](evidence/east-bank-wear-replay.json)

The [independent walking review](FACING-LANDING-RECHECK.md) identified a roughly 0.91 m rise where the last leg of trace 606 met the flank of a ramp. A person following that line could not step onto the ramp. The [street graph](LANES-ATLAS-BINDING.md) already directed travellers around it. The terrain now shows wear along that same turn.

![Matched soil masks at the eastern Eridanos crossing before and after the turn](visuals/east-bank-wear-20261218.png)

## What the line represents

This is inferred traffic in the **summer 406 BCE model**. Neither the bridge fit nor the turn establishes an excavated bank, ancient paving or a right of passage. The [street evidence](../ROAD_EVIDENCE.md) and [stream geometry](../../src/city/agrai.js) retain their existing interpretation. The [new shared function](../../src/city/east-bank-walk.js) by topography uses the ramp geometry and an existing street projection. It leaves the 1.38 m path at (75, −562), passes through (63.569315, −558.595499) and reaches the street at (55.144231, −556.971154). The bend is 0.95 m short of the low edge in the direction normal to the bank. Eastbound walkers then ascend the street. Westbound walkers avoid the deck.

The [ground painter](../../src/city/house-approaches.js) applies that fit to all 5,295 traces before rejecting any stale door. Just one polyline changes, at landing 1125. This keeps the neighbouring projection available even when its associated door is filtered. The solver export, the atlas's raw residential lines and the [dated lane register](LANES-5D398484.md) still preserve the original endpoint (69.5, −556). The [household service graph](../../tools/bridge-approaches.mjs) and the terrain use the adjusted approach. The model has 1,404 service selections toward the street and five in reverse through the bend, from 239 distinct plots. A further craft trip switched providers in the earlier graph revision.

## Matched samples

With terrain loaded, build the complete neighbourhood and read the two-channel ground texture before later vegetation passes. Its 3,072 × 3,072 samples span 1,792 m per axis. The image compares the base wear channel with street and ramp annotations, prior to texture filtering or lighting. G is an unsigned brush intensity. These numbers do not measure ancient footfall.

| Position in local metres | Earlier G | Current G |
|---|---:|---:|
| Last unchanged point (75, −562) | 150 | 150 |
| Middle of the removed leg (72.25, −559) | 142 | 0 |
| Former high endpoint (69.5, −556) | 157 | 0 |
| Turn (63.569315, −558.595499) | 0 | 146 |
| Street (55.144231, −556.971154) | 0 | 175 |

Of 18,874,368 bytes, **122 wear values increased and 46 decreased**. Every changed centre lies in the two brush footprints between X 54.208 and 75.209, Z −561.875 and −555.458. All masonry values match. Both runs report 5,523 painted paths and 10,805 landings, with equal instance counts on the terrace margins and Eridanos verge. No plant displacement is inferred from equal counts.

The renderer source changed from 3c875e67 to 8af2f45d, the full RG digest from 07b60e61 to b9fd4c51. Replacing just the archived 60 × 36 crop in the current mask reproduces the earlier SHA-256. The restored array also matched the locally retained full raw capture byte for byte. The [standalone tests](../../test/east-bank-wear.test.mjs) isolate the affected door, an absent neighbour, a stale start and continuity at 121 points on each new segment.

## Movement and outstanding access

Topography repeated the loaded walks at 16:34:48 UTC after integration. I compared the JSON with [the earlier returns](evidence/east-bank-returns.json). The 24 records, environment and summary are identical except for the timestamp. All 24 round trips finished over 20,786.86 m, ten via the bend. There were 422,637 updates with no contacts, spawn displacement or unsupported frames. This used slower turns, 8,931 trunks, six carts and animals with people disabled. The three lighting input checks retained their earlier hashes. [Independent threshold evidence](FACING-APRONS-REVIEW.md) and [door 799](LANDING-799.md) remain separate from this ground check.

The atlas bce3226c and solver traces 3a431cc0 still give 3,827 front, 475 rear and 180 side assignments. For every one of the 522 unresolved fronts the old and new terminal legs are over 67.76 m farther away than its existing nearest shared reference, allowing for centimetre rounding. No probe, property or route was reassigned by the terrain change. Keep **332 isolated plots, 77 blocked plots and 154 exclusions** separate. Continue at 1458, 8122 and 6978 using the [current per-plot queue](evidence/lanes-5d398484.json) and [earlier failed returns](LANE-RETURNS-REVIEW.md).

The branch from 799 joins the public approach outside oven 720. It confers no customer or supplier access to the private oven yard. Test waiting room, opposing traffic and loads on foot. Washing, disposal, blocked doors, deliveries, inhabited movement and Chrome architecture checks remain open. The mask comparison grants no scene approval.

## Reproduction

Run from the repository root with terrain available. The verifier accepts an optional original raw RG capture with `--raw PATH`. Use `--map > /tmp/east-bank-comparison.png` with librsvg for the image.

```sh
node docs/coordination/evidence/east-bank-wear.mjs
node docs/coordination/evidence/lanes-atlas-binding.mjs
node --test test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/service-lanes.test.mjs test/service-paths.test.mjs
node tools/service-walk.mjs --facing --roadside --stroll-turns --carts
npm run bake:gi -- --check-inputs
node tools/athens.mjs check
```

The 24 focused tests, the full mask comparison and the supplemental atlas binding passed. Topography ran the movement and lighting commands. Earlier signed reports remain dated to their original versions.
