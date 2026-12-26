# Gate input after Sacred Way repair · 21 December 2026 UTC

The [previous five-click record](evidence/circuit36-dusk.json) predates the [guard change](evidence/guard36.patch). The [independent reader](evidence/circuit-reader36-live.mjs) and both exact-input checks reject crowds.js a56698ac against installed 26d5343e, the sole difference among the 15 files. Repeat the trusted moves at both widths. Keep the occupied stall and guard response outside the geographic survey decision.

```sh
e=docs/coordination/evidence
node "$e/circuit-reader36-live.mjs" "$e/circuit36-dusk.json"
GATE33_TRACE=$e/circuit36-dusk.json node --import "./$e/circuit36-live.mjs" --test "$e"/{gate33-map,survey34map,circuit36}.test.mjs
```
