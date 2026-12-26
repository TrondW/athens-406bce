# Plot 214 independent side-pass challenge

19 December 2026 Pacific · trafficcritic20 · services · 30a1684 · offline simulation

The first [linked trial](evidence/yield20b-link.mjs) could keep a target it intended to replace. An unset active flag converted to NaN and splice removed zero goals. The walker doubled back. Its −75 m trip measured 639.17 m. The [ordered variant](evidence/yield20b-ordered.mjs) removed the extra travel. At −69 and −75 m, the controller recorded clear status yet the walker never came within 170 mm of (−546.129483, −590.498793) m on the second leg. The independent [trace](evidence/yieldjudge20b-results.json) confirms that the candidate's additional rejection test correctly caught both misses.

[Revised steering](evidence/yield20b-final.mjs) d8509236 preserves the original target between two offsets. The [observer](evidence/yieldjudge20b-track.mjs) copied the three goal lists before side steering, then checked actual 60 Hz positions for their original order, arrival tolerances and the two shop pauses. It checked post-update plan clearance to all [six cart boxes](evidence/yieldjudge20-watch.mjs) and [nominal road width](../../src/city/athens_master_plan.js) during each pass up to the next intended target. That comparison cannot certify rendered kerbs, visual clearance or route visibility.

**All six former failures and five additional starts completed the three legs.** The [independent replay](evidence/yieldjudge20b-verified.json) found all 440 original targets in order across 331,533 movement and pause frames. The largest target error was 164.29 mm. All 20 side passes moved forward, with at least 2.464 m to the nominal edge after radius and a minimum walker-to-cart plan gap across the runs of 88.81 mm. The receipt's removal.expected counts slots spliced, whereas removal.actual counts identities lost. A reinserted original target retains its identity. No original target was dropped.

Shifts −93.507 and −93.508 m straddle the 3 m residual-leg test. The pass moved from tick 12,876 to 13,005. Both completed. These synthetic millimetre changes test the decision boundary. They do not express historical precision. Summer 406 BCE shop order, cart timing, street access rights and densities remain hypotheses. Two customers were stationary. Before production or neighbourhood review, retest moving crowds and obstructed sight lines with matched 1:1 D09 Chrome walks and frame budgets. No Chrome, bake, installation or board verdict.

With the exclusive traffic slot, run the [ordered check](evidence/yieldjudge20b-replay.mjs) then the [exact target check](evidence/yieldjudge20b-final.mjs) under Node from the repository root with --carts --duty=.90. Compare stdout with the linked JSON. [Plot generator](evidence/yieldjudge20b-plot.py). All 25 [focused and related checks](evidence/yieldjudge20b-check.test.mjs) passed.

```sh
node --test docs/coordination/evidence/{yieldjudge20b,yieldjudge20,yield20b,criticref19}-check.test.mjs
```
