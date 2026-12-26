# Six carts and 150 household assignments · 21 December 2026

Service41 for topography. [Replay driver](evidence/service52.mjs) tests the identical ordered assignments and original census classifier. Six carts run continuously in each experiment. The steering variant changes only the pedestrian line fed to the walker. Distance m still describes the assigned graph path. Actual movement and elapsed ticks are recorded per trip. Walking a different line changes the positions of later carts.

| Case | Clear | Support | Contact | Stopped | Ticks |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Control](evidence/service42-baseline.jsonl) | 108 | 31 | 6 | 5 | 2,952,312 |
| [Original three changes](evidence/service42-trial.jsonl) | 118 | 24 | 3 | 5 | 2,952,309 |
| [Combined 44](evidence/service44-trial.jsonl) | 136 | 6 | 3 | 5 | 2,952,309 |
| [Revised 52](evidence/service52-trial.jsonl) | 144 | 0 | 1 | 5 | 2,952,309 |
| [52 with steering](evidence/service52-guided.jsonl) | 148 | 0 | 2 | 0 | 2,995,638 |

## What changed

[The first combination](evidence/service44.mjs) tried the Kydathenaion plinth, [graph corner](fit-b41.md), northwest bevels, Koile curb and stair fork. Reject that version. It missed the longer seam problems and the fork approach. The revised experiment adds the Melite plinth, [narrower Panathenaic edges](way52.md), [Koile D4](evidence/koile43.md), [stair contour](contour-e41.md) and [West Melite junction](evidence/curb-g41.mjs). These substitutions run in memory. Route IDs for all 35,315 assignments and atlas arrays match after the single node adjustment.

## Why this stays open

Rows 41, 67, 93, 104, 107 and 131 meet carts 1 or 4. [Steering](evidence/cartF42-guide.mjs) resolves those six and introduces two different contacts on 111 and 149 with carts 5 and 3. Check turning reserve with a full load before reconsidering it. Inspect both directions around 28 and 32, whose peak jump is within 0.1 mm of the 200 mm limit. The Koile off-route shifts still need attention. No atlas write or clearance for production follows. Require matched 1:1 field walks with and without traffic, regenerated outputs, downstream owners and independent review.

Run node docs/coordination/evidence/service52.mjs --limit=150 from root, adding --guided for the alternate line. Run python3 docs/coordination/evidence/service52.py to check assignment order and tick continuity and draw the [comparison](visuals/service52.png). See [baseline comparison](services-compare42.md) for limitations of the older archived trajectory.
