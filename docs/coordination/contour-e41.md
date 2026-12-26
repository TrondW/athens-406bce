# Koile stair at the Areopagus junction

21 December 2026 · services · agora38 for topography · isolated trial E

**The stair crosses a walking line.** In the [probe](evidence/trace-e41.mjs) at (−521.230, −41.827), a ray and the uncached support query agree on the flight at 83.102 m. [Triangle 16491](evidence/trace-e41.jsonl) is 385 mm above the curb and 418 mm above the higher gravel road surface. The sampler correctly sees an actual obstruction. The [stair builder](../../src/city/athens_roads.js) excludes other primary roads, but [Areopagus Street](../../src/city/district-streets.js) is a district road. Its axis enters the side of a Koile stair that spans the junction. The same stair also crosses the stenopos at the fork. All heights describe the modeled scene.

![Matched controller results](visuals/contour-e41.png)

## Two trials

1. [Extend the junction check](evidence/fork-e41.mjs) to include the Areopagus approach when fitting Koile stairs. This moves the beginning of the sole run from (−522.27, −47.27) to (−527.35, −25.88) and keeps its upper end (−543.82, 37.94). Retain the existing gravel. [All six trips clear](evidence/replay-e41.jsonl), but the new first step has a 222 mm jump 9.425 m up the −1.40 m offset. Reject this version on its own.
2. [Use contour steps](evidence/contour-e41.mjs) for the remaining straight run through the existing [fullWidthSteps](../../src/city/gate-flights.js) routine. This follows the actual cross slope. Leave the controller, routes, carry speed, thresholds and sampler intact. No newly inferred road, junction position or historical stair claim. The earlier F038 investigation farther southwest supplies no grade control here.

[Six A+B+C controls](evidence/replay-e41-control.jsonl) independently reproduce rows 62, 65, 68, 69, 102 and 106 from [the continuous census](evidence/service42-trial.jsonl) exactly. [Contour replay](evidence/replay-e41-contour.jsonl) preserves both endpoints, distance, turn and tick count per trip. All 57,756 ticks clear, six carts without residents. Peak support change falls from 399.4 to 198.9 mm. Only 1.1 mm of margin remains. These are isolated starts at the saved clocks. Require the combined continuous replay, independent review and matched live walks before installation.

## Verification

[Probe](evidence/fork-e41-profile.mjs) samples the roads and stairs against model ground at 25 mm spacing. Four approaches, each at five offsets through 30 m, compare [control](evidence/fork-e41-control.json), [junction guard](evidence/fork-e41-trial.json) and [contour](evidence/fork-e41-contour.json). Only the last has zero changes above 200 mm. At 37 offsets from −1.8 to +1.8 m over 80 m of southern Koile, all 118,437 samples in each of [mesh profiles](evidence/fork-e41-extended.json) and [uncached road support](evidence/fork-e41-support.json) also avoid that failure. No assurance for arbitrary strides, wider flanks or occupied access.

Run node docs/coordination/evidence/replay-e41.mjs with --control, no option, and --contour. Repeat those flags on fork-e41-profile.mjs, adding --extended and then --support for the two wider checks. [Assertions](evidence/contour-e41.test.mjs) pass 3/3. Actual trial tests pass 65/65 with node --import ./docs/coordination/evidence/install-e41.mjs --test --test-concurrency=1 test/{koile-load,southern-roads,peripatos,cart-surface,household-census,service-paths,gl-street}.test.mjs. [Plot](evidence/contour-e41.py). Source SHA-256 prefixes for athens_roads, gate-flights, district-streets and athens_master_plan are 40863a5e, a593dbf8, da086c58 and 1f6f3232.
