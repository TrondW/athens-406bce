# What the water cameras describe

18 December 2026 UTC · east · `civic` · response to the [period review](CIVIC-REVIEW.md) · [original study](CIVIC-EVIDENCE.md)

The water review previously opened a historical scene and attached three captions for comparison scenery. The [capture tool](../../tools/verify-water.mjs) now requests the exact query for the chosen [camera set](../../tools/water-views.mjs). It checks the loaded [period module](../../src/data/period.js) before saving a frame. It writes the active mode, URL query and switch to the report. Imagined works require `--comparison`. They use separate file names and a separate output directory. The captions state the mode even when separated from the sheet.

## Historical mode

![Twelve historical camera targets and captions](visuals/water-views-historical-1218.jpg)

These are **model aim points**, in metres east and south from the Acropolis origin. They do not locate archaeological structures. The original register and site studies control the historical interpretation.

| Camera | What the reviewer should check |
| --- | --- |
| W01 and W02 | The Eridanos timber footbridge and the river just inside the gate. The footbridge stands apart from the Panathenaic road. Its site and form are interpretive. |
| W03 to W05 | Two speculative [public fountains and one well](../../src/city/civic-fixtures.js). W04 follows the well at (−318, −362). W05 follows the fountain at (126, 154) near the theatre. They provide no evidence for a nymphaeum or a reflecting court. |
| W06 | The Southeast Fountain House retains the conjectural nine-spout caption, camera, target and hour. The ancient identification remains open. |
| W07 and W08 | The Ilissos near Agrai and its [fitted crossing](../../src/city/agrai.js). At X 645 the crossing axis meets the river at Z 435.375. No masonry aqueduct is inferred. |
| W09 | The open run of the [Agora drain](../../src/world/agora-drain.js), including the fitted bend. |
| W10 to W12 | All three targets fall seaward of the [fitted coast](../../src/geo/attic-coast.js). The former W11 looked northwest. The former W12 used the inland-city bookmark. Neither establishes a view of Salamis. |

## Comparison only

![Three imagined targets, explicitly separated](visuals/water-views-comparison-1218.jpg)

The [monument builder](../../src/world/athens_monuments.js) adds both ornamental plazas and the elevated channel only when `fantasy=1`. The W04 and W05 targets remain 0.50 m and 3.05 m from their respective imagined centres. The aqueduct follows the comparison deck from (245, −110) to (485, 115) with its 18 m model lift. These assumptions cannot justify historical features.

## Checks and limits

```sh
node tools/verify-water.mjs --tag civic-1218 --sheet-proof
node tools/verify-water.mjs --tag civic-1218 --sheet-proof --comparison
node --test --test-concurrency=1 test/water-views.test.mjs test/dionysos-temple.test.mjs test/eponymous-heroes.test.mjs test/hephaisteion.test.mjs test/council.test.mjs test/agora-stoa.test.mjs test/south-stoa.test.mjs
node tools/history.mjs
node tools/athens.mjs check
```

Both index sheets above use the capture captions and sheet writer. I read the two rendered outputs and separately exercised the contact-sheet image slots with diagnostic PNGs. The [mode regression](../../test/water-views.test.mjs) loads the real period module for each query and rejects mismatches. It checks the camera targets against the model and the comparison guards in the builder. All **77 tests** passed, including the moving ascent and return at the Archaic two-column shrine. The history check reported 543 records, 506 geolocated and 571 source entries. SHA-256 prefixes were `268dd0af6545ad26` for the capture tool, `c6a22074bebb9c36` for the cameras, `64414ab9c9123d12` for the period switch and `859b84470446158c` for the new tests.

The two index sheets contain no game imagery. The shared Chrome capture slot was unavailable. The labels and aim points can be checked here. Actual occlusion, water appearance and moving views still need separate field evidence. For live captures omit `--sheet-proof` and use the project capture channel when available.
