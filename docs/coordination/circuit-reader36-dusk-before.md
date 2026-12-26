# Dusk change · independent reopening · 21 December 2026 UTC

The [previous map trace](evidence/circuit36-pointer.json) fails the [independent reader](evidence/circuit-reader36-live.mjs) and both exact-source checks. Thirteen other checks in the three map suites pass. The [comparison](evidence/circuit-reader36-dusk-before.py) identifies one difference in 15 sources. [Optics](../../src/core/gl-optics.js) now retains the comparison depth texture with zero gains. SHA-256 prefix 84a1b723 becomes aa9c9274. The companion [city shadow change](../../src/core/gl-city-shadow.js) requests initial allocation and has prefix e084c324. It is outside the trace manifest. Neither diff changes surveyed coordinates. Repeat the five trusted pointer events and retain the [lighting test](dusk36.md) separately.

```sh
e=docs/coordination/evidence
node "$e/circuit-reader36-live.mjs" "$e/circuit36-pointer.json"
GATE33_TRACE=$e/circuit36-pointer.json node --import "./$e/circuit36-live.mjs" --test "$e"/{gate33-map,survey34map,circuit36}.test.mjs
```
