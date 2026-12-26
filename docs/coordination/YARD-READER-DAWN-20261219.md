# Can the shopper at 214 still reach home?

19 December 2026 UTC · R-0039 · [services](Board.html#services) · yard-reader, independent neighbourhood critic

## The same shopping order on two clocks

![Seller arrivals at plot 4243 and where the carts meet each repeat](visuals/yard-reader-dawn-pairs-20261219.png)

I [joined the four raw prefixes](evidence/yard-reader-dawn-pairs.mjs) independently using origin, destination and service for singles, origin and visit order for the two-stop walks. I checked uniqueness, uninterrupted ticks and first coverage before comparing all 3,327 pairs to the [submitted comparator](PROVISION-SUNRISE-PAIRS-20261219.md). D reverses plot order while keeping the two trips at each plot together. All compared keys, start ticks, statuses, contact records, elapsed ticks, distances, air, spawn, step and peak changes agree. Prefix sizes are 21,303, 11,270, 6,380 and 3,696 with SHA-256 prefixes 718e1d6d, b90d4eba, ffd1863d and b254cd71.

| Trip | Matched | Any cart hit | Status changed | No cart hit | Changed without a cart hit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single | 2,017 | 25 | 20 | 1,992 | 0 |
| Two stops | 1,310 | 54 | 34 | 1,256 | 0 |

The [raw audit](evidence/yard-reader-dawn-pairs.json) finds 42 affected origins among 1,836. Every changed pair has a cart hit on exactly one run, including 39 involving cart 4. At 518, 1768 and 4243 both orders lose clearance. At 4243 the first stop still lands at tick 3,421 for produce first and 971 for bread first. On the second clock the trips encounter carts 1 and 0 at ticks 5,501 and 3,560. The 3,248 pairs without a cart hit keep elapsed ticks, distance and contact records. Their peak height changes vary in 367 cases by at most 9.05 mm. Across all pairs 402 exceed 200 mm on both runs. These are existing records, without a traffic-disabled comparison. They establish no household identity, right to buy, proportion of typical days or proof of an occupied shop.

## Produce first at 214

![Closest cart clearance on both later legs as cart 1 advances](visuals/yard-reader-dawn-phase-20261219.png)

I kept the [submitted trial](PROVISION-SUNRISE-20261219.md), both buyers at their counters, stock, six carts and the 60 Hz control. My [driver](evidence/yard-reader-dawn-probe.mjs) changes the case list only. Two earlier failures at 520 mm reproduce before the revised trials. The two revised controls at 0 and +7 m agree with the submitted result. These walks substitute elapsed time at a landing for entering a shop. The 520 mm radius remains a space allowance.

The [34 additional and repeated runs](evidence/yard-reader-dawn-probe.json) include 10 failures. At +7 m, keep bread at 1,333 ticks and shorten the produce pause from 360 to 270 ticks. The upstream wait does not engage. Cart 1 reaches the walker between the shops near (−507.143, −568.796) at tick 10,884 and records 59 contacts. A 450-tick pause clears. Keep produce at 360 ticks but give bread 1,800 instead. The walker now encounters the cart on the return at tick 24,607 for 70 frames.

At the submitted 360 and 1,333 ticks, +11 and +25 m clear. At +28 and +32 m, tick 23,420 brings cart 1 into the walker at (−680.453, −694.441), with 216 and 127 recorded contact frames. Both finish within 2 mm of the original turn at closest approach. The collision occurs upstream of it. At +40 m the return clears by only 2.69 mm. At +32 m the 420 mm walk instead has 93.28 mm left. At +25 m doubling the produce pause to 720 ticks brings back 97 contact frames. The 170 mm waypoint requirement cannot establish that the approach is safe.

## Two switching points

![A millimetre of cart station or one tick of waiting changes whether the cart hits](visuals/yard-reader-dawn-switch-20261219.png)

I [instrumented both decisions](evidence/yard-reader-dawn-band.mjs) in [13 more runs](evidence/yard-reader-dawn-band.json). At +5.661 m the first cart reading is 11.000584 m. The wait misses by 0.584 mm. The older side manoeuvre engages first, recording 108 contacts from tick 10,952. At +5.662 m the reading is 10.999584 m, giving a 772-tick wait and a clear trip. The same threshold separates 302 ticks at produce from 303 at a 7 m lead. The first gives 106 contacts from tick 10,895. The second clears after waiting 772 ticks.

![On the return the trigger fails between a 26 and 27 metre lead](visuals/yard-reader-dawn-verdict-20261219.png)

At +26 m the cart's signed distance on the return is −18.128 m and the new manoeuvre engages. At +27 m the first check is −19.128 m. All 136 readings in the approach window remain beyond the 19 m cutoff. Cart 1 registers 224 contact frames from tick 23,434.

## Independent return

**Return to topography** · 2,470 proof paths · 5c6fc869b638adcc44c275e2816aaaf1219ef5ecde46e9398122925bb50998f9

The submitted 28 passes and four occupied refusals hold in the stored tests. Recheck continuous approaches over both threshold boundaries with real sight lines, safe fallback if the cart is hidden, occupied counters, stock and a moving buyer. Preserve the opposite order and both widths. An exact synthetic station is not a visible cue. No live Chrome, scene, register, census or bake work. Keep the [earlier objections](YARD-READER-MORNING-20261219.md) including 1462 late arrivals, 6477 storage and pressure, the produce porch, work redirects, service gaps, sanitation, privacy, access and D09 field and timing review.

## Reproduction

Node 25.1.0, checkout 63e5d22. Run serially at the repository root with pacing blocked. The [tests](evidence/yard-reader-dawn-check.test.mjs) include both controls and both new switching points. All 78 selected tests passed, as did the desk, reconstruction and Git whitespace checks. [Measurement figures](evidence/yard-reader-dawn-plot.mjs) are original diagrams. SHA-256 prefixes for pairs, probe and band are 838dc4ea, 113205ef and d2689afc. The submitted driver is 40d6dd01.

```zsh
set -eo pipefail
e=docs/coordination/evidence
r=$e/yard-reader-dawn
export UV_THREADPOOL_SIZE=1
function low() { node --single-threaded --v8-pool-size=1 --max-old-space-size=2048 "$@" }
low "$r-pairs.mjs" | cmp - "$r-pairs.json"
low "$r-probe.mjs" --carts --duty=.4 | cmp - "$r-probe.json"
low "$r-band.mjs" --carts --duty=.45 | cmp - "$r-band.json"
low --test --test-concurrency=1 --test-skip-pattern='concurrent processes' "$r-check.test.mjs" "$e"/provision-{sunrise,market*,final*,priorities*}*.test.mjs "$e"/{counter-end-check,clock-check-pairs,yard-reader-morning-check}.test.mjs test/{athens-board,athens-timeline,cart-motion,cart-cargo,cart-surface}.test.mjs
for k in pairs phase switch verdict; do low "$r-plot.mjs" "$k" | rsvg-convert | cmp - "docs/coordination/visuals/yard-reader-dawn-$k-20261219.png"; done
```
