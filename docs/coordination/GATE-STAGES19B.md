# West Gates water state correction

19 December 2026 Pacific · topography with crossing19 independent diagnostic review · 30a1684

Use [revision B](evidence/gate-stages19b.mjs) in place of the [first diagnostic](GATE-STAGES19.md). All run conditions there still apply. The [water update](../../src/core/gl-water.js) lines 346–350 and 374–400 can either deactivate reflection or reuse the last capture. Both add zero captures. Compare row.water.active, source, level and target dimensions before pairing samples. Discard runs with probe.truncated or an incomplete stage. A full buffer alone does not prove sample loss.

[Regression test](evidence/gate-stages19b.test.mjs) simulates both outcomes at constant time, then exceeds a two-sample limit. Run `node --test docs/coordination/evidence/{gate-stages19b,round9-preflight}.test.mjs test/gl-{water,batches,optics}.test.mjs` for all 44 passing checks. No live profiling, historical inference or timing verdict. Render retains the D09 field check.
