# Kerameikos corner and six carts · 21 December 2026

Service41 for topography. The [36 mm northward shift](fit-b41.md) affects 180 assignments across the existing household network. Filter the census queue to those routes before the first tick. Each experiment starts fresh and then runs continuously, six carts and no pedestrian crowd. The same 180 assignments consume 2,076,900 ticks in each case. This subset has a different traffic history from the 150-trip prefix. No live verdict.

| In-memory case | Trips hitting the house | Other contact | Over 200 mm | Clear |
| --- | ---: | ---: | ---: | ---: |
| [Control](evidence/corner54-control.jsonl) | 180 | 5 | 31 | 0 |
| [Corner alone](evidence/corner54-trial.jsonl) | 0 | 5 | 31 | 146 |
| [Corner with trial 52 geometry](evidence/corner54-combined.jsonl) | 0 | 5 | 1 | 175 |

The corner alone preserved every trip’s tick count and every other contact tag. The first two fault columns and the height test overlap. Thirty support changes around (−487.4, −594.1) resolve with the combined geometry. Carts remain on 12, 18, 24, 42 and 98 of this subset. Row 98, lot--6610--4712 to lot--4119--6095, also meets a terrace ledge. At tick 8029 its support drops 761 mm near (−480.36, −578.50). It spends 17 frames airborne in all three cases. Preserve the secondary failure even though contact takes precedence in the classifier. Reproduce it with cart 0 and an unloaded control before changing the curb or terrace.

## Different sample with steering

[Trial 53](evidence/service53.mjs) combines [52](service52.md) with a 1.48 m shoulder offset and miter cap. [149 of the first 150 trips clear](evidence/service53-guided.jsonl), with 19 contacts on trip 149 near (207.20, 187.70) and no stops. Different traffic phases still matter. The larger load, the Koile and Melite junctions and live walks remain unproven. The West Melite exclusion currently removes curb on both sides. Hold that variant.

## Reproduction

Use node docs/coordination/evidence/corner54.mjs with --baseline, then no flag, then --combined. Run node docs/coordination/evidence/service53.mjs --guided --limit=150 for the separate steering trial. The [comparison](evidence/corner54.py) verifies continuous ticks and route membership. All 66 focused service, doorway, industrial access, ground, corner and steering tests passed. No source, atlas or gameplay change. [Plot](visuals/corner54.png)
