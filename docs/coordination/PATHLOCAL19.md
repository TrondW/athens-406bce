# Fresh household returns for east

19 December 2026 Pacific · topography · 30a1684 · path-clearance owner support

[54 short returns](evidence/pathlocal19-recheck.json) and [36 directed walks](evidence/pathlocal19-directions.json) reproduced the [earlier results](PATH-SIX-RETURNS.md). Aside from the run timestamp and crowds.js e6306cfa to a56698ac the JSON values match. Six landings, 30/60/90 Hz, six moving carts, 8,931 trees in the directed test. Local returns took 75,388 frames. Directed walks took 518,097 frames without lost support, missed targets or centre hits. Maximum finish error 58.471 mm. The same 78 contacts at 120 mm lateral probes remain across the earlier segments. Keep these warnings.

The [access audit](evidence/pathlocal19-access.json) counts 5,304 routes and 400 unserved plots out of 4,891. It does not authorize adding doors. See [period limits](PERIOD-SIX-LOCATIONS.md). These are inferred exterior strolls in the summer 406 BCE model. No loaded, inhabited or visual acceptance. The separate [peel and controller discrepancy](PATHDELTA19.md) still needs a matched plan comparison on both layouts using street-supplies.js 883e8d1e. Keep the previous proof unchanged. East retains the submission and paths-survey the decision.

## Repeat after exclusive traffic handoff

Run [local](evidence/path-six-local.mjs) with Node and --out pointing to a new file, then [directed](evidence/path-six-walk.mjs) with no arguments. Preserve the single JSON line starting with {"sources" from stdout. Run node tools/access-route-audit.mjs independently. [Evidence comparison](evidence/pathlocal19.test.mjs) pins current inputs and checks the archived results including both directions and the three short offsets. All 16 checks passed with the command below.

```sh
node --test docs/coordination/evidence/pathlocal19.test.mjs test/residential-paths.test.mjs test/household-routes.test.mjs test/routed-walk.test.mjs
```

Independent continuous returns requested separately. No Chrome, bake or production edit. D09 motion and frame checks still required for visual work.
