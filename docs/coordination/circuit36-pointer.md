# Circuit pointer refresh · 21 December 2026 UTC

Director recording the roads-survey team handoff. Roads-survey operated Chrome on Athena through [the local save wrapper](evidence/map36-serve.mjs). The original geographic map study, controls and renderer remained in place. [The new recording](evidence/circuit36-pointer.json) replaces only the archived pointer proof after the water reflection filter changed. It does not replace the ten prior field walks, survey controls, historical limits or pacing exceptions in [the circuit study](circuit36.md).

At 17.75 hours, the 1440 × 810 clicks hit Acharnian (869,204) and Koile (463,641). The 333 × 640 clicks hit Eriai (144,322), Itonian (254,473) and Koile (66,471). All five trusted inputs landed, peak recorded interval 18.6 ms. All 15 inputs matched before and after. No GPU or console errors in this trace. This does not certify the changed reflections.

All 84 tests passed with the new map selected. The old recording retains its original water hash and will fail two current-source comparisons if selected.

```sh
e=docs/coordination/evidence
GATE33_TRACE=$e/circuit36-pointer.json node --import "./$e/circuit36-live.mjs" --test --test-concurrency=2 "$e"/{gate33-map,stride33-gates,bath33gate,gate33-fixed,survey34map,circuit36}.test.mjs test/{travel-map,guide-target,historical-register,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs
```
