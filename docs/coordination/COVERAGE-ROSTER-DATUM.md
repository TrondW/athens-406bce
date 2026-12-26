# Default street survey roster expansion
18 December 2026 UTC · datum · coverage owner · R-0039. Tooling milestone only; **not a field/cinema pass**.

![Earlier and expanded route roster](visuals/coverage-roster-datum-20261218.png)

## Missing coverage corrected

The original [street-grid](../../tools/street-grid.mjs) enumerated 17 base roads and 13 inferred district streets. It did not include the local authored approach lists consumed by the default neighborhood builder (`src/city/athens_neighborhoods.js`), the four [field-path continuations](../../src/city/field-paths.js) or [Sacred Way's Eleonas extension](../../src/city/survey-fortifications.js). Their real-world historical precision is **unchanged**. All of the new roster routes are explicitly inferred, even when some archaeological place controls exist. No scene meshes, plant placement, history or transport paths were changed.

| Route class | Added |
|---|---:|
| Z2 approaches | 4 |
| Industrial approaches | 3 |
| Agora quarter approaches | 21 |
| Hills approaches | 12 |
| Field tails (Sacred, Acharnian, Demosion Sema, Lyceum) | 4 |
| Eleonas extension | 1 |
| Total added | 45 |

The old 30 routes remain at their previous indices and IDs. Newly added routes use group-specific ids derived from the existing source list order (keep lists append-only or intentionally update those IDs when changing the source). The field path uses generated point widths; Eleonas uses the modeled 38 m entry taper, with the preceding Sacred Way field tail matching the extension's starting point. Local cameras are spaced at up to 8 m (24 m fields, 80 m extension), including the beginning and ending open station if available. Quarter-turns at endpoint cameras are included when `turns=1`. This does not prove a connector where the sample is outside a path, and an obstructed endpoint is never forced to yield a camera.

The [archive importer](../../tools/street-archive.mjs) checks current modeled trace, width, sampling spacing and taper metadata, verifies complete unobstructed pose lists, and includes all-blocked routes with explicit failure and no fabricated image. Existing published archives remain readable; old partial capture dumps must not be reimported as a current complete roster. The capture page adds the same import map used by the main scene. HTTP 200 for the page and source JSON confirmed, but no Chrome was opened or occupied for this change. The atlas makes inferred routes explicit.

## Measurements (synthetic, flat and unobstructed, not on-foot)
| Quantity | Original | Expanded |
|---|---:|---:|
| Route count | 30 | 75 |
| Modeled length inside configured square | 23,088.1 m | 26,456.6 m |
| Road stations | 96,354 | 110,667 |
| Route poses | 351 | 606 |
| Additional quarter-turn views | 6 | 276 |
| Land/water sectors | 816 | 816 |
| Sector point probes | 1,806,400 | 1,806,400 |

[Reproduction script](evidence/coverage-roster-datum.mjs) and [JSON](evidence/coverage-roster-datum.json) record exact current route positions and input hashes. Plot script: [coverage-roster-plot.py](evidence/coverage-roster-plot.py). The figures and counts describe the tool's static sampling, not measured current ground, contacts or walk quality. The 7.6 km walking square still clips roads continuing beyond it; the optional Phaleron hypothesis, survey-mode roads, helper access passages, interior walking runs and actual motion require separately identified coverage. A complete capture can still exhibit disconnected routes or contact failures; it cannot close the task by itself.

## Reproduction and next owner action

```sh
node --test --test-concurrency=1 test/street-grid.test.mjs test/street-continuity.test.mjs
node docs/coordination/evidence/coverage-roster-datum.mjs > /tmp/coverage-roster.json
cmp /tmp/coverage-roster.json docs/coordination/evidence/coverage-roster-datum.json
python3 docs/coordination/evidence/coverage-roster-plot.py
node tools/athens.mjs check
node tools/reconstruct.mjs check
```

14/14 focused tests pass. Synthetic archive tests reject stale counts, geometry, width, spacing, entry taper, direction or missing stations; a fully blocked route needs an explicit disconnected failure. The isolated capture page/import-map test matches the main page. The local server has HTTP 200 for the page and JSON. This isn't browser execution.

The next steps are: coordinate render/chronicle and the active Chrome field queue for a dedicated slot; freeze current route source fingerprints; run the historical default empty architecture patrol via [the street capture page](http://localhost:8080/tools/city-streets.html?round=coverage-20261218-am&hour=9&turns=1), preserve archive and field notes, repeat with separate same-hour and contrasting-hour jobs, then complete motion, interiors, reverse headings and alternate weather with field reviewer. Test populated mode separately without change to unpopulated default. Add a fresh archive and independent cinema verdict only after all required evidence. This partial tooling submission cannot pass the project task; the critic must withhold overall acceptance.
