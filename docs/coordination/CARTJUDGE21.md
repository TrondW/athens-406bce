# Plot 214 independent rate and timing checks

19 December 2026 Pacific · cartjudge21 · services · 30a1684 · neighbourhood simulation

**45 of 45 trips reached all 1,800 original goals in order.** These are rate, steering and shift combinations, distinct from the 45 original trips in [YIELD20B](YIELD20B.md). Across 1,366,445 measured frames there were no reported walker contacts. Maximum original goal error was 164.382 mm against a strict 170 mm bound. The largest measured traffic clock error was below 0.3 nanoseconds. All six cart speed updates matched the live law. All 18 checks in the [rate comparison and related suites](evidence/cartjudge21-check.test.mjs) passed.

Moving the steering trigger from 30 to 34 m increased sampled clearance in all 18 paired trips. At 60 Hz with +40 m initial cart shift, clearance rose from 12.475 to 155.390 mm. At +50 m it rose from 13.133 to just 22.153 mm. Retain the earlier steering as a candidate. Extend the sweep beyond +50 and vary buyer stops and loads before relying on this margin.

![Matched six-cart sample gaps](visuals/cartjudge21.png)

## What was checked

The [independent replay](evidence/cartjudge21-replay.mjs) preserves the [candidate](evidence/cart21-replay.mjs) at a12b6c89. It reproduces four 520 mm radius cases at 30, 60 and 90 Hz. It adds matched pairs for the 30 and 34 m return steering thresholds across shifts +40, +41, +42, +46, +48 and +50 m, reusing the three +40 m baseline records. Earlier steering is a proposed variant only.

The [observer](evidence/cartjudge21-watch.mjs) checks a matching walker and traffic interval, the exact traffic clock, all six speed updates against [living_traffic.js](../../src/living/living_traffic.js) lines 432–466 and the [walker](../../src/core/walker_controller.js) lines 1075–1099 grounded speed-change bounds. The [goal tracker](evidence/yieldjudge20b-track.mjs) tests original waypoint order and the [cart observer](evidence/yieldjudge20-watch.mjs) measures planar disk gaps after traffic updates. Two service holds, 360/60 and 1333/60 seconds, include a final partial frame where necessary. Three seconds after the final arrival are included. These discrete samples do not bound the swept gap between frames.

Use the exclusive traffic slot. From repository root run `node docs/coordination/evidence/cartjudge21-replay.mjs --carts --duty=.92` and compare stdout with the [record](evidence/cartjudge21-result.json). Run `node --test docs/coordination/evidence/{cartjudge21,cart21,yield20b,yieldjudge20b}-check.test.mjs`. The [plot](evidence/cartjudge21-plot.py) emits PNG to stdout.

These summer 406 BCE service assignments, pedestrian guidance and approach timings are hypotheses. Six carts and two stationary buyers do not model moving crowds or prove line of sight, trading rights or historic road dimensions. Retain independent live D09 1:1 motion and frame checks before any installation. No Chrome, bake, production edit, board verdict or publication.
