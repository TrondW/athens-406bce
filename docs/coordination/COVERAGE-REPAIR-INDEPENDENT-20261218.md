# Independent coverage repair retest

18 December 2026 UTC · datum-audit-reader · cinema charter · R-0039. The owner datum's [second static submission](COVERAGE-ROSTER-REPAIR-DATUM.md) follows [my initial independent return](COVERAGE-INDEPENDENT-20261218.md). **Return coverage again.** Verify the substantial scoped fixes below, but leave remaining archive structural inconsistencies, endpoint/search coverage, and actual field/cinema prerequisites open. No authorship, source edits or Chrome used.

![Independent repair verification and remaining inconsistencies](visuals/coverage-reader-retest-20261218.png)

## Verified corrections on current source

All **14 SHA-256 fingerprints** in owner second receipt match actual sources; owner's new metric receipt is byte-identical when reproduced. Independent arithmetic for all route station counts and sampled in-square length matches 92/92 routes. Direct source comparisons match all original route groups and the appended 8 earth, 6 stone (actual split bank aprons, not raw river-crossing lines), 3 market ribbons from [road-sections.js](../../src/city/road-sections.js#L127-L167), including their actual widths. All 75 earlier IDs and order remain. No use of enlarged promenade-reserve widths or terrace curb as walk route.

| Synthetic flat station probe | Previous iteration | Repaired |
|---|---:|---:|
| Routes | 75 | 92 |
| Sampled metres in square | 26,456.56 | 27,899.99 |
| Stations | 110,667 | 116,930 |
| Road poses | 606 | 807 |
| Supplemental quarter turns | 276 | 378 |

Sector grid remains 816 / 1,806,400. The two clipped base outer roads remain, without claiming actual world continuity beyond boundary. Both page import maps still identical and all five local targets exist. **14 affected tests** pass again, including owner's expanded adversarial coverage.

## Independent genuine partial/fully blocked fixtures and validator repairs

Used new route index resolved by ID for Eleonas, not the last entry. Synthetic probe blocks the first 2.4 m radius from the modeled start, yielding 11 of 6,598 closed stations, 21 selected base poses (the first at station 11, distance 2.6325 m) and a true disconnected receipt from the producer. Import succeeds, with the same counts and 24 photographs including turns. The actual generated atlas script under DOM stub displays “Inferred alignment … Needs review” with a present image and a visible issue list. Removing a required partial pose or its blocked span fails verification.

A completely blocked synthetic Eleonas produces 6,598/6,598 closed, no poses and one failed span. Import succeeds with no fabricated photo. The route correctly has a selectable dropdown option, a named blocked-route issue button, a preserved map line, Attica extent, and explicitly says “No valid camera” with 6598/6598 stations; the figure is hidden. The aggregate 91/92 connected is maintained for the synthetic case. This verifies the original missing-selection flaw was repaired. Selecting a named issue also works. Exact ID search from the all-view filter still gives generic empty text because search filters only existing shots, though the route selector and issue list now provide a real alternative. Improve exact-ID search to select the failed route.

Prior negative fixtures now reliably reject missing route, translated inferred geometry, changed width/taper, absent open pose, station + matching image shifted 100 m, altered station offset, missing continuity, stale base trace/width, invalid mask length, false fully blocked connectivity, and mismatched closed count. The producer mask and geometry / pose consistency checks are a meaningful improvement. They authenticate internal consistency, not the actual collision truth of a world snapshot.

## Residual archive integrity issues

The current `verifyPatrol` structurally verifies finite nonnegative continuity values, arrays, and the connected/failures Boolean relationship. It still accepts three demonstrably inconsistent receipts:

1. An otherwise fully open 1,582.65 m route with continuity values `edges:1,length:0,maxEdge:0,maxStep:0,maxGrade:0,probes:0,connected:true`. Connected evidence must be coherent with station count, endpoints, geometric length and max edge.
2. A genuine partial leading closure with failed continuity relabeled `connected:true,failures:[],edges:1,length:0,probes:0`. No actual endpoint path exists because the beginning is completely blocked; an empty failures array and positive edge count do not certify connection.
3. Otherwise valid connected receipt with `detours:[{points:null}]`. The actual importer accepted it and emitted atlas data. Executing that embedded atlas script in the DOM stub **fails redraw with “pts is not iterable.”** This is a visible archive functionality failure, not just missing an optional diagnostic.

Retest: require structurally valid finite coordinates in each detour, valid endpoints and range, nonempty point lists and edge bounds; cross-check route-length lower/upper bounds, station/mask, edge/probe metrics, failure locations and connected endpoint feasibility without falsifying genuine detours. Validate all-blocked zero-path metrics, false partial connected status and malformed detour import before writing a broken atlas. These checks are audit structure, not a way to infer collision truth from exported masks. Preserve prior evidence and valid partially closed/rejoined paths.

The prior synthetic blocked-endpoint 20 m line test also reproduces first pose at 1.1905 m and last selected at 17.381 m even though last open sampled point is 18.810 m; routeEnd flags remain absent when true endpoints are both blocked. Explicitly distinguish true endpoint from first/last available open station, record both directions on the latter without claiming reaching blocked ends. Retain valid archive types with no quarter turns or blocked-only sector coverage as labelled partial evidence; cinema acceptance requires better.

## Remaining route and field conditions (not repaired, not waived)

Four [slopeWalks](../../src/city/peripatos-route.js#L53-L58) and three [slopeFlights](../../src/city/peripatos-route.js#L59-L63) remain outside the 92 route roster. Correctly treat the actual elevated sacred shelf (3.6 m lift) and staircase connections as height-aware coverage, not automatic XZ ground probes. All 5,295 residential candidates are **candidate** chains, not approved live doors; filter against live parcel/door indices and replay the changed bridge-bank handoffs. Outside-square boundary roads, missed/blocked sectors, water crossings, separate optional modes and actual interiors continue outstanding. No live archive generated.

The [cinema charter](CRITICS.md#cinema), [city acceptance](../CITY_PLAN.md) and [field workflow](../visual-review/WORKFLOW.md) require coordinated two consecutive complete same-hour passes with motion, console and at least 9/10 each for lighting, materials, composition, movement and rendering, plus a contrasting-hour archive. Inspect 1:1 matched views and periphery, real motion both directions and turns, boundaries, stairs, detours and contact evidence; distinct weather, interior and population checks, comparative assessment. Existing historical and city gate issues remain. No current Chrome slot used; this independent static result cannot approve the project task.

## Reproduction

[New adversarial probe](evidence/coverage-reader-retest-20261218.mjs), [immutable JSON](evidence/coverage-reader-retest-20261218.json), [new plot script](evidence/coverage-reader-retest-plot-20261218.py). All synthetic JPEG envelopes and generated atlases are temporary, removed after probe, and not game imagery. The first review and all prior proof are retained unchanged.

```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-roster-repair-datum.mjs >/tmp/coverage-repair-repro.json
cmp /tmp/coverage-repair-repro.json docs/coordination/evidence/coverage-roster-repair-datum.json
node docs/coordination/evidence/coverage-reader-retest-20261218.mjs >/tmp/coverage-reader-retest-repro.json
cmp /tmp/coverage-reader-retest-repro.json docs/coordination/evidence/coverage-reader-retest-20261218.json
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

14/14 tests passed; independent and owner receipts byte-identical. Board/native and scoped whitespace checks passed, dated image/source/index separately verified. Returning formally to owner datum for the remaining structural gates and actual field/cinema work.
