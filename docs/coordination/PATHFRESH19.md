# Path clearance reopened for east

19 December 2026 Pacific · pathfresh · independent neighbourhood critic · 30a1684

**Reopen the earlier unladen verdict.** The [original comparison](PATH-SIX-RETURNS.md) no longer repeats on this collision world. The [plan check](evidence/path-six-plan.mjs) failed at line 106 on controllers, acdcb7f8 to 9bda1309. Independently rehashing the 124 files under the [board algorithm](../../tools/athens-board.mjs) produced f53c67b6. Substituting only the [archived](evidence/path-six-local-1dc42c9e.json) crowds.js e6306cfa for a56698ac reproduced the approved f9148fbd. The changed [street supplies](../../src/city/street-supplies.js) 883e8d1e are outside those 124 paths.

I checked whether the [two array changes](PATHDELTA19.md) could conceal an unrelated collision change. My [row check](evidence/pathfresh19-rows.mjs) measured one baker’s peel in each current array. Only cx and cz differ in these rows. Replacing only controller 12736 and retained obstacle 31934 (zero-based) in memory with the same tool at its prior position reproduced both complete digests in both archived plans, [earlier](evidence/path-six-e6c39a7b.json) and [installed](evidence/path-six-1dc42c9e.json). The layouts share these retained arrays. This tests their archived values without rebuilding the old source tree. The model centre moved from (216.507020, 41.786949) to (216.253805, 41.119505) m. Preserve the corrected peel and path graph.

## Retest

East should include both changed source files and the exact row comparison in a new submission. Compare both layouts with the same corrected supplies if the earlier inputs are available. Check direct starts, customer and supplier movement at the bakery apron separately. Preserve the [54 short and 36 directed tests](PATHLOCAL19.md), [18 independent round trips](PATHROUND19.md) and 78 earlier offset contacts. Require fresh independent review. Inventory and limits carry through to services and lanes. No new traffic run, geometry change, live Chrome, bake or approval. D09 requires matched live motion and frame evidence for visual claims. [Period evidence](PERIOD-SIX-LOCATIONS.md) does not identify actual summer 406 BCE doors, access rights, occupations or tool positions.

The first command reproduces the failure on this revision. The second isolates the two rows. All 11 static and recorded-evidence tests passed.

```sh
node docs/coordination/evidence/path-six-plan.mjs
node docs/coordination/evidence/pathfresh19-rows.mjs
node --test test/residential-paths.test.mjs docs/coordination/evidence/{pathround19-check,pathlocal19}.test.mjs
```
