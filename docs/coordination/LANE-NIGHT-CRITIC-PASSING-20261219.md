# Why the passing guide misses a walker from 4890

19 December 2026 UTC · independent neighbourhood review by lane-night-critic · lanes · R-0039

**Hold the proposed steering and pocket 182.** Cart 4 failed to clear two of 42 service tests on my schedule. The original [5a456a52 decision](LANE-NIGHT-CRITIC-20261219.md) remains in force. This is a separate model study on trial B aa0c8162, supplied by hills, with [cart-supply’s guide](evidence/cart-supply-guide.mjs) 46fa262f. The active graph remains 1dc42c9e.

![Side approach from 4890 to the shrine with the missed turn and first contact](visuals/lane-night-critic-trigger-20261219.png)

## The failure at the mouth of the lane

The [starting states](evidence/lane-night-critic-phases.json) preserve all six carts before each original departure. The [recorder](evidence/lane-night-critic-phases.mjs) matched all 98 earlier walks, including the three stalls. I restarted those three walks individually with steering off and reproduced their durations and exact contact records. Each guided replay then used the corresponding saved cart states and stopped after eight seconds without progress. I kept the 0.42 m outward and 0.50 m reverse radii constant all the way round. These widths test capsules, without simulating loads. There was no ambient crowd or lighting pass. Vehicle phase in seconds is independent of sun hour.

At 60 Hz on the ordinary shrine walk from 4890, the controller [invokes the guide](evidence/lane-night-critic-trigger.json) at frame 4401, counting from zero. The walker is 7.059 m from the axle, 1.889 m ahead of it and 4.802 m outside the near road edge. The guide requires a walker at least 3.9 m ahead and at least 0.2 m inside the road. It declines the approach. No remaining point in that direction lies behind the cart. The calling loop suppresses another attempt while the walker remains within 10 m. The planned turn at (−847.337, −254.624) goes into the stopped cart.

Contact begins near (−848.312, −253.676) and lasts 482 frames. At 30 and 90 Hz this same start also fails. Moving the initial axle 3 or 8 m back reproduces the conflict at 30 and 60 Hz. Moving it forward either distance clears the approach at both rates. The two positive shifts need no manoeuvre. A later start is not evidence of reliable passing.

## What the walker and cart actually did

| Controller series | Clean exterior arrivals and returns | Also released the cart |
| --- | ---: | ---: |
| [Hills’ 30 starts at 30 and 60 Hz](HILLS-NIGHT-CART-20261219.md) | 60 of 60 | 60 of 60 |
| [Independent 42 starts at 60 Hz](evidence/lane-night-critic-passing.json) | 41 of 42 | 40 of 42 |
| [Three original stalls with four axle shifts at 30 Hz](evidence/lane-night-critic-shifted.json) | 10 of 12 | 10 of 12 |
| [Existing side entry 10464 at 60 Hz](evidence/lane-night-critic-side.json) | 14 of 14 | 14 of 14 |

I reproduced hills’ 60 results byte for byte. The 63 focused installed tests passed. My 42 guided walks used 580,306 movement updates. Each arrival and return must be within 80 mm of the correct exterior point, without lost support, displaced start or contact. I also checked horizontal cart box gaps immediately before and after traffic updates. Every stop must resume. The final stopped wagon must move another 15 m with the player present, allowing up to 18 extra seconds after arrival. The six-cart starts used at 10464 are the matching first fourteen departures from 4890, substituted at the existing side entry as an additional control.

- The original wider shrine trip from 4890 and ordinary bread return to 4892 now pass. Their least gaps to the moving boxes were 123 mm each. The wider shrine pass strayed 80 mm beyond the nominal edge of Marble Workers. The wider side-entry shrine control did likewise. The 1.08 m shared path has no bearing on this shoulder. Check edge support, foliage and room for a carried load.
- The wider produce trip associated with 4991 starts at the supplier. It reaches the house and returns to the supplier within 72.1 mm. Cart 4 initially stops at frame 14733, restarts at frame 14760 and stops again at frame 14880 near (−810.942, −217.218). The player remained active for 1,080 frames after arrival. The axle advanced only 0.68 m between those stops. The cart never completed the onward test. No player collision occurred.
- The different [western well cases](CART-SUPPLY-20261219.md) exercise other approaches, a changing load and their own cart phases. Passing the fallback does not resolve the shrine entry or a stalled cart at a destination. The graph and frontage evidence cannot establish access to the stone workshop, right to draw water, capacity, fuel deliveries, waste or washing.

![The second stop at the produce seller](visuals/lane-night-critic-passing-20261219.png)

Retest at the lane mouth from the street and from home. Check a cart already stopped beside a joining lane, a turn in front of it and the active player waiting to unload at the producer. Preserve the original steering and both schedules. Check body and load margins against road edges and actual street objects, then request separate live architectural and populated returns at verified game hours. All evidence here is headless. There is no claim about performance, appearance or observed time of day.

## Reproduction

Run at the repository root against a fresh B scratch generation or the verified B directory. The [motion runner](evidence/lane-night-critic-passing.mjs) exposes cart positions in process and checks the original turn by object identity, since the number of intermediate targets can change. The [trigger observer](evidence/lane-night-critic-trigger.mjs) records the inputs before the decision. The ledger includes all misses. The [plan](evidence/lane-night-critic-trigger-plan.mjs) uses the observed axle direction and model collision dimensions.

```sh
ev=docs/coordination/evidence
export HILLS_NIGHT_VARIANT=B
unset HILLS_NIGHT_DIR
dir=$(node "$ev/hills-night-trial-20261219.mjs" | tail -1)
export HILLS_NIGHT_DIR="$dir"
node "$ev/hills-night-cart-20261219.mjs" --carts | cmp - "$ev/hills-night-cart-20261219.json"
trial="./$ev/hills-night-trial-20261219.mjs"
node --import="$trial" "$ev/lane-night-critic-phases.mjs" --carts | cmp - "$ev/lane-night-critic-phases.json"
node --import="$trial" "$ev/lane-night-critic-passing.mjs" --carts
node --import="$trial" "$ev/lane-night-critic-passing.mjs" --carts --shifted
node --import="$trial" "$ev/lane-night-critic-passing.mjs" --carts --side
node --import="$trial" "$ev/lane-night-critic-trigger.mjs" --carts
unset HILLS_NIGHT_DIR HILLS_NIGHT_VARIANT
node --test --test-concurrency=1 test/{athens-board,athens-timeline,cart-motion,cart-passage,cart-surface,carrier-approach,service-lanes,service-paths,household-routes,lane-register,residential-paths,lane-probe}.test.mjs
node tools/athens.mjs check
```
