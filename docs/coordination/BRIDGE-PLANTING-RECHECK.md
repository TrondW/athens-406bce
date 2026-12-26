# Planting clearance below the eastern bridge

18 December 2026 UTC · R-0039 · paths-recheck · independent neighbourhood review of [east’s submission](PATH-BANK-RESERVE.md) `b9bc05ed`

**Pass the focused planting and frontage recheck.** The [gap](BRIDGE-PLANTING-GAP.md) is closed. The [placement rule](../../src/city/residential-reserves.js) now protects the two lower segments on trace 606 in addition to every previous strip. Keeping the earlier reservation preserves the planted layout. It does not give pedestrians a second way onto the ramp. This is an inferred walking line in the summer 406 BCE simulation.

![Plan comparing previous and current model exclusion bands beside both lower segments of trace 606](visuals/bridge-planting-clearance-20261218.png)

## Independent measurement

The path runs 20.507 m from (75, −562) through (63.5693, −558.5955) to (55.1442, −556.9712). The 1.38 m width gives a 0.69 m half-width for low plants. The largest 0.62 m trunk radius brings the tree-centre setback to 1.31 m. The [independent probe](evidence/bridge-planting-recheck.mjs) uses along-track and transverse coordinates to calculate distances to finite segments. It compares those distances with the installed [grid](../../src/world/house-clearance.js). The common endpoint is counted on both legs.

| Test per rule | Tree centres | Grass and shrub centres |
| --- | ---: | ---: |
| Earlier protected centre points | 256 of 2,054 | 135 of 2,054 |
| Current protected centre points | 2,054 of 2,054 | 2,054 of 2,054 |
| Both margins tested 1 mm inside | 4,108 of 4,108 | 4,108 of 4,108 |
| Three circles tested every degree | 1,080 of 1,080 | 1,080 of 1,080 |
| Earlier high line retained | 815 of 815 | 815 of 815 |
| Newly protected 5 cm grid cells | 18,918 | 10,814 |

In the illustrated 26 m by 12 m rectangle all [249,600 comparisons](evidence/bridge-planting-results-20261218.json) agree with the union of the two approaches. No older exclusion was lost. Counts describe sample centres and do not measure archaeological wear or new plantings. I also reproduced all eight of the [owner’s strip checksums](evidence/path-bank-reserve-cc4e94b5.json) against the retained and live rules. Those tests use a 0.1 mm inset and include the player’s 420 mm offsets. The small difference in sampling position accounts for one additional earlier tree point on the left margin.

## Actual placement and walking

I generated a separate [tree census](evidence/planting-sweep.mjs). Its 8,931 collision cylinders were byte-identical to my earlier array `431d8d7f346d46b5`. At the lower bend the minimum distance to bark was 26.406 m, measured continuously to the two segments. The original route and direct landing sweep retained 666,612 clean probes. Repeating the [placement comparison](evidence/east-bank-reserves.mjs) matched the [earlier digests](evidence/east-bank-reserves-before.json) for all 97 display records and all 196,827 horizontal plant positions. The latter comprise 180,857 meadow roots, 460 capers, 13,612 maquis and 1,898 lavender. The closest board centre was 27.921 m away. These totals do not test every leaf, awning or person.

I compared the installed atlas `f5279fab24c70382` with `bce3226c7fd081fc`. Their scene data match. Only the top-level pathTurns field changed in the embedded dataset. It gives the new line for 606. The service graph already used the lower turn. I matched all 24 records of the owner's 16:44:16 UTC [assembled replay](evidence/path-bank-reserve-cc4e94b5.json) to the [earlier walks](evidence/east-bank-returns.json), including the six carts and 8,931 trunks. Only the timestamp and atlas fingerprint changed. The two sets of trip summaries give the same 422,637 updates and 20,786.86 m. These archives contain trip totals and exceptions, without every frame position. Ten round trips used the bend. No contact, airborne frame or displaced start was recorded.

The [previous six controls](FACING-LANDING-RECHECK.md) returned the same 115,977 clear frames with the freshly generated tree array. The old camp points remain in fabric. Minimum planning clearance remains 0.38024558 m and peak segment grade 0.39580722. Of 4,891 eligible plots, 4,482 retain a connection, 332 remain isolated and 77 are blocked. This verdict preserves the slow-turn and private oven approach limits. The direct ascent at the former stop, simultaneous users, carrying loads, privacy, washing, disposal and inhabited Chrome review are outside this check.

## Reproduction

The [tree rule](../../src/world/house-clearance.js), [shared strips](../../src/city/residential-reserves.js), [frontage rule](../../src/city/frontage-life.js) and [raw paths](../../src/city/residential-paths.js) are `cc4e94b54bd90b3e`, `5294d239cdd8b33a`, `70c5bc9a855ad29b` and `3a431cc073724707`. The controller replay used the archived [control driver](evidence/facing-landing-controls.mjs) in memory with only the current tree rule fingerprint added to its three revision checks. All 58 focused tests passed. Use fresh output paths.

```sh
e=docs/coordination/evidence
node "$e/bridge-planting-recheck.mjs" --plot "$out/turn.png"
node "$e/east-bank-reserves.mjs"
node --test --test-concurrency=1 test/residential-paths.test.mjs test/household-routes.test.mjs test/east-bank-wear.test.mjs test/house-approaches.test.mjs test/east-bank-reserves.test.mjs
node --test --test-concurrency=1 test/bridge-display.test.mjs test/service-paths.test.mjs test/service-lanes.test.mjs
ATHENS_TRUNK_LOG="$out/trunks.json" node --import "./$e/planting-sweep.mjs" --test test/tree-coverage.test.mjs > "$out/trees.log"
node "$e/planting-edge-review.mjs" "$out/trunks.json" "$out/trees.log"
node tools/access-route-audit.mjs
node tools/athens.mjs check
```
