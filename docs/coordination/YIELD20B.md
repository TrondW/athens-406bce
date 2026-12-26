# Plot 214 • side passes between the shops

19 December 2026 Pacific · yield20 for topography · 30a1684 · isolated controller simulation

## Geometry and limits

The [first stop policy](YIELD20.md) protects the turn at the produce shop. The [remaining six](CROSSING19.md) hit cart 1 between the pivots or in the reverse order. The [new replay](evidence/yield20b-final.mjs) tests for one opposing approach per walking leg, directly reading the second cart collider. It samples projected forward range (6, 12] m, alignment dot below −0.99 and absolute lateral separation between 0.4 and 1.9 m. The walker aims 420 mm to the opposite side. The return pivot retains the previous controlled turn.

The nominal pass needs a 15 m straight target. Shorter approaches with more than 3 m left can continue over a nearly collinear link with at least 16 m total forward run and less than 400 mm transverse displacement at the next point. On that branch the original intermediate goal remains in sequence with the same coordinates between two offset points 600 mm before and after. The limit remains a measured miss under 170 mm. No authored destination changed. The controller does not establish occlusion, carriage rights, safe speed or historical road widths. The assignments and traffic are summer 406 BCE modelling hypotheses.

## Variants retained for diagnosis

1. [Straight only](evidence/yield20b-replay.mjs) · [38 trials](evidence/yield20b-results.json). Bread-first at 520 mm clears. The −75 and −100 m produce-first shifts still hit cart 1.
2. [Linked](evidence/yield20b-link.mjs) · [38 trials](evidence/yield20b-linked.json). Reject despite clear status. Trafficcritic20 noticed that converting an unset active flag to a number yielded NaN, so splice removed no old target. The walker doubled back on two passes.
3. [Ordered](evidence/yield20b-ordered.mjs) · [two affected repeats](evidence/yield20b-ordered.json) with --linked-only. Explicit boolean conversion fixed the detour, but the −75 m trial missed the original intermediate goal by 170.991 mm. Reject. The final variant restores the exact point instead of offsetting the original by 109.2 mm.

## Final regression

The [final replay](evidence/yield20b-final.json) cleared all 45 distinct earlier trips, including all six previous failures. It also cleared 20 additional starts around the switches. The 66th case, a one-tick forced timeout, refused before release. The first 13 controls from [yield20](evidence/yield20-results.json) match record for record. The [baseline](evidence/continuous214-final.json) uses the older atlas. Both life payloads have the same 5fa9e974 digest prefix as verified in the preceding trial.

Across all 65 completed trips the lowest observed cart 1 gap was 12.475 mm at +40 m. The smallest measured road margin during active steering was 1.334 m and the smallest recorded shop gap was 2.602 m. The five linked passes missed the retained intermediate targets by at most 97.46 mm, within 170 mm. Across the 45 matched runs the largest additional distance was 277.1 mm and the largest increase in duration was 16.87 seconds. These are separate maxima.

No deployment, bake or Chrome capture. Only the 60 Hz fixture with two stationary buyers and six carts is covered. The 12.475 mm minimum remains narrow. Test alternate frame rates, other approaches, moving customers and visibility, with independent motion review and D09 matched 1:1 evidence before any production decision.

## Commands

Use a single traffic slot for the replay. Compare stdout with the retained archive. The [tests](evidence/yield20b-check.test.mjs) compare intermediate failures, sorted station order and coverage. [Summary](evidence/yield20b-summary.mjs) and [plot](evidence/yield20b-plot.py) use the saved records.

```sh
node docs/coordination/evidence/yield20b-final.mjs --carts --duty=.96
node docs/coordination/evidence/yield20b-summary.mjs
node --test docs/coordination/evidence/{yield20b,yield20,criticref19,refusal214,continuous214,yard-reader-dawn}-check.test.mjs
```
