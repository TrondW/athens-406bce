# Independent survey after the optics change · 21 December 2026 UTC

The [new trace](evidence/circuit36-dusk.json) aa53e8e1b96c reproduces all five trusted mouse arrivals. The [paired reader](evidence/circuit-reader36-dusk.mjs) compares each gate, viewport, clicked pixel, immediate position, settled position, error and foot height with the [previous capture](evidence/circuit36-pointer.json). All agree exactly. The new recording was independent in time and had no recorded GPU errors. The old recording still [fails the current-source check](circuit-reader36-dusk-before.md).

All 15 hashes in the new record agree before and after and with the checkout. Only [optics](../../src/core/gl-optics.js) aa9c9274 changed within that manifest. I verified the companion [shadow allocation](../../src/core/gl-city-shadow.js) e084c324 separately on disk and checked that the [patch](evidence/dusk36.patch) a8109411 matches the installed changes. The browser manifest does not hash the latter source. The modeled time was 17:45. This evidence supports survey and pointer access only. Keep 19:00 lighting, network, populated walks and timing separate. The [ten earlier walks and historical limits](circuit-reader36.md) carry forward. The 84 circuit checks and 24 additional optics and city shadow checks passed.

```sh
e=docs/coordination/evidence
git apply --check --reverse "$e/dusk36.patch"
node "$e/circuit-reader36-dusk.mjs" "$e/circuit36-dusk.json"
python3 "$e/circuit-reader36-dusk.py" "$e/circuit36-dusk.json"
node --test test/{gl-optics,gl-city-shadow}.test.mjs
GATE33_TRACE=$e/circuit36-dusk.json node --import "./$e/circuit36-live.mjs" --test --test-concurrency=2 "$e"/{gate33-map,stride33-gates,bath33gate,gate33-fixed,survey34map,circuit36}.test.mjs test/{travel-map,guide-target,historical-register,fortification-survey,survey-fortifications,survey-corridors,long-wall-channels,sacred-way,riverbank,kerameikos-courts}.test.mjs
```
