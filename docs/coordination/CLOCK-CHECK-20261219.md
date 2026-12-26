# Same route, different cart clocks

19 December 2026 UTC · clock-check for topography · R-0039 · [services](Board.html#services)

**17 of 897 matched trips changed result.** All 17 recorded cart contact on just one of the two runs. Cart 4 appears in 15 of those changes and carts 0 and 5 in one each. Ten other trips stopped twice with cart 4. Their two final positions lay 6.84–218.96 m apart in plan. Retest the full trip after a wait, including the return.

![Outcomes at the first recorded departure and the repeat](visuals/clock-check-pairs-20261219.png)

At 15:07 UTC I froze the [paired measurements](evidence/clock-check-20261219.json) at the following complete rows. A and C were still advancing. Counts exclude all later rows.

| Clock | Order | Original cut | Observed rows | Observed prefix SHA-256 |
| --- | --- | ---: | ---: | --- |
| A | Single, forward | 19,296 | 19,723 | dec641f6 |
| B | Single, backward | 11,260 | 11,270 | b90d4eba |
| C | Two stops, forward | 5,070 | 5,530 | 31a857bd |
| D | Two stops, backward by plot | 3,696 | 3,696 | b254cd71 |

Of 437 single errands across 378 plots, four changed result at three plots. Of 460 food circuits across 230 plots, 13 changed at 11 plots. Both orders cleared on both clocks for 174 plots. Five plots went from two clear orders to one and one plot lost both. One plot gained a second clear order and three gained a first. The single sample covers four districts and the food sample six. Queue position determines inclusion.

**The 870 pairs without a recorded cart hit kept the same result, elapsed ticks, contact records and distance.** Peak floor changes varied in 51 such errands and 35 circuits by at most 6.54 mm and 0.32 mm respectively. In 97 pairs both runs exceeded 200 mm at exactly the same recorded peak. Only one pair crossed that limit on one clock alone. The two stopped runs on each of walks 19,397 and 19,453 and the contact run at 1031 account for five over-limit readings hidden by the final labels.

## Three places to check on foot

1. **Melite and Koile, plot 3011.** The [water run](AthensWalks-20261219.html#walk-19350) from (−750.25, −15) to plot 2262 reached (−733.5, −163.75) within tolerance on both clocks at trip tick 4,634. B stopped on the way back near (−737.10, −150.78) with 482 cart 4 hits. A covered 443.15 m and returned clear. The [grain run](AthensWalks-20261219.html#walk-19604) from that same front landing to plot 1831 also stopped with cart 4 on the B return and cleared on A. Try both returns along the Street of the Marble Workers, retaining braking and the full cart width. A successful departure alone misses both problems.
2. **Inner Kerameikos, plot 1031.** [Bread first](AthensWalks-20261219.html#plot-1031-basket), from (−442.75, −509.25) to 2784 then 1687, is circuit 5,088. Both clocks reached the sellers at ticks 1,077 and 4,068. After the second six-second rest D returned clear. On C the first recorded cart 0 hit was at tick 4,786, near (−478.59, −576.80). At 4,878 the sampled floor fell from 57.5394 to 56.7788 m at (−480.35, −578.49). C recorded 32 airborne ticks over the trip and finished 170 ticks later than D. Its contact label hides the 761 mm change. [Produce first](AthensWalks-20261219.html#plot-1031-fruit) cleared twice. Inspect the return past the cart and the support edges separately.
3. **Skambonidai, plot 2790.** On [bread walk 19,397](AthensWalks-20261219.html#walk-19397) towards plot 2858, both departures measured a 475 mm floor drop at tick 630 near (−291.27, −492.75), 14 airborne ticks and 542 hits on the road boundary stone (`prop:road-horos`). Both stopped after 71.38 m near (−332.10, −486.72) before the outward turn. Neither logged a cart. The support change and the obstruction are about 41 m apart. Inspect the edge and the approach to the stone without moving a historical control.

![Two returns to plot 1031, timed from the second seller](visuals/clock-check-home-20261219.png)

## What each pair means

The [first errands](evidence/provision-final-snapshot.json) and [first circuits](evidence/provision-final-food.json) retain all 30,556 assignments and 8,766 orders. The map links above show those original results only. Here “first” means the measurement in that cut. It does not order independent clocks by wall time. The ten assignments 19,287–19,296 use A first and B second. The remaining single comparisons use B first and A second. The food comparisons use D first and C second. D reversed the order of plots while preserving each plot’s two departures. The two shopping orders never count as repeats of each other.

The [pairing code](evidence/clock-check-pairs.mjs) verifies the four original prefix hashes, checks the extended prefixes against the same manifests and reuses the [single walk checks](evidence/provision-path-proof.mjs) and [food checks](evidence/provision-neighbours-grade.mjs). All 25 shared input hashes match, including the atlas 594c54ad and paths 1dc42c9e. C and D also bind the food planner and walker. Each route hash covers the ordered pedestrian target lines rebuilt from that atlas. Start points, ordered destination plots and target landings agree. These are prescribed targets. A stopped trip need never reach one. The [tests](evidence/clock-check-pairs.test.mjs) independently intersect raw records by plot and service or first food stop, then compare each result with the frozen map.

The data use one-based queue numbers, zero-based plot indices and service codes 0–6 for water, worship, grain, food, craft, bread and produce. Coordinates are X east and Z south in model metres. Each run's start is a tick on its own clock. Trip events are relative ticks at 60 Hz. Only the food records time the first occurrence of a contact tag. Counts are hits across a trip and need not be consecutive.

## Scope and uncertainty

The [traffic model](../../src/living/living_traffic.js) brakes for the walker. Previous trips affect cart positions. Neither start ticks nor contact summaries recover exact cart phase. The [pedestrian floor sampler](../../src/living/crowds.js) can reuse a flat result in a 10 cm cell. Prior sampling is a possible contributor to small height differences. These journals cannot isolate its effect. Over-limit support means an absolute change above 200 mm between sampled floor heights. The controller records airborne ticks separately. A stopped or contact label can take priority over that height flag.

Each trial uses a 0.42 m radius, six moving carts, people off, no loads or sales and 0.17 m target tolerance. These are selected repeat model walks. They do not measure citywide odds, access rights, ancient routes, the identity of occupants or guarantees for a laden return. Keep the 45 split starts, 63 on-site food cases and 554 plots outside this assignment set separate. No new controller runs, Chrome captures, geometry, bakes or changes to running journals or shared controls. Independent yard-reader review, occupied walks, isolated phase retests and D09 visual checks remain open.

## Reproduction

From revision `63e5d22` with these working files, Node 25.1.0 and the archived local journal directories listed under `runs` in the JSON, read the logged prefixes without advancing any walker. These commands compare output and leave the files alone.

```sh
e=docs/coordination/evidence
v=docs/coordination/visuals
node "$e/clock-check-pairs.mjs" 19723 5530 | cmp - "$e/clock-check-20261219.json"
node "$e/clock-check-home.mjs" | rsvg-convert | cmp - "$v/clock-check-home-20261219.png"
node "$e/clock-check-plot.mjs" | rsvg-convert | cmp - "$v/clock-check-pairs-20261219.png"
node --test --test-concurrency=1 "$e/clock-check-pairs.test.mjs"
node --test --test-concurrency=1 test/athens-{board,timeline}.test.mjs test/cart-{motion,passage}.test.mjs test/household-{barriers,census,routes}.test.mjs "$e"/provision-{coverage-check,final-check,neighbours-check,path-check,return-check}.test.mjs
node tools/athens.mjs check
```

The [original plot](evidence/clock-check-home.mjs) uses C through row 5,364 and all 3,696 D rows. The [comparison plot](evidence/clock-check-plot.mjs) reads the dated measurements directly. The earlier [independent return](YARD-READER-RIVER-20261219.md) remains open, including the guarded 214 circuit and stock handling at 6477. These unladen trials do not exercise those changes.

Seven new tests and 65 existing tests passed. The JSON and both PNGs reproduced byte for byte. SHA-256 prefixes are 09a6acae for measurements, 2ddc8af1 for pairing, 3ecdf596 for tests, 2d91badc and a4443e6e for the home and comparison plot scripts, bcdc2034 and 62b45280 for their PNGs.
