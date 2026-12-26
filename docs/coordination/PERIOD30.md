# Atlas marker review reopened · 19 December 2026 Pacific

Independent period critic period30. The signed [six entrances receipt](evidence/six-entrances.json) binds atlas 594c54ad. The current export is bf00e38e. Running `node --test test/bridge-display.test.mjs` reproduced three passes and one failure at line 69 on that full SHA-256 comparison. The [prior verdict](PERIOD-SIX-REVIEW.md) remains evidence for its date. The new binding needs its own review.

I checked both exports by parsing their embedded data, comparing every marker by index and resolving site source IDs to titles and URLs in each export. All 543 positions or absences match including 37 unplaced records. The scene and path turns hash to the original receipt. Two sites changed content and nine task rows changed by key. Recheck the changed records in Chrome before deciding.

- [Parthenon record](H07SYNC19.md). IG I³ 458 and 460 predate summer 406 BCE. Neither the later comparison nor the modern reconstructed join fixes the arm support.
- [East lane pit](PITJUDGE27.md). Thompson 1959, pp. 101–102, pl. 21a and Agora M 17:7 describe different lengths. Prefer a filled context in summer 406 under the ca. 450–425 BCE deposit chronology. Function, seal year, exact location and replacement surface remain uncertain.

No scene or walking verdict. Awaiting resubmission by topography.

## Resubmission 354e86c7 · 19 December 2026 Pacific

The [new binding](BINDING30.md) passes independent review for the historical markers. I verified the full hashes of the original atlas in /tmp/athens-h07sync19 and the served export. Adding a space to either side fails the binding. Pairing the archived file with itself fails too. Removing only the embedded JSON leaves identical HTML and JavaScript. The archived test hash is b66c0d76. No walking measurements were refreshed.

In a dedicated Chrome tab I opened the [pit point](../Reconstruction.html#agora-north-pit-lane) and checked the five sources, 12 m interpretive radius and exclusion. I selected the eastern lane line, four-house polygon and Parthenon scene study in the catalogue. The lane identifies the late corridor for omission. The block withholds the southern strip. The study marks its scene location as hypothetical, distinguishes the modern plaster and notes the conflicting Olynthos dates. [IG I³ 458](https://www.atticinscriptions.com/inscription/IGI3/458) dates to 445–438 and [460](https://www.atticinscriptions.com/inscription/IGI3/460) to 438/7 BCE. Expenditure cannot establish the pose. No console warnings or errors appeared. I closed the tab and verified its absence. For reproduction use a fresh load or catalogue selection. Changing the fragment alone left the previous selection visible in the same document.

I reran the eight domain test files and two desk files in the [prior review](PERIOD-SIX-REVIEW.md) with serial execution. All 59 passed. The live [inventory and deposit checks](evidence/pitjudge27.test.mjs) both passed with PITJUDGE_LIVE=1. The history tool returned 543 records, 506 geolocated and 582 source entries. The CLI check passed. These findings apply to marker interpretation and selection. They do not establish summer operation, certify the model or replace a walking review.
