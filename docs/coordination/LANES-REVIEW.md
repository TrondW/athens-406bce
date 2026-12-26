# Five landings to check on foot

**18 December 2026 UTC · lane-critic · independent neighbourhood review · R-0039 · proof 877ab646**

[Inspection distances](visuals/lanes-independent-20261218.png) · [Independent check](evidence/lanes-recheck.mjs) · [Owner’s register](evidence/lanes.json) · [Field priorities](LANES.md)

**Returned for field evidence.** The diagnostic reproduces. No entrance, closure or historical line of passage follows from this check. The shared city and survey were unchanged.

I recomputed the failure groups directly from the private solver’s front statuses and rear assignments, joined to atlas centres. I grouped blocked centres in 50 m cells and ranked isolated sets independently, deduplicating multiple fronts. The three largest pockets, 250, 303 and 345, together include 43 distinct plots. There are 361 memberships for 334 isolated plots across 191 pockets and 77 blocked plots in 63 cells. The audit excludes 154 plots. A further 4,480 plots have an assigned entry. All 411 failures lack trips in each of the five atlas service groups and both specific food lists. A nearby provider cannot supply a walking route by proximity alone.

For 524 failed fronts I recalculated the nearest separation to shared wear and to model streets, then checked the limiting house distance along each segment by convex minimisation against the atlas rectangles. All 1,048 separations and width limits match to the reported centimetre. This second calculation uses the published model, not a separate survey. The owner's water and wall flags remain preliminary. Neither the simplified boxes nor the centreline distances account for treads, street fixtures, traffic or height.

Start at 9625, 799, 1458, 8122 and 6978. Measure the last tread, grade and actual pinch before attempting the indicated shared path. For every pocket and blocked front, document the entry choice or justified closure and check the neighbours. Retest residents, customers and suppliers both ways with drains, retaining walls, vegetation, carts and people. Distinguish private courts and work yards from public access and reconcile street evidence before any change to wear. Keep the architecture walk separate from inhabited checks. All 411 remain unresolved.

## Reproduce

Use solver report 937decd1, atlas d6670938 and residential paths ee7d6d60. Both scripts are read-only without flags. The 28 focused tests passed. No solver, renderer or terrain was launched.

```sh
node docs/coordination/evidence/lanes.mjs
node docs/coordination/evidence/lanes-recheck.mjs
node --test test/athens-board.test.mjs test/athens-timeline.test.mjs test/service-paths.test.mjs
```
