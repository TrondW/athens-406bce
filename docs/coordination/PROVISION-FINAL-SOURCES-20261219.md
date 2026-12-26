# Sites that share a source

19 December 2026 UTC · R-0039 · topography · [services](Board.html#services) · [Historical bible](../Reconstruction.html#bible) · [review notes and reverse links](evidence/provision-final-evidence.mjs)

![Three maps comparing the coverage of different register sources](visuals/provision-final-sources-20261219.png)

The atlas has 1,742 citation links between 543 site records and 571 source entries. A reader can follow a shared reference from 518 records. The remaining 25 use references that apply to a single record. Of all 571 entries, 219 appear more than once. These are counts of identifiers. A reference may be a map, a modern model control, another edition or an excavation. The test checks the links in the register and makes no claim to have independently read all 571 publications.

## What to use

- **The register remains authoritative.** The [historical bible](../HISTORICAL_BIBLE.md) governs source updates and design. The dated review notes for 22 records supplement it. They have no field for a new location, survey precision or acceptance. The reader verifies the atlas digest before opening them. Keep 506 existing markers, with 25 excluded and 12 uncertain records still unplaced. Model points, uncertain areas and sites from other periods remain distinguishable. Never copy a neighbour's coordinates because it shares a source.
- **At the walls** compare the [Sacred Gate](../Reconstruction.html#circuit-sacred) with the [Dipylon](../Reconstruction.html#circuit-dipylon) and the [Eridanos outlet](../Reconstruction.html#water-eridanos-gate). The dry route and channel are distinct. The [crossing tests](STREAM-ERRANDS-20261219.md) distinguish a gate turn from a trip through it. The [Piraeus study](PROVISION-STOA-20261219.md) preserves a separate shore discrepancy without a new Gounari pin.
- **At the southwest house** follow [Thompson p. 100](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=10) and [plate 22e](https://www.ascsa.edu.gr/uploads/media/hesperia/147341.pdf#page=28) through the [separate room contexts](PHASE-FILTER-20261219.md). Preserve the chronology of individual finds. A compatible house phase does not admit all later objects. [Compare the jar settings](RoomA-20261219.html).
- **In the industrial quarter** compare [Young p. 206](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=72) against the [diary, inventory and pottery ledger](evidence/room-loom-sources-20261219.md). The 23, 22 and 20 counts stay attached to their records. Do not add them or transfer the group to the southwest house. At K the [two shaft identities and relative positions](evidence/water-rights-locations.md) need separate survey and phase checks. At C use the [measured wall sections](BRICK-SECTION-20261219.md) to distinguish the reported thickness of a surviving corner from the reconstructed dimensions of an entire brick.

## Verification

From the repository root with Node and librsvg installed, the [checks](evidence/provision-final-evidence.test.mjs) exercise every reverse link and the shape and references of each note, including failures on changed inputs, unknown sites and duplicate identities. Each source group keeps its unplaced records. The [illustration](evidence/provision-final-sources-plot.mjs) shows the mapped subset in each group. Blue lines indicate recorded extents, which can include hypotheses. The clipping frames follow marker centres.

```sh
node --test docs/coordination/evidence/provision-final-evidence.test.mjs
node docs/coordination/evidence/provision-final-sources-plot.mjs | rsvg-convert | cmp - docs/coordination/visuals/provision-final-sources-20261219.png
```

All four checks passed. Atlas 594c54ad, evidence 28d622d5, tests 24708e3e, image 2652fe28. The site, register and model inputs are unchanged. Independent yard-reader to verify the joins, phase limits and handoff separately from the browser and occupied field checks.
