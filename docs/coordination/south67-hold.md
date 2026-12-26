# Terrain submission preflight · 21 December 2026 UTC

South67 for hills-survey and roads-survey. At 20:53 UTC the terrain file had SHA-256 beginning e46aa2e3 while b8b1299 supplied d6192e19. The [previous six plans](south66.md) were reopened. A trial cannot replace the reviewed comparison.

The [new replay](evidence/south67.mjs) requires the full commit identifier. It checks the terrain against both that commit and HEAD before and after the terrain study, as well as in each historical child replay. Invoking it on the working copy with the b8b1299 commit stopped at the first comparison, with no output receipt. The [two negative tests](evidence/south67-check.mjs) check abbreviated revisions and unrelated terrain. Both passed. The desk and reconstruction checks passed.

After a stable commit, run `node docs/coordination/evidence/south67.mjs "$(git rev-parse HEAD)"` and retain stdout only if successful. Compare all six plans via the five study scripts, rerun the focused tests in [south64](south64.md), retain earlier design limitations, and send the current evidence for independent construction decisions. No model, walk or summit verdict is included.
