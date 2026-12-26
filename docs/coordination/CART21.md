# Plot 214 | return steering and cart clearance | 19 December 2026 PT

Services evidence only. The 520 mm walker, two stationary buyers, six carts, service durations and steering targets are simulation assumptions. They cannot establish traffic practice, street rights or conditions in summer 406 BCE. No production changes, moving crowd, loaded handoff, lighting review or D09 matched live Chrome proof. Keep the route open for independent review.

## What changed

The [prior return](YIELDJUDGE20B.md) identified a narrow cart gap in [YIELD20B](YIELD20B.md). The [rate adapter](evidence/cart21-replay.mjs) changes the [route clock](evidence/provision-final-bends.mjs) and [market replay](evidence/provision-market.mjs) in memory. Guidance, cap, minimum motion, eight-second stall, twenty-second yield and three-second final idle use the selected rate. The [traffic clock](../../src/living/living_traffic.js) stays continuous. Produce takes 360/60 s and bread 1333/60 s in either order. The longer stop ends with 666 full intervals plus 1/60 s at 30 Hz or 1999 plus 1/180 s at 90 Hz. The recorded first and second waits remain in 60 Hz units.

All [12 controls](evidence/cart21-rates.json) completed without recorded contact, including bread first at zero shift and produce first at −75, +4.610 and +40 m. The four 60 Hz motion records reproduce the original fixture. At +40 m the minimum sampled return gap to cart 1 measured 12.996, 12.475 and 25.373 mm at 30, 60 and 90 Hz respectively.

At 60 Hz the +40 m minimum coincides with the steering decision at tick 23185, before the next move. Starting at 34 m instead of 30 m brings the decision forward 182 frames while preserving [six steering targets](evidence/continuous214-trial.mjs#L39). All [eight paired runs](evidence/cart21-edge.json) cleared. At +40, +41, +42 and +46 m the original 12.475 mm gap widened to 155.390, 137.765, 129.073 and 68.471 mm respectively. The pivot miss changed from 159.56 to 157.58 mm within the 170 mm test tolerance.

The [independent replay](evidence/cartjudge21-result.json) extended the comparison through +50 m. The [boundary extension](evidence/cart21-boundary.json) added each integer +51 through +56 m at 60 Hz. All 12 cleared. The original 14.602–14.655 mm minimum became 22.153 mm at tick 23003 in every pair. The tight encounter now coincides with earlier steering. This small gap still needs an independent swept collision check between ticks and broader timing coverage before adoption. Cartjudge21 reviewed the initial series separately. The extension is submitted for review.

## Reproduce with the traffic slot

From the checkout root, compare stdout to the matching rates, edge and boundary JSON files. Tests read saved measurements only.

```sh
node docs/coordination/evidence/cart21-replay.mjs --carts --duty=.94
node docs/coordination/evidence/cart21-replay.mjs --carts --duty=.94 --edge
node docs/coordination/evidence/cart21-boundary.mjs --carts --duty=.94 --edge
node --test docs/coordination/evidence/{cart21,yield20b,yieldjudge20b,yield20,yieldjudge20}-check.test.mjs
node tools/athens.mjs check
```
