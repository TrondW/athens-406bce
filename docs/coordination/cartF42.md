# A stalled walker keeps an ox cart stopped

21 December 2026 UTC · eastpair39 for topography · services trial F · isolated controller study

![Five matched starts](visuals/cartF42.png)

**The cart is braking correctly.** The [Marble Workers cart](../../src/city/cart-routes.js) uses a zero lane offset. The [pedestrian guide](../../tools/pedestrian-line.mjs) adjusts the Peripatos and part of the Panathenaic Way but leaves that street on axis. The [automatic brake](../../src/living/living_traffic.js) holds when the active walker is within 3.6 m of the cart origin, or within 7.2 m and sufficiently far ahead. The walker keeps aiming through the stopped obstacle. Movement below 0.2 mm for 481 consecutive frames terminates the [census](../../tools/household-census.mjs).

I reproduced the [integrated A/B/C trial](evidence/service42.mjs) through trip 131 with every recorded row unchanged. [Contact traces](evidence/cartF42-control.jsonl) give first touch in the cart's frame after the next traffic advance. The 0.42 m capsule meets the side at 0.94 + 0.42 = 1.36 m on row 67, the front at 2.45 + 0.42 = 2.87 m on rows 93, 104 and 131, and the rear near −2.87 m on 107. Residual speeds at the last samples are below 1.5 × 10⁻¹⁴ m/s. One update of cart motion accounts for millimetre-scale differences. The [separate Sacred Way trace](evidence/cartF42-sacred.jsonl) records a side contact at 1.36 m. Row 41 slides across for 58 frames, then completes. Neither case calls for disabling braking or narrowing a collision box.

## Matched trials

[Replay](evidence/cartF42-test.mjs) restores six recorded start phases, turn states, directions and speeds before each independent round trip. It uses the ordinary walker, six moving carts, collision, time budget, turn, jump, contact and completion tests. Matched controls reproduce the original stop, ticks and contact observations. The harness separately checks two vertical metrics to one micrometre because independent runs showed differences of a few nanometres. The census classifier itself remains unchanged.

The [initial short offsets](evidence/cartF42-short.jsonl) transferred conflicts to the next bend. A [longer offset](evidence/cartF42-test.jsonl) on one side still grazed a returning cart at X −616.29. The [two-side study](evidence/cartF42-mixed.jsonl) cleared all five matched trips at three offsets. Do not install that version. Its side switch at 330 m is unsuitable for through trips and its 540 m cutoff exposes the western run. In a [continuous 150-trip replay](evidence/cartF42-continuous.jsonl), row 71 stops farther west. The matched result is evidence of local passing room only.

```sh
node docs/coordination/evidence/cartF42.mjs --controls --limit=131
node docs/coordination/evidence/cartF42.mjs --controls --sacred --limit=41
node docs/coordination/evidence/cartF42-test.mjs --mixed --modes=0,1.44,1.48,1.52
node docs/coordination/evidence/cartF42-chain.mjs --mixed --limit=150
```

Keep services open for a continuous rerun, other phases, loaded approaches, field comparison and independent review. No production edits. These are pedestrian choices under walker controls, with no historical traffic rule inferred.
