# Street access for 411 unresolved plots

**18 December 2026 UTC · hills · R-0039 · summer 406 BCE**  
[Review map](visuals/lanes-d6670938.png) · [Per-plot register](evidence/lanes.json) · [Read-only check](evidence/lanes.mjs) · [Neighbourhood review](CRITICS.md#neighbourhood)

**All 411 remain unresolved.** This first pass identifies where to inspect existing thresholds and the street network. It establishes no new entrance, intentional closure, right of way or passable connection. No change to production, the road survey, the buildings or the routes. No field run in this pass.

## Count plots first

The atlas has 5,045 parcels. The generator tests plots with front landings inside the wall. Keep the other **154** outside the denominator and retain their IDs in `outsideAudit`. Of the 4,891 audited plots, 3,825 have a served front, 475 use a rear and 180 use a fitted side access. The 655 alternatives include those 180. A path can join other wear before reaching a street. These are static assignments.

| District | Isolated | Blocked | Total |
|---|---:|---:|---:|
| Melite and Koile | 107 | 17 | 124 |
| Kollytos | 96 | 20 | 116 |
| Industrial district | 45 | 8 | 53 |
| Kydathenaion | 38 | 12 | 50 |
| Skambonidai | 26 | 10 | 36 |
| Inner Kerameikos | 22 | 10 | 32 |
| **All** | **334** | **77** | **411** |

Across these 411 parcels the solver records **524 failed fronts**. At 413, a clear start lies in ground disconnected from the street. The other 111 lack an acceptable start. One isolated front suffices to label the plot isolated even if a second front is blocked. The report's larger counts include failures on plots with another working entry. All 411 have no attached trip in any of the atlas's five service groups. Roles are hypotheses. These include **two wells, five shrines, eight ovens, 40 craft lots and 356 households**. Do not use an inaccessible destination to claim service for its neighbours.

## Where to begin

The 334 isolated plots touch **191** of the 472 generated pockets. Rank by distinct affected plots, then by model area and ID. Twenty-seven plots touch two pockets, giving 361 memberships. Count the union. The 77 other plots have no start to flood from. Group them separately in 63 squares of 50 m, ranked by size then cell key. These squares use the minimum X and Z in metres, east and south positive. They are review bins without archaeological boundaries.

| Priority | Existing landing and reference | First inspection |
|---|---|---|
| A · pocket 250 · 16 plots | 5913 near X −907.26, Z −53.99 and wear 2977, 18.33 m apart | Reject the shortcut through the envelope of lot--9057--618. Inspect the inward corners of the row, keeping the curtain and its margin intact. |
| B · pocket 303 · 15 | 7648 near −785.32, 239.47 and wear 3934, 20.84 m apart | Follow the southern edge back from the Koile side. Check slope and any steps beside lot--7742-2539. The house-only width ceiling on this line is 1.14 m. |
| C · pocket 345 · 12 | 7975 near −513.48, 268.11 and wear 4095, 21.70 m apart | Check the change in level toward the south beside lot--5135-2851. The same ceiling is 1.47 m. The model's southern street has no linked excavation in the atlas. |
| Blocked cells −400,300 and −700,−650 · 3 each | 8624 and 1545 | Start at the last treads and both corners. Reject direct movement towards wear 5277 and 784 through or too close to neighbouring houses. Verify the Sacred Way approach independently. |
| Blocked cell 250,−750 · 3 | 744 | Check the landing and grade before working outward. The line to wear 472 intersects lot-2623--7214. Avoid drawing a street from the conjectural northern link. |

**Short checks before major alterations.** Five pockets have an isolated landing within 5 m of shared wear without an obvious intervening house, wall line or water strip on this test. Check landing → wear at 9625 → 4899 (1.54 m), 799 → 384 (1.55 m), 1458 → 784 (2.53 m), 8122 → 4033 (3.28 m) and 6978 → 3575 (4.99 m). Check the actual tread first. A small plan separation can hide a riser, retaining face or a blocked corner. Another 34 pockets have longer references worth testing. In the remaining 152, no nearest probe passes these conservative screens. Try the boundary of the pocket, never a cut through a dwelling.

## Reading the register

Find a plot by ID in `plots`. Each row preserves its centre, role, district, cell, every failed landing and all reported pocket IDs. No rear or side succeeded. The solver does not identify which of these lots had an existing rear available. Side-panel rejections break down as follows.

| Code | Isolated | Blocked | What to retain or inspect |
|---|---:|---:|---|
| ground | 249 | 51 | Candidate side panels also face disconnected or blocked ground. Work from the existing front or the pocket perimeter. |
| panel | 55 | 14 | No uninterrupted eligible panel. Preserve the walls and court. |
| rise | 24 | 8 | No eligible panel with safe stair rise. Measure ground and existing treads in section. |
| conflict | 6 | 4 | A sill or flight conflicts with a structure, existing approach or rising ground. Identify the actual conflict in scene. |

Each front carries two **inspection references**, the nearest 1.38 m shared-use wear centreline and the nearest centreline among the 30 model streets used by the generator. The separate Eleonas approach is outside this set. Indices for wear and landings are zero-based. The 1.08 m individual traces are drawn for context. The first reference in each group favours an unobstructed short probe, then longer, then building conflicts, then protected margins. Distance and landing index break ties. Blocked groups always require a start check first. No line is proposed for construction.

- `width` records model street width at the reference or the width of the inferred wear. `offset` is a straight separation. Neither measures access. `houseLimit` is twice the smallest distance along this line to a rounded atlas house rectangle, including the source house. It bounds a centred disc in this simplified plan only. Zero means contact or intersection. `lot` gives one limiting rectangle. Obstacles outside these rectangles can reduce clearance further.
- The test sets aside 0.01 m per side for rounding beyond the 0.42 m controller radius. It separately flags wall centrelines and water strips within that radius, even where crossings may exist. A zero flag cannot establish permission or passage. Actual pinch and grade remain unknown. The solver's 0.25 m grid, 2.28 m landing search, 0.3802 m planning radius and 0.46 slope bound describe its screening process.
- Inspect `references` by street ID in the [atlas](../Reconstruction.html) and [street register](../ROAD_EVIDENCE.md). For example, the Koile exposures support a through route and changing width. The 4.6 m model width and adjoining wear remain choices. An empty reference object gives no supporting find in this atlas link. A compatible road phase never dates a neighbouring doorway.

## Reproduction and open work

Run `node docs/coordination/evidence/lanes.mjs` from the checkout with the matching local report. The check compares all regenerated bytes against the published register and asserts coverage, per-plot atlas statuses, failed service pairs, pocket memberships and street geometry. Full source hashes are in `sources`. This pass used report 937decd1, atlas d6670938 and route module ee7d6d60. To see a new rendering with librsvg, run `node docs/coordination/evidence/lanes.mjs --map > /tmp/lanes-review.png`. Preserve the dated original. Only an explicit `--write` refreshes the diagnostic JSON. No solver rerun is needed.

**Remain open for the independent neighbourhood critic.** Recheck the joins and probes against the current plan. Then verify actual grades, width at each pinch, ground contact and clearance of both existing steps and adjacent approaches. Trace residents, customers and suppliers both ways with thresholds, drains, shared walls, dressings, trees, carts and moving traffic loaded. Keep deliveries separate from private rooms. Record water, washing, waste, food, baking, craft and worship access. Identify any deliberate closure from evidence. Recheck affected neighbours and previously served plots after any correction. No physical repair or access acceptance follows from this desk pass.
