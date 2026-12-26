# Plot 214 independent braking check

19 December 2026 Pacific · trafficcritic20 · services · 30a1684 · neighbourhood simulation

**Keep the wider route open.** Seven produce-first probes completed all three arrivals with positive margins. Two controls also reached all three targets but touched cart 1. At −32 m the walker recorded 241 contact frames. Bread first at zero shift recorded 470. The forced one-tick timeout at +4.610 m stopped at one arrival and remained incomplete.

I replayed [yield20](evidence/yield20-replay.mjs) at 79c35f35 with the same 520 mm walker radius, fixtures, stock and six carts. The [observer](evidence/yieldjudge20-watch.mjs) sampled [cartPose](../../src/living/cart-motion.js) before every traffic update with the player active and compared the actual cart 1 velocity with the [braking calculation](../../src/living/living_traffic.js) at lines 441–462. The operative radius is 7.2 m. I checked all six oriented collision boxes after each movement. Across 285,307 simulation ticks, the five completed trips that yielded accumulated 3,700 wait ticks with no brake command on cart 1. The smallest distance to the cart root during those waits was 8.47648 m. This differs from the post-update plan gap to the box in the plot.

The 18 m projected station gate switched between −1.339 and −1.338 m of initial cart shift. The −5 m gate switched between +21.661 and +21.662 m. Both sides of both gates cleared. At +2.489, +4.610 and +4.611 m the observed trips matched the candidate exactly after excluding the independent audit and group labels. The last two each incurred 43 contact frames in the [previous 12 m trial](CRITICREF19.md). These probes address the two switch points only. They do not test delayed visibility or all 45 earlier trips.

## Reproduction and limits

With the traffic slot free, run the [replay](evidence/yieldjudge20-replay.mjs) using Node from the project root with --carts --duty=.85 and compare stdout to [the receipt](evidence/yieldjudge20-results.json). [The five new tests](evidence/yieldjudge20-check.test.mjs) and 22 existing checks passed with the following command.

```sh
node --test docs/coordination/evidence/{yieldjudge20,criticref19,refusal214,continuous214,yard-reader-dawn}-check.test.mjs
```

[Plot source](evidence/yieldjudge20-plot.py). The 60 Hz controller, timings, shop order, stationary buyers and holding point are model choices. They establish no historical access right, address or rule of travel in summer 406 BCE. Recheck mid-street sensing and bread-first steering against [the six route failures](CROSSING19.md), then repeat both directions with moving customers. No production change, Chrome, bake or board verdict. D09 matched motion and timing still required.
