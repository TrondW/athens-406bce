# Two surviving paths depend on the Poikile route

20 December 2026 Pacific · shops-dec20 · independent review of slopes-dec20’s isolated guard proposal · agora-poikile-street/build · 87fd175 plus local changes

**Return the standalone patch.** The measured guard correction agrees with the unguarded rectangle index. Integration breaks landing and service door references across the city. No production changes were made.

![Plan of shared terminal route](visuals/poikile-reader20.png)

## Reproduction

```sh
git apply --check docs/coordination/evidence/poikile-fix20.patch
node docs/coordination/evidence/poikile-fix20.test.mjs
node --test test/residential-paths.test.mjs
POIKILE_PRELOAD=1 node --import ./docs/coordination/evidence/poikile-fix20-loader.mjs --test test/residential-paths.test.mjs
node docs/coordination/evidence/poikile-reader20.mjs
```

Patch check and four targeted checks pass. The unchanged residential suite passes seven of seven. In the preloaded trial five pass, two fail. The first failure is at landing 1733, where the old plot (−385.638, −568.749) gives way to (−353.073, −571.031). The first secondary entry is likewise displaced. Existing alley contact warnings persist. The [original probe](evidence/poikile-fix20.mjs) also confirms loss of two home lots and a tree replacement.

## Adversarial test

The [independent reader](evidence/poikile-reader20.mjs) runs the residential pipeline twice with the same [loader](evidence/poikile-fix20-loader.mjs). It joins complete serialized landing records across versions, asserting each trial record has a unique key. It also checks route ends against the original path graph and the street edge criterion in the residential tests. [Measurements](evidence/poikile-reader20.json) use zero-based indices.

| Landing result | Routes |
|---|---:|
| Identical record and index | 922 |
| Same record two places earlier | 28 |
| Same record four places earlier | 4,352 |
| Record absent | 2 |

Of 5,304 routes, 4,382 change identity at the previous index. Checking plot centres alone reports 4,381. Route 946 at landing 1778 changes from (−810.914, −576.763) to (−797.560, −570.445) on the same plot. A centre-only check misses the 14.77 m change. Base landings fall from 10,416 to 10,412, so all 180 appended service doors miss their prior positions.

Routes 922 and 951 lose their front landings. Route 951 also supplies the final stretch of surviving routes 919 and 921. Their joins lie 15.96 and 18.10 m beyond the nearest modeled street edge. Removing both orphans wholesale would strand these paths.

## Required retest

Regenerate in isolation with the changed parcel set. Preserve the connection from (−405.5, −554.5) via (−421.5, −556.5) to the street or demonstrate a replacement for both homes. Check exact door identity and whole-route continuity, reconcile household services and moved vegetation, then repeat all seven tests and inhabited and architectural walks. Keep street phase, western crossing, alley offsets and water decisions open. This evidence addresses the guard proposal only.
