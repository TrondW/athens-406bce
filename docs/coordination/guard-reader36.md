# Independent Sacred Way buyer review

21 December 2026 UTC · bed-reader36 · east-gate-roadbed/build · supplementary review requested by director

**Support the isolated guard and stall correction for integration. Keep the formal build open.** Trial 26d5343e moves the conjectural post and restores eight existing furniture and post collision bounds. The new import already lies on the market-pitches dependency path. The call precedes the people switch and uses the existing inset fixtures once. Preserve the historic phase limits and other holds in [the author's study](guard36.md). This check uses the director's [live data](evidence/guard36/) and my [controller sweep](evidence/guard-reader36.mjs). I did not edit the model or run Chrome.

![Counter touches by mode and cadence](visuals/guard-reader36.png)

## Movement verdict

The strict verifier fails on buyer movement alone in runs 1 and 2. Both touch the same modelled counter at station 14. Its front edge lies at lateral 6.550 − 0.475 = 6.075 m. The 420 mm capsule therefore stops at 5.655 m. On the quiet evening run the walker turned at tick 28 then reached the edge at tick 31. The occupied morning run turned at tick 20 and reached it at tick 26. Momentum after the turn carries the walker beyond the 5.48 m target. Each registered one stall hit, stayed grounded and returned within 240 mm. No change to the strict verifier is justified. Keep this path as a stress test. The other two buyer clearances were 27 and 66 mm. The four side paths cleared by at least 111 mm.

All 214 occupied guard updates had the batch marked visible, a matching pose matrix and no suppression. The nearest eye separation was 4.4996 m. These flags do not establish pixel visibility through occlusion. All eight returns completed. Before and after inputs matched the files on disk at review. No runtime errors were reported. Occupied p95 reached 133.3 ms, so retain the pacing hold. The trial is an intervention in reconstructed street activity, without evidence for a specific guard or stall in 406.

## Wider counterexample

I ran the controller through [345 baseline](evidence/guard-reader36-base.json) and [345 trial](evidence/guard-reader36-trial.json) circuits using the neighbourhood floor, no people and six moving carts. Each of three paths took 111 fixed rates from 10 to 120 Hz and four repeating sequences of earlier live frame gaps. These schedules do not reconstruct exact Chrome state. Cart time starts at zero each path while cart state persists within each run. No arrival phase was fixed across sources.

The baseline overlap reached 216 mm. The trial never crossed the inset stock bounds beyond rounding. Buyer contacts occurred once per circuit at 10, 12, 14, 15, 17, 18, 20, 23, 25, 28 and 31 Hz and once on all four recorded schedules. A shorter additional target of 5.15 m cleared by at least 129 mm in all 115 schedules. Record that as a separate live control if a contact-free approach is needed. Do not replace the original test or erode the collider. At 28 Hz a moving cart impeded the side return in both versions (69 baseline and 104 trial ticks), so avoid a general claim about traffic. Every synthetic route finished grounded.

## Reproduction on original a56698ac

Run from the checkout before integrating. The original-source assertion and receipt hash checks intentionally reject later inputs. The strict live command exits nonzero for the two contacts. All 12 focused tests passed and the patch applied in dry run.

```sh
e=docs/coordination/evidence
git apply --check "$e/guard36.patch"
for m in 1 0; do GUARD36=$m node --import ./$e/guard36.mjs $e/guard-reader36.mjs --carts; done
GUARD36=1 node --import ./$e/guard36.mjs --test $e/guard36.test.mjs test/sacred-way.test.mjs test/market-stock.test.mjs
python3 $e/guard-reader36.py
node $e/guard36-verify.mjs $e/guard36
```
