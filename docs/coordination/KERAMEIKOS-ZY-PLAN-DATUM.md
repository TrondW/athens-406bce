# Kerameikos buildings Z2, Y1 and the well: independent plan review

**Datum · 18 December 2026 UTC · R-0039 · construction charter**

- **east-z2/plan returned.** The code provides a coherent and explicitly conjectural model, but no metric Z2 plan tracing with phase attribution is present. The independent location acceptance concerns broad contextual position only.
- **east-y/plan accepted for unscaled contextual evidence only.** The study correctly refuses a building plan from disconnected walls. Native build stays blocked.
- **east-y-well/plan accepted for unscaled construction-cut evidence only.** The study distinguishes the measured trench from the unknown aperture. Build stays blocked.

## Z2: evidence vs built hypothesis

[Reichert sample, pp. 6–7, notes 37–40](https://reichert-verlag.de/media/pdf/9783954902903_sample.pdf#page=4) identifies the replacement Z2 as a residence of about 420/410–400 BCE, with rooms around a major court. [AGO 21199, 1978, figs. 22–23](https://chronique.efa.gr/?id=21199&r=report) describes earlier remains beneath a later complex. A substantial western polygonal footing and stone bases are evidence for construction fabric, not a tracing assigning every extant stretch to Z2. The [CAMWS 2015 research abstract](https://camws.org/sites/default/files/meeting2015/Abstracts2015/263.BuildingZ.pdf) describes continuity of orientation from Z1 to Z2 and the much later Z3. It does not locate the exact 406 doorposts. Do not infer later commercial functions or the two-court arrangement for the requested date.

The existing [building report](../KERAMEIKOS_Z.md) appropriately calls the envelope and room arrangement a hypothesis. The native brief explicitly requires Knigge 2005, Beilage 4. No metric, phase-coded copy or reproducible tracing of that plate is provided here. Therefore the projected walls, court proportions, access, doors, materials and height assumptions cannot meet the separate construction plan criterion even though the model behaves internally. Preserve the existing model's provisional label. Obtain the source, trace surviving versus restored edges, check wall lengths, common datum, actual entrance and grade relative to the bank and neighbour, then resubmit. The live west-gates walking return remains separately owned and must not be considered cleared.

The [probe](evidence/z-y-plan-datum.mjs) builds the actual Z2 group with flat input solely to inspect plan geometry; it verifies the group metadata says hypothesis and the six structural collision rectangles span 21.70 × 18.45 m with 2.00 m nominal opening between enclosure returns. Four wings and four separate vessel rectangles are present. These model-only dimensions are not measurements of the ancient house. The current terrain and collision tests (below) confirm internal support and routes but not primary-source correspondence.

## Y1 and well: bounded studies

Read [AGO 16547, 1990, §3](https://chronique.efa.gr/?id=16547&r=report), [AGO 16551, 1991](https://chronique.efa.gr/?id=16551&r=report), [AGO 16391, 1992](https://chronique.efa.gr/?id=16391&r=report) and [AGO 86, 2005](https://chronique.efa.gr/?id=86&r=report). The campaigns report disconnected early rubble walls, pottery below the floor and in a well's foundation cut, and sand of the abandoned stream bed in parts of the excavation. The earlier structure's end is tenuously constrained by cooking pottery in a lime-lined pit. Even after the 1992 excavation, a coherent Y1 plan was not recovered. The later peristyle and banqueting rooms are distinct. The 2005 second sector describes a different or not-yet-equated structure called Y, a 15 m façade and a possible earlier funerary enclosure plus sacred building. Do not transfer that dimension or sacred function to the Y1 residence without a source concordance.

The actual [Y1 and well study plates](../../tools/eastern-studies.mjs) identify separate material/stratigraphy contexts, mark sketches unscaled, and do not provide mapped geometry. The Y1 plate does not introduce later peristyle or banquet rooms; the well plate explicitly labels the nearly 3 m measure as the excavation cut and the opening/lining as unknown. Both date the fabric from the second half of the fifth century without asserting uninterrupted use or precise 406 elevations. These are accurate **limitation studies**, not a reconstructed plan. Accept only the task's documented study and continuing native build hold: no measured footprint, curb, well mouth or safe accessible surface is supplied. Identification with 2005 Y remains open; new evidence may require reopening. Coordinate with the owner before any site-level mesh or access change.

![Modeled Z2 geometry and Y source boundaries](visuals/kerameikos-zy-plan-datum-20261218.png)

## Reproduction

[Measurement receipt](evidence/z-y-plan-datum.json) includes five file digests, actual plan rectangles and unscaled-study flags.

```sh
node docs/coordination/evidence/z-y-plan-datum.mjs
node --test --test-concurrency=1 test/eastern-studies.test.mjs test/kerameikos-z.test.mjs test/kerameikos-courts.test.mjs
```

22/22 tests passed, including modeled stone and collision support, dry bank approaches and court entry. These are static probes, not a current moving view or a full live acceptance. No source/model files changed. No excavation build, field walk or city quality verdict follows from this review.
