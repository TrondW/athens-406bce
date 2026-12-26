# Flora36 live evidence review · 20 December 2026 Pacific

Flora continuation, reviewing the director's foreground captures in the private archive `out/flora36-live`. All **74 stations** were attempted, with 116 saved leg records and 8,718 visible frame samples. All three reports closed. No unfinished station needs resumption. **Keep both botany returns open.** A repeatable court drop, dusk graphics errors and changing render scales limit the result. No production edits, fresh Chrome launch or independent botany verdict here.

[Measured legs and 429 file hashes](evidence/flora36-live.json) · [audit and native-pixel plates](evidence/flora36-live.py) · [runner and prior controls](flora36.md)

## Matched comparison

Chrome 159 on Apple M4 Max, 1692 × 1225, clear weather, working revision 87fd175d. All three reports have 8,931 trunks, identical runtime tree digest 6ce33e05 and 5,045 houses. The inhabited city reports 2,493 citizens with animals on. All recorded source inputs match across runs except the planned shader switch. The six original poses and key schedules match exactly. Mean rates below divide sampled frame counts by their summed durations including the stationary wind samples. The longer current runs cover additional routes. Their aggregate rates cannot isolate shader cost.

| Mode | Attempted stations | Samples | Mean fps | p95 ms | Peak ms | Full-scale samples | GL errors |
|---|---:|---:|---:|---:|---:|---:|---:|
| Archived 1f5805d7, quiet 15:00 | 6 | 577 | 34.34 | 50.1 | 83.4 | 394 | 0 |
| Current 9325564a, quiet 15:00 and 19:00 | 34 | 4,235 | 21.55 | 85.3 | 400.1 | 933 | 24 |
| Current 9325564a, inhabited 09:00 and 19:00 | 34 | 3,906 | 19.34 | 100.5 | 749.9 | 866 | 21 |

No hidden samples, page errors or failed resources reported. The runner's console hook and performance entries do not cover every browser diagnostic. Every recorded 19:00 GPU check returned WebGL 1282 (INVALID_OPERATION) starting at Tripods, in both populations. No other mark reported a GL error. Investigate the first failing draw after the hour switch and compare a cold 19:00 load. This isolates the timing of the symptom only. The internal render scale varies between 2/3, 0.79 and 1.0. A native-sized canvas capture cannot certify continuous full-resolution movement.

## Olive and court

![Matched olive excerpts](visuals/flora36-live-olive.jpg)

The west fork keeps the same broad silhouette at both 15:00 starts. The oblique branch still has a hard diagonal collar with a sudden grain change, but no visible gap in these crops. The gate opening still frames the crown. At Tripods the morning trunk reads darker against the lit roofs and people appear near the base. A large foreground vine leaf crosses the initial grove view. The return in the dry lane still has a sharp join near the pale wall. These are observations of the saved images, with timing and positions from the movement logs. Continuous wind, twig shimmer and distant swaps remain unverified. In particular the two quiet west endpoints differ by 0.58 m after equal key durations. The three west passes log 7, 4 and 2 terrace-ledge samples respectively.

**Court obstruction** — the original start (−44.95996, −63.76658) puts the feet at 151.180815 m, matching the [independent gate ray](evidence/flora36-live-gate.jsonl) through the top of the lintel. The actual court surface lies 2.980 m below at 148.200815 m. The quiet walker records nine airborne samples outbound and 81 terrace-ledge contacts coming back, resting 0.649 m short. With people this becomes six airborne, 63 contacts and 0.576 m short. The [isolated check](evidence/flora36-live-gate.mjs) selects paving for the standalone hall, merged hall and partial summit assembly. It verifies the height match but does not reproduce the runtime surface selection. Inspect the complete runtime surface index and gate geometry at these coordinates. Keep the original controls, check approach from outside and repeat both directions before clearing access. The previous 60 Hz returns cannot overrule these live stops.

## Planting and water

![Water and caper excerpts](visuals/flora36-live-garden.jpg)

All six basin and tended-plot lines, the dry comparison, bloom, field and seven remapped trace windows have both directional logs in both populations. The three basin views show short projecting spouts and a flat brown surface beneath. The jars and stairs are visible on approach. No actual pickup or carried jar is demonstrated. Keep the 0.64 m carrying assumption separate from the 0.42 m walker.

- Skambonidai 10550 has sparse green tufts at a dusty edge. At Kollytos 653 the trunk fills the left of the view beside a visibly greener patch. Melite and Koile 2708 ends close to the raised edge with sunlit grass beyond. Industrial 9603 shows straw next to exposed dirt and has no claimed carry path.
- The seven revised windows all finish. Only the 4245 to 4252 southern bend brushes a house, for 4 outward and 4 return samples when quiet and 6 and 5 with inhabitants. Do not erase the contact or infer a trunk collision. Shade shows the root spread near goats in the populated yard. The work view includes people and carts around the square. The Lyceum route chiefly records the road and field margins.
- The Ilissos controls back from (692,386) to (699.20,437.09) and (698.95,435.28), respectively, then return within 0.50 and 1.70 m of the start. No airborne or contact samples. Visible water and riparian tufts contrast with the open patch. Exact root contact, substitute crown species and tending rights remain unresolved.
- The caper draw stage moves from 0 to 4 in each population. Four pale blossoms are visible at dusk in the quiet crop. Repeat this with clean GPU checks.

## Retest scope

Keep the original archive. After diagnosis, use the [runner](evidence/flora36.mjs) with a new output path and the single reserved foreground slot. Target both current modes with `--modes=1,2 --only=west,gateway,court,trace-4245-4252` and separately `--modes=1,2 --only=tripods,bloom,dusk-tripods,dusk-grove,dusk-plot-653,dusk-dry-9603,dusk-shade,dusk-work,dusk-field,dusk-bloom`. Include a cold dusk comparison, native-scale sustained motion, jar handling and a directed botanical inspection before seeking independent review. The 28 focused checks passed across the runner, porch, olive and garden suites.
