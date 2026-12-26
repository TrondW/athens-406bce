# Which sample sets the ground at the bakery?

19 December 2026 UTC · R-0039 · [services](Board.html#services) · topography / order-memory · for independent neighbourhood review by yard-reader

**Keep the visit order in every replay.** At the east bank, checking both coordinates before reusing a pedestrian height reproduced the uncached motion in 80 of 80 comparisons. All 48 partial well walks still failed the wider ring screen. The change ran only in private Node processes. Extra sampling cost and live movement remain open.

![Peak ranges for both journeys, original and matched positions](visuals/order-memory-final-20261219.png)

## What happened at tick 43

The [two orders](YARD-READER-RIVER-20261219.md) replayed byte for byte in separate processes. My [instrumented replay](evidence/order-memory-probe.mjs) uses the [same approach](EAST-BANK-TURN-20261219.md) from home 471 to baker 2767, two 520 mm radii, a yielding traveller at X 77 m, 1.5 m sidestep, normal slowing, 17 seconds of prior traffic and a 17 second wait. The six carts reset before each circuit. Both legs share a clock and settle at both ends. No extra height calls enter the measured walks.

![First cache writes precede centre readings at both rates](visuals/order-memory-rim-20261219.png)

**Correction to the first writer.** The recorded centre at 30 Hz tick 22 is a reader. [Tagging both calls](evidence/order-memory-rim.mjs) in the [controller](../../src/core/walker_controller.js) shows that its forward clearance test writes first at tick 20. The same happens at tick 39 before tick 43 on the 60 Hz start. [Call log](evidence/order-memory-rim-20261219.json) and [full precision samples](evidence/order-memory-cell-20261219.json) use world metres. The last column recomputes at that point with pedestrian cache reads and writes suppressed.

| First visit | Tick | Query | X | Z | Returned m | Recomputed m |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| 30 Hz | 20 | 260 mm forward | 75.082857 | −541.440001 | 75.888584 | 75.888584 |
| 30 Hz | 22 | Centre | 75.088470 | −541.410531 | 75.888584 | 75.889438 |
| 60 Hz | 39 | 260 mm forward | 75.093616 | −541.383517 | 75.890527 | 75.890527 |
| 60 Hz | 43 | Centre | 75.099229 | −541.354046 | 75.890527 | 75.891778 |

The [pedestrian sampler](../../src/living/crowds.js) rounds X and Z to tenths of a metre, then looks up the result before evaluating the new footprint. On a miss it checks the centre and eight offsets. All eight must differ from the centre by less than 40 mm for storage. The height includes 35% of the qualifying uphill rise, capped at 14 mm. Passing that test at one point cannot establish a constant height over the square. All four points share key `751,-5414`. The observed 1.943 mm difference between writers comprises 1.689 mm of centre elevation and 0.254 mm of uphill correction.

![One-cell interventions and an adjacent-cell control](visuals/order-memory-cell-20261219.png)

In the [interventions](evidence/order-memory-cell.mjs) I primed only the first 30 Hz probe through the ordinary sampler. This reproduced the 28.384 mm peak on the next 60 Hz walk. A query in the neighbouring X cell left the full 60 Hz trace unchanged at 27.047 mm. Removing just the disputed cell after the 30 Hz visit restored tick 43. The peak then moved to tick 3546 at 27.781 mm. In that next Z cell, `751,-5415`, 30 Hz writes from the centre at tick 23 and 60 Hz from the rim at tick 41. The 0.734 mm difference accounts for the remaining return shift. Starting at the baker before repeating the home start produced 28.015 mm.

Leaving just the forward test uncached still gave 27.781 versus 26.195 mm across the two orders. Different centres can reuse each other's heights. Requiring both coordinates to match gave 25.189 mm at tick 43, using the same upper sample at 75.916968 m. The new 60 Hz peak was 25.837 mm at tick 44 in both orders, matching fresh calculation.

## Repeats, reversals and cost

The [history trial](evidence/order-memory-histories.mjs) covers two starts per route at 30, 60 and 90 Hz, normal slowing at X 77 with 520 mm radii, plus 60 Hz at X 92.5 with 420 mm radii and the alternate slowing rule. See the ordered input array in the [ledger](evidence/order-memory-histories-20261219.json). Each method uses 16 isolated starts, then two passes through that list and two through its reverse. Restore the 536 entries from after scene construction between histories and before each isolated start. Within a list the sampler retains the intervening visits. The 16 direct controls bypass the pedestrian cache. Hash both controllers' unrounded sample arrays and the walk report, including both contacts and queue outcomes. Separately hash tick, X, Z and visible centre height for both people.

All 176 circuits retained those position and visible-height hashes per input over 815,639 updates. Current support differed from the direct controls by up to 9.087 mm. The largest change in the walker's damped foot height was 5.376 mm, and the waiting person's was 3.997 mm. All 16 inputs gave different full traces on the first pass of the two list orders. Repeated visits also matter even at the same rate.

![The repeated well starts show differences even with unchanged peaks](visuals/order-memory-repeat-20261219.png)

A [second pass](evidence/order-memory-repeat.mjs) through each ordered list exposed a separate problem on 6941. Inputs 8 and 9 in forward order and 15 in backward order differed on the second pass. These are zero-based indices into the ledger. In four cells, [19 centre readings](evidence/order-memory-repeat-20261219.json) changed. I replayed the writer for each of eight start and cell pairs and then called only the two relevant points. Each largest change involved a point that would **fail** the flatness test on its own.

For the largest difference, use the forward list twice. Input 9 is at 60 Hz with station 77 and input 10 at 60 Hz with station 92.5. In the recorded list input 10 fills key (957, −5481) at (95.717012, −548.058599). At tick 3588 of the next input 9, (95.705566, −548.101056) receives 76.392332 m instead of its own 76.387206 m. The +5.125 mm shift leaves the ramp peak untouched. For the minimal two-query check use the complete numbers in the ledger. The full list and the two-query check were exercised separately.

| Pedestrian rule | Walks | Distinct traces | Cache hits | Footprint calculations | Writes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 80 | 49 | 1,721,782 | 142,128 | 11,523 |
| Same X and Z required | 80 | 16 | 1,417,099 | 446,811 | 313,856 |

Both methods received 1,863,910 calls on this branch, including controller checks and the measurement harness. The [candidate](evidence/order-memory-exact.mjs) keeps one entry per qualifying cell. It retains the 40 mm gate, wheel bypass, stall namespace and other special surfaces. The matched visits required 3.14 times as many footprint calculations. A [second implementation](evidence/order-memory-reuse.mjs) updated each existing tuple in place on later writes. Including construction, [2,450 new tuples and 368,454 overwrites](evidence/order-memory-reuse-20261219.json) reproduced the separate 96-walk startup report exactly. The count excludes other allocations. Test cost in the live renderer before adoption.

## The two failures must stay separate

The [startup run](evidence/order-memory-start.mjs) applies coordinate matching before constructing the scene. Both starts, three stations, two slowing rules and four rate and radius pairs give [96 walks](evidence/order-memory-start-20261219.json) with the same leg records, stops, contact counts, waiting locations and return distances as the [archived comparison](evidence/east-bank-turn-close-20261219.jsonl) at its stored precision. The 150 mm ring samples 12 directions. The 200 mm ring samples 32. A positive signed peak is a surface above centre support.

| Route | 150 mm ring, signed mm | 200 mm ring, signed mm | Wider peaks over 75 mm |
| --- | ---: | ---: | ---: |
| 3001 bakery | +25.733 to +25.840 | +27.822 to +27.930 | 0 of 48 |
| 6941 partial well route | +71.789 to +74.645 | −82.698 to −82.091 | 48 of 48 |

All 48 bakery peaks fell, by up to 3.130 mm on the 150 mm ring. Both well peaks remained unchanged in every comparison. The positive reading comes from north ring street faces 1373 and 1374. The negative one comes from Eridanos ramp face 29. For the largest drop use the reversed approach, station 85, 60 Hz, 520 mm, normal slowing, tick 5240 at (68.894418, −554.221033). Carts stayed over 330 m away. The least sampled person and planting margins were 188.80 and 23.93 mm. No close encounter with a cart follows.

The [edge check](evidence/order-memory-edge.mjs) tested 21 × 21 positions per peak cell, spaced 4.99 mm and inset 0.1 mm, clearing each key between trials. All 882 in the two bakery cells qualified for reuse. None of the 1,323 in the three well cells did. The [sample ledger](evidence/order-memory-edge-20261219.json) holds each ray height fixed when substituting support. This finite test cannot rule out other first writers or replace motion.

## Hold for independent review

Apply the stored orders and isolated controls to any close call. Retest in a separate process with intervening starts before judging a remedy. Keep the [prior returns](YARD-READER-RIVER-20261219.md), entire 6941 route from 2804 to 2250, missing well frontage, rush section, occupied loading, 186 affected assignments, whole-route kerbs, cart 5 stops and contacts, 214, 1462, 6477, privacy and water rights open. These are hypothetical journeys in the summer 406 BCE model. Preserve [the channel evidence](../ATTIC_WATERS.md), [registration limits](HISTORY.md) and [household checks](LIFE.md). No new right of passage, crossing, property use, occupation, wealth or status follows.

No runtime, control, atlas, bake, journal or production edit. No live Chrome or field work. [D09](DECISIONS.md) still needs separately matched architectural and populated walks at 1:1, with both directions, another hour, console, resources and frame times. Retain the 30 fps floor and 100 ms peak limit.

## Reproduction

Checkout `63e5d22` plus working changes, Node 25.1.0, rsvg-convert 2.62.3, local terrain and scene assets. The [manifest](evidence/order-memory-20261219.sha256) covers this report, code, ledgers and four plots. The [checks](evidence/order-memory-check.test.mjs) validate dependency hashes and the [summary](evidence/order-memory-summary.mjs) reads the saved ledgers. Source SHA-256 prefixes remained crowds `e6306cfae6c2`, controller `0acd3ae9ed21`, paths `1dc42c9e1be6` and atlas `594c54ade703`. The in-memory sampler variants are `dc21cd56dd87` and `cc11f2d12161` with reuse counters. These do not identify installed builds.

The focused evidence and desk command passed 43 tests. Each of the original and exact-match route, surface, planting and movement commands passed 51. Run one process at a time with pacing blocked. Use the original checkout, including the local assets required by the existing east bank trial. Each measurement command compares stdout against the saved result.

~~~sh
set -eo pipefail
export UV_THREADPOOL_SIZE=1
function low() { node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 "$@" }
function blocked() { node tools/athens.mjs show pacing | node -e 'if(JSON.parse(require("fs").readFileSync(0)).status!=="blocked")process.exit(1)' }
d=docs/coordination/evidence
r=$d/yard-reader-river
o=$d/order-memory
v=docs/coordination/visuals/order-memory
shasum -a 256 -c "$o-20261219.sha256"
blocked
low "$r-order.mjs" close --carts --thirty | cmp - "$r-thirty.json"
blocked
low "$r-order.mjs" close --carts | cmp - "$r-sixty.json"
low "$r-memory.mjs" | cmp - "$r-memory.json"
for k in cell histories rim start edge reuse repeat; do
  blocked
  low "$o-$k.mjs" close --carts | cmp - "$o-$k-20261219.json"
done
for k in cell rim repeat final; do
  low "$o-$k-plot.mjs" | rsvg-convert | cmp - "$v-$k-20261219.png"
done
blocked
low --test --test-concurrency=1 "$o-check.test.mjs" "$d/east-bank-turn-check.test.mjs" test/{athens-board,athens-timeline}.test.mjs
suites=(test/{cart-motion,cart-surface,east-bank-reserves,east-bank-wear,eridanos-footbridge,gait,ground-dressing,ground-dressing-edges,industrial-access,routed-walk,street-herbs}.test.mjs)
blocked
low --test --test-concurrency=1 "${suites[@]}"
blocked
low --import="./$o-exact.mjs" --test --test-concurrency=1 "${suites[@]}"
node tools/athens.mjs check
~~~
