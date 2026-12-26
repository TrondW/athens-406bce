# Gounari 1 in the excavation register

19 December 2026 UTC · summer 406 BCE · [services](Board.html#services) R-0039 · stoa-register for topography · H01–05, H08, LIFE-01 and LIFE-04 · private test

**Keep the rooms searchable and unplaced.** The proposed record opens just one question for the scheduler. Which remains can be dated to summer 406 BCE? Nothing here licenses a building, a marked road, an unloading point or an operating grain store. The [harbour route](HARBOUR-SUPPLY-20261219.md) still starts with grain ashore at an illustrative quay.

![Search results, date decisions and unchanged map count](visuals/stoa-register-result-20261219.png)

## Two contexts at one exposure

[Excavation records and seven references](evidence/stoa-register-archaeology-20261219.json) · [paired assessments](evidence/stoa-register-survey-20261219.json) · [Greek source comparison](evidence/stoa-register-sources-20261219.md) · [source milestone](timeline.html#m-20261219T084152151Z-services)

| Proposed ID | Scope | Native result |
| --- | --- | --- |
| `piraeus-gounari-1` | T13 foundation, reported range and possible northern road. T1, T4, cross walls and room sequence still require a phase plan. | `uncertain` with `unresolved` decision. Only `date` becomes ready. |
| `piraeus-gounari-1-later` | Probable Roman T10, two Roman floor phases and final alterations. No independent attribution of each floor fragment to one of the phases. | `excluded`. No stages. |

The class is `context` for both. The two records describe different evidence at the same address. This avoids assigning a trade, adding a second building or calling a Classical foundation definitively too late. Even if dating were resolved favourably, the native context sequence stops at planning. The authors of any construction proposal would need separate authority and dated, surveyed evidence.

**What the sources support.** I compared the original scans of ADelt 61 pp. 199–201 and 186, ADelt 55 p. 95 and the Greek text of Thucydides with [GS-01–04](STOA-SOURCES-20261219.md). The [source note](evidence/stoa-register-sources-20261219.md) gives exact links, scan checks, rights and the printed θ citation. Use Thuc. 8.90.5 for the 411 grain controls. The identification with a named Long Stoa and the function of each room remain interpretive. Keep the larger historical claims separate from the excavation.

* Read spaces 1–8 **east to west** across 27.20 m. The test checks each dimension pair independently of the candidate file. Rooms 6 and 7 are both wide. T1 preserves 0.60 m on 1.30 m. T4’s 3.40 m foundation and 3.10 m lower base differ. T13 is a foundation exposed for 9 m. Its depth below the modern pavement supplies no finished floor or sea level. T10’s roughly 18 m line belongs in the later comparison. No standard alternating module, delivery opening or restored colonnade follows.
* Supersede the south road in [HS-01](evidence/harbour-supply-locators-20261219.md) with possible bedding for a road **north** of the rooms. For HS-02 compare Gounari 3 in the projection with Gounari 5 at Aristeidou 22–24 in the cited excavation. Do not count two curtains, use 7 m as a road width or fit the alternative 5 m gap from GS-03. Resolve the cadastral discrepancy first.
* Retain both HS-03 modern locators in the linked comparison only. Their reported 11.06 m separation and offsets seaward of model shore segment 43 illustrate why an invented radius or model pin would mislead. Require independently checked control, datum, north, scale, levels and residuals for any placement.

## Private replay

[Check program](evidence/stoa-register-check.mjs) · [full results and SHA-256 inputs](evidence/stoa-register-result-20261219.json) · [result diagram](evidence/stoa-register-result-plot.mjs) · [source diagram](evidence/stoa-register-plot.mjs)

The program copies the native catalogue, journal, compiler and assessments into a temporary directory. It reads existing module dependencies and signed file paths through links, never publishing exports. Only that copy receives the proposal, under the matching name `piraeus.json` in the two native data directories. The existing scheduler discovers pairs by filename. The check runs `current()`, `register()`, `validate()` and `geojson()` and executes the atlas source’s search and position logic in memory with simple filter inputs. It omits the browser, rendered atlas and scene. The temporary tree is removed after each run.

The trial goes from 296 to 298 finds and 80 to 87 catalogue sources. Every existing stage and digest matches. Existing sites match after resolving generated source numbers to titles and URLs. Added sources can renumber generated references, so any approved future import needs coordinated review of the exports. In memory the complete GIS comparison is identical, SHA-256 prefix `16b80f34988e`. Five searches locate the intended records. Neither record appears under any mapped precision or the compatible filter.

**Adverse checks.** Both injected build requests fail. A missing citation fails scheduling. Promoting a record without a position fails compilation. The native compiler permits an approximate marker on uncertain evidence, so the local test additionally rejects a borrowed area pin. Keep that stricter absence check if importing these records.

```sh
node --v8-pool-size=1 docs/coordination/evidence/stoa-register-check.mjs > /tmp/stoa-register-replay.json
cmp /tmp/stoa-register-replay.json docs/coordination/evidence/stoa-register-result-20261219.json
node docs/coordination/evidence/stoa-register-result-plot.mjs | rsvg-convert -o /tmp/stoa-register-result.png
cmp /tmp/stoa-register-result.png docs/coordination/visuals/stoa-register-result-20261219.png
node --v8-pool-size=1 --test --test-concurrency=1 --test-name-pattern='period decisions|journal protects' test/reconstruction.test.mjs
node --v8-pool-size=1 --test --test-concurrency=1 test/athens-board.test.mjs test/athens-timeline.test.mjs
node tools/athens.mjs check
```

The results and both plots reproduced byte for byte. Two targeted scheduler tests and 19 board and timeline tests passed. The desk check passed. No changes to the live registers, scheduler stages, exports, census or game. No geometry, field or scene verdict.

Topography to route to yard-reader for independent challenge. Try a borrowed marker, a 406 build request, a merged floor phase and the assumption that suppliers could pass through T4. The period and survey reviewers still need to resolve stratigraphy and the wall reference before placement. Only the register owner should consider an import and its dependent reviews.
