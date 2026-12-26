# Pass west of the Acropolis

20 December 2026 Pacific · shops-dec20 · advisory for lanes · 87fd175 plus local work

The produce counter seeded from the Panathenaic Way lies across the parallel 2.7 m foot pass. The [proposed change](evidence/pass-fix20.patch) moves the entire pitch 3.538 m northwest from (−236.724, −69.972) to (−239.80, −71.72). Retain the same orientation, scale and stock. The street and counter are modeling choices. Neither the exact road width nor the trade is established for summer 406 BCE.

![Modeled pass and two approaches](visuals/pass-fix20.png)

## Four positions tested

| Position | Evidence |
|---|---|
| [−239.58, −70.73](evidence/pass-fix20-inset.jsonl) | Passes the fitted geometry test but still gives 71 and 72 contacts at −1.35 m. |
| [−240.03, −70.85](evidence/pass-fix20-wide-trace.jsonl) | Seller walks off the side of the three-step entry at Z −69.477. Ground falls 725 mm. Seventeen airborne frames. |
| [−239.94, −70.82](evidence/pass-fix20-drop.jsonl) | Fourteen airborne frames. Ground falls 485 mm at X −242.405, Z −69.489, exceeding the 450 mm walk snap. The core terrain changes by only 1.5 mm. |
| [−239.80, −71.72](evidence/pass-fix20-trial.jsonl) | All 36 trial legs arrive with no reported contacts, airborne frames or displaced starts. Both seller approaches pass. |

The [control](evidence/pass-fix20-control.jsonl) reaches the end of the full pass with 180 and 178 contact frames. Ten offset runs time out. The trial takes 11,952 frames each way along the full line. All eleven 19 m lateral sweeps in each direction clear, including both ±1.35 m edges. The residential path at index 2924, join to the Way, Way traverse, buyer and two seller approaches have unchanged frame counts. The 395 other vendor colliders are byte-identical after serialization. All five moved solids remain active. Nearest tested corner margin to the modeled pass is 557 mm. The closest nominal seller turn is only about 21 cm beyond the neighboring tread edge. Inspect loaded turns and actual foot contact on the south side before treating this as a complete access result.

## Recheck

```sh
node --test docs/coordination/evidence/pass-fix20.test.mjs
PASS20=trial node --import ./docs/coordination/evidence/pass-fix20.mjs --test --test-name-pattern='all street counters|both bend stalls' test/tripods-ground.test.mjs
```

Both placement checks and the fresh [controller regression](evidence/pass-fix20.test.mjs) passed. The [in-memory loader](evidence/pass-fix20.mjs) uses the existing road harness with fixed 60 Hz updates, an advancing cart clock, people and animals off. The override key is −237,−70. The control reverses only this proposal if already integrated at its original insertion point. Input fingerprints before integration include curbside-stalls 5d9620cceaa1, tripods-ground test 63e5e9625c9f and patch e0738074356a. No production edits by this worker. Coordinate matched Chrome passes, inhabited observations, independent review and any adoption with the director. Leave lanes and its existing holds open.
