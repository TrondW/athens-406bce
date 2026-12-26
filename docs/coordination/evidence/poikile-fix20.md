# Poikile reserve trial breaks the generated routes

21 December 2026 UTC · slopes-dec20 · 87fd175 with local changes · agora-poikile-street/build ad4b86dd and agora-poikile-alley/build 60bf1458. Native owner agora-survey. [Independent return](../SHOPS-DEC20.md) and [plan holds](../PLAN-READER-POIKILE-20261218.md) remain in force.

![Plan with the two removed home envelopes, the root change and the original query cutoff](../visuals/poikile-fix20.png)

**Keep the [patch](poikile-fix20.patch) isolated.** The hard-coded −536 m cutoff in agora-quarters.js rejects valid northern hits before the oriented rectangle test. Deriving conservative bounds from the same circumscribed radii as the index eliminates 36,188 false negatives over 134,157 deliberately local and repeated checks, including 87,996 negative controls. The corrected version agrees exactly with the unguarded index for all probes, placement arrays, tree cylinders and garden records checked. See the [three-way receipt](poikile-fix20.json) and [probe](poikile-fix20.mjs). The screenshot-free study does not change any historical fit, river crossing, rear access or production input.

## Why a direct switch fails

| Production input | Live | Isolated trial |
|---|---:|---:|
| House placements and colliders each | 5,045 | 5,043 |
| Site bases | 100 | 100, identical |
| Stepped basements | 3,926 | 3,924 |
| Stair bases | 9,165 | 9,161 |
| Landings before added entries | 10,416 | 10,412 |
| Centre mismatches over 5,304 routed indices after joining entries | 0 | 4,381 |
| Tree cylinders | 8,931 | 8,931, one position change |
| Garden brush before mixing | 8,803 | 8,806 |

A is lot--3856--5687, a model home with a draw activity. B is lot--3694--5620, another home. No other placement tuple changed. Their generated route entries are 922 and 951, landing indices 1733 and 1799. The first now points at (−353.073, −571.031). The index count measures stale array bindings, not impassable lanes. A 0.48 m radius tree collider shifts from (−377.005, −570.764) to (−382.358, −574.668). The house generator runs twice in this probe. Its four new positive queries represent two distinct lots. None of the 33 garden carry queries produced a new hit under the guard.

At 25 mm or finer intervals the 42 cm capsule clears both centre lines on the model terrain mesh. Static checks include animal placements. Three lines per route use offsets 0 and ±20 cm. Both rounded and precise west street lines have 1,290 protected samples each, up from 265 per line. The rounded rear alley has 904 protected samples per line and the precise one 903, up from zero. The same northward contacts survive all three versions. Rounding increases the maximum from 5 mm to 8.48 mm and hits over 1 mm from 261 to 263. Neither 42 cm plus 20 cm of offset nor the model wear width establishes the ancient footing clearance.

## Reproduction and handoff

Use Node 25 from the checkout root. The [loader](poikile-fix20-loader.mjs) installs the one-hunk change in memory for the trial. No source files or generated outputs need replacement.

```sh
git apply --check docs/coordination/evidence/poikile-fix20.patch
node docs/coordination/evidence/poikile-fix20.test.mjs
for preload in 0 1; do
  POIKILE_PRELOAD=$preload node --import ./docs/coordination/evidence/poikile-fix20-loader.mjs --test --test-concurrency=1 test/{agora-quarters,agora-footfall,garden-season,residential-paths,household-census}.test.mjs
done
node tools/athens.mjs check
```

All four diagnostic tests pass, including the regression detector. All 22 affected tests pass on live inputs. The trial passes 20 and fails two in residential-paths.test.mjs on primary landing alignment and secondary door registration. Coordinate the two lots with agora-survey and the residential paths, services and planting owners. Before adoption, regenerate and review the dependent routes and service census in isolation, check the shifted root and stair obligations, compare external path users, and rerun the failed checks. Investigate the continuous restored rubble collider and footing section separately. Retain unknowns in the plan. No Chrome, traffic or lighting verdict. Independent review requested through the desk.
