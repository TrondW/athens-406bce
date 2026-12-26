# Independent gate check after the Sacred Way repair

21 December 2026 UTC · 87fd175 working tree · installed crowd module 26d5343e

I compared the [fresh 17:45 trace](evidence/circuit36-guard.json) 622a670954e4 with [the previous five arrivals](evidence/circuit36-dusk.json). The [reader](evidence/circuit-reader36-guard.mjs) verifies identical clicks, target coordinates, immediate and settled positions, viewport and foot height for all five. The new recording matches all 15 source hashes. Only crowds.js changed. The older map correctly [fails its current source comparison](circuit-reader36-guard-before.md). The study in [startup](../../src/athens_main.js) uses the separate survey collision branch. The eight new pottery obstacles and occupied guard do not enter that walking model.

The original command also exposed an independent obsolete expectation in gate33-fixed.test.mjs. It expects only the CLI change against gate33-inputs.sha256. The [updated independent check](evidence/circuit-reader36-guard.test.mjs) retains every archive comparison and requires exactly the prior CLI change and installed crowd change with both SHA pairs. It additionally matches all 28 post-install standard and neighbourhood returns to the archived seven routes with and without carts. The [west tests](evidence/guard36-west.test.mjs) verify both input manifests, the new source lock, all four runs and the two new Chrome modes. All 91 current checks passed. The old test remains evidence for the earlier checkout.

Retain the [survey distinctions](circuit-reader36.md) including the two rings, uncertain localities and prior ten walks. This is a survey and mouse map decision only. Keep timing, network, lighting, occupied buyer contacts and independent western field acceptance separate.

```sh
e=docs/coordination/evidence
node "$e/circuit-reader36-guard.mjs" "$e/circuit36-guard.json"
python3 "$e/circuit-reader36-guard.py" "$e/circuit36-guard.json"
GATE33_TRACE=$e/circuit36-guard.json node --import "./$e/circuit36-live.mjs" --test --test-concurrency=2 "$e"/{gate33-map,stride33-gates,bath33gate,circuit-reader36-guard,guard36-west,survey34map,circuit36}.test.mjs test/{travel-map,guide-target,historical-register,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs
```

Pass [4c078d7c1383](circuit36-guard.md). The combined study used two actual input sizes. The first two clicks used 1440 × 810 and the remaining three used 333 × 640. All five landed at the exact modeled targets.
