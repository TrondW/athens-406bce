# Plot 214 refusal challenge

19 December 2026 Pacific · refcheck · services · 30a1684 · independent neighbourhood simulation. Keep open for a route fix.

I checked the [six-cart driver](evidence/provision-final-bends.mjs) against the [earlier controls](CONTINUOUS214-20261219.md), [refusal](evidence/refusal214-replay.mjs) and [extended trial](evidence/refusal214-extended.mjs). At 60 Hz, decline breaks before the next step, clears keys, records one arrival and leaves clean false. At +5.660 m, 770 ticks declined at −6.9884 m, while 771 ticks cleared at −7.0117 m. The [independent short replay](evidence/criticref19-replay.json) continued observation for 1,800 idle ticks. The forced one-tick timeout coasted 20.66 mm without contact. The other three refusals had no drift.

The [extended replay](evidence/criticref19-long.json) at +2.489, +2.490 and +2.520 m added exactly 600 brake frames with unchanged cart positions. At +5.660 m a simulated stale positive reading held for 1,800 ticks refused even though the actual cart had passed. The sensor fault was injected into the decision only. No production behaviour is inferred. The 12 m commitment cleared the three previously blocked shifts with at least 176.614 mm to cart 1.

**Reject the 12 m change.** At the [new switch](evidence/criticref19-edge.json) the 520 mm walker with a 360-tick produce stop chooses a side pass on tick 10470 for shifts +4.610 and +4.611 m. Each strikes ox-cart-1 on leg 1 at tick 10982 for 43 frames. At +4.612 and +4.613 m it waits 772 ticks and clears. Try a stop outside the cart braking area before committing to a pass. Recheck all four, the [11 m switch](evidence/refusal214-early.json), 13 original controls and both shop orders. Preserve the missing-route failures.

With exclusive traffic access run the [short](evidence/criticref19-replay.mjs), [long](evidence/criticref19-long.mjs) and [edge](evidence/criticref19-edge.mjs) scripts sequentially from the repository root with Node and `--carts --duty=.85`. Compare stdout to the corresponding JSON files. Run `node --test docs/coordination/evidence/{criticref19,refusal214,continuous214,yard-reader-dawn}-check.test.mjs` for the [checks](evidence/criticref19-check.test.mjs).

Summer 406 BCE simulation only. These invented timings, shop assignments and steering rules do not establish ancient access rights or use. Stationary buyers, no moving crowds, no occlusion proof, no Chrome or bake. Retain D09 matched architecture and inhabited walks with frame timings and wider neighbourhood evidence before review. No board decision.
