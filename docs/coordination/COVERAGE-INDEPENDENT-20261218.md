# Independent coverage roster and archive gate review

18 December 2026 UTC · datum-audit-reader · cinema charter · R-0039. Independently commissioned to review owner datum's [static submission](COVERAGE-ROSTER-DATUM.md). No prior authorship, model or tooling edits, no Chrome reservation. **Return coverage.** The expanded roster is a real technical improvement, not a finished cinema/field release. Additional source routes and archive integrity failures precede the live gate.

![Independent omitted source-line map and synthetic archive challenges](visuals/coverage-reader-20261218.png)

## Verified on this revision

All 13 owner receipt SHA-256 fingerprints match live files; owner receipt reproduces byte-for-byte. Separate comparison directly against live source exports verifies each of the 17 base + 13 district + 4 Z2 + 3 industrial + 21 Agora + 12 hills lines, and the four field-tail width profiles and Eleonas extension, including identical field-tail endpoint/extension start. No claim that these coordinates are new ancient observations. Independently computed station counts and lengths via segment divisions of at most 0.24 m and the square boundary; all 75 match the tool. Old 30 route IDs and index order match the extant base+district source, though the old collector is not available in Git HEAD (file untracked in this checkout), so a separate historical source comparison to HEAD cannot be made. The four earlier local archive directories inspected retain readable HTML/JSON, each based on only 17 routes, not evidence of the current roster.

| Synthetic flat test | Base + district | Expanded |
|---|---:|---:|
| Routes | 30 | 75 |
| Station probes | 96,354 | 110,667 |
| Length in square | 23,088.11 m | 26,456.56 m |
| Road poses | 351 | 606 |
| Added quarter-turn poses | 6 | 276 |
| Sector probes | 1,806,400 | 1,806,400 |

All 816 sector grid cells, 1,806,400 stations and tested continuity logic are **synthetic**. Two base roads clip the square: piraeus_highway excludes 12,556 outside stations; peiraic_road excludes 12,952. This is a configured boundary, not unobserved route clearance or proof of reaching either destination. The import map exactly equals the main page and all five mapped local module targets exist. No browser boot claimed. All **14 affected tests reproduced passing**.

## Roster gaps directly supported by current rendered sources

The 75 rows include all owner-enumerated groups, but omit these already-modeled path records, not merely arbitrary proposed lines. They can be included from exports without touching the actual model. Use stable inferred group IDs and source widths; overlapping paths may need separate vertical/subsection evidence rather than implying extra distinct roadway length.

