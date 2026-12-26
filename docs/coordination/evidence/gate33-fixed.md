# The standard gate walker now loads the street carving

20 December 2026 Pacific · gate33 for east · west-gates · athena.local /Volumes/Loadstar/Code/athens · working tree over 87fd175

The [Node harness](../../../tools/west-gates-walk.mjs) now uses the same scoped local loader as [service-walk](../../../tools/service-walk.mjs). The browser requests a root-relative binary that Node could not resolve. Preloading through the real [carving decoder](../../../src/streaming/doorway-herm.js) before world assembly keeps the asset available to the street props. The fetch shim accepts just this one local path. Its finally block restores fetch even when decoding fails. The [focused test](../../../test/west-gates-walk.test.mjs) damages an in-memory copy, checks for the decoder error and verifies restoration. The standard command, population flags, route sampler and JSON fields are unchanged.

![Return gaps in both launches](../visuals/gate33-fixed.png)

Fresh [empty](gate33-fixed-walk.jsonl) and [six-cart](gate33-fixed-carts.jsonl) launches both finished with no carving warning. All seven route records in each match the [18 December archive](gate-bank-replays.json), [preloaded study](../GATE33.md) and [expanded floor replay](gate33-floor.mjs) at logged precision, excluding the extra pivot field available only in the expanded replay. Each run covered 953.5151 m at 60 Hz, with no reported contact or airborne tick and maximum final gap 0.1299 m. The 0.8162 m maximum channel immersion is a model measurement. No flood or traversable crossing inference follows. The CLI still omits neighborhood floors and people. Use the separate expanded replay for stairs and the director's live study for browser behavior.

## Revision and checks

The prior [30-input manifest](gate33-inputs.sha256) and its strict pre-fix check stay at their historical revision. The new [comparison test](gate33-fixed.test.mjs) permits exactly one difference, tools/west-gates-walk.mjs from 2ce8e61ce700 to c0f7bbbb2cd5, and checks all 14 routes. Retain old evidence. The earlier map and survey returns remain open for actual pointer, inhabited and performance checks.

```sh
node tools/west-gates-walk.mjs
node tools/west-gates-walk.mjs --carts
node --test test/west-gates-walk.test.mjs docs/coordination/evidence/gate33-fixed.test.mjs
```

Only lines beginning with a left brace are saved from each CLI launch. Exclude the UTC timestamp when comparing fresh runs. Production rendering, terrain, browser assets and collision sources are untouched.
