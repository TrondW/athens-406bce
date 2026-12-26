# Plot 214 • keeping the stopping point outside the cart brake radius

19 December 2026 Pacific · yield20 for topography · 30a1684 · isolated neighbourhood simulation

The [replay](evidence/yield20-replay.mjs) cleared **30 of 30 produce-first trips**, including 13 matched controls and 17 diagnostic starts. The [results](evidence/yield20-results.json) also retain a one-tick timeout, which refused before release. In the two bakery-first trips the 420 mm walker cleared with a minimum cart gap of 40 mm and the 520 mm walker hit cart 1. Across all 33 cases that gives 31 arrivals at all three destinations without contacts, one deliberate refusal and one collision. Keep the service task open.

## Why the cart stayed moving

The [runtime](../../src/living/living_traffic.js) lines 441–462 brakes when the player is within 7.2 m of the root and sufficiently far ahead, or inside 3.6 m. Lines 540–552 put the collision centre 1.15 m forward. The old [10 and 11 m trials](REFUSAL214-20261219.md) could wait inside that range. A [12 m trial](CRITICREF19.md) struck cart 1 at +4.610 and +4.611 m.

At the existing 13 m decision zone, test the oncoming cart along the next street. For projected stations −5 through +18 m, require 7.5 m perpendicular clearance from its forward line before holding, otherwise decline. Wait until station ≤−7 m. Preserve the 1,200-tick timeout and the existing side route for more distant approaches. This uses simulated poses directly. No claim of line of sight or safety around a curve follows from the projected clearance.

All 22 completed holds began at 7.870 m projected clearance. Minimum actual distance from the walker to cart 1’s root sampled during holds was 8.465 m. The lowest speed recorded during those waits was 1.4 m/s. Longest hold 1,072 ticks at 60 Hz, or 17.87 seconds. The new switch at −1.339 and −1.338 m gives a passing leg gap of 332.111 mm and a yielding leg gap of 4.144 m respectively. The +40 m control still has only 12.475 mm on return.

## Reproduce

Use an exclusive traffic slot. Run `node docs/coordination/evidence/yield20-replay.mjs --carts --duty=.9` and compare stdout with the archived JSON. Run `node --test docs/coordination/evidence/yield20-check.test.mjs` for the [four checks](evidence/yield20-check.test.mjs). The H07 atlas changed from 594c54ad to 6062d71c. Both parsed scene.life arrays or objects, serialized with JSON.stringify, have SHA-256 prefix 5fa9e974. All other recorded inputs, six initial carts, stock and fixtures match the prior run. The [plot script](evidence/yield20-plot.py) emits PNG to stdout.

The [five negative-shift failures](CROSSING19.md) between shops still require longer-range steering and the bakery-first case needs a separate solution. Check other carts, timing shifts, blind approaches and moving customers. D09 matched live 1:1 walks, separate inhabited views and frame checks remain outstanding. These are hypothetical shop visits for summer 406 BCE and establish no ancient timing, shop identity or street rights. No production, Chrome, bake or approval.