| Export and actual source | Count not exactly in roster | Sum of line lengths |
|---|---:|---:|
| [earthWalkways](../../src/city/road-sections.js#L127-L136), eight explicit Agora/Kerameikos walkway plans | 8 | 898.37 m |
| [stoneWalkways](../../src/city/road-sections.js#L138-L153), Dionysus crossing and one forecourt, plus four **split** bank aprons | 6 | 414.50 m |
| [marketPaths](../../src/city/road-sections.js#L163-L167), three market approaches | 3 | 130.56 m |
| [slopeWalks](../../src/city/peripatos-route.js#L53-L58), upper sacred walkway, saddle promenade, west terrace and Asclepieion apron | 4 | 521.05 m |
| [slopeFlights](../../src/city/peripatos-route.js#L59-L63), three stair subroutes, two overlapping the promenade/terrace plans | 3 | 104.59 m |

The first 14 meshes are made in [buildAgoraPerimeterPaving](../../src/city/athens_roads.js#L1604-L1625), market ribbons in [buildAgoraStonePathsAndRunnels](../../src/city/athens_roads.js#L3794-L3806), and Peripatos [shelf and stairs](../../src/city/athens_roads.js#L3474-L3514) directly use those exports. Add direct source routes, **not** promenadeReserves' two nonwalking terrace-curb lines or its padded planting widths. For split bank aprons, preserve actual clipped dry segments rather than reconstructing continuous lowland crossings through Eridanos. Upper shelf is explicitly walkable with 3.6 m lift in the renderer: XZ coverage alone cannot certify a separate shelf and lower loop, nor overlap the narrower stairs by counting one shot. Route IDs may use walk-earth-01 … 08, walk-stone-01 … 06 and walk-market-01 … 03; retain names of four slope walks and separate flight checks, stable across revisions. Fixing these without modifying geometry is feasible; mark inferred alignments.

[Residential paths](../../src/city/residential-paths.js) export 5,295 route candidates and corresponding landing indices. The [real approach painter](../../src/city/house-approaches.js#L196-L211) filters against live door positions, then adds local traces: it is inaccurate to claim all 5,295 currently rendered routes. In particular, [eastBankWalk](../../src/city/east-bank-walk.js) changes exactly one raw path to its lower-bank service route. Preserve that current variant and actual door filtering, and create separate curated live residential/access coverage with exact unresolved IDs. The task is not complete merely by adding all raw candidates. Actual interiors, gate crossings, optional Phaleron/survey-mode routes, and populated walking need mode-labelled evidence separate from default architecture.

## Archive integrity: reproductions and technical returns

I generated a synthetic capture with a known JPEG envelope solely as a validator fixture in a temporary directory. It is not a real photo, and was deleted. Verification correctly rejects one omitted route, changed inferred trace, changed inferred width/taper, missing unobstructed pose and forged connected status in an all-blocked route. Matching current owner fingerprints, input import map, and these test assertions are technically verified.

The additional challenge cases below expose meaningful holes in capture completeness. They are tests of evidence consistency, not allegations of dishonest captures:

| Challenge | Actual `verifyPatrol` outcome |
|---|---|
| Inferred station x shifted 100 m, matching shot x also shifted | Accepted: photo is compared to claimed plan pose, not independent route station coordinate/allowed lateral offset |
| Increased `closed` to one; dropped all but first pose on Eleonas | Accepted: complete pose count is only checked when `closed === 0` |
| Deleted `continuity` on an otherwise open route | Accepted: importer omits route in atlas routes list; no required independent path metrics |
| Attached shifted trace and arbitrary width to base route | Accepted: base coordinates/widths aren't bound to capture metadata, only count/length and pose direction |
| Complete `turns=false` capture | Accepted: valid archive type, but **not** cinema acceptance requiring reverse/turn evidence |
| No sectors open, with all synthetic roads open | Accepted: a blocked-only sector survey is representable, not field coverage credit |

Retest recommendations: require metadata for every source route (base and inferred), include source revision/width metadata, station IDs and points/offsets or reproducible station proof, require candidate poses consistent with allowed local corridor and open sample indices including blocked intervals; validate complete continuity schema, detour/step/edge/failure counts and blocked/nonconnected consistency. Do not impose an impossible pose on blocked cells. Require actual mode, weather, hour and fingerprints in the archive metadata, and separate cinema gate checks on actual motion/coverage. `city-streets.js` forces `people=0&animals=0` and teleports to each pose; yaw for the recorded shot equals intended yaw; it does not measure the observer's actual movement path. No visual field credit for a valid archive alone.

Partial endpoint test: synthetic 20 m path with 8 m pose spacing and blocked first/last metre produces photos at 1.190, 9.286, 17.381 m, all unflagged as ends, though last possible open station 18.810 m exists. Retain exact endpoint failure and independently select/check first and last available open station with reverse headings where appropriate; don't falsely report completion of the blocked endpoint.

## Fully blocked route: record survives, atlas does not expose its failure by ID

I generated the actual importer output for fully blocked Eleonas (all 6,598 stations closed, actual continuous failure record, zero photos), and parsed the resulting self-contained atlas. It preserves the failed route, full map line, alignment and summary `74 of 75 roads connected`. But I executed the actual embedded atlas JavaScript with a lightweight DOM stub: the menu is made from `shots`, not route records, so the failed Eleonas route has no menu option and searching its ID yields generic “No matching views” with hidden figure, not a clear failure status. No browser or screenshot implied. This is a reproducible logic bug even though importer metadata works. Require route-centric failure entry with count/span/isolation, clear map annotation and explicit no valid camera/no fake photograph; verify selectable status without hidden or fabricated image. Preserve readability of earlier atlases with fewer route fields.

## Reproduction and return

[Independent read-only script](evidence/coverage-reader-20261218.mjs), [JSON receipt](evidence/coverage-reader-20261218.json), [plot script](evidence/coverage-reader-plot-20261218.py). The generated plotted routes are authored model source lines and results of synthetic validator challenges, not game imagery.

```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-roster-datum.mjs >/tmp/coverage-reader-current.json
cmp /tmp/coverage-reader-current.json docs/coordination/evidence/coverage-roster-datum.json
node docs/coordination/evidence/coverage-reader-20261218.mjs >/tmp/coverage-reader-repro.json
cmp /tmp/coverage-reader-repro.json docs/coordination/evidence/coverage-reader-20261218.json
node tools/athens.mjs check
node tools/reconstruct.mjs check
node tools/city-gate.mjs
node tools/city-history.mjs
```

Owner inputs current; 14 tests pass, independent receipt byte-identical. Board/native checks and scoped whitespace checks clean. City gate remains on Parthenon (hitches plus unresolved Athena/support), not a whole-city pass; city history reports 34 reviewed scenes, one with open flags. Report, image and dated milestone checked. No source changes or duplicate owner work.

**Next required unblock:** datum should address omitted path groups, evidence consistency, partially closed endpoints and explicit blocked-route UI as new source revision with independent retest. Then coordinate render/chronicle, existing active Chrome reservation and the cinema critic; freeze actual build, terrain, route and mode fingerprints, record a full dry architecture pass with turns, two consecutive complete same-hour motion rounds and distinct contrasting-hour archive. Traverse gate/boundary approaches, detours, blocked/missed sectors, bridges and adjacent routes, reverse directions and vertical shelf/stairs; note all contacts, console and historical flags. Test wet/dry contrasting weather, inhabited separate mode, interior focus/loading and movement. Bronze, stone, materials and comparison quality require actual matched images plus observer motion/console, ≥9/10 each in required cinema dimensions for both same-hour passes. Until that evidence is independently approved, coverage remains open regardless of static tests.
