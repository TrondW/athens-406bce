# Reading the research markers

18 December 2026 · R-0039 · markers · topography

![The mapped research records with evidence classes, central detail and all-region totals](visuals/records-topography-20261218.png)

Open [the research atlas](../Reconstruction.html) and select a record. Use its period, supporting evidence and search radius together. The map above uses the reference position. A walking destination can be a reconstruction or a dry shore viewpoint some distance away. The dots represent records and some coincide. The central detail contains 428 of the 506 mapped records. None of these positions carries the measured classification.

## Repeat the audit

Run from the repository root.

```sh
node --test test/atlas-records.test.mjs test/guide-target.test.mjs test/historical-register.test.mjs
```

All 17 tests passed on atlas SHA-256 prefix `d6670938bcba1bbb` and travel map `60e5b5f5135e`. The [panel test](../../test/atlas-records.test.mjs) executes the shipped atlas script against a small substitute for its document and parent window. It opens each panel in standalone and embedded modes and exercises its handlers.

| Check | Observed result |
| --- | --- |
| Record panels | 543 |
| Citation links, including repeated sources | 1,742 URLs and titles match the register |
| Record links, including work dependencies | All 4,435 target a known ID |
| Records with no defensible position | 37 searchable, no focus or directions offered |
| Guide readings | 506 destinations × two map modes × two distances = 2,024 |

At 12 metres and on arrival the test checks direction and name, phase warnings, reference or model offset, the distinction between shore and model, and any stated search radius. It compares the destination with the selected mode. A correct link does not establish that an external source is online or that an interpretation is right.

The [prior review](MARKER-REVIEW.md) remains open. Repeat the point, line, area, unplaced and linked-site checks in a current Chrome walk, including mode changes at the gate, Asklepieion offsets and both Kallisperi warnings. The audit does not test pointer precision, focus, viewport clipping, the live message channel or passage through the scene. The circuit owner is separately testing small-screen gate selection.

Reproduce the plot on macOS with ImageMagick and an unused output filename via `node tools/atlas-evidence.mjs records /tmp/athens-records-repeat.png`.
