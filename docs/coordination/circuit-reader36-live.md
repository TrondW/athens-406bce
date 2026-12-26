# Gate map repeat · 21 December 2026 UTC

The director's combined map recording from 09:06:40 to 09:07:21 UTC has SHA-256 9e274afecc10488f1ba5c5f346d459018f52c494ca8e75990b897aaad6e7226d. I tested the original download before submission. Its 15 input hashes agree before and after capture and with the working tree. The old trace still fails the identical [independent reader](evidence/circuit-reader36-live.mjs) on gl-water.js. The recording selector only replaces the chosen map data. Neither the predicates nor the earlier walks change.

The five trusted mouse events land exactly at Acharnian and Koile at 1440 × 810, then Eriai, Itonian and Koile at 333 × 640. Koile has the same 56.037873 m modeled foot height on both visits. No errors, lost support or contact were recorded. The reader rejects a copied arrival moved by 1 mm. All 84 tests passed on the new input. Keep [the original independent survey](circuit-reader36.md) including registration uncertainty and the distinction between the 6,116 m survey ring and the 5,150 m walking model. The new recording addresses [the pointer drift](circuit-reader36-drift.md) only. The ten earlier geographic walks remain archived evidence. No new performance, network, inhabited, touch input or reflection-quality verdict.

From the repository root, set GATE33_TRACE to the submitted combined JSON with the hash above.

```sh
e=docs/coordination/evidence
node "$e/circuit-reader36-live.mjs" "$GATE33_TRACE"
python3 "$e/circuit-reader36-live.py" "$GATE33_TRACE"
GATE33_TRACE="$GATE33_TRACE" node --import "./$e/circuit36-live.mjs" --test --test-concurrency=2 "$e"/{gate33-map,stride33-gates,bath33gate,gate33-fixed,survey34map,circuit36}.test.mjs test/{travel-map,guide-target,historical-register,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs
```
