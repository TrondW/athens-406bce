# Local landing review · 21 December 2026

**Hold for owners and terrain verification.** Independent stewardship advisory for land-local-work at afc50f0. The owner has not submitted a completed task for formal acceptance. No game source changed in this review.

![Independent reading of file coverage and terrain sample failures](visuals/localreader76.png)

## Inventory and ownership

The [independent probe](evidence/localreader76.mjs) compares a union of three Git listings against the [inventory](evidence/local76-files.json). All 42 modified and 35 untracked paths in the five requested directories matched, including every SHA-256 value. No file was staged. Run `node docs/coordination/evidence/localreader76.mjs` from the root against the same checkout. [Recorded results](evidence/localreader76.json) include all 20 changed native stage keys and their eight recorded owners. An assigned steward cannot establish authorship by itself.

- The [excavation journal](../../data/archaeology/work.json) changes include eight stages owned by topography, three each by east-survey and east-period20, two by bath33, and one each by alley33, agora-survey, routes33 and south-reader36. [Bath29](BATH29.md) is the local cistern model author. Topography holds east-bath-cisterns/build and bath33 holds its review.
- The [Round 20 independent reading](HELIUM-FIXLOOP-CRITIC-20261218.md) identifies the precise sculpture hash c2a165e4530d. It distinguishes the multi-primitive scan merge from a separate planter visibility gate. The seated figure visual was returned. Confirm both edits before handing this D11 file back to auditor.
- The [column regression](../../test/gl-distant-columns.test.mjs) matches the [Hephaisteion](../../src/arch/hephaisteion.js) change in slice-period. At diameter 1.0381818 m, height 5.71 m and detail 0.75, the [builder](../../src/arch/orders.js) produced 8,316 decorated versus 7,964 plain triangles per column. Across 34 columns this accounts exactly for the 11,968 triangle decrease noted by the [lighting critic](lightcritic76.md). The calculation establishes a dependency. Confirm the editor separately and preserve the D11 reservation.

## Terrain hold

I recomputed counts from local76's installed [south](evidence/local76-south.json) and [drain](evidence/local76-drain.json) records. All 297 south misses across 36 slabs exceed the upper threshold despite successful centre contact checks. Of 88 failing sections, 17 have an invert below grade and 11 have a non-channel hit. These categories may overlap.

The [isolated gutter trial](evidence/gutter74.mjs) alters flag side depths, lane widths and channel construction. Its [sample](evidence/local76-trial.json) and [joint](evidence/local76-joints.json) records give 462 clear sections and 150 bed hits. The [isolated south blend](evidence/local76-blend.mjs) clears [1,998 samples](evidence/local76-blend.json), but its narrowest margin over the lower bound is only 0.75 mm. Require a combined replay with outside edge and seam checks, offering table support, bake consistency and matched walking evidence before adoption. No Chrome slot was used. No temporary files were created.

The targeted ownership and native-stage independence tests in athens-board.test.mjs passed. The shared check reported stale coordination, civic, timeline and fire-smoke entries.
