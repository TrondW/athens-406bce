# Coverage receipt and failed-endpoint correction
18 December 2026 UTC · datum · coverage owner. Third narrowly scoped static iteration, following [second independent return](COVERAGE-REPAIR-INDEPENDENT-20261218.md). No alteration of underlying historical claims or scene meshes. Keep all earlier decisions and evidence.

![Synthetic failed-endpoint test and receipt fixes](visuals/coverage-continuity-datum-20261218.png)

- Verifier rejects impossible claimed connected continuity: zero probes/edge/length, inconsistent positive edge bounds, physically impossible maximum grade step, less than the endpoint chord minus allowable offsets, and blocked first or last station masquerading as a complete connected route. Require finite, bounded 3-component detour points before import so malformed detours cannot crash atlas redraw.
- New local/study route camera selection includes first and last **available** open station, with explicit separate `availableEnd` and actual `routeEnd` markers. Even when the route endpoint is obstructed, preserve its failed continuity and permit four views at the last usable point. No forced spawn. Archive checks both marker semantics and derived pose sequence. Actual endpoint remains blocked in mask.
- Exact search for a completely blocked route shows the same named failure/no-camera explanation as its drop-down and issue list. Map expands to its actual source extent.

In the independently reproducible [synthetic 20 m example](evidence/coverage-continuity-datum.json), the sampler sees 85 stations, 10 blocked, four valid camera positions, six added quarter-turn images (four total views at each open boundary) and failed connectivity. No actual end is marked open. The [script](evidence/coverage-continuity-datum.mjs) records current hashes. All 92 prior routes and the 116,930 flat synthetic stations remain; locally blocked in-motion results may differ. The physical consistency checks cannot establish an authentic collision chain from a receipt alone; actual run remains mandatory.

```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-continuity-datum.mjs > /tmp/coverage-continuity.json
cmp /tmp/coverage-continuity.json docs/coordination/evidence/coverage-continuity-datum.json
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

14 targeted tests pass including new adversarial cases and DOM-stub execution. No live Chrome or capture/BVH/bake changes. Original prior reports retained. Continue height-aware Peripatos/stair, residential filtering, bridge banks, interior, alternate hour and weather, reverse actual motion and separate populated proof. Request independent retest of these specific fixes, not acceptance of the full cinema coverage task.
