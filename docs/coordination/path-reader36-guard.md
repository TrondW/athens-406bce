# Guard trial · path reviewer advisory · 21 December 2026 UTC

No static conflict with [the accepted exterior routes](path-reader36.md). This is a pre-installation check of [guard36](guard36.md), leaving the source and board decision intact. In-memory board assembly with the proposed crowds.js hash 26d5343eeb9a in place of a56698ac makes path-clearance, west-gates and circuit stale.

The [independent check](evidence/path-reader36-guard.mjs) bounds each of the eight new rectangles with its circumscribed circle. For every segment, project the centre onto the closed segment and subtract that circle radius and 0.42 m. The least lower bound across the 5,304 traces was 26.249895 m, both originally and with the east bank walk adjustment. The same bound holds for door 1538 after extending each of the six walks from the upper stair to the street, including shared tails and a metre along the receiving axis. Both sets of 48 bakery returns retain over 1,230 m of separation. The static generator calls populateStreetObstacles without the runtime stall collection. The seven residential checks and three production guard checks passed under the isolated import.

The five prior [traffic and apron receipts](path36.md) include the old crowd source digest. Preserve them. On installation repeat the 54 local returns, 36 directed walks, 18 continuous returns and both bakery placements, comparing results with the baseline and recording the installed hash. Use a new copy of pathround19-controller.mjs with the expected hash updated at line 28. Preserve the original tests and explicitly separate old from installed source expectations. Keep the 78 lateral contacts, blocked starts, [guard and counter contacts](guard-reader36.md) and GATE34 separate. No live or production claim. No reason to rebake the route graph from this evidence.

```sh
e=docs/coordination/evidence
node "$e/path-reader36-guard.mjs"
python3 "$e/path-reader36-guard.py"
GUARD36=1 node --import "./$e/guard36.mjs" --test "$e/guard36-production.test.mjs" test/residential-paths.test.mjs
```
