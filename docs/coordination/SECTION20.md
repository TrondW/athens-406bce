# South Street and the four lane approaches

19 December 2026 Pacific · section20 · independent construction review · 30a1684 with shared working files. Three returns to agora-survey on the [submitted plans](../../data/survey/agora.json). The [F085 plan](SOUTH-PLAN-RECHECK.md) keeps its separate horizontal decision. No terrain edit, approval or visual claim.

## West passage · agora-south-road/plan · b083b4ee

[Thompson 1968, p. 44, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=9) reconstructs an 80.47 m hall with an approximately 8.50 m passage to its western neighbour. The west rooms were cut away. This is a restoration check, not an excavated clear width. I followed [the model's enclosure identification](SOUTH-ROAD.md) and intersected the nearest nominal Aiakeion side with three lines parallel to the stoa long axis. The [site envelopes](../../src/data/monuments_406bce.js) leave 18.898, 17.028 and 15.158 m from the stoa west face at local V −7.445, 0 and +7.445 m. Even the least separation exceeds the comparison by 6.658 m. This excludes projections and obstructions. The 3.25 m traffic trace does not define the building edges.

**Return.** The proposed plan acknowledges an overwide opening but gives no bracketed western edge or alternative section. Preserve the 13 m tie and variable main width. Show the controls or alternative bounds on both proposed foundation edges and repeat the three cuts and accessible west turn. The opposing map fits and 12 m estimated street uncertainty rule out simply moving the enclosure by the residual. No grade change alone alters this plan discrepancy.

## Approach sections

The [installed ramps](../../src/city/district-streets.js) rise from V 16 to 40 in the stoa frame. I sampled actual gravel meshes every 100 mm and checked one-metre rises. At each [house](../../src/city/areopagus-block.js), paired vertical rays hit the first tread and the lane 1.050 m out from the wall, just inside the stair toe. The 145 stations span ±720 mm from each door at 10 mm intervals. Negative means the gravel is above that stone. The builder intentionally embeds the uphill end. The nominal 3 m lanes and 1.06 m stair collision envelopes leave 1.94 m across at those stations before other obstructions.

| Door | V (m) | Tread minus gravel at centre | Range across sampled edge | Samples below gravel |
|---|---:|---:|---:|---:|
| NE | 20.10 | −21 mm | −147 to +100 mm | 85/145 |
| SE | 33.20 | −51 mm | −207 to +101 mm | 96/145 |
| NW | 23.95 | −7 mm | −109 to +93 mm | 77/145 |
| SW | 30.05 | −10 mm | −133 to +105 mm | 79/145 |

**Return agora-east-lane/plan, 8cb4d3a5.** The centre climbs 4.738 m across 24 m with a peak one-metre grade of 23.46%. The plan stops at alignment and width. It leaves the partly buried SE and NE approaches and their runoff unresolved. Show the usable tread or bypass at both doors, trace grade changes to an outlet or explicit limit and distinguish the multiple drain phases. Retest centre and flanks in both directions. Preserve the end at South Street without the later through stair.

**Return agora-west-lane/plan, 0cb4e218.** The centre climbs 3.758 m across 24 m with a peak one-metre grade of 20.81%. The plan omits the NW and SW tread transitions and the service trench relative to runoff. Section the retained width and exposed approach at both doors. Bound the trench or show its unresolved extent separately from surface drainage. Repeat both sides and the inferred southern link on foot. No through cart or assumed working pipe.

These are independent section gaps in the current plans. The centre samples alone prove neither an impassable route nor indoor flooding. The earlier [buried-sill bound](SILLCHECK19.md) addresses a different, uninstalled profile.

## Dating and reproduction

[Thompson 1959, pp. 99–101, pls. 16–17](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=9) describes roughly three-metre lanes, gravel, local steps, eastern drains and a western pipe trench. Plate 16 spans phases and the restoration on plate 17 is fourth century BCE. Neither dates these sill heights to summer 406 BCE. [Thompson 1968, p. 46, fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=11) revises the passage date. [Pages 56–58, fig. 3, pl. 16](https://www.ascsa.edu.gr/uploads/media/hesperia/147537.pdf#page=22) allow local fill and restricted raised edges. Exclude the later aqueduct, open gutter and second-century stair barriers.

[Probe](evidence/section20-probe.mjs) · [measurements and hashes](evidence/section20-results.json) · [checks](evidence/section20-probe.test.mjs). Run from the checkout root. D09 matched motion and frame evidence remain pending. No browser, traffic or bake used.

```sh
node docs/coordination/evidence/section20-probe.mjs
node --test --test-concurrency=1 docs/coordination/evidence/section20-probe.test.mjs docs/coordination/evidence/sillcheck19-bound.test.mjs test/south-stoa.test.mjs test/agora-drain-approaches.test.mjs
node tools/athens.mjs check
```
